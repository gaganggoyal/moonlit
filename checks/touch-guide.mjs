import assert from 'node:assert/strict'
export default async (p) => {
  await p.setViewportSize({ width: 390, height: 844 })
  const tap = async (name) => p.getByRole('button', { name, exact: true }).tap({ timeout: 4500 })
  const shot = async (name) => p.screenshot({ path: '../previews/monsoon-controls/' + name + '.png' })
  const check = async () =>
    assert(await p.locator('.guide').evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
  await p.locator('.guide').waitFor({ timeout: 6000 })
  await check()
  assert.match(await p.locator('.guideTip').innerText(), /Tap Enter/)
  await shot('mobile')
  await tap('Resume')
  await tap('Enter / Exit')
  await p.waitForFunction(
    () => document.querySelector('#readouts')?.innerText.includes('RESCUE CAR'),
    null,
    { timeout: 4500 },
  )
  await shot('touch-drive')
  await tap('Controls')
  await check()
  assert.match(await p.locator('.guideTip').innerText(), /stick/)
  await tap('Pause menu')
  await shot('touch-pause')
  await tap('Helicopter')
  await tap('Controls')
  await check()
  await shot('touch-fly')
  await tap('Keyboard')
  await check()
  await tap('Touch')
  await tap('Resume')
  await tap('Up')
  console.log('Touch guide and vehicle controls verified')
}
