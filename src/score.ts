// The score is written and played here, from nothing but oscillators, noise and plucked
// string maths. No recordings and no samples. Every theme is a set of loops of the same
// tempo that start together, so the game can bring them in and out on the beat.
import { random } from './art'

export const layers = ['pad', 'lead', 'pulse', 'beat', 'drive'] as const
export type Layer = (typeof layers)[number]
export type ThemeName = 'roof' | 'street' | 'sky' | 'ash'
// Bar, first sixteenth, length in sixteenths, semitones above the tonic.
type Note = [number, number, number, number]
type Drum = 'dha' | 'ge' | 'na' | 'tin' | 'te' | 'dhol' | 'stick' | 'shaker' | 'kick' | 'clap' | 'hat'
type Groove = Partial<Record<Drum, [string, string]>>
type Theme = {
  bpm: number
  /** MIDI note of the tonic that the lead plays from. The bass is two octaves lower. */
  tonic: number
  /** One chord a bar, in semitones from the tonic. The first is the bass. */
  chords: number[][]
  /** Sixteenths. A digit picks a note of the bass figure: root, fifth, octave. */
  bass: string
  voice: 'flute' | 'sitar'
  bright: number
  lead: Note[]
  // Two bars each: the usual one, and the fill that closes every fourth bar.
  beat: Groove
  drive: Groove
}
const bars = 8
export const loopBars = (layer: Layer) => (layer === 'lead' ? bars * 2 : bars)

export const themes: Record<ThemeName, Theme> = {
  // A minor with a heavy dhol, for holding the roof.
  roof: {
    bpm: 104,
    tonic: 57,
    chords: [[0, 7, 12, 15], [0, 7, 10, 15], [-4, 3, 8, 12], [-2, 5, 10, 14], [0, 7, 12, 15], [0, 7, 10, 15], [5, 8, 12, 17], [-5, 2, 7, 10]],
    bass: '0.00..0.0.01..2.',
    voice: 'sitar',
    bright: 820,
    lead: [
      [0, 0, 6, 0], [0, 6, 2, 3], [0, 8, 8, 7], [1, 0, 4, 5], [1, 4, 4, 3], [1, 8, 8, 0],
      [2, 0, 6, 3], [2, 6, 2, 5], [2, 8, 6, 8], [2, 14, 2, 7], [3, 0, 8, 5], [3, 8, 8, 2],
      [4, 0, 6, 12], [4, 6, 2, 10], [4, 8, 8, 7], [5, 0, 4, 10], [5, 4, 4, 7], [5, 8, 4, 5], [5, 12, 4, 3],
      [6, 0, 6, 5], [6, 6, 2, 8], [6, 8, 8, 12], [7, 0, 4, 10], [7, 4, 4, 7], [7, 8, 8, 2],
      [8, 0, 12, 7], [10, 0, 4, 8], [10, 4, 4, 7], [10, 8, 8, 3], [12, 0, 4, 0], [12, 4, 4, 3], [12, 8, 4, 5], [12, 12, 4, 7],
      [13, 0, 8, 10], [13, 8, 8, 7], [14, 0, 8, 8], [14, 8, 8, 5], [15, 0, 14, 7],
    ],
    beat: {
      dhol: ['X.....x...X..x..', 'X.....x.X.x.x.xx'],
      stick: ['..o.x..o..o.x.oo', '..o.x.oox.oxx.xx'],
      dha: ['X.......x.......', 'X.......x...x...'],
      na: ['....x..o....x.o.', '....x..o..x.x.xx'],
      te: ['.o.o.o...o.o.o.o', '.o.o.o.o.o.o.o.o'],
      shaker: ['o.x.o.x.o.x.o.x.', 'o.x.o.x.o.x.oxxx'],
    },
    drive: {
      kick: ['X...X...X...X...', 'X...X...X..XX.X.'],
      clap: ['....X.......X...', '....X.......X.xx'],
      hat: ['o.X.o.X.o.X.o.X.', 'o.X.o.X.o.X.oxXx'],
    },
  },
  // Raag Megh, the raga of the rains (D E G A C), over a keharwa tabla.
  street: {
    bpm: 100,
    tonic: 62,
    chords: [[0, 7, 12, 14], [0, 7, 10, 14], [-2, 5, 10, 14], [-7, 0, 5, 7], [0, 7, 12, 14], [0, 7, 10, 14], [-5, 2, 7, 10], [-7, 0, 5, 10]],
    bass: '0..0..2.0..0..1.',
    voice: 'flute',
    bright: 900,
    lead: [
      [0, 4, 4, 7], [0, 8, 4, 10], [0, 12, 4, 12], [1, 0, 10, 14], [1, 10, 6, 12], [2, 0, 8, 10], [2, 8, 7, 7],
      [3, 0, 6, 5], [3, 6, 2, 7], [3, 8, 4, 5], [3, 12, 4, 2], [4, 0, 11, 0], [4, 12, 4, 2], [5, 0, 6, 5], [5, 6, 9, 7],
      [6, 0, 4, 10], [6, 4, 4, 7], [6, 8, 4, 5], [6, 12, 4, 2], [7, 0, 8, 5], [7, 8, 4, 2], [7, 12, 4, 0], [8, 0, 14, 0],
      [10, 0, 4, 7], [10, 4, 4, 10], [10, 8, 8, 12], [11, 0, 6, 14], [11, 6, 2, 12], [11, 8, 8, 10], [12, 0, 14, 7],
      [14, 0, 4, 5], [14, 4, 4, 2], [14, 8, 4, 7], [14, 12, 4, 5], [15, 0, 8, 2], [15, 8, 7, 0],
    ],
    beat: {
      dha: ['X...........x...', 'X...........x...'],
      ge: ['..o.......o.....', '..o...o...x...x.'],
      na: ['....X...x.....x.', '....X...x.x.x.xx'],
      tin: ['......x......o..', '......x.....o...'],
      te: ['...o.o.o.o.o...o', '...o.o.oo.o.o.o.'],
      dhol: ['x.....o...x.....', 'x.....o...x.x...'],
      shaker: ['o.x.o.x.o.x.o.x.', 'o.x.o.x.o.x.o.xx'],
    },
    drive: {
      kick: ['X...X...X...X...', 'X...X...X...X.X.'],
      clap: ['....X.......X...', '....X.......X..x'],
      hat: ['o.X.o.X.o.X.o.X.', 'o.X.o.X.oxX.oxXx'],
      stick: ['..x..x....x..x..', '..x..x..x.x.xxxx'],
    },
  },
  // D major, wide open, for everything that flies and for dawn.
  sky: {
    bpm: 112,
    tonic: 62,
    chords: [[0, 7, 12, 16], [0, 7, 14, 16], [-3, 4, 12, 16], [-3, 4, 9, 12], [-7, 0, 9, 12], [-7, 2, 9, 12], [-5, 2, 9, 11], [-5, 2, 7, 11]],
    bass: '0.0.2.0.0.0.2.1.',
    voice: 'flute',
    bright: 1350,
    lead: [
      [0, 0, 8, 7], [0, 8, 8, 12], [1, 0, 4, 11], [1, 4, 4, 9], [1, 8, 8, 7], [2, 0, 8, 4], [2, 8, 8, 9], [3, 0, 12, 7], [3, 12, 4, 4],
      [4, 0, 8, 9], [4, 8, 8, 12], [5, 0, 6, 14], [5, 6, 2, 12], [5, 8, 8, 9], [6, 0, 8, 11], [6, 8, 8, 14], [7, 0, 15, 7],
      [8, 0, 8, 16], [8, 8, 4, 14], [8, 12, 4, 12], [9, 0, 14, 7], [10, 0, 8, 12], [10, 8, 8, 9], [11, 0, 14, 4],
      [12, 0, 4, 5], [12, 4, 4, 7], [12, 8, 8, 9], [13, 0, 14, 12], [14, 0, 8, 14], [14, 8, 8, 11], [15, 0, 10, 7],
    ],
    beat: {
      dhol: ['X.......x.x.....', 'X.......x.x.x.x.'],
      na: ['....x.......x...', '....x...x...x.xx'],
      tin: ['..o...o...o...o.', '..o...o...o...o.'],
      te: ['.......o.o.....o', '...o...o.o.o.o.o'],
      shaker: ['x.o.x.o.x.o.x.o.', 'x.o.x.o.x.o.xxxx'],
    },
    drive: {
      kick: ['X...X...X...X...', 'X...X...X...X.x.'],
      clap: ['....X.......X...', '....X.......X.x.'],
      hat: ['ooXoooXoooXoooXo', 'ooXoooXoooXoxxXx'],
    },
  },
  // E with a flat second, and three against two, for the volcano.
  ash: {
    bpm: 124,
    tonic: 52,
    chords: [[0, 7, 12, 16], [0, 7, 12, 16], [1, 8, 13, 17], [1, 8, 13, 17], [0, 7, 12, 16], [0, 7, 10, 16], [-2, 5, 10, 13], [1, 8, 12, 17]],
    bass: '0.00.00.0.00.01.',
    voice: 'sitar',
    bright: 700,
    lead: [
      [0, 0, 3, 0], [0, 3, 3, 1], [0, 6, 2, 4], [0, 8, 4, 5], [0, 12, 4, 4], [1, 0, 4, 1], [1, 4, 12, 0],
      [2, 0, 3, 8], [2, 3, 3, 7], [2, 6, 2, 5], [2, 8, 8, 8], [3, 0, 4, 5], [3, 4, 4, 4], [3, 8, 8, 1],
      [4, 0, 3, 7], [4, 3, 3, 8], [4, 6, 2, 10], [4, 8, 8, 12], [5, 0, 4, 10], [5, 4, 4, 8], [5, 8, 8, 7],
      [6, 0, 8, 10], [6, 8, 8, 5], [7, 0, 4, 8], [7, 4, 4, 5], [7, 8, 8, 1],
      [9, 0, 3, 0], [9, 3, 3, 1], [9, 6, 10, 0], [10, 0, 8, 5], [10, 8, 8, 8], [11, 0, 8, 5], [11, 8, 8, 1], [12, 0, 14, 0],
      [14, 0, 4, 10], [14, 4, 4, 8], [14, 8, 4, 5], [14, 12, 4, 4], [15, 0, 14, 1],
    ],
    beat: {
      dhol: ['X..x..x.X..x..x.', 'X..x..x.X.x.xxxx'],
      stick: ['x.oox.oox.oox.oo', 'x.oox.oox.xxxxxx'],
      ge: ['X...............', 'X.......X.......'],
      na: ['......x.......x.', '......x...x.x.x.'],
      te: ['.o...o...o...o..', '.o...o...o...o.o'],
    },
    drive: {
      kick: ['X..X..X.X..X..X.', 'X..X..X.X.X.X.X.'],
      clap: ['....X.......X...', '....X.......X.XX'],
      hat: ['xoXoxoXoxoXoxoXo', 'xoXoxoXoxoXoxxXx'],
    },
  },
}

const pitch = (midi: number) => 440 * 2 ** ((midi - 69) / 12)
const force = { X: 1, x: .68, o: .36 } as Record<string, number>
const { sin, exp, PI, max, min, tanh } = Math

/** A plucked string. The soft clipping adds the buzz of a sitar bridge. */
export function pluck(hz: number, freq: number, secs: number, ring: number, buzz: number) {
  const out = new Float32Array(Math.floor(hz * secs)),
    // The averaging below delays the string by half a sample.
    period = hz / freq - .5,
    size = Math.ceil(period) + 2,
    line = new Float32Array(size),
    keep = 10 ** (-3 / (freq * ring)),
    rnd = random(Math.round(freq * 7))
  let low = 0
  for (let i = 0; i < size; i++) line[i] = low += ((rnd() * 2 - 1) - low) * .55
  const whole = Math.floor(period), part = period - whole
  let last = 0, rumble = 0
  for (let i = 0; i < out.length; i++) {
    const a = line[(i - whole + size * 2) % size], b = line[(i - whole - 1 + size * 2) % size],
      y = a + (b - a) * part,
      next = (y + last) * .5 * keep
    last = y
    line[i % size] = next
    const tone = y + buzz * (tanh(y * 7) * .34 - y * .3)
    rumble += (tone - rumble) * .004
    out[i] = (tone - rumble) * min(1, (out.length - i) / (hz * .05))
  }
  return out
}

/** One stroke of each drum. A tabla's skin is loaded, so its overtones are in tune. */
export function stroke(kind: Drum, hz: number, freq: number) {
  const secs = { dha: .75, ge: .6, na: .42, tin: .5, te: .07, dhol: .5, stick: .09, shaker: .06, kick: .38, clap: .24, hat: .05 }[kind],
    out = new Float32Array(Math.floor(hz * secs)),
    rnd = random(kind.charCodeAt(0) * 31 + kind.length)
  let phase = 0, low = 0, low2 = 0, wide = 0
  for (let i = 0; i < out.length; i++) {
    const t = i / hz, n = rnd() * 2 - 1
    low += (n - low) * .42
    low2 += (low - low2) * .42
    wide += (n - wide) * .09
    const high = n - low, mid = low2 - wide
    // The small drum, tuned to the tonic.
    const skin = (body: number, ring: number) =>
      body * sin(2 * PI * freq * t) * exp(-t * 8) +
      ring * (sin(2 * PI * freq * 2 * t) * exp(-t * 9) + .55 * sin(2 * PI * freq * 3 * t) * exp(-t * 13) + .28 * sin(2 * PI * freq * 4 * t) * exp(-t * 19)) +
      mid * 1.5 * exp(-t * 330)
    // The big drum. The heel of the hand bends it upwards.
    const bass = (from: number, to: number, fade: number) => {
      phase += 2 * PI * (from + (to - from) * (1 - exp(-t * 9)) + 60 * exp(-t * 110)) / hz
      return tanh(1.7 * sin(phase)) * exp(-t * fade) + .2 * sin(phase * 2) * exp(-t * fade * 1.5) + mid * .9 * exp(-t * 240)
    }
    let y = 0
    if (kind === 'na') y = skin(.16, .62)
    else if (kind === 'tin') y = skin(.5, .3) * .8
    else if (kind === 'te') y = mid * 2.2 * exp(-t * 75) + .25 * sin(2 * PI * freq * 1.5 * t) * exp(-t * 90)
    else if (kind === 'ge') y = bass(82, 112, 6.5) * .8
    else if (kind === 'dha') y = bass(78, 104, 5.5) * .72 + skin(.14, .5) * .75
    else if (kind === 'dhol') {
      phase += 2 * PI * (64 + 92 * exp(-t * 34)) / hz
      y = tanh(2.5 * sin(phase)) * .82 * exp(-t * 8) + .22 * sin(phase * 3) * exp(-t * 17) + mid * 1.2 * exp(-t * 70)
    } else if (kind === 'stick') y = mid * 1.9 * exp(-t * 62) + high * .35 * exp(-t * 110) + .3 * sin(2 * PI * 415 * t) * exp(-t * 60)
    else if (kind === 'kick') {
      phase += 2 * PI * (47 + 118 * exp(-t * 42)) / hz
      y = tanh(2.2 * sin(phase)) * exp(-t * 9.5) + high * .5 * exp(-t * 320)
    } else if (kind === 'clap') {
      const burst = exp(-(t % .011) * 190) * (t < .033 ? 1 : 0) + exp(-max(0, t - .033) * 24) * (t < .033 ? 0 : 1)
      y = mid * 2.5 * burst
    } else y = high * (kind === 'hat' ? .9 * exp(-t * 95) : .8 * min(1, t * 130) * exp(-t * 75))
    out[i] = y * min(1, (out.length - i) / (hz * .006))
  }
  return out
}

/** Let the game draw a frame. Preparing a layer in one go would hold it up. */
let since = 0
async function breathe() {
  if (performance.now() - since < 5) return
  await new Promise((done) => setTimeout(done))
  since = performance.now()
}

/** Render one layer of a theme to a loop without a seam, away from the main thread. */
export async function perform(name: ThemeName, layer: Layer, hz: number) {
  const theme = themes[name],
    step = 60 / theme.bpm / 4,
    length = loopBars(layer) * 16 * step,
    ring = 3.2,
    stereo = layer !== 'pulse',
    frames = Math.round(length * hz),
    c = new OfflineAudioContext(stereo ? 2 : 1, frames + Math.ceil(ring * hz), hz),
    rnd = random(layer.length * 97 + theme.bpm)
  const out = c.createGain()
  out.connect(c.destination)
  // A dark hall for this layer.
  const hall = c.createConvolver(), wet = c.createGain(), send = c.createGain()
  const space = c.createBuffer(stereo ? 2 : 1, Math.floor(hz * 2.4), hz)
  for (let ch = 0; ch < space.numberOfChannels; ch++) {
    const x = space.getChannelData(ch)
    let low = 0
    for (let i = 0; i < x.length; i++) {
      const u = i / x.length
      low += ((rnd() * 2 - 1) * (1 - u) ** 3.4 - low) * (.5 - .38 * u)
      x[i] = i < hz * .012 ? 0 : low
    }
    await breathe()
  }
  hall.buffer = space
  wet.gain.value = { pad: .5, lead: .55, pulse: .12, beat: .2, drive: .1 }[layer]
  send.connect(hall).connect(wet).connect(out)
  const bus = c.createGain()
  bus.connect(out)
  bus.connect(send)
  // Drums and strings are added up here. A graph with a node for every stroke is slow.
  const tape = c.createBuffer(stereo ? 2 : 1, frames + Math.ceil(ring * hz), hz),
    sides = [...Array(tape.numberOfChannels).keys()].map((ch) => tape.getChannelData(ch))
  const shot = async (data: Float32Array, t: number, level: number, pan = 0, rate = 1) => {
    const from = max(0, Math.round(t * hz)), turn = (pan + 1) * PI / 4
    sides.forEach((to, ch) => {
      const g = level * (stereo ? (ch ? sin(turn) : Math.cos(turn)) : 1),
        end = min(to.length - from, Math.floor((data.length - 1) / rate))
      for (let i = 0; i < end; i++) {
        const x = i * rate, k = x | 0, a = data[k]
        to[from + i] += g * (a + (data[k + 1] - a) * (x - k))
      }
    })
    await breathe()
  }
  const recorded = c.createBufferSource()
  const synth = (type: OscillatorType, freq: number, t: number, secs: number, level: number, cut: [number, number], attack = .004, detune = 0, pan = 0) => {
    const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain()
    o.type = type
    o.frequency.value = freq
    o.detune.value = detune
    f.Q.value = 1.1
    f.frequency.setValueAtTime(cut[0], t)
    f.frequency.exponentialRampToValueAtTime(cut[1], t + secs)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(level, t + attack)
    g.gain.setValueAtTime(level, t + max(attack, secs * .55))
    g.gain.linearRampToValueAtTime(0, t + secs)
    o.connect(f).connect(g)
    if (pan && stereo) {
      const p = c.createStereoPanner()
      p.pan.value = pan
      g.connect(p).connect(bus)
    } else g.connect(bus)
    o.start(t)
    o.stop(t + secs + .01)
  }
  const groove = async (parts: Groove, level: Partial<Record<Drum, number>>) => {
    for (const [kind, patterns] of Object.entries(parts) as [Drum, [string, string]][]) {
      // Tune the tabla near middle C whatever the key, as a player would.
      let skin = theme.tonic
      while (skin < 57) skin += 12
      const hit = stroke(kind, hz, pitch(skin)),
        pan = { na: .24, tin: .28, te: .16, dha: 0, ge: -.18, stick: -.3, shaker: .42, hat: -.2 }[kind as string] ?? 0
      for (let at = 0; at < bars * 16; at++) {
        const i = at % 16, f = force[patterns[at % 64 < 48 ? 0 : 1][i]]
        if (!f) continue
        // A little late on the off sixteenths and never twice quite the same.
        const t = (at + (i % 2 ? .09 : 0)) * step + (i ? rnd() * .005 : 0)
        await shot(hit, t, f * (.86 + rnd() * .2) * (level[kind] ?? .5), pan, .988 + rnd() * .024)
      }
    }
  }
  if (layer === 'pad') {
    for (const [bar, chord] of theme.chords.entries()) {
      const t = bar * 16 * step, secs = 16 * step + 1.3
      chord.forEach((n, i) => {
        for (const side of [-1, 1])
          synth('sawtooth', pitch(theme.tonic + n - (i ? 0 : 12)), t, secs, i ? .1 : .13,
            [theme.bright * .62, theme.bright], .75, side * (6 + i * 1.5), side * (.25 + i * .16))
      })
      synth('sine', pitch(theme.tonic - 24 + chord[0]), t, secs, .07, [400, 400], .5)
    }
    // A tanpura: fifth, tonic, tonic, low tonic, over and over.
    const strings: Float32Array[] = []
    for (const n of [-5, 0, 0, -12]) {
      strings.push(pluck(hz, pitch(theme.tonic + n - (theme.tonic > 58 ? 12 : 0)), 3, 5.5, .9))
      await breathe()
    }
    for (let beat = 0; beat < bars * 4; beat++)
      await shot(strings[beat % 4], beat * 4 * step + rnd() * .012, .26 + rnd() * .05, beat % 2 ? .3 : -.3)
  } else if (layer === 'lead' && theme.voice === 'sitar') {
    const cache = new Map<number, Float32Array>()
    const string = (n: number) => cache.get(n)!
    for (const n of new Set(theme.lead.flatMap((note) => [note[3], note[3] + 12]))) {
      cache.set(n, pluck(hz, pitch(theme.tonic + n), 2.6, 3.4, 1))
      await breathe()
    }
    for (const [bar, at, len, n] of theme.lead) {
      const t = (bar * 16 + at) * step, level = .62 + rnd() * .12
      await shot(string(n), t + rnd() * .006, level, -.12)
      // Held notes are struck again, more softly, and the sympathetic octave answers.
      if (len >= 8) await shot(string(n), t + 6 * step, level * .4, -.12)
      await shot(string(n + 12), t + 3 * step, level * .2, .42)
    }
  } else if (layer === 'lead') {
    // A bamboo flute: a near sine, its breath, and slides between the notes of a phrase.
    const tone = c.createGain(), o = c.createOscillator(), second = c.createOscillator(), soft = c.createGain(),
      air = c.createBufferSource(), band = c.createBiquadFilter(), breath = c.createGain(),
      sway = c.createOscillator(), depth = c.createGain()
    const hiss = air.buffer = c.createBuffer(1, hz * 2, hz), x = hiss.getChannelData(0)
    for (let i = 0; i < x.length; i++) x[i] = rnd() * 2 - 1
    air.loop = true
    band.type = 'bandpass'
    band.Q.value = 5
    breath.gain.value = .16
    soft.gain.value = .17
    second.type = 'triangle'
    sway.frequency.value = 5.1
    depth.gain.value = 0
    sway.connect(depth)
    depth.connect(o.detune)
    depth.connect(second.detune)
    tone.gain.value = 0
    o.connect(tone)
    second.connect(soft).connect(tone)
    air.connect(band).connect(breath).connect(tone)
    tone.connect(bus)
    // One soft echo, three sixteenths behind.
    const echo = c.createDelay(1), again = c.createGain(), side = c.createStereoPanner()
    echo.delayTime.value = 3 * step
    again.gain.value = .26
    side.pan.value = .5
    tone.connect(echo).connect(again).connect(side).connect(bus)
    theme.lead.forEach(([bar, at, len, n], i) => {
      const t = (bar * 16 + at) * step, end = t + len * step, f = pitch(theme.tonic + n),
        before = theme.lead[i - 1], tied = before && before[0] * 16 + before[1] + before[2] === bar * 16 + at
      for (const [p, k] of [[o.frequency, 1], [second.frequency, 2], [band.frequency, 2]] as const) {
        if (tied) p.setTargetAtTime(f * k, t - .02, .022)
        else p.setValueAtTime(f * k * .965, t), p.setTargetAtTime(f * k, t, .03)
      }
      tone.gain.setTargetAtTime(.42, t, tied ? .02 : .045)
      tone.gain.setTargetAtTime(.33, t + .12, .2)
      tone.gain.setTargetAtTime(tied ? .24 : .2, end - .05, .02)
      const next = theme.lead[i + 1]
      if (!next || next[0] * 16 + next[1] > bar * 16 + at + len) tone.gain.setTargetAtTime(0, end, .07)
      depth.gain.setTargetAtTime(0, t, .03)
      if (len >= 6) depth.gain.setTargetAtTime(17, t + .28, .2)
    })
    for (const s of [o, second, air, sway]) s.start()
  } else if (layer === 'pulse') {
    for (let bar = 0; bar < bars; bar++) {
      const chord = theme.chords[bar], figure = [chord[0], chord[0] + 7, chord[0] + 12]
      ;[...theme.bass].forEach((mark, i) => {
        if (mark === '.') return
        const t = (bar * 16 + i) * step, f = pitch(theme.tonic - 24 + figure[+mark]), accent = i % 8 ? .8 : 1
        synth('sawtooth', f * 2, t, step * 1.7, .3 * accent, [theme.bright * 3, 240], .004, 5)
        synth('square', f, t, step * 1.7, .17 * accent, [theme.bright * 1.6, 170], .004, -4)
      })
      // Glassy broken chords above the bass.
      for (let i = 0; i < 16; i += 2) {
        const n = chord[1 + ([0, 1, 2, 1, 2, 0, 1, 2][i / 2] % (chord.length - 1))]
        synth('triangle', pitch(theme.tonic + 12 + n), (bar * 16 + i) * step, step * 2.4, .085 + .03 * rnd(), [4200, 900], .006)
      }
      await breathe()
    }
  } else if (layer === 'beat') {
    await groove(theme.beat, { dhol: .5, stick: .5, dha: .62, ge: .46, na: .62, tin: .5, te: .45, shaker: .42 })
  } else {
    await groove(theme.drive, { kick: .62, clap: .62, hat: .5, stick: .42 })
    for (let bar = 0; bar < bars; bar++) {
      const chord = theme.chords[bar]
      // Short strings, pushing on every eighth.
      for (let i = 0; i < 16; i += 2)
        chord.slice(1).forEach((n, k) =>
          synth('sawtooth', pitch(theme.tonic + n), (bar * 16 + i) * step, step * 1.5, (i % 4 ? .15 : .1) * (i === 6 || i === 14 ? 1.5 : 1),
            [theme.bright * 3.4, 500], .008, (k - 1) * 7, (k - 1) * .45))
      await breathe()
    }
  }
  recorded.buffer = tape
  recorded.connect(bus)
  recorded.start()
  const played = await c.startRendering()
  // Fold what still rings after the end back over the start, so that the loop is seamless.
  const loop = new AudioBuffer({ length: frames, numberOfChannels: played.numberOfChannels, sampleRate: hz })
  // Match the layers by what a laptop speaker can play, which is little below 200 Hz.
  let power = 0, peak = 0
  const damp = 1 - exp(-2 * PI * 200 / hz)
  for (let ch = 0; ch < loop.numberOfChannels; ch++) {
    const from = played.getChannelData(ch), to = loop.getChannelData(ch)
    to.set(from.subarray(0, frames))
    for (let i = frames; i < from.length; i++) to[i - frames] += from[i]
    await breathe()
    let deep = 0, deeper = 0
    for (let i = 0; i < frames; i++) {
      const v = to[i]
      deep += (v - deep) * damp
      const a = v - deep
      deeper += (a - deeper) * damp
      power += (a - deeper) ** 2
      if (v > peak) peak = v
      else if (-v > peak) peak = -v
    }
    await breathe()
  }
  const loud = { pad: .026, lead: .042, pulse: .03, beat: .045, drive: .04 }[layer],
    gain = min(loud / Math.sqrt(power / frames / loop.numberOfChannels), .8 / peak)
  for (let ch = 0; ch < loop.numberOfChannels; ch++) {
    const x = loop.getChannelData(ch)
    for (let i = 0; i < frames; i++) x[i] *= gain
  }
  return loop
}
