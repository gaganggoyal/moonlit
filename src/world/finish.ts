import * as T from 'three'
import { painted } from '../art'

// Graphics applied to the original rescue car and city bus meshes.
export function frontFinish(m: T.MeshStandardMaterial) {
  const grille = painted(1024, 384, (c) => {
    const paint = c.createLinearGradient(0, 0, 0, 384)
    paint.addColorStop(0, '#3892ae')
    paint.addColorStop(0.4, '#12405a')
    paint.addColorStop(0.44, '#091e2f')
    paint.addColorStop(0.85, '#152430')
    paint.addColorStop(1, '#020818')
    c.fillStyle = paint
    c.fillRect(0, 0, 1024, 384)
    for (let side of [0, 1]) {
      c.save()
      if (side) {
        c.translate(1024, 0)
        c.scale(-1, 1)
      }
      c.fillStyle = '#0a121e'
      c.beginPath()
      c.roundRect(30, 65, 277, 102, 25)
      c.fill()
      c.fillStyle = '#9bcddf'
      c.fillRect(63, 161, 217, 4)
      c.fillStyle = '#05111b'
      c.beginPath()
      c.roundRect(56, 246, 158, 70, 16)
      c.fill()
      c.fillStyle = '#818e95'
      c.fillRect(64, 249, 135, 4)
      c.fillStyle = '#ff8b32'
      c.fillRect(47, 79, 15, 65)
      c.restore()
    }
    c.fillStyle = '#061117'
    c.beginPath()
    c.roundRect(293, 59, 438, 251, 32)
    c.fill()
    for (let i = 0; i < 12; i++) {
      c.fillStyle = i === 0 ? '#d7e5e7' : '#536879'
      c.fillRect(309, 66 + 20 * i, 406, i === 0 ? 10 : 5)
    }
    c.fillStyle = '#e1e4d7'
    c.fillRect(377, 206, 270, 77)
    c.font = 'bold 40px Arial'
    c.fillStyle = '#0b2333'
    c.textAlign = 'center'
    c.fillText('MP 07 RLY', 512, 258)
  })
  const shader = m.onBeforeCompile
  m.onBeforeCompile = (s, r) => {
    shader(s, r)
    s.uniforms.front = { value: grille }
    s.fragmentShader =
      'uniform sampler2D front;\n' +
      s.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `
    #include <normal_fragment_maps>
    if(localP.z<-2.065){
     vec2 panel=vec2(-localP.x/2.02+.5,(localP.y-.28)/.72);
     diffuseColor.rgb=texture2D(front,panel).rgb;
    }
  `,
      )
  }
}
export function lineDecal() {
  return painted(512, 112, (c) => {
    c.fillStyle = '#0b111a'
    c.fillRect(0, 0, 512, 112)
    c.font = 'bold 68px Arial'
    c.fillStyle = '#ffb24a'
    c.textAlign = 'center'
    c.fillText('07   •   CLOCK MKT', 256, 80, 473)
    c.fillStyle = '#020811ba'
    for (let y = 0; y < 112; y += 6) c.fillRect(0, y, 512, 2)
  })
}
