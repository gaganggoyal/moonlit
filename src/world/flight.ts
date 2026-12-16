import * as T from 'three'
import {
  V,
  group,
  bake,
  box,
  cyl,
  mesh,
  oval,
  rod,
  clamp,
  painted,
  basic,
  surface,
  mix,
  TAU,
} from '../art'
import { env, glow } from '../city'
import { weather } from '../weather'
import { params } from '../motion'
import { height, ranges } from './range'
import { at } from './ring'
import { forward } from './street'
import { input } from '../input'
import type { World } from './index'
import { session } from '../profile'

export function craft(light = false) {
  const root = new T.Group(),
    g = group(root),
    steel = surface(0x657181, 0.2, 0.61),
    white = surface(0xf4f2e3, 0.29),
    blue = surface(0x116d7d, 0.24, 0.28),
    gold = surface(0xff8a12, 0.21, 0.41),
    glass = surface(0x072135, 0.13, 0.45)
  const flaps: T.Mesh[] = [],
    gear = group(root),
    prop = group(root, 0, 0, -6.61)
  const body = new T.LatheGeometry(
    [
      [0, -6.56],
      [0.48, -6.24],
      [0.88, -5.42],
      [1.1, -4.34],
      [1.18, -3.45],
      [1.16, 2],
      [1.04, 3.11],
      [0.68, 4.97],
      [0.38, 6.85],
      [0.19, 7.43],
      [0, 7.52],
    ].map(([r, y]) => new T.Vector2(r, y)),
    40,
  )
  mesh(g, body, white).rotation.x = Math.PI / 2
  oval(g, glass, 0, 0.56, -4.68, 0.87, 0.493, 1.12)
  oval(g, blue, 0, -0.35, 0.12, 1.122, 0.881, 5.39)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 8; j++) {
      oval(g, steel, s * 1.112, 0.318, -3.28 + j * 0.787, 0.084, 0.262, 0.22)
      oval(g, glass, s * 1.131, 0.318, -3.28 + j * 0.787, 0.08, 0.226, 0.187)
    }
    rod(g, gold, [s * 1.154, -0.089, -3.8], [s * 1.164, -0.089, 2.28], 0.058)
    const shape = new T.Shape()
    shape.moveTo(0.37 * s, -1.45)
    shape.lineTo(8.2 * s, light ? -0.79 : 2.16)
    shape.lineTo(8.24 * s, 3.16)
    shape.lineTo(0.38 * s, 2.04)
    const wing = mesh(
      g,
      new T.ExtrudeGeometry(shape, {
        depth: 0.13,
        bevelSegments: 2,
        bevelSize: 0.056,
        bevelThickness: 0.056,
      }),
      white,
      0,
      -0.49,
      0,
    )
    wing.rotation.x = Math.PI / 2
    wing.rotation.y = s * 0.062
    if (!light) {
      const winglet = box(g, blue, s * 8.37, 0.64, 2.89, 0.112, 1.86, 0.819, 0.051)
      winglet.rotation.z = -s * 0.338
      winglet.rotation.x = 0.36
      box(g, gold, s * 8.61, 1.38, 3.19, 0.161, 0.22, 0.82).rotation.z = -s * 0.34
      const x = s * 1.81
      box(g, blue, s * 1.28, 0.26, 3.39, 1.34, 0.22, 1.34)
      rod(g, blue, [x, 0.42, 2.12], [x, 0.56, 4.96], 0.699, 0.51, 24)
      rod(g, steel, [x, 0.42, 2.02], [x, 0.43, 2.32], 0.663, 0.69, 24)
      rod(g, steel, [x, 0.56, 4.86], [x, 0.57, 5.23], 0.497, 0.418, 28)
      rod(g, glass, [x, 0.57, 5.222], [x, 0.57, 5.26], 0.355, 0.362, 28)
      rod(g, glass, [x, 0.41, 2.012], [x, 0.41, 2.031], 0.54, 0.536)
    }
    const flap = box(root, steel, s * 3.91, -0.323, 2.61, 4.71, 0.097, 0.368)
    flap.rotation.y = -s * 0.14
    flap.rotation.z = s * 0.061
    flaps.push(flap)
    box(g, white, 1.56 * s, light ? 0.39 : 2.84, 6.64, 3.16, 0.139, 0.94, 0.043).rotation.y = -s * 0.29
    box(g, blue, 2.94 * s, light ? 0.39 : 2.84, 7.024, 0.36, 0.148, 0.94)
    rod(gear, steel, [1.39 * s, -0.47, 1], [1.64 * s, -1.92, 1], 0.079)
    cyl(gear, glass, 1.66 * s, -1.92, 1, 0.409, 0.29).rotation.z = Math.PI / 2
    cyl(gear, steel, 1.82 * s, -1.92, 1, 0.201, 0.08).rotation.z = Math.PI / 2
    oval(g, basic(s > 0 ? 0x37ffc5 : 0xff2918, 5), s * 8.21, 0.014, 2.68, 0.086, 0.078, 0.127)
    for (let j = 0; j < 5; j++)
      rod(
        g,
        steel,
        [s * (1.95 + j * 1.12), -0.52 + 0.061 * j, light ? -0.8 : -0.72 + j * 0.52],
        [s * (1.95 + j * 1.12), -0.52 + 0.061 * j, 2.09 + j * 0.164],
        0.008,
      )
  }
  rod(gear, steel, [0, -0.67, -4.44], [0, -2.05, -4.44], 0.076)
  cyl(gear, glass, 0, -2.01, -4.44, 0.32, 0.24).rotation.z = Math.PI / 2
  box(g, blue, 0, 1.42, 6.05, 0.21, 3.95, 1.69, 0.09).rotation.x = 0.49
  box(g, gold, 0, 2.28, 6.42, 0.226, 0.515, 1.86).rotation.x = 0.49
  if (light) {
    for (let i = 0; i < 2; i++)
      box(prop, glass, 0, 0, 0, 0.18, 3.69, 0.111).rotation.z = (i * Math.PI) / 2
    root.scale.setScalar(0.71)
  }
  gear.name = 'gear'
  bake(g)
  bake(gear)
  const reg = basic(0xffffff)
  reg.map = painted(512, 96, (c) => {
    c.fillStyle = '#146979'
    c.fillRect(0, 0, 512, 96)
    c.fillStyle = '#fff2cb'
    c.font = 'bold 60px Arial'
    c.fillText(light ? 'NIMBUS   27' : 'VARUNA   09', 32, 70)
  })
  for (const s of [-1, 1])
    mesh(root, new T.PlaneGeometry(1.28, 0.246), reg, s * 0.116, 1.875, 6.36).rotation.y =
      (s * Math.PI) / 2
  return { root, gear, flaps, prop, beacon: glow(root, 0, 3.12, 6.89, 0xff4d22, 1.73) }
}
function panel() {
  const root = new T.Group(),
    body = group(root),
    dark = surface(0x0c1622, 0.57),
    metal = surface(0x546574),
    cream = surface(0xada991),
    amber = basic(0xffb336, 1.34)
  box(body, dark, 0, -0.896, -1.1, 3.58, 1.31, 0.44, 0.094)
  box(body, dark, 0, -0.231, -1.14, 3.78, 0.128, 0.76, 0.058)
  box(body, dark, 0, 0.902, -1.26, 4, 0.197, 0.62)
  for (const s of [-1, 1]) {
    rod(body, dark, [s * 1.29, -0.28, -1.11], [s * 0.981, 1.21, -1.37], 0.095)
    rod(body, cream, [s * 1.32, -0.28, -1.11], [s * 1.01, 1.21, -1.37], 0.069)
    for (let i = 0; i < 8; i++) {
      const x = s * (0.12 + i * 0.123)
      cyl(body, metal, x, -0.26, -0.831, 0.029, 0.097).rotation.x = Math.PI / 2
      box(body, amber, x, -0.213, -0.76, 0.041, 0.011, 0.02)
    }
  }
  bake(body)
  for (const side of [-1, 1])
    for (let j = 0; j < 4; j++) {
      const a = basic(0xaceaff, 1.18)
      box(root, a, side * (1.03 + j * 0.09), -0.462, -0.899, 0.038, 0.04, 0.03)
      box(root, metal, side * (1.03 + j * 0.09), -0.554, -0.901, 0.046, 0.13, 0.067)
      box(root, metal, side * (0.27 + j * 0.096), -0.912, -0.851, 0.071, 0.093, 0.099)
    }
  const tex = painted(1024, 320, () => {}),
    m = basic(0xffffff, 1.56)
  m.map = tex
  mesh(root, new T.PlaneGeometry(1.79, 0.527), m, 0, -0.589, -0.852)
  const c = tex.image.getContext('2d') as CanvasRenderingContext2D
  function paint(p: T.Vector3, speed: number, yaw: number, pitch: number, roll: number) {
    c.fillStyle = '#040d15'
    c.fillRect(0, 0, 1024, 320)
    c.save()
    c.beginPath()
    c.rect(8, 6, 494, 302)
    c.clip()
    c.translate(250, 152)
    c.rotate(-roll)
    c.translate(0, pitch * 343)
    c.fillStyle = '#186298'
    c.fillRect(-420, -430, 840, 430)
    c.fillStyle = '#744323'
    c.fillRect(-420, 0, 840, 430)
    c.fillStyle = 'white'
    for (let i = -12; i <= 12; i++) c.fillRect(i % 2 ? -28 : -56, i * 24, i % 2 ? 56 : 112, 2)
    c.restore()
    c.fillStyle = '#03111edb'
    c.fillRect(12, 10, 87, 294)
    c.fillRect(400, 10, 101, 294)
    c.font = '19px monospace'
    c.fillStyle = '#defaff'
    for (let j = -3; j < 4; j++) {
      c.fillText(String(Math.round(speed * 1.94) + j * 10), 32, 162 - j * 39)
      c.fillText(String(Math.round(p.y * 3.28) + j * 100), 419, 162 - j * 39)
    }
    c.fillStyle = '#ffdc58'
    c.fillRect(196, 149, 106, 7)
    c.fillText('KTS', 29, 28)
    c.fillText('FT', 439, 28)
    c.save()
    c.translate(771, 172)
    c.rotate(yaw)
    c.fillStyle = '#123739'
    c.beginPath()
    c.moveTo(-228, -142)
    c.lineTo(-79, -128)
    c.lineTo(-130, -15)
    c.lineTo(-47, 90)
    c.lineTo(-185, 106)
    c.closePath()
    c.fill()
    c.strokeStyle = '#2c7471'
    c.lineWidth = 2
    for (let i = -5; i <= 5; i++) {
      c.beginPath()
      c.arc(0, 0, Math.abs(i) * 46, 0, TAU)
      c.stroke()
    }
    c.strokeStyle = '#d267dc'
    c.lineWidth = 5
    c.beginPath()
    c.moveTo((-480 - p.x) * 0.12, (-3150 - p.z) * 0.12)
    c.lineTo((-480 - p.x) * 0.12, (350 - p.z) * 0.12)
    c.stroke()
    c.restore()
    c.fillStyle = '#7affc4'
    c.font = 'bold 24px monospace'
    c.fillText('HIMTAL    ' + Math.round((360 - (yaw * 180) / Math.PI) % 360) + '°', 553, 36)
    c.fillText('▲', 764, 173)
    c.fillText((Math.hypot(p.x + 480, p.z + 3150) / 1000).toFixed(1) + ' KM', 848, 286)
    c.font = 'bold 17px monospace'
    c.fillStyle = '#f3dfac'
    c.fillText('FLIGHT  /  09', 540, 292)
    tex.needsUpdate = true
  }
  return { root, paint }
}
function cabin() {
  const g = new T.Group(),
    cream = surface(0xffebca),
    trim = surface(0x794625, 0.29),
    dark = surface(0x253141),
    lamp = basic(0xffbe62, 3)
  box(g, dark, 0, -1, 0, 3.45, 0.13, 9)
  box(g, cream, 0, 1.29, 0, 3.6, 0.19, 9)
  for (const s of [-1, 1]) {
    for (const y of [-0.71, 0.969]) box(g, cream, 1.53 * s, y, 0, 0.27, 0.86, 9)
    box(g, lamp, 1.25 * s, 1.18, 0, 0.061, 0.063, 9)
    box(g, trim, 1.39 * s, -0.285, 0, 0.12, 0.09, 9)
    for (let i = -2; i <= 2; i++) {
      box(g, cream, 1.53 * s, 0.111, i * 1.8, 0.28, 0.97, 0.96, 0.12)
      box(g, trim, 0.96 * s, -0.68, i * 1.8, 0.88, 0.56, 0.88, 0.09)
      box(g, cream, 0.96 * s, -0.39, i * 1.8, 0.83, 0.24, 0.9, 0.116)
      box(g, cream, 0.96 * s, 0.06, i * 1.8 + 0.41, 0.88, 1.23, 0.27, 0.129)
      box(g, trim, 0.55 * s, -0.13, i * 1.8, 0.116, 0.107, 0.79, 0.044)
    }
  }
  box(g, trim, 0, 0, -4.45, 3.41, 2.61, 0.13)
  box(g, dark, 0, -0.02, -4.36, 1.4, 2.24, 0.11)
  bake(g)
  return g
}
export class Flight {
  guides: T.Group[] = []
  route: T.CatmullRomCurve3
  range
  jet = craft()
  plane = craft(true)
  model = this.jet
  cockpit = panel()
  inside = cabin()
  rings: T.Mesh[] = []
  index = 0
  passed = 0
  elapsed = 0
  penalty = 0
  checkpoint = -1
  airborne = false
  crashNotice = 0
  p = new V()
  yaw = 0
  roll = 0
  pitch = 0
  speed = 0
  throttle = 0.91
  gear = 1
  view = 0
  walk = 0
  assist = true
  audio = 0
  bank = 0
  sun
  flare
  constructor(public w: World) {
    this.range = ranges(w.scene)
    w.scene.add(this.jet.root, this.plane.root, this.cockpit.root, this.inside)
    this.sun = glow(w.scene, 0, 0, 0, 0xffb758, 1280, 1280, 0.82)
    this.flare = glow(w.scene, 0, 0, 0, 0xffce76, 2800, 83, 0.52)
    for (let i = 0; i < 12; i++) {
      const ring = mesh(
        w.scene,
        new T.TorusGeometry(37, 1.54, 7, 60),
        basic(0xffb627, 3.6),
        -480 + Math.sin(i * 0.76) * 104,
        237 + Math.sin(i * 0.74) * 71,
        -1220 - i * 167,
      )
      this.rings.push(ring)
    }
    this.route = new T.CatmullRomCurve3([
      new V(-480, 270, -1010),
      ...this.rings.map((r) => r.position),
      new V(-480, 166, -3320),
    ])
    for (let j = 0; j < 3; j++) {
      const m = this.jet.root.clone()
      m.getObjectByName('gear')!.visible = false
      m.scale.setScalar(0.82)
      this.guides.push(m)
      w.scene.add(m)
    }
    this.hide()
  }
  hide() {
    for (const g of [
      this.jet.root,
      this.plane.root,
      this.inside,
      this.cockpit.root,
      this.range.root,
      this.range.valley,
      this.sun,
      this.flare,
      ...this.guides,
      ...this.rings,
    ])
      g.visible = false
  }
  enter() {
    const w = this.w
    this.model = w.mode === 'plane' ? this.plane : this.jet
    this.range.root.visible = this.range.valley.visible = true
    // Clear the metro pier at z=288 with room for the chase camera.
    this.p.set(-480, 2.98, 260)
    this.elapsed = this.penalty = this.crashNotice = 0
    this.checkpoint = -1
    this.airborne = false
    this.throttle = 0.95
    this.yaw = this.pitch = this.roll = this.passed = this.index = this.walk = this.speed = 0
    this.gear = 1
    this.model.gear.scale.y = 1
    this.model.prop.rotation.z = 0
    this.assist = true
    this.view = 0
    w.pitch = params.has('lake') ? -0.038 : -0.111
    w.yaw = 0
    if (params.has('alpine')) {
      this.p.set(-480, params.has('lake') ? 82 : 478, params.has('lake') ? -2310 : -1980)
      this.speed = 103
      this.gear = params.has('lake') ? 1 : 0
      this.roll = params.has('lake') ? 0.075 : -0.21
    }
  }
  down(key: string) {
    if (key === 'KeyC') {
      this.view = (this.view + 1) % 6
      this.w.yaw = 0
      this.w.pitch = params.has('lake') ? -0.038 : -0.111
    }
    if (key === 'KeyG') this.gear = this.gear > 0.5 ? 0 : 1
    if (key === 'KeyR') this.enter()
    if (['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ArrowUp', 'ArrowDown'].includes(key) && this.view !== 4)
      this.assist = false
  }
  tick(dt: number) {
    const w = this.w,
      t = w.t,
      m = this.model,
      cam = w.camera,
      p = this.p,
      small = m === this.plane
    this.elapsed += dt
    this.crashNotice -= dt
    const k = (s: string) => +w.keys.has(s),
      pitch = -input.manualForward + k('ArrowDown') - k('ArrowUp'),
      roll = -input.turn
    if (this.view !== 4 && (w.stick.lengthSq() > 0.01 || Math.abs(input.steering) > .1)) this.assist = false
    if (this.view === 4) this.walk = clamp(this.walk + pitch * dt * 2.56, -6, 0.24)
    this.throttle = clamp(this.throttle + (+input.shift - k('Space') || (input.moving ? input.throttle : input.braking ? -1 : 0)) * dt * 0.42, 0, 1)
    this.speed = mix(this.speed, this.throttle * (small ? 81 : 137), 1 - Math.exp(-dt * 0.32))
    const stall = this.speed < (small ? 25 : 37)
    const f = smooth((-p.z - 440) / 961)
    const alt = clamp((p.y - 50) / 240, 0, 1)
    if (this.assist) {
      const target = params.has('alpine')
        ? p.y
        : Math.min(351, Math.max(2.96, (260 - p.z) * 0.272)) - smooth((-p.z - 1970) / 950) * 263
      this.pitch = mix(this.pitch, clamp((target - p.y) * 0.015, -0.26, 0.315), dt * 2)
      this.roll = mix(
        this.roll,
        params.has('alpine') ? (params.has('lake') ? 0.075 : -0.224) : Math.sin(t * 0.45) * 0.116,
        dt * 0.78,
      )
    } else {
      this.roll = mix(this.roll, roll * 0.96, dt * 2.16)
      this.pitch = mix(this.pitch, (this.view === 4 ? 0 : pitch) * 0.47, dt * 2.3)
      this.yaw += dt * this.roll * 0.36
    }
    if (stall) this.pitch = Math.min(0, this.pitch)
    p.addScaledVector(forward(this.yaw), this.speed * dt * Math.cos(this.pitch))
    p.y += dt * (Math.sin(this.pitch) * this.speed - (stall ? 7 : 0))
    const ground = Math.max(0, height(p.x, p.z), at(p.x, p.z))
    const floor = ground + (small ? 2.32 : 2.97)
    if (p.y > floor + 4) this.airborne = true
    const runway = Math.abs(p.x + 480) < 23 && Math.abs(p.z) < 390
    if (p.y <= floor && (this.airborne || !runway || this.pitch < -.18)) {
      const elapsed = this.elapsed, penalty = this.penalty + 15
      if (this.checkpoint < 0) this.enter()
      else {
        p.copy(this.rings[this.checkpoint].position)
        this.index = this.checkpoint + 1
        this.roll = this.pitch = this.yaw = 0
        this.speed = small ? 76 : 112
        this.throttle = .95
        this.assist = true
      }
      this.elapsed = elapsed
      this.penalty = penalty
      this.crashNotice = 3
      w.keys.clear()
      w.stick.set(0, 0)
      w.audio.boom()
    } else p.y = clamp(p.y, floor, 1580)
    if (this.assist) this.gear = p.y < 100 ? 1 : 0
    const root = m.root
    root.position.copy(p)
    root.rotation.set(this.pitch, this.yaw, this.roll, 'YXZ')
    m.gear.scale.y = mix(m.gear.scale.y, this.gear, 0.069)
    m.gear.visible = m.gear.scale.y > 0.03
    m.flaps.forEach((o, i) => (o.rotation.x = 0.32 * this.gear + (i ? 1 : -1) * this.roll * 0.42))
    m.beacon.visible = t % 0.89 < 0.116
    m.prop.rotation.z = t * 32
    const view = this.view
    if (this.index < 12 && p.z < this.rings[this.index].position.z - 80) this.index++

    root.visible = [0, 2, 3, 5].includes(view)
    this.cockpit.root.visible = view === 1
    this.inside.visible = view === 4
    const local = (x: number, y: number, z: number) =>
      new V(x, y, z).applyQuaternion(root.quaternion).add(p)
    if (view === 0) {
      const offset = new V(0, 0, small ? 15 : 19).applyEuler(
        new T.Euler(w.pitch - 0.095, this.yaw + w.yaw + 0.218, 0, 'YXZ'),
      )
      cam.position.copy(p).add(offset)
      cam.position.y += Math.sin(t * 1.76) * 0.12
      cam.lookAt(p.x, p.y + 1.13, p.z)
    } else if (view === 1) {
      cam.position.copy(local(0, 0.84, -4.47))
      cam.quaternion.copy(root.quaternion)
      cam.rotateX(-0.145)
      const panel = this.cockpit.root
      panel.position.copy(cam.position).add(forward(this.yaw).multiplyScalar(0.66))
      panel.quaternion.copy(root.quaternion)
      this.cockpit.paint(p, this.speed, this.yaw, this.pitch, this.roll)
    } else if (view === 2 || view === 3) {
      cam.position.copy(view === 2 ? local(-1.28, 0.76, -1.32) : local(-2.85, 1.92, 2.89))
      cam.lookAt(view === 2 ? local(-7.1, 0.38, 1.95) : local(-7.16, 0.46, 1.76))
    } else if (view === 4) {
      this.inside.position.copy(p)
      this.inside.quaternion.copy(root.quaternion)
      cam.position.copy(local(0, 0.37, this.walk + 2.98))
      cam.quaternion.copy(root.quaternion)
      cam.rotateY(w.yaw)
      cam.rotateX(w.pitch)
    } else {
      const point = p.z < -1500 ? -3440 : -5
      cam.position.set(-518, 33, point)
      cam.lookAt(p)
      cam.fov = clamp(1000 / Math.max(5, p.distanceTo(cam.position)), 3, 51)
      cam.updateProjectionMatrix()
    }
    const dawn = f
    env.bolt.value *= 1 - f
    env.dawn.value = f
    weather.strength.value = (1 - f) * (0.77 - alt * 0.53)
    w.light.color.set(0x8bc8ff).lerp(new T.Color(0xffd19e), dawn)
    w.light.intensity = 1.8 + 2.75 * f
    w.hemi.intensity = 1.32 + 0.67 * f
    w.fog.color.set(0x263956).lerp(new T.Color(0xb9a4a0), f)
    w.fog.density = 0.00155 - 0.00094 * f
    this.sun.visible = this.flare.visible = f > 0.3
    this.sun.material.fog = this.flare.material.fog = false
    w.light.position.set(580, 294, -355)
    this.sun.material.opacity = 0.39
    this.sun.position.copy(cam.position).add(new V(-431, 412, -2600))
    this.flare.position.copy(this.sun.position)
    this.range.update(cam)
    this.rings.forEach((r, i) => {
      r.visible = i >= this.index && i < this.index + 3 && !params.has('alpine')
      r.rotation.z = t * 0.25
    })
    const lead = clamp((-p.z - 1010 + 108) / 2310, 0, 1)
    this.guides.forEach((o, i) => {
      o.visible = lead > 0 && lead < 0.997 && !params.has('alpine') && (session.active !== 'Low' || !i)
      if (!o.visible) return
      const u = Math.max(0, lead - (i ? 0.012 : 0)),
        d = this.route.getTangent(u)
      o.position.copy(this.route.getPoint(u))
      o.position.x += (i === 1 ? 1 : i === 2 ? -1 : 0) * 19
      o.quaternion.setFromUnitVectors(new V(0, 0, -1), d)
      o.rotateZ(d.x * -0.47)
    })
    if (this.index < 12) {
      const gate = this.rings[this.index]
      if (p.distanceTo(gate.position) < 39) {
        this.checkpoint = this.index++
        this.passed++
        w.audio.play(470, 820, 0.56, 0.19)
      } else if (p.z < gate.position.z - 44) this.index++
    }
    if (this.index >= this.rings.length && !w.studio.open && !params.has('alpine')) {
      const misses = this.rings.length - this.passed
      session.finish(this.passed + ' of 12 rings', this.elapsed + this.penalty + misses * 5, this.passed > 0)
    }
    if ((this.audio -= dt) <= 0) {
      this.audio = 0.38
      w.audio.play(211 + this.speed, 157 + this.speed, 0.61, 0.11, true, 0, 0.21)
    }
    w.info(
      this.crashNotice > 0 ? 'Crash · +15 s' : f > 0.51 ? 'Himtal Range' : 'Vayu Field',
      Math.round(this.speed * 1.94) +
        ' KT   ·   ' +
        Math.round(p.y) +
        ' M   ·   ' +
        Math.round(this.throttle * 100) +
        '%   ·   ' +
        (stall && p.y > 9 ? 'STALL' : this.passed + ' / 12 RINGS') +
        '   ·   ' +
        ['CHASE', 'FLIGHT DECK', 'WINDOW', 'WING', 'CABIN', 'TOWER'][view],
      'C   View    ·    W / S   Pitch    ·    A / D   Bank    ·    Shift / Space   Throttle    ·    G   Gear    ·    R   Reset',
    )
  }
}
function smooth(x: number) {
  x = clamp(x, 0, 1)
  return x * x * (3 - 2 * x)
}
