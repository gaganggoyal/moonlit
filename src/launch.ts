// The landing page is plain HTML. This is the only module fetched before Play.
const button = document.querySelector<HTMLButtonElement>('#start-game')!
const menu = document.querySelector<HTMLElement>('#start-menu')!
const progress = document.querySelector('progress')!
let starting = false
function startGame() {
  if (starting || !window.step('3D game files', 1)) return
  starting = true
  menu.hidden = true
  progress.hidden = false
  import('./main').catch((error) => {
    console.error(error)
    window.fail('3D game files')
  })
}
clearTimeout(window.menuDeadline)
window.late('')
button.addEventListener('click', startGame)
document.querySelector('#start-route')!.addEventListener('click', () => {
  if (starting) return
  document.body.dataset.destination = 'street'
  startGame()
})
const params = new URLSearchParams(location.search)
const valid = ['roof','street','stairs','city','helicopter','jet','plane','ash']
if (params.has('mode') && !valid.includes(params.get('mode')!)) {
  // Clear invalid play flags before main reads them after a menu selection.
  history.replaceState(null, '', location.pathname)
  for (const key of [...params.keys()]) params.delete(key)
}
// Explicit play links, recovery and recorded takes go straight to the requested view.
if (
  [
    'skip',
    'mode',
    'safe',
    'take',
    'film',
    'study',
    'bench',
    'controls',
    'trial',
    'angle',
    'wet',
    'pool',
    'target',
    'watch',
    'clean',
  ].some((k) => params.has(k)) || (import.meta.env.DEV && params.has('bossTest'))
) {
  startGame()
} else {
  menu.hidden = false
  document.querySelector<HTMLButtonElement>('#start-route')!.focus({ preventScroll: true })
}

export {}
