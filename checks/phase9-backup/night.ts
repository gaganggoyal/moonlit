import * as T from 'three'
import { V, bake, basic, clamp, cyl, group, oval, random, rod, surface, TAU } from './art'
import { read, session, store } from './profile'
import { Motion, obstacles, params } from './motion'
import { env, glow } from './city'
import { weather } from './weather'
import type { Sound } from './sound'

export const tools = [
  ['Rifle', 30, 0.108, 1.27],
  ['Shotgun', 7, 0.56, 1.64],
  ['Flare', 4, 0.83, 1.97],
] as const
function beast() {
  const g = new T.Group(),
    shell = surface(0x192635, 0.28, 0.42),
    bone = surface(0x775571, 0.32, 0.45),
    ember = basic(0xff3914, 5)
  oval(g, shell, 0, 1, 0, 0.39, 0.59, 0.37).rotation.x = 0.6
  oval(g, shell, 0, 1.39, 0.39, 0.274, 0.263, 0.323)
  for (const s of [-1, 1]) {
    rod(g, ember, [s * 0.043, 1.4, 0.705], [s * 0.203, 1.46, 0.605], 0.032, 0.061)
    rod(g, bone, [s * 0.19, 1.33, 0.497], [s * 0.257, 1.096, 0.716], 0.068, 0.008)
    for (let i = 0; i < 4; i++)
      rod(
        g,
        i === 2 ? ember : bone,
        [0, 1.27 - i * 0.14, 0.414 - i * 0.05],
        [s * 0.365, 1.39 - i * 0.129, 0.18 - i * 0.04],
        0.024,
        0.043,
      )
    rod(g, shell, [s * 0.14, 0.78, -0.12], [s * 0.44, 0.46, 0.2], 0.17, 0.126)
    rod(g, bone, [s * 0.44, 0.46, 0.2], [s * 0.32, 0.044, -0.22], 0.127, 0.077)
    rod(g, shell, [s * 0.22, 1.26, 0.18], [s * 0.78, 0.82, 0.14], 0.175, 0.123)
    rod(g, bone, [s * 0.78, 0.82, 0.14], [s * 0.61, 0.22, 0.73], 0.133, 0.058)
    for (let j = 0; j < 3; j++) {
      rod(
        g,
        shell,
        [s * (0.52 + j * 0.083), 0.27, 0.72],
        [s * (0.48 + j * 0.085), 0.02, 0.97],
        0.041,
        0.008,
      )
      rod(
        g,
        bone,
        [s * 0.22, 1.37 - j * 0.09, -j * 0.1],
        [s * (0.52 + j * 0.08), 1.96 - j * 0.1, -0.23 - j * 0.18],
        0.103,
        0.005,
      )
    }
  }
  bake(g)
  return g
}
type Foe = {
  o: T.Group
  hp: number
  big: boolean
  jump: boolean
  time: number
  spawn: T.Vector3
  landing: T.Vector3
  speed: number
  stagger: number
}
export class Night {
  rng = random(5408)
  prototype = beast()
  foes: Foe[] = []
  wave = 1
  elapsed = 0
  next = 0
  spawned = 0
  total = 0
  delay = 0
  dawn = 0
  endless = false
  hp = 100
  max = 100
  score = 0
  combo = 0
  comboTime = 0
  cool = 0
  gun = 0
  rounds = [30, 7, 4]
  reload = 0
  power = 1
  speed = 1
  hurt = 0
  strike = false
  hit = 0
  kills = 0
  title = ''
  message = 0
  flare = new T.PointLight(0xff280d, 0, 13)
  flareSprite = glow(this.flare, 0, 0, 0, 0xff4319, 2.8)
  lost = false
  bossHP = 0
  bossMax = 0
  slow = 0
  stop = 0
  recoil = 0
  constructor(
    public scene: T.Scene,
    public move: Motion,
    public audio: Sound,
  ) {
    scene.add(this.flare)
    this.delay = params.has('skip') ? 1.1 : 7.34
    this.setup()
  }
  setup() {
    this.elapsed = this.spawned = this.next = 0
    this.total = 10 + this.wave * 2
    session.wave = this.wave
  }
  tell(label: string, d = 2) {
    this.title = label
    this.message = d
  }
  record() {
    session.score = this.score
    if (this.score > Number(read('best', '0'))) store('best', String(this.score))
  }
  perk(i: number) {
    if (i === 0) {
      this.max += 30
      this.hp = this.max
    }
    if (i === 1) this.power += 0.35
    if (i === 2) this.speed *= 1.32
    session.show('play')
  }
  again() {
    this.endless = true
    this.dawn = 0
    this.wave++
    this.delay = 3
    this.hp = this.max
    this.setup()
    session.show('play')
  }
  spawn() {
    const big = this.wave === 10 && this.spawned === 0
    const jump = !big && this.wave >= 2 && this.rng() < 0.32
    const a = this.spawned % 4 === 3 && this.wave > 1 ? this.rng() * TAU : (this.rng() - 0.5) * 1.33
    const v = new V(Math.sin(a), 0, -Math.cos(a))
    if (big) v.set(-0.11, 0, -1)
    v.multiplyScalar(1 / Math.max(Math.abs(v.x) / 14.7, Math.abs(v.z) / 13.66))
    const o = this.prototype.clone(),
      size = big ? 2.46 : jump ? 0.86 : 1
    o.scale.setScalar(size)
    this.scene.add(o)
    if (big) {
      this.tell('THE DROWNED KING', 3)
      this.bossHP = this.bossMax = 87
      glow(o, 0, 1.47, 0.68, 0xff400e, 2)
      for (let i = -2; i <= 2; i++)
        cyl(o, basic(0xff7040, 2), i * 0.1, 1.79, 0.38, 0.013, 0.45 - Math.abs(i) * 0.055, 0.06, 5)
    }
    const start = v.clone().multiplyScalar(jump ? 1.43 : 1)
    start.y = big ? -26 : jump ? -0.8 : -2.43
    o.position.copy(start)
    this.foes.push({
      o,
      hp: big ? this.bossMax : jump ? 2 : 2 + Math.floor(this.wave / 4),
      big,
      jump,
      time: 0,
      spawn: start,
      landing: v.multiplyScalar(jump ? 0.5 : 0.85),
      speed: big ? 0.93 : (1.06 + this.wave * 0.115 + this.rng() * 0.6) * (jump ? 1.55 : 1),
      stagger: 0,
    })
    this.spawned++
  }
  cycle() {
    this.gun = (this.gun + 1) % 3
    this.reload = 0
    this.cool = 0.22
    this.audio.play(390, 190, 0.15, 0.11, true)
  }
  load() {
    if (this.rounds[this.gun] < tools[this.gun][1] && this.reload <= 0) {
      this.reload = tools[this.gun][3] / this.speed
      this.audio.play(840, 2410, 0.21, 0.15, true)
    }
  }
  pick() {
    this.hp = Math.min(this.max, this.hp + 38)
    this.rounds = [30, 7, 4]
    this.reload = 0
    this.tell('SUPPLIES   +38 HP')
  }
  damage(e: Foe, amount: number) {
    if (!this.foes.includes(e)) return
    e.hp -= amount * this.power
    e.stagger = 0.166
    this.hit = 0.15
    if (e.big) this.bossHP = Math.max(0, e.hp)
    if (e.hp > 0) return
    this.foes.splice(this.foes.indexOf(e), 1)
    e.o.removeFromParent()
    this.kills++
    this.stop = 0.047
    this.audio.play(710, 161, 0.2, 0.22, true)
    if (this.spawned === this.total && !this.foes.length) {
      this.slow = 0.79
      this.delay = 0.27
    }
    this.combo = this.comboTime > 0 ? Math.min(8, this.combo + 1) : 1
    this.comboTime = 5.75
    this.score += (e.big ? 2000 : e.jump ? 160 : 100) * this.combo
    this.record()
  }
  blast(p: T.Vector3) {
    for (const e of [...this.foes]) if (e.o.position.distanceTo(p) < 7.4) this.damage(e, 21)
  }
  shoot(cam: T.PerspectiveCamera) {
    if (this.cool > 0 || this.reload > 0 || session.watch) return
    if (!this.rounds[this.gun]) {
      this.load()
      return
    }
    this.rounds[this.gun]--
    this.cool = tools[this.gun][2]
    const dir = cam.getWorldDirection(new V()),
      ray = new T.Raycaster(cam.position, dir, 0, 68)
    const limit = ray.intersectObject(this.move.wall, false)[0]?.distance ?? 65
    let hit = cam.position
      .clone()
      .addScaledVector(dir, Math.min(limit, dir.y < -0.01 ? -cam.position.y / dir.y : 65))
    let nearest = limit,
      enemy: Foe | undefined
    for (const e of this.foes) {
      const center = e.o.position.clone().add(new V(0, e.big ? 2.53 : 1, 0)),
        dist = center.distanceTo(cam.position)
      if (
        dist > limit + 0.24 ||
        ray.ray.distanceToPoint(center) > (e.big ? 2.25 : 0.87) + (this.gun === 1 ? 0.091 * dist : 0)
      )
        continue
      if (this.gun === 1) this.damage(e, dist < 12 ? 5 : 2)
      if (dist < nearest) {
        enemy = e
        nearest = dist
        hit = center
      }
    }
    if (this.gun === 0 && enemy) this.damage(enemy, 1)
    if (this.gun === 2) {
      this.flare.position.copy(hit)
      this.flare.position.y += 0.67
      this.flare.intensity = 186
      for (const e of [...this.foes]) if (e.o.position.distanceTo(hit) < 4.68) this.damage(e, 6)
    }
    if (!this.rounds[this.gun]) this.load()
    return hit
  }
  tick(dt: number) {
    this.hurt = Math.max(0, this.hurt - dt)
    this.cool -= dt
    this.message -= dt
    this.hit -= dt
    this.flare.intensity *= Math.exp(-dt * 1.44)
    this.flareSprite.visible = this.flare.intensity > 2
    if (this.comboTime > 0) this.comboTime -= dt
    else this.combo = 0
    if (this.reload > 0) {
      this.reload -= dt
      if (this.reload <= 0) {
        this.rounds[this.gun] = tools[this.gun][1]
        this.audio.play(1750, 370, 0.22, 0.15, true)
      }
    }
    if (session.watch) return
    if (this.dawn > 0) {
      this.dawn += dt
      const d = (env.dawn.value = Math.min(1, this.dawn / 6))
      weather.strength.value = 1 - d * 0.89
      if (this.dawn > 7.6) {
        this.record()
        session.show('won')
      }
      return
    }
    if (this.delay > 0) {
      this.delay -= dt
      return
    }
    this.elapsed += dt
    const duration = 59 + Math.min(15, this.wave)
    if (this.elapsed >= this.next && this.spawned < this.total) {
      this.spawn()
      this.next += duration / (this.total - 1)
    }
    const player = this.move.pos
    for (const e of this.foes) {
      e.time += dt
      e.stagger -= dt
      const q = e.o.position
      const rise = e.big ? 4 : e.jump ? 1.29 : 1.61,
        f = Math.min(1, e.time / rise)
      if (f < 1) {
        q.lerpVectors(e.spawn, e.landing, f)
        q.y += Math.sin(Math.PI * f) * (e.jump ? 5.8 : e.big ? 1.3 : 1.05)
      } else {
        const dir = player.clone().sub(q)
        dir.y = 0
        const dist = dir.length(),
          contact = e.big ? 2.74 : 1.21
        if (dist > contact || e.stagger > 0)
          q.addScaledVector(dir.normalize(), dt * (e.stagger > 0 ? -2 : e.speed))
        let up = 0
        for (const [x, z, w, d, h] of obstacles)
          if (Math.abs(q.x - x) < w * 0.5 + 0.25 && Math.abs(q.z - z) < d * 0.5 + 0.25) up = h
        q.y += clamp(up - q.y, -dt * 6, dt * 9)
        q.y = Math.max(0, q.y)
        if (
          dist <= contact + 0.15 &&
          Math.abs(player.y - q.y) < 1.05 &&
          this.hurt <= 0 &&
          this.move.dash < 1.12 &&
          e.stagger <= 0
        ) {
          this.hp -= e.big ? 23 : 9
          this.hurt = 0.84
          this.move.vel.addScaledVector(dir.normalize(), 7)
          this.audio.play(178, 42, 0.46, 0.41)
          if (this.hp <= 0) {
            this.hp = 0
            this.record()
            session.show('lost')
            return
          }
        }
      }
      e.o.rotation.set(
        e.stagger > 0 ? -0.38 : Math.sin(e.time * 8) * 0.098,
        Math.atan2(player.x - q.x, player.z - q.z),
        Math.sin(e.time * 7) * 0.113,
        'YXZ',
      )
    }
    if (this.spawned === this.total && !this.foes.length) {
      store('survived', String(Math.max(Number(read('survived', '0')), this.wave)))
      if (this.wave === 10) {
        this.dawn = 0.001
        this.tell('DAWN OVER MEGHPUR', 6)
        return
      }
      const perk = [3, 6, 9].includes(this.wave)
      this.wave++
      this.hp = Math.min(this.max, this.hp + 25)
      this.delay = 3
      this.setup()
      this.tell('WAVE ' + String(this.wave).padStart(2, '0') + '   /   INCOMING', 3)
      if (perk) session.show('perk')
    }
  }
}
