import * as T from 'three'
import { read, session } from './profile'
import { views } from './views'
import { params } from './motion'
import type { Night } from './night'
import type { World } from './world'
import { stops, streetSteps } from './world/delivery'
import { paintMap, type Task } from './routeMap'

const touch = matchMedia('(pointer: coarse), (max-width: 740px)')
type Supplies = { landed: boolean; supply: T.Group }
function objective(n: Night, air: Supplies, w?: World): Task {
  const mobile = touch.matches
  const zone = session.zone
  if (!w || zone === 'roof') {
    const cleared = n.spawned - n.foes.length
    const watch = session.watch
    return {
      player: n.move.pos,
      yaw: n.move.yaw,
      label: watch ? 'Practice' : n.endless ? 'Endless defense' : 'Rooftop defense',
      title: watch
        ? 'Explore the roof'
        : n.dawn
        ? 'Roof secured'
        : n.bossHP
        ? 'Defeat the mutant'
        : 'Survive wave ' + n.wave,
      hint: watch
        ? 'Open Map for missions'
        : air.landed
        ? 'Gold marker · supplies'
        : cleared + ' / ' + n.total + ' zombies cleared',
      brief: watch
        ? 'You are in storm watch. Choose a mission below to leave practice.'
        : 'Red dots show zombies. Clear every zombie to advance. ' +
          (n.endless ? 'Survive as many waves as you can.' : 'Survive 10 waves to reach dawn.') +
          ' Walk to a green supply crate when it lands to refill health and supplies.',
      goal: !watch && air.landed ? air.supply.position : undefined,
      place: 'Supplies',
    }
  }
  if (zone === 'street' || zone === 'stairs') {
    const s = w.street, i = s.delivery.stage
    const stop = stops[i]
    const forward = mobile ? 'Stick up' : 'Hold W'
    const board = mobile ? 'Tap Enter / Exit' : 'Press F'
    const near = s.closest()
    const vehicle = stop && s.vehicles[stop.ride - 1].root.position
    const aboard = stop && s.ride === stop.ride
    const recover = stop && !aboard && !stop.board
    const next = stop && (recover || stop.board ? {x:vehicle.x, y:1.15, z:vehicle.z} : stop)
    const clock = s.delivery.remaining
    return {
      player: s.p,
      yaw: s.heading,
      goal: s.tiers ? { x: 21, y: 1.4, z: 6 } : next,
      place: s.tiers ? 'Street' : recover ? stop.ride === 1 ? 'Rescue car' : 'Rescue boat' : stop?.name,
      label: s.tiers ? 'Roof stairs' : !stop ? 'Mission complete' :
        'Rescue ' + (i + 1) + '/' + stops.length + ' · ' + Math.floor(clock/60) + ':' + String(clock%60).padStart(2,'0'),
      title: s.tiers ? 'Reach the street' : stop?.step ?? 'Evacuees ashore',
      hint: s.tiers ? forward + ' to descend' : !stop ? 'Shelter reached' :
        !aboard ? s.deep ? 'Take the boat back west first' : s.ride ? board + ' to exit' : near + 1 === stop.ride ? board + ' to board' :
          'Walk to the marked ' + (stop.ride === 3 ? 'boat' : 'car') :
          i === 8 ? 'Head east along the cross street' : 'Follow the gold marker',
      brief: !stop ? 'Deliveries completed on this device · ' + read('deliveries', '1')
        : 'Five minutes from boarding. Brake at corners and steer through the rings. Leave the car at Market quay, board the boat and head east through deep water.',
    }
  }
  if (zone === 'jet' || zone === 'plane') {
    const f = w.flight!, goal = f.rings[f.index]?.position
    return {
      player: f.p,
      yaw: f.yaw,
      goal,
      place: 'Ring ' + (f.index + 1),
      label: 'Flight course · ' + f.passed + ' / 12',
      title: goal ? 'Reach ring ' + (f.index + 1) : 'Course finished',
      hint: goal
        ? 'Target altitude ' + Math.round(goal.y) + ' m'
        : mobile
        ? 'Tap Reset to retry'
        : 'R to retry',
      brief:
        'Crashes cost 15 seconds. Missed rings add 5 seconds. Follow the gold rings over the mountains. Fly through their centres to score. A missed ring moves the target to the next one.',
    }
  }
  if (zone === 'city') {
    return {
      player: w.camera.position,
      yaw: w.yaw,
      label: 'City survey',
      title: w.auto ? 'Tour Meghpur' : 'Free flight',
      hint: mobile ? 'Tap Orbit to switch views' : 'C · Switch orbit / free',
      brief:
        'This is a free camera tour. Choose Street rescue for a delivery route or Helicopter for a winch rescue.',
    }
  }
  const h = w.heli, ash = zone === 'ash' ? w.ash : undefined
  const winch = mobile ? 'Tap Winch' : 'Press F'
  const high = h.p.y - h.rescue.position.y > 28
  const title = ash?.status ||
    (h.carrying
      ? 'Lifting to safety'
      : h.rescued
      ? (h.crate ? 'Cargo secured' : 'Survivor safe')
      : h.crate
      ? 'Recover the cargo'
      : ash
      ? 'Rescue group ' + (ash.rescues + 1)
      : 'Rescue the survivor')
  return {
    player: h.p,
    yaw: h.heading,
    goal: h.rescued || ash?.status ? undefined : h.rescue.position,
    label: ash ? 'Ash Run · ' + ash.rescues + ' / 5' : 'Raft rescue',
    title,
    place: ash ? 'Evacuation' : h.crate ? 'Cargo' : 'Raft',
    hint: ash?.status
      ? (mobile ? 'Open Map to retry' : 'Press R to retry')
      : h.rescued
      ? (h.crate ? 'Mission complete' : winch + ' for cargo')
      : h.carrying
      ? 'Hold position'
      : h.nearest < 4.5
      ? (high ? 'Descend below 28 m' : h.winching ? 'Hold position' : winch + ' to winch')
      : h.p.y < 4
      ? (mobile ? 'Tap Up to take off' : 'Space to take off')
      : 'Fly to the gold marker',
    brief: (ash ? 'Lift five groups before time runs out. ' : 'Find the survivor on the raft. ') +
      'Hover within 4.5 m of the marker, less than 28 m above it. Lower the winch and hold position until the pickup finishes.',
  }
}

export function navigation(night: Night, air: Supplies) {
  const root = document.createElement('div')
  root.id = 'navigation'
  root.hidden = true
  root.innerHTML = `
    <section id="mission-card" aria-label="Mission map">
      <div class="map-frame">
        <canvas aria-label="North-up map with your position and current objective"></canvas>
        <button id="enlarge-map" aria-label="Open map and missions" aria-keyshortcuts="Tab">Map <kbd>Tab</kbd> <span>↗</span></button>
      </div>
      <div class="mission-copy">
        <small id="mission-label"></small>
        <strong id="mission-title"></strong>
        <span id="mission-hint"></span>
        <div id="briefing">
          <p id="mission-brief"></p>
          <ol id="route-list"></ol>
          <div id="map-legend">
            <span>▲ You</span><span id="key-goal">◆ Destination</span><span id="key-foe">● Zombies</span>
          </div>
          <button id="resume-map">Resume</button>
          <button id="play-street">Start street rescue</button>
          <button id="play-rescue">Helicopter rescue</button>
          <button id="play-roof">Rooftop defense</button>
          <button id="retry-map">Retry mission</button>
        </div>
      </div>
    </section>
    <div id="waypoint"><span></span><i></i></div>`
  document.body.append(root)
  const el = (id: string) => root.querySelector<HTMLElement>('#' + id)!
  const map = root.querySelector('canvas')!
  const title = el('mission-title'), hint = el('mission-hint'), label = el('mission-label')
  const pin = el('waypoint'), pinLabel = pin.querySelector('span')!, card = el('mission-card')
  const resume = el('resume-map')
  const list = el('route-list')
  const steps = streetSteps.map((s, i) => {
    const item = document.createElement('li')
    item.textContent = s + ' · ' + stops[i].name
    list.append(item)
    return item
  })
  card.onkeydown = (e) => {
    if (session.screen !== 'map' || !['ArrowUp', 'ArrowDown'].includes(e.code)) return
    e.preventDefault()
    const actions = Array.from(card.querySelectorAll<HTMLButtonElement>('#briefing button:not([hidden])'))
    const current = actions.indexOf(document.activeElement as HTMLButtonElement)
    const direction = e.code === 'ArrowUp' ? -1 : 1
    actions[(current + direction + actions.length) % actions.length].focus()
  }
  const close = () => session.action('Map')
  resume.onclick = close
  el('enlarge-map').onclick = close
  card.onclick = (e) => {
    if (session.screen === 'play' && !(e.target as Element).closest('button')) session.action('Map')
  }
  el('play-street').onclick = () => session.travel('street')
  el('play-rescue').onclick = () => session.travel('helicopter')
  el('play-roof').onclick = () => {
    session.watch = false
    session.travel('roof')
  }
  el('retry-map').onclick = () => session.travel(session.zone)
  const projected = new T.Vector3()
  let cardRight = 0, cardBottom = 0
  function waypoint(task: Task, cam: T.PerspectiveCamera, large: boolean) {
    const g = task.goal
    pin.hidden = large || !g
    if (!g || large) return
    const dx = g.x - task.player.x, dz = g.z - task.player.z
    const distance = Math.round(Math.hypot(dx, dz))
    projected.set(g.x, g.y + .65, g.z).applyMatrix4(cam.matrixWorldInverse)
    const behind = projected.z >= 0
    if (!behind) projected.applyMatrix4(cam.projectionMatrix)
    const side = behind
      ? (projected.x < 0 ? -1 : 1)
      : projected.x < -.8
      ? -1
      : projected.x > .8
      ? 1
      : 0
    const edge = Math.min(.30, 92 / innerWidth)
    let u = side ? side < 0 ? edge : 1 - edge : T.MathUtils.clamp(.5 + .5 * projected.x, edge, 1 - edge)
    // On a narrow screen the target can project behind the mission panel.
    const short = touch.matches && innerHeight < 551 && innerWidth > innerHeight
    if (short) {
      const right = session.zone === 'ash' ? .63 : 1 - edge
      u = T.MathUtils.clamp(u, (cardRight + 85) / innerWidth, right)
    }
    const safeY = short ? .44 : innerWidth * u < cardRight + 83 ? (cardBottom + 51) / innerHeight : .24
    const v = T.MathUtils.clamp(side ? .48 : .5 - .5 * projected.y, Math.min(safeY, .65), short ? .65 : touch.matches ? .64 : .78)
    pin.style.left = (100 * u) + '%'
    pin.style.top = (100 * v) + '%'
    const name = (side < 0 ? '◀  ' : '') + task.place + ' · ' + distance + ' m' + (side > 0 ? '  ▶' : '')
    if (pinLabel.textContent !== name) pinLabel.textContent = name
    pin.classList.toggle('offscreen', !!side)
  }
  let elapsed = 1, previous = '', lastWidth = 0, lastHeight = 0, cached: Task | undefined
  function update(dt: number, cam: T.PerspectiveCamera, w?: World) {
    const large = session.screen === 'map'
    const visible = large ||
      session.screen === 'play' && !session.needsSetup && !views.id && !params.has('film')
    if (root.hidden === visible) root.hidden = !visible
    if (!visible) {
      if (previous) root.classList.remove('expanded')
      previous = ''
      return
    }
    const state = session.zone + session.screen
    const changed = state !== previous || lastWidth !== innerWidth || lastHeight !== innerHeight
    elapsed += dt
    if (!changed && large) return
    if (!changed && elapsed < .09 && cached) {
      if (cached.goal) waypoint(cached, cam, false)
      return
    }
    previous = state
    elapsed = 0
    lastWidth = innerWidth
    lastHeight = innerHeight
    const task = cached = objective(night, air, w)
    if (changed) {
      root.classList.toggle('expanded', large)
      card.setAttribute('role', large ? 'dialog' : 'region')
      if (large) {
        root.scrollTop = el('briefing').parentElement!.scrollTop = 0
        const street = session.zone === 'street' || session.zone === 'stairs'
        el('mission-brief').textContent = task.brief
        list.hidden = !street
        if (street) {
          steps.forEach((item, i) => {
            item.dataset.status = i < w!.street.delivery.stage
              ? 'done'
              : i === w!.street.delivery.stage
              ? 'current'
              : 'next'
          })
        }
        el('key-goal').hidden = !task.goal
        el('key-foe').hidden = session.zone !== 'roof' || session.watch
        resume.textContent = session.returnTo !== 'play' ? 'Back to results' : 'Resume'
        el('play-street').textContent = street ? 'Restart street rescue' : 'Start street rescue'
        el('play-roof').hidden = session.zone === 'roof' && !session.watch
        el('play-rescue').hidden = session.zone === 'helicopter'
        el('retry-map').hidden = !['ash', 'helicopter', 'jet', 'plane'].includes(session.zone)
        resume.focus({ preventScroll: true })
      }
    }
    if (changed || label.textContent !== task.label || title.textContent !== task.title || hint.textContent !== task.hint) {
      label.textContent = task.label
      title.textContent = task.title
      hint.textContent = task.hint
      const bounds = card.getBoundingClientRect()
      cardRight = bounds.right
      cardBottom = bounds.bottom
    }
    paintMap(map, session.zone, task, large, night, w)
    waypoint(task, cam, large)
  }
  return { update, dispose: () => root.remove() }
}
