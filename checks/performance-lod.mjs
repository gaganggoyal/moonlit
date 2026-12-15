import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
export default async function (page, phase) {
  const ready = () =>
    page.waitForFunction(() => document.body.dataset.assets === 'ready', null, { timeout: 18000 })
  await page.waitForFunction(() => window.engine)
  await page.evaluate(() => window.engine.step(.016))
  await ready()
  const lowOnly = await page.evaluate(() => {
    const { session, world, night } = window.engine
    const w = world()
    w.street.updateLife(2)
    const requests = performance.getEntriesByType('resource').map((r) => r.name).filter((n) =>
      /models\/(vehicles|characters)\//.test(n)
    )
    session.setQuality('High')
    w.street.updateLife(2)
    night.zombies.prepare()
    return requests
  })
  assert(lowOnly.every((p) => p.includes('/low/')))
  assert.equal(lowOnly.length, 11)
  await ready()
  const report = await page.evaluate(() => {
    const { world, cam, night } = window.engine, w = world(), s = w.street
    const props = {}
    s.district.traverse((o) => {
      if (!o.name.startsWith('prop/')) return
      if (!o.isInstancedMesh) throw Error('Not instanced: ' + o.name)
      props[o.name.slice(5)] = o.instanceMatrix.count
    })
    const view = (z) => {
      w.camera.position.set(24, 2, z)
      w.camera.lookAt(24, 1, -24)
      s.updateLife(2.25)
      const car = s.vehicles[0].root.children.filter((m) => m.visible).map((m) => m.name)
      const walkers = [], traffic = {}
      s.district.traverseVisible((m) => {
        if (m.isSkinnedMesh && m.name.startsWith('characters/')) {
          walkers.push({ id: m.uuid, level: m.name, triangles: m.geometry.index.count / 3 })
        }
        if (m.isInstancedMesh && m.name.startsWith('vehicles/')) traffic[m.name] = m.count
      })
      return { car, walkers, traffic }
    }
    const near = view(9), far = view(42), back = view(9)
    const zombie = night.zombies.create('walker', 0)
    const model = zombie.root.getObjectByProperty('isSkinnedMesh', true)
    const enemy = []
    for (const distance of [3, 26, 5]) {
      cam.position.set(0, 1, distance)
      zombie.pose(1 / 60, 1, 1, 2, 0, 12)
      enemy.push([model.name, model.geometry.index.count / 3])
    }
    zombie.release()
    return { props, near, far, back, enemy }
  })
  await writeFile('captures/' + phase + '.json', JSON.stringify(report, null, 2))
  const { props, near, far, back, enemy } = report
  console.log(
    'Instance capacities',
    props,
    'Cars',
    near.car,
    far.car,
    back.car,
    'Traffic',
    near.traffic,
    'Zombie',
    enemy,
  )
  for (
    const id of [
      'streetlight',
      'trash_bag',
      'power_poles',
      'road_barrier',
      'traffic_cone',
      'bin',
      'plastic_chair',
    ]
  ) assert(props[id] > 1, id)
  assert.deepEqual(near.car, ['vehicles/car_01'])
  assert.deepEqual(far.car, ['vehicles/low/car_01'])
  assert.deepEqual(back.car, near.car)
  assert(Object.keys(near.traffic).some((n) => n.includes('/low/')))
  assert(Object.keys(near.traffic).some((n) => !n.includes('/low/')))
  const changed = near.walkers.filter((m) =>
    !m.level.includes('/low/') &&
    far.walkers.some((o) => o.id === m.id && o.triangles < m.triangles && o.level.includes('/low/'))
  )
  console.log('Pedestrians changed resolution on the same skeleton', changed.length)
  assert(changed.length > 0)
  assert(changed.every((m) => back.walkers.some((o) => o.id === m.id && o.level === m.level)))
  assert(enemy[0][1] > enemy[1][1])
  assert.deepEqual(enemy[0], enemy[2])
  assert.equal(await page.locator('#asset-notice').count(), 0)
  await page.evaluate(() => window.engine.step(.016))
}
