import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
export default async (page) => {
  await page.waitForFunction(
    () => document.body.dataset.assets === 'ready' && window.views.id === 0,
    null,
    { timeout: 18000 },
  )
  await page.waitForTimeout(2000)
  await page.keyboard.down('w')
  await page.evaluate(() => window.views.start())
  await page.waitForFunction(() => !window.views.measure, null, { timeout: 9500 })
  await page.keyboard.up('w')
  const walk = await page.evaluate(() => {
    const { count, elapsed, calls, tris, mem } = window.views
    return { fps: +(count / elapsed).toFixed(2), count, elapsed, calls, tris, mem }
  })
  console.log('Walking with HUD', JSON.stringify(walk))
  await writeFile('../astra-upgrade-pack/reference/after/walk.json', JSON.stringify(walk, null, 2))
  assert(walk.calls < 300 && walk.tris < 1500000 && walk.mem < 512)
}
