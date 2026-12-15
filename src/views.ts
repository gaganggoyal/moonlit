import type { PerspectiveCamera } from 'three'
import { params } from './motion'
const frames = [
  [23, 1.7, -32, 24.5, 2.28, -58, 61],
  [25.5, 0.86, -4.72, 24, 0.94, 2.2, 43],
  [21.18, 1.56, -49.85, 17.18, 2.01, -52.04, 66],
  [-2.2, 4.29, 11, 1.5, 4.22, -12, 61],
]
export const views = {
  id: 0,
  still: false,
  measure: false,
  elapsed: 0,
  count: 0,
  calls: 0,
  tris: 0,
  mem: 0,
  start() {
    this.still = false
    this.measure = true
    this.elapsed = this.count = this.calls = this.tris = this.mem = 0
  },
  apply(cam: PerspectiveCamera) {
    if (!this.id) return
    const [x, y, z, a, b, c, f] = frames[this.id - 1]
    cam.position.set(x, y, z)
    cam.lookAt(a, b, c)
    cam.fov = f
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
  },
}
if (params.has('study')) Object.assign(window, { views })
