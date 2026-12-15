export default async (p) => {
  await p.evaluate(() => (window.views.still = true))
  await p.keyboard.press('F1')
  await p.waitForFunction(
    () => document.body.dataset.assets === 'ready' && window.views.id === 1,
    null,
    { timeout: 16000 },
  )
  await p.waitForTimeout(870)
}
