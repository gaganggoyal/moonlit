import type { Kind } from './zombies'
export class Sound {
  ctx?: AudioContext
  out?: GainNode
  noise?: AudioBuffer
  echo?: ConvolverNode
  volume = 1
  mute = false
  private rain?: BiquadFilterNode
  private wind?: GainNode
  private ambience = ''
  private quiet = false
  silence(quiet: boolean) {
    this.quiet = quiet
    if (this.out) this.out.gain.value = quiet || this.mute ? 0 : 0.57 * this.volume
  }
  weather(ash: boolean, inside: boolean) {
    const key = ash ? 'wind' : inside ? 'inside' : 'rain'
    if (!this.ctx || !this.rain || !this.wind || key === this.ambience) return
    this.ambience = key
    const t = this.ctx.currentTime
    this.rain.frequency.setTargetAtTime(ash ? 0 : inside ? 580 : 21000, t, .08)
    this.wind.gain.setTargetAtTime(ash ? 1 : 0, t, .1)
  }
  constructor(context?: AudioContext) {
    try {
      const c = (this.ctx = context ?? new AudioContext()),
        out = (this.out = c.createGain())
      out.gain.value = 0.57
      const limiter = c.createDynamicsCompressor()
      out.connect(limiter).connect(c.destination)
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
      this.rain.connect(out)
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
  jet() {
    this.play(4800, 240, 4, 1.05, true, 0, 1.25, -0.88)
    this.play(218, 54, 4, 0.16, false, 0, 1.25, -0.96)
    this.play(110, 28, 3, 0.5, false, 0.5, 0.81, -0.7)
  }
  boom(delay = 0) {
    this.play(2800, 90, 3, 1.44, true, delay)
    this.play(110, 24, 2, 0.84, false, delay)
    this.play(280, 58, 5, 1, true, delay + 0.22, 0.09)
  }
}
