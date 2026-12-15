import assert from 'node:assert/strict'
export default async (page, phase) => {
  const start = page.locator('#start-game')
  await start.waitFor()
  const urls = () =>
    page.evaluate(() => performance.getEntriesByType('resource').map((e) => new URL(e.name).pathname))
  await page.waitForTimeout(750)
  const scripts = await urls()
  console.log('Landing resources', scripts)
  assert(!scripts.some((path) => /main-|rapier|\.glb$|\.ktx2|\.hdr|\.exr/.test(path)))
  assert.equal(await page.locator('#root canvas').count(), 0)
  await page.screenshot({ path: 'captures/' + phase + '-landing.png' })
  await start.click()
  await page.waitForSelector('#boot[hidden]', { state: 'attached', timeout: 14000 })
  await page.waitForFunction(() => document.body.dataset.assets === 'ready')
  assert((await urls()).some((path) => path.includes('rapier')))
  assert.equal(await page.locator('#asset-notice').count(), 0)
  await page.waitForTimeout(400)
  console.log('Engine and Rapier fetched on Play')
}
