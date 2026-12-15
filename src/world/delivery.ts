import * as T from 'three'
import { read, session, store } from '../profile'
import type { Sound } from '../sound'

export const stops = [
  { name: 'Rescue car', x: 24, z: 3, y: 1.15 },
  { name: 'Pharmacy', x: 24, z: -48, y: 4.6 },
  { name: 'North Shelter', x: 24, z: -144, y: 4.6 },
]
export const streetSteps = ['Enter the rescue car', 'Collect medicine', 'Deliver to the shelter']
export const pickupRadius = 5.1

// A single luminous mesh seats the active checkpoint just above the flooded road.
function checkpoint() {
  const vertices: number[] = []
  for (let i = 0; i < 96; ++i) {
    if (i % 8 === 7) continue
    const point = (k: number, r: number) => {
      const a = k * Math.PI / 48
      vertices.push(Math.sin(a) * r, 0.094, Math.cos(a) * r)
    }
    const r = pickupRadius - .21
    point(i, r)
    point(i + 1, pickupRadius)
    point(i, pickupRadius)
    point(i, r)
    point(i + 1, r)
    point(i + 1, pickupRadius)
  }
  for (let i = 0; i < 3; i++) {
    const z = 1.4 - i * 1.4
    for (const sign of [-1, 1]) {
      vertices.push(
        0,
        .1,
        z,
        sign * 1.2,
        .1,
        z + .75,
        0,
        .1,
        z + .36,
        0,
        .1,
        z + .36,
        sign * 1.2,
        .1,
        z + .75,
        sign * 1.2,
        .1,
        z + 1.11,
      )
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  const ring = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({
      side: T.DoubleSide,
      color: new T.Color(0xffad39).multiplyScalar(2.4),
      fog: false,
    }),
  )
  ring.name = 'Street rescue checkpoint'
  ring.visible = false
  return ring
}

export class Delivery {
  stage = 0
  marker = checkpoint()
  constructor(scene: T.Scene) {
    scene.add(this.marker)
  }
  reset() {
    this.stage = 0
    this.marker.visible = false
  }
  update(p: T.Vector3, ride: number, audio: Sound) {
    const stop = stops[this.stage]
    if (!stop) return
    if (this.stage === 0 ? ride !== 0 : Math.hypot(stop.x - p.x, stop.z - p.z) <= pickupRadius) {
      this.stage++
      audio.play(470, this.stage === 3 ? 1280 : 870, .48, .24)
      const next = stops[this.stage]
      this.marker.visible = !!next
      if (next) this.marker.position.set(next.x, 0, next.z)
      else {
        store('deliveries', String(Number(read('deliveries', '0')) + 1))
        session.action('Map')
      }
    }
  }
}
