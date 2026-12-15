import assert from 'node:assert/strict'
export default async (p) => {
  const title = async (name) => p.getByRole('heading', { name, exact: true }).waitFor({ timeout: 6000 })
  const tap = async (name) => p.getByRole('button', { name, exact: true }).click({ timeout: 5000 })
  const shot = async (name) => p.screenshot({ path: '../previews/monsoon-controls/' + name + '.png' })
  const open = async () => p.keyboard.press('/')
  const check = async (name) => {
    await title(name)
    assert.equal(await p.locator('body').getAttribute('data-screen'), 'controls')
    assert(await p.locator('.guide').evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
  }
  await check('Flooded streets')
  assert.match(await p.locator('.guideTip').innerText(), /Press F once/)
  await p.keyboard.down('f')
  await p.locator('.pressed').waitFor({ timeout: 2000 })
  await shot('street')
  await p.keyboard.up('f')
  await p.keyboard.press('Space')
  await p.keyboard.press('b')
  await p.keyboard.press('F1')
  await check('Flooded streets')
  await tap('Resume')
  const readout = async (text) =>
    p.waitForFunction((t) => document.querySelector('#readouts')?.innerText.includes(t), text, {
      timeout: 4500,
    })
  await readout('ON FOOT')
  await p.keyboard.press('f')
  await readout('RESCUE CAR')
  await open()
  await check('Rescue car')
  await p.keyboard.down('w')
  await p.keyboard.down('a')
  await p.waitForTimeout(200)
  assert.equal(await p.locator('.pressed').count(), 2)
  await shot('car')
  await p.keyboard.up('a')
  await p.keyboard.up('w')
  await p.keyboard.press('Escape')
  await readout('0 KM/H')
  await p.keyboard.down('w')
  await p.waitForTimeout(700)
  await p.keyboard.down('a')
  await p.waitForTimeout(150)
  await p.keyboard.up('a')
  await p.waitForTimeout(150)
  await p.keyboard.up('w')
  await shot('driving')
  assert.match(await p.locator('#readouts').innerText(), /[1-9]\d KM\/H/)
  await p.keyboard.down('Space')
  await readout(' 0 KM/H')
  await p.keyboard.up('Space')
  await tap('Controls')
  await check('Rescue car')
  await tap('Pause menu')
  await tap('Controls')
  await check('Rescue car')
  await tap('Pause menu')
  for (
    const [zone, name] of [
      ['Helicopter', 'Helicopter rescue'],
      ['City survey', 'City survey'],
      ['Roof stairs', 'Roof stairs'],
      ['Varuna jet', 'Varuna jet'],
      ['Nimbus plane', 'Nimbus plane'],
      ['Ash Run', 'Ash Run'],
      ['Rooftop 7', 'Rooftop 7'],
    ]
  ) {
    await tap(zone)
    await p.waitForTimeout(350)
    await open()
    await check(name)
    if (zone === 'Helicopter' || zone === 'Rooftop 7') await shot(zone.split(' ')[0])
    await tap('Pause menu')
    console.log('Verified', name)
  }
  await tap('Watch the storm')
  await open()
  await check('Storm watch')
  await tap('Resume')
  console.log('Keyboard practice, movement, brake, guide buttons and mode changes passed')
}
