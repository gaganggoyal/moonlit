import * as T from 'three'
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js'
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js'
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js'
import { session } from './profile'

let pending = 0
export function assetFailure(stage: string, error: unknown) {
  console.warn('Local asset unavailable. Continuing with fallback.', stage, error)
  const n = document.getElementById('asset-notice') ?? document.createElement('output')
  n.id = 'asset-notice'
  n.style.cssText =
    'position:fixed;bottom:10%;left:5%;background:#132134;color:#fde3b5;padding:8px;z-index:400;pointer-events:none'
  n.textContent = 'Reduced detail · ' + stage + ' unavailable'
  document.body.append(n)
  const label = n.textContent
  setTimeout(() => {
    if (n.textContent === label) n.remove()
  }, 6000)
}
export async function bounded<T>(stage: string, task: Promise<T>, ms = 8500) {
  let timer = 0
  pending++
  document.body.dataset.assets = 'pending'
  try {
    return await Promise.race([
      task,
      new Promise<never>((_, reject) => {
        timer = window.setTimeout(() => reject(Error(stage + ' timed out')), ms)
      }),
    ])
  } finally {
    clearTimeout(timer)
    if (!--pending) document.body.dataset.assets = 'ready'
  }
}
export async function local(path: string) {
  const r = await fetch('./assets/' + path, { signal: AbortSignal.timeout(6500) })
  if (!r.ok) throw Error(path + ' ' + r.status)
  return r
}
const textures = new Map<string, T.Texture>()
const samples = () => (session.active === 'High' ? 8 : session.active === 'Medium' ? 4 : 1)
export function tex(path: string, color = false) {
  const old = textures.get(path)
  if (old) return old
  const c = document.createElement('canvas')
  c.width = c.height = 1
  const ctx = c.getContext('2d')!
  ctx.fillStyle = color
    ? '#777d86'
    : path.includes('normal') || path.includes('surface')
    ? '#8080bf'
    : path.includes('streak')
    ? '#ffffff50'
    : '#00000000'
  ctx.fillRect(0, 0, 1, 1)
  const t = new T.Texture(c)
  t.name = path
  t.colorSpace = color ? T.SRGBColorSpace : T.NoColorSpace
  t.wrapT = t.wrapS = T.RepeatWrapping
  t.anisotropy = samples()
  t.needsUpdate = true
  textures.set(path, t)
  bounded(
    path,
    local('textures/' + path)
      .then((r) => r.blob())
      .then((b) =>
        createImageBitmap(b, {
          imageOrientation: 'flipY',
          premultiplyAlpha: 'none',
          colorSpaceConversion: 'none',
        })
      ),
  )
    .then((img) => {
      t.dispose()
      t.image = img
      t.needsUpdate = true
    })
    .catch((e) => assetFailure(path, e))
  return t
}
export const atlas = (name: string, color = false) => tex('generated/' + name + '.png', color)
let decoder: KTX2Loader
export function initSurfaces(gl: T.WebGLRenderer) {
  decoder = new KTX2Loader().setTranscoderPath('./assets/basis/').setWorkerLimit(2).detectSupport(gl)
  return () => decoder.dispose()
}

function materialMap(id: string, kind: 'albedo' | 'orm' | 'normal') {
  const path = id + '/' + id + '_' + kind + '.ktx2'
  const found = textures.get(path)
  if (found) return found
  // A complete one-texel mip keeps both standard materials and shader uniforms
  // usable during the load and on a decoder or asset failure.
  const pixel = kind === 'albedo' ? [119, 125, 134] : kind === 'orm' ? [255, 128, 0] : [128, 128, 255]
  const t = new T.CompressedTexture(
    [{ data: new Uint8Array([...pixel, 255]), width: 1, height: 1 }],
    1,
    1,
  )
  const space = kind === 'albedo' ? T.SRGBColorSpace : T.NoColorSpace
  t.name = path
  t.minFilter = T.LinearFilter
  t.colorSpace = space
  t.wrapT = t.wrapS = T.RepeatWrapping
  t.needsUpdate = true
  textures.set(path, t)
  bounded(
    path,
    local('textures/' + path)
      .then((r) => r.arrayBuffer())
      .then((bytes) =>
        new Promise<T.CompressedTexture>((resolve, reject) => decoder.parse(bytes, resolve, reject))
      ),
  )
    .then((map) => {
      if (!map.mipmaps?.length) throw Error('Missing texture levels')
      t.dispose()
      t.copy(map)
      t.name = path
      t.colorSpace = space
      t.anisotropy = samples()
      t.wrapT = t.wrapS = T.RepeatWrapping
      t.needsUpdate = true
    })
    .catch((e) => assetFailure(path, e))
  return t
}
export const albedo = (id: string) => materialMap(id, 'albedo')
export const normalMap = (id: string) => materialMap(id, 'normal')
export const ormMap = (id: string) => materialMap(id, 'orm')
export const damp = { value: 0.43 }
const worlds = new Set<T.Scene>()
let requested = '',
  sky: T.WebGLRenderTarget | undefined,
  generation = 0
async function environment(gl: T.WebGLRenderer, path: string, exr = false) {
  const buffer = await local('env/' + path).then((r) => r.arrayBuffer())
  const decoded = exr ? new EXRLoader().parse(buffer) : new RGBELoader().parse(buffer)
  // Modern Buildings Night includes extremely bright sources below the horizon.
  // Expose the panorama for wet night streets before convolution, retaining the HDR range.
  if (!exr && path.startsWith('night_city')) {
    const rgb = decoded.data as Uint16Array
    const curve = new Uint16Array(32768)
    for (let i = 0; i < 31744; i++) {
      const channel = T.DataUtils.fromHalfFloat(i)
      curve[i] = T.DataUtils.toHalfFloat(channel / (3.6 + 0.044 * channel))
    }
    for (let i = 0; i < rgb.length; i += 4) {
      rgb[i] = curve[rgb[i]]
      rgb[i + 1] = curve[rgb[i + 1]]
      rgb[i + 2] = curve[rgb[i + 2]]
    }
  }
  const input = new T.DataTexture(
    decoded.data,
    decoded.width,
    decoded.height,
    T.RGBAFormat,
    T.HalfFloatType,
  )
  input.flipY = !exr
  input.colorSpace = T.LinearSRGBColorSpace
  input.magFilter = input.minFilter = T.LinearFilter
  input.needsUpdate = true
  const pmrem = new T.PMREMGenerator(gl)
  try {
    return pmrem.fromEquirectangular(input)
  } finally {
    input.dispose()
    pmrem.dispose()
  }
}
export function lighting(gl: T.WebGLRenderer, scene?: T.Scene) {
  if (scene) {
    worlds.add(scene)
    scene.environmentIntensity = 0.38
    if (sky) scene.environment = sky.texture
  }
  for (const t of textures.values()) {
    if (t.anisotropy !== samples()) {
      t.anisotropy = samples()
      t.needsUpdate = true
    }
  }
  const path = session.active === 'High'
    ? 'night_city_1k.hdr'
    : session.active === 'Medium'
    ? 'fallback/city_512.exr'
    : 'fallback/night_512.exr'
  const fallback = path.endsWith('night_512.exr') ? 'fallback/city_512.exr' : 'fallback/night_512.exr'
  if (path === requested) return
  requested = path
  const id = ++generation
  bounded(path, environment(gl, path, path.endsWith('.exr')))
    .catch((err) => {
      assetFailure(path, err)
      return bounded(fallback, environment(gl, fallback, true))
    })
    .then((result) => {
      if (id !== generation) {
        result.dispose()
        return
      }
      for (const w of worlds) w.environment = result.texture
      sky?.dispose()
      sky = result
    })
    .catch((e) => assetFailure(fallback, e))
}
