export default async p=>{
 await p.waitForTimeout(1610);await p.screenshot({path:'captures/14-3.png'})
 await p.keyboard.down('w');await p.waitForTimeout(2270);await p.screenshot({path:'captures/14-4.png'})
}
