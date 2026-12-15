// Compile just the production input modules in memory with the installed toolchain.
import assert from 'node:assert/strict'
import ts from 'typescript'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
async function load(file){
  const source=await readFile(new URL('../src/'+file,import.meta.url),'utf8')
  const {outputText}=ts.transpileModule(source,{compilerOptions:{
    module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}})
  const exports={}
  Function('require','exports',outputText)(createRequire(import.meta.url),exports)
  return exports
}
const {GestureFilter,VoiceFilter}=await load('hands/commands.ts')
const {InputState}=await load('input.ts')
for (const [pose,command] of Object.entries({Open_Palm:'toggle',Victory:'run',Closed_Fist:'stop',Thumb_Up:'jump'})){
  const g=new GestureFilter()
  assert.equal(g.sample(pose,.5,0).command,undefined)
  assert.equal(g.sample(pose,.5,149).command,undefined)
  assert.equal(g.sample(pose,.5,150).command,command)
  assert.equal(g.sample(pose,.5,350).command,undefined)
  assert.equal(g.sample(pose,.5,990).command,undefined)
  assert.equal(g.sample(pose,.5,1160).command,undefined)
  g.sample('None',null,1210);g.sample('None',null,1370)
  g.sample(pose,.4,1440)
  assert.equal(g.sample(pose,.4,1599).command,command)
}
const g=new GestureFilter()
assert.equal(g.sample('None',.57,80).turn,0)
assert.equal(g.sample('None',.43,150).turn,0)
const first=g.sample('None',.92,218).turn
assert(first>0&&first<.5)
assert(g.sample('None',.92,280).turn>first)
assert.equal(g.sample('None',null,340).turn,0)
const v=new VoiceFilter(),events=[]
const send=(i,text,time,final=true)=>v.parse(i,text,final,time,(word,cmd)=>events.push(cmd??'confirm'))
send(0,'run run',0,false);send(0,'run',430);send(1,'run',455)
send(2,'run',499);send(3,'restart',930,false)
assert.deepEqual(events,['run','run'])
send(3,'restart',1000);send(3,'restart',1560);send(4,'restart',4050)
assert.deepEqual(events.slice(-2),['confirm','confirm'])
send(5,'restart',4800)
assert.equal(events.at(-1),'restart')
send(6,'chalo ruko kudo',5600);send(7,'चलो रुको कूदो',6030)
assert.deepEqual(events.slice(-6),['walk','stop','jump','walk','stop','jump'])
send(8,'right, light. left',6600)
assert.deepEqual(events.slice(-3),['right','light','left'])
const c=new InputState()
c.canAssist=()=>true
const actions=[]
c.action=cmd=>actions.push(cmd)
c.press('KeyS');c.command('gesture','run','street')
assert.equal(c.forward,-1)
c.cancel('gesture')
assert.equal(c.forward,-1)
c.press('up:KeyS')
assert.equal(c.forward,0)
c.command('voice','jump','street')
c.command('gesture','jump','helicopter')
assert(c.lift)
c.tick(.81)
assert(!c.lift)
c.command('gesture','jump','helicopter',true)
c.command('voice','light','helicopter')
c.command('gesture','jump','roof')
assert.deepEqual(actions,['KeyF','KeyF','KeyL','Space'])
c.command('gesture','toggle','street');assert(c.moving)
c.command('gesture','toggle','street');assert(!c.moving)
c.command('gesture','run','street');assert(c.sprint)
c.command('voice','stop','street');assert(c.braking && !c.sprint)
c.clear()
assert(!c.moving&&!c.braking&&!c.turn)
console.log('Gesture timing, command filtering, manual override, lift, winch, light and reset verified')
