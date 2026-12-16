import { input } from '../input'
import { Delivery, floodEdge } from './delivery'
import { useLow } from './models'
import { roadModels, lamps,fleet } from './fleet'
import { pedestrians } from './pedestrians'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { frontFinish, lineDecal } from './finish'
import { market, frontage } from './market'
import { details, type Source } from './props'
import type { Stall } from './streetscape'
import { coat, weather } from '../weather'
import { atlas, damp } from '../assets'
import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {
  V,
  mesh,
  group,
  clamp,
  box,
  cyl,
  bake,
  rod,
  oval,
  random,
  basic,
  surface,
  TAU,
  guard,
  painted,
} from '../art'
import { sign, glow, env } from '../city'
import { session } from '../profile'
import { views } from '../views'
import { district } from './ring'
import { advance, around, bodies, reach, settle, type Hit, type Solid } from './solid'
import { Traffic, type Obstacle } from './traffic'
import type { World } from './index'
export const forward = (yaw: number) => new V(-Math.sin(yaw), 0, -Math.cos(yaw))
export function tinted(g: T.Group, traffic = false) {
  g.updateMatrixWorld(true)
  const inv = g.matrixWorld.clone().invert(),
    parts: T.BufferGeometry[] = []
  g.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld))
    const c = o.material.color,
      arr = new Float32Array(geo.attributes.position.count * 3)
    for (let j = 0; j < arr.length; j += 3) {
      arr[j] = c.r
      arr[j + 1] = c.g
      arr[j + 2] = c.b
    }
    geo.setAttribute('color', new T.BufferAttribute(arr, 3))
    if (traffic) {
      const pivot = new Float32Array(arr.length / 3).fill(
        o.geometry.type === 'CylinderGeometry' ? o.position.z : 0,
      )
      geo.setAttribute('axle', new T.BufferAttribute(pivot, 1))
    }
    parts.push(geo)
  })
  const result = mergeGeometries(parts)
  g.clear()
  parts.forEach((p) => p.dispose())
  return result
}
const roadNames = ['On foot', 'Rescue car', 'Auto-rickshaw', 'Rescue boat']
// The half-size road reflection needs the moving silhouette and bright lenses, but
// can draw each rigid part once. Leave the full wet materials on the main camera.
function reflectPart(part: T.Group) {
  const geometry = tinted(part.clone())
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.39 })
  material.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
       totalEmissiveRadiance += vColor.rgb * step(1.1, max(vColor.r, max(vColor.g,vColor.b)));`,
    )
  }
  mesh(part, geometry, material).layers.set(1)
}
function streetAvatar(scene: T.Scene) {
  const actor = guard(scene, session.profile)
  for (const part of [actor.torso, ...actor.legs]) reflectPart(part)
  return actor
}
function vehicle(kind: number, detail = true) {
  const root = new T.Group(),
    g = group(root),
    car = kind === 1,
    auto = kind === 2,
    boat = kind === 3,
    bus = kind === 4
  const L = bus ? 8 : car ? 4.22 : auto ? 2.72 : 4.7,
    W = bus ? 2.49 : auto ? 1.57 : 2.02,
    H = bus ? 2.8 : auto ? 1.84 : 1.48
  const body = surface(car ? 0x146585 : auto ? 0x077055 : boat ? 0xe14912 : 0x993c19, 0.27, 0.36),
    glass = surface(0x233343, 0.135, 0.59),
    steel = surface(0x8090a3),
    rubber = surface(0x0a1220)
  const amber = basic(0xffb02e, 1.62),
    red = basic(0xff2115, 4),
    white = basic(0xcefaff, 3.7)
  const wheels: T.Group[] = []
  const r = detail ? 0.145 : 0
  // Round the body panels of the existing traffic mesh before instancing.
  const bodyPanel = box(g, body, 0, 0.64, 0, W, 0.72, L, r)
  if (!detail) {
    bodyPanel.scale.setScalar(1)
    bodyPanel.geometry = new RoundedBoxGeometry(W, 0.72, L, 1, 0.107)
  }
  if (boat) {
    for (const s of [-1, 1])
      rod(g, rubber, [(s * W) / 2, 0.8, -2.09], [(s * W) / 2, 0.8, 2.1], 0.25, 0.27)
    box(g, rubber, 0, 0.91, 2.17, 0.58, 1.27, 0.55)
    box(g, steel, 0, 1.19, -0.3, 1.08, 0.64, 0.51)
  } else {
    const sz = auto ? 0.96 : bus ? 1 : 0.68
    const glassPanel = box(g, glass, 0, (H + 1) * 0.5, car ? 0.16 : 0, W * 0.9, H - 0.93, L * sz, r)
    if (!detail) {
      glassPanel.scale.setScalar(1)
      glassPanel.geometry = new RoundedBoxGeometry(W * 0.9, H - 0.93, L * sz, 1, 0.086)
    }
    box(g, auto ? amber : body, 0, H, car ? 0.19 : 0, W * 0.94, 0.14, L * sz, r * 0.55)
    for (const s of [-1, 1]) {
      box(g, steel, s * W * 0.51, 1.19, -L * 0.25, 0.24, 0.11, 0.16, r * 0.4)
      for (let i = -1; i <= 1; i++)
        box(
          g,
          body,
          s * W * 0.45,
          (H + 1) * 0.5,
          i * L * sz * 0.47 + (car ? 0.16 : 0),
          0.063,
          H - 1,
          0.114,
        )
      for (const z of [-1, 1]) {
        const axle = z < 0 ? 0 : 1
        const joint = detail ? (wheels[axle] ??= group(root, 0, 0.376, z * L * 0.326)) : g
        cyl(
          joint,
          rubber,
          s * W * 0.45,
          detail ? 0 : 0.376,
          detail ? 0 : z * L * 0.326,
          0.353,
          0.24,
          0.353,
          14,
        ).rotation.z = Math.PI / 2
        cyl(
          joint,
          steel,
          s * (W * 0.45 + 0.126),
          detail ? 0 : 0.376,
          detail ? 0 : z * L * 0.326,
          0.19,
          0.026,
          0.19,
          10,
        ).rotation.z = Math.PI / 2
      }
    }
  }
  for (const s of [-1, 1]) {
    box(g, white, s * W * 0.34, 0.784, -L / 2, 0.41, 0.158, 0.083)
    box(g, red, s * W * 0.36, 0.774, L / 2, 0.41, 0.151, 0.083)
    box(g, amber, s * (W / 2), 0.83, 0, 0.018, 0.075, L * 0.88)
  }
  box(g, steel, 0, 0.42, L / 2, W * 0.94, 0.13, 0.09)
  box(g, glass, 0, 0.64, L / 2, 0.58, 0.18, 0.069)
  if (car) {
    for (const a of [-1, 1]) {
      box(g, steel, a * 0.94, 0.98, 0.28, 0.054, 0.064, 3.38)
      box(g, glass, a * 0.833, 1.25, 1.51, 0.159, 0.57, 0.24, 0.059)
      box(g, steel, a * 0.76, 1.51, 0.21, 0.051, 0.092, 2.9)
      box(g, rubber, a * 0.78, 0.37, 2.11, 0.31, 0.068, 0.18)
      box(g, amber, a * 0.61, 0.79, 2.145, 0.072, 0.176, 0.06)
    }
    box(g, body, 0, 1.014, 1.73, 1.77, 0.135, 0.76, 0.055)
    box(g, rubber, 0, 0.425, 2.104, 1.94, 0.144, 0.125, 0.045)
    box(g, steel, 0, 0.948, 2.129, 1.77, 0.051, 0.083)
    box(g, red, 0, 1.506, 1.624, 0.61, 0.046, 0.05)
    box(g, steel, 0, 1.57, 1.603, 1.89, 0.084, 0.285)
    box(g, glass, 0, 1.25, 1.602, 1.59, 0.393, 0.035)
  }
  const wipers: T.Mesh[] = []
  if (detail) {
    bake(g)
    // Combine both wheels on the axle. Their rotation is always identical.
    for (const joint of wheels) {
      const tire = tinted(joint)
      mesh(joint, tire, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.47 }))
    }
    for (const o of g.children) {
      if (o instanceof T.Mesh)
        o.castShadow = o.material === body || o.material === glass || (boat && o.material === rubber)
    }
    reflectPart(root)
    coat(g)
    if (car) frontFinish(body)
    const tag = basic(0xffe8be, 1.32)
    tag.map = painted(256, 64, (c) => {
      c.fillStyle = '#fcda9d'
      c.fillRect(0, 0, 256, 64)
      c.fillStyle = '#14202c'
      c.textAlign = 'center'
      c.font = 'bold 46px Arial'
      c.fillText('MP 07 ' + (boat ? 'SEA' : auto ? 'CAB' : 'RLY'), 128, 49, 238)
    })
    mesh(root, new T.PlaneGeometry(0.58, 0.147), tag, 0, 0.64, L / 2 + 0.043)
    for (const s of [-1, 1]) {
      glow(root, s * 0.65, 0.78, L / 2 + 0.08, 0xff210a, 1.26, 0.66, 0.81).layers.enable(1)
      glow(root, s * 0.63, 0.78, -L / 2 - 0.09, 0xc2edff, 1.78, 1.04, 0.61).layers.enable(1)
      if (!boat)
        for (const sign of [-1, 1]) {
          const w = box(
            root,
            rubber,
            s * 0.41,
            1.229,
            sign * L * (auto ? 0.49 : 0.353) + (car ? 0.16 : 0),
            0.51,
            0.026,
            0.039,
          )
          w.material = surface(0x111720)
          wipers.push(w)
        }
    }
    if (car) {
      box(root, white, 0, 1.58, -0.2, 0.89, 0.061, 0.144)
      box(root, amber, 0, 1.62, -0.2, 0.48, 0.051, 0.14)
    }
  }
  return { root, g, wipers, wheels, red }
}
function crowd(scene: T.Scene, rides: ReturnType<typeof vehicle>[], traffic: Traffic, sources: Source[], feet: [number, number, number, number, number][]) {
  const r = random(123),
    data = Array.from({ length: 150 }, () => [r(), r(), r(), r()])
  const waiters=[[16.58,-52.05,1,1.73],[18.68,-52.62,2,-1.31],[30.12,3.05,3,-1.03],
      [29.86,-44.7,0,1.06],[18.35,-41.1,4,2.82],[30.16,-9.14,1,-2.73],
      [18.1,-8.93,3,1.32],[30.1,-54.29,4,-.81]]
  const count = () => traffic.count === 60 ? 150 : traffic.count === 45 ? 100 : 55
  const nearby = new Map<number, Solid>()
  function path(i: number, lane: number, z0: number, t: number) {
    const [u, v] = data[i], dir = i % 2 ? 1 : -1
    const progress = Math.floor(i/10) * (206/15) + u*5 + (i%10)*7.19
    const z = z0 + ((progress + dir*t*1.32 - z0 + 30000) % 206) - 103
    const stairs = lane === 24 && dir < 0 ? clamp((10 - Math.abs(z)) / 3, 0, 1) * 1.79 : 0
    const pass = lane === 24 && dir > 0 ? clamp((5-Math.abs(z+5))/2,0,1) : 0
    const x = lane + dir * (5.27 + v * .18 - stairs + pass*.73)
    return { x, z }
  }
  // Contact positions are determined before movement. The camera, model LOD
  // and asynchronous character loads cannot affect who stands in the way.
  function walk(t: number, p: T.Vector3, ride: number, yaw: number, solids: Solid[]) {
    nearby.clear()
    const lane = Math.round((p.x - 24)/48)*48 + 24
    if (Math.abs(p.x-lane) > 19) return
    const body = { w:.27, l:.27, high:1.8 }
    const obstacles = solids.filter(o => Math.abs(o.x-p.x)<o.w+14 && Math.abs(o.z-p.z)<o.l+14)
    obstacles.push({ ...bodies[ride], x:p.x, z:p.z, yaw:ride ? yaw : 0 })
    function place(i: number, x: number, z: number) {
      if (Math.abs(x-p.x)>12 || Math.abs(z-p.z)>12 || !Traffic.shown(x,z)) return
      const pos = new V(x,0,z)
      if (ride) {
        const c = Math.cos(yaw), s = Math.sin(yaw)
        const lateral = (x-p.x)*c - (z-p.z)*s
        const ahead = (x-p.x)*s + (z-p.z)*c
        const yieldBy = clamp((10-Math.abs(ahead))/6,0,1) *
          Math.max(0,bodies[ride].w+.77-Math.abs(lateral)) * (lateral<0 ? -1 : 1)
        pos.x += c*yieldBy
        pos.z -= s*yieldBy
      }
      if (!settle(pos, undefined, body, obstacles)) pos.set(x,0,z)
      nearby.set(i, { ...body, x:pos.x, z:pos.z })
    }
    for (let i=2, end=count(); i<end; i+=5) {
      const {x,z} = path(i,lane,p.z,t)
      place(i,x,z)
    }
    for (let i=0; i<waiters.length; i++) place(150+i,waiters[i][0],waiters[i][1])
  }
  const colors = [0xe78047, 0x0aa19e, 0xc53b46, 0xe7b929, 0x455481],
    dark = basic(0x151f30),
    skin = basic(0x995a42)
  function shape(umbrella: boolean) {
    const g = new T.Group()
    box(g, umbrella ? dark : basic(0x999ea3), 0, 0.96, 0, 0.41, 0.754, 0.296, 0.122)
    {
      for (let s of [-1, 1]) {
        box(g, dark, s * 0.103, 0.345, 0, 0.184, 0.75, 0.193, 0.081)
        box(g, skin, s * 0.232, 1.1, 0, 0.132, 0.56, 0.157, 0.064)
      }
      const face = cyl(g, skin, 0, 1.492, 0.02, 0.143, 0.34, 0.139, 12)
      // Round the top of the existing pedestrian silhouette and taper the jaw.
      face.geometry = new T.CylinderGeometry(0.14, 0.132, 0.34, 12, 7)
      const head = face.geometry.attributes.position
      for (let i = 0; i < head.count; i++) {
        const a = head.getY(i) / 0.17
        const r = Math.sqrt(Math.max(0.046, 1 - 0.96 * a * a))
        head.setX(i, head.getX(i) * r)
        head.setZ(i, head.getZ(i) * r * 1.09)
      }
      face.geometry.computeVertexNormals()
      if (umbrella) cyl(g, skin, 0.23, 1.61, 0, 0.019, 1)
    }
    if (umbrella) {
      const canopy = cyl(g, basic(0xffffff), 0.125, 1.943, 0, 0.048, 0.35, 0.68, 16)
      canopy.geometry = new T.CylinderGeometry(0.038, 0.68, 0.35, 32, 6, true)
      const points = canopy.geometry.attributes.position
      for (let n = 0; n < points.count; n++) {
        const x = points.getX(n),
          z = points.getZ(n),
          u = Math.hypot(x, z) / 0.68
        points.setY(n, 0.18 - 0.285 * u ** 2 - 0.041 * Math.cos(8 * Math.atan2(x, z)) * u ** 3)
      }
      canopy.geometry.computeVertexNormals()
    }
    return tinted(g)
  }
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.57 })
  mat.onBeforeCompile = (s) => {
    s.uniforms.time = env.time
    s.vertexShader =
      'uniform float time; varying vec3 bodyP;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
  #include <begin_vertex>
  bodyP=position;
  float beat=sin(time*6.+instanceMatrix[3].x);
  transformed.z+=beat*sign(position.x)*max(0.,.73-position.y)*.42;
  if(position.y>1.69)transformed.y+=.012*sin(position.x*30.+position.z*17.);
  else if(position.y>.58)transformed.z+=.08*(position.y-.58);
 `,
      )
  }
  const prior = mat.onBeforeCompile
  mat.onBeforeCompile = (s, r) => {
    prior(s, r)
    s.fragmentShader =
      'varying vec3 bodyP;uniform float time;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    if(bodyP.y>1.69){
     float rib=fract(atan(bodyP.z,bodyP.x-.125)*1.27324+.5);
     diffuseColor.rgb*=.7+.3*smoothstep(.018,.068,abs(rib-.5));
    }else if(bodyP.y>1.344){
     diffuseColor.rgb=mix(vec3(.24,.108,.054),vec3(.009,.006,.008),smoothstep(1.44,1.485,bodyP.y-.62*bodyP.z));
    }else if(bodyP.y>.7){
     diffuseColor.rgb+=.034*vec3(.34,.47,.61);
     diffuseColor.rgb*=.89+.11*sin(bodyP.y*96.+bodyP.x*14.);
    }
    `,
      )
  }
  const make = (geo: T.BufferGeometry, count: number, material: T.Material = mat) => {
    const m = new T.InstancedMesh(geo, material, count)
    m.frustumCulled = false
    scene.add(m)
    return m
  }
  const distant = new T.MeshBasicMaterial({
    map: painted(64, 112, (c) => {
      c.fillStyle = '#191a24'
      c.fillRect(24, 26, 17, 67)
      c.fillRect(22, 86, 7, 26)
      c.fillRect(34, 86, 7, 26)
      c.fillStyle = '#cea286'
      c.beginPath()
      c.arc(32, 33, 8, 0, TAU)
      c.fill()
      c.fillStyle = 'white'
      c.beginPath()
      c.ellipse(32, 21, 31, 19, 0, Math.PI, TAU)
      c.fill()
    }),
    alphaTest: 0.36,
  })
  const line = { value: lineDecal() }
  const lanes = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.29, roughness: 0.23 })
  lanes.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      time: env.time,
      wet: damp,
      lineMap: line,
      slide: { value: atlas('raindrops_normal_512') },
      bead: { value: atlas('raindrops_mask_512') },
    })
    s.vertexShader =
      'attribute float axle;uniform float time;varying vec3 local;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
     #include <begin_vertex>
     if(axle!=0.){
      vec2 origin=vec2(.376,axle);
      // Rolled by the road, so that they stand still when the traffic does.
      float a=instanceMatrix[3].z*instanceMatrix[2].z*2.833;
      transformed.yz=origin+mat2(cos(a),sin(a),-sin(a),cos(a))*(position.yz-origin);
     }
     local=transformed;
    `,
      )
    s.fragmentShader =
      'uniform sampler2D slide,bead,lineMap;uniform float time,wet;varying vec3 local;\n' +
      s.fragmentShader
        .replace(
          '#include <normal_fragment_maps>',
          `
     #include <normal_fragment_maps>
     vec2 drops=vec2(local.x+local.z,local.y+time*.064)*1.42;
     float glass=step(.97,local.y);
     float mask=texture2D(bead,drops).r;
     normal=normalize(normal+vec3((texture2D(slide,drops).rg-.5)*mask*wet,0.));
     diffuseColor.rgb*=1.-.29*wet;
     roughnessFactor=.39-.19*wet-glass*.086;
    `,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `
      #include <emissivemap_fragment>
      if(abs(local.z)>3.98||local.y>1.96||(abs(local.x)>1.07&&local.y>1.)){
       vec2 back=vec2(abs(local.x),local.y);
       bool endPanel=abs(local.z)>3.98;
       float frame=endPanel?abs(local.x):mod(local.z+.61,1.22);
       if(local.y>1.04&&local.y<2.76){
        float bar=step(frame,.062)+step(local.y,1.41)+step(2.57,local.y);
        diffuseColor.rgb=mix(vec3(.015,.048,.066),vec3(.019,.025,.033),min(1.,bar));
        if(!endPanel&&bar<.5){
         float curtain=step(.88,frame);
         totalEmissiveRadiance+=vec3(.65,.34,.14)*(.30+.43*curtain)*smoothstep(1.46,2.54,local.y);
        }
        if(endPanel&&abs(local.x)<.88&&abs(local.y-2.29)<.193){
         vec2 stamp=vec2(sign(local.z)*local.x/1.76+.5,(local.y-2.29)/.386+.5);
         totalEmissiveRadiance=texture2D(lineMap,stamp).rgb*2.7;
         diffuseColor.rgb*=.05;
        }
        if(endPanel&&abs(local.x)<1.1&&local.y<1.41)diffuseColor.rgb=vec3(.34,.038,.009);
       }
      }
      // Bus livery, window seals and rear ventilation stay on the original traffic mesh.
      if(abs(local.z)>3.98 && abs(local.x)<1.23){
       float ax=abs(local.x);
       float panel=smoothstep(.95,.98,local.y)*(1.-smoothstep(1.035,1.06,local.y));
       float glassEdge=step(1.42,local.y)*step(local.y,2.12);
       vec3 strip=mix(vec3(.055,.015,.005),vec3(.81,.23,.016),step(.47,fract((ax+local.y)*6.)));
       diffuseColor.rgb=mix(diffuseColor.rgb,strip,panel);
       float grime=texture2D(slide,vec2(local.x*.43,local.y*.62+time*.018)).r;
       float slat=step(.37,fract(local.y*24.))*step(ax,.77)*step(.47,local.y)*step(local.y,.89);
       diffuseColor.rgb*=1.-.78*slat;
       diffuseColor.rgb+=glassEdge*(.014+.011*grime)*vec3(.33,.69,1.);
       if(ax<1.05&&local.y>1.43&&local.y<2.04){
        float shade=smoothstep(1.48,1.84,local.y)*step(.1,fract((local.x+1.1)*1.81));
        totalEmissiveRadiance+=vec3(.90,.39,.11)*shade*(.069+.18*grime);
       }
       if(abs(local.y-.69)<.082&&ax<.28){
        diffuseColor.rgb=vec3(.63,.37,.068);
        totalEmissiveRadiance+=vec3(.3,.155,.014)*step(.28,fract(local.x*18.));
       }
      }
      if(max(vColor.r,vColor.b)>1.2)totalEmissiveRadiance+=vColor.rgb;
    `,
        )
  }
  const walkers = [
      make(shape(true), 40),
      make(shape(false), 40),
      make(new T.PlaneGeometry(1.34, 2.21).translate(0, 1.105, 0), 150, distant),
    ],
    cars = [1, 2, 4, 1, 4].map((k) => make(tinted(vehicle(k, false).g, true), 60, lanes))
  // Each model has two instanced batches. Each car goes into just one of them.
  const farCars = cars.map(() => make(new T.BufferGeometry(), 60, lanes))
  const farTraffic = new Uint8Array(60)
  const { animate, select } = roadModels(rides, cars, farCars), people = pedestrians(scene)
  const visible=new T.Frustum(), clip=new T.Matrix4(), bound=new T.Sphere()
  function inView(x:number,y:number,z:number,r:number){
    bound.center.set(x,y,z)
    bound.radius=r
    return visible.intersectsSphere(bound)
  }
  const temp = new T.Object3D(),
    c = new T.Color()
  function put(m: T.InstancedMesh, x: number, y: number, z: number, a: number, color: number, lean = 0) {
    temp.position.set(x, y, z)
    temp.rotation.set(0, a, lean)
    temp.updateMatrix()
    m.setColorAt(m.count, c.setHex(color))
    m.setMatrixAt(m.count++, temp.matrix)
  }
  for (const o of cars) o.layers.enable(1)
  for (const o of [...cars, walkers[0], walkers[1]]) {
    o.castShadow = true
    o.receiveShadow = true
  }
  const batches = [...walkers, ...cars, ...farCars]
  function update(t: number, cam: T.Camera, wash: T.Vector4) {
    cam.updateMatrixWorld()
    visible.setFromProjectionMatrix(clip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
    select(cam.position)
    people.reset(cam.position)
    let close=0
    const q = session.active === 'High' ? 0 : session.active === 'Medium' ? 1 : 2
    const x0 = Math.round((cam.position.x - 24) / 48) * 48 + 24,
      z0 = cam.position.z
    for (const m of batches) m.count = 0
    // Keep people out of the traffic lane. Paths ramp up at the kerb edges.
    const limit=[40,26,15][q]
    for(const [j,[px,pz,kind,yaw]] of waiters.entries()){
      const {x,z} = nearby.get(150+j) ?? {x:px,z:pz}
      const d=Math.hypot(x-cam.position.x,z-z0)
      if(d>40||!inView(x,1.3,z,1.48)||close>=limit)continue
      const y = footHeight(x,z)
      if(people.show(j+150,kind,j===1||j===3||j===5,x,y,z,yaw,0,t,d,true)){
        close++
        feet.push([x,y+.004,z,0,0])
      } else put(walkers[1],x,y,z,yaw,colors[kind])
    }
    for (let i = 0, end = count(); i < end; i++) {
      const a = data[i][3], dir = i % 2 ? 1 : -1
      const lane = x0 + ((i % 5) - 2) * 48
      const {x,z} = nearby.get(i) ?? path(i,lane,z0,t)
      if (session.zone === 'helicopter' && lane === 24 && Math.abs(z - 53) < 10) continue
      const d=Math.hypot(cam.position.x-x,z0-z)
      if (x < -660 || x > 442 || Math.abs(z) > 752 || (x < -388 && Math.abs(z) < 484) ||
        d>99 || !inView(x,1,z,1.67)) continue
      const far = d>40 || close>=limit
      const y = footHeight(x,z)
      const angle=dir>0?0:Math.PI
      const lean=wash.w*Math.max(0,1-Math.hypot(wash.x-x,wash.y-z)/12)*.53
      const cover=i%4>=2
      if(!far){
        close++
        feet.push([x,y+.016,z,0,0])
        if(people.show(i,Math.floor(i/5)%5,cover,x,y,z,angle,lean,t,d))continue
      }
      put(walkers[far?2:cover?0:1],x,y,z,far?Math.atan2(cam.position.x-x,z0-z):angle,
          colors[Math.floor(a*5)],lean)
    }
    for (let i = 0; i < traffic.count; i++) {
      const { x, z, dir, kind: type } = traffic.at(i, t, cam.position.x, z0)
      // Close this approach all the way to the next district during rescue.
      if (session.zone === 'helicopter' && Math.abs(x - 24) < 6) continue
      if (!Traffic.shown(x, z)) continue
      const d = (x - cam.position.x) ** 2 + (z - cam.position.z) ** 2
      if(d>[113,99,85][q]**2)continue
      const y=-depth(x,z)*.32, yaw=dir>0?Math.PI:0
      // Cull traffic obstructing the chase camera as it passes within arm's reach.
      const [width,height,length]=fleet[type].size
      const clearanceX=Math.abs(x-cam.position.x)-width*.5
      const clearanceZ=Math.abs(z-z0)-length*.5
      if(cam.position.y<height+.55 && clearanceX<.55 && clearanceZ<1.38)continue
      if(d>54**2 && Math.abs(x-cam.position.x)>36 && cam.position.y<15)continue
      if (d<54**2&&cam.position.y<20)sources.push(lamps(type,x,y,z,yaw,d))
      if(!inView(x,y+1.44,z,type===2||type===4?4.2:2.88))continue
      const low = useLow(d + (cam.position.y-y)**2, !!farTraffic[i], 32, 21)
      farTraffic[i] = Number(low)
      const near = cars[type], far = farCars[type]
      const useFar = far.userData.upgraded && (low || !near.userData.upgraded)
      put(useFar ? far : near,x,y,z,yaw,0xffffff)
    }
    for (const m of batches) {
      m.visible = m.count > 0
      if (!m.visible) continue
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
  }
  return { update, animate, walk, nearby }
}
// The market slabs extend from 5.30 to 7.94 metres off the centre line.
function footHeight(x: number, z: number) {
  const block = Math.round(z / 48), u = Math.abs(x - 24)
  const ground = -depth(x, z)
  if (Math.abs(block) > 10 || u < 5.03 || u > 8) return ground
  const kerb = clamp((12.25 - Math.abs(z-block*48))/.53, 0, 1) * clamp((u-5.03)/.27, 0, 1)
  return ground + (.294-ground)*kerb
}
function depth(x: number, z: number) {
  return 0.15 + 0.77 * clamp((Math.abs(x) - 44) / 153, 0, 1) + 0.083 * Math.sin(z * 0.063)
}
export class Street {
  p = new V(22, 0, 7)
  speed = 0
  heading = 0
  ride = 0
  stride = 0
  walk = 0
  traffic = new Traffic()
  // Metres per second along the road, so that the drivers behind can follow.
  along = 0
  /** How hard the engine works, for its sound. */
  push = 0
  /** What is left of the boost, if it is on, and how far the rush of it has built up. */
  fuel = 1
  boosting = false
  rush = 0
  private spent = false
  /** The horn sounds for a moment after a tap and for as long as the key is down. */
  private blast = 0
  get horn() { return this.ride > 0 && (this.blast > 0 || input.keys.has('KeyH')) }
  private foot = 0
  scraping = false
  jolt = 0
  /** Seconds left to say why getting out was not possible. */
  refused = 0
  impactAt = 0
  // How much of its usual distance the camera has: to the side, and behind.
  room = { side: 1, back: 1 }
  avatar
  vehicles
  crowd
  debris
  spray
  tiers = 0
  district = new T.Scene()
  delivery = new Delivery(this.district)
  market
  props
  sources: Source[] = []
  feet: [number, number, number, number, number][] = []
  constructor(public world: World) {
    const scene = this.district
    world.scene.add(scene)
    const street = group(scene),
      gold = basic(0xffbf61, 2.13),
      steel = frontage('painted_metal', 0x52616e, 1.6, 0.52),
      ink = surface(0x101e35)
    this.avatar = streetAvatar(scene)
    this.vehicles = [1, 2, 3].map((i) => {
      const v = vehicle(i)
      v.root.position.set([24, 29, 29][i - 1], -0.09, [3, -5, -15][i - 1])
      scene.add(v.root)
      return v
    })
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 40; j++)
        box(
          street,
          steel,
          14.95 + i * 1.4,
          31.8 - i * 8 - j * 0.2,
          (i % 2 ? -1 : 1) * (7 - j * 0.36),
          1.45,
          0.22,
          0.4,
        )
      rod(
        street,
        ink,
        [14.3 + 1.4 * i, 32.8 - 8 * i, i % 2 ? -7 : 7],
        [14.3 + 1.4 * i, 24.8 - 8 * i, i % 2 ? 7 : -7],
        0.047,
      )
    }
    for (let i = 0; i < 4; i++) {
      const x = 14.95 + 1.4 * i,
        y = 32 - i * 8,
        z = i % 2 ? -7 : 7
      for (const edge of [-1, 1]) {
        const u = x + edge * 0.69
        rod(street, steel, [u, y - 0.25, z], [u, y - 8.25, -z], 0.105, undefined, 5)
        if (edge < 0) continue
        rod(street, ink, [u, y + 0.9, z], [u, y - 7.1, -z], 0.046)
        rod(street, steel, [u, y + 0.44, z], [u, y - 7.56, -z], 0.024)
        for (let n = 0; n <= 10; n++) {
          const v = y - 0.8 * n,
            w = z * (1 - n * 0.2)
          rod(street, ink, [u, v - 0.25, w], [u, v + 0.9, w], 0.035)
          if (n % 3 === 0) box(street, gold, u, v + 0.83, w, 0.082, 0.11, 0.082)
        }
      }
    }
    bake(street)
    const shops: Stall[] = []
    this.market = market(scene, shops)
    this.props = details(scene, shops)
    this.crowd = crowd(scene, this.vehicles, this.traffic, this.sources, this.feet)
    this.debris = new T.InstancedMesh(new T.BoxGeometry(0.38, 0.05, 0.18), surface(0x8a6547), 240)
    this.spray = new T.InstancedMesh(new T.PlaneGeometry(), new T.ShaderMaterial({
      blending:T.AdditiveBlending,transparent:true,depthWrite:false,
      vertexShader:`varying vec2 st;varying float alpha;
      void main(){
        vec4 centre=modelViewMatrix*instanceMatrix[3];
        st=uv;
        alpha=length(instanceMatrix[1].xyz);
        centre.xy+=position.xy*vec2(length(instanceMatrix[0].xyz),alpha);
        gl_Position=projectionMatrix*centre;
      }`,
      fragmentShader:`varying vec2 st;varying float alpha;
      void main(){
        float grain=.48+.52*fract(sin(dot(floor(st*36.),vec2(8.31,17.28)))*323.11);
        float mist=1.-smoothstep(.04,.5,length(st-.5));
        gl_FragColor=vec4(.42,.67,.87,mist*mist*grain*(.095+.37*(1.-smoothstep(.02,.24,alpha))));
      }`
    }), 220)
    scene.add(this.debris, this.spray)
    this.spray.frustumCulled = this.debris.frustumCulled = false
  }
  updateProfile() {
    this.avatar.root.removeFromParent()
    this.avatar.root.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.geometry.dispose()
        o.material.map?.dispose()
        o.material.dispose()
      }
    })
    this.avatar = streetAvatar(this.district)
    this.avatar.root.visible = false
  }
  enter(mode: string) {
    this.vehicles.forEach((v, j) => {
      v.root.position.set([24, 29, 29][j], -0.09, [3, -5, -15][j])
      v.root.rotation.set(0, 0, 0)
    })
    this.ride = 0
    this.speed = this.heading = this.along = 0
    this.crowd.nearby.clear()
    this.impactAt = this.jolt = this.stride = this.walk = 0
    this.scraping = false
    this.refused = this.rush = this.blast = this.foot = 0
    this.fuel = 1
    this.boosting = this.spent = false
    this.room.side = this.room.back = 1
    this.p.set(24, 0, 6.8)
    this.tiers = mode === 'stairs' ? 0.001 : 0
    if (this.tiers) this.p.set(14.94, 32, 7)
    this.world.pitch = -0.145
    this.world.yaw = 0
  }
  /** In the boat, too far into the flood to step out of it. */
  get deep() {
    return this.ride === 3 && this.p.x > floodEdge + 4
  }
  closest() {
    let nearest = -1, range = 5.1 ** 2
    this.vehicles.forEach((v, i) => {
      const d = v.root.position.distanceToSquared(this.p)
      if (d < range) {
        nearest = i
        range = d
      }
    })
    return nearest
  }
  action() {
    if (this.tiers) return
    if (this.ride) {
      // Step out on the right if there is room, then on the left, behind or in front.
      const solids = this.solids(0)
      for (const far of [2.26, 3, 3.8, 5])
        for (const turn of [-0.5, 0.5, 1, 0, -0.75, 0.75, -0.25, 0.25]) {
          const q = this.p.clone().addScaledVector(forward(this.heading + turn * Math.PI), far)
          if (settle(q, undefined, bodies[0], solids)?.length !== 0) continue
          this.world.yaw += this.heading
          this.p.copy(q)
          this.ride = 0
          this.speed = 0
          this.door()
          return
        }
      this.refused = 2.5
      return
    }
    const i = this.closest()
    if (i >= 0) {
      this.ride = i + 1
      this.p.copy(this.vehicles[i].root.position)
      this.heading = this.vehicles[i].root.rotation.y
      this.world.yaw = 0
      this.fuel = 1
      this.rush = 0
      this.door()
    }
  }
  private door() {
    const { audio } = this.world
    audio.play(210, 62, .16, .4, false, 0, .004)
    audio.play(1500, 190, .12, .42, true, .01, .003)
  }
  honk() {
    if (this.ride) this.blast = .2
  }
  /** The boost lasts four seconds and needs seven to fill up. Once it is empty, let go first. */
  private surge(gas: number, dt: number) {
    const want = input.shift && gas > 0 && !input.braking, was = this.boosting
    if (!want) this.spent = false
    this.boosting = want && !this.spent && this.fuel > 0
    if (this.boosting) {
      this.fuel = Math.max(0, this.fuel - dt / 4)
      this.spent = !this.fuel
      if (!was) this.world.audio.play(500, 5200, .7, .5, true, 0, .12)
    } else this.fuel = Math.min(1, this.fuel + dt / 7)
    this.rush += (+this.boosting - this.rush) * (1 - Math.exp(-dt * (this.boosting ? 4 : 2.2)))
  }
  updateSigns() {
    const p = this.world.camera.position
    this.district.visible = p.x < 1000 && p.z > -1150
    if (!this.district.visible) return
    this.market(p)
  }
  updateLife(t: number) {
    const w = this.world
    this.sources.length = this.feet.length = 0
    this.crowd.update(t, w.camera, w.sea.air)
    const p = w.camera.position
    for (const [i, v] of this.vehicles.entries()) {
      const q = v.root.position,
        a = v.root.rotation.y,
        d = p.distanceToSquared(q)
      if (d < 68 ** 2 && i !== 2)
        this.sources.push(lamps(i,q.x,q.y,q.z,a,d))
    }
    weather.ground.value = 1
    this.props(w.camera, this.sources, this.feet, input.torch ? this.p : undefined, this.heading)
    weather.carTops.value.forEach((v, i) => {
      const a = this.sources[i]
      if (!a) {
        v.y = -100
        return
      }
      const l = a.front ?? 2.18
      v.set(
        a.x + Math.sin(a.yaw) * l,
        a.roof ?? a.y+.77,
        a.z + Math.cos(a.yaw) * l,
        a.yaw,
      )
    })
    const o = new T.Object3D()
    this.debris.count = Math.floor(10 + 230 * clamp((Math.abs(p.x) - 30) / 110, 0, 1))
    for (let i = 0; i < this.debris.count; i++) {
      o.position.set(18 + ((i * 381) % 123) * 0.094, 0.032, ((i * 17 + t * 0.96) % 210) - 134)
      o.rotation.y = t * 0.32 + i
      o.updateMatrix()
      this.debris.setMatrixAt(i, o.matrix)
    }
    this.debris.instanceMatrix.needsUpdate = true
  }
  /** What is solid around the player: walls, parked vehicles and the traffic. */
  solids(ride = this.ride) {
    const { x, z } = this.p,
      list: Solid[] = [...around(x, z).walls]
    // Deep water starts at the eastern end of the market roads.
    if (ride !== 3) list.push({ x: floodEdge + 400, z, w: 400, l: 16, high: 1 })
    this.vehicles.forEach((v, i) => {
      const q = v.root.position
      if (i + 1 !== ride) list.push({ ...bodies[i + 1], x: q.x, z: q.z, yaw: v.root.rotation.y })
    })
    for (let i = 0; i < this.traffic.count; i++) {
      const car = this.traffic.at(i, this.world.t, x, z),
        [w, high, l] = fleet[car.kind].size
      if (Math.abs(car.x - x) < 20 && Math.abs(car.z - z) < 20 && Traffic.shown(car.x, car.z))
        list.push({ x: car.x, z: car.z, w: w / 2, l: l / 2, high, speed: car.dir * this.traffic.pace[i] })
    }
    if (!this.tiers) {
      this.crowd.walk(this.world.t, this.p, this.ride, this.heading, list)
      for (const person of this.crowd.nearby.values()) list.push(person)
    }
    return list
  }
  /** Drive the others on. They wait for the player and for anything left on the road. */
  drive(dt: number) {
    const obstacles: Obstacle[] = []
    const add = (ride: number, p: { x: number; z: number }, yaw: number, speed: number, room: number) => {
      const { w, l } = bodies[ride],
        sin = Math.sin(yaw),
        cos = Math.cos(yaw)
      if (!ride) return obstacles.push({ points: [[p.x, p.z]], r: w, speed, room })
      // Points closer together than the narrowest vehicle is wide, or it fits in between.
      const points = [-w, 0, w].flatMap((a) =>
        [-l, -l / 2, 0, l / 2, l].map((b) => [p.x + a * cos + b * sin, p.z - a * sin + b * cos] as [number, number]),
      )
      obstacles.push({ points, r: 0, speed, room })
    }
    this.vehicles.forEach((v, i) => {
      if (i + 1 !== this.ride) add(i + 1, v.root.position, v.root.rotation.y, 0, 1.6)
    })
    // Drivers stop far enough back to stay clear of the camera behind the player.
    if (this.tiers) {
      if (this.tiers > 3.6) add(0, { x: 21, z: 6 }, 0, 0, 1.6)
    } else add(this.ride, this.p, this.heading, this.along, this.ride ? 6.6 : 5.2)
    this.traffic.step(dt, this.world.t, this.p.x, this.p.z, obstacles, (distance, side, kind) =>
      this.world.audio.hoot(kind === 1 ? 'auto' : kind === 2 || kind === 4 ? 'bus' : 'car', distance, clamp(side / 13, -.8, .8)))
  }
  impact(speed: number, angle: number, side: number) {
    const w = this.world
    if (speed < 1.2 || w.t < this.impactAt) return
    this.impactAt = w.t + (angle > .75 ? .32 : .52)
    const level = Math.min(1, speed / 14), pan = clamp(side, -.9, .9)
    if (angle > .75) {
      w.audio.play(138, 37, .31, .42 * level, false, 0, .006, pan)
      w.audio.play(780, 80, .24, .72 * level, true, 0, .005, pan)
    } else w.audio.play(2700, 560, .54, .31 * level, true, 0, .05, pan)
    w.audio.play(3800, 350, .65, level * (.17 + depth(this.p.x, this.p.z) * .44), true, .055, .07, pan)
    this.jolt = level * angle * .045 * (pan < 0 ? -1 : 1)
  }
  /** Turn and roll the ridden vehicle, and answer which way it points. */
  steer(turn: number, dt: number, edge: number) {
    const p = this.p,
      body = bodies[this.ride],
      solids = this.solids(),
      was = this.heading,
      steps = Math.max(1, Math.ceil((Math.abs(this.speed) * dt) / 0.4)),
      hits: Hit[] = []
    this.heading += turn
    const dir = forward(this.heading),
      sign = Math.sign(this.speed)
    for (let n = 0; n < steps; n++) {
      const from = p.clone(),
        before = n ? this.heading : was
      const touched = advance(p, dir.clone().multiplyScalar((this.speed * dt) / steps), body, solids, this.heading, before)
      if (touched && Math.abs(p.z) < 764 && Math.abs(p.x) < edge) {
        hits.push(...touched)
        continue
      }
      // Wedged in, or at the end of the map.
      p.copy(from)
      this.heading = before
      this.impact(Math.abs(this.speed), 1, 0)
      this.speed *= -0.28
      return forward(this.heading)
    }
    let square = 0, side = 0,
      pace = 0
    for (const hit of hits) {
      const c = -(dir.x * hit.x + dir.z * hit.z) * sign
      if (c <= square) continue
      side = hit.x * dir.z - hit.z * dir.x
      square = c
      pace = Math.max(0, (hit.with.speed ?? 0) * dir.z * sign)
    }
    const v = Math.abs(this.speed)
    if (square > .05) this.impact(v - pace, square, side)
    if (square > 0.75) {
      // Straight into it: bounce back, less so if it was driving the same way.
      if (v > pace) this.speed = sign * (pace - 0.28 * (v - pace))
      if (Math.abs(this.speed) < 0.3) this.speed = 0
    } else if (square > 0.05) {
      // At an angle: lose speed once and then scrape along.
      this.speed *= this.scraping ? Math.exp(-3 * square * dt) : 1 - square * square
    }
    this.scraping = square > 0.05
    return dir
  }
  tick(dt: number) {
    const w = this.world,
      p = this.p,
      t = w.t,
      cam = w.camera
    if (!this.ride && !this.tiers) w.yaw -= input.steering * dt * 1.8
    const gas = clamp(this.ride ? input.throttle : input.forward, -1, 1),
      turn = clamp(-(this.ride ? input.turn : input.manualTurn), -1, 1)
    const depthHere = depth(p.x, p.z),
      sea = w.sea,
      x0 = p.x, z0 = p.z
    const { mode, take } = w.studio
    this.traffic.fixed = mode === 'idle' ? 0 : (take.cars ??= this.traffic.count)
    if (!views.still) this.drive(dt)
    sea.motion.set(0, 0, 0, 0)
    this.spray.visible = false
    if (this.tiers) {
      this.tiers = clamp(this.tiers + dt * gas * 0.26, 0.001, 4)
      const lane = Math.min(3, Math.floor(this.tiers)),
        f = this.tiers - lane
      p.set(14.95 + lane * 1.4, 32 - 8 * this.tiers, (lane % 2 ? -1 : 1) * (7 - 14 * f))
      this.heading = lane % 2 ? Math.PI : 0
      w.yaw = this.heading
      if (this.tiers === 4) {
        this.tiers = 0
        p.set(21, 0, 6)
        w.yaw = 0
      }
    } else if (this.ride) {
      const v = this.vehicles[this.ride - 1],
        boat = this.ride === 3
      this.surge(gas, dt)
      const top = (boat ? 10 + depthHere * 16 : (this.ride === 2 ? 12 : 19) * (1 - depthHere * 0.72)) *
        (1 + (boat ? .4 : .6) * this.rush)
      this.speed += (gas * top * (gas < 0 ? 0.48 : 1) - this.speed) *
        (1 - Math.exp(-dt * (input.braking ? 9 : 1.41 + .6 * this.rush)))
      this.push = input.braking ? 0 : Math.abs(gas)
      const dir = this.steer(turn * dt * 1.55 * clamp(this.speed / 5, -1, 1), dt, boat ? 645 : 440)
      p.y = boat ? -0.24 + Math.sin(t * 2.6) * 0.072 : -depthHere * 0.64
      v.root.position.copy(p)
      v.root.rotation.set(
        boat ? 0.031 * Math.sin(t * 3) : 0,
        this.heading,
        -turn * this.speed * 0.003,
        'YXZ',
      )
      for (const wheel of v.wheels) wheel.rotation.x -= (this.speed * dt) / 0.353
      v.red.color.setHex(0xff1706).multiplyScalar(input.braking || gas * this.speed < 0 ? 7 : 2.8)
      v.wipers.forEach((o) => (o.rotation.z = 0.97 * Math.sin(t * 6.4) + 1.55))
      const strength = Math.min(1, Math.abs(this.speed) / 8)
      sea.motion.set(p.x, p.z, strength, 1)
      sea.axis.set(dir.x, dir.z)
      this.spray.visible = strength > 0.05
      const o = new T.Object3D()
      for (let j = 0; j < 220; j++) {
        const f = (t * (2.6 + (j%3)*.31) + j * 0.127) % 1
        const side = j%2 ? 1 : -1
        const start = this.ride===2?.65:.918
        const mist = j%3!==0
        const spin = (j%13)/13
        o.position.set(
          side*(start+f*(.43+spin)*strength),
          .021+f*(1-f)*(.29+spin*.93)*strength,
          (j%4<2?-1.2:1.32)+f*(1.42+spin*2.4)*Math.sign(this.speed)
        )
        const size=(mist?.18+.61*f:.024+.037*spin)*strength
        o.scale.set(size*1.31,size,1)
        o.updateMatrix()
        this.spray.setMatrixAt(j, o.matrix)
      }
      this.spray.position.set(p.x, 0, p.z)
      this.spray.rotation.y = this.heading
      this.spray.instanceMatrix.needsUpdate = true
    } else {
      this.heading = w.yaw
      const v = new V(-turn, 0, -gas)
        .applyAxisAngle(new V(0, 1, 0), w.yaw)
        .clampLength(0, 1)
        .multiplyScalar(dt * (input.sprint ? 8 : 4.4) * (1 - 0.46 * depthHere))
      advance(p, v, bodies[0], this.solids())
      p.x = clamp(p.x, -715, 447)
      p.z = clamp(p.z, -760, 760)
      p.y = footHeight(p.x,p.z)
    }
    this.along = dt > 0 ? (p.z - z0) / dt : 0
    this.avatar.root.position.copy(p)
    this.avatar.root.rotation.y = this.heading
    this.avatar.torso.rotation.x = -.154 - .13*Math.abs(gas) + .015*Math.sin(t*3.2)
    const moving = !this.ride && dt > 0 ? Math.min(1, Math.hypot(p.x-x0, p.z-z0) / (dt * 3)) : 0
    this.stride += (moving - this.stride) * (1 - Math.exp(-18 * dt))
    this.walk += moving * dt * 10
    const foot = Math.floor(this.walk / Math.PI)
    if (foot !== this.foot && moving > .3) w.bustle?.step(foot % 2 === 0, input.sprint, depthHere, this.tiers > 0)
    this.foot = foot
    this.avatar.legs.forEach((leg, i) => (leg.rotation.x = Math.sin(this.walk) * this.stride * 0.47 * (i ? 1 : -1)))
    this.crowd.animate(this.ride, this.speed*dt, !!input.braking || gas*this.speed<0)
    const yaw = this.ride ? this.heading + w.yaw : w.yaw
    cam.rotation.set(w.pitch, yaw, 0, 'YXZ')
    this.blast = Math.max(0, this.blast - dt)
    if (!this.ride) this.rush = 0
    if (this.rush > .002) {
      // Boosting widens the view. Less so for those who turned the camera shake down.
      cam.fov += 13 * this.rush * Math.min(1, session.shake * 1.6)
      cam.updateProjectionMatrix()
    }
    // Over the shoulder and then back, as far as the walls allow. It comes closer at
    // once and moves away again gently.
    const walls = around(p.x, p.z).views
    cam.position.set(p.x, p.y + (this.ride ? 1.96 : 1.52), p.z)
    for (const [key, way] of [
      ['side', new V(this.ride ? 0 : 0.64, 0.21, 0)],
      ['back', new V(0, 0, this.ride ? 7.2 : 3.9)],
    ] as const) {
      const free = reach(cam.position, way.applyQuaternion(cam.quaternion), walls),
        room = this.room[key],
        next = free < room ? free : room + (free - room) * (1 - Math.exp(-dt * 5))
      this.room[key] = next > 0.999 ? 1 : next
      cam.position.addScaledVector(way, this.room[key])
    }
    // Pulled in over a vehicle it stays above the roof, and it never enters the avatar.
    const behind = Math.hypot(cam.position.x - p.x, cam.position.z - p.z),
      { l, high } = bodies[this.ride],
      roof = this.ride ? (p.y + high + 0.25) * (1 - clamp((behind - l - 0.2) / 0.8, 0, 1)) : 0
    cam.position.y = Math.max(0.62, roof, cam.position.y)
    this.avatar.root.visible =
      !this.ride && (w.studio.external || cam.position.distanceTo(new V(p.x, p.y + 1.4, p.z)) > 0.95)
    if (this.tiers) {
      this.avatar.root.visible = true
      cam.position.copy(p).add(new V(4.7, 2.8, 3.5))
      cam.lookAt(p.x, p.y + 0.83, p.z)
    }
    this.jolt *= Math.exp(-dt * 10)
    if (this.ride && Math.abs(this.jolt) > .0001) {
      cam.rotateZ(session.shake * this.jolt * Math.cos(t * 72))
      cam.rotateX(session.shake * this.jolt * Math.sin(t * 55))
    }
    if (!this.tiers && !w.studio.open) this.delivery.update(p, this.ride, w.audio, dt)
    const nearest = this.closest(),
      prompt = this.tiers
        ? 'W   Descend to the street'
        : this.ride
          ? 'W   Drive    ·    S   Reverse    ·    A / D   Steer    ·    Shift   Boost    ·    Space   Brake    ·    H   Horn' + (this.deep ? '' : '    ·    F   Exit')
          : nearest >= 0
            ? 'F   Enter ' + roadNames[nearest + 1]
            : this.delivery.complete ? 'Mission complete · Free roam' : 'Follow the gold marker'
    this.refused = Math.max(0, this.refused - dt)
    w.info(
      district(p.x, p.z),
      this.tiers ? Math.ceil(p.y) + ' M ABOVE STREET' : roadNames[this.ride].toUpperCase() +
        '   /   ' +
        (this.ride ? Math.round(Math.abs(this.speed) * 3.6) + ' KM/H   ·   ' : '') +
        Math.round(depthHere * 100) +
        ' CM WATER',
      this.refused > 0 ? (this.deep ? 'The water is too deep to get out here' : 'No room to get out here') :
      p.x > floodEdge - 6 && this.ride !== 3 ? 'Deep flood · Rescue boat required' :
      prompt + (this.tiers || this.ride ? '' : '    ·    W / S   Forward / back    ·    A / D   Left / right    ·    Shift   Run') + '    ·    /   Controls',
    )
  }
}
