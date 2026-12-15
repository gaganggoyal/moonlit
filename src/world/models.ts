import { session } from '../profile'
import { type GLTF, GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import { assetFailure, bounded, local } from '../assets'

// One local decoder pool per batch. Only attach a scene after the timeout race
// succeeds, so a late decoder can never replace a fallback after a failed load.
export function modelBatch() {
  const decoder = new DRACOLoader()
    .setDecoderPath('./assets/draco/')
    .setDecoderConfig({ type: 'wasm' })
    .setWorkerLimit(2)
  const loader = new GLTFLoader().setDRACOLoader(decoder)
  let pending = 0
  return (id: string, apply: (file: GLTF) => void) => {
    const name = id + '.glb'
    pending++
    return bounded(
      name,
      local('models/' + name)
        .then((r) => r.arrayBuffer())
        .then((bytes) => loader.parseAsync(bytes, './assets/models/')),
      11000,
    )
      .then(apply)
      .catch((error) => assetFailure(name, error))
      .finally(() => {
        if (!--pending) decoder.dispose()
      })
  }
}

// Start with the small files on every preset. Low never requests the detailed
// set unless the player later turns quality up. Each batch owns its workers.
export function streamLevels(loadLevel: (low: boolean, load: ReturnType<typeof modelBatch>) => void) {
  let small = false, full = false
  return () => {
    const needFull = !full && session.active !== 'Low'
    if (small && !needFull) return
    const load = modelBatch()
    if (!small) {
      small = true
      loadLevel(true, load)
    }
    if (needFull) {
      full = true
      loadLevel(false, load)
    }
  }
}

// A two metre overlap avoids rapid swaps as the camera bobs around the cutoff.
export function useLow(distanceSq: number, wasLow: boolean, high: number, medium: number) {
  if (session.active === 'Low') return true
  const radius = session.active === 'High' ? high : medium
  return distanceSq > (radius + (wasLow ? -1 : 1)) ** 2
}
