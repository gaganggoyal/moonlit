import {writeFile} from 'node:fs/promises'
export default async p=>{
 const browser=p.context().browser()
 const q=await browser.newPage({viewport:{width:1104,height:680}})
 await q.addInitScript(()=>localStorage.setItem('mn.profile',JSON.stringify({name:'Zoya',call:'Calypso'})))
 q.on('pageerror',e=>console.error(e.message))
 await q.goto(p.url())
 await q.waitForSelector('#boot[hidden]',{state:'attached',timeout:18000})
 const pause=async page=>{
  await page.bringToFront()
  if(await page.locator('body').getAttribute('data-screen')!=='pause')await page.keyboard.press('Escape')
  await page.waitForSelector('.friends')
 }
 await pause(p)
 await p.getByRole('button',{name:'Create',exact:true}).click()
 await p.waitForSelector('.friends button:text("Leave room")',{timeout:8000})
 const code=(await p.locator('.friends output').innerText()).split(' ')[0]
 await p.screenshot({path:'captures/16-room.png'})
 await p.keyboard.press('Escape')
 await p.keyboard.down('Space');await p.waitForTimeout(1530);await p.keyboard.up('Space')
 await pause(q)
 await q.getByLabel('Room code').fill(code)
 await q.getByRole('button',{name:'Join',exact:true}).click()
 await q.waitForSelector('.friends button:text("Leave room")',{timeout:8000})
 await q.keyboard.press('Escape')
 await q.keyboard.down('Space');await q.waitForTimeout(1060);await q.keyboard.up('Space')
 await q.keyboard.down('w');await q.waitForTimeout(1250);await q.keyboard.up('w')
 await p.bringToFront()
 if(await p.locator('body').getAttribute('data-screen')==='pause')await p.keyboard.press('Escape')
 const samples=[]
 for(let j=0;j<6;j++){
  await p.waitForTimeout(1010)
  const get=page=>page.locator('#net').textContent()
  samples.push([await get(p),await get(q)])
  console.log(samples.at(-1))
  if(j===1){await p.screenshot({path:'captures/16-together.png'});await q.screenshot({path:'captures/16-guest.png'})}
 }
 await writeFile('captures/16-latency.json',JSON.stringify(samples,null,2))
 if(!samples.some(pair=>pair.every(s=>s.includes('2/8'))))throw Error('pilot not seen')
 await q.close()
 await p.waitForFunction(()=>document.getElementById('net').textContent.includes('1/8'),null,{timeout:5000})
}
