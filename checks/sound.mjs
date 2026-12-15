import assert from 'node:assert/strict'
export default async p=>{
 const reading=()=>p.evaluate(()=>{
  const d=new Float32Array(window.analyser.fftSize)
  window.analyser.getFloatTimeDomainData(d)
  return Math.max(...d.map(Math.abs))
 })
 await p.mouse.click(720,405)
 await p.waitForTimeout(500)
 const rain=await reading()
 await p.mouse.down()
 await p.waitForTimeout(315)
 const shot=await reading()
 await p.mouse.up()
 await p.keyboard.press('m')
 await p.waitForTimeout(700)
 const quiet=await reading()
 console.log({rain,shot,quiet})
 assert(rain>.0001&&shot>.0001&&quiet<.0001)
}
