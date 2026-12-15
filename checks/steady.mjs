import { writeFile } from 'node:fs/promises'
export default async (p, phase) => {
  const results = []
  for (const preset of ['High', 'Medium', 'Low']) {
    if (preset !== 'High') {
      const url = new URL(p.url())
      url.searchParams.set('quality', preset)
      await p.goto(url.href)
      await p.waitForSelector('#boot[hidden]', { state: 'attached', timeout: 15000 })
    }
    await p.keyboard.press('F1')
    await p.waitForFunction(
      () => window.views.id === 1 && document.body.dataset.assets === 'ready',
      null,
      { timeout: 18000 },
    )
    await p.waitForTimeout(2500)
    const result = await p.evaluate(async () => {
      const count = await new Promise((resolve) => {
        let n = 0,
          t = 0,
          previous = 0
        const frames = []
        function frame(now) {
          if (!t) t = now
          if (previous) {
            frames.push(now - previous)
            n++
          }
          previous = now
          if (now - t < 12000) requestAnimationFrame(frame)
          else
            resolve({
              count: n,
              seconds: (now - t) / 1000,
              fps: +((n * 1000) / (now - t)).toFixed(2),
              p95: frames.sort((a, b) => a - b)[Math.floor(n * 0.95)],
            })
        }
        requestAnimationFrame(frame)
      })
      return {
        ...count,
        pixels: [document.querySelector('canvas').width, document.querySelector('canvas').height],
      }
    })
    console.log(preset, JSON.stringify(result))
    results.push({ preset, ...result })
    await writeFile(
      '../astra-upgrade-pack/reference/after/steady.json',
      JSON.stringify(results, null, 2),
    )
  }
}
