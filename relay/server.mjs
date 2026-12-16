import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { randomUUID, createHash } from 'node:crypto'
import { gzip } from 'node:zlib'
import { promisify } from 'node:util'
const compress = promisify(gzip)
import { WebSocketServer } from './vendor/ws/wrapper.mjs'
const types = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript',
  css: 'text/css',
  jpg: 'image/jpeg',
  webp: 'image/webp',
  glb: 'model/gltf-binary',
  hdr: 'image/vnd.radiance',
  ktx2: 'image/ktx2',
  mp3: 'audio/mpeg',
  exr: 'image/x-exr',
  png: 'image/png',
  wasm: 'application/wasm',
  task: 'application/octet-stream',
  svg: 'image/svg+xml',
}
const host = process.env.HOST || '127.0.0.1',
  port = Number(process.env.PORT || 4173)
const server = createServer(async (req, res) => {
  try {
    const path = req.url.split('?')[0].replace(/^\/$/, '/index.html')
    if (!/^\/(?:assets\/(?:[a-zA-Z0-9_-]+\/)*)?[\w.-]+\.[a-z0-9]+$/.test(path)) throw Error()
    const file = await readFile(new URL('../dist' + path, import.meta.url))
    const hashed = /^\/assets\/[\w.-]+-[\w-]{8}\.(js|css|wasm|hdr)$/.test(path)
    const zip = /\.(js|css|wasm|hdr)$/.test(path) &&
      /(?:^|,)\s*gzip(?:\s*;\s*q=(?!0(?:\.0*)?(?:,|$))[.0-9]+)?\s*(?:,|$)/i.test(req.headers['accept-encoding'] || '')
    const etag = 'W/"' + createHash('sha256').update(file).digest('base64url') + '"'
    const headers = {
      'Content-Type': types[path.split('.').pop()] || 'application/octet-stream',
      'Cache-Control': hashed ? 'public, max-age=31536000, immutable' : 'no-cache',
      Vary: 'Accept-Encoding',
      ETag: etag,
    }
    if (req.headers['if-none-match'] === etag) {
      res.writeHead(304, headers)
      return res.end()
    }
    const body = zip ? await compress(file) : file
    if (zip) headers['Content-Encoding'] = 'gzip'
    res.writeHead(200, { ...headers, 'Content-Length': body.length })
    res.end(body)
  } catch {
    res.writeHead(404)
    res.end('Game file unavailable')
  }
})
const wss = new WebSocketServer({ noServer: true, maxPayload: 768 }),
  rooms = new Map()
// On the internet: 400 pilots in all, and 24 from one address, which a whole school or
// mobile network can share. Behind a proxy every visitor has the proxy's address, so
// take the one that the proxy passes on.
const most = 400, perAddress = 24, addresses = new Map()
const address = (req) =>
  (process.env.BEHIND_PROXY && req.headers['x-forwarded-for']?.split(',').pop().trim()) ||
  req.socket.remoteAddress
// A phone that loses its connection never says goodbye. Ask everyone twice a minute.
setInterval(() => {
  for (const client of wss.clients) {
    if (client.silent) client.terminate()
    else {
      client.silent = true
      client.ping()
    }
  }
}, 30000).unref()
server.on('upgrade', (req, socket, head) => {
  if (
    req.url !== '/sky' ||
    !['http://' + req.headers.host, 'https://' + req.headers.host].includes(req.headers.origin)
  )
    return socket.destroy()
  if (wss.clients.size >= most || addresses.get(address(req)) >= perAddress) return socket.destroy()
  wss.handleUpgrade(req, socket, head, (client) => wss.emit('connection', client, req))
})
function send(client, data) {
  if (client.readyState === 1 && client.bufferedAmount < 16384) client.send(JSON.stringify(data))
}
wss.on('connection', (client, req) => {
  const from = address(req)
  addresses.set(from, (addresses.get(from) || 0) + 1)
  client.on('pong', () => (client.silent = false))
  const id = randomUUID(),
    timer = setTimeout(() => client.close(4000, 'Room timeout'), 5000)
  let code = '',
    room,
    state,
    quota = 40,
    last = Date.now()
  client.on('error', () => client.terminate())
  client.on('message', (data) => {
    let packet
    try {
      packet = JSON.parse(data.toString())
    } catch {
      return
    }
    const now = Date.now()
    quota = Math.min(40, quota + (now - last) * 0.035)
    last = now
    if (--quota < 0 || !packet) return
    if (!room) {
      if (typeof packet.join !== 'string' || !/^[A-Z0-9]{4,8}$/.test(packet.join))
        return client.close(4001, 'Use 4–8 letters or digits')
      code = packet.join
      if (rooms.get(code)?.size >= 8) return client.close(4002, 'Room full')
      clearTimeout(timer)
      room = rooms.get(code) || new Map()
      rooms.set(code, room)
      room.set(client, null)
      send(client, { ready: id, code })
      for (const snapshot of room.values()) if (snapshot) send(client, snapshot)
      return
    }
    if (Number.isFinite(packet.ping)) {
      send(client, { pong: packet.ping })
      return
    }
    const { kind, name, p, q } = packet
    if (!['helicopter', 'jet', 'plane', 'ash'].includes(kind) || typeof name !== 'string') return
    if (
      ![p, q].every(
        (a, i) =>
          Array.isArray(a) &&
          a.length === 3 + i &&
          a.every((n) => Number.isFinite(n) && Math.abs(n) < (i ? 1.01 : 100000)),
      )
    )
      return
    state = { id, kind, name: name.slice(0, 16), p, q, paused: packet.paused === true }
    room.set(client, state)
    for (const other of room.keys()) if (client !== other) send(other, state)
  })
  client.on('close', () => {
    clearTimeout(timer)
    if (addresses.get(from) > 1) addresses.set(from, addresses.get(from) - 1)
    else addresses.delete(from)
    if (!room) return
    room.delete(client)
    if (room.size === 0) rooms.delete(code)
    else for (const other of room.keys()) send(other, { gone: id })
  })
})
server.on('error', (e) => {
  console.error('Local game server could not start.', e.message)
  process.exitCode = 1
})
server.listen(port, host, () => console.log('Monsoon Night · http://' + host + ':' + port + '/'))
