import * as T from 'three'
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { bake, basic, clamp, group, oval, random, rod, surface, TAU } from './art'
import { infectedMaterial } from './infection'
import { session } from './profile'
import { point } from './world/joints'
import { streamLevels, useLow } from './world/models'

export type Kind = 'walker' | 'runner' | 'mutant'
const cast = ['commuter', 'worker', 'neighbour', 'trekker', 'cyclist']
const dyes = [0x9ad5ec, 0xe79466, 0xe8e5a9, 0x68bfc4, 0xc1c4e4]
const world = new T.Quaternion()

// Asymmetric fungal growth on the mutant's left shoulder and upper back.
function growth() {
  const g = new T.Group(), rng = random(5631)
  // Folded shelves with striated undersides and narrow, amber edges.
  // All shelves share a single indexed mesh.
  const xyz: number[] = [], colors: number[] = [], indices: number[] = []
  const steps = 44
  const core = surface(0x492929, .34)
  oval(g, core, .212, .271, .023, .16, .172, .175)
  oval(g, core, .3, .204, .04, .126, .126, .119)
  bake(g)
  for (let i = 0; i < 22; i++) {
    const a = i * 2.4, r = .168 * Math.sqrt(i / 22)
    const x = .252 + Math.sin(a) * r, y = .282 + Math.cos(a) * r, z = -.018 + .106 * Math.sin(3 * a)
    const size = .133 - .37 * r + rng() * .035
    const up = .24 + .75 * rng(), direction = a + .49 * rng(), first = xyz.length / 3
    const tint = rng()
    const radii = [.02, .52, .89, 1, .96, .84, .72, .68, .39, .045]
    const height = [-.63, -.16, -.01, .06, .145, .21, .24, .28, .29, .09]
    const bands = [
      0x2a0d0b,
      0x9b421f,
      0xd26928,
      0xf59b3a,
      0xffcd6a,
      0x853018,
      0xb64616,
      0x6f210d,
      0x42181a,
      0x210f10,
    ]
    for (let j = 0; j < radii.length; j++) {
      const color = new T.Color(bands[j])
      for (let k = 0; k <= steps; k++) {
        const theta = k / steps * TAU, phi = theta + direction
        const flute = .073 * Math.sin(theta * 6 + a) + .048 * Math.cos(11 * theta) +
          .12 * Math.cos(3 * theta)
        const f = (1 + flute) * radii[j], u = Math.sin(phi) * f, v = Math.cos(phi) * f
        const pitch = f * up * Math.cos(theta)
        xyz.push(x + size * u, y + size * (height[j] + pitch + flute * f * .75), z + size * v)
        const glint = j < 3 ? (k % 2 ? .33 : 1.06) : j === 4 ? 1.94 : .66 + .23 * tint
        colors.push(color.r * glint, color.g * glint, color.b * glint)
        if (j && k) {
          const q = first + j * (steps + 1) + k, prev = q - steps - 1
          indices.push(prev - 1, q - 1, q, prev - 1, q, prev)
        }
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const cap = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .37 })
  cap.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      '#include <color_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*(.23+.68*smoothstep(.88,1.73,diffuseColor.r));',
    )
  }
  g.add(new T.Mesh(geometry, cap))
  if (session.active !== 'Low') g.traverse((o) => o.layers.enable(1))
  return g
}

// A small jointed substitute keeps the roof playable even if the decoder
// or every local character file is unavailable.
function substitute(kind: Kind) {
  const root = new T.Group(), chest = group(root, 0, .88, 0)
  const fabric = surface(kind === 'runner' ? 0x843620 : 0x284554),
    skin = surface(0x839988),
    eyes = basic(kind === 'walker' ? 0x84fff3 : 0xff6829, 2.8)
  oval(chest, fabric, 0, .31, 0, .23, .36, .16)
  oval(chest, skin, 0, .75, .105, .103, .146, .112)
  oval(chest, fabric, 0, .701, .195, .04, .033, .025)
  for (const s of [-1, 1]) {
    oval(chest, eyes, .04 * s, .78, .203, .015, .011, .009)
    rod(chest, fabric, [.18 * s, .54, 0], [.26 * s, .39, .27], .084, .058)
    rod(chest, skin, [.26 * s, .39, .27], [.21 * s, .48, .57], .06, .037)
    oval(chest, skin, .21 * s, .46, .6, .045, .068, .041)
  }
  bake(chest)
  if (kind === 'mutant') {
    const bloom = growth()
    bloom.position.y = .33
    chest.add(bloom)
  }
  const legs = [-1, 1].map((s) => {
    const leg = group(root, s * .104, .9, 0)
    rod(leg, fabric, [0, 0, 0], [0, -.84, 0], .094, .066)
    oval(leg, fabric, 0, -.82, .055, .079, .08, .14)
    bake(leg)
    return leg
  })
  return {
    root,
    animate(t: number, cycle: number, reach: number, air: number, hit: number) {
      chest.rotation.set(.23 + reach * .13 - hit * .5, 0, Math.sin(t * 4) * .12)
      legs[0].rotation.x = Math.sin(cycle) * .45 + air * .6
      legs[1].rotation.x = -legs[0].rotation.x
    },
  }
}

function animateModel(file: GLTF, kind: Kind, material: T.Material) {
  const root = clone(file.scene) as T.Group
  const mesh = root.getObjectByProperty('isSkinnedMesh', true) as T.SkinnedMesh
  mesh.frustumCulled = false
  mesh.material = material
  mesh.receiveShadow = true
  const bone = (id: string) => mesh.skeleton.getBoneByName(id)!
  const spine = bone('spine'),
    chest = bone('chest'),
    head = bone('head'),
    neck = bone('neck'),
    hips = bone('hips')
  const arms = ['R', 'L'].map((side, i) => ({
    sign: i ? 1 : -1,
    upper: bone('upperarm_' + side),
    elbow: bone('forearm_' + side),
    hand: bone('hand_' + side),
    thigh: bone('thigh_' + side),
    knee: bone('calf_' + side),
    foot: bone('foot_' + side),
  }))
  const running = kind === 'runner', big = kind === 'mutant'
  const mixer = new T.AnimationMixer(root)
  const walk = T.AnimationClip.findByName(file.animations, 'walk')
  mixer.clipAction(walk).play()
  // Keep procedural offsets separate from animation keys. Three skips writes
  // for constant keys and for repeated samples (pause, hit stop and replay).
  const joints = [
    spine,
    chest,
    head,
    neck,
    ...arms.flatMap((a) => [a.upper, a.elbow, a.hand, a.thigh, a.knee, a.foot]),
  ]
  const animated = joints.map((j) => j.quaternion.clone())
  const hipPos = hips.position.clone()
  if (big) chest.add(growth())
  return {
    root,
    animate(
      t: number,
      cycle: number,
      reach: number,
      air: number,
      hit: number,
      land: number,
      seed: number,
    ) {
      for (let i = 0; i < joints.length; i++) joints[i].quaternion.copy(animated[i])
      hips.position.copy(hipPos)
      mixer.setTime(walk.duration * cycle / TAU)
      for (let i = 0; i < joints.length; i++) animated[i].copy(joints[i].quaternion)
      hipPos.copy(hips.position)
      const stride = Math.sin(cycle), tilt = seed % 2 ? 1 : -1, limp = Math.max(0, tilt * stride)
      const twitch = Math.sin(t * 13 + seed) * Math.pow(Math.max(0, Math.sin(t * 2.2 + seed)), 8)
      const bend = (running ? .5 : big ? .31 : .25) + land * .49 + reach * .19 - hit * .59
      hips.position.y -= land * .14 + (running ? .051 : limp * .041)
      spine.rotateX(bend * .64)
      chest.rotateX(bend * .36)
      chest.rotateZ((running ? .046 : .126) * stride + .058 * tilt)
      chest.rotateY(tilt * .13 + stride * (running ? .19 : .09))
      neck.rotateX(.24 + hit * .16)
      head.rotateX(-bend - .144 + .078 * Math.sin(t * 4.1 + seed) - .15 * reach)
      head.rotateZ(tilt * (.212 + .076 * Math.sin(t * 2.4)) + twitch * .14)
      head.rotateY(-tilt * .14 + .133 * Math.sin(t * 3.1 + seed))
      head.scale.setScalar(big ? 1.23 : 1.088)
      if (big) {
        chest.scale.set(1.48, 1.08, 1.37)
        arms[1].upper.scale.set(1.69, 1.22, 1.69)
        arms[0].upper.scale.set(1.24, 1.1, 1.24)
      }
      root.getWorldQuaternion(world)
      for (const a of arms) {
        const s = a.sign
        const drag = (!running && s === tilt) ? .21 * limp : 0
        const knee = (running ? .47 : 0) * Math.max(0, -s * stride) + land * .62 +
          air * (s > 0 ? 1.02 : .32)
        a.thigh.rotateX(knee + drag)
        a.knee.rotateX(-knee * 1.68 - drag * 1.2)
        a.foot.rotateX(knee * .43)
        const pump = s * Math.sin(cycle + .65), waver = Math.sin(t * 3.4 + s + seed)
        const heavy = big && s > 0
        const extension = running
          ? reach
          : heavy
          ? .12 + .56 * reach
          : clamp(.65 + .27 * s * tilt + .19 * waver + reach, 0, 1)
        const forward = running ? pump * .84 * (1 - reach) + reach : extension + .13 * pump
        const down = running ? -.88 + .71 * reach : -.91 + .69 * extension + .16 * pump
        point(
          a.upper,
          a.elbow,
          world,
          s * ((heavy ? .49 : .22) + .21 * air + .19 * hit),
          down + .76 * air - .29 * hit,
          forward + .26 * air,
        )
        point(
          a.elbow,
          a.hand,
          world,
          s * (-.105 + .157 * waver),
          running ? .31 + .48 * pump - reach * .33 : down + .36 + .24 * waver + air * .34,
          running ? .83 + .38 * pump : forward + .32,
        )
        a.hand.rotateX(.28 + .19 * waver)
        a.hand.rotateZ(s * .27)
      }
    },
  }
}

type Body = ReturnType<typeof animateModel>
export class Zombies {
  private models = new Map<number, GLTF>()
  private meshes = new Map<number, T.SkinnedMesh>()
  private materials = new Map<string, T.Material>()
  private pool = new Map<string, Body[]>()
  constructor(private shadow: T.Texture, private camera: T.Vector3) {}
  prepare = streamLevels((low, load) => {
    cast.forEach((name, index) =>
      load('characters/' + (low ? 'low/' : '') + name, (file) => {
        const m = file.scene.getObjectByProperty('isSkinnedMesh', true) as T.SkinnedMesh
        const required = [
          'head',
          'eye_L',
          'hips',
          'chest',
          'neck',
          'spine',
          ...['L', 'R'].flatMap((side) =>
            ['upperarm', 'forearm', 'hand', 'thigh', 'calf', 'foot'].map((b) => b + '_' + side)
          ),
        ]
        if (
          !m || !(m.material as T.MeshStandardMaterial).map ||
          !T.AnimationClip.findByName(file.animations, 'walk') || required.some((id) =>
            !m.skeleton.getBoneByName(id)
          )
        ) {
          throw Error('Incompatible zombie rig')
        }
        const key = index + (low ? cast.length : 0)
        this.models.set(key, file)
        this.meshes.set(key, m)
        m.name = 'characters/' + (low ? 'low/' : '') + name
      })
    )
  })
  private finish(kind: Kind, id: number) {
    const key = kind + id
    let mat = this.materials.get(key)
    if (!mat) {
      const index = id % cast.length
      mat = infectedMaterial(
        this.meshes.get(id)!,
        kind,
        kind === 'runner' ? 0xff6959 : dyes[index],
        index,
      )
      this.materials.set(key, mat)
    }
    return mat
  }
  create(kind: Kind, seed: number) {
    const root = new T.Group(), big = kind === 'mutant', fast = kind === 'runner'
    root.name = kind
    root.scale.setScalar(big ? 2.46 : fast ? .96 : 1)
    const index = big ? 1 : fast ? (seed % 2 ? 3 : 4) : seed % cast.length
    const id = this.models.has(index)
      ? index
      : this.models.has(index + cast.length)
      ? index + cast.length
      : this.models.keys().next().value ?? -1
    const file = this.models.get(id)
    const base = id % cast.length
    const key = kind + base
    let pool = this.pool.get(key)
    if (!pool) {
      pool = []
      this.pool.set(key, pool)
    }
    let body = pool.pop()
    if (!body) {
      if (!file) body = substitute(kind)
      else body = animateModel(file, kind, this.finish(kind, id))
    }
    const actor = body
    root.add(actor.root)
    const mesh = actor.root.getObjectByProperty('isSkinnedMesh', true) as T.SkinnedMesh | undefined
    const library = this
    let low = mesh?.geometry === this.meshes.get(base + cast.length)?.geometry
    const contact = new T.Mesh(
      shadowPlane,
      new T.MeshBasicMaterial({ map: this.shadow, transparent: true, depthWrite: false }),
    )
    contact.rotation.x = -Math.PI / 2
    contact.position.y = .014
    root.add(contact)
    let cycle = seed * 2.4
    return {
      root,
      pose(dt: number, t: number, speed: number, arrival: number, stagger: number, distance: number) {
        const close = 1 - T.MathUtils.smoothstep(distance, big ? 2.7 : 1.2, big ? 5 : 2.8)
        const air = clamp(-arrival * 4, 0, 1), land = clamp(1 - Math.abs(arrival - .076) * 5, 0, 1)
        const hit = clamp(stagger * 6, 0, 1)
        const rate = fast ? Math.max(1.59, speed * .57) : big ? .54 : Math.min(1.58, speed * .717)
        cycle += TAU * dt * rate * (1 - .65 * close) * (1 - .71 * air) * (1 - .7 * hit)
        const phase = cycle + (fast ? .052 : .267) * Math.sin(cycle)
        actor.animate(t, phase, close, air, hit, land, seed)
        contact.visible = arrival > -.01
        if (mesh) {
          const range = root.position.distanceToSquared(library.camera) / root.scale.x ** 2
          const next = useLow(range, low, 17, 11)
          if (low !== next) {
            const level = base + (next ? cast.length : 0)
            const variant = library.meshes.get(level)
            if (variant) {
              mesh.geometry = variant.geometry
              mesh.material = library.finish(kind, level)
              mesh.name = variant.name
              low = next
            }
          }
          mesh.layers.mask = session.active !== 'Low' && distance < 14 ? 3 : 1
        }
      },
      release() {
        root.removeFromParent()
        actor.root.removeFromParent()
        contact.material.dispose()
        pool.push(actor)
      },
    }
  }
}
const shadowPlane = new T.PlaneGeometry(1.42, 1.09)
