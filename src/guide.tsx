import React, { useEffect, useState } from 'react'
import { session } from './profile'
import { views } from './views'

type Key = [string, string]
type Page = { title: string; tip: string; keys: Key[] }
const walk: Key[] = [['W', 'Walk forward'], ['S', 'Walk back'], ['A', 'Step left'], ['D', 'Step right']]
const look: Key = ['Mouse', 'Click to capture, then look around']
const swipe: Key = ['Swipe', 'Look around']
const torch: Key = ['L', 'Toggle torch']
const view: Key = ['C', 'Change camera']

function guide(touch: boolean): Page {
  const zone = session.zone
  const { ride, stairs, near, cabin, orbit } = session.controlContext()
  if (views.id) {
    return {
      title: 'Fixed camera',
      tip: 'You are looking through a stationary camera. Return to your player to move normally.',
      keys: [['F' + views.id, 'Return to your player']],
    }
  }
  if (zone === 'street' || zone === 'stairs') {
    if (stairs) {
      return {
        title: 'Roof stairs',
        tip: touch
          ? 'Push the stick up and keep holding it until you reach the street.'
          : 'Hold W all the way down. The player turns at each landing for you.',
        keys: touch
          ? [['Stick ↑', 'Go downstairs'], ['Stick ↓', 'Go upstairs']]
          : [['W', 'Go downstairs'], ['S', 'Go upstairs'], torch],
      }
    }
    const vehicles = ['', 'rescue car', 'auto-rickshaw', 'rescue boat']
    const title = ride ? vehicles[ride] : 'Flooded streets'
    if (ride) {
      return {
        title: title.charAt(0).toUpperCase() + title.slice(1),
        tip: (touch ? 'Tilt the stick to steer. Hold Brake to stop.' : 'Steer with A/D while moving. Hold Space to stop.') +
          ' Five minutes from boarding. Switch to the boat at Market quay to cross the eastern flood.',
        keys: touch
          ? [
            ['Stick ↑', 'Go forward'],
            ['Stick ↓', 'Reverse'],
            ['Stick ← →', 'Steer'],
            ['Run / Boost', 'Go much faster'],
            ['Brake', 'Slow down'],
            ['Horn', 'Honk'],
            ['Enter / Exit', 'Get out'],
            swipe,
          ]
          : [
            ['W', 'Go forward'],
            ['S', 'Reverse'],
            ['A', 'Steer left'],
            ['D', 'Steer right'],
            ['Shift', 'Boost'],
            ['Space', 'Brake'],
            ['H', 'Horn'],
            ['F', 'Get out'], torch,
            look,
          ],
      }
    }
    return {
      title,
      tip: near >= 0
        ? (touch ? 'Tap Enter / Exit' : 'Press F once') + ' to get into the ' + vehicles[near + 1] +
          '. ' + (touch ? 'Push the stick up to drive.' : 'Then hold W to drive.')
        : 'Walk next to a parked car, auto or boat. Look for the prompt at the bottom of the screen.',
      keys: touch
        ? [['Stick', 'Walk in any direction'], ['Run / Boost', 'Run'], ['Enter / Exit', 'Get in or out'], swipe]
        : [...walk, ['F', 'Get in or out'], look, torch, ['Shift', 'Run']],
    }
  }
  if (zone === 'helicopter' || zone === 'ash') {
    const ash = zone === 'ash'
    const keys: Key[] = touch
      ? [
        ['Up', 'Climb'],
        ['Down', 'Descend'],
        ['Stick ↑ ↓', 'Fly forward or back'],
        ['Stick ← →', 'Turn left or right'],
        ['Winch', 'Lower or raise the cable'],
        ['View', 'Change camera'],
        ['Light', 'Toggle the lamp'],
        swipe,
      ]
      : [
        ['Space', 'Climb'],
        ['Shift', 'Descend'],
        ['W', 'Fly forward'],
        ['S', 'Fly back'],
        ['A', 'Turn left'],
        ['D', 'Turn right'],
        ['Q', 'Slide left'],
        ['E', 'Slide right'],
        ['F', 'Lower or raise the cable'],
        view,
        ['L', 'Toggle the lamp'],
        ['H', 'Centre the camera'],
      ]
    if (ash && !touch) keys.push(['R', 'Restart Ash Run'])
    return {
      title: ash ? 'Ash Run' : 'Helicopter rescue',
      tip: (ash
        ? 'Rescue five groups in 210 seconds. Eight seconds above 900 °C cuts the engine. Climb and move away from the crater to cool. '
        : 'Hold ' + (touch ? 'Up' : 'Space') +
          ' to rise. Turn toward L (left) or R (right) until the angle is near 0°. ') +
        'Hover low over the target, below 28 m. ' + (touch ? 'Tap Winch' : 'Press F once') +
        ' when in range and wait for the lift.',
      keys,
    }
  }
  if (zone === 'jet' || zone === 'plane') {
    return {
      title: cabin ? 'Inside the cabin' : zone === 'jet' ? 'Varuna jet' : 'Nimbus plane',
      tip: cabin
        ? (touch
          ? 'Move the stick up or down to walk. Tap View to return outside.'
          : 'Walk along the aisle with W and S. Press C to leave the cabin.')
        : 'A crash costs 15 seconds. Each missed ring costs 5 seconds. Takeoff is automatic. ' +
          (touch
            ? 'Wait until airborne, then pull the stick down gently to climb.'
            : 'Wait until airborne. Tap S to raise the nose. W, A, S or D switches to manual flight.'),
      keys: touch
        ? [
          [cabin ? 'Stick ↑ ↓' : 'Stick ↓ ↑', cabin ? 'Walk the aisle' : 'Nose up or down'],
          ['Stick ← →', 'Bank left or right'],
          ['Power +', 'Add power'],
          ['Power −', 'Reduce power'],
          ['View', 'Change camera'],
          ['Gear', 'Toggle landing gear'],
          ['Reset', 'Restart flight'],
        ]
        : [
          ...(cabin
            ? walk.slice(0, 2)
            : [['S', 'Nose up'], ['W', 'Nose down'], ['A', 'Bank left'], ['D', 'Bank right']] as Key[]),
          ['Shift', 'Add power'],
          ['Space', 'Reduce power'],
          view,
          ['G', 'Toggle landing gear'],
          ['R', 'Restart flight'],
        ],
    }
  }
  if (zone === 'city') {
    return {
      title: 'City survey',
      tip: orbit
        ? (touch
          ? 'Move the stick to leave orbit. Swipe to look around.'
          : 'The camera circles the city automatically. Hold W to fly forward from here.')
        : 'Look in the direction you want to travel. ' + (touch ? 'Tap Orbit' : 'Press C') +
          ' to return to the automatic tour.',
      keys: touch
        ? [
          ['Orbit', 'Switch tour or manual'],
          ['Stick', 'Move'],
          ['Up', 'Climb'],
          ['Down', 'Descend'],
          swipe,
        ]
        : [
          ['C', 'Switch tour or manual'],
          look,
          ['W', 'Go forward'],
          ['S', 'Go back'],
          ['A', 'Slide left'],
          ['D', 'Slide right'],
          ['Space', 'Climb'],
          ['Q', 'Descend'],
          ['Shift', 'Speed up'],
        ],
    }
  }
  const keys: Key[] = touch
    ? [['Stick', 'Walk in any direction'], swipe, ['Jump', 'Jump'], ['Dash', 'Move quickly']]
    : [...walk, look, torch, ['Space', 'Jump'], ['Shift', 'Dash']]
  if (!session.watch) {
    keys.push(
      ...(touch
        ? [['Fire', 'Hold to fire, slide to aim'], ['Reload', 'Reload'], ['Swap', 'Switch equipment'], [
          'Strike',
          'Call air support',
        ]]
        : [['Click', 'Hold to fire'], ['R', 'Reload'], ['Q / Wheel', 'Cycle equipment'], ['1 / 2 / 3', 'Rifle, shotgun, flare'], [
          'F',
          'Call air support',
        ]]) as Key[],
    )
  }
  return {
    title: session.watch ? 'Storm watch' : 'Rooftop 7',
    tip:
      (touch
        ? 'Drag the left stick to walk. Swipe on the open view to turn.'
        : 'Hold W to walk forward. Click inside the game, then move the mouse to turn. ') +
      (session.watch
        ? ' Practise here without waves.'
        : ' Open the pause menu to choose a destination or try Watch the storm for practice.'),
    keys,
  }
}

function keyName(code: string) {
  if (code === 'ShiftLeft') return 'Left Shift'
  if (code === 'ShiftRight') return 'Right Shift'
  return code.replace(/^Key/, '')
}

export function Guide() {
  const [touch, setTouch] = useState(() => matchMedia('(pointer: coarse), (max-width: 740px)').matches)
  const [held, setHeld] = useState<string[]>([])
  const panel = React.useRef<HTMLElement>(null)
  useEffect(() => {
    panel.current?.focus()
    const press = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.code === 'Space') e.preventDefault()
      const name = keyName(e.code)
      setHeld((keys) => [...keys, name])
    }
    const release = (e: KeyboardEvent) => setHeld((keys) => keys.filter((k) => k !== keyName(e.code)))
    const clear = () => setHeld([])
    window.addEventListener('keydown', press)
    window.addEventListener('keyup', release)
    window.addEventListener('blur', clear)
    return () => {
      window.removeEventListener('keydown', press)
      window.removeEventListener('keyup', release)
      window.removeEventListener('blur', clear)
    }
  }, [])
  const page = guide(touch)
  page.keys.push(touch ? ['Map', 'Open the mission map'] : ['Tab', 'Map and missions'])
  return (
    <section
      ref={panel}
      tabIndex={-1}
      className='panel center guide'
      role='dialog'
      aria-modal='true'
      aria-labelledby='guide-title'
      aria-describedby='guide-tip'
    >
      <header>
        <div>
          <small>Paused　/　Controls</small>
          <h1 id='guide-title'>{page.title}</h1>
        </div>
        {!views.id && (
          <div className='guideTabs'>
            {['Keyboard', 'Touch'].map((label, i) => (
              <button
                key={label}
                aria-pressed={touch === (i === 1)}
                onClick={() => setTouch(i === 1)}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </header>
      <p id='guide-tip' className='guideTip'>{page.tip}</p>
      {!touch && (
        <p className='guideTrial'>Try a key to light it up while paused. Press Esc to resume.</p>
      )}
      <div className='guideKeys'>
        {page.keys.map(([key, text]) => (
          <div
            key={key}
            className={held.includes(key) || (key === 'Shift' && held.some((k) => k.endsWith('Shift')))
              ? 'pressed'
              : ''}
          >
            <kbd>{key}</kbd>
            <span>{text}</span>
          </div>
        ))}
      </div>
      <footer>
        <button onClick={() => session.show('pause')}>Pause menu</button>
        {!views.id && <button onClick={() => session.show('hands')}>Hands-Free Mode</button>}
        <button className='primary' onClick={() => session.show('play')}>Resume</button>
      </footer>
    </section>
  )
}
