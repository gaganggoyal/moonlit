import * as T from 'three'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { point } from './joints'
import { streamLevels, useLow } from './models'
import { bake, cyl, mesh, rod, surface, TAU } from '../art'

const people = ['commuter', 'neighbour', 'trekker', 'worker', 'cyclist']
const palette = [0xff794a, 0x0cc7b5, 0xf5b429, 0xe4415c, 0x3268ab]
// Eight paired panels, with a scalloped edge and a bowed rib at each seam.
function umbrella(color: number) {
  const g = new T.Group(), canopy = new T.BufferGeometry()
  const verts = [], indices = [], colors = []
  const ink = new T.Color(color)
  for (let ring = 0; ring <= 7; ring++) {
    for (let j = 0; j <= 64; j++) {
      const a = j * TAU / 64, r = ring / 7, rib = .5 + .5 * Math.cos(8 * a)
      const radius = r * (.638 + .041 * rib * r * r)
      verts.push(Math.sin(a) * radius, .94 - r * r * (.234 + .051 * rib), Math.cos(a) * radius)
      const shade = (j % 8 === 0 ? .26 : 1 - .19 * rib) * (.82 + .18 * Math.cos(4 * a))
      colors.push(ink.r * shade, ink.g * shade, ink.b * shade)
      if (ring && j) {
        const k = ring * 65 + j
        indices.push(k - 66, k - 1, k, k - 66, k, k - 65)
      }
    }
  }
  canopy.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  canopy.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  canopy.setIndex(indices)
  canopy.computeVertexNormals()
  const fabric = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: .23,
    metalness: .13,
    emissive: ink,
    emissiveIntensity: .09,
  })
  mesh(g, canopy, fabric)
  const metal = surface(0x354052, .31, .64)
  cyl(g, metal, 0, .42, 0, .012, 1.16, .012, 8)
  cyl(g, metal, 0, -.062, 0, .023, .224, .022, 8)
  for (let j = 0; j < 8; j++) {
    const a = j * TAU / 8
    rod(g, metal, [0, .65, 0], [.44 * Math.sin(a), .806, .44 * Math.cos(a)], .0055, .006, 4)
  }
  // Only merge the metal parts, keeping the canopy's vertex colors intact.
  const fabricMesh = g.children[0]
  g.remove(fabricMesh)
  bake(g)
  g.add(fabricMesh)
  return g
}

function actor(scene: T.Scene, model: GLTF, shade: T.Group | undefined, id: number) {
  const root = clone(model.scene)
  const mixer = new T.AnimationMixer(root)
  const pose = (name: string) =>
    mixer.clipAction(T.AnimationClip.findByName(model.animations, name)).play()
  const walk = pose('walk'), wait = pose(id % 2 ? 'look_around' : 'idle')
  const skeleton = root.getObjectByProperty('isSkinnedMesh', true) as T.SkinnedMesh
  skeleton.frustumCulled = false
  skeleton.receiveShadow = true
  const hand = root.getObjectByName('hand_R')!,
    fore = root.getObjectByName('forearm_R')!,
    upper = root.getObjectByName('upperarm_R')!
  const canopy = shade?.clone()
  const up = new T.Quaternion()
  if (canopy) {
    hand.add(canopy)
    canopy.position.set(0, .044, 0)
  }
  root.scale.multiplyScalar(.967 + .016 * (id % 5))
  root.visible = false
  scene.add(root)
  return {
    root,
    skeleton,
    low: false,
    update(
      x: number,
      y: number,
      z: number,
      yaw: number,
      lean: number,
      t: number,
      idle: boolean,
      d: number,
    ) {
      root.visible = true
      root.position.set(x, y, z)
      root.rotation.set(0, yaw, lean, 'YXZ')
      walk.enabled = !idle
      wait.enabled = idle
      mixer.setTime(t * (idle ? .82 : .94) + id * .323)
      skeleton.castShadow = d < 12
      skeleton.layers.mask = d < 17 ? 3 : 1
      if (canopy) {
        point(upper, fore, root.quaternion, -.19, -.98, .03)
        point(fore, hand, root.quaternion, .085, .26, .97)
        hand.getWorldQuaternion(up)
        canopy.quaternion.copy(up.invert()).multiply(root.quaternion)
        canopy.rotateZ(-.19 + .017 * Math.sin(t * 5 + id))
        canopy.rotateX(-.187 + .017 * Math.sin(t * 3 + id))
      }
    },
  }
}

export function pedestrians(scene: T.Scene) {
  const near: GLTF[] = [], far: GLTF[] = []
  const camera = new T.Vector3()
  const umbrellas = palette.map(umbrella)
  const actors = new Map<number, ReturnType<typeof actor>>()
  const prepare = streamLevels((low, load) => {
    people.forEach((name, index) =>
      load('characters/' + (low ? 'low/' : '') + name, (file) => {
        if (!file.scene.getObjectByName('hand_R') || !file.animations.some((a) => a.name === 'walk')) {
          throw Error('Character has no compatible walk cycle')
        }
        file.scene.traverse((p) => {
          if (!(p instanceof T.SkinnedMesh)) return
          const mat = p.material as T.MeshStandardMaterial
          mat.roughness = .61
          mat.emissiveMap = mat.map
          mat.emissive.setHex(0xffe0c7)
          mat.emissiveIntensity = .162
          mat.normalScale.setScalar(.65)
        })
        const mesh = file.scene.getObjectByProperty('isSkinnedMesh', true)
        if (!mesh) throw Error('Missing skinned pedestrian')
        mesh.name = 'characters/' + (low ? 'low/' : '') + name
        const files = low ? far : near
        files[index] = file
      })
    )
  })
  prepare()
  return {
    reset(position: T.Vector3) {
      prepare()
      camera.copy(position)
      for (const { root } of actors.values()) root.visible = false
    },
    show(
      id: number,
      kind: number,
      cover: boolean,
      x: number,
      y: number,
      z: number,
      yaw: number,
      lean: number,
      t: number,
      d: number,
      idle = false,
    ) {
      let current = actors.get(id)
      const low = useLow(d * d + (camera.y - y) ** 2, current?.low ?? false, 17, 11)
      const file = (low ? far[kind] : near[kind]) ?? far[kind] ?? near[kind]
      if (!file) return false
      if (!current) {
        current = actor(scene, file, cover ? umbrellas[(id * 7 + 1) % 5] : undefined, id)
        actors.set(id, current)
      }
      // Both exports use identical joints and bind matrices. Keep one running
      // mixer and skeleton per pedestrian, even while crossing the LOD boundary.
      if (current.low !== (file === far[kind])) {
        const mesh = file.scene.getObjectByProperty('isSkinnedMesh', true) as T.SkinnedMesh
        current.skeleton.geometry = mesh.geometry
        current.skeleton.material = mesh.material
        current.skeleton.name = mesh.name
        current.low = file === far[kind]
      }
      current.update(x, y, z, yaw, lean, t, idle, d)
      return true
    },
  }
}
