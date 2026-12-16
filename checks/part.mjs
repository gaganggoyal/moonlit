// Serve a frozen local snapshot so the next edit cannot reload a long play session.
import {createServer} from 'vite'
import {spawnSync,spawn} from 'node:child_process'
import {mkdirSync,symlinkSync} from 'node:fs'
import path from 'node:path'
process.env.PLAYWRIGHT_CORE ||= path.resolve('../../jellyK/node_modules/playwright-core')
const label=process.argv[2]
const root=path.resolve('captures/next',label,'source')
mkdirSync(root,{recursive:true})
const source=spawnSync('git',['archive','HEAD','src','index.html','package.json','checks/rescue-route.mjs','checks/fixes.mjs'],{maxBuffer:5000000})
if(!process.env.RECHECK && (source.status || spawnSync('tar',['-xf','-','-C',root],{input:source.stdout}).status))throw Error('Snapshot failed')
for(const dir of ['public','node_modules'])try{symlinkSync(path.resolve(dir),path.join(root,dir))}catch(e){if(e.code!=='EEXIST')throw e}
const server=await createServer({root,cacheDir:root+'/.vite',server:{host:'127.0.0.1',port:+process.env.PORT,strictPort:true,hmr:false}})
await server.listen()
const run=(...args)=>new Promise(resolve=>spawn(process.execPath,args,{stdio:'inherit'}).on('exit',code=>{if(code!==0)process.exitCode=1;resolve()}))
try{
  await run(root+'/checks/fixes.mjs')
  if(!process.env.RECHECK) await run('checks/next.mjs',label,'play')
  if(!process.env.RECHECK) await run('checks/next.mjs',label,'soak')
}finally{await server.close()}
