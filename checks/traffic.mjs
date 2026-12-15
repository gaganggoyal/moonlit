import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
export default async (page, phase) => {
  const out = '../previews/monsoon-fleet/'
  const wait = () =>
    page.waitForFunction(() => document.body.dataset.assets === 'ready', null, { timeout: 17000 })
  await wait()
  await page.waitForTimeout(720)
  const files = await page.evaluate(() =>
    performance.getEntriesByType('resource').filter((r) =>
      /assets\/models\/(vehicles|characters|district)\//.test(r.name)
    ).map((r) => [new URL(r.name).pathname, r.transferSize])
  )
  console.log(files)
  assert.equal(files.length, new URL(page.url()).searchParams.get('quality') === 'Low' ? 15 : 26)
  assert.equal(await page.locator('#asset-notice').count(), 0)
  const pose = async (name) => {
    await page.waitForTimeout(450)
    await page.screenshot({ path: out + phase + '-' + name + '.png' })
  }
  const watch = async (label) => {
    await page.evaluate(() => window.views.start())
    await page.waitForFunction(() => !window.views.measure, null, { timeout: 10000 })
    const r = await page.evaluate(() => {
      const { count, elapsed, calls, tris, mem } = window.views
      return { fps: +(count / elapsed).toFixed(2), calls, tris, mem }
    })
    console.log(label, r)
    return r
  }
  await pose('on-foot')
  const foot = await watch('entrance')
  await page.keyboard.press('f')
  await page.waitForFunction(
    () => document.querySelector('#readouts').innerText.includes('RESCUE CAR'),
    null,
    { timeout: 4000 },
  )
  await page.keyboard.down('w')
  await page.waitForTimeout(740)
  await pose('drive')
  const moving = await watch('driving')
  await page.keyboard.up('w')
  await page.keyboard.down('Space')
  await pose('brake')
  await page.keyboard.up('Space')
  await page.keyboard.press('f')
  await page.waitForTimeout(600)
  await pose('walk')
  await page.keyboard.press('F3')
  await pose('market')
  const market = await watch('market')
  await writeFile(out + phase + '.json', JSON.stringify({ foot, moving, market, files }, null, 2))
}
