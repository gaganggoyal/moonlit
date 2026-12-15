import * as T from 'three'
import { V, basic, random, surface } from './art'
import { glow } from './city'
import type { Night } from './night'
import type { Sound } from './sound'

export function feedback(scene: T.Scene, audio: Sound, n: Night) {
  const trail = new T.Mesh(new T.CylinderGeometry(0.009, 0.006, 1, 5), basic(0xffd77c, 3))
  const cap = new T.InstancedMesh(
    new T.CylinderGeometry(0.018, 0.018, 0.076, 7),
    surface(0xf7ab30, 0.25, 0.62),
    32,
  )
  scene.add(cap, trail)
  const spark = glow(scene, 0, 0, 0, 0xffba48, 0.98),
    impact = glow(scene, 0, 0, 0, 0xff9120, 1.26)
  const r = random(137),
    temp = new T.Object3D()
  const shells = Array.from({ length: 32 }, (_, i) => {
    const steam = glow(scene, 0, 0, 0, 0xd5efff, 0.25)
    steam.visible = false
    return { p: new V(0, -99, 0), v: new V(), age: 10, steam }
  })
  let i = 0,
    age = 10,
    beat = 0,
    drop = 0,
    note = 0,
    bar = 0,
    steps = 0
  return {
    shot(p: T.Vector3, target: T.Vector3) {
      age = 0
      n.recoil = 0.128
      const v = target.clone().sub(p)
      trail.scale.y = v.length()
      trail.position.copy(p).lerp(target, 0.5)
      trail.quaternion.setFromUnitVectors(new V(0, 1, 0), v.normalize())
      spark.position.copy(p)
      impact.position.copy(target)
      const shell = shells[i++ % shells.length]
      shell.age = 0
      shell.p.copy(p).addScaledVector(v, -0.61)
      shell.v.set(1.5 + r(), 1 + r(), 0.66).applyAxisAngle(new V(0, 1, 0), n.move.yaw)
      audio.play(n.gun === 2 ? 630 : 2900, 120, n.gun === 1 ? 0.72 : 0.31, 0.89, true)
      audio.play(n.gun === 2 ? 329 : 158, 37, 0.26, 0.39)
      audio.play(3700, 2530, 0.19, 0.048, false, 0.65, 0.004, 0.53)
    },
    tick(dt: number) {
      age += dt
      trail.visible = age < 0.048
      spark.visible = impact.visible = age < 0.119
      spark.material.opacity = impact.material.opacity = 2 * Math.exp(-age * 29)
      n.recoil = Math.max(0, n.recoil - dt)
      shells.forEach(({ p, v, age, steam }, j) => {
        if (age > 4) return
        shells[j].age += dt
        v.y -= 9.81 * dt
        p.addScaledVector(v, dt)
        if (p.y < 0.025) {
          p.y = 0.025
          v.y = Math.abs(v.y) * 0.31
          v.x *= 0.6
          v.z *= 0.6
        }
        temp.position.copy(p)
        temp.rotation.set(p.y < 0.04 ? Math.PI / 2 : age * 14, age * 3, age * 8)
        temp.scale.setScalar(Math.min(1, (4 - age) * 3))
        temp.updateMatrix()
        cap.setMatrixAt(j, temp.matrix)
        steam.visible = age < 1.22
        steam.position.copy(p)
        steam.position.y += age * 0.13
        steam.material.opacity = 0.22 * (1 - age / 1.22)
      })
      cap.count = Math.min(32, i)
      cap.instanceMatrix.needsUpdate = true
      if ((drop -= dt) < 0) {
        drop = 0.062 + r() * 0.27
        audio.play(1650 + r() * 3100, 880, 0.083, 0.043, true, 0, 0.003, r() * 2 - 1)
        if (r() > 0.63) audio.play(656, 1430, 0.146, 0.018, false, 0, 0.01, r() * 2 - 1)
      }
      if ((steps -= dt) < 0 && n.move.moving > 0.3) {
        steps = 0.28
        audio.play(632, 92, 0.22, 0.23, true)
      }
      if ((beat -= dt) < 0 && n.hp < 32) {
        beat = 0.67
        audio.play(72, 43, 0.35, 0.37)
        audio.play(65, 43, 0.28, 0.26, false, 0.19)
      }
      if ((note -= dt) < 0) {
        const freq = [55, 55, 82.41, 73.42, 55, 65.41, 49, 41.2][bar % 8]
        note = 1.47
        bar++
        audio.play(freq, freq * 1.001, 4, 0.096, false, 0, 0.54)
        audio.play(freq * 3, freq * 3.004, 3, 0.028, false, 0.28, 0.36, 0.3)
        audio.play(94, 39, 0.5, 0.123)
        if (bar % 2 === 0) audio.play(120, 70, 0.28, 0.093, false, 0.73)
      }
    },
  }
}
