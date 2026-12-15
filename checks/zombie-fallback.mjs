import assert from 'node:assert/strict'
export default async (page) => {
  await page.route('**/assets/models/characters/**', (r) => r.fulfill({ body: 'broken model' }))
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => window.engine)
  await page.evaluate(() => window.engine.step(1 / 60))
  await page.waitForFunction(() => document.body.dataset.assets === 'ready')
  assert.match(await page.locator('#asset-notice').innerText(), /characters.*glb/)
  const result = await page.evaluate(() => {
    const e = window.engine, n = e.night
    n.delay = 0
    n.next = 300
    n.spawn()
    const actor = n.foes[0]
    actor.time = 8
    actor.o.position.set(.9, 0, 2.4)
    e.step(.02)
    return [
      actor.o.name,
      !!actor.o.getObjectByProperty('isSkinnedMesh', true),
      actor.o.position.z,
      n.hp,
      e.session.screen,
    ]
  })
  assert.equal(result[0], 'walker')
  assert(!result[1] && result[2] > 2.4 && result[3] === 100 && result[4] === 'play')
  console.log('Local recovery active', result)
}
