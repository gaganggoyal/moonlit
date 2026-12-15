import start from './drive.mjs'
import {writeFile} from 'node:fs/promises'
export default async(p,phase)=>{
 await start(p)
 const log=[]
 for(const [key,count] of [['w',8],['s',14],['w',3]]){
  await p.keyboard.down(key)
  for(let i=0;i<count;i++){
   await p.waitForTimeout(4810)
   const data=await p.evaluate(()=>[document.querySelector('#stats').innerText,document.querySelector('#readouts').innerText,document.querySelector('#area').innerText])
   console.log(data.join(' · '));log.push(data)
   if(i===2||i===6)await p.screenshot({path:'captures/11-road-'+key+i+'.png'})
  }
  await p.keyboard.up(key)
 }
 await writeFile('captures/11-road.json',JSON.stringify(log))
}
