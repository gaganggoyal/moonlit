import type { aviation } from './air'
import type { Night } from './night'
import { session } from './profile'
import { layers, loopBars, perform, pluck, stroke, themes, type Layer, type ThemeName } from './score'
import type { Sound } from './sound'
import type { World } from './world'

// How far up each layer is, from a quiet walk to the Drowned King.
const mixes: Record<Layer, number>[] = [
  { pad: 1, lead: 1, pulse: 0, beat: 0, drive: 0 },
  { pad: 1, lead: .9, pulse: .85, beat: .4, drive: 0 },
  { pad: .8, lead: .65, pulse: 1, beat: 1, drive: 0 },
  { pad: .7, lead: .55, pulse: 1, beat: 1, drive: 1 },
]
type Playing = { name: ThemeName; from: number; out: GainNode; parts: Map<Layer, GainNode>; loops: AudioBufferSourceNode[] }
const phone = matchMedia('(pointer: coarse)').matches

export class Music {
  playing?: Playing
  level = 0
  private bus?: GainNode
  private dip?: GainNode
  private veil?: BiquadFilterNode
  private calm = 0
  private blurred = false
  private strikes = new Map<string, AudioBuffer>()
  private scores = new Map<ThemeName, Map<Layer, AudioBuffer>>()
  constructor(public sound: Sound) {
    const c = sound.ctx
    if (!c || !sound.out) return
    this.bus = c.createGain()
    this.dip = c.createGain()
    this.veil = c.createBiquadFilter()
    this.veil.frequency.value = 20000
    this.bus.connect(this.veil).connect(this.dip).connect(sound.out)
    sound.duck = (delay) => {
      const g = this.dip!.gain, t = c.currentTime + delay
      g.cancelScheduledValues(t)
      g.setTargetAtTime(.22, t, .03)
      g.setTargetAtTime(1, t + .8, .5)
    }
  }
  setVolume(v: number) {
    if (this.bus) this.bus.gain.value = v * 2.7
  }
  /** Called with every frame of play. Louder comes on the next bar, quieter waits a while. */
  follow(name: ThemeName, level: number, slow: boolean, dt: number) {
    const c = this.sound.ctx
    if (!c || !this.veil || c.state !== 'running') return
    if (slow !== this.blurred) {
      this.blurred = slow
      this.veil.frequency.setTargetAtTime(slow ? 420 : 20000, c.currentTime, slow ? .04 : .2)
    }
    if (this.playing?.name !== name) {
      this.level = level
      void this.start(name)
      return
    }
    this.calm = level < this.level ? this.calm + dt : 0
    if (level <= this.level && this.calm < 5) return
    this.calm = 0
    this.level = level
    this.mix(this.playing)
  }
  private async start(name: ThemeName) {
    const c = this.sound.ctx!, old = this.playing, out = c.createGain()
    const now: Playing = this.playing = { name, from: 0, out, parts: new Map(), loops: [] }
    if (old) {
      old.out.gain.setTargetAtTime(0, c.currentTime, .5)
      for (const loop of old.loops) loop.stop(c.currentTime + 4)
      setTimeout(() => old.out.disconnect(), 5000)
    }
    out.connect(this.bus!)
    // Two scores fit in memory, this one and the one before it.
    const score = this.scores.get(name) ?? new Map<Layer, AudioBuffer>()
    this.scores.delete(name)
    this.scores.set(name, score)
    for (const key of [...this.scores.keys()].slice(0, -2)) this.scores.delete(key)
    const missing = new Set<Layer>(layers)
    while (missing.size) {
      // The pad first, and then whatever the moment needs most.
      const mix = mixes[this.level],
        layer = [...missing].reduce((a, b) => (a !== 'pad' && mix[b] > mix[a] ? b : a))
      missing.delete(layer)
      let buffer = score.get(layer)
      if (!buffer) {
        try {
          buffer = await perform(name, layer, phone ? 32000 : Math.min(48000, c.sampleRate))
        } catch (err) {
          console.warn('Music layer skipped:', layer, err)
          continue
        }
        score.set(layer, buffer)
      }
      if (this.playing !== now) return
      const loop = c.createBufferSource(), gain = c.createGain(), at = c.currentTime + .08
      now.from ||= at
      gain.gain.value = 0
      loop.buffer = buffer
      loop.loop = true
      loop.connect(gain).connect(out)
      loop.start(at, (at - now.from) % buffer.duration)
      now.loops.push(loop)
      now.parts.set(layer, gain)
      this.mix(now, layer)
    }
    // The cues belong to the roof. Have them ready before the first wave is over.
    if (name !== 'roof') return
    for (const n of [...this.run(name), 'dhol', 'stick'] as const) {
      this.strike(name, n)
      await new Promise((done) => setTimeout(done, 30))
    }
  }
  private run(name: ThemeName) {
    const { chords } = themes[name]
    return [0, 7, 12, chords[0][chords[0].length - 1] % 12 + 12, 19]
  }
  /** One drum stroke, or one string that many semitones above the tonic. */
  private strike(name: ThemeName, what: number | 'dhol' | 'stick') {
    const c = this.sound.ctx!, key = name + what
    let buffer = this.strikes.get(key)
    if (!buffer) {
      const hz = c.sampleRate,
        data = typeof what === 'number' ? pluck(hz, 440 * 2 ** ((themes[name].tonic + what - 69) / 12), 2, 2.6, 1) : stroke(what, hz, 220)
      buffer = c.createBuffer(1, data.length, hz)
      buffer.getChannelData(0).set(data)
      this.strikes.set(key, buffer)
    }
    return buffer
  }
  /** The start of the next bar that leaves time for a drum roll into it. */
  private bar(now: Playing) {
    const length = 240 / themes[now.name].bpm, t = this.sound.ctx!.currentTime + .6
    return now.from + Math.max(0, Math.ceil((t - now.from) / length)) * length
  }
  private mix(now: Playing, only?: Layer) {
    const c = this.sound.ctx!, bar = this.bar(now)
    for (const [layer, part] of now.parts) {
      if (only && only !== layer) continue
      const level = mixes[this.level][layer], soft = layer === 'pad' || layer === 'lead'
      part.gain.cancelScheduledValues(c.currentTime)
      // Pads swell, drums arrive on the beat, and everything leaves gently.
      part.gain.setTargetAtTime(level, soft ? c.currentTime : bar, soft ? .5 : level > part.gain.value ? .012 : .4)
    }
  }
  /** A drum roll into the next bar for a new wave, or a run on the sitar for good news. */
  cue(kind: 'wave' | 'clear') {
    const c = this.sound.ctx, now = this.playing
    if (!c || !now?.from || !this.bus || c.state !== 'running') return
    const step = 15 / themes[now.name].bpm
    const play = (what: number | 'dhol' | 'stick', t: number, level: number, pan = 0) => {
      const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner()
      s.buffer = this.strike(now.name, what)
      g.gain.value = level
      p.pan.value = pan
      s.connect(g).connect(p).connect(this.bus!)
      if (this.sound.echo) p.connect(this.sound.echo)
      s.start(t)
    }
    if (kind === 'wave') {
      const at = this.bar(now)
      for (let i = 0; i < 4; i++) {
        const t = at - (4 - i) * step * .98
        play('dhol', t, .12 + i * .05, i % 2 ? .25 : -.25)
        play('stick', t + step / 2, .08 + i * .03, .3)
      }
      play('dhol', at, .42)
    } else this.run(now.name).forEach((n, i) => play(n, c.currentTime + .05 + i * .11, .2, -.3 + i * .15))
  }
}

/** Choose the theme, the tension and the engine from what is happening in the game. */
export function soundtrack(sound: Sound, night: Night, air: ReturnType<typeof aviation>) {
  const music = new Music(sound)
  let wave = 0, fighting = false
  function roof(): [ThemeName, number] {
    if (night.dawn > 0) return ['sky', 1]
    if (session.watch || session.needsSetup) return ['roof', 0]
    const n = night.foes.length
    if (!n) return ['roof', night.spawned && night.spawned < night.total ? 1 : 0]
    if (night.bossHP > 0 || n >= 6 || night.hp < 32 || night.wave >= 8) return ['roof', 3]
    return ['roof', n < 3 && night.wave < 3 ? 1 : 2]
  }
  function place(world: World): [ThemeName, number] {
    const { street, heli, flight, ash, mode } = world
    if (mode === 'ash') {
      const hot = !!ash && (ash.heat > 720 || ash.ash > 55 || ash.overheated > 0 || ash.returning)
      return ['ash', hot ? 3 : 2]
    }
    if (mode === 'jet' || mode === 'plane')
      return ['sky', !flight?.airborne ? 1 : mode === 'jet' || flight.index > 8 ? 3 : 2]
    if (mode === 'helicopter') return ['sky', heli.carrying || heli.winching ? 2 : 1]
    if (mode === 'city' || street.tiers) return ['street', 0]
    const { stage, remaining, complete } = street.delivery, started = stage > 0 && !complete
    if (started && remaining <= 75) return ['street', 3]
    if (street.ride) return ['street', Math.abs(street.speed) > 5 ? 2 : 1]
    return ['street', started ? 1 : 0]
  }
  return {
    music,
    tick(dt: number, world?: World) {
      const there = session.zone !== 'roof' && world
      const [name, level] = there ? place(world) : roof()
      music.follow(name, level, !there && (air.slow > 0 || night.slow > 0), dt)
      if (!there && !session.watch) {
        const now = night.foes.length > 0
        if (now && !fighting && night.wave !== wave) {
          wave = night.wave
          music.cue('wave')
        }
        if (fighting && !now && night.spawned === night.total) music.cue('clear')
        fighting = now
      }
      const flying = there && (world.mode === 'jet' || world.mode === 'plane') ? world.flight : undefined
      if (flying) sound.engine(world!.mode, flying.speed / 150, flying.throttle, flying.view === 1 || flying.view === 4)
      else if (there && (world.mode === 'street' || world.mode === 'stairs') && world.street.ride) {
        const { ride, speed, push, rush } = world.street
        sound.engine(['', 'car', 'auto', 'boat'][ride], Math.abs(speed) / [1, 19, 12, 22][ride], push, false, rush)
      } else if (there && (world.mode === 'helicopter' || world.mode === 'ash'))
        sound.engine('heli', world.heli.power, world.heli.power, world.heli.view === 1)
      else sound.engine('')
    },
  }
}
