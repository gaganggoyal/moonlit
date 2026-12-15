import assert from 'node:assert/strict'
export default async (page) => {
  const gallery = new URL('../../astra-upgrade-pack/reference/comparison.html', import.meta.url)
  await page.goto(gallery.href, { timeout: 14000 })
  await page.waitForFunction(
    () =>
      Array.from(document.querySelectorAll('figure img')).every((i) =>
        i.complete && i.naturalWidth > 0
      ),
    null,
    { timeout: 12000 },
  )
  assert.equal(await page.locator('figure img').count(), 22)
  const movie = page.locator('video')
  await page.waitForFunction(() => document.querySelector('video')?.duration > 13, null, {
    timeout: 6000,
  })
  assert.equal(await movie.evaluate((v) => v.videoWidth), 1440)
  await movie.evaluate(async (v) => {
    v.currentTime = 7
    await v.play()
  })
  await page.waitForFunction(() => document.querySelector('video').currentTime > 7.1, null, {
    timeout: 4800,
  })
  await movie.evaluate((v) => v.pause())
  for (
    const [width, height] of [
      [1440, 810],
      [390, 844],
    ]
  ) {
    await page.setViewportSize({ width, height })
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.screenshot({ path: 'captures/gallery-' + width + '.png' })
    for (let i = 0; i < 4; i++) {
      await page.getByRole('button', { name: 'Compare with slider' }).nth(i).click({ timeout: 3200 })
      await page.waitForFunction(
        () =>
          Array.from(document.querySelectorAll('dialog img')).every(
            (i) => i.complete && i.naturalWidth > 0,
          ),
        null,
        { timeout: 5000 },
      )
      await page.keyboard.press('ArrowRight')
      assert.equal(await page.locator('dialog input').inputValue(), '501')
      if (i === 0) await page.screenshot({ path: 'captures/slider-' + width + '.png' })
      await page.keyboard.press('Escape')
      await page.waitForSelector('dialog', { state: 'hidden', timeout: 1500 })
    }
    console.log(width, 'gallery images and four sliders verified')
  }
}
