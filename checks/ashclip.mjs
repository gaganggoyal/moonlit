import {record} from './flightclip.mjs'
export default async(p,phase)=>{
 await p.waitForFunction(()=>window.mn.t>=1.53)
 const clip=await record(p,phase,8100)
 await p.waitForFunction(()=>window.mn.t>=2.59)
 await p.screenshot({path:'captures/14-rock.png'})
 await clip.finish()
}
