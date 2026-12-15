import { writeFile } from 'node:fs/promises'
import measure from './measure.mjs'
// Collect only long frames and shader compilation times, outside the game build.
export function traceFrames() {
  const samples = window.samples = { frames: [], links: [], tasks: [], assets: [] }
  let last = 0
  function frame(now) {
    if (last && now - last > 26) samples.frames.push([Math.round(now), Math.round(now - last)])
    last = now
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
  const gl = WebGL2RenderingContext.prototype
  const link = gl.linkProgram
  gl.linkProgram = function (program) {
    samples.links.push(Math.round(performance.now()))
    link.call(this, program)
  }
  new PerformanceObserver((entries) => {
    for (const e of entries.getEntries()) {
      samples.tasks.push([Math.round(e.startTime), Math.round(e.duration)])
    }
  }).observe({ entryTypes: ['longtask'] })
  document.addEventListener('DOMContentLoaded', () => {
    new MutationObserver(() =>
      samples.assets.push([Math.round(performance.now()), document.body.dataset.assets])
    )
      .observe(document.body, { attributes: true, attributeFilter: ['data-assets'] })
  })
}
export default async function (page, phase) {
  await measure(page, phase)
  // Include the first supply drop, which can fall just outside the FPS sample.
  await page.waitForTimeout(3400)
  const data = await page.evaluate(() => window.samples)
  data.assets = data.assets.filter((a, i) => !i || a[1] !== data.assets[i - 1][1])
  await writeFile('captures/' + phase + '-frames.json', JSON.stringify(data))
  console.log(
    'Slow frames',
    JSON.stringify(data.frames.slice(-20)),
    'Last programs',
    data.links.slice(-12),
    'Assets',
    data.assets.slice(-4),
    'Long tasks',
    data.tasks.slice(-10),
  )
}
