import * as T from 'three'
import { random } from './art'

// A seamless field of coarse mildew, fine mottling and rain streaks. All three
// character types share the same texture. It never needs a network request.
function weathering() {
  const size = 256, pixels = new Uint8Array(size * size * 4), rng = random(91273)
  function layer(cols: number, rows: number) {
    const a = Float32Array.from({ length: cols * rows }, rng)
    const at = (x: number, y: number) => a[(y % rows) * cols + x % cols]
    return (x: number, y: number) => {
      const u = x * cols / size, v = y * rows / size, i = Math.floor(u), j = Math.floor(v)
      const s = T.MathUtils.smoothstep(u - i, 0, 1), t = T.MathUtils.smoothstep(v - j, 0, 1)
      return T.MathUtils.lerp(
        T.MathUtils.lerp(at(i, j), at(i + 1, j), s),
        T.MathUtils.lerp(at(i, j + 1), at(i + 1, j + 1), s),
        t,
      )
    }
  }
  const broad = layer(9, 9), spots = layer(28, 28), grain = layer(85, 85), runs = layer(82, 5)
  for (let i = 0; i < size * size; i++) {
    const x = i % size, y = Math.floor(i / size), n = grain(x, y)
    pixels[i * 4] = 255 * (.48 * broad(x, y) + .29 * spots(x, y) + .15 * n + .08 * rng())
    pixels[i * 4 + 1] = 255 * (.67 * n + .33 * rng())
    pixels[i * 4 + 2] = 255 * (.78 * runs(x, y) + .22 * n)
    pixels[i * 4 + 3] = 255
  }
  const tex = new T.DataTexture(pixels, size, size)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.generateMipmaps = true
  tex.minFilter = T.LinearMipMapLinearFilter
  tex.magFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}

let grime: T.DataTexture | undefined

// Work in the head's bind coordinates, before animation. Decay follows the
// skin when the jaw, limbs and neck move, including on simplified meshes.
export function infectedMaterial(mesh: T.SkinnedMesh, kind: string, dye: number, outfit: number) {
  const mat = (mesh.material as T.MeshStandardMaterial).clone()
  const head = mesh.skeleton.getBoneByName('head')!
  const toHead = mesh.skeleton.boneInverses[mesh.skeleton.bones.indexOf(head)]
  const ratio = .033 / mesh.skeleton.getBoneByName('eye_L')!.position.x
  const light = kind === 'walker'
    ? [1.28, 3.7, 2.6]
    : kind === 'runner'
    ? [5.4, .39, .085]
    : [6, 2.2, .1]
  mat.roughness = .49
  mat.metalness = .06
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      toHead: { value: toHead },
      ratio: { value: ratio },
      rotMap: { value: grime ??= weathering() },
      eyeTint: { value: new T.Vector3(...light) },
      outfit: { value: outfit },
      dye: { value: new T.Color(dye) },
    })
    shader.vertexShader = 'uniform mat4 toHead;uniform float ratio;varying vec3 vRest;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      vRest=(toHead*vec4(position,1.)).xyz * ratio;`,
      )
    shader.fragmentShader = `
      varying vec3 vRest;
      uniform sampler2D rotMap;
      uniform vec3 eyeTint, dye;
      uniform float outfit;
      float patchAt(vec2 xy,vec2 scale){
        return length(xy/scale);
      }
    ` + shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
      vec3 p=vRest;
      vec2 uvRot=p.xy+vec2(.43,.29)*p.z+vec2(.39,.18)*outfit;
      float arm=smoothstep(.25,.41,abs(p.x));
      vec3 grit=texture2D(rotMap,uvRot*1.47).rgb;
      vec3 spot=texture2D(rotMap,uvRot*5.71).rgb;
      grit=mix(grit,texture2D(rotMap,vMapUv*2.25).rgb,arm);
      spot=mix(spot,texture2D(rotMap,vMapUv*6.12).rgb,arm);
      float wear=.64*grit.r+.36*spot.g;
      float cuff=outfit==1.||outfit==4.?.335:.453;
      float exposed=smoothstep(cuff-.02,cuff+.02,abs(p.x)+.11*(grit.r-.5));
      if(outfit==4.) exposed=max(exposed,smoothstep(.89,.95,-p.y)*(1.-smoothstep(1.44,1.5,-p.y)));
      float scalp=smoothstep(-.135,-.065,p.y)*(1.-smoothstep(.087,.12,p.y+spot.r*.03-.014));
      float skin=max(exposed,scalp);
      float lum=dot(diffuseColor.rgb,vec3(.26,.59,.15));
      vec3 flesh=mix(vec3(.135,.116,.117),vec3(.57,.68,.57),smoothstep(.21,.71,wear));
      flesh*=(.52+.52*sqrt(lum)+.33*spot.g)*(1.-arm*.31);
      vec3 cloth=mix(diffuseColor.rgb,vec3(lum),.35)*dye*(.42+grit.r);
      // Frayed slashes, stained cuffs and splash marks at shin height.
      float flip=mod(outfit,2.)<.5?1.:-1.;
      vec2 rip=vec2(p.x*flip-.081*sin(outfit*2.),p.y+.41+.14*sin(outfit*2.8))+vec2(.015,.025)*(grit.rg-.5);
      rip.y+=(.49-.22*outfit)*rip.x+.011*sin(rip.x*38.)+.037*(spot.r-.5);
      float hole=min(patchAt(rip,vec2(.116,.012)),patchAt(rip+vec2(.045,.047),vec2(.079,.009)));
      hole=min(hole,patchAt(vec2(p.x*flip-.17,p.y+.67+.095*cos(outfit*2.))+.039*(grit.rg-.5),vec2(.038,.046)));
      hole=min(hole,patchAt(vec2(p.x*flip+.124,p.y+1.15+.084*sin(outfit))+.043*(grit.rg-.5),vec2(.047,.032)));
      if(outfit==1.||outfit==3.) hole+=.63;
      float torn=1.-smoothstep(.72,1.14,hole+.69*(spot.g-.5));
      cloth=mix(cloth,vec3(.33,.251,.19),.44*(1.-smoothstep(.03,.31,abs(hole-1.13))));
      vec3 body=mix(cloth,flesh,skin);
      body=mix(body,mix(.35*flesh,vec3(.049,.012,.013),spot.b),torn);
      float soaked=grit.b*.22+grit.r*.55+spot.r*.23+.096*step(p.y,-1.27);
      float collar=1.-smoothstep(.04,.26,length(p.xy+vec2(.003,.10)));
      float stain=smoothstep(.59,.73,soaked+collar*.133+.08*torn);
      body=mix(body,vec3(.083,.009,.014)*(.25+spot.g),stain*.92);
      float shine=0.;
      if(p.y>-.106 && p.z>.028 && abs(p.x)<.104){
        vec2 eye=vec2(abs(p.x)-.033,p.y-.049);
        eye.y+=-.18*eye.x;
        float socket=patchAt(eye,vec2(.032,.023))+.39*(spot.r-.5);
        float hollows=1.-smoothstep(.6,1.6,socket);
        float cheek=patchAt(vec2(abs(p.x)-.054,p.y-.001),vec2(.024,.028));
        body*=1.-.68*(1.-smoothstep(.17,1.4,cheek));
        float runs=(1.-smoothstep(.001,.057,.046-p.y)) * step(p.y,.043) *
          (1.-smoothstep(.005,.018,abs(eye.x)))*smoothstep(.35,.72,spot.b);
        body=mix(body,vec3(.012,.007,.014),max(hollows*.99,runs));
        float iris=patchAt(eye,vec2(.009,.007));
        float aa=clamp(fwidth(iris)*.6,.08,2.);
        shine=1.-smoothstep(.88-aa,1.04+aa,iris);
        shine*=.39+.61*smoothstep(.12,.49,iris);
        shine+=.105*(1.-smoothstep(.74,2.1,iris));
        // A sunken, crooked mouth with irregular, chipped teeth.
        vec2 lip=vec2(p.x+.002,p.y+.009+abs(p.x)*.17-.003*sin(p.x*138.));
        float mouth=patchAt(lip,vec2(.034,.022+.003*cos(outfit*2.)))+.24*(spot.g-.5);
        body=mix(body,vec3(.091,.011,.016)*spot.r,1.-smoothstep(.96,1.43,mouth));
        body=mix(body,vec3(.006,.002,.004),1.-smoothstep(.87,1.,mouth));
        float tooth=abs(fract(lip.x*128.+.02*sin(380.*lip.y))-.5);
        float enamel=step(.012+.008*(spot.b-.5),abs(lip.y))*step(tooth,.423)*step(mouth,.942);
        body=mix(body,vec3(.62,.54,.37)*(.31+spot.g),enamel);
      }
      diffuseColor.rgb=body*(.75+.49*spot.g);
      totalEmissiveRadiance+=eyeTint*shine+body*(.104+.074*skin);
    `,
    ).replace(
      '#include <roughnessmap_fragment>',
      `#include <roughnessmap_fragment>
      roughnessFactor=clamp(.24+.35*grit.b-.085*skin-.067*stain,.19,.59);
    `,
    ).replace(
      '#include <opaque_fragment>',
      `
      float edge=1.-abs(dot(normal,normalize(vViewPosition)));
      outgoingLight+=vec3(.045,.17,.195)*pow(max(0.,edge),3.)*(.52+grit.g);
      #include <opaque_fragment>`,
    )
  }
  return mat
}
