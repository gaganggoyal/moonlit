export default async (page) => {
  await page.addInitScript(() => {
    let view = '',
      program = 0
    const proto = WebGL2RenderingContext.prototype,
      frames = [],
      programs = new Map()
    window.trace = () =>
      frames.slice(-8).map((f, index) =>
        Object.entries(f)
          .map(([dim, { d, t }]) => [dim, d, t])
          .join(' | '),
      )
    let curr = {}
    const step = () => {
      frames.push(curr)
      curr = {}
      if (frames.length > 12) frames.shift()
      requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
    for (const key of [
      'viewport',
      'drawArrays',
      'drawElements',
      'drawArraysInstanced',
      'drawElementsInstanced',
      'useProgram',
    ]) {
      const orig = proto[key]
      proto[key] = function (...args) {
        if (key === 'viewport') view = args[2] + 'x' + args[3]
        else if (key === 'useProgram') {
          if (!programs.has(args[0])) programs.set(args[0], programs.size)
          program = programs.get(args[0])
        } else {
          const p = (curr[view] ??= { d: 0, t: 0 })
          p.d++
          p.t +=
            ((key.includes('Arrays') ? args[2] : args[1]) *
              (key.includes('Instanced') ? args.at(-1) : 1)) /
            3
        }
        return orig.apply(this, args)
      }
    }
  })
  for (const quality of ['High', 'Low']) {
    const url = new URL(page.url())
    url.searchParams.set('quality', quality)
    await page.goto(url.href)
    await page.waitForSelector('#boot[hidden]', { state: 'attached', timeout: 16000 })
    await page.waitForFunction(() => document.body.dataset.assets === 'ready', null, { timeout: 20000 })
    for (const i of [1, 2, 3, 4]) {
      await page.keyboard.press('F' + i)
      await page.waitForTimeout(850)
      console.log(quality, i, [...new Set(await page.evaluate(() => window.trace()))].slice(-4))
    }
  }
}
