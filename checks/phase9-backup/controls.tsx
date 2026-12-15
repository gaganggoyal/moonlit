import React, { useState } from 'react'
import { session, useScreen } from './profile'

export function Controls() {
  const mode = useScreen(),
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
  const actions = [
    ['Jump', 'Space'],
    ['Dash', 'ShiftLeft'],
    ['Reload', 'KeyR'],
    ['Swap', 'KeyQ'],
    ['Strike', 'KeyF'],
  ]
  return (
    <>
      <div id="toolbar">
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
        <button id="fire" onPointerDown={command('Fire')} onLostPointerCapture={() => act('Release')}>
          Fire
        </button>
        <div id="buttons">
          {actions.map(([text, v]) => (
            <button key={v} onPointerDown={command(v)}>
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
export function Pause() {
  const [silent, setSilent] = useState(session.muted)
  return (
    <div className="center panel pause">
      <small>
        {session.profile.base}　 /　 {session.profile.name}
      </small>
      <h1>{session.watch ? 'Watch the storm' : 'Night paused'}</h1>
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
      <div className="tips">
        WASD move · Mouse aim · Click fire · R reload · Q swap · F air strike · Shift dash · Space jump ·
        M mute · P screenshot
      </div>
      <button onClick={() => session.show('player')}>Your player</button>
      <button
        onClick={() => {
          session.watch = !session.watch
          session.show('play')
        }}
      >
        {session.watch ? 'Return to defense' : 'Watch the storm'}
      </button>
      <button className="primary" onClick={() => session.show('play')}>
        Resume
      </button>
    </div>
  )
}
