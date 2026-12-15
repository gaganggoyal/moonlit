import * as T from 'three'
import {
  oval,
  group,
  mesh,
  box,
  cyl,
  rod,
  basic,
  bake,
  surface,
  random,
  painted,
  clamp,
  mix,
  V,
} from '../art'
import { env, glow, noiseGLSL } from '../city'
import { session } from '../profile'
import { tinted } from './street'

const smooth = (x: number) => {
  x = clamp(x, 0, 1)
  return x * x * (3 - 2 * x)
}
function hash(x: number, y: number) {
  let h = Math.imul(x, 271061) + Math.imul(y, 1103515245)
  h = Math.imul(h ^ (h >>> 13), 134775813)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295
}
function noise(x: number, y: number) {
  const a = Math.floor(x),
    b = Math.floor(y),
    u = smooth(x - a),
    v = smooth(y - b)
  return mix(mix(hash(a, b), hash(a + 1, b), u), mix(hash(a, b + 1), hash(a + 1, b + 1), u), v)
}
export function height(x: number, z: number) {
  const radius = Math.abs(x + 480 + 102 * Math.sin(z * 0.004))
  let scale = 0.00148,
    amplitude = 1,
    h = 0
  for (let i = 0; i < 7; i++) {
    const ridge = 1 - Math.abs(noise(x * scale + 14.72, z * scale) * 2 - 1)
    h += ridge * ridge * amplitude
    amplitude *= 0.45
    scale *= 2.02
  }
  const edge = smooth((-z - 530) / 920),
    floor = smooth((radius - 173) / 860) + 0.34 * smooth((-z - 3760) / 470)
  return edge * (floor * (94 + 333 * h) + Math.max(0, radius - 150) * 0.024) - 12
}
function fields(scene: T.Scene, x: number, z: number) {
  const field = group(scene, x, 0, z),
    stone = surface(0x445565),
    ivory = surface(0xded6b4),
    dark = surface(0x162937),
    glass = surface(0x194259, 0.135),
    amber = basic(0xffad45, 2.94),
    white = basic(0xfaefdf, 2.34),
    blue = basic(0x318aff, 3)
  if (z !== 0) {
    oval(field, surface(0x405c33), 0, -0.92, -150, 193, 1.52, 746)
    const evergreen = surface(0x274535)
    for (let i = 0; i < 150; i++) {
      const a = i * 2.38
      cyl(field, evergreen, Math.cos(a) * 97, 4, Math.sin(a) * 431, 0.06, 9, 2)
    }
  }
  box(field, stone, 0, 0.25, 0, 122, 0.62, 800)
  box(field, dark, 0, 0.58, 0, 34, 0.12, 704)
  for (let i = -34; i < 35; i++) {
    box(field, white, 0, 0.68, i * 10, 0.4, 0.04, 4)
    for (const s of [-1, 1]) {
      box(field, ivory, s * 16, 0.68, i * 10, 0.24, 0.05, 10.01)
      box(field, i % 4 ? blue : white, s * 17, 0.9, i * 10, 0.4, 0.51, 0.4)
    }
  }
  for (const z of [-310, 310])
    for (let i = -6; i <= 6; i++) box(field, white, i * 2, 0.73, z, 1, 0.07, 14)
  box(field, glass, -52, 5, -97, 17, 9, 128)
  box(field, ivory, -52, 10, -97, 23, 1.1, 134)
  for (let i = -14; i < 14; i++) box(field, stone, -43.4, 5, -97 + i * 4.46, 0.44, 9, 0.31)
  cyl(field, ivory, -48, 15, 14, 3.47, 30, 4, 12)
  cyl(field, glass, -48, 31, 14, 7.25, 5, 6, 12)
  cyl(field, stone, -48, 34, 14, 7.89, 1)
  cyl(field, amber, -48, 34.6, 14, 7.94, 0.23)
  for (let i = 0; i < 4; i++) {
    const z = -53 - i * 27
    box(field, stone, -35, 4.6, z, 18, 3, 4)
    box(field, glass, -35, 5, z, 17, 1, 4.1)
    box(field, ivory, -26, 2.2, z, 2, 4, 3.7)
    for (let j = 0; j < 4; j++) {
      box(field, ivory, -32 + j * 2, 1.44, z + 6, 1.94, 1.07, 1.31)
      for (const s of [-1, 1]) box(field, dark, -32 + j * 2, 1, z + 6 + s * 0.62, 1.54, 0.52, 0.19)
      cyl(field, amber, -19, 1, z + 2 * j, 0.05, 0.74, 0.29)
      cyl(field, dark, -24 + j, 1.48, z + 4, 0.19, 1.62)
      cyl(field, amber, -24 + j, 1.85, z + 4, 0.23, 0.53)
      for (let k = 0; k < 2; k++) box(field, amber, -31, 0.65, z + 8 + k * 0.21, 20, 0.025, 0.09)
    }
  }
  bake(field)
  const label = basic(0xffdf98, 1.74)
  label.map = painted(1024, 128, (c) => {
    c.fillStyle = '#152e3e'
    c.fillRect(0, 0, 1024, 128)
    c.fillStyle = 'white'
    c.font = 'bold 76px Arial'
    c.fillText(z === 0 ? 'मेघपुर   /   VAYU FIELD' : 'हिमताल    /    HIMTAL', 25, 95, 973)
  })
  mesh(field, new T.PlaneGeometry(37, 4.9), label, -43, 8, -97).rotation.y = Math.PI / 2
  for (let j = 0; j < 4; j++) {
    const a = basic(0xfddd79, 2.2)
    a.map = painted(128, 128, (c) => {
      c.fillStyle = '#162638'
      c.fillRect(0, 0, 128, 128)
      c.fillStyle = 'white'
      c.font = 'bold 67px Arial'
      c.fillText('H' + (j + 1), 17, 87)
    })
    mesh(field, new T.PlaneGeometry(2.7, 2.7), a, -25, 6, -50 - j * 27)
  }
  field.traverse((o) => o.layers.enable(1))
  return field
}
export function ranges(scene: T.Scene) {
  const root = group(scene),
    rnd = random(714)
  const mat = new T.MeshStandardMaterial({ roughness: 0.88, flatShading: false })
  mat.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 mountain,norm;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nmountain=(modelMatrix*vec4(position,1.)).xyz;norm=normal;',
      )
    s.fragmentShader =
      noiseGLSL +
      'varying vec3 mountain,norm;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
   #include <color_fragment>
   vec2 xz=mountain.xz;float rock=fb(xz*.054+mountain.y*.03);
   float streak=fb(xz*vec2(.26,.115)+mountain.y*.035);
   float ice=smoothstep(178.,314.,mountain.y+rock*124.)*smoothstep(.51,.92,norm.y+streak*.09);
   vec3 granite=vec3(.16,.16,.205)*(.13+rock*.82+streak*.69);
   vec3 grass=mix(vec3(.014,.054,.041),vec3(.094,.17,.056),rock);
   vec3 c=mix(grass,granite,smoothstep(40.,230.,mountain.y));
   diffuseColor.rgb=mix(c,vec3(.94,.95,1.)*(.43+.6*streak),ice);
   diffuseColor.rgb*=.72+.34*smoothstep(-.35,.62,norm.x);
   if(mountain.y<3.)diffuseColor.rgb*=.55;
  `,
      )
  }
  const tiles: T.Mesh[] = []
  const coarse = new Map<number, T.BufferAttribute>()
  function coarseIndex(n: number) {
    if (!coarse.has(n)) {
      const data = []
      for (let j = 0; j < n; j += 2)
        for (let i = 0; i < n; i += 2) {
          const a = j * (n + 1) + i,
            b = a + 2 * (n + 1)
          data.push(a, b, a + 2, b, b + 2, a + 2)
        }
      coarse.set(n, new T.Uint16BufferAttribute(data, 1))
    }
    return coarse.get(n)!
  }
  for (let x = -3; x <= 3; x++)
    for (let z = -6; z < 0; z++) {
      const cx = x * 930 - 480,
        cz = z * 930 - 307
      const n = Math.abs(x) < 2 ? 88 : 48
      const geo = new T.PlaneGeometry(930, 930, n, n)
      geo.rotateX(-Math.PI / 2)
      const pos = geo.attributes.position
      for (let i = 0; i < pos.count; i++) pos.setY(i, height(cx + pos.getX(i), cz + pos.getZ(i)))
      geo.computeVertexNormals()
      const tile = mesh(root, geo, mat, cx, 0, cz)
      tile.layers.enable(1)
      tile.userData.full = geo.index
      tile.userData.light = coarseIndex(n)
      tiles.push(tile)
    }
  const trees = new T.InstancedMesh(new T.ConeGeometry(1, 1, 5), surface(0x183f32), 6200)
  const roofs = new T.InstancedMesh(new T.BoxGeometry(), surface(0x87503b), 520)
  root.add(trees, roofs)
  const o = new T.Object3D()
  for (const set of [trees, roofs]) {
    let i = 0
    for (let j = 0; j < 30000 && i < set.count; j++) {
      const x = -480 + (rnd() - 0.5) * 1560,
        z = -910 - rnd() * 3190,
        h = height(x, z)
      if (h < 4 || h > (set === trees ? 149 : 58)) continue
      const size = 3 + rnd() * 6
      o.position.set(x, h + (set === trees ? size * 0.34 : 1), z)
      o.rotation.y = rnd() * 0.7
      if (set === trees) o.scale.set(size * 0.25, size, size * 0.25)
      else o.scale.set(size, 4, size * 0.8)
      o.updateMatrix()
      set.setMatrixAt(i++, o.matrix)
    }
    set.count = i
  }
  const treeCount = trees.count
  const temple = group(root, -1010, height(-1010, -2620), -2620)
  for (let i = 0; i < 5; i++) {
    box(temple, surface(0xf7d79f), 0, 4 + i * 7, 0, 52 - i * 7, 10, 48 - i * 7)
    cyl(temple, surface(0x912c19), 0, 9 + i * 7, 0, 29 - i * 4, 4, 41 - i * 5, 4).rotation.y = 0.78
  }
  cyl(temple, basic(0xffbe49, 2), 0, 43, 0, 0.4, 17, 2)
  bake(temple)
  const clouds = group(root)
  const cloud = painted(256, 128, (c) => {
    for (let i = 0; i < 280; i++) {
      const x = 42 + rnd() * 172,
        y = 36 + rnd() * 56,
        r = 9 + rnd() * 26
      const g = c.createRadialGradient(x, y, 1, x, y, r)
      g.addColorStop(0, 'rgba(255,255,255,.23)')
      g.addColorStop(1, 'rgba(173,183,220,0)')
      c.fillStyle = g
      c.fillRect(0, 0, 256, 128)
    }
  })
  const cloudMat = new T.SpriteMaterial({
    map: cloud,
    opacity: 0.37,
    transparent: true,
    depthWrite: false,
    color: 0xffe2ce,
  })
  for (let i = 0; i < 87; i++) {
    const obj = new T.Sprite(cloudMat)
    obj.position.set(-480 + (rnd() - 0.5) * 3100, 183 + rnd() * 220, -770 - rnd() * 3500)
    obj.scale.set(380 + rnd() * 420, 130 + rnd() * 90, 1)
    clouds.add(obj)
  }
  // Integrate a short view ray through a broken layer between the ridges.
  const volume = mesh(
    root,
    new T.BoxGeometry(3300, 136, 3380),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      transparent: true,
      uniforms: env,
      vertexShader:
        'varying vec3 point;void main(){point=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);}',
      fragmentShader:
        noiseGLSL +
        `
   uniform float time;varying vec3 point;
   void main(){
    vec3 d=normalize(point-cameraPosition);float a=0.;
    for(int i=0;i<6;i++){
     vec3 p=point-d*(float(i)+.5)*21./max(.2,abs(d.y));
     float n=fb(p.xz*.004+vec2(time*.006,p.y*.005));
     a+=smoothstep(.61,.89,n)*smoothstep(0.,65.,67.-abs(p.y-219.))*.17;
    }
    gl_FragColor=vec4(.97,.79,.70,min(a,.68));
   }`,
    }),
    -480,
    219,
    -2500,
  )
  const port = fields(scene, -480, 0),
    valley = fields(scene, -480, -3490)
  return {
    root,
    port,
    valley,
    update(cam: T.PerspectiveCamera) {
      const q = session.active,
        dist = q === 'Low' ? 1500 : q === 'Medium' ? 2090 : 3420
      for (const tile of tiles) {
        const d = Math.hypot(tile.position.z - cam.position.z, tile.position.x - cam.position.x)
        tile.visible = d < dist + 355
        tile.geometry.setIndex(q === 'Low' || d > 2080 ? tile.userData.light : tile.userData.full)
        tile.layers[d < 1470 && q !== 'Low' ? 'enable' : 'disable'](1)
      }
      trees.count = q === 'Low' ? Math.min(2100, treeCount) : treeCount
      volume.visible = q === 'High'
      clouds.children.forEach(
        (o, i) =>
          (o.visible = i < (q === 'Low' ? 24 : 80) && o.position.distanceTo(cam.position) < 2300),
      )
    },
  }
}
