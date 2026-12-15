import { input } from './input'
import * as T from 'three'
import { MeshBVH, acceleratedRaycast } from 'three-mesh-bvh'
import { V, clamp, bake, box, group, surface } from './art'
export const obstacles = [
  // X, Z, width, depth, height
  [-9, -5, 3.9, 4.6, 3.8],
  [9, 4, 3, 4, 2.5],
  [6, -9, 2.9, 2, 1.45],
  [-7, 9, 3.5, 2.1, 1.6],
  [-12, 5, 2, 2, 1.2],
  [12, -5, 1.8, 2, 1.1],
]
export const params = new URLSearchParams(location.search)
export const safe = params.has('safe')
export type RAPIER = typeof import('@dimforge/rapier3d-compat')
export async function physics() {
  if (safe) return
  try {
    const work = import('@dimforge/rapier3d-compat').then(async (r) => {
      await r.init()
      return r
    })
    let timer: number
    return await Promise.race([
      work,
      new Promise<never>((_, no) => (timer = window.setTimeout(() => no(Error('Rapier')), 3800))),
    ]).finally(() => clearTimeout(timer))
  } catch {
    document.getElementById('notice')!.textContent =
      'Rapier unavailable · using local collision fallback'
  }
}
export class Motion {
  pos = new V(0, 0, 6)
  vel = new V()
  yaw = 0
  pitch = -0.123
  dash = 0
  step = 0
  moving = 0
  wall: T.Mesh
  keys = input.keys
  stick = input.stick
  debugRender?: () => { vertices: Float32Array; colors: Float32Array }
  simulate?: (delta: T.Vector3) => void
  constructor(r?: RAPIER) {
    const g = group(new T.Group()),
      m = surface(0)
    for (const [x, z, w, d, h] of obstacles) box(g, m, x, h / 2, z, w, h, d)
    bake(g)
    this.wall = g.children[0] as T.Mesh
    this.wall.geometry.boundsTree = new MeshBVH(this.wall.geometry)
    this.wall.raycast = acceleratedRaycast
    if (!r) return
    const world = new r.World({ x: 0, y: 0, z: 0 })
    this.debugRender = () => world.debugRender()
    for (const [x, z, w, d, h] of obstacles)
      world.createCollider(r.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(x, h / 2, z))
    const body = world.createCollider(r.ColliderDesc.capsule(0.59, 0.32).setTranslation(0, 0.94, 6))
    const controller = world.createCharacterController(0.015)
    world.step()
    this.simulate = (delta) => {
      body.setTranslation({ x: this.pos.x, y: this.pos.y + 0.94, z: this.pos.z })
      world.step()
      controller.computeColliderMovement(body, delta)
      const v = controller.computedMovement()
      this.pos.x += v.x
      this.pos.y += v.y
      this.pos.z += v.z
    }
  }
  aim(x: number, y: number) {
    this.yaw -= x * 0.00245
    this.pitch = clamp(this.pitch - y * 0.0022, -1.05, 1.18)
  }
  tick(dt: number) {
    this.yaw -= input.steering * dt * 1.8
    const cs = Math.cos(this.yaw),
      sn = Math.sin(this.yaw)
    const f = input.forward, a = input.manualTurn
    const v = new V(cs * a - sn * f, 0, -cs * f - sn * a).clampLength(0, 1)
    this.dash -= dt
    if ((this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) && this.dash <= 0) {
      this.dash = 1.3
      this.keys.delete('ShiftLeft')
      this.keys.delete('ShiftRight')
    }
    if (this.dash > 1.12 && v.lengthSq() < 0.01) v.set(-sn, 0, -cs)
    v.multiplyScalar(this.dash > 1.12 ? 17 : input.running ? 8.6 : 5.4)
    if (input.jump && this.pos.y < 0.01) {
      this.vel.y = 6.2
      this.keys.delete('Space')
    }
    v.y = this.vel.y - 18 * dt
    this.vel.y = v.y
    this.vel.lerp(v, 1 - Math.exp(-18 * dt))
    this.moving = Math.min(1, Math.hypot(this.vel.x, this.vel.z) / 5)
    this.step += dt * this.moving * 11
    // No geometry moves on the roof. Let the grounded capsule sleep after it stops.
    if (this.pos.y === 0 && this.vel.y <= 0 && this.moving < 0.0001) {
      this.vel.set(0, 0, 0)
      return
    }
    const delta = this.vel.clone().multiplyScalar(dt)
    if (this.simulate) this.simulate(delta)
    else {
      this.pos.add(delta)
      for (const [x, z, w, d, h] of obstacles) {
        const dx = this.pos.x - x,
          dz = this.pos.z - z,
          X = w / 2 + 0.335 - Math.abs(dx),
          Z = d / 2 + 0.335 - Math.abs(dz)
        if (X > 0 && Z > 0 && this.pos.y < h) {
          if (X < Z) this.pos.x += Math.sign(dx) * X
          else this.pos.z += Math.sign(dz) * Z
        }
      }
    }
    if (this.pos.y <= 0) {
      this.pos.y = 0
      this.vel.y = 0
    }
    this.pos.x = clamp(this.pos.x, -13.4, 13.4)
    this.pos.z = clamp(this.pos.z, -12.45, 12.45)
  }
  camera(cam: T.PerspectiveCamera) {
    cam.rotation.set(this.pitch, this.yaw, 0, 'YXZ')
    const p = this.pos.clone().add(new V(0, 1.64 + Math.sin(this.step * 2) * this.moving * 0.026, 0))
    const offset = new V(Math.min(0.98, cam.aspect * 0.68), 0.17, 2.7).applyQuaternion(cam.quaternion)
    const hit = new T.Raycaster(p, offset.clone().normalize(), 0, offset.length() + 0.2).intersectObject(
      this.wall,
      false,
    )[0]
    if (hit) offset.setLength(Math.max(0.07, hit.distance - 0.22))
    cam.position.copy(p).add(offset)
    cam.position.y = Math.max(0.32, cam.position.y)
    cam.updateMatrixWorld()
    return offset.length() > 0.89
  }
}
