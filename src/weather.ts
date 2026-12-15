import { atlas, damp } from './assets'
import { session } from './profile'
import * as T from 'three'
import { mesh, random, V, painted, clamp } from './art'
import { env, noiseGLSL } from './city'
import { safe, params } from './motion'

export const weather = {
  ...env,
  gust: { value: 0 },
  wet: damp,
  lights: { value: Array.from({ length: 8 }, () => new T.Vector4(0, 0, 0, 0)) },
  axes: { value: Array.from({ length: 8 }, () => new T.Vector4(0, -1, 0, 0.65)) },
  tailLamps: { value: Array.from({ length: 4 }, () => new T.Vector4(0, 0, 0, 0)) },
  carTops: { value: Array.from({ length: 4 }, () => new T.Vector4(0, -100, 0, 0)) },
  ground: { value: 0 },
  wind: { value: 0 },
  strength: { value: 1 },
  shock: { value: new T.Vector3(0, -100, 0) },
  heat: { value: 0 },
}
export function drops(scene: T.Scene) {
  const r = random(205),
    seed = new Float32Array(40000 * 4)
  for (let i = 0; i < seed.length; i++) seed[i] = r()
  const maps = {
    ...weather,
    streak: { value: atlas('rain_streak_32x512') },
    sheet: { value: atlas('splash_sheet_4x4_512') },
  }
  function gpu(count: number, v: string, f: string, order: number) {
    const g = new T.InstancedBufferGeometry(),
      quad = new T.PlaneGeometry(1, 1)
    g.index = quad.index
    g.attributes = quad.attributes
    g.setAttribute('data', new T.InstancedBufferAttribute(seed, 4))
    g.instanceCount = count
    const obj = mesh(
      scene,
      g,
      new T.ShaderMaterial({
        uniforms: maps,
        depthWrite: false,
        transparent: true,
        blending: T.AdditiveBlending,
        vertexShader:
          `attribute vec4 data;varying vec2 st;varying vec3 tint;
   uniform vec4 lights[8],axes[8],carTops[4];uniform float ground,time,gust,wind,bolt,strength,heat;
   void main(){st=uv;` +
          v +
          '}',
        fragmentShader:
          `uniform sampler2D streak,sheet;varying vec2 st;varying vec3 tint;void main(){` + f + '}',
      }),
    )
    obj.renderOrder = order
    obj.frustumCulled = false
    return g
  }
  const rain = gpu(
    40000,
    `
  float speed=14.+data.w*9.;
  vec3 p=data.xyz*vec3(48.,26.,48.)+vec3(time*3.+wind,-time*speed,-time);
  p=mod(p-cameraPosition,vec3(48.,26.,48.))-vec3(24.,13.,24.);
  float d=length(p);vec3 world=p+cameraPosition;
  vec3 tail=vec3(-.075-gust*.45,.46-gust*.14,.025)*(.5+data.w)*(.52+min(1.,d/16.));
  vec4 view=modelViewMatrix*vec4(world+position.y*tail,1.);
  view.x+=position.x*(.014+d*.0016);
  gl_Position=projectionMatrix*view;
  if(view.z>0.6||abs(gl_Position.x)>gl_Position.w+.08||abs(gl_Position.y)>gl_Position.w+.13){
   tint=vec3(0.);return;
  }
  vec3 light=vec3(.27,.51,.75)+vec3(.38,.51,.7)*bolt+vec3(1.,.38,.1)*heat;
  light+=vec3(1.,.44,.09)*max(0.,1.-length(abs(world)-vec3(11.,5.5,12.8))/5.)*2.;
  light+=vec3(.02,.61,1.)*max(0.,1.-length(world-vec3(-6.,2.,-12.))/5.);
  light+=vec3(1.,.02,.09)*max(0.,1.-length(world-vec3(9.,3.,-12.))/5.);
  for(int i=0;i<8;i++){
   vec3 ray=world-lights[i].xyz;
   float reach=abs(lights[i].w);
   float z=dot(ray,axes[i].xyz);
   float side=dot(ray,ray)-z*z;
   float width=axes[i].w<.7?z*.59+.17:z*.22+1.;
   float beam=step(0.,z)*step(.1,reach)*(1.-smoothstep(.13,1.,side/(.018+width*width)))*(1.-smoothstep(0.,reach+.001,z));
   light+=beam*(lights[i].w<0.?vec3(1.,.48,.16):vec3(.61,.81,1.))*28.;
  }
  tint=light*(.045+.173*data.w)*(1.-smoothstep(11.,28.,d))*smoothstep(.52,2.5,d)*strength;
  if(world.y<0.&&abs(world.x)<14.&&abs(world.z)<13.)tint*=0.;`,
    'gl_FragColor=vec4(tint,texture2D(streak,st).a);',
    5,
  )
  const spray = gpu(
    1900,
    `
  float age=fract(time*(1.2+data.z)+data.w);
  vec3 p=vec3((data.x-.5)*27.7,.05,(data.y-.5)*25.6);
  if(ground>.5){
    p.xz=mod(p.xz-cameraPosition.xz,vec2(27.7,25.6))-vec2(13.85,12.8)+cameraPosition.xz;
    if(data.z>.9){
     vec4 car=carTops[int(data.w*3.99)];
     float cs=cos(car.w),sn=sin(car.w);
     p=car.xyz+vec3(0.,.017,0.);
     p.xz+=mat2(cs,-sn,sn,cs)*((data.xy-.5)*vec2(1.035,1.25));
    }
  }
  float frame=floor(age*16.);
  st=(st+vec2(mod(frame,4.),3.-floor(frame*.25)))*.25;
  vec4 view=modelViewMatrix*vec4(p,1.);
  view.xy+=position.xy*vec2(.119,.078)*(.5+.79*data.z);
  gl_Position=projectionMatrix*view;tint=vec3(.57,.79,1.)*(.284+bolt)*strength;`,
    'gl_FragColor=vec4(tint,texture2D(sheet,st).a);',
    4,
  )
  const drips = gpu(
    170,
    `
  float age=fract(time*(.4+data.z)+data.w);
  vec3 p=vec3(data.x*25.-12.5,1.12-age*age*1.14,data.y<.5?-12.8:12.8);
  vec4 view=modelViewMatrix*vec4(p,1.);
  view.xy+=position.xy*vec2(.016,.028+age*.16);
  gl_Position=projectionMatrix*view;tint=vec3(.42,.81,1.)*strength;`,
    'gl_FragColor=vec4(tint,1.-smoothstep(.12,.49,length(st-.5)));',
    4,
  )
  if (scene.fog === null) drips.instanceCount = 0
  return { rain, spray, drips }
}
// Procedural two-channel tangent displacement and downhill flow on metal, fabric and paint
export function coat(scene: T.Object3D) {
  const drops = { value: atlas('raindrops_normal_512') },
    bead = { value: atlas('raindrops_mask_512') }
  const seen = new Set()
  scene.traverse((o) => {
    if (
      !(o instanceof T.Mesh) ||
      !(o.material instanceof T.MeshStandardMaterial) ||
      seen.has(o.material)
    )
      return
    const mat = o.material
    seen.add(mat)
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, weather, { dropMap: drops, beadMap: bead })
      s.vertexShader =
        'varying vec3 localP;\n' +
        s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nlocalP=position;')
      s.fragmentShader =
        `
    varying vec3 localP;uniform sampler2D dropMap,beadMap;uniform float time,wet,bolt;
   ` +
        s.fragmentShader.replace(
          '#include <normal_fragment_maps>',
          `
    #include <normal_fragment_maps>
    vec2 coord=vec2(localP.x+localP.z*.89,localP.y+localP.z*.29);
    vec2 uvA=coord*1.84+vec2(0.,time*.045),uvB=coord*vec2(2.31,.97)+vec2(0.,time*.24);
    float nearWet=1.-smoothstep(1.,15.,length(vViewPosition));
    vec3 drift=texture2D(dropMap,uvB).rgb;
    float line=texture2D(beadMap,uvB).r;
    vec3 beads=vec3(texture2D(dropMap,uvA).rg*2.-1.,texture2D(beadMap,uvA).r)*nearWet;
    beads+=vec3(drift.rg-.5,line)*nearWet;
    float coatGlow=smoothstep(.05,.8,normal.y);
    normal=normalize(normal+vec3(beads.xy*.76+vec2((drift.b-.5)*.074+line*.63,0.),0.)*wet);
    roughnessFactor=clamp(roughnessFactor*(1.-.39*wet)-beads.z*.22,.076,.96);
    diffuseColor.rgb*=1.-wet*.24;
    totalEmissiveRadiance+=vec3(.52,.8,1.)*(max(0.,beads.y*.92-beads.x*.53)*beads.z*(.17+coatGlow*.44)+line*.18*nearWet)*wet;
   `,
        )
    }
  })
}
export function storm(
  gl: T.WebGLRenderer,
  scene: T.Scene,
  cam: T.PerspectiveCamera,
  floor: T.Mesh,
  hero: T.Group,
) {
  coat(scene)
  const rt = new T.WebGLRenderTarget(768, 432, { type: safe ? T.UnsignedByteType : T.HalfFloatType })
  const mirror = new T.PerspectiveCamera(),
    matrix = new T.Matrix4(),
    dir = new V()
  const mat = new T.MeshStandardMaterial({ roughness: 0.36, metalness: 0.23, color: 0x314356 })
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, weather, {
      planar: {
        get value() {
          return +(session.active === 'High' && !safe)
        },
      },
      pool: { value: rt.texture },
      proj: { value: matrix },
    })
    s.vertexShader =
      'varying vec3 xyz;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nxyz=(modelMatrix*vec4(position,1.)).xyz;',
      )
    s.fragmentShader =
      noiseGLSL +
      `
   varying vec3 xyz;uniform mat4 proj;uniform sampler2D pool;uniform float planar,time,wet,strength,bolt,dawn;
   uniform vec3 shock;
   vec3 ripple(vec2 p){
    vec2 id=floor(p);float seed=hash(id);
    vec2 q=fract(p)-.5+.16*vec2(cos(seed*145.),sin(seed*57.));
    float age=fract(time*1.37+seed*19.);
    float ring=length(q)-age*.42;
    float a=smoothstep(.18,.85,seed)*(1.-age)*sin(ring*104.)*exp(-abs(ring)*24.);
    return vec3(q*a*11.,abs(a));
   }
  ` +
      s.fragmentShader
        .replace(
          '#include <normal_fragment_maps>',
          `
   #include <normal_fragment_maps>
   vec2 p=xyz.xz;
   float grit=noise(p*149.)-.5;
   float mask=fb(p*.62)+.19*noise(p*2.)+.065*grit;
   float puddle=smoothstep(.63-.16*wet,.68-.15*wet,mask);
   vec3 rings=(ripple(p*1.73)+ripple(p*2.42+.24))*strength;
   float crest=length(p-shock.xz)-shock.y;
   float wave=sin(crest*21.)*exp(-abs(crest)*3.);
   vec2 rough=vec2(noise(p*24.),noise(p*62.))-.5;
   vec2 disp=(rough+grit)*mix(.025,.006,puddle)+.0041*rings.xy+wave*.055;
   normal=normalize(normal+vec3(disp*9.,0.));
   diffuseColor.rgb*=.89-wet*.58+grit*.41;
   roughnessFactor=.56-.23*wet-.16*puddle;
  `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
   if(planar>.5){
   vec4 ndc=proj*vec4(xyz,1.);
   vec2 uvR=ndc.xy/ndc.w*.5+.5;
   float graz=1.-abs(dot(normalize(cameraPosition-xyz),vec3(0.,1.,0.)));
   vec2 uvB=clamp(uvR+disp*vec2(.81,1.7),.001,.999);
   vec3 reflection=texture2D(pool,uvB).rgb*.62+
    .19*(texture2D(pool,uvB+vec2(.0,.005)).rgb+texture2D(pool,uvB-vec2(.0,.005)).rgb);
   outgoingLight+=min(reflection,vec3(3.5))*(.11+wet*.3+puddle*.45)*(.19+graz*.7)*(.88+grit*.26);
   }
   outgoingLight+=vec3(.23,.46,.63)*rings.z*(.019+puddle*.139)+abs(wave)*vec3(1.,.49,.19);
   #include <opaque_fragment>
  `,
        )
  }
  floor.material = mat
  floor.receiveShadow = true
  // Only the skyline, lights, signs and large silhouettes need a second draw.
  const reflected: T.Object3D[] = []
  scene.traverse((o) => {
    if ((o instanceof T.Mesh || o instanceof T.Sprite) && o !== floor) {
      o.layers.enable(1)
      if (o instanceof T.Sprite || (o instanceof T.Mesh && o.material instanceof T.MeshStandardMaterial))
        reflected.push(o)
    }
  })
  mirror.layers.set(1)
  const particles = drops(scene)
  const beads = new T.InstancedMesh(
    new T.SphereGeometry(1, 7, 5),
    new T.MeshStandardMaterial({ color: 0x79b8ce, metalness: 0.48, roughness: 0.061 }),
    620,
  )
  const rnd = random(42),
    obj = new T.Object3D(),
    beadData = Array.from({ length: beads.count }, () => [
      rnd() * 26 - 13,
      rnd() * 2.42 - 1.21,
      0.002 + rnd() ** 2 * 0.008,
      rnd(),
    ])
  scene.add(beads)
  function runDown(t: number) {
    beadData.forEach(([x, a, size, phase], i) => {
      const f = (t * 0.23 + phase) % 1,
        theta = a + Math.max(0, f - 0.68) ** 2 * 18
      obj.position.set(
        x + 0.006 * Math.sin(t + x),
        1.18 + 0.06 * Math.cos(theta),
        -12.8 + 0.06 * Math.sin(theta),
      )
      const r = size * (0.28 + 0.8 * f)
      obj.scale.set(r, r * (0.6 + f), r)
      obj.updateMatrix()
      beads.setMatrixAt(i, obj.matrix)
    })
    beads.instanceMatrix.needsUpdate = true
  }
  const lens = painted(1024, 512, (c) => {
    const r = random(84)
    for (let i = 0; i < 115; i++) {
      const x = r() * 1024,
        y = r() * 512,
        d = r() ** 3 * 21 + 1
      const g = c.createRadialGradient(x, y, 0, x, y, d)
      g.addColorStop(0, '#0000')
      g.addColorStop(0.74, '#09203633')
      g.addColorStop(0.9, '#ceefff66')
      g.addColorStop(1, '#ffffff00')
      c.fillStyle = g
      c.fillRect(x - d, y - d, d * 2, d * 2)
      c.beginPath()
      c.arc(x - d * 0.35, y - d * 0.43, d * 0.16, 0, 6.29)
      c.fillStyle = '#c6ecff96'
      c.fill()
    }
  })
  const glass = mesh(
    scene,
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: {
        lens: { value: lens },
        dropMap: { value: atlas('raindrops_normal_512') },
        beadMap: { value: atlas('raindrops_mask_512') },
        time: env.time,
        opacity: { value: 0 },
      },
      depthTest: false,
      depthWrite: false,
      transparent: true,
      vertexShader: 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:
        'varying vec2 st;uniform sampler2D lens,dropMap,beadMap;uniform float time,opacity;void main(){vec2 uv=st*vec2(1.4,.83)+vec2(0.,time*.034);vec3 n=texture2D(dropMap,uv).rgb;float a=texture2D(beadMap,uv).r;vec4 c=texture2D(lens,st);gl_FragColor=vec4(mix(c.rgb,vec3(n.g),a),max(a*.43,c.a)*opacity);}',
    }),
  )
  glass.frustumCulled = false
  glass.renderOrder = 12
  let frame = 0
  return {
    particles,
    rt,
    simple(low: boolean) {
      beads.visible = !low
      for (const x of reflected) {
        if (low) x.layers.disable(1)
        else x.layers.enable(1)
      }
    },
    updateHero(g: T.Group) {
      hero = g
      coat(g)
    },
    tick(t: number, dt: number, interval = 1) {
      weather.ground.value = 0
      for (const l of weather.lights.value) l.w = 0
      if (beads.visible) runDown(t)
      weather.wet.value = 0.43 + 0.57 * clamp(t / 30, 0, 1)
      weather.wind.value += weather.gust.value * 15 * dt
      cam.getWorldDirection(dir)
      ;(glass.material as T.ShaderMaterial).uniforms.opacity.value = clamp(
        (glass.material as T.ShaderMaterial).uniforms.opacity.value +
          dt * (dir.y > 0.18 ? 0.6 : dir.y < -0.19 ? -2 : -0.025),
        0,
        0.91,
      )
      if (session.active !== 'High' || safe) {
        floor.material = mat
        return
      }
      const width = Math.ceil(gl.domElement.width / 2),
        height = Math.ceil(gl.domElement.height / 2)
      if (rt.width !== width || rt.height !== height) rt.setSize(width, height)
      if (frame++ % interval !== 0) return
      mirror.position.copy(cam.position)
      mirror.position.y *= -1
      dir.y *= -1
      mirror.up.set(0, -1, 0)
      mirror.lookAt(dir.add(mirror.position))
      mirror.projectionMatrix.copy(cam.projectionMatrix)
      mirror.updateMatrixWorld()
      matrix.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)
      const vis = hero.visible
      floor.visible = glass.visible = hero.visible = false
      const target = gl.getRenderTarget()
      gl.setRenderTarget(rt)
      gl.clear(true, true, true)
      gl.render(scene, mirror)
      gl.setRenderTarget(target)
      floor.visible = glass.visible = true
      hero.visible = vis
    },
  }
}
