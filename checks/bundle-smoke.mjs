import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'
import WebSocket from '../relay/vendor/ws/wrapper.mjs'
const root = 'build/Monsoon Night'
const local = '127.0.0.1:4187'
const proc = spawn(process.execPath, ['relay/server.mjs'], {
  cwd: root,
  env: { ...process.env, HOST: '127.0.0.1', PORT: '4187' },
})
const timer = setTimeout(() => {
  proc.kill()
  throw Error('Extracted game did not respond')
}, 9500)
proc.stderr.pipe(process.stderr)
try {
  await once(proc.stdout, 'data')
  const check = async (path, disk) => {
    const r = await fetch('http://' + local + '/' + path, { signal: AbortSignal.timeout(3500) })
    assert.equal(r.status, 200)
    const result = Buffer.from(await r.arrayBuffer())
    assert(result.equals(await readFile(root + '/dist/' + disk)))
    return result.toString()
  }
  const html = await check('', 'index.html')
  for (const [, asset] of html.matchAll(/(?:src|href)="((?:\.\/)?assets\/[^"]*)"/g)) {
    await check(asset, asset)
  }
  for (
    const name of [
      'env/night_city_1k.hdr',
      'env/fallback/night_512.exr',
      'models/props/streetlight.glb',
      'models/vehicles/car_01.glb',
      'models/vehicles/low/auto_rickshaw.glb',
      'models/characters/commuter.glb',
      'models/characters/low/neighbour.glb',
      'models/district/water_tank.glb',
      'draco/draco_decoder.wasm',
      'textures/generated/rain_streak_32x512.png',
      'env/fallback/city_512.exr',
      'gesture/worker.js',
      'gesture/vision.js',
      'gesture/gesture_recognizer.task',
      'gesture/vision_wasm_internal.wasm',
      'gesture/vision_wasm_nosimd_internal.wasm',
      'basis/basis_transcoder.js',
      'basis/basis_transcoder.wasm',
      'textures/wet_asphalt/wet_asphalt_albedo.ktx2',
      'textures/wet_asphalt/wet_asphalt_normal.ktx2',
      'textures/wet_asphalt/wet_asphalt_orm.ktx2',
    ]
  ) await check('assets/' + name, 'assets/' + name)
  const client = new WebSocket('ws://' + local + '/sky', { origin: 'http://' + local })
  await once(client, 'open')
  client.send(JSON.stringify({ join: 'CLOUD9' }))
  const [message] = await once(client, 'message')
  assert.equal(JSON.parse(message).code, 'CLOUD9')
  client.close()
  console.log('Extracted Node game served identical files and joined a local room.')
} finally {
  proc.kill()
  clearTimeout(timer)
}
