export default async p=>{
 await p.waitForTimeout(1900);await p.screenshot({path:'captures/14-1.png'})
 await p.keyboard.press('c');await p.waitForTimeout(740);await p.screenshot({path:'captures/14-2.png'})
}
