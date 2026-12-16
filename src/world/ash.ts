import * as T from 'three'
import {
  V,
  group,
  box,
  mesh,
  rod,
  bake,
  basic,
  surface,
  painted,
  clamp,
  random,
  TAU,
  oval,
} from '../art'
import { env, glow, noiseGLSL, haze } from '../city'
import { session } from '../profile'
import { weather } from '../weather'
import { params } from '../motion'
import type { World } from './index'
import { forward } from './street'
const X = 1690
export function island(x: number, z: number) {
  x -= X
  const r = Math.hypot(x, z),
    a = Math.atan2(x, z)
  return Math.max(
    -7,
    Math.min(
      177 - Math.max(0, 61 - r) * 0.48,
      187 -
        r * 0.306 +
        Math.sin(a * 9 + r * 0.018) * 3.4 +
        Math.sin(a * 18 - r * 0.034) * 2.3 +
        Math.sin(x * 0.062 + z * 0.085) * 1.4,
    ),
  )
}
function ground() {
  const geo = new T.PlaneGeometry(1520, 1520, 260, 260)
  geo.rotateX(-Math.PI / 2)
  const pos = geo.attributes.position
  for (let j = 0; j < pos.count; j++) pos.setY(j, island(X + pos.getX(j), pos.getZ(j)))
  geo.computeVertexNormals()
  return new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms: env,
      vertexShader: `varying vec3 p,n;void main(){p=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:
        noiseGLSL +
        `
  varying vec3 p,n;uniform float time,bolt;
  void main(){
   float r=length(p.xz),a=atan(p.x,p.z),f=fb(p.xz*.25);
   float m=sin(a*6.5+r*.009+sin(r*.044)*.21+noise(p.xz*.036)*.46);
   float branch=sin(a*12.5-r*.016+fb(p.xz*.043)*1.42);
   float channel=min(abs(m)*(.52+.003*r),abs(branch)*(1.25+.003*r)+.086);
   float edge=channel+f*.158;
   float lava=(1.-smoothstep(.16,.33,edge))*(1.-smoothstep(350.,566.,r));
   lava=max(lava,1.-smoothstep(42.,56.,r+f*5.));
   vec2 flow=vec2(a*r*.36,r-time*2.75);
   float cell=fb(flow*.48+fb(flow*.16)*1.9);
   float cracks=smoothstep(.43,.69,cell+lava*.091);
   cracks=max(.06,cracks);
   float hot=lava*cracks*(.58+.66*noise(flow*1.32));
   vec3 c=vec3(.048,.065,.107)*(.18+f*f*1.7)*(1.-.63*n.z)+vec3(.18,.22,.34)*bolt;
   c+=vec3(.76,.056,.003)*exp(-edge*7.);
   c+=vec3(3.22,.157,.008)*hot+vec3(2.65,1.16,.11)*pow(hot,4.);
   float d=distance(cameraPosition,p+vec3(1690.,0.,0.));c=mix(c,vec3(.034,.055,.103),smoothstep(90.,881.,d));
   gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`,
    }),
  )
}
function gauges() {
  const g = new T.Group(),
    frame = group(g),
    dark = surface(0x1e2531),
    trim = surface(0x52555e),
    mark = surface(0xff8725)
  box(frame, dark, 0, -0.785, -1.37, 3.21, 1, 0.3, 0.11)
  for (const s of [-1, 1]) {
    for (let k = 0; k < 8; k++) {
      box(
        frame,
        k === 6 ? mark : trim,
        s * (0.574 + k * 0.024),
        -0.16 + k * 0.105,
        -1.48 - k * 0.042,
        0.085,
        0.028,
        0.099,
      )
    }
    rod(frame, dark, [s * 1.31, -0.55, -1.28], [s * 0.99, 1.1, -1.68], 0.088)
    rod(frame, dark, [s * 0.53, -0.34, -1.36], [s * 0.79, 1.2, -1.95], 0.027)
    box(frame, dark, s * 1.42, 0, -1.28, 0.18, 2, 0.25)
  }
  box(frame, dark, 0, 0.849, -1.33, 3.09, 0.26, 0.26)
  bake(frame)
  const tex = painted(1200, 300, () => {}),
    mat = basic(0xffffff, 1.23)
  mat.map = tex
  mesh(g, new T.PlaneGeometry(2.05, 0.5125), mat, 0, -0.52, -1.178)
  const ctx = tex.image.getContext('2d') as CanvasRenderingContext2D
  function update(values: number[], roll: number) {
    const c = ctx
    const gradient = c.createLinearGradient(0, 0, 0, 300)
    gradient.addColorStop(0, '#634331')
    gradient.addColorStop(0.18, '#222e3b')
    gradient.addColorStop(1, '#080d19')
    c.fillStyle = gradient
    c.fillRect(0, 0, 1200, 300)
    for (let j = 0; j < 32; j++) {
      c.fillStyle = j % 4 === 1 ? '#63e9cc' : '#273641'
      c.fillRect(j * 37 + 15, 4, 17, 6)
    }
    c.font = 'bold 19px monospace'
    c.textAlign = 'center'
    values.forEach((v, i) => {
      c.save()
      c.translate(84 + 172 * i, 140)
      c.fillStyle = '#061019'
      c.strokeStyle = '#57636c'
      c.lineWidth = 4
      c.beginPath()
      c.arc(0, 0, 78, 0, TAU)
      c.fill()
      c.stroke()
      for (let k = -1; k <= 1; k += 2)
        for (let h = -1; h <= 1; h += 2) {
          c.fillStyle = '#6b7377'
          c.beginPath()
          c.arc(k * 70, h * 69, 5, 0, TAU)
          c.fill()
          c.fillStyle = '#141c21'
          c.fillRect(k * 70 - 4, h * 69, 8, 1.5)
        }
      c.fillStyle = '#dfebec'
      c.fillText(['RAD M', 'TEMP °C', 'ROTOR', 'ATT', 'TORQUE', 'ASH %', 'HDG'][i], 0, -93)
      if (i === 3) {
        c.save()
        c.rotate(roll)
        c.beginPath()
        c.arc(0, 0, 67, 0, Math.PI)
        c.fillStyle = '#89502c'
        c.fill()
        c.beginPath()
        c.arc(0, 0, 67, Math.PI, TAU)
        c.fillStyle = '#258ab4'
        c.fill()
        c.fillStyle = 'white'
        c.fillRect(-60, -2, 120, 4)
        c.restore()
        c.fillStyle = '#ffbc44'
        c.fillRect(-35, -2, 70, 6)
      } else {
        const f = clamp(v / [80, 940, 115, 1, 100, 100, 360][i], 0, 1)
        c.save()
        c.rotate(-2.27)
        for (let j = 0; j <= 24; j++) {
          c.fillStyle = j > 19 ? '#ff712f' : '#ddfbff'
          c.fillRect(-1, -69, 3, j % 4 ? 6 : 12)
          c.rotate(0.19)
        }
        c.restore()
        c.save()
        c.rotate(-2.27 + f * 4.53)
        c.fillStyle = '#e5eef0'
        c.fillRect(-2, -57, 4, 63)
        c.restore()
        c.fillStyle = (i === 5 && v > 60) || (i === 1 && v > 770) ? '#ff4814' : '#78ffe6'
        c.fillText(String(Math.round(v)), 0, 39)
      }
      c.restore()
    })
    c.fillStyle = '#ffae54'
    c.fillText(
      'VARUNA    /    SEARCH AND RESCUE      •      ' + session.profile.call.toUpperCase(),
      600,
      259,
    )
    tex.needsUpdate = true
  }
  return { g, update }
}
export class Ash {
  column: T.Mesh
  root = new T.Group()
  panel = gauges()
  terrain = ground()
  sparks
  smoke: T.Sprite[] = []
  debris
  rocks: T.Group[] = []
  ash = 0
  heat = 410
  rescues = 0
  elapsed = 0
  warning = ''
  flash
  inset
  rt
  mini = new T.PerspectiveCamera(62, 16 / 9, 0.1, 2300)
  next = 0
  overheated = 0
  target = 0
  start = 0
  quick = false
  slow = 1
  returning = false
  status = ''
  constructor(public w: World) {
    const g = this.root,
      r = random(184),
      scene = w.scene
    scene.add(g)
    g.add(this.panel.g)
    g.add(this.terrain)
    this.terrain.position.x = X
    this.flash = new T.PointLight(0xff4c0c, 156, 24)
    g.add(this.flash)
    const smoke = painted(256, 256, (c) => {
      for (let i = 0; i < 390; i++) {
        const x = r() * 144 + 56,
          y = r() * 142 + 57,
          d = 15 + r() * 37,
          k = c.createRadialGradient(x, y, 0, x, y, d)
        k.addColorStop(0, '#ffffff43')
        k.addColorStop(1, '#718ebb00')
        c.fillStyle = k
        c.fillRect(0, 0, 256, 256)
      }
    })
    for (let i = 0; i < 45; i++) {
      const m = new T.SpriteMaterial({ map: smoke, transparent: true, depthWrite: false })
      const s = new T.Sprite(m)
      g.add(s)
      this.smoke.push(s)
    }
    this.column = mesh(
      g,
      new T.BoxGeometry(190, 265, 184),
      new T.ShaderMaterial({
        uniforms: env,
        transparent: true,
        depthWrite: false,
        side: T.BackSide,
        vertexShader:
          'varying vec3 hit;void main(){hit=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(hit,1.);}',
        fragmentShader:
          noiseGLSL +
          `
   uniform float time,bolt;varying vec3 hit;
   void main(){
    vec3 d=normalize(hit-cameraPosition),col=vec3(0.);float alpha=0.;
    for(int j=0;j<10;j++){
     vec3 p=hit-vec3(1690.,155.,0.)-d*(float(j)+.4)*17.;
     float y=p.y*.004;
     vec2 c=p.xz-vec2(y*y*69.,0.);
     float density=1.-smoothstep(5.+y*30.,24.+y*61.,length(c));
     if(density<=0.||y<0.||y>1.)continue;
     float swirl=fb(c*.036+vec2(p.y*.007-time*.16,p.y*.031-time*.38));
     float a=smoothstep(.31,.81,swirl)*density*.27*sin(y*3.14159);
     vec3 light=mix(vec3(1.7,.24,.028),vec3(.04,.052,.082),smoothstep(.06,.46,y))+vec3(.8,1.,1.48)*bolt;
     col=mix(col,light,a);alpha+=a*(1.-alpha);
    }
    gl_FragColor=vec4(col/max(.0001,alpha),alpha);
   }`,
      }),
      X,
      282,
      0,
    )
    const particle = (count: number, ash: boolean) => {
      const geo = new T.BufferGeometry(),
        arr = new Float32Array(count * 3)
      for (let j = 0; j < arr.length; j++) arr[j] = r()
      geo.setAttribute('position', new T.BufferAttribute(arr, 3))
      const obj = new T.Points(
        geo,
        new T.ShaderMaterial({
          transparent: true,
          blending: ash ? T.NormalBlending : T.AdditiveBlending,
          depthWrite: false,
          uniforms: env,
          vertexShader:
            `uniform float time;varying vec4 color;
    void main(){vec3 q=position;float a=fract(q.z+time*(.17+.3*q.x));
    vec3 p=vec3(1690.,152.,0.)+vec3(sin(q.y*63.)*(4.+a*57.),a*(1.-a)*(145.+q.x*331.),cos(q.y*63.)*(4.+a*57.));
    color=vec4(mix(vec3(4.,1.2,.14),vec3(.96,.046,.007),a),1.-a*.84);
    ` +
            (ash
              ? `p=mod(q*65.+vec3(time*3.,-time*3.1,time*.4)-cameraPosition,65.)-32.5+cameraPosition;
    color=vec4(.74,.71,.68,.48);`
              : '') +
            `
    vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(` +
            (ash ? '28.' : '247.') +
            `/(-mv.z),1.,7.);}`,
          fragmentShader:
            'varying vec4 color;void main(){gl_FragColor=color*(1.-smoothstep(.14,.49,length(gl_PointCoord-.5)));}',
        }),
      )
      obj.frustumCulled = false
      g.add(obj)
      return obj
    }
    this.sparks = particle(20000, false)
    this.debris = particle(4300, true)
    const ember = basic(0xff8522, 4)
    for (let j = 0; j < 7; j++) {
      const rock = group(g)
      mesh(rock, new T.IcosahedronGeometry(0.62, 1), basic(0xff5414, 3.8))
      glow(rock, 0, 0, 0, 0xff5a11, 5.4, 5.4, 1.24)
      for (let k = 0; k < 6; k++) glow(rock, 0, k * 0.42, -k * 0.51, 0xff7221, 1.97, 2, 0.62 - k * 0.081)
      const dust = group(rock)
      dust.name = 'collision'
      for (let k = 0; k < 17; k++)
        oval(dust, ember, r() * 6 - 3, r() * 4, r() * 6 - 3, 0.074, 0.17, 0.074)
      bake(dust)
      this.rocks.push(rock)
    }
    for (let j = 0; j < 35; j++) {
      const a = j * 2.4,
        radius = 510 + r() * 330
      const geo = new T.SphereGeometry(1, 32, 18),
        aPos = geo.attributes.position
      for (let k = 0; k < aPos.count; k++) {
        const f =
          Math.sin(aPos.getX(k) * 22) * 0.055 +
          Math.cos(aPos.getZ(k) * 29) * 0.085 +
          Math.sin(aPos.getY(k) * 11) * 0.119
        aPos.setY(k, aPos.getY(k) * (1 + f))
      }
      geo.computeVertexNormals()
      const m = mesh(g, geo, surface(0x182135), X + Math.sin(a) * radius, -64, Math.cos(a) * radius)
      m.scale.set(160 + r() * 169, 155 + r() * 101, 154)
      m.rotation.z = (r() - 0.5) * 0.55
    }
    this.rt = new T.WebGLRenderTarget(320, 180)
    const mat = basic(0xffffff)
    mat.map = this.rt.texture
    mat.color.multiplyScalar(0.65)
    mat.depthTest = false
    mat.depthWrite = false
    mat.fog = false
    this.inset = mesh(g, new T.PlaneGeometry(1, 1), mat)
    this.inset.frustumCulled = false
    this.inset.renderOrder = 500
    mat.transparent = true
    const dirt = painted(512, 256, (c) => {
      for (let i = 0; i < 1600; i++) {
        c.fillStyle = 'rgba(64,48,32,' + (0.1 + r() * 0.8) + ')'
        c.fillRect(r() * 512, r() * 256, 1 + r() * 4, r() * 4)
      }
    })
    const grime = basic(0xffffff)
    grime.map = dirt
    grime.transparent = true
    mesh(this.panel.g, new T.PlaneGeometry(3.31, 1.68), grime, 0, 0.14, -1.22).name = 'grime'
    this.root.visible = false
  }
  enter() {
    const h = this.w.heli
    this.root.visible = true
    h.enter()
    this.ash = 0
    this.overheated = 0
    this.heat = 423
    this.elapsed = 0
    this.returning = false
    this.status = ''
    this.rescues = 0
    this.next = 0
    const z = params.has('vent') ? 88 : params.has('low') ? 235 : 181
    h.p.set(X, island(X, z) + (z === 88 ? 30 : z === 235 ? 8 : 19), z)
    if (params.has('vent')) h.p.y = 211
    this.w.yaw = params.has('low') ? 0.79 : 0.24
    this.w.pitch = params.has('vent') ? -0.45 : -0.265
    this.slow = 1
    this.place()
  }
  place() {
    const h = this.w.heli,
      i = this.rescues,
      [x, z] = [
        [2, 147],
        [32, 123],
        [58, 87],
        [51, 39],
        [9, 69],
      ][i]
    h.rescue.visible = true
    h.rescued = false
    h.carrying = false
    h.winching = false
    h.cable = 0
    h.rescue.position.set(X + x, island(X + x, z) + 0.36, z)
    h.rescue.add(h.person)
    h.person.position.set(0, 0.32, 0)
  }
  tick(dt: number) {
    if (this.status) {
      if (!this.w.studio.open) session.finish(this.status, this.elapsed, this.rescues === 5)
      return
    }
    const w = this.w,
      h = w.heli,
      p = h.p,
      t = w.t,
      alt = Math.max(0, island(p.x, p.z)),
      r = Math.hypot(p.x - X, p.z)
    this.elapsed += dt
    const danger = clamp((105 - r) / 55, 0, 1),
      hot = clamp(1 - (p.y - alt) / 36, 0, 1)
    this.ash = clamp(this.ash + (danger * 4.9 - 0.48) * dt, 0, 100)
    this.heat = clamp(this.heat + dt * (danger * 30 + hot * 26 - 14), 397, 950)
    h.power = clamp(
      1 - Math.max(0, this.ash - 68) * 0.016 - Math.max(0, this.heat - 770) * 0.002,
      0.21,
      1,
    )
    this.warning =
      h.power < 0.96
        ? 'POWER LOSS'
        : this.heat > 720
          ? 'HIGH TEMPERATURE'
          : this.ash > 55
            ? 'ASH WARNING'
            : ''
    this.overheated = this.overheated >= 8 || this.heat >= 900 ? this.overheated + dt : Math.max(0, this.overheated - dt * 2)
    if (this.overheated > 0) this.warning = 'COOL ENGINE · ' + Math.max(0, Math.ceil(8-this.overheated)) + ' S'
    if (this.overheated >= 8) {
      h.power = 0
      this.warning = 'ENGINE FAILURE'
      h.v.y = Math.min(h.v.y, -16)
    }
    if (r > 665) this.returning = true
    if (r < 580) this.returning = false
    if (r > 625) this.warning = 'PAST SHORE · TURN BACK'
    if (this.returning) {
      this.warning = 'RETURNING TO ISLAND'
      h.heading = Math.atan2(p.x - X, p.z)
      w.yaw = 0
    }
    h.tick(dt, alt, true, danger * (1 + Math.sin(t * 1.65)) * 1.68, this.returning)
    if (this.overheated >= 8 && p.y <= alt + 1.62) this.status = 'ENGINE OVERHEATED'
    if (h.rescued && !this.status) {
      this.rescues++
      if (this.rescues === 5) this.status = 'ALL GROUPS SAFE'
      else this.place()
    }
    if (!this.status && this.elapsed > 210) this.status = 'ERUPTION PEAKED'
    if (this.status && !w.studio.open) session.finish(this.status, this.elapsed, this.rescues === 5)
    this.flash.position.copy(p)
    this.flash.position.y -= 3.4
    this.flash.intensity = 97 + hot * 88 + Math.sin(t * 5) * 17
    w.hemi.intensity = 1.56
    w.light.intensity = 2.29
    w.light.position.set(-47, 55, -25)
    w.fog.color.set(0x243148)
    w.fog.density = 0.0028 + this.ash * 0.000047
    env.bolt.value = Math.exp(-(((t % 8) - 4) ** 2) * 47) * 0.68
    weather.strength.value = 0.005
    w.sea.beam.z = 0
    haze.value = (0.00088 + hot * 0.003) * (session.active === 'Low' ? 0.26 : 1)
    this.sparks.geometry.setDrawRange(
      0,
      session.active === 'High' ? 20000 : session.active === 'Medium' ? 10000 : 4000,
    )
    this.column.visible = session.active === 'High'
    this.smoke.forEach((s, i) => {
      s.visible = session.active !== 'Low' || i % 3 === 0
      const a = (t * 0.085 + i / 45) % 1
      s.position.set(
        X + Math.sin(i * 43) * (18 + 32 * a) + a * a * 74,
        167 + a * 236,
        Math.cos(i * 21) * 27,
      )
      s.scale.setScalar(40 + 138 * a)
      s.material.rotation = a * 1.81 + i
      s.material.opacity = 0.38 * Math.sin(a * Math.PI)
      s.material.color.setRGB(1.48, 0.24, 0.043).lerp(new T.Color(0x4b5165), clamp(a * 2.5, 0, 1))
    })
    this.rocks.forEach((o, i) => {
      const a = (t + i * 1.13) % 7.91
      const d = a - 2.7
      if (
        a < 2.7 &&
        a > 1.76 &&
        Math.abs(p.z - (i === 0 ? 181 : 145 + 22 * Math.sin(i * 23))) < 14 &&
        Math.abs(p.x - X) < 23
      )
        this.warning = 'HOT ROCK   ·   MOVE SIDEWAYS'
      const z = i === 0 ? 181 : 145 + 22 * Math.sin(i * 23)
      o.position.set(
        X + d * 14 + Math.sin(i * 47) * 4,
        island(X, z) + 22 - d * 12 - 6 * d * d,
        z - d * 9,
      )
      const floor = island(o.position.x, o.position.z),
        depth = floor - o.position.y
      o.visible = a > 0.15 && depth < 12
      const dust = o.getObjectByName('collision')!
      dust.visible = depth > 0
      if (dust.visible) {
        dust.scale.setScalar(depth * 0.13)
        dust.position.y = depth
        dust.rotation.z = -d * 2
      }
      o.rotation.z = depth > 0 ? 0 : d * 2
      if (o.visible && o.position.distanceTo(p) < 2.9) {
        this.heat = Math.min(945, this.heat + dt * 431)
        this.warning = 'IMPACT'
      }
    })
    if (session.active !== 'Low' || h.view === 1)
      this.panel.update(
        [
          p.y - alt,
          this.heat,
          h.power * 99,
          h.model.root.rotation.z,
          54 + h.v.length() * 1.6,
          this.ash,
          (((360 - (h.heading * 180) / Math.PI) % 360) + 360) % 360,
        ],
        h.model.root.rotation.z,
      )
    const glass = this.panel.g.getObjectByName('grime') as T.Mesh
    ;(glass.material as T.MeshBasicMaterial).opacity = 0.14 + this.ash * 0.007
    const d = h.rescue.position
      .clone()
      .sub(h.p)
      .applyAxisAngle(new V(0, 1, 0), -h.heading)
    const bearing = Math.round((Math.atan2(d.x, -d.z) * 180) / Math.PI)
    const goal =
      this.status ||
      (h.carrying
        ? 'LIFTING'
        : h.nearest < 4.5
          ? 'LOWER WINCH   ·   F'
          : Math.round(h.nearest) + ' M   ' + (bearing < 0 ? 'L' : 'R') + Math.abs(bearing) + '°')
    w.info(
      'Ash Run   /   ' + this.rescues + ' of 5',
      goal +
        '   ·   ' +
        Math.max(0, Math.ceil(210 - this.elapsed)) +
        ' S   ·   ' +
        Math.round(p.y - alt) +
        ' M AGL\n' +
        Math.round(this.heat) +
        ' °C    ASH ' +
        Math.round(this.ash) +
        '%   ' +
        this.warning,
      'WASD   Fly    ·    Space / Shift   Lift / descend    ·    Q / E   Strafe    ·    F   Winch    ·    C   Camera    ·    R   Retry',
    )
  }
  drawMini() {
    const { camera: cam, heli: h, gl, scene, t } = this.w
    const panel = this.panel.g,
      root = h.model.root
    this.w.hud.classList.toggle('inside', h.view === 1)
    this.inset.visible = false
    if (this.w.studio.open) {
      panel.visible = h.view === 1 && !this.w.studio.external
      panel.position.copy(cam.position)
      panel.quaternion.copy(cam.quaternion)
      return
    }
    const mini = this.mini,
      show = session.active !== 'Low' && !params.has('noInset')
    if (show && (t >= this.next || this.quick !== (h.view === 1))) {
      this.quick = h.view === 1
      this.next = t + 1 / 15
      if (h.carrying) {
        mini.position.copy(h.person.position).add(new V(3, -0.34, 3))
        mini.lookAt(root.position)
        root.visible = true
        panel.visible = false
      } else if (h.view === 1) {
        mini.position.copy(h.p).add(new V(11, 6, 12))
        mini.lookAt(h.p)
        root.visible = true
        panel.visible = false
      } else {
        mini.position.copy(h.p).add(forward(h.heading).multiplyScalar(1.7))
        mini.rotation.set(-0.16, h.heading, 0, 'YXZ')
        root.visible = false
        panel.visible = true
        panel.position.copy(mini.position)
        panel.quaternion.copy(mini.quaternion)
      }
      const before = gl.getRenderTarget()
      gl.setRenderTarget(this.rt)
      gl.clear(true, true, true)
      gl.render(scene, mini)
      gl.setRenderTarget(before)
    }
    root.visible = h.view !== 1
    panel.visible = h.view === 1
    panel.position.copy(cam.position)
    panel.quaternion.copy(cam.quaternion)
    if (show) {
      const H = 2 * Math.tan((cam.fov * Math.PI) / 360),
        W = H * cam.aspect
      const width = Math.min(0.22 * W, H * 0.45),
        height = (width * 9) / 16
      this.inset.visible = true
      this.inset.scale.set(width, height, 1)
      this.inset.position
        .set(0.482 * W - width / 2, this.w.touch.matches
          ? (innerWidth > innerHeight ? .5 * H - 58 * H / innerHeight - height / 2 : -.5 * H + 116 * H / innerHeight + height / 2)
          : h.view === 1 ? 0.33 * H - height / 2 : -0.386 * H + height / 2, -1)
        .applyQuaternion(cam.quaternion)
        .add(cam.position)
      this.inset.quaternion.copy(cam.quaternion)
    }
  }
}
