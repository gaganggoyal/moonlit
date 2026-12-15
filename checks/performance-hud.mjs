import assert from 'node:assert/strict'
export default async (page, phase) => {
  await page.waitForFunction(() => document.body.dataset.assets === 'ready')
  await page.waitForTimeout(560)
  assert.equal(await page.locator('#asset-notice').count(), 0)
  const hud = page.locator('#diagnostics')
  assert(await hud.isHidden())
  await page.keyboard.press('F8')
  await page.waitForTimeout(1070)
  const content = await hud.innerText()
  console.log(content)
  assert.match(content, /\d+\.\d FPS/)
  assert.match(content, /Draw calls\s+\d+.*Triangles/)
  assert.match(content, /Textures\s+[1-9]/)
  assert.match(
    content,
    page.url().includes('mode=street')
      ? /Rooftop only/
      : page.url().includes('safe')
      ? /Physics fallback/
      : /Wireframes on/,
  )
  console.log(
    'Loaded maps',
    await page.evaluate(() =>
      performance.getEntriesByType('resource').filter((e) => /\.hdr|\.exr|\.ktx2/.test(e.name)).map(
        (e) => e.name.split('/').at(-1),
      )
    ),
  )
  assert.equal(
    await page.evaluate(() => document.querySelector('#root canvas').getContext('webgl2').getError()),
    0,
  )
  await page.screenshot({ path: 'captures/' + phase + '-on.png' })
  await page.keyboard.press('F8')
  assert(await hud.isHidden())
}
