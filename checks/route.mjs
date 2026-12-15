import {writeFile} from 'node:fs/promises'
export default async p=>{
 const log=[]
 for(let j=0;j<31;j++){
  await p.waitForTimeout(987)
  if([0,6,14,21,25,29].includes(j))await p.screenshot({path:'captures/13-flight-'+j+'.png'})
  const row=await p.evaluate(()=>[document.querySelector('#stats').textContent,document.querySelector('#area').textContent,document.querySelector('#readouts').textContent])
  log.push(row)
  if(j%4===0)console.log(row)
 }
 await writeFile('captures/13-route.json',JSON.stringify(log))
}
