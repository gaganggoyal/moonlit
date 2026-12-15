import { teaService } from './chai'
import type { Stall } from './streetscape'
import * as T from 'three'
import { V, group, mesh, box, bake, painted, basic, surface, random } from '../art'
import { atlas, albedo, ormMap, normalMap, damp } from '../assets'

export function frontage(id: string, color: number, scale = 3, metal = 0.08) {
  const m = surface(color, 0.55, metal)
  const rgb = albedo(id),
    packed = ormMap(id),
    normals = normalMap(id)
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      stone: { value: rgb },
      micro: { value: packed },
      bumps: {value:normals},
      meters: { value: scale },
      wet: damp,
    })
    s.vertexShader =
      'varying vec2 tiles;uniform float meters;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
   #include <begin_vertex>
   tiles=(abs(normal.y)>.5?position.xz:vec2(abs(normal.z)>.5?position.x:position.z,position.y))/meters;
  `,
      )
    s.fragmentShader =
      'varying vec2 tiles;uniform sampler2D stone,micro,bumps;uniform float wet;\n' +
      s.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `
   #include <normal_fragment_maps>
   vec3 packedTex=texture2D(micro,tiles).rgb;
   diffuseColor.rgb*=texture2D(stone,tiles).rgb*(1.-wet*.23)*mix(.62,1.,packedTex.r);
   metalnessFactor=packedTex.b;
   roughnessFactor=clamp(.26+packedTex.g*.51-.25*wet,.14,.83);
   normal=normalize(normal+vec3((texture2D(bumps,tiles).rg-.5)*.73,0.));
  `,
      )
  }
  return m
}

// Shelves are behind the shop opening. The grille and deep counter give them parallax.
function display() {
  const r = random(2026)
  const picture = painted(1024, 512, (c) => {
    c.fillStyle = '#341b17'
    c.fillRect(0, 0, 1024, 512)
    for (let row = 0; row < 5; row++) {
      const y = 90 + row * 102
      const glow = c.createLinearGradient(0, y - 90, 0, y)
      glow.addColorStop(0, '#ffe0a4')
      glow.addColorStop(0.32, '#ad6b3d')
      glow.addColorStop(1, '#53251a')
      c.fillStyle = glow
      c.fillRect(0, y - 90, 1024, 90)
      let x = 0
      while (x < 1024) {
        const width = 14 + r() * 32,
          h = 32 + r() * 46,
          label = ['#dc4933', '#fff2ba', '#43998d', '#f7b03a', '#6b2933'][Math.floor(r() * 5)]
        for (let i = 0; i < r() * 6 + 1; i++) {
          c.fillStyle = '#361e1a'
          c.fillRect(x, y - h, width, h)
          c.fillStyle = label
          c.fillRect(x + 1, y - h + 6, width - 3, h - 13)
          c.fillStyle = '#ffeda1'
          c.fillRect(x - 1, y - h - 1, width + 1, 5)
          c.fillStyle = '#301413a0'
          c.fillRect(x + 3, y - h + 14, width - 6, 6)
          c.fillRect(x + width * 0.75, y - h + 5, width * 0.25, h - 6)
          c.fillStyle = '#ffffe56e'
          c.fillRect(x + 3, y - h + 7, 3, h - 9)
          c.fillRect(x + 5, y - 13, width * 0.5, 3)
          x += width + 1
        }
        x += r() * 26
      }
      c.fillStyle = '#de9969'
      c.fillRect(0, y, 1024, 4)
    }
    for (let i = 0; i <= 1024; i += 256) {
      c.fillStyle = '#2e1916'
      c.fillRect(i, 0, 10, 512)
    }
    const shade = c.createRadialGradient(524, 180, 80, 512, 196, 525)
    shade.addColorStop(0, '#ffbe680a')
    shade.addColorStop(1, '#150f16c4')
    c.fillStyle = shade
    c.fillRect(0, 0, 1024, 512)
  })
  const m = basic(0xffc087, 1.32)
  m.map = picture
  return m
}
export function market(scene: T.Scene, placements: Stall[]) {
  const rng = random(4884),
    floor = frontage('sidewalk', 0x99a5a6, 2.35),
    tiles = frontage('tiles', 0x8d8379, 1.75),
    patina = frontage('rusty_shutter', 0xaf9994, 2.7, 0.39),
    wall = frontage('plaster_wall', 0x837872),
    iron = frontage('painted_metal', 0x7b8291, 2.1, 0.36),
    roof = frontage('rusty_corrugated', 0xd2cebc, 2.4, 0.38),
    trim = surface(0x25232b, 0.38, 0.49),
    cable = basic(0x080b10),
    tube = basic(0xffd195, 3.5),
    shop = display(),
    neon = basic(0xffffff, 3.27)
  neon.map = atlas('neon_signs_atlas_1k', true)
  const dim = shop.clone(),
    blue = shop.clone()
  dim.color.setHex(0x936655)
  blue.color.setHex(0x979cba)
  const blocks: T.Group[] = []
  for (let zone = -3; zone <= 3; zone++) {
    const block = group(scene)
    blocks.push(block)
    for (let row = -1; row <= 1; row++) {
      const j = zone * 3 + row,
        z = j * 48
      for (const side of [-1, 1]) {
        const x = 24 + side * 6.97
        const shops = group(block, x, 0, z)
        shops.rotation.y = (-side * Math.PI) / 2
        box(shops, floor, 0, 0.16, 0.35, 24, 0.265, 2.64)
        box(shops, trim, 0, 0.23, 1.65, 24, 0.06, 0.07)
        box(shops, wall, 0, 2.18, -2.5, 22.7, 4.17, 2.43)
        box(shops, wall, 0, 3.68, -0.53, 22.65, 1.27, 1.5)
        box(shops, roof, 0, 4.36, -0.94, 23, 0.19, 3.11)
        box(shops, trim, 0, 4.54, 0.33, 23, 0.19, 0.14)
        for (let k = -2; k <= 2; k++) {
          const u = k * 4.47,
            stall = group(shops, u, 0, 0)
          const tea = j === -1 && side === -1 && k === 1
          const open = tea || (k + 2 * j + side + 61) % 3 === 0 || rng() > 0.65
          const sign = tea ? 0 : (j * 3 + k * 5 + side * 2 + 111) % 8
          placements.push({ x, z: z + side * u, side, open, tea, sign })
          box(stall, wall, -2.14, 1.66, -0.54, 0.24, 2.91, 1.36)
          box(stall, trim, 2.04, 1.68, 0.071, 0.068, 2.95, 0.068)
          if (open) {
            box(stall, tiles, 0, 0.295, -0.57, 4.23, 0.031, 1.67)
            const displayMat = tea || rng() > 0.51 ? shop : rng() > 0.5 ? blue : dim
            const rear = new T.PlaneGeometry(4.15, 2.52),
              coords = rear.attributes.uv
            if (!tea)
              for (let n = 0; n < coords.count; n++)
                coords.setXY(n, coords.getX(n) * 0.59 + (sign % 4) * 0.12, coords.getY(n) * 0.73 + 0.13)
            mesh(stall, rear, displayMat, 0, 1.68, -1.17)
            box(stall, iron, -0.4, 0.72, -0.17, 3.18, 0.83, 0.92)
            box(stall, trim, -0.4, 1.16, -0.15, 3.31, 0.084, 1.04)
            for (let b = 0; b < 4; b++)
              box(stall, trim, -1.99 + b * 1.05, 1.61, -0.078, 0.04, 2.55, 0.048)
            box(stall, tube, 0, 2.68, 0.14, 3.47, 0.055, 0.075)
            box(stall, trim, 0, 2.79, 0.14, 3.69, 0.11, 0.19)
          } else {
            box(stall, sign % 2 ? patina : iron, 0, 1.65, -0.18, 4.16, 2.69, 0.15)
          }
          if (tea) {
            teaService(stall, trim)
            // Small warm display case and a hand-lettered menu, inset behind the shutter rails.
            const menu = basic(0xffdfb9, 1.1)
            menu.map = painted(256, 320, (c) => {
              c.fillStyle = '#1b302e'
              c.fillRect(0, 0, 256, 320)
              c.strokeStyle = '#f7d38e'
              c.lineWidth = 6
              c.strokeRect(6, 6, 244, 308)
              c.textAlign = 'center'
              c.fillStyle = '#fed07e'
              c.font = 'bold 36px Georgia'
              c.fillText('रात की चाय', 128, 61, 226)
              c.fillStyle = '#fff3d2'
              c.font = 'bold 24px Arial'
              c.fillText('NIGHT MENU', 128, 98)
              c.font = '23px Georgia'
              c.textAlign = 'left'
              ;['Masala chai', 'Ginger tea', 'Bun maska', 'Toast'].forEach((text, i) => {
                c.fillText(text, 25, 151 + i * 42)
                c.fillText(['20', '25', '40', '35'][i], 195, 151 + i * 42)
              })
            })
            mesh(stall, new T.PlaneGeometry(0.72, 0.91), menu, 1.5, 2.03, 0.14)
            box(stall, trim, 1.5, 2.57, 0.1, 0.79, 0.06, 0.13)
            for (let a = 0; a < 2; a++) {
              box(stall, trim, -1.26, 1.35 + a * 0.32, 0.17, 1.23, 0.032, 0.5)
              for (let b = -1; b <= 1; b += 2)
                box(stall, trim, -1.26 + b * 0.59, 1.35 + a * 0.32, 0.39, 0.033, 0.38, 0.031)
            }
            box(stall, tube, -1.24, 1.64, 0.1, 1.12, 0.018, 0.08)
          }
          const canopy = box(stall, roof, 0, 2.91, 0.58, 4.43, 0.09, 1.32)
          canopy.rotation.x = 0.23
          box(stall, trim, 0, 2.77, 1.22, 4.44, 0.13, 0.09)
          for (const edge of [-1, 1])
            box(stall, trim, 1.93 * edge, 2.49, 0.63, 0.04, 0.042, 1.29).rotation.x = -0.46
          if (open || rng() > 0.74) {
            const face = new T.PlaneGeometry(tea ? 3.26 : 3.63, 1.18)
            const uv = face.attributes.uv
            for (let i = 0; i < uv.count; i++)
              uv.setXY(
                i,
                (uv.getX(i) + (sign % 2)) * 0.5,
                (uv.getY(i) + 3 - Math.floor(sign / 2)) * 0.25,
              )
            box(stall, trim, 0, 3.62, 0.33, 3.91, 1.39, 0.2)
            mesh(stall, face, neon, 0, 3.7, 0.44)
          }
        }
        for (let n = 0; n < 3; n++) {
          const d = 0.21 * n
          const path = new T.CatmullRomCurve3([
            new V(x, 7.8 + d, z - 20),
            new V(x - side * 0.9, 5.55 + d + rng() * 0.4, z + 4),
            new V(x, 7.8 + d, z + 28),
          ])
          mesh(block, new T.TubeGeometry(path, 15, 0.021 + n * 0.01, 4, false), cable)
          const span = new T.QuadraticBezierCurve3(
            new V(17, 7.82 + d, z - 20),
            new V(24, 5.2 + d, z - 19 + rng()),
            new V(31, 7.82 + d, z - 20),
          )
          if (side === 1) mesh(block, new T.TubeGeometry(span, 12, 0.022, 4), cable)
        }
      }
    }
    bake(block)
    block.traverse((o) => {
      if (o instanceof T.Mesh) o.castShadow = o.material === roof || o.material === wall
      if (o instanceof T.Mesh && [neon, shop, tube, wall, trim].includes(o.material)) o.layers.enable(1)
    })
  }
  return (p: T.Vector3) =>
    blocks.forEach((b, i) => {
      b.visible = Math.abs(p.z - (i - 3) * 144) < 172 && Math.abs(p.x - 24) < 156 && p.y < 141
    })
}
