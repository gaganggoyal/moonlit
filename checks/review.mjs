import {readFileSync,writeFileSync} from 'node:fs'
const rows=['High','Medium','Low'].map(name=>JSON.parse(readFileSync('captures/08-'+name+'.json')))
const plates=(pairs)=>pairs.map(([src,title])=>`<figure><a href="${src}.png"><img loading="lazy" alt="${title}" src="${src}.png"></a><figcaption>${title}</figcaption></figure>`).join('')
writeFileSync('captures/review.html',`<!doctype html>
<html lang="en"><meta charset="utf-8"><title>Monsoon Night · Phase 9</title><meta name="viewport" content="width=device-width, initial-scale=1"><style>
body{color:#ecf5ff;background:#071622;margin:auto;max-width:1210px;padding:4vw 4vw 8vw;font:16px/1.6 system-ui}h1{font-size:clamp(38px,7vw,100px);font-style:italic;text-transform:uppercase;letter-spacing:-.07em;line-height:1;margin:14px 0 26px}h2{margin:42px 0 12px;letter-spacing:-.04em}b,em{color:#ffbe60}b{font-size:12px;letter-spacing:.2em}a{color:#8eeaea}figure{margin:0}img,video{display:block;width:100%;border-radius:6px}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));gap:18px}figcaption,p{color:#b9cddb;margin:8px 0 18px}table{border-collapse:collapse;width:100%;white-space:nowrap}td,th{text-align:left;padding:10px;border-bottom:1px solid #233e52}article{overflow:auto}small{color:#94b4c7}</style>
<b>MEGHPUR　 /　 ROOFTOP 07　 ·　 PHASE 09</b><h1>Monsoon <em>Night</em></h1>
${plates([['opening','01　The descent over Meghpur']])}
<section>${plates([['wet','02　Rain beading on the rail'],['shock','03　The shockwave across the roof']])}</section>
<h2>Your player</h2><section>${plates([['look-0','Blue squall · 18'],['look-1','Grove gold · 42'],['look-2','Monsoon black · 99']])}</section>
<a href="phone-player.png">Phone editor</a>　·　<a href="09-phone.png">Touch controls</a>　·　<a href="09-pause.png">Pause menu</a>
<h2>Flyover test</h2><video controls preload="none" poster="04-pass.png" src="04-flyover.mp4"></video><p>10 seconds · silent phase 4 game capture</p>
<h2>Chrome on Apple M1</h2><article><table><thead><tr><th>Preset</th><th>Pixels</th><th>FPS</th><th>Frame p95</th><th>Peak draws</th><th>Peak triangles</th><th>Physics p95</th><th>Rain</th></tr></thead><tbody>
${rows.map(r=>`<tr><td><a href="08-${r.preset}.json">${r.preset}</a></td><td>${r.width} × ${r.height}</td><td>${r.fps.toFixed(2)}</td><td>${r.p95ms} ms</td><td>${r.calls}</td><td>${r.triangles.toLocaleString('en-US')}</td><td>${r.physicsP95} ms</td><td>${r.rain.toLocaleString('en-US')}</td></tr>`).join('')}
</tbody></table></article><p>12 seconds per preset after warmup at a 1440 × 810 viewport. The same short run includes movement, a strike and firing. Frame p95 is the time that 95% of frames finished within. Draws and triangles include reflection and postprocessing passes. Physics covers the movement and collision step. Raw texture counts are estimates of tracked 2D storage. Actual GPU memory and physical phone speed remain unverified.</p>
<h2>From the night shift</h2><section>${plates([['03-puddle','Wet concrete'],['06-king','Wave 10'],['06-won','Dawn'],['09-storm','Watch the storm']])}</section>
<small>Chrome checks used an isolated test profile. The full night was tested with an accelerated automated player. Phone checks used touch emulation.</small></html>`)
