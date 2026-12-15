import * as T from 'three'
import { params, safe } from './motion'
import { read, session, store } from './profile'
import type { storm } from './weather'

export const presets = {
  High: { drops: 40000, mirror: 768, interval: 1, max: 1440, scale: 1 },
  Medium: { drops: 20000, mirror: 512, interval: 2, max: 1216, scale: 0.86 },
  Low: { drops: 6000, mirror: 320, interval: 3, max: 960, scale: 0.72 },
}
export type Quality = keyof typeof presets
// Count texture allocations, for immutable 2D storage, including mip levels.
// This estimates logical texture bytes, not driver compression or physical VRAM.
export function meter(ctx: WebGL2RenderingContext) {
  const bound = new Map<number, WebGLTexture | null>(),
    sizes = new Map<WebGLTexture, number>()
  const bind = ctx.bindTexture.bind(ctx),
    alloc = ctx.texStorage2D.bind(ctx),
    destroy = ctx.deleteTexture.bind(ctx)
  ctx.bindTexture = (target: number, t: WebGLTexture | null) => {
    bound.set(target, t)
    bind(target, t)
  }
  ctx.texStorage2D = (target: number, l: number, format: number, w: number, h: number) => {
    const t = bound.get(target)
    if (t) {
      const bpp = format === ctx.RGBA16F ? 8 : format === ctx.RGBA32F ? 16 : format === ctx.R8 ? 1 : 4
      let bytes = 0
      for (let i = 0; i < l; i++) bytes += Math.max(1, w >> i) * Math.max(1, h >> i) * bpp
      sizes.set(t, bytes * (target === ctx.TEXTURE_CUBE_MAP ? 6 : 1))
    }
    alloc(target, l, format, w, h)
  }
  ctx.deleteTexture = (t) => {
    if (t) sizes.delete(t)
    destroy(t)
  }
  return () => Math.round(Array.from(sizes.values()).reduce((sum, v) => sum + v, 0) / 104857.6) / 10
}
export function performanceManager(
  gl: T.WebGLRenderer,
  rain: ReturnType<typeof storm>,
  bytes: () => number,
) {
  const label = document.getElementById('stats')!
  const small = matchMedia('(pointer: coarse)').matches || innerWidth < 740
  let choice = safe ? 'Low' : params.get('quality') || read('quality', 'Auto')
  let q: Quality = 'High',
    set = presets.High,
    scale = 1,
    w = 0,
    h = 0,
    elapsed = 0,
    samples = 0,
    auto = choice === 'Auto',
    hold = 0
  let warm = 0,
    clock = 0,
    frames = 0,
    peakCalls = 0,
    peakTris = 0,
    peakMB = 0
  const times: number[] = [],
    ms: number[] = []
  gl.info.autoReset = false
  const select = (key: string) => {
    q = key === 'Low' || key === 'Medium' || key === 'High' ? key : small ? 'Low' : 'High'
    set = presets[q]
    scale = set.scale
    w = 0
    rain.particles.rain.instanceCount = set.drops
    rain.particles.spray.instanceCount = Math.floor(set.drops * 0.0475)
    rain.rt.setSize(set.mirror, Math.round(set.mirror * 0.5625))
    rain.simple(q === 'Low')
    session.active = q
    hold = 2
  }
  session.setQuality = (v) => {
    if (safe) return
    session.quality = choice = v
    store('quality', v)
    auto = choice === 'Auto'
    samples = elapsed = warm = 0
    select(choice)
  }
  session.quality = choice
  select(choice)
  const bench = params.has('bench')
  return {
    begin() {
      gl.info.reset()
      const s = Math.min(scale, set.max / Math.max(innerWidth, innerHeight))
      const width = Math.round(innerWidth * s),
        height = Math.round(innerHeight * s)
      if (w !== width || h !== height || gl.domElement.width !== width) {
        gl.setSize((w = width), (h = height), false)
      }
      return set.interval
    },
    end(dt: number, physics: number) {
      elapsed += dt
      samples++
      warm += dt
      if (bench && warm > 2 && clock < 12) {
        const info = gl.info.render
        times.push(dt * 1000)
        ms.push(physics)
        frames++
        clock += dt
        peakCalls = Math.max(peakCalls, info.calls)
        peakTris = Math.max(peakTris, info.triangles)
        peakMB = Math.max(peakMB, bytes())
        if (clock >= 12) {
          const p95 = (arr: number[]) =>
            +arr.sort((a, b) => a - b)[Math.floor(arr.length * 0.95)].toFixed(2)
          const data = {
            preset: q,
            width: w,
            height: h,
            rain: set.drops,
            frames,
            seconds: +clock.toFixed(3),
            fps: +(frames / clock).toFixed(2),
            p95ms: p95(times),
            calls: peakCalls,
            triangles: peakTris,
            textureMiB: peakMB,
            physicsP95: p95(ms),
            physicsMax: +Math.max(...ms).toFixed(2),
          }
          label.dataset.bench = JSON.stringify(data)
          console.log('Roof benchmark', label.dataset.bench)
        }
      }
      if (elapsed >= 1) {
        const fps = samples / elapsed
        label.textContent = q.toUpperCase() + '   ' + fps.toFixed(1) + ' FPS'
        label.hidden = !session.fps && !bench
        if (auto && warm > 3) {
          const desired = fps < 34 ? 'Low' : fps < 53 ? 'Medium' : small ? 'Medium' : 'High'
          if (q !== desired) select(desired)
          auto = false
        } else if (hold > 0) hold--
        else if (fps < (q === 'Low' ? 29 : 56) && scale > set.scale * 0.72) {
          scale *= 0.91
          hold = 2
        }
        elapsed = samples = 0
      }
    },
  }
}
