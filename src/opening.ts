import * as T from 'three'
import { V, rod, bake, group, random, basic, clamp, painted } from './art'
import { env } from './city'
import type { Sound } from './sound'
import { params, safe } from './motion'

export function opening(
  scene: T.Scene,
  cam: T.PerspectiveCamera,
  gl: T.WebGLRenderer,
  sun: T.DirectionalLight,
  audio: Sound,
) {
  const random01 = random(756),
    lightning = group(scene)
  const white = basic(0xb8eeff, 13)
  white.fog = false
  function fork(start: T.Vector3, end: T.Vector3, n: number, r: number) {
    let p = start.clone()
    for (let i = 1; i <= n; i++) {
      const q = start.clone().lerp(end, i / n)
      q.x += random01() * 2.1 - 1
      q.z += random01() * 1.7
      rod(lightning, white, p.toArray(), q.toArray(), r, r * 0.95, 5)
      if (r > 0.07 && random01() < 0.24)
        fork(q, q.clone().add(new V(random01() * 29 - 14, -9 - random01() * 8, 1)), 11, 0.035)
      p = q
    }
  }
  fork(new V(-21, 47, -39), new V(-13, -5, -35), 42, 0.099)
  bake(lightning)
  gl.shadowMap.enabled = !safe
  gl.shadowMap.type = T.BasicShadowMap
  sun.castShadow = !safe
  sun.shadow.mapSize.set(1024, 1024)
  sun.position.set(-13, 18, -10)
  Object.assign(sun.shadow.camera, { left: -23, right: 23, bottom: -23, top: 23, near: 0.1, far: 60 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias = -0.00072
  sun.shadow.autoUpdate = false
  sun.shadow.needsUpdate = true
  let next = 2.75,
    age = 12,
    skip = ['skip', 'wet', 'pool', 'target', 'watch'].some((k) => params.has(k))
  const intro = document.getElementById('intro')!,
    ui = document.getElementById('ui')!
  const cloud = painted(256, 256, (c) => {
    for (let i = 0; i < 170; i++) {
      const x = random01() * 146 + 55,
        y = random01() * 146 + 55,
        r = random01() * 50
      const g = c.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, '#b9daef3a')
      g.addColorStop(1, '#bce9ff00')
      c.fillStyle = g
      c.fillRect(0, 0, 256, 256)
    }
  })
  const wisps = Array.from({ length: 8 }, (_, j) => {
    const s = new T.Sprite(new T.SpriteMaterial({ map: cloud, transparent: true, depthWrite: false }))
    s.position.set(random01() * 24 - 14, 6 + random01() * 9, 7 + random01() * 8)
    s.scale.set(23, 11, 1)
    scene.add(s)
    return s
  })
  return {
    skip: () => {
      skip = true
    },
    tick(t: number, dt: number) {
      age += dt
      if (t > next) {
        age = 0
        lightning.position.x = next < 5 ? 0 : random01() * 47 - 17
        next = t + 6 + random01() * 9
        audio.boom(0.64 + random01() * 0.56)
        sun.shadow.needsUpdate = true
      }
      const intensity =
        Math.exp(-age * 13) +
        Math.exp(-Math.abs(age - 0.186) * 36) * 0.89 +
        Math.exp(-Math.abs(age - 0.32) * 43) * 0.47
      lightning.visible = intensity > 0.048
      env.bolt.value = intensity
      sun.intensity = 1.54 + intensity * 9 + env.dawn.value * 2.6
      if (intensity > 0.13) sun.shadow.needsUpdate = true
      const u = skip ? 1 : clamp(t / 5.8, 0, 1),
        f = 1 - u * u * (3 - 2 * u)
      for (const o of wisps) {
        o.visible = u < 0.64
        o.position.x += dt * 2.3
        o.material.opacity = 0.13 * clamp(1 - u * 1.85, 0, 1)
      }
      ui.classList.toggle('arrival', u < 1)
      intro.style.opacity = skip
        ? '0'
        : String(clamp((t - 3.21) * 1.8, 0, 1) * clamp((6.55 - t) * 1.56, 0, 1))
      if (u === 1) return
      const end = cam.getWorldDirection(new V()).multiplyScalar(16).add(cam.position)
      cam.position.lerp(new V(-4, 11.6, 19.8), f)
      cam.position.x += Math.sin(u * Math.PI) * 2.2
      cam.lookAt(end.lerp(new V(1, 2.75, -3), f))
      cam.updateMatrixWorld()
    },
  }
}
