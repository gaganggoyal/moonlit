import assert from 'node:assert/strict'
export default async (p, phase) => {
  await p.waitForFunction(() => document.body.dataset.assets === 'ready', null, { timeout: 17000 })
  await p.evaluate(() => {
    window.views.still = true
  })
  const shot = async (id) => {
    await p.waitForTimeout(340)
    await p.screenshot({ path: '../previews/monsoon-fleet/' + phase + '-' + id + '.png' })
  }
  await shot('foot')
  for (let i = 1; i <= 3; i++) {
    await p.keyboard.press('F' + i)
    await p.waitForFunction((i) => window.views.id === i, i, { timeout: 4500 })
    await shot('F' + i)
  }
  await p.keyboard.press('F1')
  const frames = {
    rescue: [21.32, 1.31, -1.83, 24, 1.04, 3.12, 44],
    taxi: [25.16, 1.26, -8.26, 29, 1.16, -4.96, 40],
    tail: [26.94, 1.18, 7.62, 23.85, .964, 3.37, 43],
    patrol: [24.85, 1.14, -37.18, 21, 1.62, -43.5, 48],
    service: [20.84, 1.54, -54, 17.25, 1.81, -52.28, 48],
  }
  for (const [id, frame] of Object.entries(frames)) {
    await p.evaluate(([x, y, z, a, b, c, f]) => {
      window.views.apply = (cam) => {
        cam.position.set(x, y, z)
        cam.lookAt(a, b, c)
        cam.fov = f
        cam.updateProjectionMatrix()
        cam.updateMatrixWorld()
      }
    }, frame)
    await shot(id)
  }
  assert.equal(await p.locator('#asset-notice').count(), 0)
}
