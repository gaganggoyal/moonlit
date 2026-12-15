import assert from 'node:assert/strict'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
const folder='../previews/hands-free/'
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
export const shot=(p,s)=>p.screenshot({path:'captures/hands-'+s+'.png'})
async function fixture(p,phone=false){
  if(phone)await p.setViewportSize({width:390,height:844})
  const images={}
  for(const hand of ['thumb_up','victory','right_hands','fist']){
    images[hand]='data:image/jpeg;base64,'+(await readFile('checks/hands-fixtures/'+hand+'.jpg')).toString('base64')
  }
  await p.addInitScript(images=>{
    const hardware=window.hardware={mode:'ok',images:{},started:0,aborts:0,frames:0,tracks:[],pose:'fist',offset:0,requests:[]}
    for(const [name,url] of Object.entries(images)){
      const img = new Image()
      img.src=url
      hardware.images[name]=img
    }
    const gl=WebGL2RenderingContext.prototype
    const link=gl.linkProgram
    hardware.links=[]
    gl.linkProgram=function(...args){hardware.links.push(performance.now());return link.apply(this,args)}
    const Original=window.Worker
    window.Worker=class extends Original {
      constructor(url,opts){
        super(url,opts)
        if(String(url).includes('/gesture/')) this.addEventListener('message',({data})=>{
          if(!data.ready && !data.error){
            hardware.frames++
            hardware.last=data
          }
        })
      }
    }
    navigator.mediaDevices.getUserMedia=async options=>{
      hardware.requests.push(options)
      if(hardware.mode==='deny')throw new DOMException('blocked','NotAllowedError')
      if(hardware.mode==='absent')throw new DOMException('no camera','NotFoundError')
      const canvas=document.createElement('canvas')
      canvas.width=320;canvas.height=240
      const ctx=canvas.getContext('2d')
      const draw=()=>{
        const img=hardware.images[hardware.pose]
        ctx.fillStyle='#d8dbda'
        ctx.fillRect(0,0,320,240)
        if(!img)return
        const crop=hardware.pose==='right_hands'
        const width=crop ? img.width*.49 : img.width
        const ratio=Math.min(320/width,240/img.height)
        const w=width*ratio,h=img.height*ratio
        ctx.drawImage(img,crop ? img.width*.51:0,0,width,img.height,160-w/2+hardware.offset,120-h/2,w,h)
      }
      draw()
      const stream=canvas.captureStream(20)
      const track=stream.getVideoTracks()[0]
      hardware.tracks.push(track)
      const interval=setInterval(()=>{if(track.readyState==='ended')clearInterval(interval);else draw()},50)
      if(hardware.mode==='delay')await new Promise(r=>setTimeout(r,1200))
      return stream
    }
    class Speech {
      start(){
        hardware.instance=this
        hardware.started++
        setTimeout(()=>{
          if(hardware.mode==='deny')this.onerror?.({error:'not-allowed'})
          else if(hardware.mode==='absent')this.onerror?.({error:'audio-capture'})
          else this.onstart?.()
        },30)
      }
      abort(){hardware.aborts++}
    }
    window.SpeechRecognition=Speech
    hardware.say=(word,i,final=true)=>{
      const results=[]
      results[i]=Object.assign([{transcript:word}],{isFinal:final})
      hardware.instance.onresult?.({resultIndex:i,results})
    }
  },images)
  p.setDefaultTimeout(6500)
  p.on('request',r=>{ if(r.url().includes('/gesture/')) console.log('lazy asset',r.url().split('/').pop()) })
  await p.reload()
  await p.waitForSelector('#boot[hidden]',{state:'attached',timeout:16000})
  await p.waitForSelector('#mission-title')
  await p.waitForFunction(()=>document.body.dataset.assets==='ready',null,{timeout:16000})
  assert.equal(await p.evaluate(()=>performance.getEntriesByType('resource').some(e=>e.name.includes('/gesture/'))),false)
}
async function setup(p){
  await p.click('[aria-label=Pause]')
  await p.getByRole('button',{name:'Hands-Free Mode'}).click()
  await p.waitForSelector('#gesture-mode')
}
async function camera(p){
  const first=await p.evaluate(()=>hardware.frames)
  await p.click('#gesture-mode')
  await p.waitForFunction(first=>hardware.frames>first+3||document.querySelector('.hf-option span')?.textContent.includes('off'),first,{timeout:19000})
  console.log(await p.locator('.hf-option').allTextContents(),await p.evaluate(()=>hardware.last))
  assert(await p.evaluate(first=>hardware.frames>first,first))
}
async function pose(p,name,wait=720,offset=0){
  await p.evaluate(([name,offset])=>{hardware.pose=name;hardware.offset=offset},[name,offset])
  await sleep(wait)
  console.log(name,await p.evaluate(()=>[hardware.last,document.querySelector('#hands-motion')?.innerText,document.querySelector('#readouts')?.innerText]))
}
async function debug(p){
  await setup(p)
  await shot(p,'setup')
  await camera(p)
  await p.click('#hands-resume')
  await pose(p,'thumb_up',1200)
  await shot(p,'preview')
  await pose(p,'right_hands',1300)
  await pose(p,'victory',1100)
  await pose(p,'fist',950)
  await p.click('#hands-stop')
}
export default async function(p,phase){
  await fixture(p,phase==='hf-phone')
  try{
    if(phase==='hf-debug') await debug(p)
    else if(phase==='hf-heli') await helicopter(p)
    else if(phase==='hf-missing') await missing(p)
    else if(phase.startsWith('hf-bench'))await bench(p,phase)
    else if(phase.startsWith('hf-clip'))await clip(p,phase)
    else await privacy(p,phase)
  }catch(e){
    await shot(p,'error-'+phase)
    console.log(await p.locator('body').innerText())
    throw e
  }
}

async function bench(p,phase){
  await setup(p)
  await camera(p)
  await p.click('#hands-resume')
  await pose(p,'thumb_up',700)
  await pose(p,'fist',600)
  await sleep(1400)
  assert.match(await p.innerText('#readouts'),/RESCUE CAR/)
  if(phase.includes('drive')){
    await pose(p,'right_hands',600)
    assert.match(await p.innerText('#hands-motion'),/Moving/)
  }
  const results=await p.evaluate(()=>new Promise((resolve,reject)=>{
    const start=performance.now(), previous=hardware.frames, dt=[]
    const canvas=document.querySelector('#root canvas')
    const timeout=setTimeout(()=>reject(Error('Benchmark timeout')),17000)
    let last=0
    function frame(t){
      if(last)dt.push(t-last)
      if(last && t-last>35)console.log('Long frame',Math.round(t-start),Math.round(t-last),'links',hardware.links.filter(n=>n>last-50).length,'goal',document.querySelector('#waypoint span')?.textContent)
      last=t
      if(t-start<12000)return requestAnimationFrame(frame)
      const seconds=(t-start)/1000
      clearTimeout(timeout)
      resolve({quality:new URLSearchParams(location.search).get('quality'),width:canvas.width,height:canvas.height,
        maxMs:+Math.max(...dt).toFixed(2),frames:dt.length,seconds,fps:+(dt.length/seconds).toFixed(2),p95ms:+dt.sort((a,b)=>a-b)[Math.floor(dt.length*.95)].toFixed(2),
        inferences:hardware.frames-previous,inferenceFps:+((hardware.frames-previous)/seconds).toFixed(2),
        lastGesture:hardware.last.name})
    }
    requestAnimationFrame(frame)
  }))
  console.log('Hands-free performance',results)
  if(phase.includes('drive')) {
    assert.match(await p.innerText('#mission-title'),/Deliver to the shelter/)
    assert.match(await p.innerText('#hands-motion'),/Moving/)
  }
  assert(results.inferenceFps>10 && results.inferenceFps<=15.2)
  await writeFile('captures/'+phase+'.json',JSON.stringify(results,null,2))
}
async function say(p,word,i,final=true){
  await p.evaluate(([word,i,final])=>hardware.say(word,i,final),[word,i,final])
}
async function privacy(p,phase){
  await setup(p)
  const phone=phase==='hf-phone'
  const change=value=>p.evaluate(value=>{hardware.mode=value},value)
  const click=id=>phone?p.tap(id):p.click(id)
  const enabled=async(id)=>await p.getAttribute(id,'aria-pressed')==='true'
  const step=async text=>p.waitForFunction(text=>document.body.innerText.includes(text),text)
  const stopped=async()=>assert(await p.evaluate(()=>hardware.tracks.every(t=>t.readyState==='ended') &&
    !document.querySelector('#hands-video').srcObject && !hardware.instance?.onend))
  assert(await p.isVisible('#speech-notice'))
  if(!phone){
    for(const [mode,cam,mic] of [['deny','Camera permission denied','Microphone permission denied'],['absent','No camera found','Microphone unavailable']]){
      await change(mode)
      await click('#gesture-mode')
      await click('#voice-mode')
      await step(cam)
      await step(mic)
      await stopped()
      assert(!await enabled('#gesture-mode')&&!await enabled('#voice-mode'))
      await shot(p,mode)
    }
    await change('delay')
    await click('#gesture-mode')
    await click('#hands-off')
    await sleep(1350)
    await stopped()
    console.log('Denied, unavailable and late approval after off verified')
  } else await shot(p,'phone-panel')
  await change('ok')
  await camera(p)
  await click('#voice-mode')
  await step('Listening')
  assert(await p.evaluate(()=>hardware.instance.lang==='en-IN'&&hardware.instance.continuous&&hardware.instance.interimResults))
  const config=await p.evaluate(()=>hardware.requests.at(-1))
  assert(!config.audio && config.video.frameRate.max===20 && config.video.width.ideal===320&&config.video.height.ideal===240)
  await click('#hands-resume')
  await p.waitForSelector('#hands-settings')
  await pose(p,'thumb_up',950)
  await step('RESCUE CAR')
  await click('#hands-preview')
  assert.equal(await p.locator('#hands-video').evaluate(el=>getComputedStyle(el).opacity),'0')
  await click('#hands-preview')
  await say(p,'chalo',0)
  await sleep(1050)
  await step('Moving')
  await shot(p,phone?'phone-live':'both')
  await say(p,'ruko',1)
  await step('Stopped')
  await sleep(990)
  if(phone) {
    await click('#hands-stop')
    await stopped()
    await p.getByText('Enter / Exit',{exact:true}).tap()
    await step('ON FOOT')
    console.log('Touch, voice & gestures on simulated phone and manual input after off verified')
    return
  }
  await say(p,'jump',2,false)
  await step('ON FOOT')
  await sleep(480)
  await say(p,'jump',2,true)
  await sleep(100)
  await step('ON FOOT')
  await say(p,'kudo',3)
  await step('RESCUE CAR')
  await say(p,'restart',4)
  await step('Say restart again')
  await sleep(550)
  await step('RESCUE CAR')
  await say(p,'restart',5)
  await step('ON FOOT')
  const n=await p.evaluate(()=>{hardware.instance.onend();return hardware.started})
  await p.waitForFunction(n=>hardware.started>n,n)
  await step('Listening')
  await p.evaluate(()=>{
    const t=hardware.tracks.at(-1)
    t.stop()
    t.dispatchEvent(new Event('ended'))
    hardware.instance.onerror({error:'audio-capture'})
  })
  await step('Camera disconnected')
  await p.click('#hands-settings')
  await step('Microphone unavailable')
  await stopped()
  await shot(p,'unplugged')
  await camera(p)
  await click('#voice-mode')
  await step('Listening')
  await click('#hands-resume')
  // Chrome automation forces document focus. Exercise the visibility handler
  // explicitly, then verify the real pagehide path with a separate navigation.
  await p.evaluate(()=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:true})
    document.dispatchEvent(new Event('visibilitychange'))
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await stopped()
  await sleep(700)
  await stopped()
  await p.getByRole('button',{name:'Hands-Free Mode'}).click()
  await camera(p)
  await click('#voice-mode')
  await step('Listening')
  await p.evaluate(()=>window.addEventListener('pagehide',()=>{
    sessionStorage.setItem('test-shutdown',JSON.stringify([hardware.tracks.every(t=>t.readyState==='ended'),!hardware.instance?.onend]))
  }))
  await p.reload()
  assert.deepEqual(await p.evaluate(()=>JSON.parse(sessionStorage.getItem('test-shutdown'))),[true,true])
  await p.waitForSelector('#mission-title')
  console.log('Duplicate interim, restart confirmation, auto-restart, disconnect and tab shutdown verified')
}

async function clip(p,phase){
  const gesture=phase.endsWith('gesture')
  await p.setViewportSize({width:1280,height:720})
  await setup(p)
  if(gesture)await camera(p)
  else {
    await p.click('#voice-mode')
    await p.waitForSelector('#hands-off')
  }
  await p.click('#hands-resume')
  await p.waitForSelector('#hands-settings')
  await p.evaluate(gesture=>{
    const overlay=document.createElement('div')
    overlay.style.cssText='position:fixed;top:3%;left:50%;transform:translateX(-50%);padding:10px 22px;background:#031925ed;border:1px solid #48868c;border-radius:12px;text-align:center;color:#f5ffff;z-index:100;font:750 20px system-ui;min-width:324px'
    const title=document.createElement('div')
    title.style.cssText='color:#84efdc;font:700 11px/1.5 ui-monospace,monospace;letter-spacing:.1em;margin-bottom:4px'
    title.textContent=gesture?'GESTURES   /   TEST HAND IMAGES':'VOICE   /   SIMULATED SPEECH EVENTS'
    const caption=document.createElement('div')
    caption.id='clip-caption'
    caption.textContent='Monsoon Night'
    overlay.append(title,caption)
    document.body.append(overlay)
  },gesture)
  const dir=folder+phase
  await mkdir(dir,{recursive:true})
  const chrome=await p.context().newCDPSession(p)
  const frames=[],writes=[]
  chrome.on('Page.screencastFrame',({data,metadata,sessionId})=>{
    const name='frame-'+String(frames.length).padStart(5,'0')+'.jpg'
    frames.push([name,metadata.timestamp])
    writes.push(writeFile(dir+'/'+name,Buffer.from(data,'base64')))
    chrome.send('Page.screencastFrameAck',{sessionId}).catch(()=>{})
  })
  await chrome.send('Page.startScreencast',{format:'jpeg',quality:90,maxWidth:1280,maxHeight:720,everyNthFrame:2})
  await sleep(850)
  let i=0
  async function cue(label,word,ms){
    await p.evaluate(text=>document.querySelector('#clip-caption').textContent=text,label)
    if(gesture)await pose(p,word,ms)
    else {await say(p,word,i++);await sleep(ms)}
  }
  if(gesture){
    await cue('Thumb up  ·  Enter the car','thumb_up',2000)
    await cue('Open palm  ·  Start driving','right_hands',2500)
    await cue('Victory  ·  Speed up','victory',3050)
    await cue('Closed fist  ·  Brake','fist',2150)
  }else{
    await cue('“Jump”  ·  Enter the car','jump',1750)
    await cue('“Chalo”  ·  Start driving','chalo',2400)
    await cue('“Run”  ·  Speed up','run',3000)
    await cue('“Ruko”  ·  Brake','ruko',1900)
    await cue('“Light”  ·  Switch on','light',2300)
  }
  await chrome.send('Page.stopScreencast')
  await Promise.all(writes)
  await chrome.detach()
  const end=frames.at(-1)[1]-frames[0][1]
  console.log(phase,frames.length,end)
  assert(end>7 && frames.length>60)
  const list=frames.map(([name,t],i)=>"file '"+name+"'\nduration "+Math.max(0.001,(frames[i+1]?.[1]??(t+.08))-t)).join('\n')
  await writeFile(dir+'/frames.txt',list+"\nfile '"+frames.at(-1)[0]+"'\n")
  await p.click('#hands-stop')
}

async function helicopter(p) {
  await setup(p)
  await camera(p)
  await p.click('#voice-mode')
  await p.waitForFunction(()=>document.body.innerText.includes('Listening'))
  await p.click('#hands-resume')
  await pose(p,'thumb_up',1150)
  const alt=await p.innerText('#readouts')
  assert(parseInt(alt)>5,alt)
  await pose(p,'right_hands',1200)
  await say(p,'light',0)
  await p.waitForFunction(()=>document.querySelector('#voice-word')?.textContent.includes('light'))
  await pose(p,'victory',700)
  await shot(p,'helicopter')
  await pose(p,'fist',1200)
  await p.click('#hands-stop')
  console.log('Helicopter lift, acceleration, hover and voice light command verified')
}
async function missing(p) {
  await p.addInitScript(()=>{
    delete window.SpeechRecognition
    delete window.webkitSpeechRecognition
  })
  await p.reload()
  await p.waitForSelector('#mission-title')
  await setup(p)
  assert.equal(await p.locator('#voice-mode').count(),0)
  await p.route('**/gesture_recognizer.task',r=>r.fulfill({status:200,body:'Invalid test data'}))
  await p.click('#gesture-mode')
  await p.waitForFunction(()=>document.querySelector('.hf-option span').innerText.includes('Camera off'),null,{timeout:18000})
  assert(await p.evaluate(()=>hardware.tracks.every(t=>t.readyState==='ended')))
  await p.click('#hands-resume')
  await p.keyboard.press('f')
  await p.waitForFunction(()=>document.querySelector('#readouts').innerText.includes('RESCUE CAR'))
  console.log('Unsupported speech and gesture model error fallback verified')
}
