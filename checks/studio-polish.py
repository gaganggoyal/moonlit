p='src/game.ts'
s=open(p).read().replace("if (e.pointerType === 'mouse') firing = false","if (e.pointerType === 'mouse'&&firing)session.action('Release')").replace("        (document.pointerLockElement === canvas", "        !studio.freeLook&&!studio.playing&&\n        (document.pointerLockElement === canvas").replace("if (session.screen === 'play') canvas.requestPointerLock","if (!studio.open&&session.screen === 'play') canvas.requestPointerLock").replace('      const real=raw','''      const real=raw
      if(session.screen!=='play'&&studio.open)studio.close()''').replace('    if(world&&session.zone!==\'roof\')world.stick','    if(studio.playing)return\n    if(world&&session.zone!==\'roof\')world.stick')
open(p,'w').write(s)
p='src/world/studio.ts'
s=open(p).read().replace('  if(!this.open||el(\'angle\').value!==\'Free\')return false','  if(!this.freeLook)return false').replace(' drag(x:number',' get freeLook(){return this.open&&el("angle").value==="Free"}\n drag(x:number')
s=s.replace("if(afterLoad)el('angle').value=params.get('angle')||'Follow'","if(afterLoad){el('angle').value=params.get('angle')||'Follow';this.free.copy(this.camera())}")
s=s.replace("  if(this.open&&el('angle').value==='Free'", "  if(this.open&&el('angle').value==='Free'")
open(p,'w').write(s)
