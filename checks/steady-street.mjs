import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
// A second, independent set of warm street tests. Capture no frames during measurement.
export default async (page) => {
  const out = '../astra-upgrade-pack/reference/after/'
  const samplesByQuality = []
  for (const preset of ['High', 'Medium', 'Low']) {
    if (preset !== 'High') {
      const url = new URL(page.url())
      url.searchParams.set('quality', preset)
      await page.goto(url.href, { timeout: 13000 })
      await page.waitForSelector('#boot[hidden]', { state: 'attached', timeout: 16000 })
    }
    await page.keyboard.press('F1')
    await page.waitForFunction(
      () => document.body.dataset.assets === 'ready' && window.views.id === 1,
      null,
      { timeout: 18000 },
    )
    assert.equal(await page.locator('#asset-notice').count(), 0)
    await page.waitForTimeout(2000)
    const samples = []
    for (let i = 0; i < 4; i++) {
      await page.evaluate(() => window.views.start())
      await page.waitForFunction(() => !window.views.measure, null, { timeout: 8900 })
      samples.push(
        await page.evaluate(() => {
          const { count, elapsed, calls, tris, mem } = window.views
          return { count, elapsed, calls, tris, mem }
        }),
      )
    }
    const sum = (k) => samples.reduce((n, v) => n + v[k], 0)
    const peak = (k) => Math.max(...samples.map((s) => s[k]))
    const data = {
      preset,
      fps: +(sum('count') / sum('elapsed')).toFixed(2),
      calls: peak('calls'),
      triangles: peak('tris'),
      textureMiB: peak('mem'),
      samples,
    }
    console.log(preset, JSON.stringify(data))
    if (preset === 'High') await writeFile(out + 'high-steady.json', JSON.stringify(data, null, 2))
    samplesByQuality.push(data)
  }
  await writeFile(out + 'steady-street.json', JSON.stringify(samplesByQuality, null, 2))
}
