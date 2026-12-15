import * as T from 'three'
import { basic, cyl, group, mesh, surface, V } from '../art'
import { env } from '../city'

// Local to the tea counter. The kettle, cups and steam share the market's
// static batches. Only the wisps change from frame to frame.
export function teaService(stall: T.Group, handle: T.Material) {
  const kettle = group(stall, .52, 1.202, .181)
  const steel = surface(0xd6c9ae, .206, .67)
  const clay = surface(0xcb6534, .81, .04)
  clay.emissive.setHex(0x421605)
  const profile = [
    [.109, 0],
    [.148, .019],
    [.151, .055],
    [.162, .153],
    [.143, .214],
    [.104, .236],
    [.113, .25],
    [.111, .266],
    [.037, .285],
    [0, .285],
  ]
  mesh(kettle, new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 24), steel)
  cyl(kettle, handle, 0, .296, 0, .036, .034)
  const spout = new T.CatmullRomCurve3([
    new V(.119, .072, 0),
    new V(.205, .112, 0),
    new V(.248, .227, 0),
    new V(.304, .274, 0),
  ])
  mesh(kettle, new T.TubeGeometry(spout, 10, .029, 8), steel)
  const grip = new T.CatmullRomCurve3([
    new V(-.13, .07, 0),
    new V(-.241, .118, 0),
    new V(-.237, .243, 0),
    new V(-.117, .21, 0),
  ])
  mesh(kettle, new T.TubeGeometry(grip, 14, .021, 8), handle)
  for (const x of [-.88, -.665, -.45, -.235]) {
    cyl(stall, clay, x, 1.105, 1.034, .059, .12, .039)
    cyl(stall, clay, x, 1.165, 1.034, .065, .018)
    cyl(stall, handle, x, 1.175, 1.034, .053, .002)
  }
  const steam = basic(0xffe7c6)
  steam.depthWrite = false
  steam.transparent = true
  steam.blending = T.AdditiveBlending
  steam.onBeforeCompile = (s) => {
    s.uniforms.time = env.time
    s.vertexShader = 'varying vec2 steamUV;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n steamUV=uv;')
    s.fragmentShader = 'varying vec2 steamUV;uniform float time;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      float h=steamUV.y;
      float drift=h*12.-time*2.6;
      float x=steamUV.x-.5-h*(.11*sin(drift)+.09*cos(1.3*drift+h*5.));
      float body=exp(-pow(abs(x)/(.048+.216*h),2.));
      diffuseColor.a*=.42*body*smoothstep(0.,.08,h)*(1.-h)*(.66+.33*cos(drift+5.*x));
    `,
      )
  }
  mesh(kettle, new T.PlaneGeometry(.49, .74), steam, .305, .638, 0)
}
