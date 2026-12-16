// Boost, horn and street sounds. Start the source with `npx vite --host 127.0.0.1` first,
// then run `node checks/boost.mjs`. PORT changes the port from 5173.
import { createRequire } from 'node:module'
import { existsSync } from 'node:fs'
const shared = new URL('../../../jellyK/node_modules/playwright-core', import.meta.url).pathname
const { chromium } = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT_CORE || (existsSync(shared) ? shared : 'playwright-core'),
)
const site = 'http://127.0.0.1:' + (process.env.PORT || 5173) + '/'
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] })
let failed = 0
const check = (name, ok, detail = '') => {
  if (!ok) failed++
  console.log((ok ? 'PASS  ' : 'FAIL  ') + name + (detail === '' ? '' : '  ->  ' + detail))
}
const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('response', (r) => r.status() >= 400 && errors.push(r.status() + ' ' + r.url()))
await page.goto(site + '?skip&test&quality=High&mode=street')
await page.waitForSelector('#boot[hidden]', { state: 'attached', timeout: 60000 })
await page.mouse.click(640, 360)
await page.waitForFunction(() => mn.bustle?.beds.size === 3 && mn.bustle.voices.size > 0, null, { timeout: 30000 }).catch(() => {})
check('traffic near you sounds, and all three recordings play', await page.evaluate(() => mn.bustle.beds.size === 3 && mn.bustle.voices.size > 0))
await page.keyboard.press('KeyF')
await page.keyboard.down('KeyH')
await page.waitForTimeout(400)
check('the car has an engine and a horn', await page.evaluate(() => mn.audio.ride?.engine.kind === 'car' && !!mn.audio.held))
await page.keyboard.up('KeyH')
await page.waitForTimeout(400)
check('the horn stops', await page.evaluate(() => !mn.audio.held))

// The rest runs at a fixed step, as fast as the computer can.
const r = await page.evaluate(async () => {
  const { fleet } = await import('/src/world/fleet.ts'), { blocks } = await import('/src/world/ring.ts')
  const { driveRoute } = await import('/checks/rescue-route.mjs')
  const w = mn, s = w.street
  w.frame = () => 0
  const size = [[.35, .35], [1.02, 2.18], [.78, 1.38], [1.27, 2.42]], box = (x, z, yaw, [a, l]) => ({ x, z, yaw, w: a, l })
  function depth(a, b) {
    let least = Infinity
    for (const yaw of [a.yaw, a.yaw + Math.PI / 2, b.yaw, b.yaw + Math.PI / 2]) {
      const x = Math.cos(yaw), z = -Math.sin(yaw),
        half = (o) => o.w * Math.abs(x * Math.cos(o.yaw) - z * Math.sin(o.yaw)) + o.l * Math.abs(x * Math.sin(o.yaw) + z * Math.cos(o.yaw))
      least = Math.min(least, half(a) + half(b) - Math.abs((a.x - b.x) * x + (a.z - b.z) * z))
    }
    return Math.max(0, least)
  }
  function overlap() {
    const me = box(s.p.x, s.p.z, s.heading, size[s.ride]), others = []
    s.vehicles.forEach((v, i) => i + 1 !== s.ride && others.push(box(v.root.position.x, v.root.position.z, v.root.rotation.y, size[i + 1])))
    for (let i = 0; i < s.traffic.count; i++) {
      const c = s.traffic.at(i, w.t, s.p.x, s.p.z), [wide, , long] = fleet[c.kind].size
      others.push(box(c.x, c.z, 0, [wide / 2, long / 2]))
    }
    const a = Math.round(s.p.x / 48), b = Math.round(s.p.z / 48)
    for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) for (const t of blocks(i, j)) others.push(box(t.x, t.z, 0, [t.w / 2, t.d / 2]))
    return Math.max(...others.map((o) => depth(me, o)))
  }
  const out = { deepest: 0, top: 0, crashes: 0, plain: 0, boosted: 0, seconds: 0 }
  const step = () => { w.t += 1 / 60; s.tick(1 / 60) }
  // A free road: how fast with and without, how long, and how long until it is full again.
  const at = s.traffic.at, go = (keys, seconds) => { w.keys.clear(); for (const k of keys) w.keys.add(k); for (let t = 0; t < seconds; t += 1 / 60) step() }
  s.traffic.at = (i) => ({ i, dir: 1, lane: 24, kind: 0, x: 9999, z: 9999 })
  w.enter('street'); s.action(); go(['KeyW'], 6); out.plain = s.speed
  w.keys.add('ShiftLeft'); while (s.fuel > 0 && out.seconds < 10) { step(); out.seconds += 1 / 60; out.boosted = Math.max(out.boosted, s.speed) }
  go(['KeyW', 'ShiftLeft'], 1); out.again = s.boosting; go(['KeyW'], 8); out.full = s.fuel
  s.traffic.at = at
  // Two minutes of boosting wherever it leads, in each vehicle.
  let seed = 7
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const impact = s.impact
  s.impact = function (...a) { out.crashes++; return impact.apply(this, a) }
  for (const ride of [1, 2, 3]) {
    w.enter('street'); s.p.copy(s.vehicles[ride - 1].root.position); s.ride = ride
    for (let n = 0; n < 7200; n++) {
      if (n % 25 === 0) {
        w.keys.clear()
        if (random() < .85) { w.keys.add('KeyW'); w.keys.add('ShiftLeft') } else w.keys.add('KeyS')
        const turn = random()
        if (turn < .3) w.keys.add('KeyA'); else if (turn > .7) w.keys.add('KeyD')
        s.fuel = Math.max(.3, s.fuel)
      }
      step()
      out.deepest = Math.max(out.deepest, overlap()); out.top = Math.max(out.top, Math.abs(s.speed))
    }
  }
  s.impact = impact
  // The whole rescue, boosting wherever the road is straight.
  const press = w.stick.set
  const tick = s.tick
  s.tick = function (dt) { if (this.ride && w.stick.y < -.9 && Math.abs(w.stick.x) < .12) w.keys.add('ShiftLeft'); return tick.call(this, dt) }
  out.mission = (await driveRoute(w)).seconds
  delete s.tick
  return out
})
check('boost is at least 1.4 times as fast', r.boosted / r.plain > 1.4, `${Math.round(r.plain * 3.6)} to ${Math.round(r.boosted * 3.6)} km/h`)
check('it lasts four seconds, waits for the key and fills up again', Math.abs(r.seconds - 4) < .1 && !r.again && r.full === 1, r.seconds.toFixed(1) + ' s')
check('nothing passes through anything at full speed', r.deepest < .05, `deepest ${(r.deepest * 100).toFixed(1)} cm, ${r.crashes} crashes, up to ${Math.round(r.top * 3.6)} km/h`)
check('Street rescue can be finished with the boost', r.mission > 0 && r.mission < 281, r.mission.toFixed(1) + ' s')
check('no errors', !errors.length, errors.join(' | '))
await browser.close()
console.log(failed ? failed + ' failed' : 'All good')
process.exit(failed ? 1 : 0)
