import assert from 'node:assert/strict'
export default async (p) => {
  await p.mouse.click(720, 405)
  await p.waitForTimeout(340)
  await p.mouse.down()
  await p.waitForTimeout(450)
  await p.screenshot({ path: 'captures/07-shot.png' })
  await p.mouse.up()
  await p.keyboard.press('r')
  await p.waitForTimeout(1500)
  assert((await p.locator('#ammo').innerText()).includes('30 / 30'))
  for (const gun of ['SHOTGUN', 'FLARE']) {
    await p.keyboard.press('q')
    await p.waitForTimeout(300)
    await p.mouse.down()
    await p.waitForTimeout(100)
    await p.mouse.up()
    assert((await p.locator('#ammo').innerText()).includes(gun))
  }
  await p.keyboard.press('m')
  await p.keyboard.press('m')
}
