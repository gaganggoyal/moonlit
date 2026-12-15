from pathlib import Path
import json,html,re
root=Path('trailer')
media=json.loads((root/'work/exports.json').read_text())
assert len(media)==6
labels={'Monsoon-Night-Portrait.mp4':'Portrait · 1080 × 1920','Monsoon-Night-Landscape.mp4':'Landscape · 1920 × 1080','Monsoon-Night-Landscape-4K.mp4':'Landscape · 4K master','Monsoon-Night-Portrait-4K.mp4':'Portrait · 4K master','Teaser-Landscape.mp4':'15 seconds · landscape','Teaser-Portrait.mp4':'15 seconds · portrait'}
buttons=''
for file,label in labels.items():
 a=next(x for x in media if x['file']==file)
 buttons+=f'<a href="{file}" target="screen"><span>{label}</span> <small>{a["bytes"]/1000000:.1f} MB</small></a>'
posts=''.join('<li>'+html.escape(x)+'</li>' for x in (root/'Draft-posts.txt').read_text().strip().splitlines())
s='''<!doctype html><html lang="en"><meta charset="utf-8"><title>Monsoon Night · Local screening</title><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
*{box-sizing:border-box}body{background:radial-gradient(ellipse at 20% 0,#17314a 0,#081823 33%,#030c13 80%);color:#f3faff;margin:0 auto;padding:4vw;max-width:1480px;font:16px/1.55 system-ui}header,nav a,footer,.line{display:flex;justify-content:space-between;align-items:center;gap:10px}header{margin-bottom:28px}h1{font:italic 900 clamp(32px,5vw,80px)/.97 Arial,sans-serif;letter-spacing:-.07em;margin:4px 0}h2{letter-spacing:-.04em}em,b{color:#ffb551}b{font-size:11px;letter-spacing:2px}section{display:grid;grid-template-columns:minmax(0,2.7fr) minmax(310px,1fr);align-items:center;gap:2.5vw}video{background:#02080c;border-radius:11px;width:100%;height:min(62dvh,51vw);object-fit:contain}nav{display:grid;gap:9px}nav a{padding:14px;border:1px solid #66a6c538;border-radius:7px;color:#f2fafd;text-decoration:none;font-weight:600;background:#70b4f009}nav a:hover,nav a[aria-current]{background:#193f4b;border-color:#86edcecc}a{color:#80efda;text-underline-offset:4px}small,p,li,footer{color:#a6c0ce}small{font-size:12px;white-space:nowrap;font-variant-numeric:tabular-nums}.line{margin:10px 0 26px;font-size:14px}article{display:grid;grid-template-columns:1fr 1fr;gap:4vw}li{padding:4px 0 12px 7px}ol{padding-left:20px}footer{font-size:14px;border-top:1px solid #41637266;padding-top:16px;margin-top:28px}@media(max-width:850px){section,article{grid-template-columns:1fr}header{align-items:end}header a{font-size:14px}video{height:min(70dvh,120vw)}.line{flex-wrap:wrap}nav a{padding:10px}}
</style><header><div><b>MEGHPUR　 /　 PREVIEW</b><h1>MONSOON <em>NIGHT</em></h1></div><a href="../captures/expansion.html">Game checks ↗</a></header>
<section><video id="movie" controls playsinline preload="metadata" src="Monsoon-Night-Landscape.mp4" poster="Poster.jpg"></video><nav>'''+buttons+'''</nav></section>
<div class="line"><span>H.264　/　60 fps　/　Stereo AAC</span><a id="file" href="Monsoon-Night-Landscape.mp4" download>Save selected video ↓</a><a href="Poster.jpg">Poster ↗</a></div>
<article><div><h2>Capture notes</h2><p>Both 90-second cuts use a local fixed-step render inside Chrome. Each has 5,400 frames rendered separately in its own orientation. The short edits use the same in-engine footage. All six files contain the game’s synthesized effects, with no separate score.</p>
<p>The camera follows scripted input cues and staged starting positions. The shots of the formation use computer-controlled aircraft. The opening rail would benefit from a clearer jet reflection. The cockpit and plume would benefit from more surface detail and layered smoke.</p>
<p>These files are local drafts. Nothing has been posted.</p></div><div><h2>Draft posts</h2><ol>'''+posts+'''</ol><a href="Draft-posts.txt">Plain text ↗</a></div></article>
<footer><span>Includes lightning and flashing effects.</span><a href="../README.md">Controls ↗</a></footer>
<script>
const movie=document.getElementById("movie"),file=document.getElementById("file"),links=document.querySelectorAll("nav a")
links[1].setAttribute("aria-current","true")
for(const link of links)link.onclick=e=>{
 e.preventDefault()
 for(const x of links)x.removeAttribute("aria-current")
 link.setAttribute("aria-current","true")
 movie.removeAttribute("poster")
 movie.src=link.href
 file.href=link.href
 movie.play().catch(()=>{})
}
</script></html>'''
for path in re.findall('(?:href|src|poster)="([^"]+)"',s):
 assert (root/path).is_file(),path
(root/'Screening.html').write_text(s)
