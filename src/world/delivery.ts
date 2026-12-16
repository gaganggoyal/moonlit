import * as T from 'three'
import { read, session, store } from '../profile'
import type { Sound } from '../sound'

export const deadline = 300
export const floodEdge = 144
const stop = (name: string, x: number, z: number, step: string, ride = 1, board = false) =>
  ({name, x, z, y: board ? 1.15 : 4.6, step, ride, board})
export const stops = [
  stop('Rescue car', 24, 3, 'Enter the rescue car', 1, true),
  stop('Pharmacy', 24, -48, 'Collect medicine'),
  stop('North Clinic', 24, -408, 'Supply North Clinic'),
  stop('West Depot', -72, -408, 'Pick up blankets'),
  stop('South Basin', -72, 360, 'Supply South Basin'),
  stop('Pump house', 24, 360, 'Collect clean water'),
  stop('Market quay', 24, -9, 'Park by the quay'),
  stop('Rescue boat', 29, -15, 'Board the rescue boat', 3, true),
  stop('East Docks', 264, -24, 'Cross the flood', 3),
  stop('Dock hospital', 264, -456, 'Supply the hospital', 3),
  stop('Flood gate', 168, -456, 'Collect evacuees', 3),
  stop('Basin shelter', 168, 264, 'Land at the shelter', 3),
]
export const streetSteps = stops.map(s => s.step)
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
  elapsed = 0
  get complete() { return this.stage === stops.length }
  get remaining() { return Math.max(0, Math.ceil(deadline - this.elapsed)) }
  marker = checkpoint()
  constructor(scene: T.Scene) {
    scene.add(this.marker)
  }
  reset() {
    this.elapsed = this.stage = 0
    this.marker.visible = false
  }
  update(p: T.Vector3, ride: number, audio: Sound, dt: number) {
    const stop = stops[this.stage]
    if (!stop) return
    if (this.stage && (this.elapsed += dt) >= deadline) {
      session.finish('Rescue time expired', deadline, false, 'street')
      return
    }
    if (ride === stop.ride && (stop.board || Math.hypot(stop.x - p.x, stop.z - p.z) <= pickupRadius)) {
      this.stage++
      audio.play(470, this.complete ? 1280 : 870, .48, .24)
      const next = stops[this.stage]
      this.marker.visible = !!next && !next.board
      if (next) this.marker.position.set(next.x, 0, next.z)
      else {
        store('deliveries', String(Number(read('deliveries', '0')) + 1))
        session.finish('Evacuees ashore', this.elapsed, true, 'street')
      }
    }
  }
}
