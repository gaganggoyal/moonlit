import { HandsFree } from './hands/HandsFree'
import { Controls } from './controls'
import { Panels } from './profile'
import React, { useLayoutEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as T from 'three'
import { start } from './game'
import { physics, type RAPIER } from './motion'
import './style.css'
import './world/style.css'
import './presentation.css'
import './guide.css'
import './navigation.css'

declare global {
  interface Window {
    menuDeadline: number
    step: (s: string, progress?: number) => boolean
    late: (s: string) => void
    fail: (s: string) => void
  }
}
function Stage({ engine }: { engine?: RAPIER }) {
  const { gl, scene, camera } = useThree(),
    game = useRef<ReturnType<typeof start>>()
  useLayoutEffect(() => {
    window.step('Rooftop and rain shaders', 4)
    gl.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault()
      window.fail('WebGL graphics context')
    })
    gl.debug.onShaderError = (context, program, vs, fs) => {
      console.error(
        context.getProgramInfoLog(program),
        context.getShaderInfoLog(vs),
        context.getShaderInfoLog(fs),
      )
      window.fail('WebGL shader compilation')
    }
    game.current = start(gl, scene, camera as T.PerspectiveCamera, engine)
    return () => game.current?.dispose()
  }, [])
  useFrame((_, dt) => game.current?.frame(dt), 1)
  return null
}
function Game({ engine }: { engine?: RAPIER }) {
  return (
    <>
      <Canvas
        gl={{ antialias: false, alpha: false }}
        dpr={1}
        camera={{ near: 0.045, far: 700, fov: 60 }}
      >
        <Stage engine={engine} />
      </Canvas>
      <div id="ui">
        <div id="intro">
          <span>मेघपुर　 /　 ROOFTOP 07</span>
          <strong>
            MONSOON <em>NIGHT</em>
          </strong>
        </div>
        <div id="hud" />
        <div id="stats" />
        <div id="cross" />
        <div id="keys">
          <b>W</b> Forward　 <b>S</b> Back　 <b>A</b> Left　 <b>D</b> Right　 <b>Click</b> Fire　 <b>/</b> Controls　 <b>Esc</b> Pause
        </div>
      </div>
      <div id="world" />
      <Controls />
      <Panels />
      <HandsFree />
    </>
  )
}
window.step('Movement physics', 2)
const note = document.createElement('div')
note.id = 'notice'
document.body.append(note)
physics().then((engine) => {
  // The player may have picked the 2D backup while this was loading.
  if (!window.step('WebGL 2', 3)) return
  createRoot(document.getElementById('root')!).render(<Game engine={engine} />)
})
