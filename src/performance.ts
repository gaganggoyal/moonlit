import { lighting } from './assets'
import { views } from './views'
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
// Logical GPU storage estimate including Basis transcode targets. Driver overhead
// and non-texture buffers are outside this measurement.
export function meter(ctx: WebGL2RenderingContext) {
  const bound = new Map<number, WebGLTexture | null>(),
    sizes = new Map<WebGLTexture, number>()
  // ETC1, ETC2 RGB, BC1 and their sRGB variants use eight bytes per 4x4 block.
  const block8 = new Set([0x8d64, 0x9274, 0x9275, 0x83f0, 0x83f1, 0x8c4c, 0x8c4d])
  // ASTC 4x4, BC7, BC3, ETC2 RGBA and their sRGB variants.
  const block16 = new Set([0x93b0, 0x93d0, 0x8e8c, 0x8e8d, 0x83f3, 0x8c4f, 0x9278, 0x9279])
  const compressed = new Set<WebGLTexture>()
  // WebGL binds independently on each texture unit. An activeTexture change
  // may restore an earlier binding without another call to bindTexture.
  let unit: number = ctx.getParameter(ctx.ACTIVE_TEXTURE)
  const activate = ctx.activeTexture.bind(ctx)
  ctx.activeTexture = (slot: number) => {
    unit = slot
    activate(slot)
  }
  const bind = ctx.bindTexture.bind(ctx),
    alloc = ctx.texStorage2D.bind(ctx),
    destroy = ctx.deleteTexture.bind(ctx)
  ctx.bindTexture = (target: number, t: WebGLTexture | null) => {
    bound.set(unit * 65536 + target, t)
    bind(target, t)
  }
  ctx.texStorage2D = (target: number, l: number, format: number, w: number, h: number) => {
    const t = bound.get(unit * 65536 + target)
    if (t) {
      const bpp = format === ctx.RGBA16F ? 8 : format === ctx.RGBA32F ? 16 : format === ctx.R8 ? 1 : 4
      let bytes = 0
      const block = block8.has(format) ? 8 : block16.has(format) ? 16 : 0
      if (block) compressed.add(t)
      for (let i = 0; i < l; i++) {
        const x = Math.max(1, w >> i), y = Math.max(1, h >> i)
        bytes += block ? Math.ceil(x / 4) * Math.ceil(y / 4) * block : x * y * bpp
      }
      sizes.set(t, bytes * (target === ctx.TEXTURE_CUBE_MAP ? 6 : 1))
    }
    alloc(target, l, format, w, h)
  }
  // Render targets in Three.js also use mutable texture storage.
  const upload = ctx.texImage2D.bind(ctx)
  ctx.texImage2D = ((...args: unknown[]) => {
    const [target, level, format, width, height] = args as number[]
    if (args.length >= 9 && level === 0 && width > 0 && height > 0) {
      const t = bound.get(unit * 65536 + target)
      const bpp = format === ctx.RGBA16F ? 8 : format === ctx.RGBA32F ? 16 : format === ctx.R8 ? 1 : 4
      if (t) sizes.set(t, width * height * bpp)
    }
    Reflect.apply(upload, ctx, args)
  }) as typeof ctx.texImage2D
  ctx.deleteTexture = (t) => {
    if (t) {
      sizes.delete(t)
      compressed.delete(t)
    }
    destroy(t)
  }
  return Object.assign(
    () => Math.round(Array.from(sizes.values()).reduce((sum, v) => sum + v, 0) / 104857.6) / 10,
    { compressed: () => compressed.size },
  )
}
export function performanceManager(
  gl: T.WebGLRenderer,
  rain: ReturnType<typeof storm>,
  bytes: ReturnType<typeof meter>,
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
  // Slow and smooth seconds in a row, and how many smooth ones earn a step up.
  let slow = 0,
    smooth = 0,
    patience = 5,
    tries = 0,
    climbed = false,
    frozen = false,
    zone = session.zone
  let warm = 0,
    clock = 0,
    frames = 0,
    peakCalls = 0,
    peakTris = 0,
    peakTextures = 0,
    peakMB = 0
  const times: number[] = [],
    ms: number[] = []
  gl.info.autoReset = false
  // Keep the desktop presets at 1x. On dense screens spend spare frame time
  // on real pixels, up to 2x on both axes and a bounded render target.
  function ceiling() {
    const density = safe ? 1 : Math.min(2, devicePixelRatio || 1)
    const limit = Math.max(innerWidth, innerHeight)
    return density > 1
      ? Math.min(density, 3200 / limit, Math.sqrt(5200000 / (innerWidth * innerHeight)))
      : base()
  }
  // The size each preset was tuned at. Auto judges a preset here and not at the extra
  // sharpness of a dense screen, which a good machine may have to give up first.
  function base() {
    return Math.min(set.scale, set.max / Math.max(innerWidth, innerHeight))
  }
  const dense = () => devicePixelRatio > 1 && !safe
  // Smooth seconds before the Medium road reflects, and before Auto tries a higher preset.
  let steadyRoad = 0, roadWait = 3, steady = 0, upgradeWait = 20, promoted = false
  const select = (key: string) => {
    session.reflect = false
    steadyRoad = 0
    q = key === 'Low' || key === 'Medium' || key === 'High' ? key : small ? 'Low' : 'High'
    set = presets[q]
    // Auto opens a little sharper than the base size, and a preset that it changes to
    // later starts at the base size and gets sharper from there.
    const sharp = choice !== 'Auto' ? (q === 'High' ? 2 : 1.35) : key === 'Auto' || small ? 1.35 : base()
    scale = Math.min(ceiling(), dense() ? sharp : set.scale)
    w = 0
    rain.particles.rain.instanceCount = set.drops
    rain.particles.spray.instanceCount = Math.floor(set.drops * 0.0475)
    rain.rt.setSize(set.mirror, Math.round(set.mirror * 0.5625))
    rain.simple(q === 'Low')
    session.active = q
    if (!safe) lighting(gl)
    hold = 2
    slow = smooth = steady = 0
    patience = 5
    climbed = false
  }
  session.setQuality = (v) => {
    if (safe) return
    session.quality = choice = v
    store('quality', v)
    auto = choice === 'Auto'
    upgradeWait = 20
    roadWait = 3
    promoted = false
    samples = elapsed = warm = tries = 0
    select(choice)
  }
  session.quality = choice
  select(choice)
  // Lower the resolution after two slow seconds in a row and raise it again once the
  // game runs smoothly. A step up that does not last doubles the wait for the next.
  function adapt(fps: number) {
    const automatic = choice === 'Auto' && !safe
    const floor = base() * .72
    if (fps < (q === 'Low' && !automatic ? 29 : 56)) {
      smooth = steady = 0
      if (++slow < 2) return
      // Extra sharpness goes first, then the Medium reflections. They wait longer each
      // time before they come back, so the road does not keep changing.
      if (session.reflect && scale <= base()) {
        session.reflect = false
        steadyRoad = slow = 0
        roadWait = Math.min(180, Math.max(45, roadWait * 2))
        hold = 1
        return
      }
      if (scale <= floor) {
        if (automatic && q !== 'Low' && slow >= 4) {
          if (promoted) upgradeWait = Math.min(180, upgradeWait * 2)
          promoted = false
          select(q === 'High' ? 'Medium' : 'Low')
        }
        return
      }
      scale *= 0.91
      if (climbed) patience = Math.min(160, patience * 2)
      climbed = false
      slow = 0
      hold = 2
      return
    }
    slow = 0
    smooth++
    if (climbed && smooth >= 30) {
      climbed = false
      patience = 5
    }
    // Medium that stays smooth this sharp leaves enough room for High at its base size.
    steady = scale >= (small ? ceiling() : Math.min(ceiling(), 1.35)) ? steady + 1 : 0
    if (automatic && q !== 'High' && steady >= upgradeWait) {
      promoted = true
      select(q === 'Low' ? 'Medium' : 'High')
      return
    }
    if (scale < ceiling() && smooth >= patience) {
      scale = Math.min(ceiling(), scale / 0.91)
      climbed = true
      smooth = 0
      hold = 1
    }
  }
  const bench = params.has('bench')
  return {
    begin() {
      gl.info.reset()
      const s = Math.min(scale, ceiling())
      const width = Math.round(innerWidth * s),
        height = Math.round(innerHeight * s)
      if (w !== width || h !== height || gl.domElement.width !== width) {
        gl.setSize(w = width, h = height, false)
      }
      return set.interval
    },
    end(dt: number, physics: number) {
      if (views.measure) {
        views.elapsed += dt
        views.count++
        views.calls = Math.max(views.calls, gl.info.render.calls)
        views.tris = Math.max(views.tris, gl.info.render.triangles)
        if (views.count % 12 === 0) views.mem = Math.max(views.mem, bytes())
        if (views.elapsed >= 3) views.measure = false
      }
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
        peakTextures = Math.max(peakTextures, gl.info.memory.textures)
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
            textures: gl.info.memory.textures,
            peakTextures,
            compressedTextures: bytes.compressed(),
            physicsP95: p95(ms),
            physicsMax: +Math.max(...ms).toFixed(2),
          }
          label.dataset.bench = JSON.stringify(data)
          console.log('Chrome benchmark', label.dataset.bench)
        }
      }
      // Arriving somewhere or returning to the tab freezes a frame. That is loading
      // and not drawing speed, so drop it and let the scene settle. Long frames one
      // after another are a slow machine, and those do count.
      const freeze = dt > 0.25 && !frozen
      frozen = dt > 0.25
      if (freeze || zone !== session.zone) {
        zone = session.zone
        smooth = slow = 0
        elapsed = samples = 0
        hold = 2
      }
      if (elapsed >= 1) {
        const fps = samples / elapsed
        // Once on, the reflections stay until adapt() needs the time back.
        if (q !== 'Medium' || (zone !== 'street' && zone !== 'stairs')) {
          steadyRoad = 0
          session.reflect = false
        } else if (!session.reflect) {
          steadyRoad = fps >= 59.5 ? steadyRoad + 1 : fps < 56 ? 0 : steadyRoad
          session.reflect = steadyRoad >= roadWait
        }
        label.textContent = q.toUpperCase() + '   ' + fps.toFixed(1) + ' FPS'
        label.hidden = !session.fps && !bench
        // Files that are still arriving also cost frames. Give them ten seconds.
        const loading = warm < 10 && document.body.dataset.assets === 'pending'
        if (hold > 0) hold--
        else if (auto && warm > 3 && !loading) {
          // On a dense screen go down to the base size first. One smooth second out of
          // three there is enough to keep the effects, since the first ones often stutter.
          if (dense() && !small && fps < 53 && ++tries < 4) {
            if (scale > base()) {
              scale = base()
              hold = 2
            }
            elapsed = samples = 0
            return
          }
          const desired = fps < 34 ? 'Low' : fps < 53 ? 'Medium' : small ? 'Medium' : 'High'
          if (q !== desired) select(desired)
          auto = false
        } else if (!params.has('study') && !auto) adapt(fps)
        elapsed = samples = 0
      }
    },
  }
}
