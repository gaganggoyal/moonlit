import * as T from 'three'
import { session } from './profile'

// Every texture, model and sky comes through here. A slow connection takes longer but
// ends with the full picture, and files lost to a bad one are picked up again later.

/** The connection failed and not the file, so another try can work. */
class Lost extends Error {
  constructor(path: string, readonly quick: boolean, cause?: unknown) {
    super(path + ' lost its connection', { cause })
  }
}
const pause = (seconds: number) => new Promise((go) => setTimeout(go, seconds * 1000))

// Browsers open six connections to a server and hold back the rest. Queue here
// instead, so that no file's clock runs while it waits for its turn.
const lanes = 6
let busy = 0
const queue: { rank: number; go: () => void }[] = []
// Decoders first, then signs, windows, rain and the small cars and people. The
// detailed cars and people come last.
const rank = (path: string) =>
  /^(basis|draco)\//.test(path)
    ? 0
    : /\/(low|generated)\//.test(path)
    ? 1
    : /^models\/(vehicles|characters)\//.test(path)
    ? 3
    : 2

async function lane<R>(path: string, work: () => Promise<R>) {
  if (busy < lanes) busy++
  else {
    await new Promise<void>((go) => {
      const job = { rank: rank(path), go }
      const at = queue.findIndex((other) => other.rank > job.rank)
      queue.splice(at < 0 ? queue.length : at, 0, job)
    })
  }
  try {
    return await work()
  } finally {
    // Hand the lane straight to the next file.
    const next = queue.shift()
    if (next) next.go()
    else busy--
  }
}

// Give up on silence and not on the total time. A big file on a slow line is fine.
async function download(path: string) {
  const start = performance.now(), stop = new AbortController(), parts: Uint8Array[] = []
  let timer = 0
  const listen = (seconds: number) => {
    clearTimeout(timer)
    timer = window.setTimeout(() => stop.abort(), seconds * 1000)
  }
  let r: Response
  try {
    listen(20)
    r = await fetch('./assets/' + path, { signal: stop.signal })
    const reader = r.ok && r.body?.getReader()
    while (reader) {
      listen(10)
      const { done, value } = await reader.read()
      if (done) break
      parts.push(value)
    }
  } catch (error) {
    // The page itself can be busy for seconds while the game starts, so be generous.
    throw new Lost(path, performance.now() - start < 6000, error)
  } finally {
    clearTimeout(timer)
  }
  if (r.status >= 500) throw new Lost(path, true, r.status)
  if (!r.ok) throw Error(path + ' ' + r.status)
  return new Blob(parts)
}
async function get(path: string) {
  try {
    return await lane(path, () => download(path))
  } catch (error) {
    // A dropped connection usually works the second time. Nobody has to know.
    if (!(error instanceof Lost && error.quick)) throw error
    await pause(0.7)
    return lane(path, () => download(path))
  }
}

// three's decoders fetch their own files, once per loader and with no second try.
// Bring those through the same queue and let three read them from memory.
const kits = {
  basis: ['basis_transcoder.js', 'basis_transcoder.wasm'],
  draco: ['draco_wasm_wrapper.js', 'draco_decoder.wasm'],
}
const memory = new Map<string, string>()
const opening = new Map<string, Promise<unknown>>()
export const decoders = new T.LoadingManager().setURLModifier((url) => memory.get(url) ?? url)
export function decoderKit(name: keyof typeof kits) {
  let kit = opening.get(name)
  if (!kit) {
    kit = Promise.all(kits[name].map(async (file) => {
      const path = name + '/' + file, url = './assets/' + path
      if (!memory.has(url)) memory.set(url, URL.createObjectURL(await get(path)))
    }))
    kit.catch(() => opening.delete(name))
    opening.set(name, kit)
  }
  return kit
}
// The decoders share a few workers and take turns. One of them is stuck only if
// nothing at all has come out of them for ten seconds.
let decoded = 0
export async function patient<R>(work: Promise<R>) {
  const start = performance.now()
  const answered = () => void (decoded = performance.now())
  work.then(answered, answered)
  let timer = 0
  const stuck = new Promise<never>((_, reject) => {
    const look = () => {
      const left = Math.max(start, decoded) + 10000 - performance.now()
      if (left <= 0) reject(Error('Decoder stopped'))
      else timer = window.setTimeout(look, left)
    }
    look()
  })
  try {
    return await Promise.race([work, stuck])
  } finally {
    clearTimeout(timer)
  }
}

let asked = 0,
  open = 0,
  slow = false,
  clock = 0,
  problem = ''
// One line at the bottom left: a missing file for six seconds, otherwise how far the
// download has come if it takes a while.
function notice() {
  const text = problem ||
    (slow && session.screen === 'play' ? `Loading detail · ${Math.floor(100 * (1 - open / asked))}%` : '')
  let line = document.getElementById('asset-notice')
  if (!text) return line?.remove()
  if (!line) {
    line = document.createElement('output')
    line.id = 'asset-notice'
    line.style.cssText =
      'position:fixed;bottom:10%;left:5%;background:#132134;color:#fde3b5;padding:8px;z-index:400;pointer-events:none'
    document.body.append(line)
  }
  if (line.textContent !== text) line.textContent = text
}
function missing(path: string, error: unknown) {
  const name = path.replace(/^\w+\//, '')
  console.warn('Local asset unavailable. Continuing with fallback.', name, error)
  temporary('Reduced detail · ' + name + ' unavailable')
}
export function temporary(text: string) {
  problem = text
  notice()
  setTimeout(() => {
    if (problem !== text) return
    problem = ''
    notice()
  }, 6000)
}
function begin() {
  asked++
  if (open++) return
  document.body.dataset.assets = 'pending'
  const start = performance.now()
  clock = window.setInterval(() => {
    slow = performance.now() - start > 4000
    notice()
  }, 1000)
}
function end() {
  if (--open) return
  clearInterval(clock)
  asked = 0
  slow = false
  document.body.dataset.assets = 'ready'
  notice()
}

// Wait some seconds, or until the browser says that it is back online.
const later = (seconds: number) =>
  new Promise<boolean>((go) => {
    const stop = new AbortController()
    const wake = (online: boolean) => {
      clearTimeout(timer)
      stop.abort()
      go(online)
    }
    const timer = setTimeout(() => wake(false), seconds * 1000)
    addEventListener('online', () => wake(true), { signal: stop.signal })
  })
async function mend(path: string, attempt: () => Promise<void>) {
  for (let wait = 3; ; wait = Math.min(300, wait * 3)) {
    if (await later(wait)) wait = 1
    try {
      return await attempt()
    } catch (error) {
      if (!(error instanceof Lost)) return console.warn('Still unavailable', path, error)
    }
  }
}

/**
 * Download, decode and use one file. The answer comes with the first outcome: true if
 * the file is in use, false if its fallback has to do for now.
 */
export function stream<R>(path: string, decode: (file: Blob) => Promise<R>, use: (result: R) => void) {
  const attempt = async () => use(await decode(await get(path)))
  begin()
  return attempt()
    .then(() => true, (error) => {
      missing(path, error)
      if (error instanceof Lost) mend(path, attempt)
      return false
    })
    .finally(end)
}
