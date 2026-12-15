import { meter, performanceManager } from './performance'
import { feedback } from './feedback'
import { trial } from './trial'
import { Night } from './night'
import { hudDraw } from './hud'
import { session, store } from './profile'
import { opening } from './opening'
import { aviation } from './air'
import { Sound } from './sound'
import { storm } from './weather'
import { decorate, post, env, glow } from './city'
import * as T from 'three'
import { guard, V, box, surface, cyl, basic, painted, bake, group } from './art'
import { Motion, obstacles, params, type RAPIER } from './motion'

export function start(gl: T.WebGLRenderer, scene: T.Scene, cam: T.PerspectiveCamera, r?: RAPIER) {
  const textureMiB = meter(gl.getContext() as WebGL2RenderingContext)
  const move = new Motion(r)
  let profile = session.profile,
    hero = guard(scene, profile)
  scene.background = new T.Color(0x37536d)
  const skyLight = new T.HemisphereLight(0xc1e8ff, 0x5d5f79, 1.45),
    sun = new T.DirectionalLight(0xffcd91, 3)
  sun.position.set(-6, 9, -2)
  scene.add(skyLight, sun)
  const structures = group(scene),
    cement = surface(0x293843),
    metal = surface(0x273344),
    paint = surface(0xfca62a)
  const rim = new T.DirectionalLight(0x57dfff, 1.2)
  rim.position.set(4, 3, -5)
  scene.add(rim)
  const shadow = painted(128, 128, (c) => {
    const fall = c.createRadialGradient(64, 64, 4, 64, 64, 64)
    fall.addColorStop(0, '#000d')
    fall.addColorStop(1, '#0000')
    c.fillStyle = fall
    c.fillRect(0, 0, 128, 128)
  })
  const shade = new T.Mesh(
    new T.PlaneGeometry(1.85, 1.25),
    new T.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false }),
  )
  scene.add(shade)
  shade.rotation.x = -Math.PI / 2
  const floor = box(scene, cement, 0, -0.18, 0, 28, 0.36, 26)
  for (let i = -12; i <= 12; i += 3) {
    box(structures, metal, i, 0.002, 0, 0.021, 0.002, 26)
    box(structures, metal, 0, 0.002, i, 28, 0.002, 0.021)
  }
  for (const [x, z, w, d, h] of obstacles) {
    box(structures, metal, x, h * 0.5, z, w, h, d)
    for (const dir of [-1, 1])
      box(structures, paint, x + dir * (w / 2 - 0.09), h * 0.48, z + d * 0.5, 0.09, h * 0.94, 0.015)
    box(structures, cement, x, h - 0.09, z, w + 0.12, 0.13, d + 0.12)
  }
  for (const side of [-1, 1]) {
    box(structures, cement, side * 13.9, 0.17, 0, 0.2, 0.34, 26)
    box(structures, cement, 0, 0.17, side * 12.9, 28, 0.34, 0.2)
    for (let i = -12; i <= 12; i += 2) {
      box(structures, paint, i, 0.004, side * 12.35, 1.25, 0.007, 0.08)
      box(structures, paint, side * 13.35, 0.004, i, 0.08, 0.007, 1.25)
    }
  }
  bake(structures)
  decorate(scene)
  skyLight.intensity = 0.67
  sun.color.set(0x8bdfff)
  sun.intensity = 1.54
  rim.intensity = 0.63
  window.step('Rain, thunder and reverb', 5)
  const audio = new Sound(),
    air = aviation(scene, audio)
  if (session.muted) audio.toggle()
  session.mute = () => {
    audio.toggle()
    session.muted = audio.mute
    store('muted', audio.mute ? '1' : '0')
    window.dispatchEvent(new Event('audioState'))
  }
  const rain = storm(gl, scene, cam, floor, hero.root)
  const perf = performanceManager(gl, rain, textureMiB)
  const intro = opening(scene, cam, gl, sun, audio)
  const draw = post(gl, scene, cam)
  const sunrise = glow(scene, -7, 12, -38, 0xffaf47, 47, 41, 0)
  const disc = glow(scene, -7, 12, -38, 0xffeaac, 9, 9, 0)
  const night = new Night(scene, move, audio),
    display = hudDraw()
  if (import.meta.env.DEV && params.has('bossTest')) {
    night.wave = 10
    night.setup()
  }
  session.choose = (i) => night.perk(i)
  session.endless = () => night.again()
  const fx = feedback(scene, audio, night)
  const dummy = group(scene, 0.98, 0, -4)
  cyl(dummy, metal, 0, 0.31, 0, 0.045, 0.62)
  const red = basic(0xff6326, 1.4)
  for (let i = 0; i < 5; i++)
    cyl(
      dummy,
      i % 2 === 0 ? red : cement,
      0,
      0.64,
      0.025 * i,
      0.54 - i * 0.103,
      0.04,
      undefined,
      32,
    ).rotation.x = Math.PI * 0.5
  dummy.visible = params.has('target')
  let hits = 0
  const stats = document.querySelector<HTMLElement>('#stats')!
  if (params.has('wet') || params.has('pool') || params.has('clean')) stats.dataset.clean = '1'
  let firing = false,
    tap = false,
    fireCd = 0,
    t = 0
  const ray = new T.Raycaster(),
    flash = new T.PointLight(0xffa42e, 0, 7)
  hero.muzzle.add(flash)
  const abort = new AbortController(),
    opts = { signal: abort.signal }
  const canvas = gl.domElement
  window.addEventListener('pointerdown', () => audio.unlock(), opts)
  let capture = false,
    aimId = -1,
    x = 0,
    y = 0
  session.action = (key) => {
    if (key === 'KeyP') {
      capture = true
      return
    }
    if (key.startsWith('fps')) {
      session.fps = key === 'fps1'
      store('fps', key.slice(-1))
      return
    }
    if (key.startsWith('shake')) {
      session.shake = +key.slice(5)
      store('shake', String(session.shake))
      return
    }
    if (key === 'Escape') {
      if (session.screen === 'pause') session.show('play')
      else if (session.screen === 'play' && !session.needsSetup) session.show('pause')
      return
    }
    if (session.screen !== 'play') return
    audio.unlock()
    if (key === 'KeyM') {
      session.mute()
      return
    }
    if (key === 'Release') {
      firing = false
      return
    }
    intro.skip()
    if (session.needsSetup) {
      session.show('player')
      return
    }
    if (key === 'KeyQ') night.cycle()
    else if (key === 'KeyR') night.load()
    else if (key === 'Fire') {
      tap = true
      firing = true
    } else if (key === 'KeyF') {
      const v = cam.getWorldDirection(new V())
      air.strikeAt(
        cam.position.clone().addScaledVector(v, v.y < -0.12 ? Math.min(22, -cam.position.y / v.y) : 15),
      )
    } else move.keys.add(key)
  }
  session.stick = (x, y) => {
    move.stick.set(x, y)
    intro.skip()
  }
  function saveFrame() {
    if (!capture) return
    capture = false
    const link = document.createElement('a')
    link.href = canvas.toDataURL('image/png')
    link.download = 'Monsoon-Night-' + Date.now() + '.png'
    link.click()
  }
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.repeat || session.screen === 'player' || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.code === 'Space' && session.screen === 'play') e.preventDefault()
      session.action(e.code)
    },
    opts,
  )
  window.addEventListener('keyup', (e) => move.keys.delete(e.code), opts)
  function release() {
    move.keys.clear()
    move.stick.set(0, 0)
    tap = firing = false
    aimId = -1
  }
  window.addEventListener('blur', release, opts)
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden && session.screen === 'play' && !session.needsSetup) {
        release()
        session.show('pause')
      }
    },
    opts,
  )
  document.addEventListener(
    'pointerlockchange',
    () => {
      if (!document.pointerLockElement && session.screen === 'play' && !session.needsSetup) {
        release()
        session.show('pause')
      }
    },
    opts,
  )
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (session.screen !== 'play' || e.button !== 0) return
      if (e.pointerType !== 'mouse') {
        if (session.needsSetup) {
          intro.skip()
          session.show('player')
          return
        }
        intro.skip()
        aimId = e.pointerId
        x = e.clientX
        y = e.clientY
        canvas.setPointerCapture(aimId)
        return
      }
      session.action('Fire')
      if (session.screen === 'play') canvas.requestPointerLock?.()?.catch(() => {})
    },
    opts,
  )
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerId === aimId) {
        move.aim((e.clientX - x) * 2.2, (e.clientY - y) * 2.2)
        x = e.clientX
        y = e.clientY
      }
    },
    opts,
  )
  window.addEventListener(
    'pointerup',
    (e) => {
      if (e.pointerType === 'mouse') firing = false
      if (e.pointerId === aimId) aimId = -1
    },
    opts,
  )
  window.addEventListener(
    'mousemove',
    (e) => {
      if (
        session.screen === 'play' &&
        (document.pointerLockElement === canvas || (e.buttons && e.target === canvas))
      )
        move.aim(e.movementX, e.movementY)
    },
    opts,
  )
  let first = true
  return {
    dispose: () => abort.abort(),
    frame: (raw: number) => {
      const interval = perf.begin()
      if (profile !== session.profile) {
        hero.root.removeFromParent()
        hero.root.traverse((o) => {
          if (o instanceof T.Mesh) {
            o.geometry.dispose()
            o.material.map?.dispose()
            o.material.dispose()
          }
        })
        profile = session.profile
        hero = guard(scene, profile)
        hero.muzzle.add(flash)
        rain.updateHero(hero.root)
      }
      if (!first && session.needsSetup && t >= 6.49 && session.screen === 'play') session.show('player')
      if (session.screen !== 'play') {
        if (first) {
          window.step('')
          first = false
        }
        release()
        if (session.screen === 'player') {
          const phone = innerWidth <= 720 && innerHeight > innerWidth
          const side = phone ? 0 : -cam.aspect * 0.189
          cam.position.set(
            move.pos.x + side,
            move.pos.y + (phone ? 0.57 : 1.37),
            move.pos.z + (phone ? 2.56 : 1.33),
          )
          cam.lookAt(move.pos.x + side, move.pos.y + (phone ? 0.57 : 1.37), move.pos.z)
          cam.updateProjectionMatrix()
          cam.updateMatrixWorld(true)
          hero.root.position.set(0, 0, 6)
          cam.position.sub(move.pos).add(hero.root.position)
          cam.updateMatrixWorld(true)
          hero.root.visible = true
          hero.root.rotation.y = 0.1
          env.time.value += raw
          rain.tick(env.time.value, raw, interval)
        }
        draw(raw)
        saveFrame()
        return
      }
      air.slow = Math.max(0, air.slow - raw)
      night.slow = Math.max(0, night.slow - raw)
      night.stop = Math.max(0, night.stop - raw)
      const dt =
        Math.min(raw, 0.08) * (night.stop > 0 ? 0 : air.slow > 0 ? 0.19 : night.slow > 0 ? 0.37 : 1)
      t += dt
      if (document.body.dataset.watch !== String(session.watch))
        document.body.dataset.watch = String(session.watch)
      for (const e of night.foes) e.o.visible = !session.watch
      air.tick(
        dt,
        move.pos,
        (p) => {
          if (!session.watch) night.blast(p)
        },
        () => {
          if (!session.watch) night.pick()
        },
      )
      if (import.meta.env.DEV && params.has('trial')) trial(night, cam)
      else night.tick(dt)
      const beginPhysics = performance.now()
      const steps = Math.ceil(dt * 90) || 1
      for (let j = 0; j < steps; j++) move.tick(dt / steps)
      const physicsMS = performance.now() - beginPhysics
      shade.position.set(move.pos.x, 0.009, move.pos.z)
      shade.material.opacity = 1 - move.pos.y * 0.64
      hero.root.position.copy(move.pos)
      hero.root.rotation.y = move.yaw
      hero.legs.forEach(
        (o, i) => (o.rotation.x = Math.sin(move.step) * 0.54 * move.moving * (i ? -1 : 1)),
      )
      hero.torso.rotation.x = move.pitch * 0.4 + 0.016 * Math.sin(t * 2)
      hero.root.visible = move.camera(cam)
      const shake = session.shake * (air.shake + night.recoil * 0.27 + night.hurt * 0.03)
      cam.position.y += Math.sin(t * 129) * shake
      cam.position.x += Math.cos(t * 106) * shake
      cam.rotateX(night.recoil * session.shake * 0.162)
      hero.torso.rotation.x += night.recoil * 0.54
      hero.torso.rotation.z = night.reload > 0 ? -0.34 : 0
      cam.updateMatrixWorld(true)
      fireCd -= dt
      fx.tick(dt)
      const hit = (tap || firing) && night.shoot(cam)
      tap = false
      if (hit) {
        fx.shot(hero.muzzle.getWorldPosition(new V()), hit)
        fireCd = 0.126
        flash.intensity = 62
        ray.setFromCamera(new T.Vector2(), cam)
        if (ray.intersectObjects([move.wall, dummy], true)[0]?.object.parent === dummy) hits++
      }
      flash.intensity *= Math.exp(-dt * 34)
      dummy.rotation.z = hits ? Math.sin(fireCd * 24) * flash.intensity * 0.007 : 0
      display(night, air, cam, t)

      intro.tick(t, dt)
      if (env.dawn.value > 0) {
        const k = env.dawn.value
        sunrise.material.opacity = k * 0.83
        disc.material.opacity = k * 2.7
        if (scene.fog instanceof T.FogExp2) scene.fog.density = 0.0097 - 0.003 * k
        sun.color.set(0x8bdfff).lerp(new T.Color(0xff9824), k)
        skyLight.intensity = 0.67 + k * 1.5
        scene.fog!.color.set(0x315879).lerp(new T.Color(0xcb8364), k)
      }
      if (params.has('wet')) {
        cam.position.set(-1.04, 1.29, -12.32)
        cam.lookAt(0.65, 1.11, -12.94)
        cam.updateMatrixWorld()
      } else if (params.has('pool')) {
        cam.position.set(-1, 0.44, 1)
        cam.lookAt(0.9, 0.25, -9)
        cam.updateMatrixWorld()
      }
      env.time.value = t
      rain.tick(t, dt, interval)
      draw(dt)
      saveFrame()
      perf.end(raw, physicsMS)
      if (first) {
        window.step('')
        first = false
      }
    },
  }
}
