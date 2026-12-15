import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'

export default async (page) => {
  const archived = spawn(process.execPath, ['relay/server.mjs'], {
    cwd: '../previews/before-bundled/build/Monsoon Night',
    env: { ...process.env, HOST: '127.0.0.1', PORT: '4188' },
  })
  const startup = setTimeout(() => archived.kill(), 5000)
  try {
    const ready = await Promise.race([
      once(archived.stdout, 'data'),
      once(archived, 'exit').then(() => false),
    ])
    clearTimeout(startup)
    assert(ready)
    for (const name of ['before', 'after']) {
      const url = new URL(page.url())
      url.port = name === 'before' ? '4188' : '4173'
      await page.goto(url.href, { timeout: 12000 })
      await page.waitForSelector('#boot[hidden]', { state: 'attached', timeout: 16000 })
      await page.keyboard.press('F1')
      await page.waitForFunction(
        () => document.body.dataset.assets === 'ready' && window.views.id === 1,
        null,
        { timeout: 16000 },
      )
      await page.waitForTimeout(2000)
      const samples = []
      for (let i = 0; i < 4; i++) {
        await page.evaluate(() => window.views.start())
        await page.waitForFunction(() => !window.views.measure, null, { timeout: 8000 })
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
        fps: +(sum('count') / sum('elapsed')).toFixed(2),
        calls: peak('calls'),
        triangles: peak('tris'),
        textureMiB: peak('mem'),
        samples,
      }
      console.log(name, JSON.stringify(data))
      await writeFile(
        '../astra-upgrade-pack/reference/' + name + '/high-steady.json',
        JSON.stringify(data, null, 2),
      )
    }
  } finally {
    clearTimeout(startup)
    archived.kill()
  }
}
