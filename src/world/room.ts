import * as T from 'three'
import { V, painted, clamp } from '../art'
import { session, clean, filter } from '../profile'
import { craft } from './flight'
import type { World } from './index'
import { flying, room } from './lobby'
export { flying }
type Peer = {
  paused: boolean
  kind: string
  model: T.Group
  tag: T.Sprite
  last: number
  goal: T.Vector3
  velocity: T.Vector3
  rotation: T.Quaternion
}
function update(message: string) {
  room.message = message
  window.dispatchEvent(new Event('airspace'))
  const e = document.getElementById('net')
  if (e) e.textContent = room.code || message.includes('offline') ? message : ''
}
export class Airspace {
  stock: Record<string, ReturnType<typeof craft>> = {}
  peers = new Map<string, Peer>()
  socket?: WebSocket
  timer = 0
  ping = 0
  rtt = 0
  last = 0
  constructor(public w: World) {
    session.sharePresence = () => this.broadcast()
    room.join = (code) => this.join(code)
    room.leave = () => this.leave()
    window.addEventListener('pagehide', () => this.leave())
  }
  remove(id: string) {
    const peer = this.peers.get(id)
    if (!peer) return
    peer.model.removeFromParent()
    peer.tag.removeFromParent()
    peer.tag.material.map?.dispose()
    peer.tag.material.dispose()
    this.peers.delete(id)
  }
  leave(reason = 'Fly with up to 7 friends') {
    clearTimeout(this.timer)
    const ws = this.socket
    this.socket = undefined
    ws?.close()
    room.code = ''
    for (const id of this.peers.keys()) this.remove(id)
    update(reason)
  }
  join(code: string) {
    code = code.toUpperCase().trim()
    if (!/^[A-Z0-9]{4,8}$/.test(code)) {
      update('Use 4–8 letters or digits')
      return
    }
    this.leave('Connecting to room ' + code + '…')
    const fail = 'Relay offline · flying solo'
    let ws: WebSocket
    try {
      ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/sky')
    } catch {
      this.leave(fail)
      return
    }
    this.socket = ws
    this.timer = window.setTimeout(() => this.leave('Room timeout · flying solo'), 5500)
    ws.onopen = () => ws.send(JSON.stringify({ join: code }))
    ws.onclose = (e) => {
      if (this.socket === ws) this.leave(e.code === 4002 ? 'Room full · flying solo' : fail)
    }
    ws.onmessage = (e) => {
      if (this.socket !== ws) return
      let a
      try {
        a = JSON.parse(e.data)
      } catch {
        return
      }
      if (!a) return
      const t = performance.now()
      if (a.ready) {
        clearTimeout(this.timer)
        room.code = code
        this.last = 0
        this.ping = -2000
        this.broadcast()
        this.rtt = 0
        this.report()
        return
      }
      if (a.pong != null) {
        this.rtt = Math.max(0, Math.round(t - a.pong))
        this.report()
        return
      }
      if (a.gone) {
        this.remove(a.gone)
        this.report()
        return
      }
      if (!a.id || !Array.isArray(a.p) || !Array.isArray(a.q) || !flying(a.kind)) return
      let peer = this.peers.get(a.id)
      const pos = new V().fromArray(a.p),
        q = new T.Quaternion().fromArray(a.q).normalize()
      if (!peer || peer.kind !== a.kind || peer.paused !== !!a.paused) {
        this.remove(a.id)
        const source =
          a.kind === 'jet' || a.kind === 'plane'
            ? (this.stock[a.kind] ??= craft(a.kind === 'plane'))
            : this.w.heli.model
        if (!source) return
        const model = source.root.clone()
        model.visible = true
        model.position.copy(pos)
        model.quaternion.copy(q)
        const text = clean(String(a.name))
        const map = painted(384, 72, (c) => {
          c.fillStyle = '#041726df'
          c.fillRect(0, 0, 384, 72)
          c.fillStyle = '#71f6e0'
          c.fillRect(0, 68, 384, 4)
          c.font = 'bold 41px system-ui'
          c.textAlign = 'center'
          c.fillStyle = 'white'
          c.fillText((filter(text) || !text ? 'Pilot' : text) + (a.paused ? ' · PAUSED' : ''), 192, 50, 357)
        })
        const tag = new T.Sprite(
          new T.SpriteMaterial({
            map,
            transparent: true,
            depthWrite: false,
            depthTest: false,
            fog: false,
          }),
        )
        tag.renderOrder = 25
        this.w.scene.add(tag, model)
        peer = {
          paused: !!a.paused,
          kind: a.kind,
          model,
          tag,
          goal: pos.clone(),
          rotation: q.clone(),
          velocity: new V(),
          last: t,
        }
        this.peers.set(a.id, peer)
        this.report()
      }
      const dt = t - peer.last
      if (!peer.paused && dt > 8)
        peer.velocity
          .subVectors(pos, peer.goal)
          .multiplyScalar(1000 / dt)
          .clampLength(0, 180)
      peer.goal.copy(pos)
      peer.rotation.copy(q)
      peer.last = t
    }
  }
  report() {
    update(room.code + '   ·   ' + (1 + this.peers.size) + '/8 PILOTS   ·   ' + this.rtt + ' ms')
  }
  broadcast() {
    const w = this.w, ws = this.socket
    if (!room.code || !ws || ws.readyState !== 1 || !flying(w.mode)) return
    const root = w.mode === 'jet' || w.mode === 'plane' ? w.flight!.model.root : w.heli.model.root
    this.last = performance.now()
    ws.send(JSON.stringify({
      name: session.profile.name, kind: w.mode,
      p: root.position.toArray(), q: root.quaternion.toArray(),
      paused: session.screen !== 'play' || document.hidden,
    }))
  }
  tick(dt: number) {
    const w = this.w, t = performance.now(), ws = this.socket
    if (!room.code || !ws || ws.readyState !== 1) return
    if (t - this.last >= 50) this.broadcast()
    if (t - this.ping > 1000) {
      this.ping = t
      ws.send(JSON.stringify({ ping: t }))
    }
    for (const peer of this.peers.values()) {
      const { tag, model, rotation, goal, velocity } = peer
      const age = (t - peer.last) * 0.001,
        alpha = 1 - Math.exp(-dt * 17)
      model.position.lerp(goal.clone().addScaledVector(velocity, clamp(age + 0.05, 0, 0.18)), alpha)
      model.quaternion.slerp(rotation, alpha)
      const mast = model.getObjectByName('mast'),
        rotor = model.getObjectByName('rotor')
      if (mast && rotor) {
        mast.rotation.y = t * 0.041
        rotor.rotation.x = t * 0.137
      }
      const gear = model.getObjectByName('gear')
      if (gear) gear.visible = model.position.y < 65
      const distance = w.camera.position.distanceTo(model.position)
      model.visible = (peer.paused || age < 6) && distance < 2800
      tag.visible = model.visible && distance < 1250 && !w.studio.open
      tag.position.copy(model.position)
      tag.position.y += 4.6 + 0.04 * distance
      const size = clamp(distance * 0.167, 3.1, 140)
      tag.scale.set(size, size * 0.1875, 1)
    }
  }
}
