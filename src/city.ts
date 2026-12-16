import { loadModel } from './world/models'
import { lighting, atlas, albedo } from './assets'
import { session } from './profile'
import * as T from 'three'
import {
  SMAAEffect,
  SMAAPreset,
  NoiseEffect,
  DepthOfFieldEffect,
  EffectComposer,
  Effect,
  RenderPass,
  EffectPass,
  BloomEffect,
  VignetteEffect,
  ToneMappingEffect,
  ToneMappingMode,
} from 'postprocessing'
import { group, box, cyl, oval, painted, surface, rod, mesh, random, bake, basic, TAU, V } from './art'
import { obstacles, safe, params } from './motion'

export const noiseGLSL = `
float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float noise(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);}
float fb(vec2 p){return .5*noise(p)+.26*noise(p*2.11)+.13*noise(p*4.13)+.07*noise(p*8.24)+.04*noise(p*19.1);}`
export const env = {
  grey: new T.Uniform(0),
  time: new T.Uniform(0),
  bolt: { value: 0 },
  dawn: { value: 0 },
}
export function skyDome(scene: T.Scene) {
  const sky = mesh(
    scene,
    new T.SphereGeometry(550, 44, 24),
    new T.ShaderMaterial({
      uniforms: env,
      depthWrite: false,
      side: T.BackSide,
      vertexShader: `varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:
        noiseGLSL +
        `
  varying vec3 dir;uniform float time,bolt,dawn,grey;
  void main(){
   vec3 v=normalize(dir);float h=max(.01,v.y);
   vec2 p=v.xz*1.8/(h+.16)+vec2(.014*time,0.);
   float n=mix(.46,fb(p+fb(p*.72)*1.6),smoothstep(-.015,.065,v.y));
   vec3 light=normalize(vec3(-.32+dawn*.154,.265-dawn*.106,-1.));
   float r=length(v-light);
   vec3 mist=mix(vec3(.12,.245,.34),vec3(1.35,.54,.156),dawn);
   vec3 cold=mix(vec3(.008,.018,.055),vec3(.24,.285,.45),dawn);
   vec3 c=mix(cold,mist,exp(-h*7.));
   vec3 glare=mix(vec3(.36,.74,1.),vec3(1.,.49,.12)*2.,dawn);
   c+=glare*((.009+.018*dawn)/(.006+r*r)+smoothstep(.041,.038,r)*4.);
   c=mix(c,cold*.46+mist*.12*(1.-h),smoothstep(.22,.78,n)*(.93-.31*dawn));
   c=mix(c,mist,dawn*(1.-smoothstep(-.13,.036,v.y)));
   c=mix(c,vec3(.42,.56,.69)*(1.9-1.48*n),grey);
   c+=bolt*vec3(.45,.63,1.)*(1.38-n)*1.8;
   gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`,
    }),
  )
  sky.renderOrder = -50
  return sky
}
const glowTex = painted(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [t, a] of [
    [0, 1],
    [0.09, 0.69],
    [0.29, 0.29],
    [0.56, 0.081],
    [1, 0],
  ])
    g.addColorStop(t, 'rgba(255,255,255,' + a + ')')
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
})
export function glow(
  parent: T.Object3D,
  x: number,
  y: number,
  z: number,
  color: number,
  w: number,
  h = w,
  opacity = 0.6,
) {
  const m = new T.SpriteMaterial({
    map: glowTex,
    color,
    blending: T.AdditiveBlending,
    transparent: true,
    opacity,
    depthWrite: false,
  })
  const s = new T.Sprite(m)
  s.position.set(x, y, z)
  s.scale.set(w, h, 1)
  parent.add(s)
  return s
}
const lettering = new Map<string, T.CanvasTexture>()
export function sign(
  g: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  label: string,
  color: number,
  rot = 0,
) {
  const vertical = w < h,
    tex =
      lettering.get(label) ??
      painted(vertical ? 192 : 1024, vertical ? 768 : 256, (c) => {
        const W = c.canvas.width,
          H = c.canvas.height
        c.fillStyle = '#080f19'
        c.fillRect(0, 0, W, H)
        c.fillStyle = c.strokeStyle = '#fff'
        c.lineWidth = 5
        c.strokeRect(10, 10, W - 20, H - 20)
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.font = 'bold ' + (vertical ? 140 : 169) + 'px "Kohinoor Devanagari",Arial,sans-serif'
        c.shadowColor = 'white'
        c.shadowBlur = 10
        if (vertical)
          label
            .split('|')
            .forEach((s, i, arr) => c.fillText(s, W / 2, (H * (i + 0.57)) / arr.length, 166))
        else c.fillText(label, W / 2, H * 0.55, W - 90)
      })
  lettering.set(label, tex)
  const mat = basic(color, 4)
  mat.map = tex
  const s = group(g, x, y, z)
  s.rotation.y = rot
  box(s, surface(0x151b2b), 0, 0, -0.095, w + 0.14, h + 0.14, 0.18)
  mesh(s, new T.PlaneGeometry(w, h), mat)
  glow(s, 0, 0, 0.16, color, w * 2.5, h * 2.5, 0.48)
  return s
}
export function tower(scene: T.Scene) {
  const b = group(scene, 8, -32, -51),
    stone = surface(0x77645b),
    brass = surface(0xb88646),
    dark = surface(0x162238),
    amber = basic(0xff912e, 2.8)
  box(b, stone, 0, 17, 0, 7.8, 38, 7.8)
  box(b, dark, 0, 40, 0, 8, 8, 8)
  for (const h of [29, 32, 35, 36, 44, 45]) {
    box(b, brass, 0, h, 0, 9, 0.48, 9)
    box(b, amber, 0, h + 0.28, 0, 8.9, 0.074, 8.9)
  }
  const face = painted(512, 512, (c) => {
    c.translate(256, 256)
    c.fillStyle = '#ffd389'
    c.beginPath()
    c.arc(0, 0, 255, 0, TAU)
    c.fill()
    c.lineWidth = 7
    c.strokeStyle = '#3f1e10'
    for (const r of [208, 243]) {
      c.beginPath()
      c.arc(0, 0, r, 0, TAU)
      c.stroke()
    }
    c.fillStyle = '#261714'
    for (let i = 0; i < 60; i++) {
      c.fillRect(-4, -232, 8, i % 5 ? 16 : 55)
      c.rotate(TAU / 60)
    }
    c.rotate(-0.89)
    c.fillRect(-14, -132, 28, 157)
    c.rotate(1.81)
    c.fillRect(-9, -184, 18, 209)
  })
  const m = basic(0xfff0ca, 2.35)
  m.map = face
  for (let i = 0; i < 4; i++) {
    const f = group(b)
    f.rotation.y = (i * Math.PI) / 2
    mesh(f, new T.CircleGeometry(3.15, 64), m, 0, 40, 4.08)
    for (const j of [-1, 1]) {
      cyl(f, brass, 3.77 * j, 36, 3.91, 0.31, 18)
      cyl(f, amber, 3.77 * j, 36, 4.18, 0.057, 17)
      cyl(f, dark, 3.77 * j, 46, 3.91, 0.08, 2, 0.55)
    }
    for (let k = -2; k < 3; k++) {
      box(f, dark, k * 1.28, 31, 3.96, 0.78, 7, 0.18)
      box(f, amber, k * 1.28, 31, 4.07, 0.36, 6, 0.12)
    }
  }
  cyl(b, dark, 0, 46.6, 0, 2.86, 3.3, 3.65, 8)
  for (let j = 0; j < 16; j++)
    cyl(b, amber, Math.sin((j * TAU) / 16) * 3.11, 46.63, Math.cos((j * TAU) / 16) * 3.11, 0.11, 2.92)
  oval(b, brass, 0, 48.1, 0, 3.07, 2.58, 3.07)
  cyl(b, brass, 0, 51.2, 0, 0.045, 4, 0.56)
  oval(b, amber, 0, 51.75, 0, 0.22, 0.22, 0.22)
  bake(b)
  glow(scene, 8, 8, -46, 0xff9439, 25, 28, 0.46)
}
function district(scene: T.Scene) {
  const rnd = random(719),
    mat = surface(0x132733),
    caps = group(scene)
  const windows = atlas('window_atlas_emissive_1k', true)
  const facade = basic(0xffffff, 1.85)
  facade.map = windows
  const strips = [basic(0xff3445, 3), basic(0x00dcff, 2), basic(0x6da5ff, 2), basic(0xff9538, 2)]
  const shells = new T.InstancedMesh(new T.BoxGeometry(), facade, 575),
    o = new T.Object3D()
  // Different UV regions per building, scaled to keep window sizes consistent.
  const regions = new Float32Array(575 * 4)
  facade.onBeforeCompile = (s) => {
    s.uniforms.skin = { value: albedo('concrete_wall') }
    s.uniforms.frameMask = { value: atlas('window_atlas_mask_1k') }
    s.fragmentShader =
      'uniform sampler2D frameMask,skin;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
    #include <map_fragment>
    float pane=texture2D(frameMask,vMapUv).r;
    float haze=smoothstep(25.,165.,gl_FragCoord.z/gl_FragCoord.w);
    vec2 cell=fract(vMapUv*vec2(8.,16.));
    vec3 stucco=texture2D(skin,vMapUv*vec2(6.66,17.33)).rgb;
    float band=1.-smoothstep(.035,.058,cell.y);
    float vent=smoothstep(.15,.16,cell.x)*(1.-smoothstep(.31,.32,cell.x))*step(.68,cell.y)*step(cell.y,.82);
    float frame=smoothstep(.009,.027,abs(cell.x-.52));
    float falloff=.32+.68*smoothstep(.04,.84,cell.y);
    vec3 wall=vec3(.007,.018,.036)*(stucco*4.+.54)+band*vec3(.024,.055,.092);
    vec3 rooms=diffuseColor.rgb*falloff*mix(.16,.92,frame);
    diffuseColor.rgb=mix(mix(wall,rooms,pane)*(1.-vent*.73),vec3(.036,.08,.14),haze*.83);

    `,
      )
    s.vertexShader =
      'attribute vec4 region;\n' +
      s.vertexShader.replace(
        '#include <uv_vertex>',
        '#include <uv_vertex>\nvMapUv=vMapUv*region.xy+region.zw;',
      )
  }
  let idx = 0
  for (let a = -12; a <= 12; a++)
    for (let j = -11; j <= 11; j++) {
      if (Math.abs(a) < 2 && Math.abs(j) < 2) continue
      const x = a * 22 + rnd() * 5,
        z = j * 23 + rnd() * 5,
        d = Math.hypot(x, z)
      if ((Math.abs(x - 14) < 13 && Math.abs(z + 51) < 16) || (z < 0 && z > -66 && Math.abs(x) < 12))
        continue
      const w = 10 + rnd() * 9,
        h = 30 + Math.min(d * 0.48, 100) * rnd() ** 2
      o.position.set(x, h / 2 - 35, z)
      o.scale.set(w, h, w)
      o.updateMatrix()
      shells.setMatrixAt(idx, o.matrix)
      shells.setColorAt(idx, new T.Color().setScalar(0.35 + rnd() * 0.69))
      regions.set([w / 20, h / 52, Math.floor(rnd() * 8) / 8, Math.floor(rnd() * 16) / 16], idx * 4)
      idx++
      if (d > 182) continue
      const y = h - 35
      box(caps, mat, x, y + 0.94, z, w * 0.62, 2, w * 0.62)
      if (rnd() > 0.4) {
        cyl(caps, mat, x, y + 4, z, 0.11, 8, undefined, 5)
        box(caps, strips[0], x, y + 8, z, 0.23, 0.39, 0.23)
      }
      if (rnd() > 0.52) {
        const light = strips[Math.floor(4 * rnd())]
        box(caps, light, x, y, z, w + 0.17, 0.21, w + 0.17)
        box(caps, light, x - w * 0.5, y - 10, z + w * 0.5, 0.18, 20, 0.18)
      }
    }
  shells.count = idx
  shells.geometry.setAttribute('region', new T.InstancedBufferAttribute(regions, 4))
  scene.add(shells)
  const flood = surface(0x113b4a, 0.13, 0.49)
  box(caps, flood, 0, -31, 0, 600, 0.3, 600)
  for (let x = -16; x <= 16; x += 8)
    for (let z = -63; z <= 63; z += 7) box(caps, strips[3], x, -30.74, z, 0.12, 0.22, 1.1)
  bake(caps)
}
export function decorate(scene: T.Scene) {
  scene.background = new T.Color(0x294965)
  scene.fog = new T.FogExp2(0x101822, 0.012)
  skyDome(scene)
  district(scene)
  tower(scene)
  const g = group(scene),
    gunmetal = surface(0x273648, 0.33, 0.48),
    iron = surface(0x768899, 0.29, 0.61),
    rust = surface(0x773934),
    black = surface(0x07101a),
    amber = basic(0xffaa50, 5),
    ice = basic(0x4aeeff, 3)
  for (const [x, z, w, d, h] of obstacles) {
    if (x === -9) {
      box(g, black, x, h / 2, z + d / 2 + 0.02, 1.48, 3, 0.08)
      box(g, amber, x, h - 0.59, z + d / 2 + 0.12, 1.85, 0.083, 0.15)
      const tank = group(scene)
      cyl(tank, black, x, h + 1.59, z, 1.49, 2.87)
      for (let i = 0; i < 10; i++) cyl(tank, gunmetal, x, h + 0.3 + i * 0.29, z, 1.53, 0.046)
      cyl(tank, black, x, h + 3.09, z, 0.58, 0.28, 1.5)
      bake(tank)
      loadModel('district/water_tank', ({scene: model}) => {
        const bounds = new T.Box3().setFromObject(model)
        const scale = 3.59 / (bounds.max.y - bounds.min.y)
        model.scale.setScalar(scale)
        model.position.set(x - scale * (bounds.max.x + bounds.min.x) / 2,
          h - scale * bounds.min.y, z - scale * (bounds.max.z + bounds.min.z) / 2)
        model.traverse(child => {
          if (child instanceof T.Mesh) {
            child.castShadow = child.receiveShadow = true
            child.layers.enable(1)
          }
        })
        scene.add(model)
        tank.removeFromParent()
      })
      for (let i = 0; i < 12; i++)
        rod(g, iron, [x + 1.68, 0.3 + i * 0.45, z + 2.53], [x + 1.04, 0.3 + i * 0.45, z + 2.53], 0.031)
      for (const a of [1.68, 1.04]) cyl(g, iron, x + a, 2.86, z + 2.53, 0.039, 5.6)
    } else {
      for (let i = 0; i < 13; i++)
        box(g, iron, x, 0.24 + (i * (h - 0.43)) / 13, z + d / 2 + 0.03, w * 0.84, 0.028, 0.075)
      for (const s of [-1, 1]) {
        cyl(g, black, x + s * w * 0.225, h + 0.014, z, w * 0.196, 0.032)
        for (let j = -4; j < 5; j++)
          box(g, iron, x + s * w * 0.225 + j * w * 0.04, h + 0.061, z, 0.022, 0.038, w * 0.35)
      }
      box(g, ice, x + w * 0.42, h * 0.84, z + d / 2 + 0.06, 0.071, 0.037, 0.02)
    }
  }
  for (let j = 0; j < 4; j++) {
    const side = group(g)
    side.rotation.y = j * Math.PI * 0.5
    const z = j % 2 ? -13.82 : -12.82
    for (let x = -12; x <= 12; x += 3) cyl(side, iron, x, 0.72, z, 0.047, 0.98)
    for (const y of [0.67, 1.18]) rod(side, iron, [-13, y, z], [13, y, z], y > 1 ? 0.061 : 0.028)
    for (const s of [-1, 1]) {
      cyl(side, gunmetal, s * 11, 3.26, z, 0.103, 6.5)
      box(side, amber, s * 11, 5.83, z + 0.28, 0.69, 0.145, 0.44)
      box(side, gunmetal, s * 11, 6.01, z + 0.21, 0.82, 0.18, 0.64)
    }
    for (let i = 0; i < 4; i++) {
      const path = new T.CatmullRomCurve3([
        new V(-20, 9, -13 + i * 0.21),
        new V(-11, 6.35, z),
        new V(2, 3.18 + i * 0.18, z - 2),
        new V(11, 6.3, z),
        new V(21, 8 + i, z),
      ])
      mesh(side, new T.TubeGeometry(path, 42, 0.024 + i * 0.006, 5), black)
    }
  }
  for (const [x, y, z] of [
    [-5, 0.3, -7],
    [5, 0.38, 6],
    [-4, 0.45, 8],
  ]) {
    box(g, rust, x, y, z, 1.22, y * 2, 0.73)
    box(g, iron, x, y * 2, z, 1.27, 0.05, 0.79)
  }
  for (const x of [-7.8, -4.2, 7.36, 12.28]) {
    cyl(g, iron, x, x < 0 ? 1.47 : 2.2, x < 0 ? -13.19 : -12.72, 0.067, x < 0 ? 2.95 : 4.45)
    rod(g, gunmetal, [x, 0.15, -11.28], [x, 2.1, -12.74], 0.035)
  }
  bake(g)
  sign(scene, -9.32, 2.37, -2.56, 2.67, 0.83, 'छत  ७', 0xff893a)
  sign(scene, -13, 4.96, -12.12, 1.79, 7.02, 'बा|द|ल', 0x27eaff, 0.4)
  sign(scene, 9.83, 3.4, -12.52, 6.5, 1.65, 'मेघपुर', 0xff3455, -0.23)
  sign(scene, -5.9, 2.17, -13, 4.6, 1.13, 'RAINLINE', 0x32daff, 0.15)
  for (const [x, z] of [
    [-11, -12.8],
    [11, -12.8],
    [11, 12.8],
    [-11, 12.8],
  ])
    glow(scene, x, 5.7, z + 0.53, 0xff852d, 5)
  for (const [x, y, z, c, p] of [
    [-7, 3, -9, 0x1eeaff, 48],
    [8, 3, -10, 0xff1647, 55],
    [-7, 3, -1, 0xff8624, 47],
    [2, 3.7, 8, 0xffb85c, 26],
  ]) {
    const light = new T.PointLight(c, p, 12)
    light.position.set(x, y, z)
    scene.add(light)
  }
}
export const lens = { focus: 0 }
export const haze = new T.Uniform(0)
export function post(
  gl: T.WebGLRenderer, scene: T.Scene, cam: T.PerspectiveCamera, warmup?: T.Object3D,
) {
  if (safe) {
    gl.toneMapping = T.ACESFilmicToneMapping
    return (_: number) => gl.render(scene, cam)
  }
  gl.outputColorSpace = T.SRGBColorSpace
  gl.toneMapping = T.ACESFilmicToneMapping
  gl.toneMappingExposure = 1.04
  lighting(gl, scene)
  const composer = new EffectComposer(gl, { frameBufferType: T.HalfFloatType })
  const bloom = new BloomEffect({
    intensity: 0.76,
    mipmapBlur: true,
    resolutionScale: 0.5,
    luminanceThreshold: 0.9,
    luminanceSmoothing: 0.26,
    radius: 0.68,
    levels: 5,
  })
  composer.addPass(new RenderPass(scene, cam))
  const ripple = new EffectPass(
    cam,
    new Effect(
      'Thermal distortion',
      `
   uniform float heat,clock;
   void mainImage(const in vec4 pixel,const in vec2 uv,out vec4 result){
    float mask=smoothstep(.35,1.6,pixel.r-pixel.b);
    vec2 shift=vec2(sin(uv.y*260.+clock*12.+sin(uv.x*48.)),cos(uv.x*108.-clock*6.))*heat*mask;
    result=texture2D(inputBuffer,uv+shift);
   }`,
      {
        uniforms: new Map([
          ['heat', haze],
          ['clock', env.time],
        ]),
      },
    ),
  )
  composer.addPass(ripple)
  ripple.enabled = false
  let depth: DepthOfFieldEffect | undefined, pass: EffectPass | undefined
  const grain = new NoiseEffect({ premultiply: true })
  grain.blendMode.opacity.value = 0.022
  const edges = new EffectPass(cam, new SMAAEffect({ preset: SMAAPreset.LOW }))
  composer.addPass(edges)
  composer.addPass(
    new EffectPass(
      cam,
      bloom,
      new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }),
      new VignetteEffect({ darkness: 0.36, offset: 0.28 }),
      grain,
    ),
  )
  let w = 0,
    h = 0
  const warmed = new Set<string>()
  return (dt: number, district?: T.Scene) => {
    if (safe) {
      gl.toneMapping = T.ACESFilmicToneMapping
      gl.render(scene, cam)
      return
    }
    edges.enabled = session.active !== 'Low'
    if (w !== gl.domElement.width || h !== gl.domElement.height) {
      composer.setSize((w = gl.domElement.width), (h = gl.domElement.height), false)
    }
    const focus = lens.focus || (params.has('wet') ? 1.44 : 0)
    if (focus && !pass) {
      depth = new DepthOfFieldEffect(cam, {
        worldFocusDistance: focus,
        worldFocusRange: 2.85,
        bokehScale: 4.2,
        height: 460,
      })
      pass = new EffectPass(cam, depth)
      composer.addPass(pass, 2)
    }
    if (pass && depth) {
      pass.enabled = focus > 0
      if (focus > 0) {
        depth.cocMaterial.worldFocusDistance = focus
        depth.cocMaterial.worldFocusRange = Math.max(2.85, focus * 0.23)
      }
    }
    ripple.enabled = haze.value > 0
    composer.render(dt)
    // New blocks can introduce a material for the first time halfway through a
    // drive. Prepare road meshes for this preset once the local models arrive.
    // A temporary traversal list keeps the scene's existing lights counted once.
    if (district && scene.environment && !warmed.has(session.active) && document.body.dataset.assets === 'ready') {
      const meshes = new T.Group()
      district.traverse(object => {
        if (object instanceof T.Mesh && object.layers.test(cam.layers)) meshes.children.push(object)
      })
      const previous = gl.getRenderTarget()
      try {
        gl.setRenderTarget(composer.inputBuffer)
        gl.compile(meshes, cam, scene)
        warmed.add(session.active)
      } finally {
        gl.setRenderTarget(previous)
      }
    }
    // Queue the supply canopy's initially hidden shaders with the same lights,
    // sky and linear render target used in play. No draw or loading gate.
    if (warmup && scene.environment) {
      const previous = gl.getRenderTarget()
      try {
        gl.setRenderTarget(composer.inputBuffer)
        gl.compile(warmup, cam, scene)
      } finally {
        gl.setRenderTarget(previous)
        warmup = undefined
      }
    }
  }
}
