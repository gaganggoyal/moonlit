import { input } from '../input'
import { views } from '../views'
import { Airspace, flying } from './room'
import type { Studio } from './studio'
import { Ash } from './ash'
import { Flight } from './flight'
import { Helicopter } from './helicopter'
import { flood } from './water'
import { Street } from './street'
import * as T from 'three'
import { V, clamp, box, surface, TAU } from '../art'
import { env, post, skyDome, haze } from '../city'
import { params } from '../motion'
import { session } from '../profile'
import { drops, weather } from '../weather'
import { presets, Quality } from '../performance'
import { makeRing, district } from './ring'
import type { Bustle } from '../bustle'
import type { Sound } from '../sound'
export class World {
  airspace = new Airspace(this)
  profile = session.profile
  scene = new T.Scene()
  camera = new T.PerspectiveCamera(57, 1, 0.085, 9000)
  sky = skyDome(this.scene)
  ring?: ReturnType<typeof makeRing>
  particles = drops(this.scene)
  light = new T.DirectionalLight(0x98dfff, 1.9)
  hemi = new T.HemisphereLight(0xbcdfff, 0x49302e, 1.32)
  ash?: Ash
  flight?: Flight
  sea
  district?: Street
  get street() {
    return this.district ??= new Street(this)
  }
  heli: Helicopter
  hud = document.getElementById('world')!
  stick = input.stick
  touch = matchMedia('(pointer: coarse), (max-width: 740px)')
  keys = input.keys
  t = 0
  mode = 'city'
  yaw = 0
  pitch = -0.31
  lastScenery = -1
  lastShadow = -1
  sceneryQuality = ''
  auto = true
  draw: ReturnType<typeof post>
  /** Footsteps, traffic and people, if there is sound. */
  bustle?: Bustle
  fog = new T.FogExp2(0x283557, 0.00218)
  constructor(
    public gl: T.WebGLRenderer,
    public audio: Sound,
    public studio: Studio,
  ) {
    this.sea = flood(this.scene, gl)
    this.heli = new Helicopter(this)
    this.sky.scale.setScalar(12)
    this.sky.layers.enable(1)
    this.scene.fog = this.fog
    this.scene.add(this.light, this.hemi, this.light.target)
    this.gl.shadowMap.enabled = true
    this.gl.shadowMap.type = T.PCFShadowMap
    const shade = this.light.shadow
    shade.mapSize.set(1024, 1024)
    Object.assign(shade.camera, { left: -19, right: 19, top: 19, bottom: -19, near: 1, far: 85 })
    shade.camera.updateProjectionMatrix()
    shade.normalBias = 0.038
    shade.bias = -0.00035
    shade.autoUpdate = false
    this.light.position.set(-30, 70, -48)
    this.draw = post(gl, this.scene, this.camera)
    if (import.meta.env.DEV && params.has('test')) Object.assign(window, { mn: this })
    this.hud.innerHTML =
      '<div id="net"></div><div id="area"></div><div id="readouts"></div><div id="boost" hidden><b>Shift</b> Boost <i></i></div><div id="help"></div>'
  }
  enter(mode: string) {
    if (this.district) {
      this.district.delivery.reset()
      this.district.traffic.reset()
      this.district.crowd.nearby.clear()
      this.district.avatar.root.visible = this.district.spray.visible = false
    }
    if (!flying(mode)) this.airspace.leave()
    haze.value = 0
    this.t = 0
    this.lastScenery = this.lastShadow = -1
    weather.ground.value = 0
    this.stick.set(0, 0)
    this.keys.clear()
    this.hud.classList.remove('inside')
    this.mode = mode
    this.auto = true
    this.camera.position.set(0, 300, 353)
    this.camera.rotation.order = 'YXZ'
    this.yaw = 0
    this.pitch = -0.52
    if (mode === 'street' || mode === 'stairs') this.street.enter(mode)

    this.sea.motion.set(0, 0, 0, 0)
    this.sea.air.set(0, 0, 0, 0)
    this.sea.beam.z = 0
    weather.gust.value = 0
    this.heli.visible(false)
    if (mode === 'helicopter') this.heli.enter()
    this.ash?.root && (this.ash.root.visible = false)
    if (mode === 'ash') {
      this.ash ??= new Ash(this)
      this.ash.enter()
    }
    this.flight?.hide()
    if (mode === 'jet' || mode === 'plane') {
      this.flight ??= new Flight(this)
      this.flight.enter()
    }
    this.light.position.set(-30, 70, -48)
    this.light.color.set(0x98dfff)
    this.light.intensity = 1.9
    this.hemi.intensity = 1.32
    this.fog.color.set(this.mode === 'street' || this.mode === 'stairs' ? 0x101822 : 0x283557)
    document.body.dataset.zone = mode
  }
  aim(dx: number, dy: number) {
    this.auto = false
    this.yaw -= dx * 0.003
    this.pitch = clamp(this.pitch - dy * 0.003, -1.53, 1.53)
  }
  down(code: string) {
    input.press(code)
    if (this.mode === 'ash') {
      if (code === 'KeyR') this.enter('ash')
      else this.heli.down(code)
      return
    }
    if (this.mode === 'jet' || this.mode === 'plane') {
      this.flight?.down(code)
      return
    }
    if (this.mode === 'helicopter') {
      this.heli.down(code)
      return
    }
    if (code === 'KeyF' && ['street', 'stairs'].includes(this.mode)) this.street.action()
    if (code === 'KeyH' && this.mode !== 'city') this.street.honk()
    if (code === 'KeyC') this.auto = !this.auto
  }
  info(area: string, data: string, help: string) {
    const text = (id: string, v: string) => {
      const e = document.getElementById(id)!
      if (e.textContent !== v) e.textContent = v
    }
    text('area', area)
    text('readouts', data)
    if (this.touch.matches) {
      if (this.mode === 'street' || this.mode === 'stairs') {
        help = this.street.tiers ? 'Hold the stick up to go downstairs' : this.street.refused > 0 ? help : this.street.ride
          ? 'Push up to drive · Tilt left or right to steer' : this.street.closest() >= 0
          ? 'Tap Enter / Exit to get in' : 'Walk up to a parked vehicle'
      } else if (this.mode === 'city') help = this.auto ? 'Tap Orbit for manual flight' : 'Swipe to look · Use the stick to fly'
      else if (this.mode === 'plane' || this.mode === 'jet') help = this.flight?.view === 4
        ? 'Use the stick to walk · Tap View to leave' : 'Pull down to climb · Push up to descend'
      else help = 'Hold Up to climb · Tap Winch when in range'
    }
    text('help', help)
    this.gauge()
  }
  private shown = ''
  /** The boost that is left, as a bar on a computer and in the button on a phone. */
  private gauge() {
    const street = this.mode === 'street' || this.mode === 'stairs' ? this.street : undefined,
      state = street?.ride ? Math.round(street.fuel * 50) * 2 + (street.boosting ? ' on' : '') : ''
    if (state === this.shown) return
    this.shown = state
    const bar = document.getElementById('boost')!
    bar.hidden = !state
    bar.classList.toggle('on', state.endsWith('on'))
    document.body.style.setProperty('--boost', state ? parseInt(state) + '%' : '0%')
  }
  frame(raw: number, interval: number) {
    const dt = Math.min(0.067, raw) * (this.mode === 'ash' && params.has('slow') ? 0.25 : 1),
      cam = this.camera,
      p = cam.position,
      k = (s: string) => +this.keys.has(s)
    if (session.screen !== 'play') {
      this.keys.clear()
      this.stick.set(0, 0)
      this.airspace.tick(0)
      this.draw(0)
      return 0
    }
    if (this.profile !== session.profile) {
      this.profile = session.profile
      this.district?.updateProfile()
      this.heli.model.update()
    }
    weather.wet.value = views.still
      ? 0.43 + (2.25 * 0.57) / 30
      : Math.min(1, weather.wet.value + (dt * 0.57) / 30)
    this.t = views.still ? 2.25 : this.t + dt
    const t = this.t,
      start = performance.now()
    cam.fov = 57
    cam.aspect = innerWidth / innerHeight
    cam.updateProjectionMatrix()
    env.time.value = t
    env.bolt.value = Math.exp(-(((t % 12) - 7) ** 2) * 63)
    env.dawn.value = 0
    weather.strength.value = 0.21
    if (this.mode === 'ash') this.ash!.tick(dt)
    else if (this.mode === 'jet' || this.mode === 'plane') {
      this.flight?.tick(dt)
    } else if (this.mode === 'helicopter') {
      this.fog.density = 0.0055
      weather.strength.value = 0.8
      this.heli.tick(dt)
    } else if (this.mode === 'street' || this.mode === 'stairs') {
      this.street.tick(dt)
      weather.strength.value = 1
      this.fog.density = 0.0135
    } else {
      this.fog.density = 0.00218
      if (input.forward || input.turn || input.lift || k('KeyQ')) this.auto = false
      if (this.auto) {
        const a = (t * TAU) / 24
        p.set(340 * Math.sin(a), 300, 340 * Math.cos(a))
        cam.lookAt(0, 43, -40)
        this.yaw = cam.rotation.y
        this.pitch = cam.rotation.x
      } else {
        this.yaw -= input.steering * dt * 1.6
        cam.rotation.set(this.pitch, this.yaw, 0, 'YXZ')
        const dir = new V(input.manualTurn, 0, -input.forward).applyQuaternion(
          cam.quaternion,
        )
        dir.y += +input.lift - k('KeyQ')
        p.addScaledVector(dir, dt * (input.sprint ? 178 : 52))
        p.y = clamp(p.y, 1, 900)
      }
      this.info(
        district(p.x, p.z),
        'CITY SURVEY    /    ' + Math.round(p.y) + ' M',
        'C   Orbit / free camera     ·     WASD   Move     ·     Space / Q   Climb / descend     ·     Esc   Destinations',
      )
    }
    const view = this.mode === 'helicopter' ? this.heli.view :
      ['jet', 'plane'].includes(this.mode) ? this.flight!.view : 0
    this.audio.weather(this.mode === 'ash', view === 1 || view === 4, this.mode === 'street' || this.mode === 'stairs')
    if (views.id) {
      views.apply(cam)
      this.street.avatar.root.visible = false
      if (params.has('study'))
        this.street.vehicles[0].root.position.z = views.id === 2 ? 4.5 - (t % 6) * 0.72 : 3
    }
    const physics = performance.now() - start
    const flight = ['jet', 'plane'].includes(this.mode),
      rotor = ['ash', 'helicopter'].includes(this.mode)
    const pos = flight ? this.flight!.p : rotor ? this.heli.p : this.mode === 'city' ? p : this.street.p
    this.studio.apply(cam, pos, t, raw)
    if (this.studio.open && this.mode !== 'ash') {
      const daylight = env.dawn.value
      this.light.color
        .set(0x98dfff)
        .lerp(new T.Color(0xffc481), daylight)
        .lerp(new T.Color(0xb9cadd), env.grey.value)
      this.light.intensity = 1.9 + daylight * 2.6
      this.hemi.intensity = 1.32 + daylight * 0.96
      this.fog.color
        .set(0x283557)
        .lerp(new T.Color(0xd19172), daylight)
        .lerp(new T.Color(0x839bac), env.grey.value)
      if (flight)
        this.flight!.sun.visible = this.flight!.flare.visible = daylight > 0.28 && env.grey.value < 0.4
    }
    if (this.studio.external) {
      if (flight) {
        this.flight!.model.root.visible = true
        this.flight!.cockpit.root.visible = this.flight!.inside.visible = false
      }
      if (rotor) this.heli.model.root.visible = true
    }
    if (import.meta.env.DEV && params.has('film')) {
      const engine = (window as any).engine
      engine.view()
      if (!engine.render) return physics
    }
    if (!this.studio.open && !flight && this.mode !== 'ash') {
      this.light.color.set(0x98dfff)
      this.light.intensity = 1.9
      this.hemi.intensity = 1.32
      this.fog.color.set(this.mode === 'street' || this.mode === 'stairs' ? 0x101822 : 0x283557)
    }
    const onFoot = this.mode === 'street' || this.mode === 'stairs'
    const shadow = onFoot && session.active === 'High'
    if (onFoot && !this.studio.open) {
      this.light.intensity = 0.76
      this.hemi.intensity = 0.39
      this.light.color.set(0x86bbfb)
    }
    if (shadow) {
      // Keep the light stable as the camera moves and update only the local shadow map.
      const center = this.light.target.position
      const x = Math.round(p.x / 6) * 6,
        y = Math.floor(p.y / 5) * 5,
        z = Math.round(p.z / 6) * 6
      const moved = center.x !== x || center.y !== y || center.z !== z
      center.set(x, y, z)
      this.light.position.set(x - 6, y + 36, z - 19)
      this.light.shadow.needsUpdate = moved || !this.light.castShadow || t - this.lastShadow >= 1 / 30
      if (this.light.shadow.needsUpdate) this.lastShadow = t
    } else {
      this.light.target.position.set(0, 0, 0)
      this.light.position.set(-30, 70, -48)
    }
    this.light.castShadow = shadow
    this.airspace.tick(dt)
    // The volcano is outside the city. High survey and runway views need the
    // skyline, but street-level models only come into range near the ground.
    const city = p.z > -1260 && p.x < 1100 && this.mode !== 'ash'
    const close = city && p.z > -830 && p.y < 105 && p.x > -388 && p.x < 510
    if (city) this.ring ??= makeRing(this.scene)
    if (this.ring) this.ring.map.visible = city
    if (onFoot || close || this.mode === 'helicopter') {
      // Only the visual batches are reused. Traffic, contacts, camera and
      // driving still step every frame, including in Studio.
      if (t - this.lastScenery >= 1 / 96 || this.sceneryQuality !== session.active ||
          this.studio.open || views.still || !onFoot) {
        this.street.updateSigns()
        this.street.updateLife(t)
        this.lastScenery = t
        this.sceneryQuality = session.active
      }
    } else if (this.district) {
      this.district.district.visible = false
      weather.ground.value = 0
    }
    this.sky.position.copy(p)
    if (city) this.ring!.stream(cam, t)
    this.particles.rain.instanceCount = presets[session.active as Quality].drops
    this.particles.spray.instanceCount = Math.round(this.particles.rain.instanceCount * 0.0475)
    if (this.mode === 'ash') {
      this.sea.hideRoad()
      this.ash!.drawMini()
    } else
      this.sea.update(
        cam,
        p.y > 150 ? 3 : Math.max(2, interval),
        onFoot,
        t,
      )
    this.draw(dt, onFoot ? this.street.district : undefined)
    return physics
  }
}
