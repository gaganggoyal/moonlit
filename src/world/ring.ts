import { frontage } from './market'
import { atlas, albedo, damp } from '../assets'
import * as T from 'three'
import { group, box, bake, rod, cyl, basic, surface, random, painted, V, TAU } from '../art'
import { tower, env, glow, noiseGLSL } from '../city'

export type Block = { x: number; z: number; w: number; d: number; h: number; kind: number }
export function blocks(i: number, j: number): Block[] {
  const r = random((i * 28741 + j * 904403 + 65164) >>> 0)
  if (
    Math.abs(i) > 15 ||
    Math.abs(j) > 16 ||
    i > 9 ||
    i === -4 ||
    j === 6 ||
    (i < -8 && Math.abs(j) < 10) ||
    (i === 0 && j === -1)
  )
    return []
  if (i === 0 && j === 0) return [{ x: 0, z: 0, w: 28, d: 26, h: 32, kind: 1 }]
  const list: Block[] = [],
    n = r() > 0.43 ? 2 : 1
  for (let a = 0; a < n; a++)
    for (let b = 0; b < n; b++) {
      const x = i * 48 + (a - (n - 1) / 2) * 16 + (r() - 0.5) * 2,
        z = j * 48 + (b - (n - 1) / 2) * 16 + (r() - 0.5) * 2
      const kind = i > 5 ? 2 : j < -3 ? 3 : i < -1 ? 4 : 1
      const h =
        (kind === 2 ? 8 : kind === 4 ? 13 : 17) +
        Math.pow(r(), 2) * (kind === 2 ? 25 : kind === 3 ? 155 : kind === 4 ? 59 : 91)
      list.push({ x, z, w: (23 + r() * 8) / n, d: (21 + r() * 10) / n, h, kind })
    }
  return list
}
export function at(x: number, z: number, r = 0.5) {
  for (const b of blocks(Math.round(x / 48), Math.round(z / 48)))
    if (Math.abs(b.x - x) < b.w / 2 + r && Math.abs(b.z - z) < b.d / 2 + r) return b.h
  return Math.abs(x - 8) < 5 && Math.abs(z + 51) < 5 ? 53 : 0
}
export function district(x: number, z: number) {
  return x > 455
    ? 'Saffron Strait'
    : x > 238
      ? 'East Docks'
      : x < -400
        ? 'Vayu Field'
        : x < -120
          ? 'Kesar Canal'
          : z < -175
            ? 'Cloud Quarter'
            : z > 225
              ? 'South Basin'
              : 'Clock Market'
}
function facade() {
  const m = new T.MeshBasicMaterial()
  const maps = {
    plaster: { value: albedo('plaster_wall') },
    brickTile: { value: albedo('brick') },
    stone: { value: albedo('concrete_wall') },
    windows: { value: atlas('window_atlas_emissive_1k', true) },
    windowMask: { value: atlas('window_atlas_mask_1k') },
    wet: damp,
  }
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, maps, env)
    s.vertexShader =
      'attribute vec3 districtSeed;varying vec3 P,N,seed;varying float topEdge;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    P=(instanceMatrix*vec4(position,1.)).xyz; N=normal;seed=districtSeed;
    topEdge=instanceMatrix[1].y-P.y;
   `,
      )
    s.fragmentShader =
      `
   varying vec3 P,N,seed;varying float topEdge;
   uniform float dawn,bolt,wet;
   uniform sampler2D plaster,stone,brickTile,windows,windowMask;
   ` +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    float side=abs(N.z);
    vec2 m=vec2(mix(P.z,P.x,side),P.y);
    vec2 tile=m/3.;
    vec3 cladding=seed.z>.84?texture2D(brickTile,tile).rgb:seed.z>.61?texture2D(stone,tile).rgb:texture2D(plaster,tile).rgb;
    float band=fract((P.y-4.2)/3.16);
    vec2 pane=vec2(m.x/(2.24+seed.z*1.15),(m.y-4.2)/3.16);
    vec2 uv=(floor(pane)+.5+(fract(pane)-.5)*vec2(1.18,1.32))/vec2(8.,16.)+seed.xy;
    float mask=texture2D(windowMask,uv).r*step(4.2,P.y)*step(.55,topEdge);
    vec3 room=texture2D(windows,uv).rgb;
    float floorShade=smoothstep(.02,.17,band)*(1.-smoothstep(.83,1.,band));
    vec3 wall=(cladding+.019)*vec3(.115,.17,.25)*(.41+.57*side+.28*seed.z)*(.46+.54*floorShade)*(1.-.27*wet);
    vec3 lit=room*(1.5+.65*seed.z)*(1.-dawn*.8)+vec3(.002,.008,.016);
    float dist=length(P-cameraPosition);
    float cloud=smoothstep(10.,115.,dist);
    vec3 c=mix(wall*(1.+3.*dawn),lit*(.56+.44*seed.z)*(.96-.72*cloud),mask);
    float sill=smoothstep(.008,.022,band)*(1.-smoothstep(.09,.104,band));
    float vertical=smoothstep(.32,.49,abs(fract(pane.x)-.5));
    c+=vec3(.014,.028,.045)*sill*step(4.1,P.y);
    c*=1.-.27*vertical;
    c+=vec3(.09,.14,.17)*exp(-max(0.,P.y-4.2)*1.32)*smoothstep(3.,4.2,P.y);
    c=mix(c,vec3(.021,.056,.091),cloud*.58*(1.-dawn)*exp(-abs(P.y)*.064));
    c+=vec3(.21,.31,.44)*bolt;
    if(topEdge<.48)c=wall*1.9;
    if(abs(N.y)>.5)c=wall*.68;
    diffuseColor.rgb=c;
   `,
      )
  }
  return m
}
export function makeRing(scene: T.Scene) {
  const map = group(scene),
    brick = surface(0x273548),
    trim = surface(0x6688a0),
    gold = basic(0xff8930, 4),
    aqua = basic(0x22dbfa, 3),
    red = basic(0xff4430, 3)
  brick.map = albedo('rusty_corrugated')
  brick.color.setHex(0xb4bfd1)
  const clock = new T.Scene()
  tower(clock)
  clock.position.y = 32
  map.add(clock)
  const list: Block[] = []
  for (let i = -15; i <= 9; i++) for (let j = -16; j <= 16; j++) list.push(...blocks(i, j))
  const towers = new T.InstancedMesh(new T.BoxGeometry(), facade(), list.length)
  const details = new T.InstancedMesh(new T.BoxGeometry(), brick, list.length * 2)
  const lights = new T.InstancedMesh(new T.BoxGeometry(), basic(0xffffff, 2.9), list.length * 2)
  const obj = new T.Object3D()
  const distant = new T.InstancedMesh(new T.PlaneGeometry(), facade(), list.length)
  for (const g of [towers, details, lights, distant]) {
    g.frustumCulled = false
    g.layers.enable(1)
    map.add(g)
  }
  for (const g of [towers, distant])
    g.geometry.setAttribute(
      'districtSeed',
      new T.InstancedBufferAttribute(new Float32Array(list.length * 3), 3),
    )
  const decks = group(map)
  // Interchange along the canal. Paired guide lights and a separate elevated metro.
  for (let i = -90; i <= 90; i++) {
    const z = i * 8,
      x = -192 + Math.sin(i * 0.052) * 13
    const a = Math.atan(0.084 * Math.cos(i * 0.052))
    box(decks, brick, x, 10, z, 16, 1.5, 8.4).rotation.y = a
    for (const s of [-1, 1]) {
      box(decks, gold, x + 7.7 * s, 10.98, z, 0.16, 0.2, 8.28).rotation.y = a
      box(decks, trim, x + s * 0.25, 10.811, z, 0.15, 0.033, 3.5)
    }
    if (i % 3 === 0) box(decks, trim, x, 4, z, 2.2, 12, 2)
    box(decks, brick, z, 17, 288, 8.15, 1, 8)
    for (const s of [-1, 1]) box(decks, aqua, z, 17.6, 288 + 3.7 * s, 8.15, 0.16, 0.19)
    if (i % 4 === 0) box(decks, trim, z, 8, 288, 2, 18, 2)
  }
  for (let k = 0; k < 6; k++) {
    const z = -196 + 76 * k
    box(decks, brick, 470, 0.48, z, 64, 1.5, 24)
    box(decks, gold, 501, 1.47, z, 0.45, 0.2, 22)
    for (const s of [-1, 1]) rod(decks, trim, [464, 0, z + 8 * s], [476, 36, z], 1)
    rod(decks, trim, [467, 23, z], [510, 29, z], 1)
    rod(decks, gold, [466, 23, z], [510, 29, z], 0.23)
    rod(decks, trim, [476, 36, z], [510, 29, z], 0.16)
    box(decks, red, 476, 36, z, 1, 1, 1)
    for (let u = 0; u < 8; u++) box(decks, u % 2 ? trim : brick, 450 + u * 4, 3, z + 6, 3.3, 4, 11)
  }
  const ground = frontage('wet_ground', 0x677684, 4.8)
  const sodium = surface(0x7b746a, 0.48),
    steel = surface(0x405465, 0.42)
  steel.map = albedo('concrete_wall')
  for (let x = -384; x <= 432; x += 48)
    for (let z = -624; z <= 672; z += 48) {
      if (x === -192 || z === 288) continue
      box(decks, ground, x, -0.33, z, 34, 1.15, 34)
      for (const side of [-1, 1]) {
        if (Math.abs(x - 24) === 24) continue
        box(decks, sodium, x + side * 17, 0.48, z, 0.42, 0.39, 31)
        box(decks, side === 1 ? aqua : sodium, x, 0.52, z + side * 17, 30, 0.28, 0.38)
      }
    }
  for (const z of [-75, 75]) {
    for (const s of [-1, 1]) {
      rod(decks, steel, [528 + s * 8, 0, z], [528 + s * 3, 86, z], 1.8)
      for (let j = -7; j <= 7; j++)
        rod(
          decks,
          j % 3 === 0 ? gold : trim,
          [528 + s * 3, 82 - Math.abs(j) * 2, z],
          [528 + s * 6, 18, z + j * 10],
          0.21,
        )
    }
    box(decks, red, 528, 86, z, 7, 1.5, 2)
  }
  box(decks, brick, 528, 17, 0, 14, 2, 800)
  for (const side of [-1, 1]) box(decks, gold, 528 + side * 6.8, 18.3, 0, 0.45, 0.38, 800)
  bake(decks)
  decks.traverse((o) => (o.castShadow = false))
  const train = group(map)
  for (let i = 0; i < 5; i++) {
    box(train, trim, 14 * i, 0, 0, 13.6, 3, 3.3, 0.22)
    box(train, gold, 14 * i, 0.26, 0, 12.85, 0.8, 3.34)
    for (let k = -5; k <= 5; k += 2) box(train, brick, 14 * i + k, 0.24, 0, 0.26, 1.02, 3.39)
  }
  bake(train)
  const objColor = new T.Color(),
    look = new V(),
    last = new V(9999, 0, 0)
  let prior = 99,
    previousGround = false
  function put(
    o: T.InstancedMesh,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    yaw = 0,
  ) {
    obj.position.set(x, y, z)
    obj.rotation.y = yaw
    obj.scale.set(w, h, d)
    obj.updateMatrix()
    if (o === towers || o === distant) {
      const rng = random(Math.round(x * 2536429 + z * 359521 + w * 327113))
      o.geometry
        .getAttribute('districtSeed')
        .setXYZ(o.count, Math.floor(rng() * 8) / 8, Math.floor(rng() * 16) / 16, rng())
    }
    o.setMatrixAt(o.count++, obj.matrix)
  }
  function stream(cam: T.PerspectiveCamera, t: number) {
    train.position.set(((t * 19 + 490) % 1280) - 690, 19.2, 288)
    const p = cam.position
    cam.getWorldDirection(look)
    const heading = Math.atan2(look.x, look.z)
    const ground = scene.fog instanceof T.FogExp2 && scene.fog.density >= 0.012
    if (previousGround === ground && p.distanceToSquared(last) < 16 && Math.abs(prior - heading) < 0.044)
      return
    previousGround = ground
    last.copy(p)
    prior = heading
    for (const o of [towers, distant, details, lights]) o.count = 0
    const horizon = new Float32Array(192).fill(-999)
    // Sort near to far in small distance buckets for conservative skyline occlusion.
    const sorted = list
      .map((b) => ({ b, dx: b.x - p.x, dz: b.z - p.z, d: Math.hypot(b.x - p.x, b.z - p.z) }))
      .filter((o) => o.d < (ground ? 215 : 1260))
      .sort((a, b) => a.d - b.d)
    for (const { b, dx, dz, d } of sorted) {
      const { x, z, h, w } = b
      if (ground && look.x * dx + look.z * dz < -28) continue
      if (d > 220 && look.x * dx + look.z * dz < -d * 0.58 && p.y < 100) continue
      const bearing = Math.atan2(dx, dz)
      const slot = Math.floor((bearing / TAU + 0.5) * 192) % 192,
        span = Math.ceil((Math.atan2(Math.hypot(w, b.d) * 0.5, d) * 192) / TAU)
      const elevation = (h - p.y) / Math.max(1, d)
      if (d > 205 && p.y < 50) {
        let hidden = true
        for (let k = -span; k <= span; k++)
          if (horizon[(slot + k + 192) % 192] < elevation + 0.06) hidden = false
        if (hidden) continue
      }
      const core = Math.floor((Math.atan2(Math.min(w, b.d) * 0.45, d) * 192) / TAU) - 1
      for (let k = -core; k <= core; k++)
        horizon[(slot + k + 192) % 192] = Math.max(elevation, horizon[(slot + k + 192) % 192])
      if (d > 790) {
        put(distant, x, h / 2, z, w * 1.15, h, 1, bearing + Math.PI)
        continue
      }
      put(towers, x, h / 2, z, w, h, b.d)
      if (d > 535) continue
      put(details, x, h + 1, z, w * (h > 75 ? 0.79 : 0.46), h > 75 ? 9 : 3, b.d * 0.65)
      put(details, x + 2, h + 4.8, z, h < 42 ? 2 : 0.2, 9.6, h < 42 ? 2 : 0.2)
      lights.setColorAt(lights.count, objColor.setHex(h > 70 ? 0xff3925 : 0xffaf52))
      put(lights, x + 2, h + 9.6, z, 0.54, 0.61, 0.54)
      if (h > 55) {
        lights.setColorAt(lights.count, objColor.setHex(b.kind === 3 ? 0x18dfee : 0xff7637))
        put(lights, x - w * 0.48, h * 0.76, z + b.d * 0.5, 0.22, h * 0.46, 0.22)
      }
    }
    for (const o of [towers, distant, details, lights]) o.instanceMatrix.needsUpdate = true
    for (const g of [towers, distant]) g.geometry.getAttribute('districtSeed').needsUpdate = true
    if (lights.instanceColor) lights.instanceColor.needsUpdate = true
  }
  map.traverse((o) => {
    if (o instanceof T.Mesh) o.layers.enable(1)
  })
  return { map, stream }
}
