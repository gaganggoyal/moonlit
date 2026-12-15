import assert from 'node:assert/strict'
export default async (p, phase) => {
  const prefix = phase?.startsWith("audit") ? phase : "09"
  await p.route('**/assets/rapier*', (r) => r.abort())
  await p.reload()
  if (await p.locator('#start-game').isVisible()) await p.locator('#start-game').click()
  await p.waitForSelector('#boot[hidden]', { state: 'attached', timeout: 8000 })
  assert.match(await p.locator('#notice').innerText(), /Rapier/)
  await p.screenshot({ path: 'captures/' + prefix + '-fallback.png' })
  const engine = '**/assets/main-*.js'
  await p.route(engine, (r) => r.abort())
  await p.reload()
  if (await p.locator('#start-game').isVisible()) await p.locator('#start-game').click()
  await p.getByText('2D backup').waitFor({ timeout: 14500 })
  assert.match(await p.locator('#label').innerText(), /3D game files/)
  await p.unroute(engine)
  await p.route('**/assets/index*.js', (r) => r.abort())
  await p.reload()
  await p.getByText('2D backup').waitFor({ timeout: 14500 })
  await p.screenshot({ path: 'captures/' + prefix + '-timeout.png' })
  assert.match(await p.locator('#label').innerText(), /Start menu/)
  await p.getByText('2D backup').click()
  assert(await p.locator('#fallback').isVisible())
  console.log('Expected blocked files. Rapier, 3D engine and menu fallbacks reached.')
}
