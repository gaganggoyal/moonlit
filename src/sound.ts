import { Engine, isEngine, type EngineKind } from './engines'
import type { Kind } from './zombies'

// The horns of Meghpur: their notes, sounded together.
const horns = {
  car: [[415, 523], [370, 466], [440, 554]],
  auto: [[784, 932], [698, 880]],
  bus: [[277, 349, 415], [233, 311, 392]],
  boat: [[196, 247]],
} satisfies Record<EngineKind, number[][]>
// When each beep starts and how long it lasts: pip-pip, peep, an angry one.
const beeps = [[[0, .11], [.19, .13]], [[0, .24]], [[0, .09], [.16, .09], [.32, .34]], [[0, .16], [.25, .16]], [[0, .62]]]
// And what truck drivers fit instead.
const tune = [523, 659, 784, 659, 784, 1047, 784]
export class Sound {
  ctx?: AudioContext
  out?: GainNode
  noise?: AudioBuffer
  echo?: ConvolverNode
  volume = 1
  mute = false
  private rain?: BiquadFilterNode
  private fall?: GainNode
  private wind?: GainNode
  private ambience = ''
  private quiet = false
  /** The music makes room for big bangs. */
  duck = (_delay: number) => {}
  silence(quiet: boolean) {
    this.quiet = quiet
    if (this.out) this.out.gain.value = quiet || this.mute ? 0 : 0.57 * this.volume
  }
  /** On the street the rain leaves room for the traffic and the people. */
  weather(ash: boolean, inside: boolean, street = false) {
    const key = ash ? 'wind' : inside ? 'inside' : street ? 'street' : 'rain'
    if (!this.ctx || !this.rain || !this.fall || !this.wind || key === this.ambience) return
    this.ambience = key
    const t = this.ctx.currentTime
    this.rain.frequency.setTargetAtTime(ash ? 0 : inside ? 580 : 21000, t, .08)
    this.fall.gain.setTargetAtTime(street ? .55 : 1, t, .3)
    this.wind.gain.setTargetAtTime(ash ? 1 : 0, t, .1)
  }
  constructor(context?: AudioContext) {
    try {
      const c = (this.ctx = context ?? new AudioContext()),
        out = (this.out = c.createGain())
      out.gain.value = 0.57
      const limiter = c.createDynamicsCompressor(), room = c.createGain()
      // A horn, a crash and a boost at once still stay below full scale.
      room.gain.value = .92
      out.connect(limiter).connect(room).connect(c.destination)
      const buf = (secs: number, decay = 0) => {
        const b = c.createBuffer(1, Math.floor(c.sampleRate * secs), c.sampleRate),
          x = b.getChannelData(0)
        for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** decay
        return b
      }
      this.noise = buf(4)
      this.echo = c.createConvolver()
      this.echo.buffer = buf(1.45, 3.1)
      const wet = c.createGain()
      wet.gain.value = 0.23
      this.echo.connect(wet).connect(out)
      this.rain = c.createBiquadFilter()
      this.rain.frequency.value = 21000
      this.fall = c.createGain()
      this.rain.connect(this.fall).connect(out)
      this.wind = c.createGain()
      this.wind.gain.value = 0
      this.wind.connect(out)
      for (const [hz, level] of [[420, .38], [68, 1.1]]) {
        const src = c.createBufferSource(), filter = c.createBiquadFilter(), gain = c.createGain()
        src.buffer = this.noise
        src.loop = true
        filter.frequency.value = hz
        gain.gain.value = level
        src.connect(filter).connect(gain).connect(this.wind)
        src.start()
      }
      for (
        const [freq, gain] of [
          [6100, 0.127],
          [1120, 0.086],
          [140, 0.14],
        ]
      ) {
        const n = c.createBufferSource(),
          f = c.createBiquadFilter(),
          g = c.createGain()
        n.buffer = this.noise
        n.loop = true
        f.type = 'bandpass'
        f.frequency.value = freq
        g.gain.value = gain
        n.connect(f).connect(g).connect(this.rain)
        n.start(0, Math.random() * 3)
      }
    } catch {}
  }
  unlock() {
    this.ctx?.resume().catch(() => {})
  }
  setVolume(value: number) {
    this.volume = value
    this.silence(this.quiet)
  }
  toggle() {
    this.mute = !this.mute
    this.silence(this.quiet)
  }
  play(
    a: number,
    b: number,
    d: number,
    level: number,
    noise = false,
    delay = 0,
    attack = 0.012,
    pan = 0,
  ) {
    const c = this.ctx
    if (!c || !this.out || (c.state !== 'running' && !(c instanceof OfflineAudioContext))) return
    const t = c.currentTime + delay,
      g = c.createGain(),
      p = c.createStereoPanner()
    let rate: AudioParam
    if (noise) {
      const n = c.createBufferSource(),
        f = c.createBiquadFilter()
      n.buffer = this.noise!
      n.loop = true
      f.type = 'lowpass'
      rate = f.frequency
      n.connect(f).connect(g)
      n.start(t, Math.random() * 3)
      n.stop(t + d)
    } else {
      const o = c.createOscillator()
      rate = o.frequency
      o.connect(g)
      o.start(t)
      o.stop(t + d)
    }
    rate.setValueAtTime(a, t)
    rate.exponentialRampToValueAtTime(b, t + d * 0.76)
    p.pan.setValueAtTime(pan, t)
    p.pan.linearRampToValueAtTime(-pan, t + d * 0.77)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(level, t + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t + d)
    g.connect(p)
    p.connect(this.out)
    if (this.echo) p.connect(this.echo)
  }
  // A breathy glottal pulse through three moving vowel resonances. Keep the
  // waveforms cached and route every voice through the game's mute and reverb.
  private rasp?: AudioBuffer
  groan(kind: Kind, distance: number, pan: number) {
    const c = this.ctx
    if (
      !c || !this.out || this.mute || (c.state !== 'running' && !(c instanceof OfflineAudioContext))
    ) return
    if (!this.rasp) {
      this.rasp = c.createBuffer(1, c.sampleRate * 3, c.sampleRate)
      const pcm = this.rasp.getChannelData(0), wind = this.noise!.getChannelData(0)
      let phase = 0
      for (let i = 0; i < pcm.length; i++) {
        const t = i / c.sampleRate
        phase +=
          (84 + 4 * Math.sin(29 * t) + 6 * Math.sin(15 * t) + 3 * Math.sin(72 * t) + wind[i] * 12) /
          c.sampleRate
        const pulse = phase % 1
        const fold = Math.sin(pulse * Math.PI * 2) * Math.exp(-pulse * 3)
        pcm[i] = (fold * (.72 + .28 * Math.sin(phase * Math.PI)) + wind[i] * .102) *
          (.79 + .21 * Math.sin(t * 48))
      }
    }
    const big = kind === 'mutant', fast = kind === 'runner'
    const src = c.createBufferSource(), amp = c.createGain(), stereo = c.createStereoPanner()
    src.buffer = this.rasp
    const t = c.currentTime, d = big ? 2.17 : fast ? .73 : 1.3
    const pitch = (big ? .61 : fast ? 1.52 : .96) * (.9 + .19 * Math.random())
    src.playbackRate.setValueAtTime(pitch * .76, t)
    src.playbackRate.linearRampToValueAtTime(pitch * 1.31, t + d * .25)
    src.playbackRate.exponentialRampToValueAtTime(pitch * .62, t + d)
    const level = big ? .95 : Math.min(.71, 3.38 / (distance + 2))
    amp.gain.setValueAtTime(0, t)
    amp.gain.linearRampToValueAtTime(level, t + d * .13)
    amp.gain.linearRampToValueAtTime(level * .59, t + d * .64)
    amp.gain.linearRampToValueAtTime(0, t + d)
    stereo.pan.value = pan
    for (const [from, to, q] of [[290, 606, 2.1], [880, 1250, 4.1], [2200, 1790, 4.4]]) {
      const filter = c.createBiquadFilter()
      filter.type = 'bandpass'
      filter.Q.value = q
      const k = big ? .72 : fast ? 1.3 : 1
      filter.frequency.setValueAtTime(from * k, t)
      filter.frequency.linearRampToValueAtTime(to * k, t + d * .29)
      filter.frequency.linearRampToValueAtTime(from * k * .82, t + d)
      src.connect(filter).connect(amp)
    }
    amp.connect(stereo).connect(this.out)
    if (this.echo) stereo.connect(this.echo)
    src.start(t, Math.random() * .15)
    src.stop(t + d)
  }
  private motor?: ReturnType<Sound['build']>
  private running = ''
  private build(c: AudioContext) {
    const level = c.createGain(), tone = c.createBiquadFilter(), chop = c.createGain(), beat = c.createOscillator(),
      depth = c.createGain(), low = c.createOscillator(), high = c.createOscillator(), air = c.createBufferSource(),
      band = c.createBiquadFilter(), hiss = c.createGain(), whine = c.createOscillator(), sing = c.createGain(),
      half = c.createGain()
    low.type = 'square'
    high.type = 'sawtooth'
    half.gain.value = .4
    tone.Q.value = 2.5
    band.type = 'bandpass'
    band.Q.value = .6
    air.buffer = this.noise!
    air.loop = true
    level.gain.value = hiss.gain.value = sing.gain.value = depth.gain.value = 0
    low.connect(half).connect(tone)
    high.connect(tone).connect(chop).connect(level)
    beat.connect(depth).connect(chop.gain)
    air.connect(band).connect(hiss).connect(chop)
    whine.connect(sing).connect(level)
    level.connect(this.out!)
    for (const node of [low, high, beat, air, whine]) node.start()
    return { level, tone, beat, depth, low, high, band, hiss, whine, sing }
  }
  private ride?: { engine: Engine; road: GainNode; band: BiquadFilterNode; jet: GainNode; hiss: AudioBufferSourceNode }
  /** The car, auto or boat you drive: the engine, the water under it and the boost. */
  private drive(kind: EngineKind | '', speed: number, push: number, boost: number) {
    const c = this.ctx!, t = c.currentTime
    if (this.ride && this.ride.engine.kind !== kind) {
      const { engine, road, jet, hiss } = this.ride
      engine.stop()
      road.gain.setTargetAtTime(0, t, .12)
      jet.gain.setTargetAtTime(0, t, .12)
      hiss.stop(t + .8)
      this.ride = undefined
    }
    if (!kind) return
    if (!this.ride) {
      const engine = new Engine(c, kind), road = c.createGain(), band = c.createBiquadFilter(), jet = c.createGain(),
        high = c.createBiquadFilter(), hiss = c.createBufferSource()
      engine.out.connect(this.out!)
      hiss.buffer = this.noise!
      hiss.loop = true
      band.type = high.type = 'bandpass'
      band.Q.value = .45
      high.Q.value = 1.6
      high.frequency.value = 2700
      road.gain.value = jet.gain.value = 0
      hiss.connect(band).connect(road).connect(this.out!)
      hiss.connect(high).connect(jet).connect(this.out!)
      hiss.start()
      this.ride = { engine, road, band, jet, hiss }
    }
    const { engine, road, band, jet } = this.ride, r = Math.min(1, speed)
    // Four gears. The revs climb in each one and drop at the change.
    const gears = [0, .2, .42, .68, 1.01], g = gears.findIndex((top, i) => i > 0 && r < top),
      revs = r < .02 ? 0 : .25 + .75 * (r - gears[g - 1]) / (gears[g] - gears[g - 1])
    const hz = {
      car: 30 + 112 * revs + 14 * push + 40 * boost,
      auto: 23 + 30 * r + 8 * push + 13 * boost,
      boat: 36 + 52 * r + 16 * push + 24 * boost,
      bus: 30 + 40 * r,
    }[kind]
    // Low revs need more level: less of them reaches the ear. So do the two small engines.
    engine.run(hz, Math.min(1, .16 + .46 * push + .12 * r + .4 * boost), (.3 - .15 * Math.min(1, push + r) - .03 * boost) * (kind === 'car' ? 1 : 1.9))
    const wet = kind === 'boat' ? .36 * r : .19 * r ** 1.3
    road.gain.setTargetAtTime(wet, t, .1)
    band.frequency.setTargetAtTime(kind === 'boat' ? 420 + 500 * r : 700 + 900 * r, t, .1)
    jet.gain.setTargetAtTime(.13 * boost, t, .12)
  }
  /** The engine you sit in: its speed from 0 to 1 and how hard the throttle is pushed. */
  engine(kind: string, speed = 0, push = 0, inside = false, boost = 0) {
    const c = this.ctx
    if (!c || !this.out || !this.noise) return
    this.drive(isEngine(kind) ? kind : '', speed, push, boost)
    if (isEngine(kind)) kind = ''
    if (!kind && !this.running) return
    const m = (this.motor ??= this.build(c)), t = c.currentTime
    const to = (param: AudioParam, v: number, soft = .07) => param.setTargetAtTime(v, t, soft)
    this.running = kind
    if (!kind) return to(m.level.gain, 0, .15)
    const r = Math.min(1, speed)
    // For the helicopter the chop is the rotor.
    // Firing rate, brightness, chop and its rate, air and its pitch, turbine and its pitch, level.
    const [hz, cut, chop, rate, hiss, air, sing, pitch, level] = {
      heli: [56, 520, .85, 10.5 + 1.5 * push, 1.1, 520, .012, 2350, .06 + .03 * push],
      jet: [62, 180, 0, 8, .8 + .8 * push, 380 + 520 * push + 500 * r, .05, 1900 + 1300 * push, .07 + .05 * push],
      plane: [52 + 34 * push, 520 + 420 * push, .45, 26 + 17 * push, .5 + .6 * r, 420 + 500 * r, 0, 1000, .08 + .05 * push],
    }[kind] ?? [40, 300, 0, 10, 0, 500, 0, 1000, 0]
    to(m.low.frequency, hz / 2)
    to(m.high.frequency, hz)
    to(m.tone.frequency, inside ? cut * .55 : cut)
    to(m.beat.frequency, rate)
    to(m.depth.gain, chop)
    to(m.hiss.gain, hiss)
    to(m.band.frequency, inside ? air * .5 : air)
    to(m.sing.gain, inside ? sing * .5 : sing)
    to(m.whine.frequency, pitch, .4)
    to(m.level.gain, level)
  }
  /** A vehicle honks, so many metres away. Some trucks have a tune. */
  hoot(kind: EngineKind, distance: number, pan = 0, musical = false) {
    const c = this.ctx
    if (!c || !this.out || (c.state !== 'running' && !(c instanceof OfflineAudioContext))) return
    const any = <V>(list: V[]) => list[Math.floor(Math.random() * list.length)], t = c.currentTime + .03,
      level = 1.05 / (1 + distance / 11), notes = any<number[]>(horns[kind])
    if (musical) tune.forEach((hz, i) => this.blare([hz], t + i * .13, .11, level * 1.2, pan, distance))
    else for (const [at, secs] of any(beeps)) this.blare(notes, t + at, secs * (kind === 'bus' ? 1.5 : 1), level, pan, distance)
  }
  /** Two or three reeds through a small trumpet. Without an end it sounds until it is stopped. */
  private blare(notes: number[], t: number, secs: number, level: number, pan = 0, distance = 0) {
    const c = this.ctx!, gain = c.createGain(), horn = c.createBiquadFilter(), air = c.createBiquadFilter(),
      side = c.createStereoPanner(), reeds = notes.map((hz) => {
        const o = c.createOscillator()
        o.type = 'sawtooth'
        o.frequency.value = hz * (.995 + .01 * Math.random())
        o.connect(horn)
        o.start(t)
        if (secs) o.stop(t + secs + .2)
        return o
      })
    horn.type = 'bandpass'
    horn.frequency.value = Math.max(900, notes[0] * 2.6)
    horn.Q.value = .6
    // Far away only the middle of it gets through the rain.
    air.frequency.value = 900 + 5200 / (1 + distance / 18)
    side.pan.value = pan
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(level, t + .012)
    if (secs) {
      gain.gain.setValueAtTime(level, t + secs)
      gain.gain.linearRampToValueAtTime(0, t + secs + .045)
    }
    horn.connect(air).connect(gain).connect(side).connect(this.out!)
    if (this.echo) side.connect(this.echo)
    reeds[0].onended = () => side.disconnect()
    return { gain, reeds }
  }
  private held?: ReturnType<Sound['blare']>
  /** Your own horn, for as long as the key is down. */
  horn(kind: string, on: boolean) {
    const c = this.ctx
    if (on === !!this.held || !c || !this.out) return
    if (on && isEngine(kind)) this.held = this.blare(horns[kind][0], c.currentTime, 0, .45)
    else if (this.held) {
      const t = c.currentTime
      this.held.gain.gain.setTargetAtTime(0, t, .015)
      for (const reed of this.held.reeds) reed.stop(t + .25)
      this.held = undefined
    }
  }
  jet() {
    this.play(4800, 240, 4, 1.05, true, 0, 1.25, -0.88)
    this.play(218, 54, 4, 0.16, false, 0, 1.25, -0.96)
    this.play(110, 28, 3, 0.5, false, 0.5, 0.81, -0.7)
  }
  boom(delay = 0) {
    this.duck(delay)
    this.play(2800, 90, 3, 1.44, true, delay)
    this.play(110, 24, 2, 0.84, false, delay)
    this.play(280, 58, 5, 1, true, delay + 0.22, 0.09)
  }
}
