import { VoiceFilter } from './commands'
import type { Intent } from '../input'

type Recognition = {
  lang:string; continuous:boolean; interimResults:boolean
  start():void; abort():void
  onstart:(()=>void)|null
  onend:(()=>void)|null
  onerror:((e:{error:string})=>void)|null
  onresult:((e:{resultIndex:number; results:SpeechRecognitionResultList})=>void)|null
}
type Constructor = new ()=>Recognition
const api = window as Window & {SpeechRecognition?:Constructor; webkitSpeechRecognition?:Constructor}
const Speech = api.SpeechRecognition ?? api.webkitSpeechRecognition
export const voiceSupported = !!Speech

export function voice(accept:()=>boolean, report:(label:string, listening:boolean, cmd?:Intent)=>void, fail:(msg:string)=>void) {
  let active = true, recognition:Recognition|undefined
  let timer = 0, deadline = 0, retries = 0, started = 0, hint = 0
  const filter = new VoiceFilter()
  function detach() {
    if (!recognition) return
    recognition.onend = recognition.onerror = recognition.onresult = recognition.onstart = null
    try { recognition.abort() } catch {}
    recognition = undefined
  }
  function stop() {
    active=false
    clearTimeout(timer)
    clearTimeout(deadline)
    clearTimeout(hint)
    filter.cancel()
    detach()
  }
  function error(message:string) {
    if (!active) return
    stop()
    fail(message+' · Mic off')
  }
  function restart() {
    if (!active || document.hidden) return stop()
    clearTimeout(deadline)
    detach()
    if (started && performance.now()-started > 2500) retries=0
    else if (++retries>4) return error('Speech service stopped')
    report('Reconnecting',false)
    timer = window.setTimeout(start,300*Math.max(1,retries))
  }
  function start() {
    if (!active || document.hidden) return stop()
    try {
      if (!Speech) return error('Speech unavailable')
      const r = recognition = new Speech()
      r.lang='en-IN'
      r.continuous=true
      r.interimResults=true
      filter.newSession()
      started=0
      r.onstart=()=>{
        clearTimeout(deadline)
        started=performance.now()
        report('Listening',true)
      }
      r.onend=restart
      r.onerror=({error:code})=>{
        if (code==='no-speech') return restart()
        const reason:Record<string,string>={
          'not-allowed':'Microphone permission denied','service-not-allowed':'Speech permission denied',
          'audio-capture':'Microphone unavailable','network':'Speech service unavailable',
          'language-not-supported':'Speech language unavailable'
        }
        error(reason[code] ?? 'Voice recognition stopped')
      }
      r.onresult=e=>{
        if (!active || !accept() || document.hidden) return
        for (let i=e.resultIndex;i<e.results.length;i++) {
          const result=e.results[i]
          filter.parse(i,result[0].transcript,result.isFinal,performance.now(),(word,cmd)=>{
            clearTimeout(hint)
            if (!cmd) hint=window.setTimeout(()=>report('Listening',true),3000)
            report(word,true,cmd)
          })
        }
      }
      deadline = window.setTimeout(()=>error('Microphone startup timed out'),18000)
      r.start()
    } catch { error('Microphone startup failed') }
  }
  start()
  return active ? {stop,reset:()=>{clearTimeout(hint);filter.cancel()}} : undefined
}
