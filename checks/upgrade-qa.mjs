import assert from 'node:assert/strict'
import { readdir, writeFile } from 'node:fs/promises'
export default async (p) => {
  const seen = new Set(),
    bad = []
  p.on('request', (r) => {
    const url = new URL(r.url())
    if (['http:', 'https:'].includes(url.protocol)) {
      if (url.hostname !== '127.0.0.1') bad.push(url.host)
      seen.add(url.pathname)
    }
  })
  const ready = async () => {
    await p.waitForSelector('#boot[hidden]', { state: 'attached', timeout: 15000 })
    await p.waitForFunction(() => document.body.dataset.assets === 'ready', null, { timeout: 17000 })
    assert.equal(
      await p.evaluate(() => document.querySelector('#root canvas').getContext('webgl2').getError()),
      0,
    )
  }
  const launch = async (mode, quality) => {
    const u = new URL(p.url())
    u.searchParams.set('mode', mode)
    u.searchParams.set('quality', quality)
    await p.goto(u.href)
    await ready()
  }
  const bytes = {}
  for (const quality of ['High', 'Medium', 'Low']) {
    seen.clear()
    await launch('roof', quality)
    const expected = { High: 'night_city_1k.hdr', Medium: 'city_512.exr', Low: 'night_512.exr' }[quality]
    assert.deepEqual([...seen].filter((u) => /\.(exr|hdr)$/.test(u)).map((u) => u.split('/').at(-1)), [
      expected,
    ])
    assert([...seen].some((u) => u.endsWith('.ktx2')))
    assert(![...seen].some((u) => /_(ao|roughness|surface)\.webp$/.test(u)))
    bytes[quality] = await p.evaluate(() =>
      performance
        .getEntriesByType('resource')
        .reduce(
          (a, r) => a + r.encodedBodySize,
          performance.getEntriesByType('navigation')[0].encodedBodySize,
        )
    )
    console.log('First play bytes', quality, bytes[quality])
    assert(bytes[quality] < (quality === 'Low' ? 15e6 : 25e6))
  }
  for (
    const [zone, quality] of [
      ['jet', 'High'],
      ['plane', 'Medium'],
      ['stairs', 'Low'],
      ['city', 'High'],
      ['helicopter', 'Medium'],
      ['ash', 'Low'],
    ]
  ) {
    await launch(zone, quality)
    await p.waitForTimeout(450)
    assert.equal(await p.locator('body').getAttribute('data-zone'), zone)
    console.log(zone, quality, 'ready')
  }
  const props = (await readdir('public/assets/models/props')).filter((s) => s.endsWith('.glb'))
  assert.equal(props.length, 44)
  for (const name of props) assert(seen.has('/assets/models/props/' + name), name)
  console.log('All 44 prop models requested')
  const fleet = []
  for (const group of ['vehicles', 'district', 'characters']) {
    for (const name of await readdir('public/assets/models/' + group)) {
      if (name.endsWith('.glb')) fleet.push(group + '/' + name)
    }
  }
  assert.equal(fleet.length, 15)
  for (const quality of ['High', 'Low']) {
    seen.clear()
    await launch('street', quality)
    for (const model of fleet) {
      const variant = quality === 'Low' && !model.startsWith('district/')
        ? model.replace('/', '/low/')
        : model
      assert(seen.has('/assets/models/' + variant), variant)
      if (!model.startsWith('district/')) {
        assert(seen.has('/assets/models/' + model.replace('/', '/low/')))
        assert.equal(seen.has('/assets/models/' + model), quality !== 'Low')
      }
    }
    assert.equal(await p.locator('#asset-notice').count(), 0)
    console.log(quality, 'loaded all 15 street models.')
  }
  const vehicle = '**/assets/models/vehicles/car_01.glb'
  await p.route(vehicle, (r) => r.fulfill({ status: 200, body: 'broken' }))
  await launch('street', 'High')
  assert.match(await p.locator('#asset-notice').innerText(), /car_01/)
  await p.keyboard.press('f')
  await p.waitForFunction(
    () => document.querySelector('#readouts').innerText.includes('RESCUE CAR'),
    null,
    { timeout: 4000 },
  )
  await p.unroute(vehicle)
  console.log('Broken rescue vehicle named. Entering the fallback car passed.')
  const blocked = '**/assets/env/night_city_1k.hdr'
  await p.route(
    blocked,
    (r) => r.fulfill({ status: 200, contentType: 'application/octet-stream', body: 'broken' }),
  )
  seen.clear()
  await launch('street', 'High')
  assert(seen.has('/assets/env/fallback/night_512.exr'))
  assert.match(await p.locator('#asset-notice').innerText(), /night_city/)
  assert.equal(bad.length, 0)
  console.log('EXR fallback after corrupt HDR passed, loopback requests only.')
  await p.unroute(blocked)
  const ktx = '**/assets/textures/wet_asphalt/wet_asphalt_orm.ktx2'
  await p.route(ktx, (r) => r.fulfill({ status: 200, body: 'broken' }))
  await launch('street', 'Medium')
  assert.match(await p.locator('#asset-notice').innerText(), /wet_asphalt_orm/)
  await p.unroute(ktx)
  console.log('Corrupt ORM map named. Neutral fallback rendered.')
  const barrel = '**/assets/models/props/barrel.glb'
  await p.route(barrel, async (r) => {
    await new Promise((resolve) => setTimeout(resolve, 7700))
    await r.abort().catch(() => {})
  })
  await launch('street', 'Low')
  assert.match(await p.locator('#asset-notice').innerText(), /barrel/)
  assert(await p.locator('#boot').isHidden())
  console.log('Stalled barrel timed out with a visible name and gameplay remained available.')
  assert.deepEqual(bad, [])
  await writeFile(
    'captures/audit-fallbacks.json',
    JSON.stringify(
      {
        bytes,
        props: props.length,
        fleet: fleet.length,
        corruptCar: 'entered fallback vehicle',
        offsite: bad,
        corruptORM: 'neutral fallback',
        corruptHDR: 'EXR loaded',
        stalledProp: 'named timeout',
      },
      null,
      2,
    ),
  )
}
