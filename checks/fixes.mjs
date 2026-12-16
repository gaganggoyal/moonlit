// Eight bugs were fixed after the first finished version. Run this after every change, so
// that none of them comes back. Every line has to say PASS. It takes a minute or two.
//
//   npm run dev                     (in another terminal)
//   node checks/fixes.mjs           (PORT=5199 in front of it for another port)
//   node checks/fixes.mjs street    (one part: combat, names, street, picture or slowLine)
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const shared = new URL('../../../jellyK/node_modules/playwright-core', import.meta.url).pathname
const { chromium } = require(
  process.env.PLAYWRIGHT_CORE || (existsSync(shared) ? shared : 'playwright-core'),
)
const site = 'http://127.0.0.1:' + (process.env.PORT || 5173) + '/'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--no-first-run', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'],
})
let failed = 0
function check(name, ok, detail = '') {
  if (!ok) failed++
  console.log((ok ? 'PASS  ' : 'FAIL  ') + name + (detail === '' ? '' : '  ->  ' + detail))
}
async function open(query) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 810 } })
  const page = await context.newPage(), lost = [], errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    const file = m.text().match(/Continuing with fallback\. (\S+)/)
    if (file) lost.push(file[1])
  })
  await page.goto(site + '?skip&' + query, { waitUntil: 'domcontentloaded' })
  return { context, page, lost, errors, devtools: await context.newCDPSession(page) }
}
const started = (page) => page.waitForSelector('#boot[hidden]', { state: 'attached', timeout: 60000 })
const loaded = (page) =>
  page.waitForFunction(() => document.body.dataset.assets === 'ready', null, { timeout: 90000 })
const width = (page) => page.evaluate(() => document.querySelector('#root canvas').width)
async function travel(page, place) {
  await page.keyboard.press('Escape')
  await page.click('button[aria-label="' + place + '"]')
}

// Shotgun and Heavy hitter, with the real shoot() and perk().
async function combat() {
  const { context, page } = await open('mode=roof&film&quality=Low')
  await page.waitForFunction(() => window.engine?.night, null, { timeout: 60000 })
  const r = await page.evaluate(() => {
    const e = window.engine, n = e.night
    e.render = false
    for (let i = 0; i < 30; i++) e.step(1 / 60)
    const stage = (wave, places) => {
      for (const f of n.foes.splice(0)) f.zombie.release()
      n.wave = wave
      n.setup()
      n.delay = 0
      n.next = n.total = 999
      n.power = 1
      e.move.pos.set(0, 0, 6)
      e.move.yaw = 0
      e.move.pitch = -0.05
      e.move.camera(e.cam)
      for (const [x, z] of places) {
        n.spawned = 1
        n.spawn()
        const f = n.foes.at(-1)
        f.jump = false
        f.time = 9
        f.hp = 2 + Math.floor(wave / 4)
        f.o.position.set(x, 0, z)
      }
    }
    const fire = (gun) => {
      n.gun = gun
      n.rounds = [30, 7, 4]
      n.reload = n.cool = 0
      n.shoot(e.cam)
    }
    const blast = [1, 2, 3, 4, 5, 6].map((count) => {
      stage(2, Array.from({ length: count }, (_, i) => [1 + (i - (count - 1) / 2) * 0.5, 1]))
      fire(1)
      return count - n.foes.length
    })
    const shots = (wave, perk) => {
      stage(wave, [[1, 0]])
      if (perk) n.perk(1)
      let used = 0
      while (n.foes.length && used < 60) {
        fire(0)
        used++
      }
      return used
    }
    return { blast, perk: [4, 5, 6, 7].map((wave) => [shots(wave, false), shots(wave, true)]) }
  })
  check('one shotgun blast hits every zombie in its cone', r.blast.every((k, i) => k === i + 1), r.blast.join(', ') + ' of 1 to 6')
  check('Heavy hitter saves a shot in waves 4 to 7', r.perk.every(([a, b]) => b < a), r.perk.map((p) => p.join(' to ')).join(', '))
  await context.close()
}

async function names() {
  const { context, page } = await open('mode=street&quality=Low')
  const good = 'Harshit,Ishita,Akshita,Rishit,Dikshit,Kshitij,Shital,Fukuda,Fukushima,Yamashita,Dickson,Peacock,' +
    "Hancock,Nigeria,Niger,Slutsky,Randhir,Lundberg,Wankhede,Orbit Chai,Asha,Storm Das,Cloud Court,गगन,José,O'Brien"
  const bad = 'fuck,f u c k,fuuuck,sh1t,s!hit,pussy,bitch,dickhead,wanker,nigga,whore,rape,chutiya,bhenchod,' +
    'madarchod,gandu,harami,randi,lund,bsdk,चूतिया'
  const r = await page.evaluate(async ([good, bad]) => {
    const { filter } = await import('/src/profile.tsx')
    return [good.split(',').filter((n) => filter(n)), bad.split(',').filter((n) => !filter(n))]
  }, [good, bad])
  check('real names are accepted and swear words are not', !r[0].length && !r[1].length, r.flat().join(', '))
  // The link that opened the game must not decide where "New night" leads.
  await started(page)
  await travel(page, 'Rooftop 7')
  await page.waitForFunction(() => !document.body.dataset.zone)
  await page.evaluate(async () => (await import('/src/profile.tsx')).session.show('lost'))
  const again = page.getByRole('button', { name: 'New night' })
  await Promise.all([page.waitForEvent('domcontentloaded'), again.click()])
  await page.waitForFunction(() => document.querySelector('#boot').hidden || !document.querySelector('#start-menu').hidden, null, { timeout: 60000 })
  await page.waitForTimeout(1500)
  const now = await page.evaluate(() => {
    const { zone = 'roof', screen = 'play' } = document.body.dataset
    const wave = /WAVE\s+01/.test(document.querySelector('#wave')?.textContent) ? 'wave 1' : 'no wave'
    return [zone, screen, wave].join(', ')
  })
  check('"New night" starts a new night on the roof', now === 'roof, play, wave 1', now)
  await context.close()
}

// Every body in the street as a box, checked apart from the game's own collision code.
async function street() {
  const { context, page, errors } = await open('mode=street&test&quality=High')
  await started(page)
  await page.waitForFunction(() => window.mn)
  await loaded(page)
  const r = await page.evaluate(async () => {
    const { blocks } = await import('/src/world/ring.ts')
    const { fleet } = await import('/src/world/fleet.ts')
    const w = window.mn, s = w.street, draw = w.frame
    w.frame = () => 0
    const size = [[0.35, 0.35], [1.02, 2.18], [0.78, 1.38], [1.27, 2.42]]
    const box = (x, z, yaw, [w, l]) => ({ x, z, yaw, w, l })
    function depth(a, b) {
      let least = Infinity
      for (const yaw of [a.yaw, a.yaw + Math.PI / 2, b.yaw, b.yaw + Math.PI / 2]) {
        const x = Math.cos(yaw), z = -Math.sin(yaw)
        const half = (o) =>
          o.w * Math.abs(x * Math.cos(o.yaw) - z * Math.sin(o.yaw)) + o.l * Math.abs(x * Math.sin(o.yaw) + z * Math.cos(o.yaw))
        least = Math.min(least, half(a) + half(b) - Math.abs((a.x - b.x) * x + (a.z - b.z) * z))
      }
      return Math.max(0, least)
    }
    function overlap() {
      const parked = s.vehicles.flatMap((v, i) =>
        i + 1 === s.ride ? [] : [box(v.root.position.x, v.root.position.z, v.root.rotation.y, size[i + 1])]
      )
      const moving = Array.from({ length: s.traffic.count }, (_, i) => {
        const car = s.traffic.at(i, w.t, s.p.x, s.p.z), [wide, , long] = fleet[car.kind].size
        return box(car.x, car.z, 0, [wide / 2, long / 2])
      }).filter((c) => Math.abs(c.z - s.p.z) < 80)
      const me = box(s.p.x, s.p.z, s.ride ? s.heading : 0, s.ride ? size[s.ride] : [0.24, 0.24])
      let worst = 0
      moving.forEach((a, i) => {
        for (const b of [...moving.slice(i + 1), ...parked, me]) worst = Math.max(worst, depth(a, b))
      })
      for (const b of parked) worst = Math.max(worst, depth(me, b))
      return worst
    }
    let worst = 0
    function run(seconds, keys, until) {
      w.keys.clear()
      for (const k of keys) w.keys.add(k)
      for (let t = 0; t < seconds; t += 1 / 60) {
        w.t += 1 / 60
        s.tick(1 / 60)
        worst = Math.max(worst, overlap())
        if (until?.()) return t
      }
    }
    const out = {}
    w.enter('street')
    run(60, [])
    w.enter('street')
    run(2, ['KeyW', 'ShiftLeft'])
    out.walked = s.p.z
    // Stand in the middle of one lane and leave the boat in the middle of the other, where
    // the road is free. Four times, so that different vehicles come along.
    out.pushed = 0
    for (let n = 0; n < 4; n++) {
      w.enter('street')
      run(3 + n * 4, [])
      let z = 30
      do {
        z += 2
        s.vehicles[2].root.position.set(20.52, -0.09, z)
        s.p.set(27.48, 0, z)
      } while (overlap() > 0.01)
      run(8, [])
      out.pushed = Math.max(out.pushed, Math.hypot(s.p.x - 27.48, s.p.z - z))
    }
    w.enter('street')
    const { driveRoute } = await import('/checks/rescue-route.mjs')
    const mission = await driveRoute(w, () => { worst = Math.max(worst, overlap()) })
    out.mission = mission.seconds
    out.route = mission.path
    out.stuck = mission.stuck
    w.stick.set(0,0)
    for (const [x, z, yaw] of [[29, 8, 0], [24, 0, -Math.PI / 2], [27.45, 60, 0], [24, -51, Math.PI / 2]]) {
      w.enter('street')
      s.vehicles[0].root.position.set(x, -0.09, z)
      s.p.set(x, 0, z)
      s.ride = 1
      s.heading = yaw
      if (overlap() > 0.01) continue
      run(3, ['KeyW'])
      run(2, ['KeyS'])
    }
    out.worst = worst

    // Is a point inside a tower, a shop or a house front?
    const inside = (c) => {
      const i = Math.round(c.x / 48), j = Math.round(c.z / 48)
      for (let a = i - 1; a <= i + 1; a++)
        for (let b = j - 1; b <= j + 1; b++)
          for (const t of blocks(a, b))
            if (Math.abs(c.x - t.x) < t.w / 2 && Math.abs(c.z - t.z) < t.d / 2 && c.y < t.h) return true
      const u = Math.abs(c.x - 24), v = Math.abs(c.z - j * 48)
      return Math.abs(j) <= 10 && u < 10.7 && ((v < 11.3 && u > 6.95 && c.y < 4.3) || (v < 9.8 && u > 7.45 && c.y < 14))
    }
    let seed = 99
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    out.views = out.bad = 0
    for (let n = 0; n < 6000; n++) {
      w.enter('street')
      s.ride = n % 4
      w.t = random() * 60
      s.p.set(24 + (random() - 0.5) * 13, 0, (random() - 0.5) * 200)
      w.yaw = random() * 6.283
      s.heading = random() * 6.283
      w.pitch = n % 2 ? -0.145 : -1.2 + random() * 1.7
      w.keys.clear()
      for (let k = 0; k < 2; k++) s.tick(1 / 60)
      if (inside(s.p)) continue
      out.views++
      if (inside(w.camera.position)) out.bad++
    }
    w.enter('street')
    w.frame = draw
    return out
  })
  const cm = (v) => (v * 100).toFixed(1) + ' cm'
  check('nothing on the street passes through anything else', r.worst < 0.03 && r.walked > 5, 'deepest overlap ' + cm(r.worst) + ', a walker stops in front of the car at z ' + r.walked.toFixed(1))
  check('drivers wait for you and do not push you aside', r.pushed < 0.01, 'moved ' + cm(r.pushed))
  check('Street rescue can be finished with the traffic around', r.mission > 0, r.mission ? r.mission.toFixed(1) + ' s' : JSON.stringify([r.route, r.stuck]))
  check('the street camera never goes inside a building', r.views > 4000 && !r.bad, r.bad + ' of ' + r.views + ' views')
  if (errors.length) check('no script errors on the street', false, errors.join(' | '))
  await context.close()
}

async function picture() {
  const { context, page, devtools } = await open('mode=roof&watch&quality=High')
  await started(page)
  await page.waitForTimeout(5000)
  const sharp = await width(page), seen = [sharp]
  for (const place of ['City survey', 'Flooded streets', 'Varuna jet', 'Rooftop 7']) {
    await travel(page, place)
    await page.waitForTimeout(4000)
    seen.push(await width(page))
  }
  await devtools.send('Emulation.setCPUThrottlingRate', { rate: 14 })
  await page.waitForTimeout(8000)
  const slow = await width(page)
  await devtools.send('Emulation.setCPUThrottlingRate', { rate: 1 })
  const back = await page.waitForFunction((w) => document.querySelector('#root canvas').width === w, sharp, { timeout: 45000 })
    .then(() => true, () => false)
  check('the picture stays sharp when you travel', seen.every((w) => w === sharp), seen.join(', ') + ' pixels wide')
  check('it gets sharp again after a slow spell', back, sharp + ' to ' + slow + (back ? ' and back' : ' and not back'))
  await context.close()
}

async function slowLine() {
  const { context, page, lost, devtools } = await open('mode=roof&watch&quality=High')
  await started(page)
  await loaded(page)
  await devtools.send('Network.enable')
  await devtools.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 60,
    downloadThroughput: 10 * 125000,
    uploadThroughput: 5 * 125000,
  })
  const start = Date.now()
  await travel(page, 'Flooded streets')
  await page.waitForTimeout(1500)
  const done = await loaded(page).then(() => true, () => false)
  check('every street file arrives on a 10 Mbps line', done && !lost.length, lost.length ? 'gave up on ' + lost.length : Math.round((Date.now() - start) / 1000) + ' s')
  await context.close()
}

const only = process.argv[2]
try {
  for (const part of [combat, names, street, picture, slowLine]) {
    if (only && part.name !== only) continue
    await part().catch((error) => check(part.name + ' could not finish', false, error.message.split('\n')[0]))
  }
} finally {
  await browser.close()
}
console.log(failed ? failed + ' failed' : only ? 'This part is fine' : 'All eight fixes are still in place')
process.exitCode = failed ? 1 : 0
