import * as T from 'three'
import { session } from './profile'
import type { Motion } from './motion'

// Rapier is used for the rooftop only. Other modes have their own movement
// logic, so don't draw stale rooftop geometry over a different scene.
export function diagnostics(scene: T.Scene, motion: Motion, gl: T.WebGLRenderer, memory: () => number) {
  const hud = document.createElement('pre')
  hud.id = 'diagnostics'
  hud.hidden = true
  document.body.append(hud)
  let wire: T.LineSegments | undefined, elapsed = 0, frames = 0
  function update() {
    if (hud.hidden || session.zone !== 'roof' || !motion.debugRender) return
    const { vertices, colors } = motion.debugRender()
    if (!wire) {
      wire = new T.LineSegments(
        new T.BufferGeometry(),
        new T.LineBasicMaterial({
          vertexColors: true,
          transparent: true,
          opacity: .93,
          depthTest: false,
          depthWrite: false,
          toneMapped: false,
        }),
      )
      wire.name = 'Rapier colliders'
      wire.frustumCulled = false
      wire.renderOrder = 999
      scene.add(wire)
    }
    const geo = wire.geometry
    if (!geo.attributes.position || geo.attributes.position.array.length !== vertices.length) {
      geo.dispose()
      geo.setAttribute('position', new T.BufferAttribute(vertices, 3).setUsage(T.DynamicDrawUsage))
      geo.setAttribute('color', new T.BufferAttribute(colors, 4).setUsage(T.DynamicDrawUsage))
    } else {
      geo.attributes.position.array.set(vertices)
      geo.attributes.color.array.set(colors)
      geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true
    }
    wire.visible = true
  }
  function read(fps: string) {
    const { render, memory: gpu } = gl.info
    const state = session.zone !== 'roof'
      ? 'Rooftop only'
      : motion.debugRender
      ? 'Wireframes on'
      : 'Physics fallback'
    hud.textContent = [
      'F8   /   ' + session.active.toUpperCase() + '     ' + fps + ' FPS',
      'Draw calls   ' + render.calls + '    Triangles   ' + render.triangles.toLocaleString('en-US'),
      'Textures     ' + gpu.textures + '    ~' + memory().toFixed(1) + ' MiB',
      'Rapier       ' + state,
    ].join('\n')
  }
  return {
    toggle() {
      hud.hidden = !hud.hidden
      if (wire) wire.visible = false
      elapsed = frames = 0
      if (!hud.hidden) read('…')
    },
    update,
    end(dt: number) {
      if (hud.hidden) return
      elapsed += dt
      frames++
      if (elapsed >= .33) {
        read((frames / elapsed).toFixed(1))
        frames = elapsed = 0
      }
    },
    dispose() {
      hud.remove()
      if (wire) {
        wire.removeFromParent()
        wire.geometry.dispose()
        ;(wire.material as T.Material).dispose()
      }
    },
  }
}
