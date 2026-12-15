import { session } from './profile'
import { tools, Night } from './night'
import { V } from './art'
import type * as T from 'three'
const pad = (n: number) => String(n).padStart(2, '0')
export function hudDraw() {
  const el = (id: string) => document.getElementById(id)!
  const hud = el('hud')
  hud.innerHTML =
    '<section id="baseLabel"></section><section id="wave"></section><section id="player"></section><section id="ammo"></section><section id="target"></section><section id="toast"></section><div id="danger"></div><div id="boss"></div>'
  let text = (id: string, value: string) => {
    if (el(id).textContent !== value) el(id).textContent = value
  }
  return (n: Night, air: { cooldown: number; landed: boolean }, cam: T.PerspectiveCamera, t: number) => {
    const p = session.profile
    el('keys').style.opacity = t < 9 ? '1' : '0'
    hud.hidden = session.watch
    el('cross').hidden = session.watch
    if (session.watch) return
    text('baseLabel', p.base.toUpperCase() + '   /   ' + p.name.toUpperCase())
    text(
      'wave',
      'WAVE  ' +
        pad(n.wave) +
        (n.endless ? '   ∞' : '   /   10') +
        '     ·     ' +
        n.score.toLocaleString() +
        '  PTS' +
        (n.combo > 1 ? '   ×' + n.combo : ''),
    )
    text('player', Math.ceil(n.hp) + '  HP')
    el('player').style.setProperty('--life', (n.hp / n.max) * 100 + '%')
    text(
      'ammo',
      tools[n.gun][0].toUpperCase() +
        '   ' +
        (n.reload > 0 ? 'LOADING' : pad(n.rounds[n.gun]) + ' / ' + pad(tools[n.gun][1])),
    )
    text(
      'target',
      air.cooldown ? 'STRIKE    ' + Math.ceil(air.cooldown) + ' s' : 'F   /   AIR STRIKE READY',
    )
    text('toast', n.message > 0 ? n.title : air.landed ? 'SUPPLY  ◆  COLLECT THE GREEN CRATE' : '')
    el('cross').classList.toggle('hit', n.hit > 0)
    el('ui').style.boxShadow =
      n.hurt > 0 ? 'inset 0 0 100px #ff3714aa' : n.hp < 30 ? 'inset 0 0 90px #c7231580' : ''
    const danger = n.foes.filter(
      (f) =>
        (f.o.position.distanceTo(n.move.pos) < 13 &&
          Math.abs(f.o.position.clone().project(cam).x) > 0.9) ||
        f.o.position.clone().project(cam).z > 1,
    )
    const e = danger.sort(
      (a, b) => a.o.position.distanceTo(n.move.pos) - b.o.position.distanceTo(n.move.pos),
    )[0]
    el('danger').hidden = !e
    if (e) {
      const v = e.o.position
        .clone()
        .sub(n.move.pos)
        .applyAxisAngle(new V(0, 1, 0), -n.move.yaw)
      el('danger').style.transform = 'rotate(' + Math.atan2(v.x, -v.z) + 'rad)'
    }
    el('boss').hidden = !n.bossHP
    if (n.bossHP) el('boss').style.setProperty('--life', (n.bossHP / n.bossMax) * 100 + '%')
  }
}
