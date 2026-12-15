// Fixed input cues, spline keys and camera marks, in game units. Executed inside Chrome.
export default async function run({vertical,preview,probe,from=0,to=90}){
 const E=window.engine,{T,gl,cam,move,night,air,session,env,weather,lens,params}=E
 const V=(...a)=>new T.Vector3(...a)
 const base=preview?640:3840,short=base*9/16,W=vertical?short:base,H=vertical?base:short
 gl.setSize(W,H,false);E.rain.rt.setSize(W,H)
 const canvas=gl.domElement
 const layer=new T.Scene(),lens2=new T.OrthographicCamera(-1,1,1,-1,0,2)
 lens2.position.z=1
 const board=document.createElement('canvas')
 board.width=W;board.height=H
 const c=board.getContext('2d'),map=new T.CanvasTexture(board);map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter
 const ink=new T.MeshBasicMaterial({map,transparent:true,depthTest:false,depthWrite:false})
 layer.add(new T.Mesh(new T.PlaneGeometry(2,2),ink))
 let title=''
 const caption=(label,alpha=1)=>{
  if(!label)return
  if(label!==title){
   c.clearRect(0,0,W,H)
   const main=label==='title'||label==='end',y=main?H*(label==='end'?.5:.38):H*(vertical?.69:.8)
   const gradient=c.createLinearGradient(0,0,0,H)
   gradient.addColorStop(0,'#0000');gradient.addColorStop(.57,'#0000');gradient.addColorStop(1,main?'#02081477':'#04122abb')
   c.fillStyle=gradient;c.fillRect(0,0,W,H)
   if(label==='end'){c.fillStyle='#010c1b9c';c.fillRect(0,0,W,H)}
   c.textAlign='center';c.textBaseline='middle';c.shadowBlur=W*.013;c.shadowColor='#000';c.shadowOffsetY=W*.003
   const text=(word,Y,size,col,font='900')=>{
    c.fillStyle=col;c.font=font+' '+size+'px Arial, sans-serif';c.fillText(word,W/2,Y,W*.89)
   }
   if(main){
    const a=W*(vertical?.158:.098)
    text('MONSOON',y-a*.4,a,'#fcfffd','italic 900')
    text('NIGHT',y+a*.43,a,'#ffb647','italic 900')
    text(label==='end'?'PLAY FREE IN YOUR BROWSER':'M E G H P U R     /     0 7',y+a*1.25,W*(vertical?.042:.019),'#f5ffff')
    if(label==='end')text('C O M I N G   S O O N',y+a*1.68,W*(vertical?.032:.014),'#a0edeb')
   }else text(label,y,W*(vertical?.066:.042),'#fff')
   map.needsUpdate=true;title=label
  }
  ink.opacity=alpha
  gl.autoClear=false;gl.setRenderTarget(null);gl.render(layer,lens2);gl.autoClear=true
 }
 const cues=[[2.07,5.62,'title'],[23,27.3,'Hold the roof until dawn.'],[48.5,52.8,'A whole city under water.'],[58.1,61.55,'Bring them home.'],[64.4,67.18,'Fly it.'],[74.1,77.34,'Ash Run'],[87.77,90.5,'end']]
 function overlay(t){
  for(const [a,b,label] of cues)if(t>=a&&t<b)caption(label,Math.min(1,(t-a)*5,(b-t)*4))
 }
 const spline=new T.CatmullRomCurve3([V(-11,35,30),V(-8,21,24),V(-2.8,10,17),V(1.66,3.4,11.8),V(.83,1.88,8.69)])
 const look=(camera,a,b,fov=56)=>{
  camera.position.copy(a);camera.lookAt(b);camera.fov=fov;camera.aspect=W/H;camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
 }
 const wide=vertical?1.47:1,choose=(a,b)=>vertical?b:a
 let t=0,world,phase='',lead,active=false
 air.tick(2.28,move.pos,()=>{},()=>{});session.watch=true;session.shake=.48;night.delay=0
 E.roof=()=>{
  const u=t%1
  cam.aspect=W/H;cam.fov=choose(56,70);cam.updateProjectionMatrix()
  lens.focus=0
  if(t<2){
   lens.focus=1.38
   look(cam,V(-1.16+t*.21,1.29+.025*Math.sin(t*57)*Math.exp(-((t-1.47)**2)*34),-12.32),V(.64,1.12,-12.94),choose(54,68))
  }else if(t<6){
   const a=t-2
   look(cam,V(-2,10,17-a*.56),V(6,6,-34),choose(53,72))
   env.bolt.value+=Math.exp(-a*3.4)
  }else if(t<14){
   const q=(t-6)/8,v=q*q*(3-2*q),p=spline.getPoint(v)
   if(vertical)p.z+=3.3*(1-v)
   look(cam,p,V(.35,1.43,3.8).lerp(V(4,6.2,-15),1-v),choose(61,79))
  }else if(t<17){
   const a=t-14
   look(cam,V(-2.86+a*.66,.24+a*.052,1.89),V(.91,.35,-8),choose(63,78))
  }else if(t<19.5){
   const a=t-17
   look(cam,V(-5.2-a*.81,2.24,.74),V(-9.06,3.32,-5.3),choose(53,74))
  }else if(t<22){
   const a=t-19.5
   look(cam,V(6.89+a*.66,1.15,-8.72),V(9.51,3.43,-12.4),choose(46,75))
  }else if(t<25.8&&lead){
   const b=lead.position.clone().add(V(0,1,0))
   look(cam,b.clone().add(V(1.6,.51,3.7+(t-22)*.45)),b,choose(52,62))
  }else if(t>=30&&t<33.92){
   const a=t-30
   look(cam,V(-6.3+a*1.12,5.7,11.2),V(0,2.45,-6.2),choose(59,80))
  }else if(t>=33.92&&t<40){
   const a=(t-34)*.14-.28
   look(cam,V(Math.sin(a)*3.6,1.42+(t-34)*.26,6+Math.cos(a)*3.4),V(.1,2.3,-3.55),choose(63,76))
  }else if(t>=40&&t<44){
   const a=t-40
   look(cam,V(9.5-a*1.1,12.7,-7),V(-2,15-a*.83,-22),choose(62,76))
  }else if(t>=84){
   const a=(t-84)/6
   env.dawn.value=Math.min(1,.37+a*1.27);weather.strength.value=.46*(1-a)
   look(cam,V(1.34-4*a,1.34+13*a*a,9.65+a*13),V(-1.81,2.56,-6),choose(61,75))
  }
 }
 E.view=()=>{
  const w=world,camera=w.camera
  camera.aspect=W/H
  if(vertical)camera.fov=84
  if(t<56){
   const p=w.street.p,a=t<51?t-48:t<53?t-51:t-53
   if(t>=53)look(camera,p.clone().add(V(Math.sin(a*.29)*3,2.1+a*1.49,wide*6.5)),p.clone().add(V(0,1.2,-2)),choose(64,81))
   else if(t>=51)look(camera,p.clone().add(V(-2.61,1.84,4.53*wide)),p.clone().add(V(0,.96,-.3)),choose(58,72))
   else look(camera,p.clone().add(V(1.7-a*.49,1.12+a*.63,5.73*wide)),p.clone().add(V(0,.92,-2.32)),choose(63,81))
  }else if(t<64){
   const p=w.heli.p,a=t-56
   if(a<4.6)look(camera,p.clone().add(V(Math.cos(a*.46+.3)*10,4.67,12*wide)),p.clone().add(V(0,-2.45,-1.4)),choose(56,73))
   else {const b=w.heli.rescue.position.clone();look(camera,p.clone().add(V(6.9-a*.43,-.73,10*wide)),p.clone().lerp(b,.39),choose(62,80))}
  }else if(t<74){
   if(t>=71.5){
    const p=w.flight.p
    look(camera,p.clone().add(V(-16,6.6,wide*16)),p.clone().add(V(0,0,-2)),choose(59,72))
   }
  }else if(t<84){
   const p=w.heli.p
   if(t<77){
    const a=t-74
    look(camera,p.clone().add(V(15-a*4.8,8.4,16*wide)),p.clone().add(V(0,-1.38,-4)),choose(62,74))
   }else if(t<79){
    look(camera,p.clone().add(V(12,3.62,12*wide)),p.clone().add(V(0,1,0)),choose(56,73))
   }else{
    const a=t-79
    look(camera,p.clone().add(V(4-a*.49,4.4,14*wide)),p.clone().add(V(0,2.1,-1)),choose(61,74))
   }
  }
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
 }
 function switchZone(zone,flags=[]){
  for(const key of ['alpine','vent','low'])params.delete(key)
  for(const k of flags)params.set(k,'')
  session.travel(zone);world=E.world()
 }
 function tick(i,render){
  t=i/60
  const at=s=>i===Math.round(s*60)
  E.render=render
  let dt=1/60
  if(t<2)dt*=.5
  if(at(22)){session.watch=false;night.spawn();lead=night.foes[0].o;night.next=3}
  if(t>=22&&t<25.8)dt*=.54
  if(t>=25.8&&t<30||t>=44&&t<48){
   if(!night.foes.length)night.spawn()
   const target=night.foes[0].o.position.clone().sub(move.pos)
   move.yaw=Math.atan2(-target.x,-target.z);move.pitch=Math.atan2(target.y-.74,Math.hypot(target.x,target.z))
   if(i%11===0)session.action('Fire')
  }
  if(at(30)){session.action('Release');move.yaw=0;move.pitch=-.09}
  if(at(32))air.strikeAt(V(.23,0,-5.18))
  if(t>=34.05&&t<40)dt*=.1
  if(at(40))air.cueSupply()
  if(at(44))night.cycle()
  if(at(46))night.cycle()
  if(at(48)){session.action('Release');switchZone('street');world.down('KeyF');world.down('KeyW')}
  if(at(51)||at(53)){
   switchZone('street')
   const s=world.street,j=t===51?1:2
   s.vehicles[j].root.position.set(24,-.08,j===1?-22:-70)
   s.p.copy(s.vehicles[j].root.position);s.action();s.speed=6;world.down('KeyW')
  }
  if(at(56)){switchZone('helicopter');world.down('Space')}
  if(at(56.9)){world.keys.delete('Space');world.down('KeyW')}
  if(at(59.13))world.keys.delete('KeyW')
  if(at(60.2))world.down('KeyF')
  if(at(64)){switchZone('jet');world.flight.p.set(-480,184,-904);world.flight.speed=127}
  if(at(67))switchZone('jet',['alpine'])
  if(at(69.55))world.flight.view=3
  if(at(71.5))world.flight.view=0
  if(at(74))switchZone('ash',['vent'])
  if(t>=74&&t<77)dt*=.54
  if(at(77)){switchZone('ash',['low']);world.down('KeyW')}
  if(at(79)){switchZone('ash');world.t=2.005}
  if(t>=79&&t<84)dt*=.25
  if(at(84)){switchZone('roof');session.watch=true;move.yaw=.04;move.pitch=-.49}
  E.step(dt)
  if(render)overlay(t)
 }
 if(params.has('poster')){
  for(let i=0;i<=2146;i++)tick(i,i===2146)
  caption('title',1)
  return canvas.toDataURL('image/jpeg',.98)
 }
 const sceneFrames=[.76,2.35,7,11,13.8,15.6,18.4,20.9,23.65,25.7,27.32,31.2,33.88,34.75,36.5,39,41.1,43,44.56,46.7,49.8,52.4,54.68,57.78,60.9,62.5,65.3,68.4,70.2,72.7,75.4,78,81.1,81.69,82.15,84.5,86.8,89]
 if(preview){
  const tile=document.createElement('canvas')
  const cols=vertical?9:5,tw=vertical?157.5:280,th=vertical?280:157.5
  tile.width=Math.ceil(cols*tw);tile.height=Math.ceil(Math.ceil(sceneFrames.length/cols)*th)
  const ctx=tile.getContext('2d')
  let n=0
  for(let i=0;i<5400;i++){
   const mark=i===Math.round(sceneFrames[n]*60)
   tick(i,mark)
   if(mark){
    const x=n%cols*tw,y=Math.floor(n/cols)*th
    ctx.drawImage(canvas,x,y,tw,th);ctx.fillStyle='white';ctx.font='bold 12px monospace';ctx.fillText(String(sceneFrames[n]),x+4,y+15);n++
    await new Promise(r=>setTimeout(r,2))
   }
  }
  return tile.toDataURL('image/jpeg',.9)
 }
 let chunks=[],error,count=0,bytes=0
 const encoder=new VideoEncoder({error:e=>error=String(e),output:chunk=>{
  const buffer=new Uint8Array(chunk.byteLength);chunk.copyTo(buffer);chunks.push(buffer);bytes+=buffer.length;count++
 }})
 let config={codec:'avc1.640034',width:W,height:H,bitrate:vertical?31000000:36600000,framerate:60,latencyMode:vertical?'quality':'realtime',avc:{format:'annexb'}}
 if(!(await VideoEncoder.isConfigSupported(config)).supported)throw Error('Chrome does not support requested H.264 profile')
 encoder.configure(config)
 const start=performance.now()
 for(let i=0;i<to*60;i++){
  if(error)throw Error(error)
  tick(i,i>=from*60)
  if(i<from*60)continue
  const f=new VideoFrame(canvas,{timestamp:Math.round((i-from*60)*1e6/60),duration:16667,alpha:'discard'})
  encoder.encode(f,{keyFrame:i%120===0||i===from*60});f.close()
  const until=performance.now()+15000
  while(encoder.encodeQueueSize>3&&!error){
   if(performance.now()>until)throw Error('Encoder stopped at frame '+i)
   await new Promise(r=>setTimeout(r,2))
  }
  if(vertical&&i%120===119){
   await encoder.flush()
   if(count!==i+1-from*60)throw Error('Encoder count mismatch on frame '+i+' got '+count)
  }
  if(i%240===0){console.log('Render',i,Math.round((performance.now()-start)/1000)+'s',count,Math.round(bytes/1048576)+' MiB');await new Promise(r=>setTimeout(r,0))}
 }
 await encoder.flush()
 if(error||count!==(to-from)*60)throw Error(error||'Frame count '+count)
 encoder.close()
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob(chunks,{type:'application/octet-stream'}));a.download='render.h264';a.click()
 return {W,H,count,bytes,seconds:(performance.now()-start)/1000}
}
