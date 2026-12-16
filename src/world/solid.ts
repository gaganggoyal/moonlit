import * as T from 'three'
import { streetscape } from './streetscape'
import { blocks } from './ring'

// Everything on the street that stops a walker, a vehicle or the camera, as upright
// boxes. `w` and `l` are half the width and half the length.
export type Solid = {
  x: number
  z: number
  w: number
  l: number
  high: number
  low?: number
  yaw?: number
  /** Metres per second along z, for a moving vehicle. */
  speed?: number
}
export type Body = { w: number; l: number; high: number }
// On foot, rescue car, auto-rickshaw and boat, measured from the models.
export const bodies: Body[] = [
  { w: 0.35, l: 0.35, high: 1.8 },
  { w: 1.02, l: 2.18, high: 1.72 },
  { w: 0.78, l: 1.38, high: 1.94 },
  { w: 1.27, l: 2.42, high: 1.54 },
]

// Use the same placements as the art, even while a model is still loading.
const furniture: Solid[] = [{x: 19.15, z: 4.8, w: .75, l: 2.3, high: 3.1}]
const { props } = streetscape([])
for (const [id, w, l] of [
  ['streetlight', .18, .18], ['power_poles', .22, .22],
  ['bench', .34, 1.03], ['bin', .34, .34], ['covered_car', 1, 2.3],
] as const)
  for (const [x, y, z, h] of props[id]) furniture.push({x, z, w, l, high: y + h})

const cells = new Map<string, { walls: Solid[]; views: Solid[] }>()
/** Towers, shops and covered cars near a point: `walls` for bodies, `views` for the camera. */
export function around(x: number, z: number) {
  const i = Math.round(x / 48),
    j = Math.round(z / 48),
    key = i + ' ' + j
  const known = cells.get(key)
  if (known) return known
  const towers: Solid[] = [{ x: 8, z: -51, w: 5, l: 5, high: 53 }]
  for (let a = i - 1; a <= i + 1; a++)
    for (let b = j - 1; b <= j + 1; b++)
      for (const t of blocks(a, b)) towers.push({ x: t.x, z: t.z, w: t.w / 2, l: t.d / 2, high: t.h })
  // Keep the fifteen centimetres that shoulders and mirrors had from a tower before.
  const walls = towers.map((t) => ({ ...t, w: t.w + 0.15, l: t.l + 0.15 })),
    views = [...towers]
  // The market street: shops on both sides, with canopies and house fronts above them.
  if (i >= -1 && i <= 2)
    for (let b = Math.max(-10, j - 1); b <= Math.min(10, j + 1); b++)
      for (const side of [-1, 1]) {
        const box = (near: number, far: number, l: number, low: number, high: number) => ({
          x: 24 + (side * (near + far)) / 2,
          z: b * 48,
          w: (far - near) / 2,
          l,
          low,
          high,
        })
        walls.push(box(6.6, 10.7, 11.5, 0, 4.5))
        views.push(box(6.5, 10.7, 11.5, -9, 4.5), box(5.7, 7.1, 11.3, 2.65, 3.15), box(7.1, 10.7, 9.9, 4.4, 15))
      }
  for (const item of furniture) {
    if (Math.abs(i * 48 - item.x) > 40 || Math.abs(j * 48 - item.z) > 40) continue
    walls.push(item)
    views.push(item)
  }
  const cell = { walls, views }
  cells.set(key, cell)
  return cell
}

/** How deep a body is inside a box, with the shortest way out. A walker has no heading. */
export function overlap(p: { x: number; z: number }, heading: number | undefined, body: Body, s: Solid) {
  const dx = p.x - s.x,
    dz = p.z - s.z,
    yaw = s.yaw ?? 0,
    turn = heading ?? yaw
  if (Math.abs(dx) + Math.abs(dz) > 2 * (body.w + body.l + s.w + s.l)) return
  let depth = Infinity,
    x = 0,
    z = 0
  // Two boxes are apart if a line along one of their four sides fits between them.
  for (const a of turn === yaw ? [yaw] : [yaw, turn])
    for (const [nx, nz] of [
      [Math.cos(a), -Math.sin(a)],
      [Math.sin(a), Math.cos(a)],
    ]) {
      const half = (b: { w: number; l: number }, r: number) =>
        b.w * Math.abs(nx * Math.cos(r) - nz * Math.sin(r)) + b.l * Math.abs(nx * Math.sin(r) + nz * Math.cos(r))
      const along = dx * nx + dz * nz,
        inside = half(body, turn) + half(s, yaw) - Math.abs(along)
      if (inside <= 0) return
      if (inside >= depth) continue
      depth = inside
      x = along < 0 ? -nx : nx
      z = along < 0 ? -nz : nz
    }
  return { depth, x, z, with: s }
}
export type Hit = NonNullable<ReturnType<typeof overlap>>

/** Move a body out of everything it touches. Nothing comes back if there is no room for it. */
export function settle(p: T.Vector3, heading: number | undefined, body: Body, solids: Solid[]) {
  const hits: Hit[] = []
  for (let pass = 0; pass < 8; pass++) {
    let worst: Hit | undefined
    for (const s of solids) {
      const hit = overlap(p, heading, body, s)
      if (hit && hit.depth > 0.001 && (!worst || hit.depth > worst.depth)) worst = hit
    }
    if (!worst) return hits
    p.x += worst.x * worst.depth
    p.z += worst.z * worst.depth
    hits.push(worst)
  }
}

const squeeze = (p: T.Vector3, heading: number | undefined, body: Body, solids: Solid[]) =>
  Math.max(0, ...solids.map((s) => overlap(p, heading, body, s)?.depth ?? 0))
/**
 * Take one step, sliding along whatever is in the way. Answers the things it touched, or
 * nothing if the body had to stay where it was.
 */
export function advance(
  p: T.Vector3,
  step: T.Vector3,
  body: Body,
  solids: Solid[],
  heading?: number,
  before = heading,
) {
  const from = p.clone(),
    to = p.clone().add(step)
  p.copy(to)
  const hits = settle(p, heading, body, solids)
  if (hits) return hits
  // No room there. A wedged body may still make any move that loosens it.
  const freer = squeeze(to, heading, body, solids) < squeeze(from, before, body, solids)
  p.copy(freer ? to : from)
  return freer ? [] : undefined
}

/** How far a line gets before it meets a box, from 0 to 1. The camera needs some air around it. */
export function reach(from: T.Vector3, way: T.Vector3, boxes: Solid[], air = 0.22) {
  let free = 1
  for (const s of boxes) {
    if (Math.abs(s.x - from.x) > s.w + air + Math.abs(way.x) ||
        Math.abs(s.z - from.z) > s.l + air + Math.abs(way.z)) continue
    let enter = 0,
      leave = free
    for (const [start, step, low, high] of [
      [from.x, way.x, s.x - s.w - air, s.x + s.w + air],
      [from.y, way.y, (s.low ?? -9) - air, s.high + air],
      [from.z, way.z, s.z - s.l - air, s.z + s.l + air],
    ]) {
      if (Math.abs(step) < 1e-6) {
        if (start <= low || start >= high) leave = -1
        continue
      }
      const a = (low - start) / step,
        b = (high - start) / step
      enter = Math.max(enter, Math.min(a, b))
      leave = Math.min(leave, Math.max(a, b))
    }
    if (enter < leave) free = enter
  }
  return free
}
