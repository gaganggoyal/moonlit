import { clamp } from '../art'
import { session } from '../profile'
import { fleet } from './fleet'

const cruise = 6.1,
  loop = 192
const kinds = [3, 1, 2, 3, 4, 1, 3, 3, 1, 2, 3, 4, 1]
const wrap = (v: number, n: number) => ((v % n) + n) % n
// Both directions move over near the start: for the fire stairs on one side of the
// road, and for the auto-rickshaw and the boat parked on the other.
function across(lane: number, dir: number, z: number) {
  const room = lane !== 24 ? 0 : dir > 0 ? 15.5 - Math.abs(z + 10.5) : 13 - Math.abs(z)
  return lane + dir * (3.48 - 1.035 * clamp(room / 5, 0, 1))
}
/**
 * Something in the road: its outline as points with a radius, its speed along z, and the
 * distance that drivers keep from it.
 */
export type Obstacle = { points: [number, number][]; r: number; speed: number; room: number }

/**
 * Sixty vehicles on a fixed timetable around the player. They leave it only to brake for
 * each other or for something in their lane, and then catch up.
 */
export class Traffic {
  private stopped = new Float64Array(60)
  private quietUntil = 0
  late = new Float64Array(60)
  pace = new Float64Array(60).fill(cruise)
  reset() {
    this.stopped.fill(0)
    this.quietUntil = 0
    this.late.fill(0)
    this.pace.fill(cruise)
    this.fixed = 0
  }
  // Set while a Studio take records or replays, so that it goes the same way at
  // another graphics level.
  fixed = 0
  get count() {
    return this.fixed || (session.active === 'High' ? 60 : session.active === 'Medium' ? 45 : 25)
  }
  /** Vehicle i at a moment. It repeats every 192 metres, so take the copy nearest to a point. */
  at(i: number, t: number, x: number, z: number) {
    const dir = i % 2 ? 1 : -1,
      here = Math.round((x - 24) / 48),
      // Five streets at a time, and each street keeps its own vehicles as you cross town.
      lane = 24 + 48 * (here - 2 + wrap((i % 5) - here, 5)),
      way = Math.floor(i / 10) * 32 + (i % 5) * 9 + 48 + dir * (t * cruise - this.late[i]),
      at = z - loop / 2 + wrap(way - z, loop)
    return { i, dir, lane, kind: kinds[i % 13], x: across(lane, dir, at), z: at }
  }
  /** Vehicles drive only where the road is built. */
  static shown(x: number, z: number) {
    return x >= -660 && x <= 442 && Math.abs(z) <= 752 && (x >= -388 || Math.abs(z) >= 484)
  }
  step(dt: number, t: number, x: number, z: number, obstacles: Obstacle[], honk?: (distance: number, side: number, tone: number) => void) {
    if (dt <= 0) return
    const all = Array.from({ length: this.count }, (_, i) => this.at(i, t - dt, x, z))
    for (const { i, dir, lane, kind, z: at } of all) {
      const [width, , length] = fleet[kind].size
      let limit = 99,
        free = 99
      // Slow down in time to stop, and never roll into it.
      const brake = (gap: number, speed: number, room: number) => {
        limit = Math.min(limit, Math.sqrt(speed ** 2 + 8 * Math.max(0, gap - room)))
        free = Math.min(free, Math.max(0, gap - 0.3))
      }
      for (let j = i % 10; j < all.length; j += 10) {
        if (j === i) continue
        const gap = wrap((all[j].z - at) * dir, loop) - (length + fleet[all[j].kind].size[2]) / 2
        brake(gap, this.pace[j], 1.6)
      }
      for (const o of obstacles) {
        const near = length / 2 + o.r
        let gap = 99
        for (const [px, pz] of o.points) {
          const ahead = (pz - at) * dir - near
          // The lane may bend while the vehicle passes, so look at all of it.
          if (
            ahead > -2 * near &&
            ahead < Math.min(gap, 40) &&
            Math.abs(lane - px) < 8 &&
            [-near, 0, near].some((d) => Math.abs(across(lane, dir, pz + d) - px) < width / 2 + o.r - 0.03)
          )
            gap = ahead
        }
        // Alongside or past it: drive on. Otherwise the two could hold each other forever.
        if (gap < 99 && gap > -0.25) brake(gap, Math.max(0, o.speed * dir), o.room)
      }
      const behind = wrap(this.late[i] + loop / 2, loop) - loop / 2,
        goal = Math.min(limit, cruise + clamp(behind * 0.12, -1.4, 1.4)),
        now = this.pace[i],
        next = goal < now ? Math.max(goal, now - 14 * dt) : Math.min(goal, now + 2.2 * dt)
      this.pace[i] = Math.min(next, free / dt)
      this.late[i] += (cruise - this.pace[i]) * dt
      if (this.pace[i] > .25) this.stopped[i] = 0
      else {
        this.stopped[i] += dt
        if (t < this.quietUntil || this.stopped[i] < 3 + (i * 7 % 11) * .25) continue
        const dx = all[i].x - x, distance = Math.hypot(dx, at - z)
        if (distance > 29 || !Traffic.shown(all[i].x, at)) continue
        honk?.(distance, dx, 310 + i % 5 * 29)
        this.stopped[i] = -12
        this.quietUntil = t + 2.6
      }
    }
  }
}
