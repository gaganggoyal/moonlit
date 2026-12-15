import {writeFile} from 'node:fs/promises'
export default async (p,phase)=>{
 await p.waitForSelector('[data-bench]',{state:'attached',timeout:24000})
 const data=JSON.parse(await p.locator('[data-bench]').getAttribute('data-bench'))
 await writeFile('captures/'+phase+'.json',JSON.stringify(data,null,2))
}
