export default async (p) => {
  for (const mode of ['jet', 'plane', 'stairs', 'helicopter', 'city', 'ash']) {
    const url = new URL(p.url())
    url.searchParams.set('mode', mode)
    if (mode !== 'jet') await p.goto(url.href)
    await p.waitForSelector('#boot[hidden]', { state: 'attached', timeout: 16000 })
    await p.waitForFunction(() => document.body.dataset.assets === 'ready', null, { timeout: 16000 })
    if (mode === 'helicopter') await p.keyboard.press('Space')
    await p.waitForTimeout(mode === 'city' ? 900 : 1100)
    await p.screenshot({ path: 'captures/menu-' + mode + '.png' })
  }
}
