import { Controls } from './controls'
import { Panels } from './profile'
import React, { useLayoutEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as T from 'three'
import { start } from './game'
import { physics, type RAPIER } from './motion'
import './style.css'

declare global {
  interface Window {
    step: (s: string, progress?: number) => void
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
          <b>WASD</b> MOVE　　 <b>CLICK</b> FIRE　　 <b>F</b> AIR STRIKE　　 <b>ESC</b> PAUSE
        </div>
      </div>
      <Controls />
      <Panels />
    </>
  )
}
window.step('Movement physics', 2)
const note = document.createElement('div')
note.id = 'notice'
document.body.append(note)
physics().then((engine) => {
  window.step('WebGL 2', 3)
  createRoot(document.getElementById('root')!).render(<Game engine={engine} />)
})
