export default async (p) => {
  await p.waitForSelector('#boss:not([hidden])', { timeout: 8000 })
  await p.waitForTimeout(3260)
  await p.screenshot({ path: 'captures/06-boss.png' })
}
