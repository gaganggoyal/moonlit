import { Vector2 } from 'three'

export type Source = 'gesture' | 'voice'
export type Intent = 'walk' | 'run' | 'stop' | 'toggle' | 'left' | 'right' | 'jump' | 'light' | 'restart'

// A single controller is shared by the rooftop, district, flight and replay pilots.
// Keep the physical axes separate so disabling a sensor never releases a held key.
export class InputState {
  readonly keys = new Set<string>()
  readonly stick = new Vector2()
  firing = false
  tap = false
  private owner?: Source
  private pace = 0
  private hand = 0
  private spokenTurn = 0
  private turnTime = 0
  private brakeTime = 0
  private liftTime = 0
  torch = false
  action = (_code: string) => {}
  restart = () => {}
  canAssist = () => false
  get moving() { return this.pace !== 0 }
  get sprint() { return this.pace === 2 || this.shift }
  get shift() { return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') }
  get jump() { return this.keys.has('Space') }
  get braking() { return this.jump || (this.brakeTime > 0 && !this.manualForward) }
  get lift() { return this.jump || this.liftTime > 0 }
  get manualForward() {
    return +this.keys.has('KeyW') - +this.keys.has('KeyS') - this.stick.y
  }
  get manualTurn() {
    return +this.keys.has('KeyD') - +this.keys.has('KeyA') + this.stick.x
  }
  get forward() { return this.manualForward || +this.moving }
  get throttle() { return this.manualForward || (this.pace === 2 ? 1 : this.pace * .58) }
  get turn() { return this.manualTurn || this.steering }
  get steering() { return this.turnTime > 0 ? this.spokenTurn : this.hand }
  get running() { return this.pace === 2 && !this.manualForward }
  steer(value: number) { this.hand = value }
  aim(pilot: { aim(x: number, y: number): void }, dx: number, dy: number) {
    pilot.aim(dx,dy)
  }
  press(code: string) {
    if (code.startsWith('up:')) this.keys.delete(code.slice(3))
    else if (code === 'Fire') this.tap = this.firing = true
    else if (code === 'Release') this.firing = false
    else this.keys.add(code)
  }
  interact() { this.action('KeyF') }
  toggleLight() { this.action('KeyL') }
  tick(dt:number) {
    this.turnTime = Math.max(0,this.turnTime-dt)
    this.brakeTime = Math.max(0,this.brakeTime-dt)
    this.liftTime = Math.max(0,this.liftTime-dt)
  }
  command(source: Source, intent: Intent, zone: string, winch = false) {
    if (!this.canAssist()) return
    switch (intent) {
      case 'left': case 'right':
        this.spokenTurn = intent === 'left' ? -1 : 1
        this.turnTime = .56
        break
      case 'restart': this.restart(); break
      case 'light': this.toggleLight(); break
      case 'jump':
        if (zone === 'roof') this.action('Space')
        else if ((zone === 'helicopter' || zone === 'ash') && !winch) this.liftTime = .8
        else if (zone === 'city') this.liftTime = .7
        else if (zone === 'jet' || zone === 'plane') this.action('KeyG')
        else this.interact()
        break
      default:
        this.owner = source
        this.pace = intent === 'stop' || (intent === 'toggle' && this.moving) ? 0 : intent === 'run' ? 2 : 1
        this.brakeTime = this.moving ? 0 : .65
        if (!this.moving) this.hand = this.turnTime = this.liftTime = 0
    }
  }
  cancel(source?:Source) {
    if (!source || source === this.owner) {
      this.owner = undefined
      this.brakeTime = this.pace = 0
    }
    if (source !== 'voice') this.hand = 0
    if (source !== 'gesture') this.turnTime = 0
    this.liftTime = 0
  }
  clear() {
    this.keys.clear()
    this.stick.set(0,0)
    this.tap = this.firing = false
    this.cancel()
  }
  resetScene() {
    this.clear()
    this.torch = false
  }
}
export const input = new InputState()
