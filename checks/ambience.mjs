export default async p=>{
 const download=p.waitForEvent('download',{timeout:48000})
 await p.evaluate(async()=>{
  const rate=48000,n=rate*90,ctx=new OfflineAudioContext(2,n,rate)
  const audio=new window.engine.audio.constructor(ctx)
  const sound=(t,a,b,d,v,noise=true,pan=0,attack=.012)=>audio.play(a,b,d,v,noise,t,attack,pan)
  // Schedule the game's sound generators against the edit clock.
  const out=audio.out.gain
  for(const [s,level] of [[0,.56],[1.92,.64],[2,.55],[5.2,.4],[8,.24],[13,.52],[19,.63],[23,.49],[32,.51],[34,.7],[34.45,.033],[37,.065],[40,.33],[43,.44],[48,.49],[54,.56],[56,.39],[63,.5],[65,.39],[69,.15],[74,.47],[80.64,.6],[81,.077],[81.86,.078],[82.36,.58],[84,.14],[87,.31],[89,.22],[90,0]])out.linearRampToValueAtTime(level,s)
  audio.boom(2.07)
  sound(.16,4700,92,2.21,.88,true,-.92,1.22)
  sound(.12,310,54,2.12,.29,false,-.85,1.18)
  for(const t of [7.68,13.1,21.88,28,33.96,43,49.7,77.75,82.09])audio.boom(t)
  for(const t of [6,9,12,15,18,20])sound(t,224,1720,3.2,.19,true,t%2?.7:-.7,.76)
  for(let i=0;i<52;i++){
   const t=i*.403
   sound(t,4100,1480,.065,.04,true,Math.sin(i*21))
  }
  for(const t of [22.4,23.32,24,24.34,25.3,27.2,44.1])sound(t,170,49,.44,.39,false)
  for(let i=0;i<22;i++){
   const t=25.85+i*.18333
   sound(t,5000,139,.21,.53);sound(t,157,45,.19,.54,false)
  }
  sound(32,540,1080,.47,.18,false)
  for(const t of [32.68,32.91,39,64,70.1]){
   sound(t,4800,240,4,.84,true,-.88,1.25);sound(t,218,54,4,.16,false,-.96,1.25);sound(t+.5,110,28,3,.5,false,-.7,.81)
  }
  for(const t of [44.27,45.19,46.31,47.6]){sound(t,7200,160,.55,.91);sound(t,150,39,.37,.85,false)}
  for(const t of [48,51,53]){
   sound(t,70,165,2.87,.19,false,.37,.39);sound(t,300,1200,2.98,.46,true,-.48,.65)
  }
  for(const base of [56,74]){
   for(let j=0;j<(base===56?73:91);j++){
    const t=base+j*.109
    sound(t,132,41,.18,.47,false,Math.sin(j*.067)*.54)
    sound(t,593,82,.168,.48,true,Math.cos(j*.079)*.7)
   }
  }
  sound(61.78,450,1090,.46,.24,false);sound(63.41,480,960,.8,.3,false)
  for(const t of [74,76,78.1,79.9,82.1])sound(t,480,78,2.56,.98,true,.38,.27)
  sound(80.45,3550,143,2.37,1.28,true,-1,.85)
  const buffer=await ctx.startRendering()
  const result=new ArrayBuffer(n*4+44),dv=new DataView(result)
  const str=(i,s)=>[...s].forEach((v,j)=>dv.setUint8(i+j,v.charCodeAt(0)))
  const put=(i,v)=>dv.setUint32(i,v,true),short=(i,v)=>dv.setUint16(i,v,true)
  str(0,'RIFF');put(4,36+n*4);str(8,'WAVEfmt ');put(16,16);short(20,1);short(22,2);put(24,rate);put(28,rate*4);short(32,4);short(34,16);str(36,'data');put(40,n*4)
  for(let j=0;j<2;j++){const samples=buffer.getChannelData(j);for(let i=0;i<n;i++)dv.setInt16(i*4+44+j*2,Math.tanh(samples[i])*32767,true)}
  const a=document.createElement('a');a.download='game.wav';a.href=URL.createObjectURL(new Blob([result],{type:'audio/wav'}));a.click()
 })
 await(await download).saveAs('trailer/work/game.wav')
}
