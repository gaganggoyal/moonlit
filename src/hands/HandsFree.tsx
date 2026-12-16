import React, { useEffect, useRef, useState } from 'react'
import { session, useScreen, useZone } from '../profile'
import { input, type Intent, type Source } from '../input'
import { camera } from './camera'
import { voice, voiceSupported } from './voice'
import './hands.css'

function send(source:Source, command:Intent) {
  input.command(source,command,session.zone,session.canWinch())
}
export function HandsFree() {
  const mode=useScreen(), zone=useZone()
  const panel=mode==='hands'
  const video=useRef<HTMLVideoElement>(null)
  const cam=useRef<ReturnType<typeof camera>>(), mic=useRef<ReturnType<typeof voice>>()
  const [gesture,setGesture]=useState(''), [word,setWord]=useState('')
  const [camError,setCamError]=useState(''), [micError,setMicError]=useState('')
  const [listening,setListening]=useState(false), [preview,setPreview]=useState(true)
  const [motion,setMotion]=useState('')
  const aircraft=zone==='helicopter'||zone==='ash'
  const flight=zone==='jet'||zone==='plane'
  const walking=zone==='roof' || ((zone==='street' || zone==='stairs') && !session.controlContext().ride)
  function cancel(source:Source) {
    input.cancel(source)
    setMotion(input.moving ? input.running ? 'Running' : 'Moving' : '')
    if (source==='gesture') {
      cam.current?.stop()
      cam.current=undefined
      setGesture('')
      setCamError('')
    } else {
      mic.current?.stop()
      mic.current=undefined
      setListening(false)
      setWord('')
      setMicError('')
    }
  }
  function off() { cancel('gesture'); cancel('voice') }
  useEffect(()=>{
    const hidden=()=>{if(document.hidden) off()}
    document.addEventListener('visibilitychange',hidden)
    window.addEventListener('pagehide',off)
    document.addEventListener('freeze',off)
    const studio=new MutationObserver(()=>{if (document.body.classList.contains('filming')) off()})
    studio.observe(document.body,{attributeFilter:['class']})
    return ()=>{
      document.removeEventListener('visibilitychange',hidden)
      window.removeEventListener('pagehide',off)
      document.removeEventListener('freeze',off)
      studio.disconnect()
      off()
    }
  },[])
  useEffect(()=>{
    if (mode==='play') cam.current?.reset()
    if (mode!=='play') {
      input.cancel()
      setMotion('')
      mic.current?.reset()
    }
    if (mode==='result' || mode==='lost' || mode==='won' || mode==='player') off()
  },[mode,zone])
  function act(source:Source, command:Intent) {
    send(source,command)
    setMotion(input.moving ? input.running ? 'Fast' : 'Moving' : 'Stopped')
  }
  function toggleCamera() {
    if (cam.current) return cancel('gesture')
    setCamError('')
    setGesture('Allow camera')
    setPreview(true)
    cam.current=camera(video.current!, (label,turn,cmd)=>{
      setGesture(label)
      if (!input.canAssist()) return
      input.steer(turn)
      if (cmd) act('gesture',cmd)
    },err=>{cancel('gesture');setCamError(err)})
  }
  function toggleVoice() {
    if (mic.current) return cancel('voice')
    setMicError('')
    setWord('Allow microphone')
    mic.current=voice(input.canAssist,(label,live,cmd)=>{
      setListening(live)
      setWord(label)
      if (cmd) act('voice',cmd)
    },err=>{cancel('voice');setMicError(err)})
  }
  const enabled=!!gesture||!!word, showVideo=!!gesture && preview
  const problem=camError||micError
  const show=(mode==='play' && (enabled || !!problem)) || panel
  return <div id="hands-free" hidden={!show} className={panel?'setup':''}>
    {panel && <section role="dialog" aria-label="Hands-Free Mode" className="hf-sheet">
      <small>MONSOON NIGHT　 /　 OPTIONAL CONTROLS</small>
      <h1>Hands-Free Mode</h1>
      <p>Choose either input or both. Keyboard, mouse and touch stay available.</p>
      <div className="hf-option">
        <button id="gesture-mode" onClick={toggleCamera} aria-pressed={!!gesture}>Gesture Mode <b>{gesture?'On':'Off'}</b></button>
        <span role="status">{camError || gesture || 'Camera only · processed on this device'}</span>
      </div>
      <div className="hf-poses">
        <span><b>Open palm</b>Start or stop</span>
        <span><b>Closed fist</b>Stop</span>
        <span><b>Victory</b>{walking?'Sprint':'Speed up'}</span>
        <span><b>Thumb up</b>{aircraft?'Lift or winch':flight?'Toggle gear':zone==='roof'?'Jump':zone==='city'?'Rise':'Enter or exit'}</span>
      </div>
      <p>Hold for 150 ms. Move your hand left or right to steer. Centre it to go straight.</p>
      {aircraft && <p>Use a thumb up to climb, or winch when in range. Close your fist to hover.</p>}
      {voiceSupported && <>
        <div className="hf-option">
          <button id="voice-mode" aria-describedby="speech-notice" onClick={toggleVoice} aria-pressed={!!word}>Voice Mode <b>{word?'On':'Off'}</b></button>
          <span role="status">{micError || word || 'English (India) · Hindi shortcuts'}</span>
        </div>
        <p id="speech-notice">Your browser may send voice audio to its speech service.</p>
        <p>Say <strong>walk, run, stop, left, right, jump, light</strong> or <strong>chalo, ruko, kudo</strong>. Say <strong>restart</strong> twice within 3 seconds to restart this mission.</p>
      </>}
      <p className="hf-fine">The game never records or uploads camera or mic data. Switching tabs turns both off. Resume to use commands.</p>
      <footer>
        <button onClick={()=>session.show('pause')}>Pause menu</button>
        {enabled && <button id="hands-off" onClick={off}>Turn all off</button>}
        <button className="primary" id="hands-resume" onClick={()=>session.show('play')}>Resume</button>
      </footer>
    </section>}
    <div id="hands-hud" className={showVideo?'with-video':''}>
      <video id="hands-video" ref={video} muted playsInline autoPlay />
      {!panel && <div className="hf-labels">
        <button id="hands-settings" title="Hands-Free Mode" onClick={()=>session.show('hands')}>
          {gesture && <span id="pose-name"><i/>{gesture}</span>}
          {word && <span id="voice-word" className={listening?'live':''}><i/>Mic · {word}</span>}
          {motion && enabled && <span id="hands-motion">{motion}</span>}
          {problem && <span role="alert">{problem}</span>}
        </button>
        {gesture && <button id="hands-preview" onClick={()=>setPreview(!preview)}>{preview?'Hide':'Show'}</button>}
        <button id="hands-stop" aria-label={enabled?'Turn off hands-free controls':'Dismiss'} onClick={off}>{enabled?'Off':'×'}</button>
      </div>}
    </div>
  </div>
}
