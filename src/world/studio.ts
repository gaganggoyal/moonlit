import * as T from 'three'
import { V, clamp } from '../art'
import { env, lens } from '../city'
import { params } from '../motion'
import { session, read, store } from '../profile'
import { weather } from '../weather'
type Pilot = { keys: Set<string>; stick: T.Vector2; yaw: number; pitch: number }
type Input = [string[], string[], number, number, number, number]
type Key = [number[], number[]]
type Take = { zone: string; seed: number; frames: Input[]; watch: boolean; cars?: number }
const panel = document.createElement('section')
panel.id = 'studio'
panel.hidden = true
panel.innerHTML = `
<header><b>STORM STUDIO</b><button id="closeStudio" title="Exit studio">×</button></header>
<label>Camera <select id="angle"><option>Follow</option><option>Port</option><option>Overhead</option><option>Orbit</option><option>Free</option></select></label>
<label>Sky <select id="sky"><option>Manual</option><option>Cycle</option><option>Night</option><option>Storm</option><option>Dawn</option><option>Overcast</option></select></label>
<label>Night → dawn <input id="day" type="range" min="0" max="1" step=".01"></label>
<label>Rain <input id="rain" type="range" min="0" max="1.5" step=".01"></label>
<label>Speed <input id="rate" type="range" min="0" max="1" step=".1" value="1"></label>
<label>Focus · m <input id="focus" type="range" min="0" max="80" step=".2" value="0"></label>
<div><button id="keypoint">Add key</button><button id="clearKeys">Clear</button><button id="preview">Preview</button></div>
<div><label><input id="ease" type="checkbox" checked> Ease</label><label><input id="hand" type="checkbox"> Handheld</label><button id="path">Save path</button></div>
<div><button id="record">Restart + record</button><button id="replay">Replay</button></div>
<div><button id="hide">Hide · B</button><button id="png">Save 4K PNG</button></div>
<output id="report"></output>
<small>Free camera · drag to look · WASD move · Q / E down / up · Shift fast</small>`
document.body.append(panel)
const el = (id: string) => panel.querySelector<HTMLInputElement>('#' + id)!
export class Studio {
  open = false
  mode = 'idle'
  playing = false
  inject = false
  frame = 0
  pending: string[] = []
  take: Take = { zone: '', seed: 5408, frames: [], watch: false }
  free = new T.PerspectiveCamera()
  look = new Set<string>()
  path: Key[] = []
  preview = -1
  shot = 1
  save = false
  hash = 0
  lastHash = 0
  startDay = 0
  startRain = 1
  old: T.PerspectiveCamera | null = null
  oldPos = new V()
  oldQ = new T.Quaternion()
  pos?: T.CatmullRomCurve3
  target?: T.CatmullRomCurve3
  constructor(
    public gl: T.WebGLRenderer,
    public camera: () => T.PerspectiveCamera,
    public start: () => void,
  ) {
    try {
      const t = JSON.parse(read('take'))
      if (t?.seed === 5408 && Array.isArray(t.frames)) this.take = t
    } catch {}
    const click = (id: string, fn: () => void) => {
      el(id).onclick = () => {
        fn()
        el(id).blur()
      }
    }
    click('closeStudio', () => this.close())
    click('hide', () => this.toggle())
    click('record', () => (this.mode === 'idle' ? this.begin(false) : this.stop()))
    click('replay', () => this.begin(true))
    click('png', () => {
      this.save = true
    })
    el('day').oninput = () => {
      el('sky').value = 'Manual'
    }
    el('sky').onchange = () => {
      const key = el('sky').value
      if (key !== 'Manual' && key !== 'Cycle') {
        el('day').value = key === 'Dawn' ? '1' : key === 'Overcast' ? '.8' : '0'
        el('rain').value = key === 'Storm' ? '1.48' : key === 'Night' ? '.4' : '.12'
      }
    }
    el('angle').onchange = () => {
      this.free.copy(this.camera())
      this.free.rotation.order = 'YXZ'
      el('angle').blur()
    }
    click('keypoint', () => {
      if (this.path.length >= 8) return this.note('Eight keys saved · preview or clear')
      const c = this.camera()
      this.path.push([
        c.position.toArray(),
        c.getWorldDirection(new V()).multiplyScalar(12).add(c.position).toArray(),
      ])
      this.note(this.path.length + ' / 8 keys · preview from 4')
    })
    click('clearKeys', () => {
      this.preview = -1
      this.path = []
      this.note('Path cleared')
    })
    click('preview', () => {
      if (this.path.length < 4) return this.note('Place at least four keys')
      this.pos = new T.CatmullRomCurve3(this.path.map((p) => new V().fromArray(p[0])))
      this.target = new T.CatmullRomCurve3(this.path.map((p) => new V().fromArray(p[1])))
      this.preview = 0
    })
    click('path', () => {
      if (this.path.length < 4) return this.note('Place at least four keys')
      this.download(
        new Blob([
          JSON.stringify(
            { keys: this.path, ease: el('ease').checked, handheld: el('hand').checked, seconds: 8 },
            null,
            2,
          ),
        ]),
        'MN-shot-' + String(this.shot++).padStart(2, '0') + '.json',
      )
    })
    if (import.meta.env.DEV && params.has('test')) Object.assign(window, { studio: this })
  }
  download(blob: Blob, name: string) {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 15000)
  }
  note(s: string) {
    el('report').textContent = s
  }
  toggle() {
    if (!this.open) {
      this.open = true
      document.body.classList.add('filming')
      panel.hidden = false
      el('day').value = String((this.startDay = env.dawn.value))
      el('rain').value = String((this.startRain = weather.strength.value))
      this.note(
        this.take.frames.length
          ? 'Last take · ' + this.take.zone + ' · ' + (this.take.frames.length / 60).toFixed(1) + ' s'
          : 'Record up to 20 seconds from a fresh start',
      )
      if (document.pointerLockElement) document.exitPointerLock()
    } else panel.hidden = !panel.hidden
  }
  close() {
    if (!this.open) return
    this.restore()
    this.stop()
    this.open = false
    panel.hidden = true
    this.look.clear()
    this.preview = -1
    document.body.classList.remove('filming')
    lens.focus = 0
    env.dawn.value = this.startDay
    weather.strength.value = this.startRain
    env.grey.value = 0
    el('sky').value = 'Manual'
    el('angle').value = 'Follow'
    el('rate').value = '1'
    el('focus').value = '0'
  }
  begin(play: boolean, afterLoad = false) {
    if (play && (!this.take.frames.length || this.take.zone !== session.zone))
      return this.note('Select ' + (this.take.zone || 'a destination and record first'))
    if (session.zone === 'roof' && !afterLoad) {
      const url = new URL(location.href)
      url.searchParams.set('mode', 'roof')
      url.searchParams.set('take', play ? 'play' : 'record')
      url.searchParams.set('skip', '')
      if (play ? this.take.watch : session.watch) url.searchParams.set('watch', '')
      else url.searchParams.delete('watch')
      url.searchParams.set('angle', el('angle').value)
      location.replace(url)
      return
    }
    if (!this.open) this.toggle()
    this.restore()
    this.start()
    this.pending = []
    this.frame = 0
    this.hash = 2166136261
    if (!play) this.take = { zone: session.zone, seed: 5408, frames: [], watch: session.watch }
    this.playing = play
    this.mode = play ? 'Playing' : 'Recording'
    el('record').textContent = 'Stop'
    if (afterLoad) {
      el('angle').value = params.get('angle') || 'Follow'
      this.free.copy(this.camera())
    }
  }
  stop() {
    if (this.mode === 'idle') return
    if (!this.playing && this.take.frames.length) store('take', JSON.stringify(this.take))
    this.lastHash = this.hash
    this.note((this.frame / 60).toFixed(1) + ' s · take ' + this.hash.toString(16))
    this.mode = 'idle'
    this.playing = false
    el('record').textContent = 'Restart + record'
  }
  input(key: string) {
    if (this.inject) return false
    if (this.open && el('angle').value === 'Free' && /^(Key[WASDQE]|ShiftLeft|ShiftRight)$/.test(key)) {
      this.look.add(key)
      return true
    }
    if (this.mode === 'idle') return false
    if (this.playing) return true
    this.pending.push(key)
    return false
  }
  restore() {
    if (this.old) {
      this.old.position.copy(this.oldPos)
      this.old.quaternion.copy(this.oldQ)
      this.old = null
    }
  }
  step(p: Pilot, raw: number) {
    this.restore()
    if (this.mode === 'idle') return raw * (this.open ? +el('rate').value : 1)
    if (this.playing) {
      const [events, keys, x, y, yaw, pitch] = this.take.frames[this.frame]
      this.inject = true
      for (const k of events) session.action(k)
      this.inject = false
      p.keys.clear()
      keys.forEach((k) => p.keys.add(k))
      p.stick.set(x, y)
      p.yaw = yaw
      p.pitch = pitch
    } else
      this.take.frames.push([this.pending.splice(0), [...p.keys], p.stick.x, p.stick.y, p.yaw, p.pitch])
    return 1 / 60
  }
  get external() {
    return this.open && (el('angle').value !== 'Follow' || this.preview >= 0)
  }
  apply(cam: T.PerspectiveCamera, where: T.Vector3, t: number, raw: number) {
    if (!this.open) return
    if (this.mode !== 'idle') {
      for (const v of where.toArray())
        this.hash = Math.imul(this.hash ^ Math.round(v * 10000), 16777619) >>> 0
      this.frame++
      if (this.frame % 6 === 0) this.note(this.mode + ' · ' + (this.frame / 60).toFixed(1) + ' s')
      if (this.frame >= (this.playing ? this.take.frames.length : 1200)) this.stop()
    }
    const u = (t % 64) / 16
    env.grey.value = el('sky').value === 'Overcast' ? 1 : 0
    if (el('sky').value === 'Cycle') {
      env.grey.value = clamp(1 - Math.abs(u - 3), 0, 1)
      el('day').value = String(clamp(Math.min(u - 1, 4 - u), 0, 1))
      el('rain').value = String(0.13 + 1.34 * Math.max(0, 1 - Math.abs(u - 1)))
    }
    env.dawn.value = +el('day').value
    weather.strength.value = +el('rain').value
    lens.focus = +el('focus').value
    this.old = cam
    this.oldPos.copy(cam.position)
    this.oldQ.copy(cam.quaternion)
    const angle = el('angle').value,
      r = session.zone === 'roof' ? 4 : session.zone === 'street' ? 7 : 21
    if (this.preview >= 0) {
      let u = Math.min(1, this.preview / 8)
      if (el('ease').checked) u = u * u * (3 - 2 * u)
      cam.position.copy(this.pos!.getPointAt(u))
      cam.lookAt(this.target!.getPointAt(u))
      this.preview = u >= 1 ? -1 : this.preview + raw
    } else if (angle === 'Free') {
      const k = (s: string) => +this.look.has(s)
      this.free.position.addScaledVector(
        new V(k('KeyD') - k('KeyA'), k('KeyE') - k('KeyQ'), k('KeyS') - k('KeyW')).applyQuaternion(
          this.free.quaternion,
        ),
        Math.min(0.05, raw || 1 / 60) * (k('ShiftLeft') || k('ShiftRight') ? 68 : 6),
      )
      cam.position.copy(this.free.position)
      cam.quaternion.copy(this.free.quaternion)
    } else if (angle !== 'Follow') {
      const a = angle === 'Orbit' ? t * 0.49 : angle === 'Port' ? -1.22 : 0
      cam.position
        .copy(where)
        .add(
          new V(
            Math.sin(a) * r,
            angle === 'Overhead' ? r * 1.46 : r * 0.22 + 1,
            Math.cos(a) * r * (angle === 'Overhead' ? 0.21 : 1),
          ),
        )
      cam.lookAt(where.x, where.y + 1, where.z)
    }
    if (el('hand').checked) {
      cam.rotateX(Math.sin(t * 3.1) * 0.003)
      cam.rotateY(Math.sin(t * 2.4) * 0.003)
    }
    if (this.save) {
      this.gl.setSize(3840, 2160, false)
      cam.aspect = 16 / 9
    }
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
  }
  finish() {
    if (!this.save) return
    this.save = false
    this.gl.domElement.toBlob((blob) => {
      if (blob) this.download(blob, 'MN-' + Date.now() + '.png')
      else this.note('PNG capture failed · try P')
    })
    this.camera().aspect = innerWidth / innerHeight
    this.camera().updateProjectionMatrix()
  }
  get freeLook() {
    return this.open && el('angle').value === 'Free'
  }
  drag(x: number, y: number) {
    if (!this.freeLook) return false
    this.free.rotation.y -= x * 0.003
    this.free.rotation.x = clamp(this.free.rotation.x - y * 0.003, -1.56, 1.56)
    return true
  }
}
