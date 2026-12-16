import { input } from './input'
import credits from './CREDITS.md?raw'
import { room, flying } from './world/lobby'
import React, { useState } from 'react'
import { session, useScreen, useZone } from './profile'

export function Controls() {
  const finger = React.useRef({x:0, y:0})
  const mode = useScreen(), zone = useZone(),
    [silenced, setSilenced] = useState(session.muted)
  React.useEffect(() => {
    const sync = () => setSilenced(session.muted)
    window.addEventListener('audioState', sync)
    return () => window.removeEventListener('audioState', sync)
  }, [])
  if (mode !== 'play') return null
  const act = (v: string) => session.action(v)
  function command(v: string) {
    return (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault()
      e.currentTarget.setPointerCapture(e.pointerId)
      act(v)
    }
  }
  const exploring = zone !== 'roof'
  const actions = ['helicopter', 'ash'].includes(session.zone)
    ? [
        ['Up', 'Space'],
        ['Down', 'ShiftLeft'],
        ['Winch', 'KeyF'],
        ['View', 'KeyC'],
        ['Light', 'KeyL'],
      ]
    : ['jet', 'plane'].includes(session.zone)
      ? [
          ['Power +', 'ShiftLeft'],
          ['Power −', 'Space'],
          ['Gear', 'KeyG'],
          ['View', 'KeyC'],
          ['Reset', 'KeyR'],
        ]
      : zone === 'city'
        ? [['Orbit', 'KeyC'], ['Up', 'Space'], ['Down', 'KeyQ']]
        : exploring
          ? [['Enter / Exit', 'KeyF'], ['Horn', 'KeyH'], ['Brake', 'Space'], ['Run / Boost', 'ShiftLeft']]
        : [
            ['Jump', 'Space'],
            ['Dash', 'ShiftLeft'],
            ['Reload', 'KeyR'],
            ['Swap', 'KeyQ'],
            ['Strike', 'KeyF'],
          ]
  return (
    <>
      <div id="toolbar">
        {!session.needsSetup && <button className="howTo" aria-label="Controls" title="Controls · /" onClick={() => session.action('Slash')}>
          <b aria-hidden="true">?</b><span>Controls</span>
        </button>}
        <button
          aria-label={silenced ? 'Unmute' : 'Mute'}
          title="Sound · M"
          onClick={() => {
            act('KeyM')
            setSilenced(session.muted)
          }}
        >
          <svg viewBox="0 0 24 24">
            <path d="M3 9h4l5-4v14l-5-4H3z" />
            <path d={silenced ? 'M16 9l6 6m0-6-6 6' : 'M16 9a5 5 0 0 1 0 6M19 6a9 9 0 0 1 0 12'} />
          </svg>
        </button>
        <button aria-label="Screenshot" title="Screenshot · P" onClick={() => act('KeyP')}>
          <svg viewBox="0 0 24 24">
            <path d="M3 7h5l2-3h4l2 3h5v13H3z" />
            <circle cx="12" cy="13" r="4" />
          </svg>
        </button>
        <button
          aria-label="Pause"
          title="Pause · Esc"
          onClick={() => session.show(session.needsSetup ? 'player' : 'pause')}
        >
          <svg viewBox="0 0 24 24">
            <path d="M8 5v14m8 0V5" strokeWidth="4" />
          </svg>
        </button>
      </div>
      <div id="mobile">
        <div
          id="stick"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            steer(e)
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) steer(e)
          }}
          onLostPointerCapture={(e) => {
            session.stick(0, 0)
            e.currentTarget.style.setProperty('--x', '0px')
            e.currentTarget.style.setProperty('--y', '0px')
          }}
        >
          <span />
        </div>
        {!exploring && (
          <button id="fire" onPointerDown={e => {
            finger.current = {x:e.clientX, y:e.clientY}
            command('Fire')(e)
          }} onPointerMove={e => {
            if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
            session.dragFire(e.clientX - finger.current.x, e.clientY - finger.current.y)
            finger.current = {x:e.clientX, y:e.clientY}
          }} onLostPointerCapture={() => act('Release')}>
            Fire
          </button>
        )}
        <div id="buttons">
          {actions.map(([text, v]) => (
            <button
              key={v}
              data-key={v}
              onPointerDown={command(v)}
              onLostPointerCapture={() => {
                if (exploring) act('up:' + v)
              }}
            >
              {text}
            </button>
          ))}
        </div>
      </div>
    </>
  )
}
function steer(e: React.PointerEvent<HTMLDivElement>) {
  const t = e.currentTarget,
    b = t.getBoundingClientRect()
  const x = (e.clientX - b.left - b.width / 2) / (0.39 * b.width),
    y = (e.clientY - b.top - b.height / 2) / (0.39 * b.height)
  const d = Math.max(1, Math.hypot(x, y))
  session.stick(x / d, y / d)
  t.style.setProperty('--x', (x / d) * b.width * 0.35 + 'px')
  t.style.setProperty('--y', (y / d) * b.height * 0.35 + 'px')
}
function Friends() {
  const [status, refresh] = useState(room.message)
  const [code, setCode] = useState(room.code || '')
  React.useEffect(() => {
    const redraw = () => refresh(room.message)
    window.addEventListener('airspace', redraw)
    return () => window.removeEventListener('airspace', redraw)
  }, [])
  return (
    <section className="friends">
      <small>FLY WITH FRIENDS</small>
      <div className="row">
        {room.code ? (
          <button onClick={() => room.leave()}>Leave room</button>
        ) : (
          <>
            <input
              type="text"
              aria-label="Room code"
              placeholder="Room code"
              value={code}
              maxLength={8}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
            />
            <button onClick={() => room.join(code)}>Join</button>
            <button
              onClick={() => {
                const c = crypto
                  .getRandomValues(new Uint32Array(1))[0]
                  .toString(36)
                  .toUpperCase()
                  .padStart(6, '0')
                  .slice(-6)
                setCode(c)
                room.join(c)
              }}
            >
              Create
            </button>
          </>
        )}
      </div>
      <output>{status}</output>
    </section>
  )
}
function CreditList({ back }: { back: () => void }) {
  const rows = credits
    .split('\n')
    .filter((s) => s.startsWith('| ') && !s.startsWith('| File |'))
    .map((s) =>
      s
        .slice(1, -1)
        .split('|')
        .map((v) => v.trim()),
    )
  return (
    <div className="center panel creditPanel">
      <div className="creditHead">
        <small>MONSOON NIGHT　/　07</small>
        <button onClick={back}>Back</button>
      </div>
      <h1>Credits</h1>
      <div className="sources" tabIndex={0}>
        <h2>Powered by Poly Haven</h2>
        <p>{credits.split('\n')[4]}</p>
        <p>
          Original artwork and engineering for Meghpur. Local prop meshes have been simplified for
          browser rendering.
        </p>
        {['Street materials', 'City props', 'Weather & skies', 'Photo references', 'Traffic & pedestrians', 'Sound recordings'].map((title, i) => (
          <section key={title}>
            <h3>{title}</h3>
            {i === 3 && (
              <p>For lighting and colour studies only. Photographs are excluded from the game.</p>
            )}
            {rows
              .filter(
                ([name]) =>
                  (name.startsWith('reference/')
                    ? 3
                    : name.includes('/sound/') ? 5 : /\/(characters|vehicles)\//.test(name) ? 4 : name.includes('/props/') || name.includes('/district/')
                      ? 1
                      : name.includes('generated') ||
                          name.includes('/env/') ||
                          name.includes('previews/')
                        ? 2
                        : 0) === i,
              )
              .map(([file, ...cells]) => (
                <article key={file}>
                  <strong>{cells[0]}</strong>
                  <div>
                    {cells
                      .slice(1)
                      .filter((c) => !c.startsWith('https:'))
                      .join(' · ')}
                  </div>
                  <small>{file}</small>
                  {cells[4] && <small>{cells[4]}</small>}
                </article>
              ))}
          </section>
        ))}
      </div>
    </div>
  )
}
export function Pause() {
  const [silent, setSilent] = useState(session.muted)
  const [reading, setReading] = useState(false)
  React.useEffect(() => {
    if (!reading) return
    const close = (e: KeyboardEvent) => {
      if (e.code !== 'Escape') return
      e.stopImmediatePropagation()
      setReading(false)
    }
    window.addEventListener('keydown', close, true)
    return () => window.removeEventListener('keydown', close, true)
  }, [reading])
  if (reading) return <CreditList back={() => setReading(false)} />
  return (
    <div className="center panel pause">
      <aside className="gameSettings">
        <div className="gameBrand">
          <svg viewBox="0 0 42 32" aria-hidden="true">
            <path d="M1 29 14 3h6L7 29zm11 0L25 3h6L18 29zm11 0L36 3h5L28 29z" />
          </svg>
          MONSOON NIGHT
        </div>
        <h1>{session.watch ? 'Storm watch' : 'Night paused'}</h1>
        <div className="pilotName">
          <span>{session.profile.name}</span>
          <span>{session.profile.base}</span>
        </div>
        <button className="primary resume" onClick={() => session.resume()}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 3 21 12 6 21Z" />
          </svg>{' '}
          Resume
        </button>
        <nav className="pauseTools">
          <button onClick={() => input.restart()}>Restart</button>
          <button onClick={() => session.show('hands')}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M7 12V5a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v7a7 7 0 0 1-13 4l-4-7a1.7 1.7 0 0 1 3-1l2 3z" />
            </svg>
            Hands-Free Mode
          </button>
          <button onClick={() => session.action('Map')}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m2 6 7-3 6 3 7-3v15l-7 3-6-3-7 3zm7-3v15m6-12v15" />
            </svg>
            Map &amp; missions
          </button>
          <button onClick={() => session.show('controls')}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M9 9a3 3 0 116 0c0 2-3 2-3 4m0 3v.2" />
            </svg>
            Controls
          </button>
          <button onClick={() => session.show('player')}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="7" r="4" />
              <path d="M4 21v-2c0-7 16-7 16 0v2" />
            </svg>
            Your player
          </button>
          <button onClick={() => session.action('KeyB')}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M2 7h5l2-3h6l2 3h5v13H2z" />
              <circle cx="12" cy="13" r="4" />
            </svg>
            Photo &amp; replay · B
          </button>
          <button
            onClick={() => {
              session.travel('roof')
              session.watch = !session.watch
              session.show('play')
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M7 13a4 4 0 010-8 5 5 0 0110 2 3 3 0 010 6zm1 3-2 4m7-4-2 5m7-5-2 4" />
            </svg>
            {session.watch ? 'Return to defense' : 'Watch the storm'}
          </button>
          <button onClick={() => setReading(true)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v.1M12 11v6" />
            </svg>
            Credits
          </button>
        </nav>
        <div className="settings">
          <div className="row">
            <label>
              Graphics
              <select
                aria-label="Graphics"
                defaultValue={session.quality}
                onChange={(e) => session.setQuality(e.target.value)}
              >
                {['Auto', 'High', 'Medium', 'Low'].map((q) => (
                  <option key={q}>{q}</option>
                ))}
              </select>
            </label>
            <label>
              Camera shake
              <input
                aria-label="Camera shake"
                type="range"
                min={0}
                max={1}
                step={0.05}
                defaultValue={session.shake}
                onChange={(e) => {
                  session.action('shake' + e.target.value)
                }}
              />
            </label>
          </div>
          <div className="row">
            <button
              onClick={() => {
                session.mute()
                setSilent(session.muted)
              }}
            >
              {silent ? 'Unmute' : 'Mute'}
            </button>
            <label>Volume
              <input type="range" min="0" max="1" step=".01" defaultValue={session.volume}
                onChange={e => session.setVolume(Number(e.target.value))} />
            </label>
            <label>Music
              <input type="range" min="0" max="1" step=".01" defaultValue={session.music}
                onChange={e => session.setMusic(Number(e.target.value))} />
            </label>
          </div>
          <div className="row">
            <button onClick={() => session.action('KeyP')}>Screenshot</button>
            <label className="row">
              <input
                type="checkbox"
                style={{ width: 17 }}
                defaultChecked={session.fps}
                onChange={(e) => session.action(e.target.checked ? 'fps1' : 'fps0')}
              />{' '}
              FPS
            </label>
          </div>
        </div>
      </aside>
      <main className="travel">
        <header>
          <small>Explore Meghpur</small>
          <h2>Destinations</h2>
        </header>
        <div className="destinations">
          {Object.entries({
            roof: 'Rooftop 7',
            city: 'City survey',
            stairs: 'Roof stairs',
            street: 'Flooded streets',
            helicopter: 'Helicopter',
            jet: 'Varuna jet',
            plane: 'Nimbus plane',
            ash: 'Ash Run',
          }).map(([id, title]) => (
            <button
              aria-label={title}
              key={id}
              onClick={() => session.travel(id)}
              aria-current={session.zone === id ? 'location' : undefined}
            >
              <img alt="" src={'./assets/menu/' + id + '.webp'} />
              {session.zone === id && <i aria-hidden="true">Here</i>}
              <span>{title}</span>
            </button>
          ))}
        </div>
        {flying(session.zone) && <Friends />}
        <div className="tips" hidden={session.zone !== 'roof'}>
          Try Watch the storm to practise walking and looking around without waves.
        </div>
      </main>
    </div>
  )
}
