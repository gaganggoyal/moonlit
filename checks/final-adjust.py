from pathlib import Path
def update(name,a,b):
 p=Path('src/'+name)
 s=p.read_text()
 if b not in s:
  assert a in s,(name,a)
  p.write_text(s.replace(a,b))
for f in ['weather.ts','world/water.ts']:
 update(f,'gl.setRenderTarget(rt)\n      gl.render', 'gl.setRenderTarget(rt)\n      gl.clear(true,true,true)\n      gl.render')
update('world/ash.ts','gl.setRenderTarget(this.rt)\n      gl.render','gl.setRenderTarget(this.rt)\n      gl.clear(true,true,true)\n      gl.render')
update('world/ash.ts','this.inset.visible = false',"""this.w.hud.classList.toggle('inside',h.view===1)
    this.inset.visible = false""")
update('world/ash.ts','h.view === 1 ? 0.436 * H - height / 2','h.view === 1 ? 0.33 * H - height / 2')
update('world/index.ts','    this.mode = mode','''    this.hud.classList.remove('inside')
    this.mode = mode''')
update('world/index.ts','    this.light.color.set(0x98dfff)',"""    this.light.position.set(-30,70,-48)
    this.light.color.set(0x98dfff)""")
update('world/index.ts','    this.studio.apply(cam, pos, t, raw)','''    this.studio.apply(cam, pos, t, raw)
    if(this.studio.open && this.mode!=='ash'){
      const daylight=env.dawn.value
      this.light.color.set(0x98dfff).lerp(new T.Color(0xffc481),daylight).lerp(new T.Color(0xb9cadd),env.grey.value)
      this.light.intensity=1.9+daylight*2.6
      this.hemi.intensity=1.32+daylight*.96
      this.fog.color.set(0x283557).lerp(new T.Color(0xd19172),daylight).lerp(new T.Color(0x839bac),env.grey.value)
      if(flight)this.flight!.sun.visible=this.flight!.flare.visible=daylight>.28&&env.grey.value<.4
    }''')
update('world/index.ts',"""    this.airspace.tick(dt)""","""    if(!this.studio.open&&!flight&&this.mode!=='ash'){
      this.light.color.set(0x98dfff);this.light.intensity=1.9
      this.hemi.intensity=1.32;this.fog.color.set(0x283557)
    }
    this.airspace.tick(dt)""")
update('world/helicopter.ts','  visible(show: boolean) {','''  visible(show: boolean) {
    if(!show&&this.carrying){this.person.removeFromParent();this.parcel.removeFromParent();this.carrying=false}''')
update('world/street.ts','if (x < -660 || x > 442 || Math.abs(z) > 752) continue','if (x < -660 || x > 442 || Math.abs(z) > 752 || (x < -388 && Math.abs(z)<484)) continue')
update('world/style.css','.pause {\n  overflow-y: auto;',"""#world.inside #help{bottom:33%;background:#03122099;font-size:11px;padding:5px 9px}
.pause {
  overflow-y: auto;""")
update('game.ts',"""      world.enter(mode)""","""      const destination=({ash:'Ash Run terrain and cockpit',jet:'Himtal Range and Varuna jet',plane:'Himtal Range and Nimbus plane'} as Record<string,string>)[mode]||'Meghpur streets and vehicles'
      window.step(destination,4)
      try{world.enter(mode);window.step('')}catch(err){
        console.error(err)
        session.zone='roof'
        delete document.body.dataset.zone
        window.fail(destination)
        return
      }""")
