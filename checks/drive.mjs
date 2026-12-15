import assert from 'node:assert/strict'
export default async p=>{
 await p.keyboard.press('f')
 await p.keyboard.down('w');await p.waitForTimeout(1430)
 assert.match(await p.locator('#readouts').innerText(),/RESCUE CAR/)
 await p.screenshot({path:'captures/11-drive.png'})
}
