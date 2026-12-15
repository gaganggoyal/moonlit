import assert from 'node:assert/strict'
export default async (p) => {
  await p.keyboard.press('Enter')
  const set = async (k, v) => p.locator('#' + k).fill(v)
  const opt = async (k, v) => p.locator('#' + k).selectOption(String(v))
  const shoot = async (n) => {
    await p.waitForTimeout(425)
    await p.screenshot({ path: 'captures/' + n + '.png' })
  }
  await set('name', 'shit')
  assert(await p.locator('.primary').isDisabled())
  await set('name', 'Aarav')
  await set('base', 'Night Court')
  await set('call', 'Spark 8')
  for (const [kit, num, head, hair, tone] of [
    [0, 18, 1, 0, 3],
    [1, 42, 0, 1, 1],
    [2, 99, 2, 2, 5],
  ]) {
    await opt('kit', kit)
    await opt('hair', hair)
    await opt('head', head)
    await set('number', String(num))
    await p.getByLabel('Skin tone ' + tone).click()
    await p.waitForTimeout(300)
    await shoot('player-' + kit)
    await p.screenshot({
      path: 'captures/look-' + kit + '.png',
      clip: { x: 520, y: 0, width: 870, height: 810 },
    })
  }
  await p.locator('.primary').click()
  await p.reload()
  if (await p.locator('#start-game').isVisible()) await p.locator('#start-game').click()
  await p.waitForSelector('#boot[hidden]', { state: 'attached' })
  await p.keyboard.press('Escape')
  await p.getByText('Your player', { exact: true }).click({ timeout: 3500 })
  for (const [k, v] of Object.entries({
    name: 'Aarav',
    base: 'Night Court',
    call: 'Spark 8',
    number: '99',
    kit: '2',
    hair: '2',
    head: '2',
  }))
    assert.equal(await p.locator('#' + k).inputValue(), v)
  await p.setViewportSize({ width: 390, height: 844 })
  await shoot('phone-player')
  await opt('kit', 0)
  await p.locator('button.primary').click()
  console.log('profanity, 3 looks, reload, phone submit passed')
}
