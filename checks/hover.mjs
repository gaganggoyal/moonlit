export default async p=>{
 await p.keyboard.down('Space');await p.waitForTimeout(1110);await p.keyboard.up('Space')
 await p.keyboard.down('w');await p.waitForTimeout(1620);await p.keyboard.up('w')
 await p.waitForTimeout(500)
}
