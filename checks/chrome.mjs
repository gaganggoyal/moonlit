import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const [phase, query = '', delay = '2900', test = ''] = process.argv.slice(2)
const landing = ['performance-menu','missions','missions-touch'].includes(test)
const touch = phase==='hf-phone' || ['phone','touch-guide','missions-touch'].includes(test)
const browser = await chromium.launch({
  channel: 'chrome',
  headless: false,
  args: [
    '--no-first-run',
    '--disable-background-networking',
    '--disable-sync',
    '--window-size=1440,900',
  ],
})
try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 810 },
    deviceScaleFactor: 1,
    hasTouch: touch,
    isMobile: touch,
    acceptDownloads: true,
  })
  const p = await context.newPage()
  if(test==='sound')await p.addInitScript(()=>{
   const original=AudioContext.prototype.createDynamicsCompressor
   AudioContext.prototype.createDynamicsCompressor=function(){
    const comp=original.call(this)
    window.analyser=this.createAnalyser()
    comp.connect(window.analyser)
    return comp
   }
  })
  if(test==='performance-spikes')await p.addInitScript((await import('./performance-spikes.mjs')).traceFrames)
  const errors = []
  p.on('crash', () => console.error('Chrome tab crashed'))
  p.on('close', () => console.log('Tab closed'))
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message, e.stack)
  })
  p.on('console', (m) => {
    // Emscripten routes MediaPipe's native INFO and WARNING lines to stderr.
    const nativeNote=test==='hands' && /^(?:[WI]\d{4} |INFO: Created TensorFlow Lite)/.test(m.text())
    const corruptFixture = phase==='hf-missing' && m.text().includes('Unable to open zip archive')
    // This check cuts a download off itself.
    const cutFixture = test==='upgrade-qa' && m.text().includes('net::ERR_FAILED')
    if (m.type() === 'error' && !nativeNote && !corruptFixture && !cutFixture) {
      errors.push(m.text())
      console.log('Chrome error',m.text())
    }
    if (!m.text().includes('[vite]')) console.log(m.text().slice(0, 1600))
  })
  await p.goto('http://127.0.0.1:' + (process.env.PORT || (query.includes("mode=") ? 5173 : 4173)) + '/?' + query, {
    waitUntil: 'domcontentloaded',
    timeout: 13000,
  })
  if(!landing && await p.locator('#start-game').isVisible()) await p.locator('#start-game').click()
  if(!landing) await p
    .waitForSelector('#boot[hidden]', { state: 'attached', timeout: 16000 })
    .catch(() => console.log('Startup failed'))
  if (test === 'move') {
    await p.mouse.click(720, 405)
    await p.waitForTimeout(220)
    await p.mouse.down()
    await p.waitForTimeout(650)
    await p.mouse.up()
    await p.keyboard.down('w')
    await p.waitForTimeout(480)
    await p.keyboard.up('w')
  }
  if (test && test !== 'move') await (await import('./' + test + '.mjs')).default(p, phase)
  await p.waitForTimeout(+delay)
  console.log(
    await p.locator('body').innerText(),
    await p.evaluate(() => {
      const g = document.querySelector('#root canvas')?.getContext('webgl2')
      return g?.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
    }),
  )
  await p.screenshot({ path: 'captures/' + phase + '.png', timeout: 6000 })
  if (errors.length && test !== 'failure') process.exitCode = 1
} finally {
  await browser.close()
}
