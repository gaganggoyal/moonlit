export default async p=>{
 for(let j=0;j<5;j++){
  await p.evaluate(()=>{const h=window.mn.heli;h.p.copy(h.rescue.position);h.p.y+=6;h.v.set(0,0,0)})
  await p.keyboard.press('f')
  await p.waitForFunction(j=>window.mn.ash.rescues>j,j,{timeout:9000})
 }
 console.log(await p.locator('#readouts').innerText())
}
