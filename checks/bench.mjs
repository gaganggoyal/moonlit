import { writeFile } from 'node:fs/promises'
export default async (p, phase) => {
  await p.keyboard.press('m')
  await p.waitForTimeout(1900)
  await p.keyboard.down('d')
  await p.waitForTimeout(490)
  await p.keyboard.up('d')
  await p.keyboard.press('f')
  await p.waitForTimeout(4200)
  await p.mouse.move(720, 405)
  await p.mouse.down()
  await p.waitForTimeout(1300)
  await p.mouse.up()
  console.log('Mid-sample', await p.locator('body').innerText())
  await p.waitForSelector('[data-bench]', { state: 'attached', timeout: 18000 })
  const data = JSON.parse(await p.locator('[data-bench]').getAttribute('data-bench'))
  await writeFile('captures/' + phase + '.json', JSON.stringify(data, null, 2))
}
