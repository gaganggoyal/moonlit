export async function record(p,phase,length){
 const download=p.waitForEvent('download',{timeout:length+12000})
 await p.evaluate(length=>{
 const canvas=document.querySelector('#root canvas')
 const r=new MediaRecorder(canvas.captureStream(30),{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:10500000})
 r.ondataavailable=e=>{const a=document.createElement('a');a.download='capture.webm';a.href=URL.createObjectURL(e.data);a.click()}
 r.start();setTimeout(()=>r.stop(),length)
 },length)
 return {finish:async()=>{await(await download).saveAs('captures/'+phase+'.webm')}}
}
export default async(p,phase)=>{
 await p.keyboard.down('Space');await p.waitForTimeout(770);await p.keyboard.up('Space')
 await p.keyboard.down('w');await p.waitForTimeout(2210);await p.keyboard.up('w')
 await p.waitForTimeout(1030)
 await p.screenshot({path:'captures/12-city.png'})
 const clip=await record(p,phase,10100)
 await p.keyboard.press('f')
 await p.waitForTimeout(1580)
 await p.screenshot({path:'captures/12-hoist.png'})
 await p.waitForTimeout(3300)
 console.log(await p.locator('#readouts').innerText())
 await p.keyboard.down('Space'); await p.waitForTimeout(2400); await p.keyboard.up('Space')
 await p.waitForTimeout(860)
 await clip.finish()
}
