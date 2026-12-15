import * as T from 'three'
import { bake, basic, box, cyl, group, mesh, oval, rod, surface, V, clamp, TAU, random } from './art'
import { glow } from './city'
import { weather } from './weather'
import type { Sound } from './sound'

function aircraft(scene: T.Scene, cargo: boolean) {
  const root = group(scene),
    g = group(root),
    hull = surface(cargo ? 0x8c999c : 0x486385, 0.24, 0.46),
    black = surface(0x091e32, 0.12, 0.65),
    gold = surface(0xe88119, 0.31),
    ice = basic(0x46edff, 2.4)
  const r = cargo ? 0.86 : 0.48
  rod(g, hull, [-3.3, 0, 0], [2.3, 0, 0], r * 0.72, r, 22)
  rod(g, hull, [2.3, 0, 0], [4.6, 0, 0], r, 0.033, 22)
  oval(g, black, 2.04, r * 0.76, 0, 1.16, r * 0.55, r * 0.78)
  for (const s of [-1, 1]) {
    const w = cargo ? 6.8 : 3.6
    const wing = new T.Shape()
    wing.moveTo(1.91, 0)
    wing.lineTo(-1.74, w * s)
    wing.lineTo(-2.4, w * s)
    wing.lineTo(-2.26, 0)
    const m = mesh(
      g,
      new T.ExtrudeGeometry(wing, { depth: 0.11, bevelEnabled: false }),
      hull,
      0,
      cargo ? 0.43 : 0,
    )
    m.rotation.x = Math.PI / 2
    box(g, gold, -2, cargo ? 0.4 : -0.045, w * s, 0.65, 0.14, 0.18)
    box(g, ice, -0.46, 0.03, s * r * 0.974, 2.38, 0.056, 0.051)
    const fin = box(g, hull, -2.82, 0.67, s * 0.68, 0.91, 1.67, 0.094)
    fin.rotation.z = 0.48
    fin.rotation.x = s * 0.39
    box(g, gold, -3.12, 1.31, s * 0.94, 0.96, 0.16, 0.11).rotation.z = 0.03
    box(g, hull, -3.03, 0.12, s * 0.99, 1.17, 0.12, 1.88).rotation.y = s * 0.36
    const z = s * (cargo ? 2.41 : 0.59)
    rod(g, hull, [-3.37, 0.04, z], [0.92, 0.04, z], 0.34, 0.46, 16)
    rod(g, black, [-3.55, 0.04, z], [-3.21, 0.04, z], 0.31, 0.34)
    if (!cargo) {
      rod(g, basic(0xff9739, 7), [-3.56, 0.04, z], [-3.66, 0.04, z], 0.279, 0.24)
      const trail = basic(0xff7c45, 2)
      trail.transparent = true
      trail.opacity = 0.49
      trail.blending = T.AdditiveBlending
      trail.depthWrite = false
      rod(g, trail, [-3.67, 0.04, z], [-5.79, 0.04, z], 0.233, 0.005)
      glow(root, -3.81, 0.04, z, 0xff7627, 4, 1.85, 1)
      const vapour = basic(0xbbdfff)
      vapour.transparent = true
      vapour.opacity = 0.18
      vapour.depthWrite = false
      rod(g, vapour, [-2.32, 0, s * w], [-14, 0.46, s * w], 0.043, 0.22)
    }
  }
  bake(g)
  const beacons = [-1, 1].map((s) =>
    glow(root, -2, 0.13, s * (cargo ? 6.8 : 3.6), s > 0 ? 0xff1624 : 0x23ffc8, 1),
  )
  root.visible = false
  return { root, beacons }
}
export function aviation(scene: T.Scene, audio: Sound) {
  const jets = [aircraft(scene, false), aircraft(scene, false)],
    cargo = aircraft(scene, true)
  const supply = group(scene),
    canopy = group(supply),
    cream = surface(0xbdbfb1),
    orange = surface(0xdf5518),
    line = surface(0x63727b)
  for (let j = 0; j < 10; j++) {
    const a = (j * TAU) / 10
    const panel = mesh(
      canopy,
      new T.SphereGeometry(1.72, 6, 10, a, TAU / 10, 0, 1.46),
      j % 2 ? cream : orange,
      0,
      3.47,
      0,
    )
    panel.scale.y = 0.62
    panel.material.side = T.DoubleSide
    rod(canopy, line, [-1.7 * Math.cos(a), 3.57, 1.7 * Math.sin(a)], [0, 0.48, 0], 0.015)
  }
  bake(canopy)
  box(supply, surface(0x22453d), 0, 0, 0, 1, 0.91, 1, 0.048)
  for (const x of [-0.34, 0.34]) box(supply, orange, x, 0, 0, 0.113, 0.94, 1.03)
  box(supply, basic(0x41ffc9, 3), 0, 0.09, 0, 1.02, 0.066, 1.02)
  glow(supply, 0, 0.55, 0, 0x57ffc6, 2.5)
  supply.visible = false
  const target = new V(),
    mark = group(scene)
  const amber = basic(0xff6c16, 4)
  for (const radius of [1.72, 1.89, 3.46])
    mesh(mark, new T.RingGeometry(radius - 0.04, radius, 80), amber).rotation.x = -Math.PI / 2
  const beam = basic(0xff8624, 2)
  beam.transparent = true
  beam.opacity = 0.5
  cyl(mark, beam, 0, 3, 0, 0.022, 6)
  mark.visible = false
  const blast = group(scene),
    r = random(213),
    flash = new T.PointLight(0xff7011, 0, 27)
  scene.add(flash)
  blast.visible = false
  const plume = Array.from({ length: 30 }, () => {
    const s = glow(blast, 0, 0, 0, r() < 0.39 ? 0xff5d0e : 0xffcc57, 1)
    return { s, v: new V(r() - 0.5, r() * 0.98, r() - 0.5), size: 2 + r() * 4 }
  })
  const sparks = new T.InstancedMesh(new T.BoxGeometry(), basic(0xffab32, 5), 340),
    temp = new T.Object3D()
  const vectors = Array.from({ length: sparks.count }, () =>
    new V(r() - 0.5, r() * 0.86, r() - 0.5).multiplyScalar(8 + r() * 18),
  )
  blast.add(sparks)
  let elapsed = 0,
    pass = 3,
    cooldown = 0,
    strike = -1,
    explosion = 10,
    heard = false,
    drop = 14,
    delivered = false
  const state = {
    supply,
    cooldown: 0,
    shake: 0,
    slow: 0,
    landed: false,
    cueSupply() {
      if (import.meta.env.DEV) {
        drop = elapsed + 0.9
        delivered = false
        supply.visible = false
        canopy.visible = true
      }
    },
    strikeAt(p: T.Vector3) {
      if (cooldown > 0) return
      target.copy(p)
      target.x = clamp(p.x, -12, 12)
      target.z = clamp(p.z, -11, 11)
      target.y = 0.049
      mark.position.copy(target)
      mark.visible = true
      cooldown = 19
      pass = elapsed + 2
      strike = pass
      heard = false
      audio.play(540, 1080, 0.47, 0.18)
    },
    tick(dt: number, player: T.Vector3, onBlast: (p: T.Vector3) => void, pick: () => void) {
      elapsed += dt
      state.cooldown = cooldown = Math.max(0, cooldown - dt)
      let pt = elapsed - pass
      if (pt > 3.5) {
        pass = elapsed + 17
        heard = false
      }
      if (pt >= -1.32 && !heard) {
        audio.jet()
        heard = true
      }
      weather.gust.value = Math.exp(-pt * pt * 1.43)
      state.shake = weather.gust.value * 0.04
      jets.forEach(({ root, beacons }, j) => {
        const d = pt - j * 0.235
        root.visible = Math.abs(d) < 2.9
        const dive = Math.min(18, d * d * 5)
        root.position.set(d * 36, 6.19 + j * 1.92 + dive, -7.64 - j * 6.38 - d * 6)
        root.rotation.set(0.28 - j * 0.52, 0.17, clamp(d * 0.31, -0.52, 0.52))
        beacons.forEach((o) => (o.visible = elapsed % 1.22 < 0.26))
      })
      if (strike > 0 && elapsed >= strike) {
        strike = -1
        mark.visible = false
        explosion = 0
        blast.position.copy(target)
        flash.position.copy(target)
        flash.position.y = 2.4
        state.slow = 1
        onBlast(target)
        audio.boom()
      }
      explosion += dt
      const a = explosion
      blast.visible = a < 1.53
      flash.intensity = 590 * Math.exp(-a * 5)
      weather.heat.value = Math.exp(-a * 6)
      weather.shock.value.set(target.x, a < 1.54 ? a * 23 : -100, target.z)
      if (blast.visible) {
        state.shake += 0.16 * Math.exp(-a * 4)
        plume.forEach(({ s, v, size }) => {
          s.position.copy(v).multiplyScalar(0.65 + 6 * a)
          s.position.y += 0.36
          s.scale.setScalar(size * (0.84 + a * 1.42))
          s.material.opacity = Math.exp(-a * 3.8) * 0.87
        })
        vectors.forEach((v, i) => {
          temp.position.copy(v).multiplyScalar(a)
          temp.position.y -= 9 * a * a
          temp.scale
            .set(0.033, 0.033, 0.27 + v.length() * 0.027)
            .multiplyScalar(Math.max(0, 1 - a * 0.72))
          temp.lookAt(temp.position.clone().add(v))
          temp.updateMatrix()
          sparks.setMatrixAt(i, temp.matrix)
        })
        sparks.instanceMatrix.needsUpdate = true
      }
      const flight = elapsed - drop
      cargo.root.visible = Math.abs(flight) < 6
      cargo.root.position.set(-flight * 16, 17, -24 + flight * 2)
      cargo.root.scale.setScalar(1.62)
      cargo.root.rotation.y = Math.PI + 0.12
      cargo.beacons.forEach((o) => (o.visible = flight % 1 < 0.3))
      if (flight >= 0 && !delivered) {
        supply.visible = true
        const f = clamp(flight / 8, 0, 1)
        supply.position.set(-3.3 * f + Math.sin(flight * 2) * (1 - f), 0.48 + (1 - f) * 15, -24 + 21 * f)
        canopy.visible = f < 1
        state.landed = f === 1
        if (f === 1 && supply.position.distanceTo(player) < 1.92) {
          pick()
          audio.play(310, 1120, 0.35, 0.2)
          delivered = true
          supply.visible = state.landed = false
        }
      }
      if (flight > 41) {
        drop = elapsed + 6
        delivered = false
        supply.visible = state.landed = false
      }
    },
  }
  return state
}
