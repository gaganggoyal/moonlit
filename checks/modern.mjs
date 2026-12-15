import assert from 'node:assert/strict'
export default async (p) => {
  const grab = async (name) => {
    await p.waitForTimeout(430)
    await p.screenshot({ path: 'captures/modern-' + name + '.png' })
  }
  const tap = async (name) => p.getByRole('button', { name, exact: true }).click({ timeout: 5000 })
  await p.keyboard.press('Enter')
  await p.locator('#editor').waitFor({ timeout: 10000 })
  await p.locator('#name').fill('Aarav')
  await p.locator('#kit').selectOption('0')
  await p.locator('#number').fill('18')
  await p.locator('#head').selectOption('1')
  await grab('profile')
  await p.setViewportSize({ width: 390, height: 844 })
  await grab('phone')
  await tap('Grove gold')
  await p.locator('#editor button.primary').click()
  await p.waitForTimeout(800)
  await p.keyboard.press('Escape')
  await grab('phone-pause')
  await p.setViewportSize({ width: 1440, height: 810 })
  await grab('menu')
  await tap('Credits')
  await p.getByText('Powered by Poly Haven').waitFor({ timeout: 3000 })
  assert((await p.locator('.sources article').count()) >= 70)
  for (const source of ['Mint', 'tevy']) {
    assert((await p.locator('.sources article').filter({ hasText: source }).count()) >= 6)
  }
  await grab('credits')
  await tap('Back')
  await tap('Resume')
  await p.waitForTimeout(450)
  await grab('roof')
  await p.keyboard.press('Escape')
  await tap('Flooded streets')
  await p.waitForFunction(() => document.body.dataset.assets === 'ready', null, { timeout: 16000 })
  await p.waitForTimeout(600)
  await grab('street')
  await p.keyboard.press('f')
  await p.waitForFunction(
    () => document.querySelector('#readouts').innerText.includes('RESCUE CAR'),
    null,
    { timeout: 3700 },
  )
  await p.keyboard.down('w')
  await p.waitForTimeout(1000)
  await grab('drive')
  await p.keyboard.up('w')
  await p.reload()
  if (await p.locator('#start-game').isVisible()) await p.locator('#start-game').click()
  await p.waitForSelector('#boot[hidden]', { state: 'attached', timeout: 14000 })
  assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('mn.profile')).kit), 1)
  console.log(
    'Profile, swatches, mobile/responsive screens, credits, travel, driving and persistence passed',
  )
}
