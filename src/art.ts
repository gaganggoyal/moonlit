import { kits, tones, type Profile } from './profile'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
export const V = T.Vector3,
  TAU = Math.PI * 2,
  clamp = T.MathUtils.clamp,
  mix = T.MathUtils.lerp
export function random(seed: number) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
export const group = (parent: T.Object3D, x = 0, y = 0, z = 0) => {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}
export const basic = (color: T.ColorRepresentation, k = 1) =>
  new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(k) })
export const surface = (color: T.ColorRepresentation, roughness = 0.52, metalness = 0.13) =>
  new T.MeshStandardMaterial({ color, roughness, metalness })
type Mat = T.Material
export function mesh(g: T.Object3D, geo: T.BufferGeometry, mat: Mat, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, mat)
  m.position.set(x, y, z)
  g.add(m)
  return m
}
const cube = new T.BoxGeometry(),
  sphere = new T.SphereGeometry(1, 16, 12)
export function box(
  g: T.Object3D,
  m: Mat,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0,
) {
  const o = mesh(g, r ? new RoundedBoxGeometry(w, h, d, 2, r) : cube, m, x, y, z)
  if (!r) o.scale.set(w, h, d)
  return o
}
export function oval(
  g: T.Object3D,
  m: Mat,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  const o = mesh(g, sphere, m, x, y, z)
  o.scale.set(w, h, d)
  return o
}
export function cyl(
  g: T.Object3D,
  m: Mat,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  b = r,
  n = 16,
) {
  return mesh(g, new T.CylinderGeometry(r, b, h, n), m, x, y, z)
}
export function rod(g: T.Object3D, m: Mat, a: number[], b: number[], r: number, s = r, n = 10) {
  const p = new V(...a),
    q = new V(...b),
    dir = q.clone().sub(p),
    center = p.lerp(q, 0.5)
  const o = cyl(g, m, center.x, center.y, center.z, s, dir.length(), r, n)
  o.quaternion.setFromUnitVectors(new V(0, 1, 0), dir.normalize())
  return o
}
export function painted(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const t = new T.CanvasTexture(canvas)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
// Bake static geometry per material in the group's local space.
export function bake(g: T.Group) {
  const batches = new Map<Mat, T.BufferGeometry[]>()
  g.updateWorldMatrix(true, true)
  const inv = g.matrixWorld.clone().invert()
  g.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld))
    if (!batches.has(o.material)) batches.set(o.material, [])
    batches.get(o.material)!.push(geo)
  })
  g.clear()
  batches.forEach((parts, mat) => {
    const merged = mergeGeometries(parts)
    if (merged) {
      const m = mesh(g, merged, mat)
      m.castShadow = m.receiveShadow = true
    }
    parts.forEach((p) => p.dispose())
  })
}
export function guard(scene: T.Scene, p: Profile) {
  const [, base, trim] = kits[p.kit],
    jersey = p.kit < 3 || p.kit > 5
  const skin = surface(tones[p.tone]),
    hair = surface(0x1a1318),
    accent = surface(trim, 0.31)
  const root = group(scene),
    torso = group(root, 0, 0.92, 0)
  const cloth = surface(0x182436),
    boot = surface(0x0e1722, 0.37),
    shell = surface(base, 0.34),
    seam = surface(0x533529)
  const steel = surface(0x536470, 0.28, 0.62),
    band = surface(0xdbd3b6),
    lamp = basic(p.accent, 1.5)
  const legs = [-1, 1].map((s) => {
    const leg = group(root, 0.144 * s, 0.92, 0.08 * s)
    rod(leg, cloth, [0, 0, 0], [0.035 * s, -0.42, -0.055], 0.131, 0.11)
    rod(leg, cloth, [0.035 * s, -0.42, -0.055], [0.045 * s, -0.79, 0.04], 0.108, 0.09)
    box(leg, boot, 0.04 * s, -0.46, -0.126, 0.16, 0.21, 0.073, 0.03)
    box(leg, boot, 0.05 * s, -0.84, -0.028, 0.19, 0.17, 0.34, 0.044)
    bake(leg)
    return leg
  })
  oval(torso, shell, 0, 0.233, 0, 0.321, 0.46, 0.209)
  oval(torso, shell, 0, 0.507, -0.017, 0.355, 0.214, 0.237)
  box(torso, boot, 0, 0.033, 0, 0.605, 0.117, 0.416, 0.053)
  for (let i = -2; i < 3; i++) box(torso, cloth, i * 0.113, 0.06, 0.202, 0.101, 0.152, 0.067, 0.016)
  // Folded oilskin hood over a high storm collar
  const rings = [
    [0.553, 0.235],
    [0.578, 0.266],
    [0.61, 0.249],
    [0.622, 0.244],
    [0.66, 0.215],
    [0.68, 0.211],
    [0.7, 0.192],
    [0.75, 0.18],
    [0.848, 0.186],
    [0.936, 0.17],
    [1.013, 0.13],
    [1.044, 0.074],
    [1.05, 0.001],
  ]
  if (p.kit === 3 && p.head === 0) {
    const hood = mesh(
      torso,
      new T.LatheGeometry(
        rings.map(([y, r]) => new T.Vector2(r, y)),
        32,
      ),
      shell,
      0,
      0,
      -0.04,
    )
    hood.scale.z = 1.14
    hood.rotation.x = -0.055
  } else {
    cyl(torso, skin, 0, 0.695, -0.03, 0.105, 0.21)
    oval(torso, skin, 0, 0.824, -0.058, 0.158, 0.189, 0.161)
    for (const s of [-1, 1]) oval(torso, skin, s * 0.155, 0.817, -0.037, 0.027, 0.048, 0.028)
    oval(torso, hair, 0, 0.913, -0.019, 0.17, 0.123, 0.17)
    oval(torso, hair, 0, 0.824, 0.04, 0.151, 0.128, 0.104)
    if (p.hair === 1)
      for (let i = 0; i < 24; i++)
        oval(
          torso,
          hair,
          0.139 * Math.sin(i * 2.4),
          0.91 + 0.045 * Math.cos(i),
          0.138 * Math.cos(i * 2.4),
          0.065,
          0.064,
          0.066,
        )
    if (p.hair === 2) oval(torso, hair, 0, 0.837, 0.194, 0.101, 0.096, 0.095)
    if (p.head === 1) {
      oval(torso, shell, 0, 0.956, -0.04, 0.181, 0.113, 0.191)
      oval(torso, accent, 0, 0.918, -0.186, 0.17, 0.016, 0.157)
      box(torso, lamp, 0, 0.923, 0.133, 0.092, 0.028, 0.02)
    }
    if (p.head === 2) {
      oval(torso, boot, 0, 0.925, -0.021, 0.207, 0.172, 0.216)
      cyl(torso, lamp, 0, 0.893, -0.022, 0.21, 0.021)
      for (const s of [-1, 1]) oval(torso, steel, s * 0.17, 0.832, -0.01, 0.045, 0.096, 0.089)
    }
  }
  for (const s of [-1, 1]) {
    oval(torso, shell, s * 0.304, 0.474, -0.027, 0.14, 0.171, 0.153)
    rod(torso, shell, [s * 0.31, 0.475, 0], [s * 0.398, 0.223, -0.27], 0.131, 0.11)
    rod(torso, jersey ? accent : band, [s * 0.337, 0.39, -0.09], [s * 0.35, 0.348, -0.14], 0.135, 0.128)
    rod(
      torso,
      jersey ? skin : shell,
      [s * 0.398, 0.223, -0.27],
      [0.224, 0.432, s > 0 ? -0.54 : -0.786],
      0.106,
      0.071,
    )
    oval(torso, boot, 0.218, 0.45, s > 0 ? -0.54 : -0.79, 0.083, 0.085, 0.107)
    if (jersey) {
      rod(torso, accent, [s * 0.234, 0.574, 0.105], [s * 0.355, 0.538, 0.069], 0.057)
      rod(torso, lamp, [s * 0.292, 0.427, 0.038], [s * 0.288, 0.151, 0.055], 0.016)
      continue
    }
    rod(torso, boot, [s * 0.222, 0.59, 0.138], [s * 0.235, 0.039, 0.163], 0.045)
    box(torso, steel, s * 0.235, 0.46, 0.194, 0.068, 0.083, 0.024, 0.009)
  }
  if (!jersey) {
    box(torso, boot, 0, 0.319, 0.233, 0.426, 0.514, 0.204, 0.055)
    box(torso, cloth, 0, 0.355, 0.338, 0.371, 0.314, 0.069, 0.032)
    for (const y of [0.134, 0.201]) box(torso, steel, 0, y, 0.346, 0.337, 0.026, 0.015)
    box(torso, lamp, 0, 0.532, 0.32, 0.24, 0.015, 0.027)
    rod(torso, boot, [-0.216, 0.4, 0.23], [-0.25, 0.855, 0.25], 0.013, 0.008)
    box(torso, seam, -0.229, 0.315, 0.232, 0.078, 0.19, 0.108, 0.01)
  }
  const patch = new T.MeshBasicMaterial({
    map: painted(768, 640, (c) => {
      c.fillStyle = jersey ? base : '#142434'
      c.fillRect(0, 0, 768, 640)
      if (jersey) {
        for (let i = -9; i < 24; i++) {
          c.fillStyle = '#00000021'
          c.beginPath()
          c.moveTo(i * 55, 0)
          c.lineTo(i * 55 - 180, 640)
          c.lineTo(i * 55 - 220, 640)
          c.fill()
        }
        c.fillStyle = trim
        c.fillRect(0, 600, 768, 18)
        c.fillStyle = p.accent
        c.fillRect(0, 619, 768, 10)
      }
      c.fillStyle = '#fff7df'
      c.textAlign = 'center'
      c.shadowColor = '#000c'
      c.shadowBlur = 9
      c.font = '900 107px Arial,sans-serif'
      c.fillText(p.name.toUpperCase(), 384, 128, 724)
      c.font = '900 512px Arial,sans-serif'
      c.fillText(String(p.number).padStart(2, '0'), 384, 547, 680)
    }),
  })
  if (jersey) {
    const back = new T.PlaneGeometry(0.519, 0.441, 32, 8),
      v = back.attributes.position
    for (let i = 0; i < v.count; i++) v.setZ(i, -(v.getX(i) ** 2) * 1.32)
    mesh(torso, back, patch, 0, 0.365, 0.239)
  } else mesh(torso, new T.PlaneGeometry(0.316, 0.264), patch, 0, 0.34, 0.377)
  box(torso, steel, 0.253, 0.48, -0.666, 0.12, 0.137, 0.673, 0.018)
  box(torso, boot, 0.253, 0.557, -0.793, 0.071, 0.056, 0.368)
  cyl(torso, steel, 0.253, 0.49, -1.1, 0.032, 0.36).rotation.x = Math.PI / 2
  bake(torso)
  const muzzle = group(torso, 0.253, 0.49, -1.285)
  return { root, torso, muzzle, legs }
}
