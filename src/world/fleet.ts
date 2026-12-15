import * as T from 'three'
import { atlas, damp } from '../assets'
import { painted } from '../art'
import { env } from '../city'
import { session } from '../profile'
import { lineDecal } from './finish'
import { streamLevels, useLow } from './models'
import type { Source } from './props'

// Local forward is -Z. Lamp and axle positions measured from orthographic views
// of each model in metres. The SUV and auto use the same controls as before.
export const fleet = [
  {
    id: 'car_01',
    size: [2.05, 1.72, 4.36],
    axles: [-1.31, 1.33, .38],
    head: [.685, .896, 2.115],
    tail: [.72, 1.11, 2.108],
  },
  {
    id: 'auto_rickshaw',
    size: [1.56, 1.94, 2.75],
    axles: [-1.11, .91, .234],
    head: [.465, .93, 1.12],
    tail: [.55, .7, 1.38],
  },
  {
    id: 'bus',
    size: [2.54, 3.41, 6.55],
    axles: [-1.79, 1.51, .436],
    head: [.836, .98, 3.26],
    tail: [1.015, .93, 3.28],
  },
  {
    id: 'car_02',
    size: [1.96, 1.5, 4.09],
    axles: [-1.24, 1.36, .325],
    head: [.696, .744, 1.971],
    tail: [.63, .865, 2.04],
  },
  {
    id: 'truck',
    size: [2.32, 3.06, 5.87],
    axles: [-1.934, 1.4, .405],
    head: [.8, .897, 2.919],
    tail: [.846, .731, 2.932],
  },
]
type Ride = { root: T.Group; wheels: T.Group[]; wipers: T.Mesh[]; red: T.MeshBasicMaterial }
export function lamps(i: number, x: number, y: number, z: number, yaw: number, d: number): Source {
  const spec = fleet[i], [kind, h, front] = spec.head
  return {
    x: x - Math.sin(yaw) * front,
    y: y + h,
    z: z - Math.cos(yaw) * front,
    yaw,
    kind,
    d,
    tail: spec.tail[0],
    tailY: y + spec.tail[1],
    length: front + spec.tail[2],
    roof: y + spec.size[1] * [.939, .979, .89, .971, .977][i],
    front,
  }
}

// Split the rotating part along the tyre at the triangle level. Vertices shared
// with the body get independent copies, keeping the wheel arches rigid.
function chassis(src: T.BufferGeometry, i: number) {
  const g = src.clone()
  if (i !== 4) g.rotateY(Math.PI)
  g.computeBoundingBox()
  const bounds = g.boundingBox!,
    extent = bounds.getSize(new T.Vector3()),
    center = bounds.getCenter(new T.Vector3())
  const { size: [w, h, l], axles: [front, rear, r] } = fleet[i]
  g.translate(-center.x, -bounds.min.y, -center.z)
  g.scale(w / extent.x, h / extent.y, l / extent.z)
  const idx = g.getIndex()!, pos = g.attributes.position, offset = pos.count
  const bind = new Map<number, number>(),
    order: number[] = [],
    pivot: number[] = [],
    indices: number[] = []
  for (let n = 0; n < idx.count; n += 3) {
    let x = 0, y = 0, z = 0
    for (let a = 0; a < 3; a++) {
      const k = idx.getX(n + a)
      x += pos.getX(k) / 3
      y += pos.getY(k) / 3
      z += pos.getZ(k) / 3
    }
    const axle = z < 0 ? front : rear
    const tire = (i === 1 && z < 0 ? Math.abs(x) < .12 : Math.abs(x) > w * .27) &&
      Math.hypot(z - axle, y - r) < r * (i === 1 ? .94 : 1.004)
    for (let a = 0; a < 3; a++) {
      const k = idx.getX(n + a), key = tire ? k + offset : k
      if (!bind.has(key)) {
        bind.set(key, order.length)
        order.push(k)
        pivot.push(tire ? axle : 0)
      }
      indices.push(bind.get(key)!)
    }
  }
  const geo = new T.BufferGeometry()
  for (const name of ['position', 'normal', 'uv']) {
    const attr = g.getAttribute(name),
      stride = attr.itemSize,
      values = new Float32Array(order.length * stride)
    order.forEach((v, k) => {
      for (let n = 0; n < stride; n++) values[k * stride + n] = attr.getComponent(v, n)
    })
    geo.setAttribute(name, new T.BufferAttribute(values, stride))
  }
  geo.setAttribute('hub', new T.Float32BufferAttribute(pivot, 1))
  geo.setIndex(indices)
  g.dispose()
  return geo
}

function plate(text: string) {
  return painted(512, 128, (c) => {
    c.fillStyle = '#f4c954'
    c.fillRect(0, 0, 512, 128)
    c.strokeStyle = '#1b2230'
    c.lineWidth = 8
    c.strokeRect(7, 7, 498, 114)
    c.font = 'bold 80px Arial'
    c.textAlign = 'center'
    c.fillStyle = '#0d1928'
    c.fillText(text, 256, 93, 452)
  })
}
function rescueMark() {
  return painted(1024, 192, (c) => {
    c.fillStyle = '#14272c'
    c.fillRect(0, 0, 1024, 192)
    for (let side = 0; side < 2; side++) {
      c.save()
      if (side) {
        c.translate(1024, 0)
        c.scale(-1, 1)
      }
      for (let n = -1; n <= 3; n++) {
        c.fillStyle = n % 2 ? '#ffc24d' : '#e85917'
        const x = n * 89
        c.beginPath()
        c.moveTo(x, 0)
        c.lineTo(x + 89, 0)
        c.lineTo(x - 39, 192)
        c.lineTo(x - 128, 192)
        c.fill()
      }
      c.restore()
    }
    c.fillStyle = '#102535'
    c.fillRect(284, 0, 456, 192)
    c.textAlign = 'center'
    c.fillStyle = '#fffade'
    c.font = '900 92px Arial'
    c.fillText('RESCUE', 512, 125, 402)
    c.fillStyle = '#fdba42'
    c.fillRect(296, 151, 430, 8)
  })
}
const finish = `
uniform sampler2D beads,droplet,route,tag,insignia;
uniform float clockTime,wet,brakes,model;
uniform vec3 head,tail,dims;
varying vec3 panel;
float rectLens(vec2 d,vec2 h,float roundness){
 vec2 delta=abs(d)-h+roundness;
 return 1.-smoothstep(-.006,.006,length(max(delta,0.))+min(0.,max(delta.x,delta.y))-roundness);
}
`
const paint = `
  vec3 q=panel;
  float ax=abs(q.x), y=q.y, z=q.z;
  bool rear=z>dims.z*.434;
  bool front=z<-dims.z*.39;
  bool side=ax>dims.x*.35;
  vec2 surfaceP=vec2(side?z:q.x,y);
  vec3 albedo=diffuseColor.rgb;
  float glass=0.;
  float flip=sign(z);
  vec2 d=vec2(ax,y)-head.xy;
  vec2 back=vec2(ax,y)-tail.xy;
  float lowbeam=0.,tailLight=0.,amber=0.;
  float numberY=.626;
  bool suv=model<.5;
  bool compact=model>2.5&&model<3.5;
  if(suv || compact){
    float blue=smoothstep(.009,.063,albedo.b-albedo.r);
    glass=smoothstep(.56,.64,y/dims.y)*(1.-smoothstep(.884,.961,y/dims.y))*(1.-blue);
    if(suv){
      if(length(vec2(abs(z)-1.32,y-.38))<.368)blue=0.;
      // Metallic teal rescue paint, blacked-out badge and reflective side tape.
      diffuseColor.rgb=mix(albedo,vec3(.011,.227,.265)*(.59+albedo.b*2.8),blue);
      if(front&&y>.927&&y<1.18){
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.011,.14,.155),1.-smoothstep(.14,.29,ax));
      }
      if(front&&ax<.405&&y>.666&&y<.916){
        float grille=rectLens(vec2(q.x,y-.793),vec2(.385,.108),.058);
        float meshStep=step(.79,fract(y*46.))*step(.17,fract((q.x+y)*54.));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.006,.011,.015)+vec3(.052,.077,.087)*meshStep,grille);
      }
      if(front&&abs(y-.475)<.011&&abs(ax-.646)<.071)
        totalEmissiveRadiance+=vec3(.78,.74,.61);
      // Rescue insignia follows each body panel, including the rear hatch.
      if((rear&&y>.796&&y<.993&&ax<.56)||(side&&abs(z)<.575&&y>.74&&y<.94)){
        float u=rear?q.x/1.12:-sign(q.x)*z/1.15;
        float v=rear?(y-.796)/.197:(y-.74)/.2;
        vec3 mark=texture2D(insignia,vec2(u+.5,v)).rgb;
        diffuseColor.rgb=mark;
        totalEmissiveRadiance+=mark*.46;
        metalnessFactor=.035;
      }
      if(side&&abs(z)<.92&&y<.74){
        float stripe=rectLens(vec2(z,y-.673-z*.029),vec2(.922,.020),.01);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.97,.45,.052),stripe);
        totalEmissiveRadiance+=stripe*vec3(.31,.101,.009);
      }
    }
    if(front){
      vec2 lens=d-vec2(0.,(ax-head.x)*.19);
      float brow=rectLens(lens-vec2(-.059,.042),vec2(.218,.008),.006);
      float lamp=rectLens(lens,vec2(.152,.045),.03);
      diffuseColor.rgb*=1.-.84*lamp;
      lowbeam=brow*.71+lamp*(.09+.59*step(.27,fract(lens.x*19.))*(1.-smoothstep(.018,.031,abs(lens.y))));
      lowbeam+=1.-smoothstep(.019,.042,length(lens-vec2(.075,0.)));
      amber=rectLens(lens-vec2(.149,-.003),vec2(.015,.041),.01);
    }
    if(rear){
      float run=rectLens(back,vec2(.173,.047),.026);
      tailLight=run+.67*rectLens(back-vec2(0.,.069),vec2(.155,.009),.008);
      if(suv){
        tailLight+=.27*rectLens(vec2(q.x,y-1.143),vec2(.715,.009),.005);
        tailLight+=.68*rectLens(vec2(q.x,y-1.506),vec2(.265,.016),.009);
      }
      amber=rectLens(back-vec2(.098,-.082),vec2(.053,.013),.01);
    }
    if(suv && (z<-1.14||z>1.42)&&ax<.79&&y>1.04&&y<1.56){
      float angle=1.02*sin(clockTime*6.4);
      vec2 blade=vec2(q.x+.12,y-1.025);
      float reach=length(blade);
      float wiper=atan(blade.x,blade.y);
      float trail=step(abs(wiper),1.03)*step(reach,.55)*step(.12,reach);
      glass*=1.-.81*trail;
      diffuseColor.rgb*=1.-.88*trail*(1.-smoothstep(.014,.032,abs(wiper-angle)));
    }
  } else if(model<1.5) {
    numberY=.616;
    glass=z<-.47?rectLens(vec2(q.x,y-1.49),vec2(.55,.274),.088):0.;
    diffuseColor.rgb=mix(albedo,vec3(.027,.076,.083),glass*.975);
    if(z<-.74)lowbeam=1.-smoothstep(.082,.102,length(d));
    if(rear){
      tailLight=rectLens(back,vec2(.075,.094),.027);
      amber=rectLens(back-vec2(0.,.132),vec2(.072,.023),.012);
      if(y>.46&&y<.505)diffuseColor.rgb=vec3(.96,.47,.014);
    }
  } else if(model<2.5){
    numberY=.627;
    if(front)lowbeam=1.-smoothstep(.067,.092,length(d));
    if(rear){
      tailLight=rectLens(back,vec2(.069,.115),.022);
      amber=rectLens(back-vec2(0.,.168),vec2(.066,.027),.012);
      float vent=rectLens(vec2(q.x,y-.959),vec2(.66,.178),.016)*step(.36,fract(y*20.));
      diffuseColor.rgb*=1.-.84*vent;
      if(ax>.86&&y<2.15&&y>1.875)tailLight+=.33*rectLens(vec2(ax-.937,y-2.),vec2(.102,.039),.025);
    }
    // Through-lit passenger windows with warm curtains and dark mullions.
    bool windowRow=y>1.605 && y<2.34;
    if(windowRow&&side&&abs(z)<3.04){
      float pane=fract((z+3.)/1.015);
      float light=smoothstep(.037,.094,pane)*(1.-smoothstep(.896,.949,pane));
      glass=light;
      diffuseColor.rgb*=.41;
      float shade=smoothstep(1.67,2.17,y+.062*sin(z*9.))*(.55+.45*step(.31,pane));
      totalEmissiveRadiance+=vec3(1.,.49,.18)*light*(.048+.72*shade);
    }
    if((front||rear)&&ax<.962&&windowRow){
      glass=1.;
      diffuseColor.rgb=vec3(.006,.028,.036);
      if(rear&&ax<.68)totalEmissiveRadiance+=vec3(.34,.146,.058)*smoothstep(1.72,2.38,y);
    }
    if((rear||front)&&ax<.813&&abs(y-2.51)<.166){
      diffuseColor.rgb=vec3(.002);
      totalEmissiveRadiance=texture2D(route,vec2(flip*q.x/1.626+.5,(y-2.51)/.332+.5)).rgb*2.58;
    }
    if(rear && ax>.1&&y>1.23&&y<1.335)diffuseColor.rgb=mix(vec3(.83,.084,.004),vec3(1.,.62,.064),step(.54,fract((y+ax)*6.)));
  } else {
    glass=float(z<-1.39&&y>1.52&&y<2.11);
    if(front)lowbeam=rectLens(d,vec2(.123,.067),.031);
    if(rear)tailLight=rectLens(back,vec2(.134,.071),.014);
    if(side&&z>-.95&&y>1.17&&y<1.42)
     diffuseColor.rgb=mix(vec3(.016,.135,.225),vec3(.925,.41,.013),step(.83,fract((z+y)*1.36)));
  }
  if((rear||front)&&abs(z)>.455*dims.z&&ax<.268&&abs(y-numberY)<.067){
    vec3 ink=texture2D(tag,vec2(flip*q.x/.536+.5,(y-numberY)/.134+.5)).rgb;
    diffuseColor.rgb=ink;
    totalEmissiveRadiance+=ink*.38;
  }
  roughnessFactor=clamp(roughnessFactor*.68+.112-wet*.131-glass*.09,.092,.55);
  metalnessFactor=mix(min(.62,metalnessFactor+.17),.58,glass);
  vec2 drops=surfaceP*1.41+vec2(0.,clockTime*(.027+glass*.12));
  float bead=texture2D(beads,drops).r;
  normal=normalize(normal+vec3((texture2D(droplet,drops).rg-.5)*bead*wet*(.42+glass*1.45),0.));
  diffuseColor.rgb*=1.-.18*wet;
  // Shop strips and overhead lamp glints slide across wet curved bodywork.
  vec3 ray=reflect(-normalize(vViewPosition),normal);
  vec3 shine=(vec4(ray,0.)*viewMatrix).xyz;
  float grazing=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
  float awning=exp(-abs(shine.y-.17)*24.)*smoothstep(.32,.86,abs(shine.x));
  vec3 neon=mix(vec3(.86,.31,.073),vec3(.106,.475,.81),smoothstep(-.7,.7,shine.x));
  totalEmissiveRadiance+=(awning*.4+grazing*.145)*neon*(.31+wet*.6+glass*.45);
  totalEmissiveRadiance+=bead*glass*wet*vec3(.06,.11,.17);
  if(model<1.5 && !suv && z<-.47 && y>1.082&&y<1.76){
    float edge=1.-smoothstep(.45,.58,ax);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.009,.024,.033),edge*.7);
  }
  if(model>1.5&&model<2.5&&rear&&abs(y-1.93)<.38){
    float pillar=step(.966,fract((q.x+.678)*2.23));
    totalEmissiveRadiance*=1.-pillar*.94;
  }
  totalEmissiveRadiance+=vec3(3.2,4.31,5.2)*lowbeam+vec3(1.,.021,.006)*tailLight*brakes+vec3(2.,.59,.03)*amber;
`
export function roadModels(rides: Ride[], batches: T.InstancedMesh[], distant: T.InstancedMesh[]) {
  const route = lineDecal(), insignia = rescueMark()
  const wheel = { value: 0 }, auto = { value: 0 }
  const brake = [{ value: 2.8 }, { value: 2.8 }]
  const tags = ['MP 07 RLY', 'MP 07 CAB', 'MP 07 032', 'MP 07 582', 'MP 07 612'].map(plate)
  const bodies = rides.slice(0, 2).map(() => ({
    near: undefined as T.Mesh | undefined,
    far: undefined as T.Mesh | undefined,
    low: false,
  }))
  const prepare = streamLevels((low, load) => {
    for (const [i, spec] of fleet.entries()) {
      load('vehicles/' + (low ? 'low/' : '') + spec.id, (file) => {
        const src = file.scene.getObjectByProperty('isMesh', true) as T.Mesh<
          T.BufferGeometry,
          T.MeshStandardMaterial
        >
        const geo = chassis(src.geometry, i)
        const tag = tags[i]
        const name = 'vehicles/' + (low ? 'low/' : '') + spec.id
        const main = i < 2
        const m = src.material
        if (m.map) m.map.anisotropy = low ? 1 : session.active === 'High' ? 8 : 4
        m.envMapIntensity = .55
        m.normalScale.setScalar(.52)
        m.onBeforeCompile = (s) => {
          Object.assign(s.uniforms, {
            clockTime: env.time,
            wet: damp,
            head: { value: new T.Vector3(...spec.head) },
            tail: { value: new T.Vector3(...spec.tail) },
            dims: { value: new T.Vector3(...spec.size) },
            model: { value: i },
            route: { value: route },
            insignia: { value: insignia },
            tag: { value: tag },
            brakes: main ? brake[i] : { value: 2.8 },
            beads: { value: atlas('raindrops_mask_512') },
            droplet: { value: atlas('raindrops_normal_512') },
            turnWheel: i === 0 ? wheel : auto,
            radius: { value: spec.axles[2] },
          })
          s.vertexShader =
            'attribute float hub; uniform float turnWheel,clockTime,radius; varying vec3 panel;\n' +
            s.vertexShader.replace(
              '#include <begin_vertex>',
              `
            #include <begin_vertex>
            panel=position;
            if(abs(hub)>.01){
              #ifdef USE_INSTANCING
                float roll=instanceMatrix[3].z*instanceMatrix[2].z/radius;
              #else
                float roll=turnWheel;
              #endif
              vec2 centre=vec2(radius,hub);
              transformed.yz=centre+mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*(position.yz-centre);
            }`,
            )
          s.fragmentShader = finish +
            s.fragmentShader.replace(
              '#include <normal_fragment_maps>',
              '#include <normal_fragment_maps>\n' + paint,
            )
        }
        if (main) {
          const ride = rides[i]
          const body = new T.Mesh(geo, m)
          body.name = name
          body.castShadow = body.receiveShadow = true
          body.layers.enable(1)
          if (!ride.root.userData.upgraded) ride.root.clear()
          body.visible = !ride.root.userData.upgraded
          bodies[i][low ? 'far' : 'near'] = body
          ride.root.add(body)
          ride.wipers.length = ride.wheels.length = 0
          ride.root.userData.upgraded = true
        }

        const target = low ? distant[i] : batches[i]
        target.geometry.dispose()
        target.geometry = geo
        if (main) {
          // The instanced taxis must never pick up the driver's brake input.
          const traffic = m.clone()
          traffic.onBeforeCompile = (s, renderer) => {
            m.onBeforeCompile(s, renderer)
            s.uniforms.brakes = { value: 2.8 }
          }
          target.material = traffic
        } else target.material = m
        target.name = name
        target.userData.upgraded = true
      })
    }
  })
  prepare()
  function select(camera: T.Vector3) {
    prepare()
    for (let i = 0; i < bodies.length; i++) {
      const pair = bodies[i]
      pair.low = useLow(camera.distanceToSquared(rides[i].root.position), pair.low, 32, 21)
      if (pair.near) pair.near.visible = !pair.low || !pair.far
      if (pair.far) pair.far.visible = pair.low || !pair.near
    }
  }
  function animate(id: number, distance: number, stopping: boolean) {
    if (id === 1) wheel.value -= distance / fleet[0].axles[2]
    if (id === 2) auto.value -= distance / fleet[1].axles[2]
    brake.forEach((b, i) => b.value = stopping && id === i + 1 ? 7 : 2.8)
  }
  return { select, animate }
}
