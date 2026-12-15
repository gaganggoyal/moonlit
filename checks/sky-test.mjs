import { resolve } from 'node:path'
export default async (page) => {
  await page.route('**/assets/env/night_city_1k.hdr', (route) =>
    route.fulfill({ path: resolve('../astra-upgrade-pack/assets/env/overcast_night_1k.hdr') }),
  )
  await page.reload()
  await page.waitForSelector('#boot[hidden]', { state: 'attached', timeout: 16000 })
  await page.evaluate(() => (window.views.still = true))
  await page.keyboard.press('F1')
  await page.waitForFunction(
    () => document.body.dataset.assets === 'ready' && window.views.id === 1,
    null,
    { timeout: 16000 },
  )
  await page.waitForTimeout(1200)
}
