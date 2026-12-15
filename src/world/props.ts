import * as T from 'three'
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { modelBatch, streamLevels, useLow } from './models'
import { albedo, damp } from '../assets'
import { session } from '../profile'
import { V } from '../art'
import { weather } from '../weather'
import { cold, type Stall, streetscape, warm } from './streetscape'

type Place = [number, number, number, number, number]
export type Source = {
  x: number
  y: number
  z: number
  yaw: number
  kind: number
  d: number
  tail?: number
  tailY?: number
  length?: number
  roof?: number
  front?: number
}
export function setDamp(m: T.MeshStandardMaterial) {
  const color = m.color.clone(),
    rough = m.roughness
  m.onBeforeRender = () => {
    m.color.copy(color).multiplyScalar(1 - 0.24 * damp.value)
    m.roughness = Math.max(0.09, rough * (1 - 0.41 * damp.value))
  }
}
export function details(scene: T.Scene, shops: Stall[]) {
  const { props, lights } = streetscape(shops)
  const visible = new T.Frustum(),
    clip = new T.Matrix4(),
    region = new T.Sphere()
  const show: ((p: T.Vector3, dist: number) => void)[] = []
  const scooter = { near: false, far: false }
  const farScooters = new Uint8Array(props.scooter?.length ?? 0)
  function install(id: string, model: GLTF, low = false) {
    const vehicle = id === 'scooter'
    const pieces: T.Mesh[] = []
    model.scene.updateMatrixWorld()
    model.scene.traverse((o) => {
      if (o instanceof T.Mesh) pieces.push(o)
    })
    const subset = pieces
    const architecture = id.endsWith('_facade')
    const tall = ['streetlight', 'streetlight_b', 'power_poles'].includes(id)
    const caster = [
      'covered_car',
      'ac_unit',
      'fire_escape',
      'stall_table',
      'plastic_chair',
      'utility_box',
      'bin',
      'barrel',
    ].includes(id)
    const bulb = /lamp|light/.test(id)
    const bounds = new T.Box3()
    subset.forEach((m) => bounds.expandByObject(m))
    const pivot = bounds.getCenter(new V())
    pivot.y = bounds.min.y
    const scale = 1 / (bounds.max.y - bounds.min.y)
    const placements = props[id].map(([x, y, z, size, a, sx, sz]) => {
      const object = new T.Object3D()
      object.position.set(x, y, z)
      object.rotation.y = a
      object.scale.set(size * sx, size, size * sz)
      object.updateMatrix()
      return object
    })
    const minor = ['bus_stop', 'crate_plastic', 'bench', 'power_cables', 'hand_truck', 'pipes'].includes(
      id,
    )
    for (const part of subset) {
      const g = part.geometry
        .clone()
        .applyMatrix4(part.matrixWorld)
        .translate(-pivot.x, -pivot.y, -pivot.z)
        .scale(scale, scale, scale)
      const mat = part.material as T.MeshStandardMaterial
      // A tiny frosted shade should not trigger a full second render of the street.
      if (mat instanceof T.MeshPhysicalMaterial && mat.transmission > 0) {
        mat.transmission = 0
        mat.opacity = 0.84
        mat.roughness = 0.39
      }
      if (id === 'bus_stop' && /glass/.test(mat.name)) {
        mat.transparent = true
        mat.opacity = 0.32
        mat.depthWrite = false
      }
      if (mat.transparent) mat.forceSinglePass = true
      if (mat.isMeshStandardMaterial && (bulb || architecture) && /glass/i.test(mat.name)) {
        mat.emissive.setHex(id === 'streetlight_b' || id === 'tube_lights' ? cold : warm)
        mat.emissiveIntensity = architecture ? 0.24 : 3.75
      }
      if (mat.isMeshStandardMaterial && architecture) mat.color.multiplyScalar(0.42)
      if (mat.isMeshStandardMaterial && id.endsWith('shutter')) {
        mat.map = albedo(id === 'shop_shutter' ? 'painted_metal' : 'rusty_shutter')
        mat.color.setHex(id === 'shop_shutter' ? 0x516778 : 0x945346)
        mat.metalness = 0.37
        mat.roughness = 0.57
      }
      if (mat.isMeshStandardMaterial && id === 'plastic_chair') mat.color.setHex(0x2e99ab)
      if (mat.isMeshStandardMaterial) {
        setDamp(mat)
        for (const t of [mat.map, mat.normalMap, mat.roughnessMap, mat.metalnessMap, mat.aoMap]) {
          if (t) {
            t.anisotropy = session.active === 'High' ? 8 : session.active === 'Medium' ? 4 : 1
            t.needsUpdate = true
          }
        }
      }
      const batch = new T.InstancedMesh(g, mat, placements.length)
      batch.name = vehicle ? 'vehicles/' + (low ? 'low/' : '') + id : 'prop/' + id
      batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
      batch.frustumCulled = false
      batch.visible = false
      const previous = new Int32Array(placements.length).fill(-1)
      batch.count = 0
      batch.receiveShadow = true
      batch.castShadow = caster
      if (tall || id === 'covered_car' || id === 'tube_lights') batch.layers.enable(1)
      const radius = g.boundingSphere || (g.computeBoundingSphere(), g.boundingSphere!)
      const extent = radius.radius
      scene.add(batch)
      show.push((p, d) => {
        batch.count = 0
        let dirty = false
        const range = (tall ? d * 1.75 : architecture ? d * 1.33 : minor ? d * 0.72 : d) ** 2
        for (let i = 0; i < placements.length; i++) {
          const item = placements[i]
          const distanceSq = p.distanceToSquared(item.position)
          if (distanceSq >= range) continue
          if (vehicle && scooter.near && scooter.far) {
            const far = useLow(distanceSq, !!farScooters[i], 15, 10)
            farScooters[i] = Number(far)
            if (low !== far) continue
          }
          region.center.copy(item.position)
          region.center.y += item.scale.y * 0.5
          region.radius = extent * Math.max(item.scale.x, item.scale.y, item.scale.z) + 0.23
          if (!visible.intersectsSphere(region)) continue
          // Static props only need a new upload if the visible ordering changes.
          if (previous[batch.count] !== i) {
            previous[batch.count] = i
            batch.setMatrixAt(batch.count, item.matrix)
            dirty = true
          }
          batch.count++
        }
        batch.visible = batch.count > 0
        if (dirty) batch.instanceMatrix.needsUpdate = true
      })
    }
    if (vehicle && pieces.length) scooter[low ? 'far' : 'near'] = true
  }
  const load = modelBatch()
  for (const id of Object.keys(props)) {
    if (id === 'scooter') continue
    const district = ['bicycle', 'bus_stop', 'traffic_cone'].includes(id)
    load((district ? 'district/' : 'props/') + id, (file) => install(id, file))
  }
  const prepare = streamLevels((low, load) => {
    if (props.scooter) {
      load('vehicles/' + (low ? 'low/' : '') + 'scooter', (file) => install('scooter', file, low))
    }
  })
  prepare()
  const volume = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: `varying vec2 st;varying vec3 tint;
   void main(){st=uv;tint=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 st;varying vec3 tint;
   void main(){float fade=pow(st.y,3.)*(1.-smoothstep(.86,1.,st.y));gl_FragColor=vec4(tint,.034*fade);}`,
  })
  const pool = volume.clone()
  pool.fragmentShader = `varying vec2 st;varying vec3 tint;
   void main(){float r=length(st-.5)*2.;float a=max(0.,1.-r*r);gl_FragColor=vec4(tint,.165*a*a*a);}`
  const halo = pool.clone()
  halo.vertexShader = `varying vec2 st;varying vec3 tint;
 void main(){st=uv;tint=instanceColor;vec4 eye=modelViewMatrix*instanceMatrix[3];eye.xy+=position.xy*length(instanceMatrix[0].xyz);gl_Position=projectionMatrix*eye;}`
  halo.fragmentShader = `varying vec2 st;varying vec3 tint;void main(){vec2 d=st-.5;float r=length(d)*2.;
 gl_FragColor=vec4(tint,max(0.,1.-r)*(4.*exp(-24.*r)+.32*exp(-3.4*r)+.16*exp(-abs(d.y)*106.-abs(d.x)*6.)));}`
  function batch(g: T.BufferGeometry, m: T.Material) {
    const b = new T.InstancedMesh(g, m, 192)
    b.setColorAt(0, new T.Color(0xffffff))
    b.frustumCulled = false
    b.count = 0
    scene.add(b)
    return b
  }
  const clouds = batch(new T.CylinderGeometry(0.035, 1, 1, 18, 1, true), volume)
  const pools = batch(new T.PlaneGeometry().rotateX(-Math.PI * 0.5), pool)
  const halos = batch(new T.PlaneGeometry(), halo)
  const bulbs = batch(new T.SphereGeometry(0.155, 10, 6), new T.MeshBasicMaterial())
  bulbs.layers.enable(1)
  halos.layers.enable(1)
  const contact = pool.clone()
  contact.blending = T.NormalBlending
  contact.fragmentShader = `varying vec2 st;void main(){vec2 q=abs(st-.5)*2.;
 float r=pow(dot(q*q,q*q),.25);gl_FragColor=vec4(.001,.002,.004,.87*(1.-smoothstep(.26,1.,r)));}`
  const shadows = batch(new T.PlaneGeometry().rotateX(-Math.PI * 0.5), contact)
  shadows.renderOrder = 1
  const fx = [clouds, pools, halos, bulbs, shadows]
  const obj = new T.Object3D(),
    c = new T.Color()
  function draw(
    b: T.InstancedMesh,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    angle: number,
    tilt: number,
    color: number,
    power: number,
  ) {
    obj.position.set(x, y, z)
    obj.rotation.set(tilt, angle, 0, 'YXZ')
    obj.scale.set(w, h, l)
    obj.updateMatrix()
    b.setColorAt(b.count, c.setHex(color).multiplyScalar(power))
    b.setMatrixAt(b.count++, obj.matrix)
  }
  const spots = [0, 1, 2].map(() => {
    const spot = new T.SpotLight(0xd9edff, 17, 15, 0.41, 0.75, 1.65)
    scene.add(spot, spot.target)
    return spot
  })
  const bounce = [0, 1, 2].map(() => {
    const point = new T.PointLight(warm, 28, 10, 1.74)
    scene.add(point)
    return point
  })
  return (cam: T.Camera, cars: Source[], walkers: Place[], torch?: T.Vector3, heading=0) => {
    const p = cam.position,
      q = session.active === 'High' ? 0 : session.active === 'Medium' ? 1 : 2
    cam.updateMatrixWorld()
    visible.setFromProjectionMatrix(clip.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse))
    prepare()
    const range = q === 0 ? 44 : q === 1 ? 30 : 16
    for (const update of show) update(p, range)
    for (const b of fx) b.count = 0
    function shade(x: number, y: number, z: number, w: number, h: number, angle: number) {
      if (shadows.count < 192) draw(shadows, x, y, z, w, 1, h, angle, 0, 0, 1)
    }
    for (const [id, places] of Object.entries(props)) {
      for (const [x, y, z, h, a] of places) {
        if (
          id === 'manhole' ||
          id.endsWith('shutter') ||
          y > 0.32 ||
          Math.abs(z - p.z) > 45 ||
          Math.abs(p.x - x) > 42
        ) {
          continue
        }
        if (!visible.containsPoint(region.center.set(x, y, z)) && Math.abs(z - p.z) > 8) continue
        const width = id === 'power_poles'
          ? 1
          : id === 'streetlight'
          ? 1.35
          : id === 'bench' || id === 'road_barrier'
          ? 2.15
          : id === 'covered_car'
          ? 5.2
          : h * 1.5
        shade(
          x,
          y > 0.26 ? 0.297 : y + 0.012,
          z,
          width,
          id === 'covered_car' ? 2.7 : Math.min(1.42, width),
          id === 'covered_car' ? 0 : a,
        )
      }
    }
    for (const [x, y, z] of walkers) shade(x, y, z, 1.05, 0.85, 0)
    const near = lights
      .filter((l) => {
        l.d = (l.x - p.x) ** 2 + (l.z - p.z) ** 2 + (l.y - p.y) ** 2
        return l.d < 110 ** 2
      })
      .sort((a, b) => a.d - b.d)
    cars.sort((a, b) => a.d - b.d)
    for (const l of near) {
      const { x, y, z, kind } = l,
        fall = 1 - l.d / 12100
      draw(clouds, x, y * 0.5, z, 3.48, y, 3.48, 0, 0, kind, fall * 0.76)
      draw(pools, x, 0.014, z, 9, 1, 11, 0, 0, kind, fall)
      draw(halos, x, y, z, 5, 5, 5, 0, 0, kind, fall * 1.51)
      draw(bulbs, x, y, z, 1.87, 1.55, 1.82, 0, 0, kind, 6)
    }
    for (const car of cars) {
      const { x, y, z, yaw, kind } = car,
        s = Math.sin(yaw),
        c = Math.cos(yaw)
      const len = car.length ?? carLength(kind)
      shade(x + s * len * 0.5, 0.024, z + c * len * 0.5, kind * 4.25, len * 1.31, yaw)
      for (const dir of [-1, 1]) {
        const a = x + c * dir * kind,
          b = z - s * dir * kind
        draw(clouds, a - s * 3.1, y - 0.25, b - c * 3.1, 1.54, 6.22, 1.1, yaw, 1.491, cold, 0.82)
        draw(pools, a - s * 4, 0.022, b - c * 4, 3.22, 1, 8.6, yaw, 0, cold, 0.52)
        draw(halos, a, y, b, 2.04, 1, 1, 0, 0, cold, 0.264)
        draw(
          halos,
          x + c * dir * (car.tail ?? kind) + s * len,
          car.tailY ?? y,
          z - s * dir * (car.tail ?? kind) + c * len,
          1.75,
          1,
          1,
          0,
          0,
          0xff1604,
          0.85,
        )
      }
    }
    for (const b of fx) {
      b.instanceMatrix.needsUpdate = true
      if (b.instanceColor) b.instanceColor.needsUpdate = true
    }
    spots.forEach((spot, i) => {
      // Borrow a headlight slot to keep the material programs and light budget stable.
      if (torch && i === 0) {
        const x = Math.sin(heading), z = Math.cos(heading)
        spot.visible = true
        spot.intensity = 155
        spot.position.set(torch.x - x, torch.y + 1.85, torch.z - z)
        spot.target.position.set(torch.x - x * 7, .12, torch.z - z * 7)
        draw(pools, torch.x-x*6, .04, torch.z-z*6, 5, 1, 10, heading, 0, cold, 2.1)
        draw(clouds, torch.x-x*4, .96, torch.z-z*4, 2.1, 6.1, 1.7, heading, 1.28, cold, 1.8)
        return
      }
      spot.intensity = 17
      const car = cars[i]
      // Changing the light count as traffic leaves the block recompiles
      // every lit material. Keep the preset's slots and zero unused ones.
      spot.visible = i < [3, 2, 1][q] && p.y < 16
      if (!car || !spot.visible) {
        spot.intensity = 0
        return
      }
      spot.position.set(car.x, car.y, car.z)
      spot.target.position.set(car.x - 6 * Math.sin(car.yaw), 0.07, car.z - 6 * Math.cos(car.yaw))
    })
    let shop: Stall | undefined,
      closest = 18 * 18
    for (const spot of shops) {
      if (spot.open) {
        const range = (spot.x - p.x) ** 2 + (spot.z - p.z) ** 2
        if (range < closest) {
          closest = range
          shop = spot
        }
      }
    }
    bounce.forEach((l, i) => {
      const lamp = near[i]
      l.visible = i < [3, 1, 0][q]
      if (!lamp || !l.visible) {
        l.intensity = 0
        return
      }
      if (shop && i === 2) {
        l.position.set(shop.x - shop.side * 0.92, 2.42, shop.z)
        l.color.setHex(shop.tea || shop.sign % 2 === 0 ? 0xffac62 : 0x67d7ff)
        l.intensity = 6.4
        l.distance = 5.2
        return
      }
      l.distance = 10.8
      l.intensity = 23
      l.color.setHex(lamp.kind)
      l.position.set(lamp.x, lamp.y - 0.52, lamp.z)
    })
    // Warm spill below open awnings, tinted and elongated along the kerb.
    if (Math.abs(p.x - 24) < 55 && p.y < 25) {
      for (const side of [-1, 1]) {
        for (let j = -1; j <= 1; j++) {
          const z = (Math.round(p.z / 48) + j) * 48
          for (let k = -1; k <= 1; k++) {
            draw(
              pools,
              24 + side * 5,
              0.019,
              z + k * 6.4,
              6,
              1,
              8,
              0,
              0,
              k === 1 ? 0x70a5ff : 0xff8c37,
              0.47,
            )
          }
        }
      }
    }
    if (shop) {
      draw(pools, shop.x - shop.side * 0.65, 0.3, shop.z, 2.75, 1, 5.6, 0, 0, 0xff993f, 0.68)
    }
    if (pools.instanceColor) pools.instanceColor.needsUpdate = true
    for (let i = 0; i < 8; i++) {
      const car = i < 4 ? cars[i] : undefined,
        lamp = near[i - Math.min(4, cars.length)]
      const v = weather.lights.value[i],
        u = weather.axes.value[i]
      if (i < 4) weather.tailLamps.value[i].w = 0
      if (car) {
        const length = car.length ?? carLength(car.kind)
        const dx = Math.sin(car.yaw),
          dz = Math.cos(car.yaw)
        const x = car.x + dx * length,
          z = car.z + dz * length
        weather.tailLamps.value[i].set(
          x,
          z,
          car.tail ?? car.kind,
          Math.max(0, dx * (p.x - x) + dz * (p.z - z)) / Math.max(1, Math.hypot(p.x - x, p.z - z)),
        )
        v.set(car.x, car.y, car.z, 10)
        u.set(-Math.sin(car.yaw), -0.093, -Math.cos(car.yaw), 0.83)
      } else if (lamp) {
        v.set(lamp.x, lamp.y, lamp.z, lamp.kind === warm ? -8.4 : 8.4)
        u.set(0, -1, 0, 0.62)
      } else v.w = 0
    }
  }
}
function carLength(half: number) {
  return half > 0.8 ? 8.2 : half < 0.6 ? 2.92 : 4.42
}
