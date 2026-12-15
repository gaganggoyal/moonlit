import { blocks } from './world/ring'
import { obstacles } from './motion'
import { stops } from './world/delivery'
import type { Night } from './night'
import type { World } from './world'
import { island } from './world/ash'

export type Point = { x: number; z: number; y: number }
export type Task = {
  player: Point
  yaw: number
  label: string
  title: string
  hint: string
  brief: string
  goal?: Point
  place?: string
}
const mint = '#6bffdf', amber = '#ffbd53'
const buildings = new Map<number, ReturnType<typeof blocks>>()
function tile(i: number, j: number) {
  const id = (i + 15) * 33 + j + 16
  let out = buildings.get(id)
  if (!out) {
    out = blocks(i, j)
    buildings.set(id, out)
  }
  return out
}

// The map is north-up. Its coordinates come from the same building footprints,
// obstacle bounds, checkpoints, characters and vehicles as the 3D simulation.
export function paintMap(
  canvas: HTMLCanvasElement,
  zone: string,
  task: Task,
  large: boolean,
  night: Night,
  world?: World,
) {
  const w = canvas.clientWidth, h = canvas.clientHeight
  if (!w || !h) return
  const ratio = large ? Math.min(2, devicePixelRatio) : 1.5
  if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
    canvas.width = Math.round(w * ratio)
    canvas.height = Math.round(h * ratio)
  }
  const c = canvas.getContext('2d')!
  c.setTransform(ratio, 0, 0, ratio, 0, 0)
  c.lineJoin = 'round'
  const { player: p, goal: g, yaw } = task
  const street = zone === 'street' || zone === 'stairs', roof = zone === 'roof'
  const flying = zone === 'plane' || zone === 'jet'
  const pad = large ? 30 : 14
  let lowX = p.x, highX = p.x, lowZ = p.z, highZ = p.z
  function include(a: { x: number; z: number }) {
    lowX = Math.min(lowX, a.x)
    highX = Math.max(highX, a.x)
    lowZ = Math.min(lowZ, a.z)
    highZ = Math.max(highZ, a.z)
  }
  if (g) include(g)
  const onFootAtStart = street && world!.street.delivery.stage === 0 && !world!.street.tiers
  if (large && street) stops.forEach(include)
  else if (onFootAtStart) include(stops[1])
  if (large && flying) world!.flight!.rings.forEach((r) => include(r.position))
  const span = flying ? 520 : zone === 'city' ? 500 : street ? 78 : 95
  const scale = roof ? Math.min((w - 18) / 28, (h - 14) / 26) : Math.min(
    (w - 2 * pad) / (highX - lowX + 14),
    (h - 2 * pad) / (highZ - lowZ + 14),
    h / (large ? span * 1.4 : span),
  )
  const cx = roof ? 0 : (lowX + highX) * .5, cz = roof ? 0 : (lowZ + highZ) * .5
  const x = (n: number) => w * .5 + (n - cx) * scale, z = (n: number) => h * .5 + (n - cz) * scale
  function rect(px: number, pz: number, a: number, b: number, color: string, line?: string) {
    const l = x(px - a * .5), t = z(pz - b * .5)
    c.fillStyle = color
    c.fillRect(l, t, a * scale, b * scale)
    if (line) {
      c.strokeStyle = line
      c.lineWidth = 1
      c.strokeRect(l, t, a * scale, b * scale)
    }
  }
  function dot(px: number, py: number, r: number, color: string) {
    c.beginPath()
    c.arc(px, py, r, 0, 2 * Math.PI)
    c.fillStyle = color
    c.fill()
    c.lineWidth = 1.3
    c.strokeStyle = '#031923'
    c.stroke()
  }
  function line(a: number, b: number, d: number, e: number, color: string, weight = 1) {
    c.beginPath()
    c.moveTo(a, b)
    c.lineTo(d, e)
    c.strokeStyle = color
    c.lineWidth = weight
    c.stroke()
  }
  function text(s: string, a: number, b: number, color = '#f2fcff') {
    c.font = '700 ' + (large ? 12 : 10) + 'px system-ui'
    c.lineWidth = 4
    c.strokeStyle = '#081b28'
    c.strokeText(s, a, b)
    c.fillStyle = color
    c.fillText(s, a, b)
  }
  c.fillStyle = '#0b2331'
  c.fillRect(0, 0, w, h)
  if (roof) {
    rect(0, 0, 28, 26, '#173e4b', '#71929c')
    for (const [a, b, d, e] of obstacles) rect(a, b, d, e, '#3f6573', '#7296a2')
    for (const f of night.foes) {
      const q = f.o.position
      dot(
        x(Math.max(-13.8, Math.min(13.8, q.x))),
        z(Math.max(-12.9, Math.min(12.9, q.z))),
        f.big ? 6 : large ? 4.8 : 3.5,
        '#ff6269',
      )
    }
  } else if (zone === 'ash') {
    const step = large ? 6 : 5
    for (let i = 0; i < w; i += step) {
      for (let j = 0; j < h; j += step) {
        const level = island(cx + (i - w / 2) / scale, cz + (j - h / 2) / scale)
        c.fillStyle = level <= 0
          ? '#0b2331'
          : level > 148
          ? '#814938'
          : level > 132
          ? '#704d42'
          : level > 105
          ? '#4c5149'
          : '#24404a'
        c.fillRect(i, j, step, step)
      }
    }
  } else if (flying) {
    const f = world!.flight!
    rect(-480, 0, 46, 780, '#436277', '#87afbb')
    const rings = f.rings
    for (let i = 0; i < rings.length; i++) {
      const q = rings[i].position
      if (i) {
        const a = rings[i - 1].position
        line(x(a.x), z(a.z), x(q.x), z(q.z), '#73acae', 1.5)
      }
      dot(x(q.x), z(q.z), large ? 4 : 2.5, i < f.index ? '#43616e' : amber)
    }
  } else {
    const left = Math.max(-15, Math.round((cx - w * .5 / scale) / 48)),
      right = Math.min(9, Math.round((cx + w * .5 / scale) / 48))
    const top = Math.max(-16, Math.round((cz - h * .5 / scale) / 48)),
      bottom = Math.min(16, Math.round((cz + h * .5 / scale) / 48))
    for (let i = left; i <= right; i++) {
      for (let j = top; j <= bottom; j++) {
        for (const b of tile(i, j)) {
          rect(
            b.x,
            b.z,
            b.w,
            b.d,
            i === 0 && j === 0 ? '#386076' : '#224455',
            scale > .95 ? '#376275' : undefined,
          )
        }
      }
    }
    rect(8, -51, 10, 10, '#387282')
    if (onFootAtStart && !large) {
      const a = stops[0], b = stops[1]
      line(x(a.x), z(a.z), x(b.x), z(b.z), '#7598aa', 2)
      dot(x(b.x), z(b.z), 4, '#d7eeee')
    }
    if (street && large) {
      line(x(stops[0].x), z(stops[0].z), x(stops[2].x), z(stops[2].z), '#16394b', 12)
      for (let i = 1; i < stops.length; ++i) {
        const a = stops[i - 1], b = stops[i]
        line(x(a.x), z(a.z), x(b.x), z(b.z), world!.street.delivery.stage > i ? mint : '#7297ac', 2)
      }
      stops.forEach((stop, i) => {
        const done = world!.street.delivery.stage > i
        dot(x(stop.x), z(stop.z), 4.5, done ? mint : amber)
        const label = (done ? '✓ ' : String(i + 1) + '  ') + stop.name
        const xx = x(stop.x), yy = z(stop.z)
        const side = xx > w - 135 ? -126 : 14
        text(label, xx + side, yy + 4, done ? mint : '#fff3db')
      })
    }
  }
  if (g) {
    const a = x(g.x), b = z(g.z)
    c.setLineDash([5, 4])
    line(x(p.x), z(p.z), a, b, amber, large ? 3 : 2)
    c.setLineDash([])
    c.save()
    c.translate(a, b)
    c.rotate(Math.PI * .25)
    const r = large ? 7 : 5
    c.lineWidth = 2
    c.strokeStyle = '#382516'
    c.fillStyle = amber
    c.fillRect(-r, -r, r * 2, r * 2)
    c.strokeRect(-r, -r, r * 2, r * 2)
    c.restore()
    if (large && !street && task.place) {
      text(task.place, a > w - 111 ? a - 99 : a + 14, b + 4, amber)
    }
  }
  const px = x(p.x), py = z(p.z)
  if (g && Math.hypot(x(g.x) - px, z(g.z) - py) < (large ? 21 : 15)) {
    // Keep the target visible when the player is within interaction range.
    c.beginPath()
    c.arc(px, py, large ? 17 : 12, 0, Math.PI * 2)
    c.lineWidth = 2
    c.strokeStyle = amber
    c.stroke()
  }
  c.save()
  c.translate(px, py)
  c.rotate(-yaw)
  if (large) c.scale(1.35, 1.35)
  c.beginPath()
  c.moveTo(0, -11)
  c.lineTo(7, 7)
  c.lineTo(0, 4)
  c.lineTo(-7, 7)
  c.closePath()
  c.fillStyle = mint
  c.lineWidth = 2
  c.strokeStyle = '#061923'
  c.stroke()
  c.fill()
  c.restore()
  if (large) text('You', px >= 46 ? px - 42 : px + 14, py - 5, mint)
  text('N', 9, 17, '#dbf6ff')
  if (large) {
    const meters = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].filter((value) =>
      value * scale < 76
    ).pop() ?? 1
    line(14, h - 12, 14 + meters * scale, h - 12, '#b1d2d8', 2)
    text(meters + ' m', 14, h - 19)
  }
}
