export default async (p) => {
  const shot = async (name) => await p.screenshot({ path: 'captures/05-' + name + '.png' })
  await shot('start')
  await p.waitForTimeout(2800)
  await shot('opening')
  await p.waitForTimeout(1340)
  await shot('title')
}
