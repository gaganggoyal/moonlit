import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import portraits from './zombies.mjs'

export default async (page, phase) => {
  await portraits(page, phase)
  const menu = await page.evaluate(() => {
    window.setupShot(1, 5)
    window.viewShot(.25, 1.18, 2.6, 1.03)
    const canvas = document.createElement('canvas')
    canvas.width = 520
    canvas.height = 320
    const image = window.engine.gl.domElement
    const w = image.height * 520 / 320
    canvas.getContext('2d').drawImage(image, (image.width - w) / 2, 0, w, image.height, 0, 0, 520, 320)
    return canvas.toDataURL('image/webp', .86).split(',')[1]
  })
  await writeFile('../previews/zombies/roof.webp', Buffer.from(menu, 'base64'))
  const dest = '../previews/zombies/reel'
  await mkdir(dest, { recursive: true })
  // Equal-length camera passes. Stage the cast but let the game drive all
  // locomotion, weather, lighting, lens effects and animation.
  const frames = 270
  for (let frame = 0; frame < frames; frame++) {
    const data = await page.evaluate((frame) => {
      const e = window.engine, n = e.night
      const shot = Math.floor(frame / 90), i = frame % 90, u = i / 89
      if (!i) {
        window.setupShot([1, 2, 10][shot], shot === 0 ? 5 : 1)
        n.foes.forEach((f) => {
          f.o.position.z -= [1.9, 5, 1][shot]
        })
      }
      const main = n.foes[0].o
      const s = u * u * (3 - 2 * u)
      e.roof = () => {
        e.hero.root.visible = false
        const { x, z } = main.position, c = e.cam
        if (shot === 0) {
          c.position.set(x - .73 + .83 * s, 1.06 + .47 * s, z + 4 - 2.68 * s)
          c.lookAt(x, 1.03 + .34 * s, z + .19)
        } else if (shot === 1) {
          c.position.set(x + 1.37 - 1.57 * s, .69 + .57 * s, z + 3.04 - 1.55 * s)
          c.lookAt(x, .91 + .23 * s, z + .12)
        } else {
          c.position.set(x - 1.96 + 1.62 * s, 1.01 + 2.49 * s, z + 6.14 - 3.02 * s)
          c.lookAt(x, 2.48 + 1.01 * s, z + .29)
        }
        c.updateMatrixWorld()
      }
      e.step((shot === 1 ? .83 : .73) / 30)
      return e.gl.domElement.toDataURL('image/jpeg', .95).split(',')[1]
    }, frame)
    assert(data.length > 12000)
    await writeFile(dest + '/' + String(frame).padStart(3, '0') + '.jpg', Buffer.from(data, 'base64'))
    if (frame % 90 === 89) console.log('Completed frame', frame + 1)
  }
  const track = await page.evaluate(async () => {
    const Voice = window.engine.audio.constructor
    const c = new OfflineAudioContext(2, 44100 * 9, 44100), sound = new Voice(c)
    const times = [.42, 1.46, 3.2, 4.61, 6.14, 6.39]
    const stops = times.map((t) => c.suspend(t))
    const audio = c.startRendering()
    for (const [i, at] of stops.entries()) {
      await at
      if (i === 4) sound.boom()
      else {sound.groan(
          ['walker', 'walker', 'runner', 'runner', '', 'mutant'][i],
          i === 5 ? 4 : 2,
          [-.56, .24, .3, -.1, 0, 0][i],
        )}
      await c.resume()
    }
    const buf = await audio, left = buf.getChannelData(0), right = buf.getChannelData(1)
    const samples = new Int16Array(2 * buf.length)
    for (let i = 0; i < buf.length; i++) {
      samples[i * 2] = Math.min(1, Math.max(-1, left[i])) * 32766
      samples[i * 2 + 1] = Math.min(1, Math.max(-1, right[i])) * 32766
    }
    let str = ''
    const bytes = new Uint8Array(samples.buffer)
    for (let i = 0; i < bytes.length; i += 32768) {
      str += String.fromCharCode(...bytes.subarray(i, i + 32768))
    }
    return btoa(str)
  })
  await writeFile(dest + '/storm.pcm', Buffer.from(track, 'base64'))
}
