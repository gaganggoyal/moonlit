import bench from './bench.mjs'
import measure from './measure.mjs'
export default async p=>{
 for(const [mode,preset] of [['street','Low'],['alpine','Low'],['ash','High'],['alpine','Medium'],['alpine','High'],['street','Medium'],['street','High'],['ash','Medium'],['ash','Low']]){
  const base='16-'+mode+'-'+preset
  const q=(mode==='alpine'?'jet&alpine':mode)+'&bench&quality='+preset
  await p.goto('http://127.0.0.1:4173/?mode='+q)
  await p.waitForSelector('#boot[hidden]',{state:'attached',timeout:16000})
  await measure(p,base)
  await p.screenshot({path:'captures/'+base+'.png'})
 }

 for(const preset of ['Medium','High','Low']){
  await p.goto('http://127.0.0.1:4173/?skip&bench&quality='+preset)
  await p.waitForSelector('#boot[hidden]',{state:'attached',timeout:16000})
  await bench(p,'16-roof-'+preset)
  await p.screenshot({path:'captures/16-roof-'+preset+'.png'})
 }
}
