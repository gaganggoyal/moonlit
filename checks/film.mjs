import run from './cinematic.mjs'
import {writeFile} from 'node:fs/promises'
export default async(p,phase)=>{
 const params=new URL(p.url()).searchParams,vertical=params.has('portrait'),preview=params.has('sheet')
 const from=Number(params.get('from')||0),to=Number(params.get('to')||90)
 await p.waitForFunction(()=>window.engine!=null,null,{timeout:8000})
 const poster=params.has('poster')
 const down=preview||poster?null:p.waitForEvent('download',{timeout:1800000})
 down?.catch(()=>{})
 const result=await p.evaluate(run,{vertical,preview,from,to})
 if(poster)await writeFile('trailer/Poster.jpg',Buffer.from(result.split(',')[1],'base64'))
 else if(preview)await writeFile('captures/'+phase+'-sheet.jpg',Buffer.from(result.split(',')[1],'base64'))
 else{
  console.log(result)
  await (await down).saveAs('trailer/work/'+phase+'.h264')
  await writeFile('trailer/work/'+phase+'.json',JSON.stringify(result))
 }
}
