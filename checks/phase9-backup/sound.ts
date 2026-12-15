export class Sound {
  ctx?: AudioContext
  out?: GainNode
  noise?: AudioBuffer
  echo?: ConvolverNode
  mute = false
  constructor() {
    try {
      const c = (this.ctx = new AudioContext()),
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
      for (const [freq, gain] of [
        [6100, 0.127],
        [1120, 0.086],
        [140, 0.14],
      ]) {
        const n = c.createBufferSource(),
          f = c.createBiquadFilter(),
          g = c.createGain()
        n.buffer = this.noise
        n.loop = true
        f.type = 'bandpass'
        f.frequency.value = freq
        g.gain.value = gain
        n.connect(f).connect(g).connect(out)
        n.start(0, Math.random() * 3)
      }
    } catch {}
  }
  unlock() {
    this.ctx?.resume().catch(() => {})
  }
  toggle() {
    this.mute = !this.mute
    if (this.out) this.out.gain.value = this.mute ? 0 : 0.57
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
    if (!c || !this.out || c.state !== 'running') return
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
