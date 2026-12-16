import { temporary } from './files'
import { Guide } from './guide'
import { Pause } from './controls'
import { input } from './input'
import React, { useState, useSyncExternalStore } from 'react'
const params = new URLSearchParams(location.search)
export function read(key: string, alt = '') {
  try {
    return localStorage.getItem('mn.' + key) ?? alt
  } catch {
    return alt
  }
}
export function store(key: string, data: string) {
  try {
    localStorage.setItem('mn.' + key, data)
  } catch {
    temporary('Storage unavailable · session only')
  }
}
export const kits = [
  ['Blue squall', '#1056ce', '#ff8416'],
  ['Grove gold', '#08774c', '#ffd74b'],
  ['Monsoon black', '#101927', '#32ffd6'],
  ['Rain jacket', '#e67a18', '#ffde74'],
  ['Rescue suit', '#d83920', '#eff7f7'],
  ['Guard uniform', '#43586a', '#9eb5c9'],
  ['Orchid dusk', '#782ec7', '#ff638e'],
  ['Sunrise XI', '#f75414', '#ffdd5b'],
]
export const tones = ['#532f21', '#855035', '#b7784d', '#d69767', '#f2bd8e', '#ffd5b2']
const defaults = {
  name: 'Asha',
  call: 'Kite 7',
  base: 'Rooftop 7',
  kit: 3,
  number: 7,
  tone: 2,
  hair: 0,
  head: 0,
  accent: '#48ecff',
}
export type Profile = typeof defaults
export function unlocked(i: number) {
  return i < 6 || Number(read('survived', '0')) >= (i === 6 ? 3 : 6)
}
// No real name contains these, so they are caught anywhere in a word.
const anywhere =
  'fuck|bitch|bastard|asshole|arsehole|wanker|pussy|whore|faggot|nigger|nigga|' +
  'chutiya|chutia|bhenchod|behenchod|benchod|bhosd|madarchod|maderchod'
// Real names do contain these (Harshit, Fukuda, Dickson, Peacock, Slutsky), so only
// the word by itself counts, with the endings people add to it. Randi and Lund are
// names elsewhere, but here everybody reads them as Hindi swear words.
const alone =
  '(bull|dog|dip|holy|horse|oh)?shit(s|y|ty|ter|bag|face|head|hole)?|fuk(er|ing|off)?|dick(s|face|head)?|' +
  'cock(s|head|sucker)?|cunt(s|face)?|prick(s)?|slut(s|ty)?|wank|ashole|rape|rapist|' +
  'gandu|gaand|harami|randi|lund|lawda|lavda|bhadwa|bhadwe|bsdk'
// Letters may be stretched, as in "fuuuck". A double letter has to stay double, so
// Niger is a country and not a slur.
const stretch = (list: string) =>
  list.replace(/([a-z])\1|[a-z]/g, (m, twin) => (twin ? twin + '{2,}' : m + '+'))
const inside = new RegExp(stretch(anywhere) + '|चूतिया|मादरचोद|बहनचोद')
// Rappe is a surname.
const whole = new RegExp('^(?!rappe$)(' + stretch(anywhere + '|' + alone) + ')$')
// Split up, as in "sh it". Only the strongest words, since Gan Du and Fu Kin are names.
const split = new RegExp('^(' + stretch(anywhere + '|shit|dick|cunt') + ')$')
export function filter(s: string) {
  // Look at the name as typed and as it will be saved, since saving drops symbols.
  return [s, clean(s)].some((name) => {
    const text = name
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/0/g, 'o')
      .replace(/[1!]/g, 'i')
      .replace(/3/g, 'e')
      .replace(/[4@]/g, 'a')
      .replace(/[5$]/g, 's')
      .replace(/[^a-z\u0900-\u097f]+/gu, ' ')
      // "f u c k" is one word with gaps in it.
      .replace(/\b([a-z]) (?=[a-z]\b)/g, '$1')
      .trim()
    return text.split(' ').some((word) => inside.test(word) || whole.test(word)) ||
      split.test(text.replace(/ /g, ''))
  })
}
export function clean(s: string) {
  return s
    .normalize('NFC')
    .replace(/[^\p{L}\p{M}\p{N} .’'_-]/gu, '')
    .trim()
    .slice(0, 16)
}
function restore() {
  try {
    const p = { ...defaults, ...JSON.parse(read('profile', '{}')) }
    for (const k of ['name', 'base', 'call'] as const) {
      p[k] = clean(p[k])
      if (!p[k] || filter(p[k])) p[k] = defaults[k]
    }
    for (const [k, n] of Object.entries({ kit: 7, number: 99, tone: 5, hair: 2, head: 2 }))
      if (!Number.isInteger(p[k]) || p[k] < 0 || p[k] > n) return defaults
    if (!unlocked(p.kit)) p.kit = 3
    if (!/^#[0-9a-f]{6}$/i.test(p.accent)) p.accent = defaults.accent
    return p as Profile
  } catch {
    return defaults
  }
}
export type Screen = 'result' | 'hands' | 'play' | 'map' | 'player' | 'pause' | 'controls' | 'perk' | 'won' | 'lost'
const subs = new Set<() => void>()
export const session = {
  zone: 'roof',
  returnTo: 'play' as Screen,
  cargo: () => {},
  result: { title: '', seconds: 0, best: 0, won: false },
  finish(title: string, seconds: number, won: boolean, category?: string) {
    const key = "time." + (category ?? this.zone)
    let best = Number(read(key))
    if (won && (!best || seconds < best)) {
      best = seconds
      store(key, String(seconds))
    }
    this.result = { title, seconds, best, won }
    this.show(this.zone === 'roof' ? won ? 'won' : 'lost' : 'result')
  },
  resume: () => {},
  canWinch: () => false as boolean,
  controlContext: () => ({ride: 0, stairs: false, near: -1, cabin: false, orbit: true}),
  travel: (mode: string) => {},
  profile: restore(),
  needsSetup:
    !read('profile') &&
    !['mode', 'skip', 'wet', 'pool', 'watch', 'target', 'clean', 'bench'].some((k) => params.has(k)),
  action: (name: string) => {},
  dragFire: (_dx: number, _dy: number) => {},
  stick: (x: number, y: number) => {},
  quality: 'Auto',
  active: 'High',
  fps: read('fps') === '1',
  setQuality: (v: string) => {},
  volume: Math.min(1, Math.max(0, Number(read('volume','1')) || 0)),
  setVolume: (_value: number) => {},
  music: Math.min(1, Math.max(0, Number(read('music', '0.7')) || 0)),
  setMusic: (_value: number) => {},
  reflect: false,
  muted: read('muted') === '1',
  mute: () => {},
  syncAudio: () => {},
  sharePresence: () => {},
  shake: Number(read('shake', '0.65')),
  choose: (i: number) => {},
  endless: () => {},
  screen: 'play' as Screen,
  watch: params.has('watch'),
  score: 0,
  wave: 1,
  show(s: Screen) {
    if (s === 'map') this.returnTo = ['result','won','lost'].includes(this.screen) ? this.screen : 'play'
    this.screen = s
    this.syncAudio()
    this.sharePresence()
    if (s !== 'play' && document.pointerLockElement) document.exitPointerLock()
    document.body.dataset.screen = s
    subs.forEach((cb) => cb())
  },
}
function subscribe(fn: () => void) {
  subs.add(fn)
  return () => { subs.delete(fn) }
}
export function useZone() {
  return useSyncExternalStore(subscribe, () => session.zone)
}
export function useScreen() {
  return useSyncExternalStore(subscribe, () => session.screen)
}
const fields = [
  ['name', 'Player name', ['Asha', 'Storm Das', 'Neel', 'Chai Champ', 'Rumi', 'Zoya', 'Veer']],
  ['call', 'Helicopter callsign', ['Kite 7', 'Nimbus', 'Falcon 9', 'Chakra', 'Blue Jay', 'Cloud 11']],
  [
    'base',
    'Rooftop base',
    ['Cloud Court', 'Rooftop 7', 'Baarish Club', 'Jal Mahal', 'East Ghat', 'Sky Chai'],
  ],
] as const
export function Editor() {
  const [number, setNumber] = useState(String(session.profile.number))
  const [original] = useState(session.profile)
  const cancel = () => {
    session.profile = original
    session.show('pause')
  }
  const [draft, setDraft] = useState(session.profile),
    [error, setError] = useState('')
  const change = (v: Partial<Profile>) => {
    const next = { ...draft, ...v }
    const bad = fields.find(([k]) => filter(next[k]) || !clean(next[k]))
    setError(bad ? 'Choose another ' + bad[1].toLowerCase() + '.' : '')
    setDraft(next)
    session.profile = { ...next, name: filter(next.name) ? '' : clean(next.name) }
  }
  function save() {
    if (error) return
    const p = session.profile
    p.call = clean(p.call)
    p.base = clean(p.base)
    const label = document.getElementById('baseLabel')
    if (label) label.textContent = p.base.toUpperCase() + '   /   ' + p.name.toUpperCase()
    store('profile', JSON.stringify(p))
    session.needsSetup = false
    if (document.body.dataset.destination === 'street') {
      delete document.body.dataset.destination
      session.travel('street')
    } else session.show('play')
  }
  return (
    <form
      id="editor"
      className="panel"
      onSubmit={(e) => {
        e.preventDefault()
        save()
      }}
    >
      <header>
        <small>Monsoon Night　 /　 Crew 07</small>
        <h1>Your player</h1>
      </header>
      <div className="scroll">
        {fields.map(([k, label, values]) => (
          <label key={k}>
            {label}
            <span className="row">
              <input
                id={k}
                maxLength={16}
                value={draft[k]}
                autoComplete="off"
                onChange={(e) => change({ [k]: e.target.value.slice(0, 16) })}
              />
              <button
                type="button"
                onClick={() => {
                  const choices = values.filter((v) => v !== draft[k])
                  change({ [k]: choices[Math.floor(Math.random() * choices.length)] })
                }}
              >
                Random
              </button>
            </span>
          </label>
        ))}
        <div className="row uniform">
          <label>
            Number
            <input
              id="number"
              inputMode="numeric"
              value={number}
              onBlur={() => setNumber(String(draft.number))}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 2)
                setNumber(digits)
                change({ number: Number(digits) })
              }}
            />
          </label>
          <label>
            Kit
            <select id="kit" value={draft.kit} onChange={(e) => change({ kit: +e.target.value })}>
              {kits.map(([name], i) => (
                <option key={i} value={i} disabled={!unlocked(i)}>
                  {name}
                  {unlocked(i) ? '' : ' · Survive wave ' + (i === 6 ? 3 : 6)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="kitColours">
          {kits.map(([title, base, trim], i) => (
            <button
              aria-label={title}
              type="button"
              key={title}
              disabled={!unlocked(i)}
              title={title + (unlocked(i) ? '' : ' · Survive wave ' + (i === 6 ? 3 : 6))}
              aria-pressed={i === draft.kit}
              onClick={() => change({ kit: i })}
              style={{ '--base': base, '--trim': trim } as React.CSSProperties}
            >
              <svg aria-hidden="true" viewBox="0 0 32 32">
                <path fill="var(--base)" d="M10 3 2 8l3 8 4-2v15h14V14l4 2 3-8-8-5q-6 7-12 0Z" />
                <path fill="var(--trim)" d="m2 8 8-5 2 2-9 6zm28 0-8-5-2 2 9 6zM9 23h14v3H9z" />
              </svg>
            </button>
          ))}
        </div>
        <div className="row">
          {(['hair', 'head'] as const).map((k) => (
            <label key={k}>
              {k === 'hair' ? 'Hair' : 'Headwear'}
              <select id={k} value={draft[k]} onChange={(e) => change({ [k]: +e.target.value })}>
                {(k === 'hair' ? ['Short', 'Curls', 'Bun'] : ['None', 'Cap', 'Helmet']).map((s, i) => (
                  <option key={s} value={i}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
        <div className="row">
          <label>
            Skin tone
            <span className="row tones">
              {tones.map((c, i) => (
                <button
                  key={i}
                  aria-label={'Skin tone ' + (i + 1)}
                  aria-pressed={i === draft.tone}
                  type="button"
                  style={{ background: c }}
                  onClick={() => change({ tone: i })}
                />
              ))}
            </span>
          </label>
          <label>
            Accent
            <input
              id="accent"
              type="color"
              value={draft.accent}
              onChange={(e) => change({ accent: e.target.value })}
            />
          </label>
        </div>
      </div>
      {error && <div role="alert">{error}</div>}
      {!session.needsSetup && <button type="button" id="cancel-player" onClick={cancel}>Cancel</button>}
      <button disabled={!!error} className="primary">
        {session.needsSetup ? (document.body.dataset.destination === 'street' ? 'Start street mission' : 'Start night') : 'Save & resume'}
      </button>
    </form>
  )
}
const missions = ['roof', 'street', 'helicopter', 'jet', 'plane', 'ash']
const missionNames = ['Rooftop 7', 'Street rescue', 'Helicopter rescue', 'Varuna jet', 'Nimbus plane', 'Ash Run']
function Results() {
  const { title, seconds, best, won } = session.result
  const zone = session.zone === 'stairs' ? 'street' : session.zone
  const index = missions.indexOf(zone), next = (index + 1) % missions.length
  const time = (v: number) => Math.floor(v / 60) + ':' + (Math.floor(v * 10) % 600 / 10).toFixed(1).padStart(4,'0')
  return <section className="panel center results" role="dialog" aria-label="Mission results">
    <small>{missionNames[index]}　/　{won ? 'Complete' : 'Run ended'}</small>
    <h1>{title || 'The roof fell'}</h1>
    <div className="times">
      <div><small>Your time</small>{time(seconds)}</div>
      <div><small>Best time</small>{best ? time(best) : '—'}</div>
    </div>
    {zone === 'roof' && <div>Wave {session.wave} · {session.score} pts · Best {read('best', '0')}</div>}
    {zone === 'roof' && won && <button onClick={() => session.endless()}>Continue endless</button>}
    {zone === 'helicopter' && title === 'Survivor safe' &&
      <button onClick={() => session.cargo()}>Continue to cargo</button>}
    <button className="primary" onClick={() => input.restart()}>{zone === 'roof' ? 'New night' : 'Retry'}</button>
    <button onClick={() => {
      session.watch = false
      session.travel(missions[next])
      if (!next) input.restart()
    }}>Next · {missionNames[next]}</button>
    <button onClick={() => session.show('map')}>Map</button>
  </section>
}
export function Panels() {
  const mode = useScreen()
  if (mode === 'player') return <Editor />
  if (mode === 'result' || mode === 'won' || mode === 'lost') return <Results />
  if (mode === 'perk')
    return (
      <div className="panel center">
        <small>WAVE {session.wave - 1} SURVIVED</small>
        <h1>Choose a perk</h1>
        {[4, 7].includes(session.wave) && (
          <div>New jersey unlocked · {kits[session.wave === 4 ? 6 : 7][0]}</div>
        )}
        {[
          'Second wind · +30 max HP and heal',
          'Heavy hitter · +50% base damage',
          'Quick hands · 32% faster reloads',
          ...(session.wave > 10 ? [
            'Second chance · Heal 1 HP per kill',
            'Reinforced · Take 1 less damage per hit',
            'Hot streak · Keep combos for 2 more seconds',
          ] : []),
        ].map((v, i) => (
          <button key={v} onClick={() => session.choose(i)}>
            {v}
          </button>
        ))}
      </div>
    )
  if (mode === 'controls') return <Guide />
  if (mode === 'pause') return <Pause />
  return null
}
