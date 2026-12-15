import { readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
export default async (page) => {
  const read = async (f) => JSON.parse(await readFile('captures/' + f + '.json', 'utf8'))
  const rows = []
  for (const q of ['High', 'Medium', 'Low']) {
    const old = await read('demons-' + q), data = await read('zombies-' + q)
    const { width, height, fps, calls, triangles, textureMiB } = data
    assert(old.width === width && old.height === height)
    assert(
      calls < (q === 'Low' ? 250 : 300) &&
        triangles < ({ Low: 400000, Medium: 1000000, High: 1500000 })[q] &&
        textureMiB < (q === 'Low' ? 256 : 512),
    )
    rows.push(
      `<tr><th>${q}</th><td>${width} × ${height}</td><td>${old.fps}</td><td class="num">${fps}</td><td>${calls}</td><td>${
        triangles.toLocaleString('en-US')
      }</td><td>${textureMiB} MiB</td></tr>`,
    )
  }
  const crowd = await read('zombies-crowd')
  const report = `<!doctype html><html lang="en">
 <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <title>Monsoon Night · Rooftop zombies</title>
 <style>
 * {box-sizing:border-box}
 body {background:#07121a;color:#f6f4ec;margin:0;font:16px/1.45 system-ui}
 main{width:min(100%,1550px);margin:auto;padding:32px 3.5vw 50px}
 header,.line,nav{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px}
 header,.tag,.label{font:700 13px/1.4 ui-monospace,monospace;letter-spacing:.13em;text-transform:uppercase}
 header{color:#94d9d6;padding:0 0 18px;border-bottom:1px solid #2a424b}
 a{color:#c7eee7;text-underline-offset:5px}
 .num,header b{color:#6ae5d2}
 h1,h2{letter-spacing:-.045em;margin:.38em 0 .48em;line-height:1.12}
 h1{font-size:clamp(32px,4vw,63px)}
 h2{font-size:clamp(24px,2.4vw,38px)}
 button{font:600 15px system-ui;background:transparent;color:#b7c9d0;cursor:pointer;border:1px solid #38515b;border-radius:6px;padding:9px 16px}
 button[aria-pressed=true]{color:#05181c;background:#81eddb;border-color:#81eddb}
 button:hover{border-color:#fff}
 figure{margin:0;position:relative}
 img,video{display:block;width:100%;border-radius:8px;border:1px solid #36515b}
 .label{background:#08161ff0;position:absolute;left:16px;top:15px;padding:7px 10px;border-left:3px solid #ffac6b}
 figure+figure .label{border-color:#70f6d1}
 .pair{display:grid;grid-template-columns:1fr 1fr;gap:14px}
 #caption{color:#d0dee2;font-size:17px;margin:16px 0 0}
 #compare{padding-bottom:26px}
 article{border-top:1px solid #2a424b;padding:24px 0}
 .tag{color:#ffc076}
 .scroll{overflow:auto}
 table{width:100%;border-collapse:collapse;white-space:nowrap;font-variant-numeric:tabular-nums}
 th,td{border-bottom:1px solid #263f4a;padding:11px 12px;text-align:right}
 th:first-child{text-align:left;padding-left:0}
 thead th{font-size:13px;color:#b3cad0}
 p{color:#bcd2d8;max-width:100ch;margin:.9em 0 0}
 video{max-width:1030px;margin-top:20px}
 @media(max-width:780px){.pair{grid-template-columns:1fr}button{font-size:14px;padding:7px 11px}nav{gap:6px;margin-bottom:14px}header{font-size:11px}.label{font-size:11px;top:9px;left:9px}}
 </style>
 <main>
 <section id="compare">
 <header><b>Monsoon Night　 /　 Meghpur</b><span>Rooftop 07　·　 Chrome on Apple M1</span></header>
 <div class="line"><h1>Rooftop zombies</h1>
 <nav aria-label="Camera comparison">
 <button data-shot="horde" aria-pressed="true">Group</button>
 <button data-shot="walker">Walker</button>
 <button data-shot="runner">Runner</button>
 <button data-shot="mutant">Mutant</button>
 </nav></div>
 <div class="pair">
 <figure><img src="demons-horde.png" alt="Original rooftop enemies"><div class="label">Before　/　Demons</div></figure>
 <figure><img src="zombies-horde.png" alt="Updated rooftop cast"><div class="label">After　/　Zombies</div></figure>
 </div>
 <p id="caption" aria-live="polite">Five walkers in the rain. Both views use the same staged camera and starting positions.</p>
 </section>
 <article>
 <div class="tag">Performance　/　Wave 01</div>
 <h2>Rooftop test</h2>
 <div class="scroll"><table><thead><tr><th>Preset</th><th>Resolution</th><th>Before FPS</th><th>After FPS</th><th>Draw calls</th><th>Triangles</th><th>Textures</th></tr></thead>
 <tbody>${rows.join('')}</tbody></table></div>
 <p>Each run sampled 12 seconds of play after a two-second warm-up. FPS is the average. The last three columns show peak values from the zombie build. Texture memory is an estimate.</p>
 <p>In a separate six-second test on High, the mutant, six walkers and three runners animated in a fixed formation at ${crowd.fps} FPS. <a href="zombies-crowd.png">View the test</a></p>
 </article>
 <article><div class="tag">In-game preview　/　9 seconds</div><h2>Walkers, runners and the Drowned King</h2>
 <p>Staged camera moves with slowed animation and the game's own rain and creature sounds. Contains lightning.</p>
 <video controls playsinline preload="metadata" src="Monsoon-Night-Zombies.mp4" poster="zombies-mutant-face.png"></video>
 </article></main>
 <script>
 const captions={horde:document.getElementById('caption').textContent,walker:'Wave 1 · A dragging leg, an uneven reach and pale eyes distinguish the walkers.',runner:'From wave 2 · Red eyes, a low sprint and a weaving approach mark the runners.',mutant:'Wave 10 · The Drowned King has one oversized arm and a cluster of amber fungi on his shoulder.'}
 const buttons=document.querySelectorAll('button')
 for(const button of buttons)button.onclick=()=>{
   for(const b of buttons)b.setAttribute('aria-pressed',String(button===b))
   const name=button.dataset.shot
   document.querySelectorAll('img').forEach((img,i)=>img.src=(i?'zombies-':'demons-')+name+'.png')
   document.getElementById('caption').textContent=captions[name]
 }
 </script></html>`
  const path = resolve('captures/zombies.html')
  await writeFile(path, report)
  await page.goto(pathToFileURL(path).href, { timeout: 12000 })
  await page.waitForFunction(() => document.querySelector('video').duration === 9)
  for (const name of ['walker', 'runner', 'mutant', 'horde']) {
    await page.locator('[data-shot="' + name + '"]').click()
    await page.waitForFunction(
      (name) =>
        Array.from(document.images).every((i) =>
          i.complete && i.naturalWidth === 1440 && i.currentSrc.endsWith(name + '.png')
        ),
      name,
      { timeout: 4000 },
    )
  }
  await page.locator('main').evaluate((el) => el.style.paddingBottom = '30px')
  await page.screenshot({
    path: 'captures/zombies-comparison.png',
    clip: { x: 0, y: 0, width: 1440, height: 617 },
  })
  await page.setViewportSize({ width: 390, height: 844 })
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= 390))
  console.log('Verified all comparisons, video, and narrow layout')
}
