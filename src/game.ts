import { input } from './input'
import { navigation } from './navigation'
import { albedo, normalMap, initSurfaces } from './assets'
import { views } from './views'
import { lens, haze } from './city'
import { Studio } from './world/studio'
import { World } from './world'
import { diagnostics } from './diagnostics'
import { meter, performanceManager } from './performance'
import { feedback } from './feedback'
import { Bustle } from './bustle'
import { soundtrack } from './music'
import { trial } from './trial'
import { Night } from './night'
import { hudDraw } from './hud'
import { session, store } from './profile'
import { opening } from './opening'
import { aviation } from './air'
import { Sound } from './sound'
import { storm, weather } from './weather'
import { decorate, post, env, glow } from './city'
import * as T from 'three'
import { guard, V, box, surface, cyl, basic, painted, bake, group } from './art'
import { Motion, obstacles, params } from './motion'

export function start(gl: T.WebGLRenderer, scene: T.Scene, cam: T.PerspectiveCamera) {
  const textureMiB = meter(gl.getContext() as WebGL2RenderingContext)
  const releaseSurfaces = initSurfaces(gl)
  const move = new Motion()
  const debug = diagnostics(scene, move, gl, textureMiB)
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
  const shed = surface(0xaab2ba, 0.62, 0.32)
  const cabinet = surface(0x748494, 0.44, 0.19)

  for (const [x, z, w, d, h] of obstacles) {
    box(structures, x === -9 ? shed : cabinet, x, h * 0.5, z, w, h, d)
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
  let decorated = false
  function prepareRoof() {
    if (decorated) return
    decorated = true
    shed.map = albedo('rusty_corrugated')
    shed.normalMap = normalMap('rusty_corrugated')
    shed.normalScale.set(.7, .7)
    cabinet.map = albedo('painted_metal')
    decorate(scene)
    scene.traverse(o => {
      if (o instanceof T.PointLight && !accents.includes(o)) accents.push(o)
    })
  }
  skyLight.intensity = 0.67
  sun.color.set(0x8bdfff)
  sun.intensity = 1.54
  rim.intensity = 0.63
  window.step('Rain, thunder and reverb', 5)
  const audio = new Sound(),
    air = aviation(scene, audio)
  audio.setVolume(session.volume)
  session.setVolume = (value) => {
    audio.setVolume(value)
    session.volume = value
    store('volume', String(value))
  }
  session.syncAudio = () => audio.silence(document.hidden || session.screen !== 'play')
  session.syncAudio()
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
  const draw = post(gl, scene, cam, air.supply)
  const sunrise = glow(scene, -7, 12, -38, 0xffaf47, 47, 41, 0)
  const disc = glow(scene, -7, 12, -38, 0xffeaac, 9, 9, 0)
  const night = new Night(scene, move, audio, shadow, cam.position),
    display = hudDraw()
  if (import.meta.env.DEV && params.has('bossTest')) {
    night.wave = 10
    night.setup()
  }
  session.choose = (i) => night.perk(i)
  session.endless = () => night.again()
  const nav = navigation(night, air)
  const fx = feedback(scene, audio, night)
  const score = soundtrack(audio, night, air),
    bustle = new Bustle(audio)
  score.music.setVolume(session.music)
  session.setMusic = (value) => {
    score.music.setVolume(value)
    session.music = value
    store('music', String(value))
  }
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
  const torch = new T.PointLight(0xffe9c0, 0, 11)
  scene.add(torch)
  let fireCd = 0,
    t = 0
  const ray = new T.Raycaster(),
    flash = new T.PointLight(0xffa42e, 0, 7)
  hero.muzzle.add(flash)
  const abort = new AbortController(),
    opts = { signal: abort.signal }
  const accents: T.PointLight[] = []
  scene.traverse((o) => {
    if (o instanceof T.PointLight) accents.push(o)
  })
  function roofLights() {
    torch.intensity = input.torch ? 62 : 0
    if (input.torch) torch.position.set(move.pos.x-3*Math.sin(move.yaw),move.pos.y+1.7,move.pos.z-3*Math.cos(move.yaw))
    const low = session.active === 'Low'
    rim.visible = !low
    let left = low ? 1 : session.active === 'Medium' ? 3 : 5
    // Reserve slots for active effects first, then illuminate the roof.
    for (const l of accents) if (l.distance !== 12) l.visible = l.intensity > 0 && left-- > 0
    for (const l of accents) if (l.distance === 12) l.visible = left-- > 0
  }
  const canvas = gl.domElement
  window.addEventListener('pointerdown', () => audio.unlock(), opts)
  let capture = false,
    aimId = -1,
    x = 0,
    y = 0
  let world: World | undefined
  const studio = new Studio(
    gl,
    () => (session.zone === 'roof' ? cam : world!.camera),
    () => {
      release()
      if (session.zone !== 'roof') world!.enter(session.zone)
    },
  )
  session.controlContext = () => ({
    stairs: !!world?.district?.tiers, ride: world?.district?.ride ?? 0, near: world?.district?.closest() ?? -1,
    cabin: world?.flight?.view === 4, orbit: world?.auto ?? true,
  })
  session.travel = (mode) => {
    views.id = 0
    cam.fov = 60
    cam.updateProjectionMatrix()
    studio.close()
    release()
    input.resetScene()
    session.zone = mode
    document.body.dataset.destination = mode
    if (mode === 'roof') {
      if (!night.hp || night.dawn > 7.6) {
        input.restart()
        return
      }
      audio.weather(false, false)
      void move.physics()
      world?.airspace.leave()
      haze.value = 0
      delete document.body.dataset.zone
      env.dawn.value = night.endless ? 1 : Math.min(1, night.dawn / 6)
      weather.strength.value = 1 - env.dawn.value * .89
      env.bolt.value = 0
    } else {
      if (!world) {
        window.step('Meghpur districts and lights', 4)
        world = new World(gl, audio, studio)
        world.bustle = bustle
        window.step('')
      }
      const destination =
        (
          {
            ash: 'Ash Run terrain and cockpit',
            jet: 'Himtal Range and Varuna jet',
            plane: 'Himtal Range and Nimbus plane',
          } as Record<string, string>
        )[mode] || 'Meghpur streets and vehicles'
      window.step(destination, 4)
      try {
        world.enter(mode)
        window.step('')
      } catch (err) {
        console.error(err)
        session.zone = 'roof'
        delete document.body.dataset.zone
        window.fail(destination)
        return
      }
    }
    delete document.body.dataset.destination
    session.show('play')
  }
  function captureMouse() {
    if (document.pointerLockElement || !canvas.requestPointerLock) return
    try { canvas.requestPointerLock()?.catch(() => {}) } catch {}
  }
  session.resume = () => {
    session.show('play')
    if (matchMedia('(pointer: fine)').matches) captureMouse()
  }
  input.action = (code) => session.action(code)
  input.canAssist = () => session.screen === 'play' && !session.needsSetup &&
    !studio.open && !views.id && !document.hidden
  input.restart = () => {
    if (session.zone !== 'roof') session.travel(session.zone)
    else {
      const url = new URL(location.href)
      url.searchParams.set('mode', 'roof')
      url.searchParams.set('skip', '')
      url.searchParams.delete('watch')
      location.replace(url)
    }
  }
  session.cargo = () => {
    world?.heli.down('KeyF')
    session.show('play')
  }
  session.canWinch = () => !!world && (
    (world.heli.nearest < 4.5 && world.heli.p.y - world.heli.rescue.position.y < 28) ||
    world.heli.rescued || world.heli.winching
  )
  session.action = (key) => {
    if (session.screen === 'hands') {
      if (key === 'Escape') session.show('play')
      return
    }
    if (session.screen === 'map') {
      if (key === 'Escape' || key === 'Map' || key === 'Tab') session.show(session.returnTo)
      return
    }
    if ((key === 'Map' || key === 'Tab') && !session.needsSetup && !studio.open &&
        (session.screen === 'play' || session.screen === 'pause')) {
      release()
      session.show('map')
      return
    }
    if (session.screen === 'controls') {
      if (key === 'Escape' || key === 'Slash') session.show('play')
      return
    }
    if (key === 'Slash' && !session.needsSetup && (session.screen === 'play' || session.screen === 'pause')) {
      if (!studio.open) {
        release()
        session.show('controls')
      }
      return
    }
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
    if (key === 'KeyB') {
      if (session.screen === 'pause') session.show('play')
      if (session.screen === 'play') studio.toggle()
      return
    }
    if (key === 'Escape') {
      if (studio.open) {
        studio.close()
        return
      }
      if (session.screen === 'pause') session.resume()
      else if (session.screen === 'play' && !session.needsSetup) session.show('pause')
      return
    }
    if (session.screen !== 'play') return
    audio.unlock()
    if (key === 'KeyM') {
      session.mute()
      return
    }
    if (studio.input(key)) return
    if (key === 'KeyL' && ['street','stairs','roof'].includes(session.zone)) {
      input.torch = !input.torch
      return
    }
    if (world && session.zone !== 'roof') {
      if (key.startsWith('up:')) input.press(key)
      else world.down(key)
      return
    }
    if (key === 'Release') {
      input.press(key)
      return
    }
    intro.skip()
    if (session.needsSetup) {
      session.show('player')
      return
    }
    if (/^Digit[123]$/.test(key)) night.cycle(Number(key[5]) - 1)
    else if (key === 'Previous') night.cycle((night.gun + 2) % 3)
    else if (key === 'KeyQ') night.cycle()
    else if (key === 'KeyR') night.load()
    else if (key === 'KeyF') {
      const v = cam.getWorldDirection(new V())
      air.strikeAt(
        cam.position.clone().addScaledVector(v, v.y < -0.12 ? Math.min(22, -cam.position.y / v.y) : 15),
      )
    } else input.press(key)
  }
  session.stick = (x, y) => {
    if (studio.playing) return
    input.stick.set(x, y)
    intro.skip()
  }
  session.dragFire = (dx, dy) => {
    if (session.screen === 'play' && !studio.playing) input.aim(move, dx * 2.2, dy * 2.2)
  }
  let wheelAt = -Infinity
  canvas.addEventListener('wheel', (e) => {
    if (!e.deltaY || e.ctrlKey || session.zone !== 'roof' || session.screen !== 'play' ||
        session.needsSetup || studio.open || session.watch) return
    e.preventDefault()
    if (e.timeStamp - wheelAt < 120) return
    wheelAt = e.timeStamp
    session.action(e.deltaY > 0 ? 'KeyQ' : 'Previous')
  }, { ...opts, passive: false })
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
      if (session.screen === 'player' && e.code === 'Escape') {
        document.getElementById('cancel-player')?.click()
        return
      }
      if (
        (e.target instanceof HTMLInputElement && e.target.type === 'text') ||
        e.repeat ||
        session.screen === 'player' ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey
      )
        return
      if (session.screen === 'hands') {
        if (e.code === 'Escape') session.action('Escape')
        return
      }
      if (e.code === 'Tab' && !session.needsSetup && !studio.open &&
          (session.screen === 'play' || session.screen === 'map')) {
        e.preventDefault()
        session.action('Tab')
        return
      }
      if (session.screen === 'map') {
        if (e.code === 'Escape') session.action('Escape')
        return
      }
      if (e.code === 'F8') {
        e.preventDefault()
        debug.toggle()
        return
      }
      if (e.code === 'Slash') e.preventDefault()
      if (session.screen === 'controls') {
        session.action(e.code)
        return
      }
      if (/^F[1-4]$/.test(e.code) && !session.needsSetup) {
        e.preventDefault()
        const id = Number(e.code[1]),
          zone = id === 4 ? 'roof' : 'street'
        if (session.zone !== zone) session.travel(zone)
        views.id = views.id === id ? 0 : id
        if (!views.id) {
          cam.fov = 60
          cam.updateProjectionMatrix()
        }
        return
      }
      if (e.code === 'Space' && session.screen === 'play') e.preventDefault()
      session.action(e.code)
    },
    opts,
  )
  window.addEventListener(
    'keyup',
    (e) => {
      studio.look.delete(e.code)
      input.keys.delete(e.code)
    },
    opts,
  )
  function release() {
    studio.look.clear()
    input.clear()
    aimId = -1
  }
  window.addEventListener('blur', release, opts)
  document.addEventListener(
    'visibilitychange',
    () => {
      session.syncAudio()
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
      if (
        !studio.open &&
        !document.pointerLockElement &&
        session.screen === 'play' &&
        !session.needsSetup
      ) {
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
      if (studio.drag(0, 0)) {
        aimId = e.pointerId
        x = e.clientX
        y = e.clientY
        canvas.setPointerCapture(aimId)
        return
      }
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
      if (!session.needsSetup && !studio.open && !document.pointerLockElement && 'requestPointerLock' in canvas) {
        intro.skip()
        captureMouse()
        return
      }
      session.action('Fire')
    },
    opts,
  )
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerId === aimId) {
        if (!studio.drag(e.clientX - x, e.clientY - y))
          input.aim(world && session.zone !== 'roof' ? world : move,
            (e.clientX - x) * 2.2,
            (e.clientY - y) * 2.2,
          )
        x = e.clientX
        y = e.clientY
      }
    },
    opts,
  )
  window.addEventListener(
    'pointerup',
    (e) => {
      if (e.pointerType === 'mouse' && input.firing) session.action('Release')
      if (e.pointerId === aimId) aimId = -1
    },
    opts,
  )
  window.addEventListener(
    'mousemove',
    (e) => {
      if (
        session.screen === 'play' &&
        !studio.freeLook &&
        !studio.playing &&
        (document.pointerLockElement === canvas || (e.buttons && e.target === canvas))
      )
        input.aim(world && session.zone !== 'roof' ? world : move, e.movementX, e.movementY)
    },
    opts,
  )
  if (document.body.dataset.destination === 'street') {
    intro.skip()
    if (session.needsSetup) session.show('player')
    else {
      delete document.body.dataset.destination
      session.travel('street')
    }
  } else if (params.has('mode')) session.travel(params.get('mode')!)
  if (params.has('take')) {
    const url = new URL(location.href)
    url.searchParams.delete('take')
    url.searchParams.delete('angle')
    history.replaceState(null, '', url)
    studio.begin(params.get('take') === 'play', true)
  }
  let first = true
  function ready() {
    window.step('')
    first = false
    if (params.has('hands') && !session.needsSetup && session.screen === 'play') session.show('hands')
    else if (params.has('controls') && session.screen === 'play') session.action('Slash')
  }
  // Local development-only camera driver. An explicit frame call owns time while filming.
  const director =
    import.meta.env.DEV && params.has('film')
      ? {
          T,
          gl,
          scene,
          cam,
          night,
          move,
          air,
          session,
          rain,
          hero,
          env,
          weather,
          lens,
          params,
          audio,
          world: () => world,
          roof: () => {},
          view: () => {},
          render: true,
        }
      : null
  let idle = 0, lastScreen = '', lastSize = '', lastQuality = ''
  const game = {
    dispose: () => {
      input.resetScene()
      nav.dispose()
      debug.dispose()
      releaseSurfaces()
      abort.abort()
    },
    frame: (raw: number) => {
      const screen = session.screen
      if (screen !== 'play' && screen !== 'player') {
        const size = innerWidth + 'x' + innerHeight
        idle += raw
        if (!first && !capture && screen === lastScreen && lastSize === size &&
            lastQuality === session.active && idle < .5) return
        idle = 0
        lastSize = size
        lastQuality = session.active
      }
      lastScreen = screen
      if (session.screen !== 'play') release()
      else input.tick(Math.min(raw, .08))
      if (!director && screen === 'play') {
        score.tick(raw, world)
        bustle.tick(raw, world)
      }
      const interval = director ? 1 : perf.begin()
      const real = raw
      if (session.screen !== 'play' && studio.open) studio.close()
      if (session.screen === 'play')
        raw = studio.step(world && session.zone !== 'roof' ? world : move, raw)
      if (world && session.zone !== 'roof' && session.screen !== 'player') {
        const ms = world.frame(raw, interval)
        nav.update(real, world.camera, world)
        studio.finish()
        saveFrame()
        debug.end(real)
        if (!director && screen === 'play') perf.end(real, ms)
        if (first) ready()
        return
      }
      prepareRoof()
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
        nav.update(real, cam)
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
          roofLights()
          rain.tick(env.time.value, raw, interval)
        }
        draw(raw)
        saveFrame()
        return
      }
      if (!move.loading && !session.needsSetup) void move.physics()
      air.slow = Math.max(0, air.slow - raw)
      night.slow = Math.max(0, night.slow - raw)
      night.stop = Math.max(0, night.stop - raw)
      const dt = director
        ? raw
        : Math.min(raw, 0.08) * (night.stop > 0 ? 0 : air.slow > 0 ? 0.19 : night.slow > 0 ? 0.37 : 1)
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
      for (let j = 0; j < steps; j++) move.tick(dt / steps, studio.mode !== 'idle')
      const physicsMS = performance.now() - beginPhysics
      debug.update()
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
      const hit = (input.tap || input.firing) && night.shoot(cam)
      input.tap = false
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
      if (views.id === 4) views.apply(cam)
      studio.apply(cam, move.pos, t, real)
      if (director) {
        director.roof()
        if (!director.render) return
      }
      if (studio.external) hero.root.visible = true
      if (env.dawn.value > 0 || studio.open || sunrise.material.opacity > 0) {
        const k = env.dawn.value
        sunrise.material.opacity = k * 0.83
        disc.material.opacity = k * 2.7
        if (scene.fog instanceof T.FogExp2) scene.fog.density = 0.012 - 0.003 * k
        sun.color.set(0x8bdfff).lerp(new T.Color(0xff9824), k)
        skyLight.intensity = 0.67 + k * 1.5
        scene.fog!.color.set(0x101822).lerp(new T.Color(0xcb8364), k)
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
      env.time.value = views.still ? 2.25 : t
      if (views.still) env.bolt.value = 0
      roofLights()
      rain.tick(env.time.value, dt, interval)
      draw(dt)
      nav.update(real, cam)
      saveFrame()
      studio.finish()
      debug.end(real)
      if (!director) perf.end(real, physicsMS)
      if (first) ready()
    },
  }

  if (director) {
    Object.assign(window, { engine: Object.assign(director, { step: game.frame }) })
    window.step('')
    return { dispose: game.dispose, frame: (_: number) => {} }
  }
  return game
}
