import assert from 'node:assert/strict'
export default async (p) => {
  await p.keyboard.press('m')
  let used = 0,
    wave = 0
  const t = Date.now()
  while (Date.now() - t < 105000) {
    const state = await p.evaluate(() => ({
      mode: document.body.dataset.screen,
      score: document.querySelector('#wave')?.textContent,
      hp: document.querySelector('#player')?.textContent,
    }))
    const num = Number(state.score?.match(/WAVE\s+(\d+)/)?.[1] || 0)
    if (num > wave) {
      wave = num
      console.log(wave, state.hp, state.score)
      if ([2, 5, 10].includes(wave)) {
        await p.waitForTimeout(450)
        await p.screenshot({ path: 'captures/06-wave-' + num + '.png' })
      }
    }
    if (state.mode === 'perk') {
      console.log(await p.locator('.panel').innerText())
      await p.locator('.panel button').nth([1, 0, 1][used++]).click()
    }
    if (state.mode === 'lost' || state.mode === 'won') {
      console.log(await p.locator('.panel').innerText())
      await p.screenshot({ path: 'captures/06-' + state.mode + '.png' })
      assert.equal(state.mode, 'won')
      assert.equal(used, 3)
      await p.getByText('Continue endless').click()
      await p.keyboard.press('Escape')
      await p.getByText('Your player').click()
      assert.equal(await p.locator('#kit option:disabled').count(), 0)
      await p.locator('.primary').click()
      console.log('Both jerseys unlocked. Endless mode', await p.locator('#wave').innerText())
      return
    }
    await p.waitForTimeout(150)
  }
  throw Error('run timed out')
}
