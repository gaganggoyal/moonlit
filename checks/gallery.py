from pathlib import Path
import json,re
gallery=Path('captures')
s=(gallery/'review.html').read_text().split('<b>MEGHPUR')[0].replace('Phase 9','Flight log')
s+='<b>MEGHPUR　 /　 FLIGHT LOG　 ·　 01–16</b><h1>Monsoon <em>Night</em></h1>'
def still(img,caption):
    return f'<figure><a href="{img}.png"><img loading="lazy" src="{img}.png" alt="{caption}"></a><figcaption>{caption}</figcaption></figure>'
def grid(title,images):
    return f'<h2>{title}</h2><section>'+''.join(still(*i) for i in images)+'</section>'
s+=still('12-hoist','Clock Market · winch rescue in heavy rain')
s+=grid('01–09　Rooftop 7',[('opening','The descent'),('wet','Rain on the rail'),('strike','The flyover')])
s+='<p>01–03　Movement, the rooftop and rain.　04–06　Aircraft, defence and ten waves.　07–09　Sound, graphics presets, touch controls and recovery. <a href="review.html">First milestone and original checks</a></p>'
s+=grid('Your player',[('look-0','Blue squall · 18'),('look-1','Grove gold · 42'),('look-2','Monsoon black · 99')])
s+='<p><a href="phone-player.png">Phone editor</a>　·　<a href="phone-hud.png">Touch controls</a></p>'
s+=grid('10–12　Meghpur in flood',[('10-east','The city ring'),('11-drive','Car in the flood'),('11-boat','The rescue boat')])
s+='<video controls playsinline preload="none" poster="12-city.png" src="12-hover.mp4"></video><p>Ten seconds above the flooded street · silent</p>'
s+=grid('13　Himtal Range',[('13-0','Chase camera'),('13-1','Flight deck'),('13-3','Wing camera'),('13-lake','Lake approach')])
s+=grid('14　Ash Run',[('14-1','Crater'),('14-2','Cockpit'),('14-3','Low pass')])
s+='<video controls playsinline preload="none" poster="14-rock.png" src="14-bomb.mp4"></video><p>Lava bomb · quarter speed · silent. The mission sequence was checked by positioning the aircraft over each of the five groups and operating the winch.</p>'
s+=grid('15　One flight, three angles',[(f'15-{a}',a) for a in ['Port','Overhead','Orbit']])
s+='<p><a href="15-replays.json">Position comparisons</a>　·　<a href="15-4k.png">4K export</a>　·　<a href="15-roof.png">Camera path editor</a></p>'
s+=grid('16　Fly with friends',[('16-room','Create a room'),('16-together','Two local pilots')])
s+='<p>Two Chrome windows on one Mac. <a href="16-latency.json">Round-trip samples</a>. The eight-pilot limit and separate rooms were checked with local clients. Two computers on different networks remain untested.</p>'
s+='<h2>Chrome on Apple M1</h2><article><table><tr><th>Scene</th><th>Preset</th><th>FPS</th><th>p95 ms</th><th>Draws</th><th>Triangles</th><th>Texture MiB</th><th>Physics p95 / max ms</th></tr>'
for mode in ['roof','street','ash','alpine','jet']:
 for n,q in enumerate(['High','Medium','Low']):
    file=gallery/f'16-{mode}-{q}.json'
    if not file.exists():continue
    data=json.loads(file.read_text())
    s+=f'<tr><td>{mode.title()}</td><td><a href="{file.name}">{q}</a></td>'
    for k in ['fps','p95ms','calls','triangles','textureMiB']:
        s+=f'<td>{data[k]:,}</td>'
    s+=f'<td>{data["physicsP95"]} / {data["physicsMax"]}</td></tr>'
s+='''</table></article><p>Each scene ran for 12 seconds after warmup. The rooftop sequence includes movement, firing and an air strike. The street test starts on foot and the volcano test starts hovering. Draws, triangles and tracked texture allocations are peak values, including auxiliary renders. Physics measures the player or vehicle update. Texture allocation estimates exclude driver overhead. Separate scene runs do not measure a long session switching destinations.</p>
<p>High targets under 800 calls, 2 million triangles and 1 GB. Medium targets under 500 calls, 1 million triangles and 600 MB. Low targets under 250 calls, 400,000 triangles and 256 MB. Physics targets under 3 ms on High and Medium, 4 ms on Low. Phone checks used touch emulation.</p>
<small><a href="10-ring.json">City orbit</a>　·　<a href="11-road.json">Two-minute drive</a>　·　<a href="13-route.json">Mountain route</a></small></html>'''
(gallery/'expansion.html').write_text(s)
for link in re.findall('(?:href|src|poster)="([^"]+)"',s):
 if not (gallery/link).is_file(): print('Missing',link)
