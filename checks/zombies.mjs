import assert from 'node:assert/strict'
export default async (page, phase) => {
  await page.waitForFunction(() => window.engine)
  await page.evaluate(() => {
    window.engine.step(1 / 60)
  })
  await page.waitForFunction(() => document.body.dataset.assets === 'ready')
  const info = await page.evaluate(() => {
    const e = window.engine, n = e.night
    n.delay = 0
    n.next = 1000
    window.setupShot = (wave, count = 1) => {
      for (const f of n.foes) {
        f.o.removeFromParent()
        f.zombie?.release()
      }
      n.foes = []
      n.wave = wave
      n.setup()
      n.next = 1000
      for (let i = 0; i < count; i++) n.spawn()
      if (wave === 2 && count === 1) {
        while (!n.foes[0].jump) {
          const f = n.foes.pop()
          f.o.removeFromParent()
          f.zombie?.release()
          n.spawn()
        }
      }
      n.foes.forEach((f, i) => {
        f.time = 5 + i * .37
        f.o.position.set([0, -1.43, 1.32, 2.5, -2.7][i], 0, [0, -.62, -.22, -1.1, -1.5][i])
      })
      const k = wave === 10 ? 2.46 : 1
      window.viewShot = (x, y, d, h) => {
        e.roof = () => {
          e.hero.root.visible = false
          e.cam.position.set(x * k, y * k, d * k)
          e.cam.lookAt(0, h * k, 0)
          e.cam.updateMatrixWorld()
        }
        e.step(1 / 120)
      }
      window.viewShot(.28, 1.17, count === 1 ? 2.1 : 3.48, 1.02)
    }
    window.setupShot(1, 5)
    return [e.cam.fov, n.foes.map((f) => f.o.name), e.gl.info.render]
  })
  console.log(info)
  const save = async (name) => {
    await page.waitForTimeout(120)
    await page.screenshot({ path: 'captures/' + phase + '-' + name + '.png' })
  }
  assert.deepEqual(info[1], Array(5).fill('walker'))
  await save('horde')
  for (const [wave, name] of [[1, 'walker'], [2, 'runner'], [10, 'mutant']]) {
    await page.evaluate((wave) => window.setupShot(wave), wave)
    assert.equal(await page.evaluate(() => window.engine.night.foes[0].o.name), name)
    await save(name)
    await page.evaluate(() => window.viewShot(-.11, 1.39, 1.13, 1.42))
    await save(name + '-face')
  }
}
