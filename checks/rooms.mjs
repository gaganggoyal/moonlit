import WebSocket from '../relay/vendor/ws/wrapper.mjs'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {setTimeout as pause} from 'node:timers/promises'
const prefix='127.0.0.1:'+(process.env.PORT || 4173)
const clients=[]
async function open(join){
 const client=new WebSocket('ws://'+prefix+'/sky',{origin:'http://'+prefix})
 clients.push(client)
 await once(client,'open')
 client.send(JSON.stringify({join}))
 return client
}
const timer=setTimeout(()=>{throw Error('Room test timeout')},9000)
try{
 for(let i=0;i<8;i++){
  const c=await open('RAINS')
  const [m]=await once(c,'message')
  assert(JSON.parse(m).ready)
 }
 const extra=await open('RAINS'),[limit]=await once(extra,'close')
 assert.equal(limit,4002)
 const elsewhere=await open('MISTS')
 await once(elsewhere,'message')
 let leaks=0;elsewhere.on('message',()=>leaks++)
 elsewhere.send(JSON.stringify({kind:'jet',name:'Asha',p:[1,2,3],q:[0,0,0,1],paused:true}))
 await pause(60)
 const late = await open('MISTS')
 const snapshot = await new Promise(resolve=>late.on('message',m=>{const a=JSON.parse(m);if(a.id)resolve(a)}))
 assert(snapshot.paused && snapshot.p[1]===2)
 console.log('Newcomer received the paused pilot.')
 const frame=JSON.stringify({kind:'jet',name:'Asha',p:[0,231,42],q:[0,0,0,1]})
 const arrivals=clients.slice(1,8).map(c=>once(c,'message'))
 clients[0].send(frame)
 const data=await Promise.all(arrivals)
 assert(data.every(([m])=>JSON.parse(m).p[1]===231))
 await pause(150);assert.equal(leaks,0)
 console.log('All seven peers received the same flight update. Ninth pilot declined. Separate room received no updates.')
} finally{for(const c of clients)c.close();clearTimeout(timer)}
