import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
export default async (page, phase) => {
  await page.waitForFunction(() => window.engine)
  await page.evaluate(() => window.engine.step(1 / 60))
  await page.waitForFunction(() => document.body.dataset.assets === 'ready')
  const report = await page.evaluate(async () => {
    const e = window.engine, n = e.night
    n.wave = 10
    n.setup()
    n.delay = 0
    n.next = 999
    for (let i = 0; i < 10; i++) {
      n.spawn()
      const foe = n.foes[i]
      foe.time = 6 + i * .3
      foe.o.position.set(i ? -.85 + (i - 4) * 1.34 : 0, 0, i ? -1.9 - (i % 2) * 1.81 : -5.5)
    }
    const starts = n.foes.map((f) => f.o.position.clone())
    let calls = 0, triangles = 0
    const frames = []
    const result = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error('Crowd check timed out')), 19000)
      const frame = (t) => {
        e.gl.info.reset()
        // A looping formation keeps all ten actors on screen for the full sample.
        n.foes.forEach((f, i) => f.o.position.copy(starts[i]))
        e.step(1 / 60)
        frames.push(t)
        if (frames.length > 90) {
          calls = Math.max(calls, e.gl.info.render.calls)
          triangles = Math.max(triangles, e.gl.info.render.triangles)
        }
        if (frames.length >= 451) {
          clearTimeout(timer)
          const samples = frames.slice(91).map((t, i) => t - frames[90 + i])
          resolve({
            preset: e.session.active,
            actors: n.foes.map((f) => f.o.name),
            models: n.foes.filter((f) => f.o.getObjectByProperty('isSkinnedMesh', true)).length,
            width: e.gl.domElement.width,
            height: e.gl.domElement.height,
            fps: +(360000 / (t - frames[90])).toFixed(2),
            p95ms: +samples.sort((a, b) => a - b)[342].toFixed(2),
            calls,
            triangles,
          })
        } else requestAnimationFrame(frame)
      }
      requestAnimationFrame(frame)
    })
    return result
  })
  console.log(report)
  await writeFile('captures/' + phase + '.json', JSON.stringify(report, null, 2))
  assert(report.models === 10 && report.actors.includes('runner') && report.actors.includes('mutant'))
  assert(report.calls < 300 && report.triangles < 1500000)
}
