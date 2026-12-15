export default async (p) => {
  const snap = async (name) => p.screenshot({ path: 'captures/' + name + '.png' })
  await p.waitForTimeout(2800)
  await snap('opening')
  await p.waitForTimeout(1310)
  await snap('title')
  await p.waitForTimeout(3080)
  await p.keyboard.press('f')
  await p.waitForTimeout(2440)
  await snap('strike')
  await p.waitForTimeout(525)
  await snap('shock')
}
