// Complement the end-to-end drives with repeatable checks of timing and UI state.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdirSync} from 'node:fs'
import rescue from './ashrescue.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || '../../../jellyK/node_modules/playwright-core')
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--disable-background-networking']})
const base='http://127.0.0.1:'+(process.env.PORT||5174)+'/?'
const out='captures/next/after/'
mkdirSync(out,{recursive:true})
let errors=[]
const pass=(label,ok,detail='')=>{
  console.log(ok?'PASS':'FAIL',label,detail)
  if(!ok)process.exitCode=1
}
try{
  const p=await browser.newPage({viewport:{width:1440,height:810}})
  p.on('pageerror',e=>errors.push(e.message))
  const open=async(zone,options='')=>{
    await p.goto(base+'test&skip&mode='+zone+'&quality=Medium'+options)
    await p.waitForFunction(()=>document.querySelector('#boot').hidden)
    await p.waitForTimeout(250)
  }
  const button=name=>p.getByRole('button',{name,exact:true})
  await p.goto(base+'mode=rooftop')
  await p.locator('#start-route').waitFor()
  pass('unknown mission shows menu',await p.locator('#start-menu').isVisible())
  await open('ash')
  pass('volcano skips street and roof downloads',await p.evaluate(()=>!performance.getEntriesByType('resource').some(r=>/\/(models|textures\/wet_asphalt|rapier\.es)\//.test(r.name))))
  await rescue(p)
  await p.locator('.results').waitFor()
  await p.waitForTimeout(400)
  await p.screenshot({path:out+'finish.png'})
  const time=await p.evaluate(()=>mn.ash.elapsed)
  await button('Map').click()
  await button('Back to results').click()
  pass('fifth lift ends run and freezes clock',await p.evaluate(t=>mn.ash.elapsed===t && Number(localStorage.getItem('mn.time.ash'))===t,time))
  await button('Retry').click()
  pass('return over water and engine failure',await p.evaluate(()=>{
    const h=mn.heli,a=mn.ash
    h.p.set(1690,-3,673)
    a.tick(.05)
    if(h.p.y<1.6 || !a.returning || h.v.z>=0)return false
    a.enter()
    h.p.set(1690,185,72)
    a.heat=950
    for(let i=0;i<850;i++){mn.t+=1/60;a.tick(1/60)}
    return a.status==='ENGINE OVERHEATED'
  }))
  await open('street')
  await p.keyboard.press('Escape')
  await button('Credits').click()
  await p.keyboard.press('Escape')
  pass('Credits returns to Pause',await button('Resume').isVisible())
  await button('Your player').click()
  const name=await p.locator('#name').inputValue()
  await p.fill('#name','Rumi')
  await p.fill('#number','')
  await p.locator('#number').pressSequentially('10')
  pass('number can be cleared and retyped',await p.locator('#number').inputValue()==='10')
  await p.keyboard.press('Escape')
  pass('Escape restores profile',await p.evaluate(async old=>(await import(performance.getEntriesByType('resource').find(r=>r.name.includes('/src/profile.tsx')).name)).session.profile.name===old,name))
  await p.getByRole('slider',{name:'Volume'}).fill('0.38')
  await p.waitForTimeout(600)
  pass('volume saved and menu silent',await p.evaluate(()=>mn.audio.out.gain.value===0 && localStorage.getItem('mn.volume')==='0.38'))
  await button('Restart').click()
  await p.waitForFunction(()=>mn.t>0)
  const drive=await p.evaluate(async()=>{
    const w=mn,s=w.street,{session}=await import(performance.getEntriesByType('resource').find(r=>r.name.includes('/src/profile.tsx')).name)
    const input=w
    s.p.set(27,0,-1.3)
    const near=s.closest()
    s.action()
    s.tick(.02)
    const skipped=s.delivery.stage
    s.heading=.8
    w.yaw=.3
    s.action()
    const exit=w.yaw
    const studio=w.studio
    function take(replay) {
      studio.begin(replay)
      for(let i=0;i<600;i++){
        if(!replay){
          if(i===1)session.action('KeyF')
          if(i===2)session.action('KeyW')
          if(i===265)session.action('KeyD')
          if(i===320)input.keys.delete('KeyD')
        }
        const dt=studio.step(w,.04)
        w.t+=dt
        s.tick(dt)
        studio.apply(w.camera,s.p,w.t,dt)
        studio.finish()
      }
      studio.stop()
      return studio.lastHash
    }
    session.setQuality('High')
    const a=take(false), moved=s.p.z, ride=s.ride
    session.setQuality('Low')
    const b=take(true)
    studio.close()
    input.keys.clear()
    return {near,skipped,exit,a,b,moved,ride,quality:session.active,cars:studio.take.cars}
  })
  pass('nearest, car-only step, heading preserved',drive.near===1 && !drive.skipped && Math.abs(drive.exit-1.1)<.001,drive)
  pass('High recording matches Low playback',drive.a===drive.b && drive.cars===60 && drive.quality==="Low" && drive.ride && Math.abs(drive.moved)>10)
  for(const zone of ['jet','plane']){
    await open(zone)
    const flight=await p.evaluate(()=>{
      const f=mn.flight
      f.airborne=true
      f.p.copy(f.rings[0].position)
      f.tick(1/60)
      f.p.y=-10
      f.tick(1/60)
      const crash=f.penalty===15 && f.p.distanceTo(f.rings[0].position)<.01
      for(let i=1;i<12;i++){
        f.p.copy(f.rings[i].position)
        f.tick(1/60)
      }
      return {crash,passed:f.passed,total:localStorage.getItem('mn.time.'+mn.mode)}
    })
    pass(zone+' checkpoint, crash and finish',flight.crash && flight.passed===12 && Number(flight.total)>15,flight)
  }
  await open('roof','&film')
  pass('waves, endless perks, dawn',await p.evaluate(()=>{
    const e=engine,n=e.night,s=e.session
    n.delay=0
    n.tick(.02)
    n.damage(n.foes[0],100)
    for(let i=0;i<120;i++)n.tick(1/60)
    if(!n.foes.length)return false
    n.damage(n.foes[0],100)
    n.wave=4;n.setup();n.spawned=2;n.tick(.1)
    if(n.foes.length!==2 || n.foes[0].landing.dot(n.foes[1].landing)>=0)return false
    n.foes.forEach(f=>f.zombie.release())
    n.foes=[]
    n.wave=12;n.endless=true;n.setup();n.spawned=n.total;n.tick(.1)
    if(s.screen!=='perk')return false
    n.perk(3)
    s.travel('city')
    s.travel('roof')
    return n.recovery===1 && e.env.dawn.value===1
  }))
  await open('roof')
  await p.keyboard.press('2')
  await p.waitForTimeout(175)
  pass('number key',/SHOTGUN/.test(await p.innerText('#ammo')))
  await p.mouse.move(720,405)
  await p.mouse.wheel(0,80)
  await p.waitForTimeout(260)
  pass('wheel',/FLARE/.test(await p.innerText('#ammo')))
  await p.keyboard.press('Escape')
  await p.evaluate(()=>{HTMLCanvasElement.prototype.requestPointerLock=()=>Promise.reject(Error('test denial'))})
  await button('Resume').click()
  await p.mouse.click(720,405)
  await p.waitForTimeout(250)
  pass('denied capture does not shoot',/04\s*\/\s*04/.test(await p.innerText('#ammo')))
  const phone=await browser.newPage({hasTouch:true,isMobile:true,deviceScaleFactor:3,viewport:{width:390,height:664}})
  await phone.goto(base+'mode=roof&quality=High&skip')
  await phone.waitForFunction(()=>document.querySelector('#boot').hidden)
  const size=await phone.evaluate(()=>document.querySelector('#root canvas').width)
  pass('Retina buffer starts at 2x',size===780,size)
  await phone.close()
  assert.deepEqual(errors,[])
}finally{await browser.close()}
