import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
export default async (page) => {
  await page.waitForFunction(
    () => document.body.dataset.assets === 'ready' && window.views.id === 0,
    null,
    { timeout: 18000 },
  )
  await page.waitForTimeout(2000)
  const sample = async () => {
    await page.evaluate(() => window.views.start())
    await page.waitForFunction(() => !window.views.measure, null, { timeout: 9500 })
    return page.evaluate(() => {
      const { count, elapsed, calls, tris, mem } = window.views
      return { fps: +(count / elapsed).toFixed(2), count, elapsed, calls, tris, mem }
    })
  }
  const foot = await sample()
  await page.keyboard.press('f')
  await page.waitForFunction(
    () => document.querySelector('#readouts').innerText.includes('RESCUE CAR'),
    null,
    { timeout: 4000 },
  )
  await page.keyboard.down('w')
  const drive = await sample()
  const drive2 = await sample()
  await page.keyboard.up('w')
  console.log('Foot and drive', JSON.stringify({ foot, drive, drive2 }))
  await writeFile(
    '../astra-upgrade-pack/reference/after/live.json',
    JSON.stringify({ foot, drive, drive2 }, null, 2),
  )
  for (const r of [foot, drive, drive2]) assert(r.calls < 300 && r.tris < 1500000 && r.mem < 512)
}
