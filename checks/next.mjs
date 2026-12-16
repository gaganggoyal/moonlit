import { createRequire } from 'node:module'
import { mkdirSync,writeFileSync } from 'node:fs'
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || '../../../jellyK/node_modules/playwright-core')
const [label, task='bench', single] = process.argv.slice(2)
const base='http://127.0.0.1:'+(process.env.PORT||5174)+'/?skip&'
const out='captures/next/'+label
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking','--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist',...(task==='bench'?['--disable-frame-rate-limit','--disable-gpu-vsync']:[])]})
const places=single?[single]:['helicopter','roof','street','stairs','city','jet','plane','ash']
async function open(zone,touch=false,quality='High'){
  const page=await browser.newPage({viewport:touch?{width:390,height:664}:{width:1440,height:810},hasTouch:touch,isMobile:touch})
  page.on('pageerror',e=>{console.error(zone,e);process.exitCode=1})
  await page.goto(base+'mode='+zone+'&quality='+quality+(task==='bench'?'&bench':'&test'),{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>document.querySelector('#boot').hidden && document.body.dataset.assets==='ready',null,{timeout:90000})
  return page
}
async function run(zone,quality){
  const p=await open(zone,false,quality)
  await p.waitForTimeout(900)
  await p.screenshot({path:out+'/'+zone+'-'+quality+'.jpg',quality:90})
  if(task==='bench'){
    const data=await p.waitForFunction(()=>document.querySelector('[data-bench]')?.dataset.bench,null,{timeout:40000})
    const result={...JSON.parse(await data.jsonValue()),...await p.evaluate(()=>{
      const files=[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')]
      return {bytes:files.reduce((a,b)=>a+b.encodedBodySize,0),files:files.length}
    })}
    console.log(zone,quality,result)
    writeFileSync(out+'/'+zone+'-'+quality+'.json',JSON.stringify(result))
  } else {
    await p.mouse.click(720,405)
    if(zone==='street')await p.keyboard.press('f')
    if(['ash','helicopter'].includes(zone))await p.keyboard.down('Space')
    await p.keyboard.down('w')
    await p.mouse.move(770,385)
    await p.waitForTimeout(1500)
    await p.keyboard.up('Space')
    await p.keyboard.up('w')
    await p.keyboard.press('Escape')
    await p.waitForTimeout(400)
    await p.keyboard.press('Escape')
    await p.waitForTimeout(500)
    console.log(zone,(await p.locator('body').innerText()).slice(0,140))
  }
  await p.close()
}
async function phone(zone){
  const p=await open(zone,true,'Medium')
  for(const [width,height] of [[390,664],[360,640],[750,342],[640,320]]){
    await p.setViewportSize({width,height})
    await p.waitForTimeout(350)
    await p.screenshot({path:out+'/'+zone+'-'+width+'.jpg',quality:88})
    const conflicts=await p.evaluate(()=>{
      const elements=[...document.querySelectorAll('#mission-card,#toolbar,#stick,#mobile button,#readouts,#area,#help,#hud section:not(:empty),#waypoint span')]
        .map(el=>({name:el.id||el.textContent,box:el.getBoundingClientRect()})).filter(e=>e.box.width>0)
      return elements.flatMap(({name,box:a},i)=>elements.slice(i+1).filter(({box:b})=>
        Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1 &&
        Math.min(a.right,b.right)-Math.max(a.left,b.left)>1).map(b=>[name,b.name]))
    })
    if(conflicts.length){console.error('Overlap',zone,width,conflicts);process.exitCode=1}
    const stick = await p.locator('#stick').boundingBox()
    if(stick)await p.touchscreen.tap(stick.x+stick.width/2,stick.y+6)
    if(width===640)await p.locator('#buttons button').first().tap()
  }
  console.log('touch',zone)
  await p.close()
}
async function soak(){
  const pilots=[]
  try {
    for(const zone of places){
      const p=await open(zone,false,'Low')
      await p.setViewportSize({width:900,height:506})
      await p.mouse.click(450,253)
      if(zone==='street')await p.keyboard.press('f')
      pilots.push({zone,p})
    }
    const start=Date.now()
    for(let i=0;Date.now()-start<120000;i++){
      await Promise.all(pilots.map(async ({zone,p})=>{
        const again=p.getByRole('button',{name:/^(Retry|New night)$/}).first()
        if(await again.isVisible()){
          await again.click()
          await p.waitForFunction(()=>document.querySelector('#boot').hidden)
        }
        const key=['ash','helicopter'].includes(zone)?['Space','w','a','s','ShiftRight','d'][i%6]:
          ['jet','plane'].includes(zone)?'ShiftRight':zone==='stairs'?'w':['w','d','s','a'][i%4]
        await p.keyboard.down(key)
        if(zone==='roof')await p.mouse.down()
        await p.mouse.move(450+30*Math.sin(i),250+10*Math.cos(i))
        await p.waitForTimeout(1250)
        await p.keyboard.up(key)
        if(zone==='roof')await p.mouse.up()
        if(i%5===0&&['jet','plane','ash','helicopter'].includes(zone))await p.keyboard.press('c')
        if(i%8===0)console.log('Playing',zone,i,(await p.locator('body').innerText()).slice(0,65))
      }))
    }
    console.log('Play time',Date.now()-start)
  }finally{for(const {p} of pilots)await p.close()}
}
try{
  if(task==='soak') await soak()
  for(const zone of places){
    if(task!=='phone' && task!=='soak')await run(zone,'High')
    if(task!=='bench'&&task!=='soak')await phone(zone)
  }
  if(task==='bench'&&!single)for(const quality of ['Medium','Low'])await run('street',quality)
}finally{await browser.close()}
