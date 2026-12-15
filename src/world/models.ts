import { session } from '../profile'
import { type GLTF, GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import { decoderKit, decoders, patient, stream } from '../files'

// One decoder pool for every model that is arriving. Its workers hold a lot of
// memory, so it closes after a few quiet seconds and opens again when needed.
let draco: DRACOLoader | undefined,
  using = 0,
  closing = 0
async function open(file: Blob) {
  await decoderKit('draco')
  const bytes = await file.arrayBuffer()
  clearTimeout(closing)
  using++
  draco ??= new DRACOLoader(decoders)
    .setDecoderPath('./assets/draco/')
    .setDecoderConfig({ type: 'wasm' })
    .setWorkerLimit(4)
  try {
    return await patient(
      new GLTFLoader(decoders).setDRACOLoader(draco).parseAsync(bytes, './assets/models/'),
    )
  } finally {
    if (!--using) {
      closing = window.setTimeout(() => {
        draco?.dispose()
        draco = undefined
      }, 5000)
    }
  }
}
export function loadModel(id: string, apply: (file: GLTF) => void) {
  return stream('models/' + id + '.glb', open, apply)
}

// Start with the small files on every preset. Low never requests the detailed
// set unless the player later turns quality up.
export function streamLevels(loadLevel: (low: boolean, load: typeof loadModel) => void) {
  let small = false, full = false
  return () => {
    const needFull = !full && session.active !== 'Low'
    if (small && !needFull) return
    if (!small) {
      small = true
      loadLevel(true, loadModel)
    }
    if (needFull) {
      full = true
      loadLevel(false, loadModel)
    }
  }
}

// A two metre overlap avoids rapid swaps as the camera bobs around the cutoff.
export function useLow(distanceSq: number, wasLow: boolean, high: number, medium: number) {
  if (session.active === 'Low') return true
  const radius = session.active === 'High' ? high : medium
  return distanceSq > (radius + (wasLow ? -1 : 1)) ** 2
}
