import { albedo, normalMap, ormMap, atlas } from '../assets'
import { session } from '../profile'
import * as T from 'three'
import { V, mesh } from '../art'
import { env, noiseGLSL } from '../city'
import { weather } from '../weather'
import { safe } from '../motion'
export function flood(scene: T.Scene, gl: T.WebGLRenderer) {
  const rt = new T.WebGLRenderTarget(720, 405, { type: safe ? T.UnsignedByteType : T.HalfFloatType }),
    mirror = new T.PerspectiveCamera()
  const matrix = new T.Matrix4(),
    motion = new T.Vector4(),
    axis = new T.Vector2(),
    beam = new T.Vector3(),
    air = new T.Vector4()
  const material = new T.ShaderMaterial({
    uniforms: {
      ...env,
      reflection: { value: rt.texture },
      proj: { value: matrix },
      ship: { value: motion },
      axis: { value: axis },
      lamp: { value: beam },
      air: { value: air },
      rain: weather.strength,
    },
    vertexShader: `varying vec3 world;void main(){vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:
      noiseGLSL +
      `
 uniform float time,bolt,dawn,rain;uniform sampler2D reflection;uniform mat4 proj;uniform vec4 ship,air;uniform vec3 lamp;uniform vec2 axis;varying vec3 world;
 void main(){
 vec2 p=world.xz,drift=p+vec2(time*.43,-time*.8);
 vec2 flow=vec2(noise(drift*3.9),noise(p*9.4+time*.56))-.5;
 float grain=noise(p*47.)-.5;
 vec2 offset=p-ship.xy;
 float dz=dot(offset,axis),dx=abs(dot(offset,vec2(-axis.y,axis.x)));
 float d=length(world-cameraPosition);
 float wake=exp(-abs(dx-(1.+max(0.,2.-dz)*.28))*3.6)*smoothstep(-15.,0.,dz)*(1.-smoothstep(1.,2.7,dz))*ship.z;
 float head=max(0.,1.-dx/(1.62+dz*.146))*smoothstep(1.,3.,dz)*(1.-smoothstep(2.,24.,dz))*ship.w;
 float a=length(p-air.xy),rotor=sin(a*5.-time*9.)*exp(-abs(a-3.6)*.42)*air.w;
 float spot=exp(-length(p-lamp.xy)*.66)*lamp.z;
 vec4 q=proj*vec4(world,1.); vec2 uv=q.xy/q.w*.5+.5;
 vec2 deform=(flow*.026+grain*.009)*vec2(.32,1.)*(.48+.64*rain)+rotor*.017+wake*flow*.11;
 vec3 refl=texture2D(reflection,clamp(uv+deform,.002,.998)).rgb;
 vec3 base=mix(vec3(.003,.022,.039),vec3(.009,.088,.136),dawn);
 vec3 c=base+min(refl,vec3(3.5))*(.38+.27*grain+rain*.05)+vec3(.3,.7,.97)*max(.0,wake+rotor*.25)*(.59+grain)+vec3(1.,.8,.39)*head*.95+vec3(.55,.93,1.)*spot;
 if(dawn>.3)c=mix(c,base*.92+min(refl,vec3(2.))*vec3(.24,.32,.39)+.029*grain,dawn);
 vec3 ray=normalize(world-cameraPosition);
 c+=dawn*vec3(1.,.61,.14)*pow(max(0.,dot(ray,normalize(vec3(-.166,-.159,-1.)))),280.)*(.85+grain*1.6);
 c+=vec3(.6,.72,1.)*(bolt*.61+smoothstep(.81,1.,noise(p*34.+time*.19))*rain*.18);
 c=mix(c,mix(vec3(.025,.052,.115),vec3(.41,.56,.61),dawn),smoothstep(320.,2550.,d));
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  })
  const plane = mesh(scene, new T.PlaneGeometry(12000, 12000), material)
  plane.rotation.x = -Math.PI / 2
  // The lower presets sample the filtered sky instead of drawing a second scene.
  const openWater = new T.MeshStandardMaterial({ color: 0x102d42, metalness: 0.36, roughness: 0.145 })
  openWater.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, weather, material.uniforms, {
      ripples: { value: atlas('raindrops_normal_512') },
    })
    s.vertexShader =
      'varying vec3 seaP;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      seaP=(modelMatrix*vec4(position,1.)).xyz;
    `,
      )
    s.fragmentShader =
      `
      varying vec3 seaP;uniform sampler2D ripples;
      uniform float time,rain,dawn;uniform vec4 ship,air;uniform vec3 lamp;uniform vec2 axis;
    ` +
      s.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `
      #include <normal_fragment_maps>
      vec2 p=seaP.xz;
      vec2 n=texture2D(ripples,p*.25+time*vec2(.012,.02)).rg-.5;
      normal=normalize(normal+vec3(n*rain*.22+.013*sin(p.xy*.61+time),0.));
      diffuseColor.rgb+=dawn*vec3(.007,.077,.108);
      vec2 off=p-ship.xy;
      float dz=dot(off,axis),dx=abs(dot(off,vec2(-axis.y,axis.x)));
      float wake=exp(-abs(dx-(1.+max(0.,2.-dz)*.28))*3.6)*smoothstep(-15.,0.,dz)*(1.-smoothstep(1.,2.7,dz))*ship.z;
      float a=length(p-air.xy);
      float rotor=sin(a*5.-time*9.)*exp(-abs(a-3.6)*.42)*air.w;
      totalEmissiveRadiance+=vec3(.36,.78,.95)*(wake*.45+max(0.,rotor)*.1+exp(-length(p-lamp.xy)*.66)*lamp.z);
    `,
      )
  }
  const asphalt = new T.MeshStandardMaterial({ roughness: 0.47, metalness: 0.06 })
  const planar = { value: 1 }
  asphalt.onBeforeCompile = (s) => {
    const fields = {
      mainRoad: { value: albedo('wet_asphalt') },
      verge: { value: albedo('wet_ground') },
      sideRoad: { value: albedo('cracked_road') },
      mainSurface: { value: normalMap('wet_asphalt') },
      sideSurface: { value: normalMap('cracked_road') },
      mainOrm: {value:ormMap('wet_asphalt')},
      sideOrm: {value:ormMap('cracked_road')},
      maskMap: { value: atlas('puddle_mask_1k') },
      waveMap: { value: atlas('raindrops_normal_512') },
      planar,
    }
    Object.assign(s.uniforms, weather, material.uniforms, fields)
    s.vertexShader =
      'varying vec3 roadP;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
     #include <begin_vertex>
     roadP=(modelMatrix*vec4(position,1.)).xyz;
   `,
      )
    s.fragmentShader =
      `
    varying vec3 roadP;uniform float time,wet,rain,planar;
    uniform vec4 lights[8],axes[8],tailLamps[4];
    uniform vec4 ship,air;uniform vec3 lamp;uniform vec2 axis;
    uniform mat4 proj;
    uniform sampler2D reflection, verge,mainRoad,sideRoad,mainSurface,sideSurface,mainOrm,sideOrm,maskMap,waveMap;
   ` +
      s.fragmentShader
        .replace(
          '#include <normal_fragment_maps>',
          `
     #include <normal_fragment_maps>
     vec2 p=roadP.xz;
     vec2 tile=p*vec2(.2,-.2);
     float side=smoothstep(6.6,7.35,abs(mod(p.x,48.)-24.));
     vec3 road=mix(texture2D(mainRoad,tile).rgb,texture2D(sideRoad,tile).rgb,side);
     vec2 edges=abs(mod(p,48.)-24.);
     float vergeMix=smoothstep(6.58,7.04,min(edges.x,edges.y));
     road=mix(road,texture2D(verge,tile).rgb,vergeMix);
     vec3 field=mix(texture2D(mainSurface,tile).rgb,texture2D(sideSurface,tile).rgb,side);
     vec3 orm=mix(texture2D(mainOrm,tile).rgb,texture2D(sideOrm,tile).rgb,side);
     road*=mix(.66,1.,orm.r);
     metalnessFactor=orm.b;
     float flooded=smoothstep(46.,175.,abs(p.x));
     float puddle=max(flooded,texture2D(maskMap,p/12.).r);
     vec2 a=texture2D(waveMap,mat2(.8,.6,-.6,.8)*p*.54+time*vec2(.031,.057)).rg;
     vec2 b=texture2D(waveMap,mat2(-.6,.8,-.8,-.6)*p*.81+time*vec2(-.04,.016)).rg;
     vec2 small=(a+b-1.)*rain;
     vec2 delta=p-ship.xy;
     float dz=dot(delta,axis),dx=abs(dot(delta,vec2(-axis.y,axis.x)));
     float wake=exp(-abs(dx-(1.+max(0.,2.-dz)*.28))*3.6)*smoothstep(-15.,0.,dz)*(1.-smoothstep(1.,2.7,dz))*ship.z;
     float rotor=sin(length(p-air.xy)*5.-time*9.)*exp(-abs(length(p-air.xy)-3.6)*.42)*air.w;
     vec2 ripple=(field.rg-.5)*mix(.88,.084,puddle)+small*(.028+.066*puddle)+.012*rotor+.11*wake;
     normal=normalize(normal+mat3(viewMatrix)*vec3(ripple.x,0.,-ripple.y));
     roughnessFactor=mix(.35+orm.g*.16+.04*(1.-wet),.15-wet*.084,puddle);
     diffuseColor.rgb=(road+.008)*vec3(.29,.35,.44)*(1.-wet*.26)*mix(1.,.6,puddle);
   `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
     vec4 q=proj*vec4(roadP,1.);
     vec2 uv=q.xy/max(q.w,.001)*.5+.5;
     float graze=1.-abs(dot(normalize(cameraPosition-roadP),vec3(0.,1.,0.)));
     float grit=clamp((road.g-road.r)*2.+road.g*2.,0.,1.);
     if(planar>.5){
      outgoingLight*=mix(vec3(.3,.35,.43),vec3(.11,.15,.21),puddle);
      vec2 shift=(field.xy-.5)*vec2(.022,.34)*mix(1.,.26,puddle)+small*vec2(.019,.082)+vec2(.005,.025)*(rotor+wake);
      vec2 at=clamp(uv+shift,.001,.999);
      float breakup=smoothstep(.18,.79,grit*.55+orm.g*.55+small.x*.37);
      vec2 blur=vec2(.0007,mix(.025,.0035,puddle)*(1.+breakup));
      vec3 mirror=texture2D(reflection,at).rgb*.54+.23*(texture2D(reflection,at-blur).rgb+texture2D(reflection,at+blur).rgb);
      vec3 neon=max(mirror-.13,vec3(0.));
      outgoingLight+=(min(mirror,vec3(4.3))+.6*min(neon,vec3(2.4)))*(.41+graze*.61)*mix(.12+.39*breakup,.79,puddle)*(.64+.36*wet);
     }else{
      // Without the planar pass the HDR probe supplies the entire specular term.
      // Pick up the distant sky and tint the wet surface under nearby lamps.
      outgoingLight*=mix(vec3(.95,1.08,1.29),vec3(2.4,2.86,3.45),puddle);
      vec2 viewDir=normalize(cameraPosition.xz-p+vec2(.0001));
      vec2 across=vec2(-viewDir.y,viewDir.x);
      float scatter=clamp(.51+.85*small.x+1.3*(field.g-.5),.04,1.2);
      vec3 spill=vec3(0.);
      for(int j=0;j<8;j++){
       vec2 deltaLamp=lights[j].xz-p;
       float lateral=dot(deltaLamp,across)+(scatter-.5)*.54;
       float along=dot(deltaLamp,viewDir);
       float beamFalloff=step(.1,abs(lights[j].w))*smoothstep(-15.,-4.,along)*(1.-smoothstep(0.,2.,along));
       float width=abs(lateral);
       bool head=axes[j].w>.7;
       if(head){
        beamFalloff*=smoothstep(.19,.83,dot(axes[j].xz,viewDir));
        width=abs(width-.69);
       }
       vec3 hue=lights[j].w<0.?vec3(.92,.39,.104):vec3(.28,.61,.94);
       spill+=hue*beamFalloff/(1.+width*width*(head?8.:3.3)+along*along*.052);
       if(j<4){
        vec2 back=tailLamps[j].xy-p;
        float ox=abs(dot(back,across)+(scatter-.55)*.45)-tailLamps[j].z;
        float oz=dot(back,viewDir);
        float fading=smoothstep(-9.,-1.,oz)*(1.-smoothstep(0.,1.,oz));
        spill+=vec3(1.,.015,.003)*tailLamps[j].w*fading/(1.+ox*ox*12.+oz*oz*.096);
       }
      }
      outgoingLight+=spill*scatter*(.32+.68*puddle)+vec3(.007,.015,.026)*graze*(.39+.54*scatter);
     }
     outgoingLight+=vec3(.49,.8,1.)*(wake*.4+rotor*.07+exp(-length(p-lamp.xy)*.66)*lamp.z);
     float haze=smoothstep(6.,68.,length(cameraPosition-roadP));
     outgoingLight=mix(outgoingLight,vec3(.035,.081,.105),.38*haze);
     #include <opaque_fragment>
   `,
        )
  }
  const road = mesh(scene, plane.geometry, asphalt)
  road.receiveShadow = true
  road.rotation.x = plane.rotation.x
  road.visible = false
  let tick = 0, reflectedAt = -1
  mirror.layers.set(1)
  const dir = new V()
  return {
    motion,
    beam,
    air,
    axis,
    plane,
    rt,
    hideRoad() {
      road.visible = false
      plane.visible = true
      plane.material = openWater
    },
    update(c: T.PerspectiveCamera, interval: number, street = false, t = 0) {
      road.visible = street
      plane.visible = !street
      const medium = street && session.active === 'Medium' && session.reflect
      planar.value = +((session.active === 'High' || medium) && !safe)
      plane.material = planar.value ? material : openWater
      if (!planar.value) {
        reflectedAt = -1
        return
      }
      const w = interval === 1 ? 768 : interval === 2 ? 512 : 320
      if (street) {
        const divisor = medium ? 4 : 2
        const width = Math.ceil(gl.domElement.width / divisor),
          height = Math.ceil(gl.domElement.height / divisor)
        // Reproject the last image in world space between mirror passes.
        // A resize, restart or new preset must paint a fresh target first.
        if (rt.width !== width || rt.height !== height) rt.setSize(width, height)
        else if (t > reflectedAt && t - reflectedAt < 1 / (medium ? 20 : 40)) return
        reflectedAt = t
      } else if (import.meta.env.DEV && new URLSearchParams(location.search).has('film')) {
        interval = 1
        if (rt.width !== gl.domElement.width || rt.height !== gl.domElement.height)
          rt.setSize(gl.domElement.width, gl.domElement.height)
      } else if (rt.width !== w) rt.setSize(w, (w * 9) / 16)
      if (!street) {
        reflectedAt = -1
        if (++tick % interval !== 1 && interval > 1) return
      }
      mirror.position.copy(c.position)
      mirror.position.y = 2 * plane.position.y - c.position.y
      c.getWorldDirection(dir)
      dir.y *= -1
      mirror.up.set(0, -1, 0)
      mirror.lookAt(dir.add(mirror.position))
      mirror.projectionMatrix.copy(c.projectionMatrix)
      mirror.updateMatrixWorld(true)
      matrix.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)
      const target = gl.getRenderTarget()
      gl.setRenderTarget(rt)
      gl.clear(true, true, true)
      gl.render(scene, mirror)
      gl.setRenderTarget(target)
    },
  }
}
