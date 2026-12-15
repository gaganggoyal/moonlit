import assert from 'node:assert/strict'
export default async p=>{
 const hold=async(code,seconds)=>{await p.keyboard.down(code);await p.waitForTimeout(seconds*1000);await p.keyboard.up(code)}
 const get=async text=>p.getByText(text,{exact:false}).first().waitFor({timeout:3800})
 // Walk forward and to the right, around whatever is in the way, until F offers the vehicle.
 const walkTo=async name=>{
  const offered=async()=>(await p.locator('#help').innerText()).includes('Enter '+name)
  for(let i=0;i<20&&!await offered();i++){await hold('w',.5);await hold('d',.4)}
  assert(await offered(),name+' not reached')
 }
 await p.waitForTimeout(580)
 await walkTo('Auto-rickshaw')
 await p.keyboard.press('f')
 await get('AUTO-RICKSHAW')
 await p.screenshot({path:'captures/11-auto.png'})
 await p.keyboard.press('f')
 await walkTo('Rescue boat')
 await p.keyboard.press('f')
 await get('RESCUE BOAT')
 await hold('w',1.2)
 await p.screenshot({path:'captures/11-boat.png'})
 console.log('Auto and boat entered, accelerated and exited car lane')
 await p.keyboard.press('Escape');await p.getByText('Roof stairs',{exact:true}).click()
 await p.keyboard.down('w')
 await p.waitForTimeout(3500)
 await p.screenshot({path:'captures/11-stairs.png'})
 await p.waitForTimeout(12400)
 await p.keyboard.up('w')
 assert(!(await p.locator('#help').innerText()).includes('Descend'))
 console.log('Stair descent complete')
}
