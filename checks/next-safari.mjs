import {writeFileSync} from 'node:fs'
import {setTimeout as wait} from 'node:timers/promises'
const server='http://127.0.0.1:5198/session'
let id=''
async function command(path,body={},method='POST'){
  const response=await fetch(server+id+path,{method,headers:{'Content-Type':'application/json'},body:method==='DELETE'?undefined:JSON.stringify(body)})
  const {value}=await response.json()
  if(!response.ok) throw Error(value.message)
  return value
}
const session=await command('',{capabilities:{alwaysMatch:{browserName:'safari'}}})
id='/'+session.sessionId
try{
  console.log(session.capabilities.browserVersion)
  for(const zone of ['roof','street']){
    await command('/url',{url:'http://127.0.0.1:'+(process.env.PORT || 5174)+'/?mode='+zone+'&skip'})
    for(let i=0;i<60;i++){
      if(await command('/execute/sync',{script:"return document.querySelector('#boot').hidden",args:[]}))break
      await wait(500)
    }
    const actions=[{type:'keyDown',value:'w'},{type:'pause',duration:1600},{type:'keyUp',value:'w'}]
    if(zone==='street')actions.unshift({type:'keyDown',value:'f'},{type:'keyUp',value:'f'})
    await command('/actions',{actions:[{type:'key',id:'keyboard',actions}]})
    await wait(700)
    console.log(zone,await command('/execute/sync',{script:'return document.body.innerText',args:[]}))
    const shot=await fetch(server+id+'/screenshot')
    if(shot.ok)writeFileSync('captures/next/safari-'+zone+'.png',Buffer.from((await shot.json()).value,'base64'))
  }
}finally{await command('',undefined,'DELETE')}
