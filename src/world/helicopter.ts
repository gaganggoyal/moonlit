import * as T from 'three'
import {
  V,
  group,
  box,
  cyl,
  rod,
  mesh,
  bake,
  oval,
  random,
  basic,
  surface,
  painted,
  clamp,
  TAU,
} from '../art'
import { glow } from '../city'
import { session } from '../profile'
import { forward } from './street'
import { input } from '../input'
import type { World } from './index'
import { at, district } from './ring'
import { weather } from '../weather'

export function heliModel() {
  const root = new T.Group(),
    airframe = group(root),
    paint = surface(0xe94815, 0.26, 0.29),
    ink = surface(0x122435, 0.24, 0.56),
    white = surface(0xf1e2bb, 0.32),
    window = surface(0x07283f, 0.093, 0.52)
  const accent = surface(session.profile.accent, 0.21, 0.29),
    alloy = surface(0x94a5b4, 0.26, 0.83)
  oval(airframe, paint, 0, 0, -0.48, 1.17, 1.16, 2.24)
  oval(airframe, window, 0, 0.16, -1.59, 1.09, 0.98, 1.35)
  oval(airframe, ink, 0, -0.58, -0.51, 1.11, 0.63, 1.98)
  rod(airframe, white, [0, 0.19, 0.66], [0, 1.08, 6.87], 0.76, 0.127, 20)
  rod(airframe, accent, [0, 0.24, 1.23], [0, 1.116, 6.4], 0.693, 0.13)
  rod(airframe, ink, [0, 0.18, 1.63], [0, 1, 6.35], 0.58, 0.14)
  const tail = box(airframe, paint, 0, 1.57, 6.46, 0.18, 2.16, 0.87, 0.084)
  tail.rotation.x = 0.43
  box(airframe, white, 0, 2.34, 6.84, 0.2, 0.19, 0.81)
  box(airframe, accent, 0, 1, 5.12, 3.08, 0.101, 0.74, 0.039)
  box(airframe, ink, 0, 0.95, 0.28, 1.51, 0.54, 2.8, 0.21)
  cyl(airframe, alloy, 0, 1.53, 0, 0.122, 0.81)
  cyl(airframe, ink, 0, 1.84, 0, 0.36, 0.14)
  for (const s of [-1, 1]) {
    oval(airframe, white, s * 0.57, 1.19, 0.32, 0.412, 0.37, 1.14)
    rod(airframe, alloy, [s * 0.57, 1.25, 0.78], [s * 0.57, 1.26, 1.58], 0.279, 0.308)
    rod(airframe, ink, [s * 0.57, 1.26, 1.55], [s * 0.57, 1.26, 1.62], 0.248)
    box(airframe, paint, s * 1.01, 0.02, -0.49, 0.252, 1.59, 2.6, 0.11)
    for (let i = 0; i < 3; i++)
      box(airframe, window, s * 1.123, 0.36, -1.34 + i * 0.864, 0.098, 0.766, 0.774, 0.047)
    box(airframe, accent, s * 1.138, -0.23, -0.44, 0.061, 0.19, 2.53, 0.022)
    box(airframe, white, s * 1.13, -0.43, -0.44, 0.063, 0.086, 2.39)
    rod(airframe, alloy, [s * 1.03, -1.51, -1.93], [s * 1.03, -1.51, 1.68], 0.065)
    rod(airframe, alloy, [s * 1.03, -1.51, -1.93], [s * 1.03, -1.29, -2.27], 0.065)
    for (const z of [-1.15, 0.9]) rod(airframe, ink, [s * 0.68, -0.67, z], [s * 1.03, -1.51, z], 0.075)
    rod(airframe, white, [s * 0.22, 1.02, -1.99], [s * 0.18, -0.18, -2.9], 0.046)
    oval(airframe, basic(s > 0 ? 0x44ff9a : 0xff2316, 4), s * 1.51, 1, 5.14, 0.077, 0.075, 0.09)
  }
  box(airframe, ink, 1.45, 0.91, 0.22, 0.83, 0.12, 0.16)
  cyl(airframe, alloy, 1.81, 0.83, 0.22, 0.166, 0.25)
  oval(airframe, basic(0xff3e1f, 4), 0, 2.61, 6.91, 0.09, 0.072, 0.093)
  bake(airframe)
  const paintName = basic(0xecf7ff, 1.1)
  const update = () => {
    accent.color.set(session.profile.accent)
    paintName.map?.dispose()
    paintName.map = painted(512, 100, (c) => {
      c.fillStyle = '#092337'
      c.fillRect(0, 0, 512, 100)
      c.fillStyle = '#fff'
      c.font = '900 82px Arial'
      c.textAlign = 'center'
      c.fillText(session.profile.call.toUpperCase(), 256, 79, 484)
    })
  }
  update()
  for (const s of [-1, 1])
    mesh(root, new T.PlaneGeometry(1.79, 0.316), paintName, s * 1.154, -0.646, -0.53).rotation.y =
      (s * Math.PI) / 2
  const mast = group(root, 0, 1.95, 0),
    rotor = group(root, 0.22, 1.49, 6.5)
  for (let i = 0; i < 4; i++) {
    const arm = group(mast)
    arm.rotation.y = (i * TAU) / 4
    box(arm, ink, 3.11, 0, 0, 5.83, 0.046, 0.245)
    box(arm, accent, 5.87, 0, 0, 0.25, 0.048, 0.25)
    const blade = group(rotor)
    blade.rotation.x = (i * TAU) / 4
    box(blade, ink, 0, 0.52, 0, 0.047, 1.1, 0.14)
    box(blade, white, 0, 0.88, 0, 0.05, 0.14, 0.151)
  }
  bake(mast)
  bake(rotor)
  const blur = basic(0x587689)
  blur.transparent = true
  blur.opacity = 0.119
  blur.depthWrite = false
  blur.side = T.DoubleSide
  mesh(root, new T.RingGeometry(0.4, 6.03, 60), blur, 0, 1.938, 0).rotation.x = Math.PI / 2
  const beacon = glow(root, 0, 2.683, 6.98, 0xff1515, 2.2)
  mast.name = 'mast'
  rotor.name = 'rotor'
  return { root, mast, rotor, beacon, update }
}
export function survivor() {
  const g = new T.Group(),
    suit = surface(0xf07816),
    boots = surface(0x202f48),
    skin = surface(0x995d39)
  for (const s of [-1, 1]) {
    rod(g, boots, [s * 0.16, 0, 0.1], [s * 0.12, 0.88, 0], 0.089, 0.129)
    rod(g, suit, [s * 0.21, 1.23, 0], [s * 0.53, 1.78, 0.06], 0.094, 0.061)
  }
  oval(g, suit, 0, 1.09, 0, 0.32, 0.43, 0.21)
  oval(g, skin, 0, 1.61, 0, 0.168, 0.21, 0.176)
  cyl(g, basic(0xffdb76, 1.5), 0, 1.16, 0, 0.29, 0.11)
  bake(g)
  return g
}
export class Helicopter {
  model = heliModel()
  p = new V(24, 13, 16)
  v = new V()
  heading = 0
  lamp = true
  cable = 0
  winching = false
  view = 0
  power = 1
  rescue = new T.Group()
  raft = group(this.rescue)
  person = survivor()
  rescued = false
  rope
  cone
  light
  pad
  spin = 0
  sound = 0
  blink
  nearest = 0
  carrying = false
  crate = false
  parcel = new T.Group()
  constructor(public world: World) {
    const scene = world.scene
    scene.add(this.model.root, this.rescue)
    this.model.root.traverse((o) => o.layers.enable(1))
    const safety = basic(0xffab18, 2.6),
      dark = surface(0x202e3d)
    this.pad = group(scene, 24, 0.19, 53)
    cyl(this.pad, dark, 0, 0, 0, 6.09, 0.35, 6.14, 48)
    mesh(this.pad, new T.RingGeometry(4.41, 4.64, 64), safety, 0, 0.193, 0).rotation.x = -Math.PI / 2
    for (const x of [-1.3, 1.3]) box(this.pad, safety, x, 0.209, 0, 0.56, 0.019, 4.6)
    box(this.pad, safety, 0, 0.203, 0, 3, 0.019, 0.55)
    for (const end of [-10, 10]) {
      box(this.pad, safety, 0, .66, end, 10, .21, .16)
      for (const x of [-4, 4]) box(this.pad, dark, x, .28, end, .19, .82, .22)
    }
    bake(this.pad)
    box(this.raft, dark, 0, 0.159, 0, 3, 0.51, 3.6, 0.23)
    for (const x of [-1.37, 1.37]) box(this.raft, safety, x, 0.328, 0, 0.21, 0.39, 3.44)
    bake(this.raft)
    box(this.parcel, surface(0x187066), 0, 0.38, 0, 1.1, 0.83, 1.1)
    box(this.parcel, safety, 0, 0.45, 0, 1.14, 0.095, 1.14)
    this.rescue.add(this.person)
    this.blink = glow(this.rescue, 0, 2.4, 0, 0xff9e26, 3)
    this.rope = cyl(scene, surface(0xe0ce95), 0, 0, 0, 0.025, 1, 0.025, 7)
    const beam = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      vertexShader:
        'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 st;void main(){gl_FragColor=vec4(.54,.84,1.,.028+.17*pow(st.y,3.));}',
    })
    this.cone = mesh(scene, new T.CylinderGeometry(0.12, 3.2, 1, 24, 1, true), beam)
    this.light = glow(scene, 0, 0, 0, 0xccedff, 2.3)
    this.visible(false)
  }
  visible(show: boolean) {
    if (!show && this.carrying) {
      this.person.removeFromParent()
      this.parcel.removeFromParent()
      this.carrying = false
    }
    this.pad.visible = show && this.world.mode === 'helicopter'
    for (const g of [this.model.root, this.rescue, this.rope, this.cone, this.light]) g.visible = show
  }
  enter() {
    this.spin = 0
    this.lamp = true
    this.parcel.removeFromParent()
    this.crate = false
    this.visible(true)
    this.world.yaw = 0.08
    this.world.pitch = -0.29
    this.p.set(24, 2.02, 53)
    this.v.set(0, 0, 0)
    this.heading = 0
    this.view = 0
    this.rescued = this.carrying = this.winching = false
    this.cable = 0
    this.rescue.position.set(25.8, 0, -1)
    this.person.position.set(0, 0.46, 0)
    this.rescue.add(this.person)
    this.power = 1
  }
  down(key: string) {
    if (key === 'KeyF' && !this.carrying) {
      if (this.rescued && !this.crate && this.world.mode === 'helicopter') {
        this.crate = true
        this.rescued = false
        this.rescue.position.set(25.8, 0, -48)
        this.rescue.visible = true
        this.parcel.position.set(0, 0.51, 0)
        this.rescue.add(this.parcel)
      } else this.winching = !this.winching
    }
    if (key === 'KeyL') this.lamp = !this.lamp
    if (key === 'KeyC') this.view = (this.view + 1) % 3
    if (key === 'KeyH') this.world.yaw = 0
  }
  tick(dt: number, ground = 0, ash = false, up = 0, returning = false) {
    const w = this.world,
      { t, sea, camera: cam } = w,
      p = this.p,
      v = this.v,
      k = (s: string) => +w.keys.has(s)
    const rise = +input.lift - +input.shift,
      forwardInput = returning ? 1 : clamp(input.throttle, -1, 1),
      bank = returning ? 0 : k('KeyE') - k('KeyQ'),
      yaw = returning ? 0 : -input.turn
    this.heading += yaw * dt * 1.39
    const goal = new V(
      bank * 13,
      (rise * 10 + up) * this.power - (1 - this.power) * 7,
      -forwardInput * 24 * this.power,
    ).applyAxisAngle(new V(0, 1, 0), this.heading)
    v.lerp(goal, 1 - Math.exp(-dt * 2.84))
    const next = p.clone().addScaledVector(v, dt)
    if (ash || at(next.x, next.z, 1.36) < next.y - 1.48) {
      p.x = next.x
      p.z = next.z
    } else {
      v.x = 0
      v.z = 0
    }
    const base = ash ? ground : Math.max(at(p.x, p.z), Math.hypot(p.x - 24, p.z - 53) < 6 ? 0.42 : 0)
    p.y = clamp(next.y, base + 1.61, 710)
    if (p.y <= base + 1.62 && v.y < 0) v.y = 0
    const { root, mast, rotor, beacon } = this.model
    root.position.copy(p)
    root.position.y += Math.sin(t * 2) * 0.041
    root.rotation.set(
      -forwardInput * 0.136 + Math.sin(t * 1.51) * 0.016,
      this.heading,
      -bank * 0.19 + yaw * 0.138,
      'YXZ',
    )
    this.spin += dt * 41 * this.power
    mast.rotation.y = this.spin
    rotor.rotation.x = this.spin * 3.4
    beacon.visible = t % 1 < 0.16
    if ((this.sound -= dt) <= 0) {
      this.sound = 0.098
      w.audio.play(96, 44, 0.146, 0.132, true)
      w.audio.play(74, 57, 0.145, 0.093)
    }
    const hook = new V(1.8, 0.77, 0.22).applyAxisAngle(new V(0, 1, 0), this.heading).add(p)
    this.cable = clamp(
      this.cable + (this.winching ? 1 : -1) * dt * 5,
      0,
      Math.min(28, Math.max(0.01, p.y - ground + 0.41)),
    )
    this.rope.visible = this.cable > 0.02
    this.rope.position.copy(hook)
    this.rope.position.y -= this.cable / 2
    this.rope.scale.y = this.cable
    this.cone.visible = this.light.visible = this.lamp
    const height = Math.max(0.1, p.y - ground - 1.01)
    const top = forward(this.heading).multiplyScalar(1.78).add(p)
    top.y -= 1
    this.light.position.copy(top)
    this.cone.scale.y = height
    this.cone.position.copy(top)
    this.cone.position.y -= height * 0.5
    sea.air.set(p.x, p.z, 0, clamp(1 - height / 21, 0, 1))
    sea.beam.set(top.x, top.z, this.lamp ? 1 : 0)
    weather.gust.value = sea.air.w
    const payload = this.crate ? this.parcel : this.person
    this.nearest = Math.hypot(hook.x - this.rescue.position.x, hook.z - this.rescue.position.z)
    this.blink.material.opacity = 0.58 + 0.36 * Math.sin(t * 5)
    this.raft.visible = !ash
    if (
      !this.rescued &&
      !this.carrying &&
      this.winching &&
      this.nearest < 4.5 &&
      hook.y - this.cable < this.rescue.position.y + 2.47
    ) {
      this.carrying = true
      this.winching = false
      w.scene.add(payload)
      w.audio.play(450, 1090, 0.46, 0.24)
    }
    if (this.carrying) {
      payload.position.copy(hook)
      payload.position.y -= this.cable + 1.5
      if (this.cable <= 0.25) {
        payload.removeFromParent()
        this.rescued = true
        this.carrying = false
        this.rescue.visible = false
        if (!ash && !w.studio.open)
          session.finish(this.crate ? 'Cargo secured' : 'Survivor safe', t, true, this.crate ? 'cargo' : 'helicopter')
        w.audio.play(480, 960, 0.8, 0.3)
      }
    }
    const target = p.clone().add(new V(0, ash ? 0.22 : -2.65, 0))
    root.visible = this.view !== 1
    if (this.view === 2) {
      cam.position.copy(hook).add(new V(0, 0.94, 1.85))
      cam.lookAt(hook.x, hook.y - this.cable - 2, hook.z)
    } else if (this.view === 1) {
      cam.position.copy(p).add(forward(this.heading).multiplyScalar(1.65))
      cam.rotation.set(-0.158, this.heading, 0, 'YXZ')
    } else {
      const offset = new V(0, 0, 14.1).applyEuler(
        new T.Euler(ash ? w.pitch : w.pitch - 0.16, this.heading + w.yaw, 0, 'YXZ'),
      )
      cam.position.copy(target).add(offset)
      cam.position.y = Math.max(ground + 1.1, cam.position.y)
      cam.lookAt(target)
    }
    const delta = this.rescue.position
      .clone()
      .sub(p)
      .applyAxisAngle(new V(0, 1, 0), -this.heading)
    const bearing = Math.round((Math.atan2(delta.x, -delta.z) * 180) / Math.PI)
    const text = this.rescued
      ? this.crate
        ? 'CARGO SECURED'
        : 'RESCUE COMPLETE   ·   F FOR CARGO'
      : this.carrying
        ? 'LIFTING'
        : this.nearest < 4.5
          ? 'IN RANGE   ·   F TO LOWER WINCH'
          : Math.round(this.nearest) +
            ' M   /   ' +
            (bearing > 0 ? 'R ' : 'L ') +
            Math.abs(bearing) +
            '°'
    if (!ash)
      w.info(
        session.profile.call + '  /  ' + district(p.x, p.z),
        Math.round(p.y - base) + ' M AGL   ·   ' + Math.round(v.length() * 3.6) + ' KM/H   ·   ' + text,
        'Space / Shift   Lift / descend    ·    WASD   Fly    ·    Q / E   Strafe    ·    F   Winch    ·    L   Light    ·    C   View',
      )
  }
}
