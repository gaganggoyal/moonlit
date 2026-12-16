import { clamp, V } from './art'
import { Engine, type EngineKind } from './engines'
import { stream } from './files'
import { session } from './profile'
import type { Sound } from './sound'
import type { World } from './world'
import { fleet } from './world/fleet'
import { Traffic } from './world/traffic'

const phone = matchMedia('(pointer: coarse)').matches
const hears = 46
// The kinds of the fleet: the SUV, the auto, the bus, the hatchback and the truck.
const engines: EngineKind[] = ['car', 'auto', 'bus', 'car', 'bus']
// Recordings from a real rainy street and real crowds. They start with a bit of their
// end and end with a bit of their start, so the loop points can sit anywhere in there.
const recordings = { street: 40, crowd: 24, voices: 24 }
type Recording = keyof typeof recordings
type Voice = { engine: Engine; tyres: GainNode; hiss: AudioBufferSourceNode; side: StereoPannerNode; last: number }

/** The sound of the town: traffic that passes you, horns, people and the streets further away. */
export class Bustle {
  private asked = false
  private beds = new Map<Recording, { level: GainNode; side: StereoPannerNode }>()
  private voices = new Map<number, Voice>()
  private honk = 3
  private answer = 0
  private honked = false
  private since = 0
  constructor(private sound: Sound) {}
  private load() {
    if (this.asked) return
    this.asked = true
    const c = this.sound.ctx!
    for (const name of Object.keys(recordings) as Recording[])
      void stream('sound/' + name + '.mp3', async (file) => c.decodeAudioData(await file.arrayBuffer()), (buffer) => {
        const src = c.createBufferSource(), level = c.createGain(), side = c.createStereoPanner()
        src.buffer = buffer
        src.loop = true
        src.loopStart = .25
        src.loopEnd = .25 + recordings[name]
        level.gain.value = 0
        src.connect(level).connect(side).connect(this.sound.out!)
        src.start(0, .25 + Math.random() * recordings[name])
        this.beds.set(name, { level, side })
      })
  }
  private bed(name: Recording, level: number, pan = 0) {
    const bed = this.beds.get(name), t = this.sound.ctx!.currentTime
    bed?.level.gain.setTargetAtTime(level, t, .35)
    bed?.side.pan.setTargetAtTime(pan, t, .25)
  }
  private join(kind: EngineKind): Voice {
    const c = this.sound.ctx!, engine = new Engine(c, kind), tyres = c.createGain(), hiss = c.createBufferSource(),
      band = c.createBiquadFilter(), side = c.createStereoPanner()
    hiss.buffer = this.sound.noise!
    hiss.loop = true
    band.type = 'bandpass'
    band.frequency.value = kind === 'bus' ? 850 : 1250
    band.Q.value = .4
    tyres.gain.value = 0
    hiss.connect(band).connect(tyres).connect(side)
    engine.out.connect(side)
    side.connect(this.sound.out!)
    hiss.start(0, Math.random() * 3)
    return { engine, tyres, hiss, side, last: -1 }
  }
  private leave(i: number, v: Voice) {
    const t = this.sound.ctx!.currentTime
    v.engine.stop()
    v.tyres.gain.setTargetAtTime(0, t, .12)
    v.hiss.stop(t + .8)
    v.hiss.onended = () => v.side.disconnect()
    this.voices.delete(i)
  }
  /** Called with every frame of play. */
  tick(dt: number, world?: World) {
    const { sound } = this, c = sound.ctx
    if (!c || !sound.out || !sound.noise || c.state !== 'running') return
    const there = session.zone !== 'roof' ? world : undefined, mode = there?.mode ?? 'roof',
      street = mode === 'street' || mode === 'stairs' ? there!.street : undefined
    // How much of the town comes up to you: all of it on the road, a little on the roof.
    const town = street ? 1 - .7 * clamp(street.p.y / 32, 0, 1)
      : mode === 'roof' ? .26 : mode === 'helicopter' ? .3 : mode === 'city' ? .24 : 0
    if (town) this.load()
    // Twenty times a second is enough for these. The sound glides from one to the next.
    if ((this.since += dt) >= .05) {
      this.bed('street', .75 * town)
      this.traffic(this.since, street?.world, town)
      this.people(street)
      this.since = 0
    }
    sound.horn(['', 'car', 'auto', 'boat'][street?.ride ?? 0], !!street?.horn)
    if ((this.honk -= dt) < 0) {
      // Streets further away, from the roof and between the cars close by.
      this.honk = street ? 2.2 + Math.random() * 4.6 : 7 + Math.random() * 11
      if (town && !(street && this.call()))
        sound.hoot((['car', 'auto', 'bus'] as const)[Math.floor(Math.random() * 3)], (street ? 48 : 85) + Math.random() * 40, Math.random() * 1.6 - .8, Math.random() < .1)
    }
    // Honk at them and somebody honks back.
    if (street && street.horn && !this.honked && Math.random() < .75) this.answer = .5 + Math.random() * .7
    this.honked = !!street?.horn
    if (this.answer > 0 && (this.answer -= dt) <= 0) this.call()
  }
  /** One of the vehicles around you honks. */
  private call() {
    const near = [...this.voices].filter(([, v]) => v.last > 5)
    if (!near.length) return false
    const [, v] = near[Math.floor(Math.random() * near.length)], kind = v.engine.kind
    this.sound.hoot(kind, v.last, v.side.pan.value, kind === 'bus' && Math.random() < .3)
    return true
  }
  private traffic(dt: number, w: World | undefined, town: number) {
    const near: { i: number; x: number; z: number; d: number; kind: number }[] = []
    if (w && town > .5) {
      const { traffic } = w.street, { x, y, z } = w.camera.position
      for (let i = 0; i < traffic.count; i++) {
        const car = traffic.at(i, w.t, x, z)
        // Stay with the ones that already sound, so that two do not swap all the time.
        const d = Math.hypot(car.x - x, y - 1, car.z - z)
        if (d < hears && Traffic.shown(car.x, car.z)) near.push({ i, x: car.x, z: car.z, d: d - (this.voices.has(i) ? 5 : 0), kind: car.kind })
      }
      near.sort((a, b) => a.d - b.d).splice(phone ? 3 : 5)
    }
    for (const [i, v] of [...this.voices]) if (!near.some((n) => n.i === i && engines[n.kind] === v.engine.kind)) this.leave(i, v)
    if (!w) return
    const cam = w.camera, right = new V(1, 0, 0).applyQuaternion(cam.quaternion), t = this.sound.ctx!.currentTime
    for (const { i, x, z, kind } of near) {
      const type = engines[kind], v = this.voices.get(i) ?? this.join(type), big = type === 'bus' ? 1.5 : 1
      this.voices.set(i, v)
      const d = Math.hypot(x - cam.position.x, cam.position.y - 1, z - cam.position.z), pace = w.street.traffic.pace[i],
        // Coming or going, with a little more change in pitch than in nature.
        closing = v.last < 0 || dt <= 0 ? 0 : clamp((v.last - d) / dt, -35, 35), bend = 1 + closing / 343 * 1.6,
        loud = big * town * clamp((hears - d) / 14, 0, 1) / (1 + (d / (6.5 * big)) ** 1.35)
      v.last = d
      const own = .94 + .12 * ((i * 37 % 10) / 10)
      const hz = type === 'car' ? 32 + 5.4 * pace : type === 'auto' ? 22 + 3.9 * pace : 22 + 3.1 * pace
      v.engine.run(hz * own * bend, .1 + .05 * pace, .21 * loud, .12)
      v.tyres.gain.setTargetAtTime(.32 * loud * clamp(pace / 6, 0, 1.3), t, .12)
      v.side.pan.setTargetAtTime(clamp(((x - cam.position.x) * right.x + (z - cam.position.z) * right.z) / (d + 2), -.9, .9), t, .08)
    }
  }
  private people(street?: World['street']) {
    if (!street || street.p.y > 12) {
      this.bed('crowd', 0)
      this.bed('voices', 0)
      return
    }
    const { p, speed, ride } = street, cam = street.world.camera
    // The market is busy. It thins out at its ends and where the flood gets deep.
    const market = clamp((560 - Math.abs(p.z)) / 70, 0, 1) * clamp((175 - p.x) / 40, .12, 1),
      pass = ride ? 1 - .5 * clamp(Math.abs(speed) / 14, 0, 1) : 1
    let close = 99, pan = 0, many = 0
    for (const person of street.crowd.nearby.values()) {
      const d = Math.hypot(person.x - p.x, person.z - p.z)
      many += clamp(1 - d / 13, 0, 1)
      if (d >= close) continue
      close = d
      const right = new V(1, 0, 0).applyQuaternion(cam.quaternion)
      pan = clamp(((person.x - p.x) * right.x + (person.z - p.z) * right.z) / (d + 1.5), -.75, .75)
    }
    this.bed('crowd', market * pass * (.4 + .2 * Math.min(2, many)))
    this.bed('voices', pass * 1.2 / (1 + (close / 4) ** 2), pan)
  }
  /** One footstep in the water on the road, or on the iron of the stairs. */
  step(left: boolean, run: boolean, depth: number, iron: boolean) {
    const { sound } = this, pan = left ? -.14 : .14, level = run ? 1.35 : 1
    if (iron) {
      sound.play(640 + Math.random() * 90, 380, .13, .06 * level, false, 0, .003, pan)
      sound.play(1900, 320, .09, .2 * level, true, 0, .003, pan)
      return
    }
    const wet = .6 + .9 * clamp(depth * 2, 0, 1)
    sound.play(2900 + Math.random() * 900, 520, .15 + .05 * wet, .5 * level * wet, true, 0, .012, pan)
    sound.play(420, 120, .09, .4 * level, true, 0, .004, pan)
  }
}
// Every vehicle of the fleet needs a voice.
if (import.meta.env.DEV && engines.length !== fleet.length) console.error('A vehicle has no engine sound')
