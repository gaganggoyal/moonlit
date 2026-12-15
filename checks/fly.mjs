export default async (p, phase) => {
  await p.keyboard.press('w')
  const download = p.waitForEvent('download', { timeout: 17000 })
  await p.evaluate(() => {
    const stream = document.querySelector('#root canvas').captureStream(30)
    const r = new MediaRecorder(stream, {
      mimeType: 'video/webm;codecs=vp8',
      videoBitsPerSecond: 9000000,
    })
    r.ondataavailable = (e) => {
      const a = document.createElement('a')
      a.download = 'flight.webm'
      a.href = URL.createObjectURL(e.data)
      a.click()
    }
    r.start()
    setTimeout(() => r.stop(), 10000)
  })
  await p.waitForTimeout(2790)
  await p.screenshot({ path: 'captures/04-pass.png' })
  await p.waitForTimeout(2280)
  await p.keyboard.press('f')
  await p.waitForTimeout(2540)
  await p.screenshot({ path: 'captures/04-impact.png' })
  await (await download).saveAs('captures/' + phase + '.webm')
}
