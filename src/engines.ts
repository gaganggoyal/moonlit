import { random } from './art'

// How each engine is built. `hz` is how often it fires in the recording we make of it,
// `bangs` how strong its cylinders are, `ring` and `fade` the sound of one bang, and
// `rattle` the metal in it. `body` is the exhaust and the bonnet: tones that stay where
// they are while the revs go up and down, high enough for the speakers of a laptop.
type Make = {
  hz: number
  bangs: number[]
  ring: number
  fade: number
  rattle: number
  body: [number, number, number][]
  bright: [number, number]
}
const makes = {
  car: {
    hz: 70, bangs: [1, .82, .94, .76], ring: 150, fade: 170, rattle: .24,
    body: [[230, 9, 1.1], [620, 10, 1.4], [1450, 6, 1.1]], bright: [1100, 4600],
  },
  auto: {
    hz: 32, bangs: [1, .62], ring: 230, fade: 110, rattle: .42,
    body: [[340, 11, 1.6], [1080, 10, 1.7]], bright: [2400, 5200],
  },
  boat: {
    hz: 55, bangs: [1, .8, .9], ring: 140, fade: 130, rattle: .3,
    body: [[200, 8, 1], [540, 10, 1.3], [1300, 6, 1]], bright: [1300, 3600],
  },
  bus: {
    hz: 34, bangs: [1, .8, .93, .74, .97, .84], ring: 105, fade: 85, rattle: .7,
    body: [[160, 8, 1], [820, 7, 1], [2000, 7, 1.2]], bright: [1500, 3000],
  },
} satisfies Record<string, Make>
export type EngineKind = keyof typeof makes
export const isEngine = (kind: string): kind is EngineKind => kind in makes

const loops = new Map<string, AudioBuffer>()
/** A second or so of the engine running evenly. Its end runs into its start. */
function running(c: BaseAudioContext, kind: EngineKind) {
  const key = kind + c.sampleRate, known = loops.get(key)
  if (known) return known
  const { hz, bangs, ring, fade, rattle }: Make = makes[kind], r = random(271), rate = c.sampleRate
  const count = bangs.length * Math.ceil(36 / bangs.length), every = rate / hz,
    n = Math.round(count * every), pcm = new Float32Array(n), long = Math.round(rate * 5 / fade)
  for (let i = 0; i < count; i++) {
    // No two bangs are quite alike. That is the difference between an engine and an organ.
    const at = Math.round((i + (r() - .5) * .05) * every) + n, loud = bangs[i % bangs.length] * (.88 + .24 * r()),
      pitch = ring * (.96 + .08 * r())
    for (let j = 0; j < long; j++) {
      const t = j / rate, die = Math.exp(-fade * t)
      // A puff of pressure with a hard edge, which holds every overtone, then the pipe and the metal.
      pcm[(at + j) % n] += loud * (die - Math.exp(-fade * 9 * t) + .3 * die * Math.sin(Math.PI * 2 * pitch * t) +
        rattle * die * die * (r() * 2 - 1) * Math.min(1, t * 2400))
    }
  }
  let mean = 0, power = 0
  for (const v of pcm) mean += v / n
  for (const v of pcm) power += (v - mean) ** 2 / n
  const level = .3 / Math.sqrt(power), buffer = c.createBuffer(1, n, rate)
  buffer.getChannelData(0).set(pcm.map((v) => (v - mean) * level))
  loops.set(key, buffer)
  return buffer
}
const curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i - 128) / 128 * 2.6) / Math.tanh(2.6))

/** One engine that runs until it is stopped. Connect `out`. */
export class Engine {
  readonly out: GainNode
  private src: AudioBufferSourceNode
  private tone: BiquadFilterNode
  private heat: GainNode
  constructor(private c: BaseAudioContext, readonly kind: EngineKind) {
    const src = (this.src = c.createBufferSource()), heat = (this.heat = c.createGain()), shape = c.createWaveShaper(),
      tone = (this.tone = c.createBiquadFilter())
    this.out = c.createGain()
    this.out.gain.value = 0
    src.buffer = running(c, kind)
    src.loop = true
    heat.gain.value = .5
    shape.curve = curve
    tone.frequency.value = makes[kind].bright[0]
    // Nothing below this can be heard on small speakers, and it would only push the rest down.
    const low = c.createBiquadFilter()
    low.type = 'highpass'
    low.frequency.value = 75
    let last: AudioNode = src.connect(heat).connect(shape).connect(low)
    for (const [hz, gain, q] of makes[kind].body) {
      const f = c.createBiquadFilter()
      f.type = 'peaking'
      f.frequency.value = hz
      f.gain.value = gain
      f.Q.value = q
      last = last.connect(f)
    }
    last.connect(tone).connect(this.out)
    src.start(0, Math.random() * src.buffer.duration)
  }
  /** Bangs per second, how hard it works from 0 to 1, and how loud it is. */
  run(hz: number, work: number, level: number, soft = .06) {
    const t = this.c.currentTime, { hz: own, bright: [dull, sharp] } = makes[this.kind]
    this.src.playbackRate.setTargetAtTime(hz / own, t, soft)
    this.heat.gain.setTargetAtTime(.6 + .4 * work, t, soft)
    this.tone.frequency.setTargetAtTime(dull + (sharp - dull) * work, t, soft)
    this.out.gain.setTargetAtTime(level, t, soft)
  }
  stop() {
    const t = this.c.currentTime
    this.out.gain.setTargetAtTime(0, t, .12)
    this.src.onended = () => this.out.disconnect()
    this.src.stop(t + .8)
  }
}
