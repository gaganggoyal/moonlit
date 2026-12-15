import { record } from './flightclip.mjs'
export default async (p, phase) => {
  await p.waitForFunction(() => document.body.dataset.assets === 'ready', null, { timeout: 17000 })
  await p.keyboard.press('F1')
  await p.waitForFunction(() => window.views.id === 1, null, { timeout: 4000 })
  await p.evaluate(() => {
    const v = window.views
    v.still = true
    v.apply = (cam) => {
      const t = v.startAt ? (performance.now() - v.startAt) / 1000 : 0
      const move = (x, y, z, a, b, c, f) => {
        cam.position.set(x, y, z)
        cam.lookAt(a, b, c)
        cam.fov = f
        cam.updateProjectionMatrix()
        cam.updateMatrixWorld()
      }
      if (t < 3.5) move(23.25 + t * .24, 1.67 - .158 * t, -32 - 1.14 * t, 24.12, 2.12, -58, 59 - t)
      else if (t < 6.75) {
        const f = t - 3.5
        move(21.1 - .28 * f, 1.48 - .093 * f, -50.95 - .93 * f, 17.55, 1.84, -52.25, 57 - 3.4 * f)
      } else {
        const f = t - 6.75
        move(20.6 + f * .69, 1.21 - .091 * f, -1.13 - .324 * f, 24, 1.004, 2.8, 47 - 1.32 * f)
      }
    }
  })
  await p.waitForTimeout(750)
  const clip = await record(p, phase, 14300)
  await p.evaluate(() => {
    window.views.startAt = performance.now()
    window.views.still = false
  })
  await p.waitForTimeout(9850)
  await p.keyboard.press('F1')
  await p.keyboard.press('f')
  await p.keyboard.down('w')
  await p.waitForTimeout(3710)
  await p.keyboard.up('w')
  await p.keyboard.down('Space')
  await clip.finish()
  await p.keyboard.up('Space')
}
