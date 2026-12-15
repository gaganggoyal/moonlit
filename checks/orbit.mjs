import measure from './measure.mjs'
export default async(p,phase)=>{
 await p.waitForTimeout(5820);await p.screenshot({path:'captures/10-east.png'})
 await measure(p,phase);await p.waitForTimeout(3700);await p.screenshot({path:'captures/10-west.png'})
 await p.waitForTimeout(6840)
}
