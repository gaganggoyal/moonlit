import { GestureFilter } from './commands'
import type { Intent } from '../input'

export function camera(video:HTMLVideoElement, status:(label:string, turn:number, intent?:Intent)=>void, fail:(msg:string)=>void) {
  let active = true, busy = false, lastVideoTime = -1
  let stream: MediaStream|undefined, worker: Worker|undefined
  let deadline = 0, timer = 0
  let filter = new GestureFilter()
  function stop() {
    active = false
    clearTimeout(deadline)
    clearInterval(timer)
    worker?.terminate()
    stream?.getTracks().forEach(t=>{ t.onended = null; t.stop() })
    video.pause()
    video.srcObject = null
  }
  function error(step:string) {
    if (!active) return
    stop()
    fail(step + ' · Camera off')
  }
  function timeout(step:string, ms:number) {
    clearTimeout(deadline)
    deadline = window.setTimeout(()=>error(step+' timed out'),ms)
  }
  async function send() {
    if (!active || busy || video.readyState < 2 || video.currentTime === lastVideoTime) return
    busy = true
    lastVideoTime = video.currentTime
    try {
      const frame = await createImageBitmap(video, {resizeWidth:320,resizeHeight:240})
      if (!active) { frame.close(); return }
      worker!.postMessage({frame,time:performance.now()},[frame])
    } catch { error('Camera frame failed') }
  }
  async function start() {
    let step = 'Camera permission'
    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.Worker || !window.createImageBitmap) {
        throw new Error('Camera unavailable in this browser')
      }
      timeout(step, 18000)
      const media = await navigator.mediaDevices.getUserMedia({
        audio:false,video:{width:{ideal:320,max:320},height:{ideal:240,max:240},frameRate:{ideal:20,max:20},facingMode:'user'}
      })
      if (!active || document.hidden) {
        media.getTracks().forEach(t=>t.stop())
        if (active) error('Tab hidden')
        return
      }
      stream = media
      const track = media.getVideoTracks()[0]
      if (!track || track.readyState === 'ended') return error('No working camera')
      track.onended = ()=>error('Camera disconnected')
      step = 'Camera preview'
      timeout(step,5500)
      video.srcObject = media
      await video.play()
      if (!active) return
      step = 'Local gesture model'
      status('Loading model',0)
      timeout(step,14000)
      worker = new Worker('./assets/gesture/worker.js')
      worker.onerror = e => { e.preventDefault(); error('Gesture worker failed') }
      worker.onmessage = ({data})=>{
        if (!active) return
        if (data.error) {
          console.warn(data.error,data.detail)
          return error(data.error+' failed')
        }
        timeout('Camera or inference',4500)
        if (data.ready) {
          status('Show a hand',0)
          timer = window.setInterval(send,67)
          return
        }
        busy = false
        const {command,turn,label} = filter.sample(data.name,data.x,data.time)
        status(label,turn,command)
      }
      worker.postMessage({init:true})
    } catch(e) {
      if (!active) return
      const name = (e as Error).name
      error(name === 'NotAllowedError' ? 'Camera permission denied' :
        name === 'NotFoundError' ? 'No camera found' :
        name === 'NotReadableError' ? 'Camera busy or disconnected' :
        !navigator.mediaDevices ? 'Camera requires localhost or HTTPS' : step+' failed')
    }
  }
  void start()
  return active ? {stop, reset:()=>{ filter = new GestureFilter() }} : undefined
}
