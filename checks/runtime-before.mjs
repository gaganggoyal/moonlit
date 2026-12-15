import {writeFile} from 'node:fs/promises'
export default async p=>{
 const samples=[]
 for(const preset of ['High','Medium','Low']){
  if(preset!=='High'){
    const url=new URL(p.url());url.searchParams.set('quality',preset)
    await p.goto(url.href)
    await p.waitForSelector('#boot[hidden]',{state:'attached',timeout:15000})
  }
  await p.keyboard.press('F1')
  await p.waitForFunction(()=>window.views.id===1&&document.body.dataset.assets==='ready',null,{timeout:18000})
  await p.waitForSelector('#stats[data-bench]',{state:'attached',timeout:22000})
  const s=JSON.parse(await p.locator('#stats').getAttribute('data-bench'))
  console.log(JSON.stringify(s));samples.push(s)
  await writeFile('../astra-upgrade-pack/reference/before/runtime.json',JSON.stringify(samples,null,2))
 }
}
