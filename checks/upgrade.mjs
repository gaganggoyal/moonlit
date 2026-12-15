import { writeFile } from 'node:fs/promises'
export default async (p, phase) => {
  const folder = '../astra-upgrade-pack/reference/' + phase
  const fast = phase === 'first-pass'
  for (const preset of fast || phase === 'trial' ? ['High'] : ['High', 'Medium', 'Low']) {
    if (preset !== 'High') {
      const u = new URL(p.url())
      u.searchParams.set('quality', preset)
      await p.goto(u.href)
      await p.waitForSelector('#boot[hidden]', { state: 'attached', timeout: 16000 })
    }
    const stats = []
    for (let id = 1; id <= 4; id++) {
      await p.evaluate(() => {
        window.views.still = true
      })
      await p.keyboard.press('F' + id)
      await p.waitForFunction((id) => window.views.id === id, id, { timeout: 4000 })
      await p.waitForTimeout(id === 1 ? 1350 : 420)
      await p.waitForFunction(() => document.body.dataset.assets !== 'pending', null, { timeout: 16000 })
      await p.waitForTimeout(300)
      if (preset === 'High' || id === 1)
        await p.screenshot({
          path: folder + '/F' + id + (preset === 'High' ? '' : '-' + preset) + '.png',
        })
      if (fast) continue
      await p.evaluate(() => window.views.start())
      await p.waitForFunction(() => !window.views.measure, null, { timeout: 9500 })
      const sample = await p.evaluate(() => {
        const { count, elapsed, calls, tris, mem } = window.views
        return {
          fps: +(count / elapsed).toFixed(2),
          calls,
          tris,
          mem,
          count,
          seconds: +elapsed.toFixed(3),
          pixels: [document.querySelector('canvas').width, document.querySelector('canvas').height],
        }
      })
      stats.push(sample)
      console.log(preset, id, JSON.stringify(sample))
    }
    if (!fast) await writeFile(folder + '/' + preset + '.json', JSON.stringify(stats, null, 2))
  }
}
