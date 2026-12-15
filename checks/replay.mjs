import {writeFile} from 'node:fs/promises'
export default async p=>{
 await p.keyboard.press('b')
 await p.locator('#record').click()
 await p.keyboard.down('Space')
 await p.waitForFunction(()=>window.studio.frame>167)
 await p.keyboard.up('Space')
 await p.keyboard.down('w')
 await p.waitForFunction(()=>window.studio.frame>383)
 await p.keyboard.up('w')
 await p.keyboard.down('d')
 await p.waitForFunction(()=>window.studio.frame>470)
 await p.keyboard.up('d')
 await p.screenshot({path:'captures/15-panel.png'})
 const list=[]
 for(const angle of ['Record','Port','Overhead','Orbit']){
  if(angle!=='Record'){
   await p.locator('#angle').selectOption({label:angle})
   await p.locator('#replay').click();await p.keyboard.press('b')
   await p.waitForFunction(()=>window.studio.frame>=237,null,{timeout:30000})
   await p.screenshot({path:'captures/15-'+angle+'.png'})
   await p.keyboard.press('b')
  }
  await p.waitForFunction(()=>window.studio.mode==='idle',null,{timeout:68000})
  const data=await p.evaluate(()=>({frames:studio.frame,hash:studio.lastHash,p:mn.heli.p.toArray()}))
  console.log(angle,data);list.push({angle,...data})
  await writeFile('captures/15-replays.json',JSON.stringify(list,null,2))
 }
 if(list.some(x=>x.hash!==list[0].hash||x.frames!==1200))throw Error('take mismatch')
 const down=p.waitForEvent('download',{timeout:24000})
 await p.locator('#focus').fill('21')
 await p.locator('#png').click()
 await (await down).saveAs('captures/15-4k.png')
}
