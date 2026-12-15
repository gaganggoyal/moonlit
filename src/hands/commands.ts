import type { Intent } from '../input'

const poses: Record<string, [string,Intent]> = {
  Open_Palm:['Open palm','toggle'], Closed_Fist:['Closed fist','stop'],
  Victory:['Victory','run'], Thumb_Up:['Thumb up','jump'],
}

export class GestureFilter {
  private pending = ''
  private fired = ''
  private since = 0
  private last = 0
  private turn = 0
  sample(name:string, x:number|null, time:number) {
    // A dropped frame can interrupt an unconfirmed hold. Only a new,
    // stable pose may re-arm a command that has already fired.
    if (time - this.last > 300) this.pending = ''
    this.last = time
    if (name !== this.pending) {
      this.pending = name
      this.since = time
    }
    const held = time - this.since >= 150
    const pose = poses[name]
    const command = held && pose && this.fired !== name ? pose[1] : undefined
    if (held) this.fired = name
    // Offset is normalized to the distance from centre to edge.
    const offset = x === null ? 0 : (x - .5)*2
    const axis = Math.sign(offset)*Math.max(0,Math.abs(offset)-.15)/.85
    this.turn = x === null || name === 'Closed_Fist' || !axis ? 0 : this.turn + (axis-this.turn)*.32
    return {command, turn:this.turn, label: x === null ? 'No hand' : pose?.[0] ?? 'Steering'}
  }
}

const words = new Map<string,Intent>([
  ['walk','walk'],['run','run'],['stop','stop'],['left','left'],['right','right'],
  ['jump','jump'],['light','light'],['restart','restart'],['chalo','walk'],['ruko','stop'],
  ['kudo','jump'],['चलो','walk'],['रुको','stop'],['कूदो','jump'],
])

// Process recognition result slots, never a concatenation of older transcripts.
// Interim revisions and their final version share the same fired-word set.
export class VoiceFilter {
  private utterances = new Map<number, Set<string>>()
  private last = new Map<Intent,number>()
  private confirmUntil = -1
  private firstRestart = -1
  private sequence = 0
  newSession() { this.utterances.clear(); this.sequence++ }
  cancel() { this.confirmUntil = -1; this.utterances.clear(); this.last.clear() }
  parse(index:number, transcript:string, final:boolean, now:number, emit:(word:string, intent?:Intent)=>void) {
    let seen = this.utterances.get(index)
    if (!seen) {
      seen = new Set()
      this.utterances.set(index, seen)
      if (this.utterances.size > 32) this.utterances.delete(this.utterances.keys().next().value!)
    }
    for (const word of transcript.toLowerCase().match(/[\p{L}\p{M}]+/gu) ?? []) {
      const cmd = words.get(word)
      if (!cmd || seen.has(word) || (cmd === 'restart' && !final)) continue
      seen.add(word)
      if (now - (this.last.get(cmd) ?? -Infinity) < 400) continue
      this.last.set(cmd,now)
      if (cmd === 'restart') {
        const id = this.sequence * 1e6 + index
        if (now > this.confirmUntil || id === this.firstRestart) {
          this.firstRestart = id
          this.confirmUntil = now + 3000
          emit('Say restart again')
          continue
        }
      }
      this.confirmUntil = -1
      emit(word,cmd)
    }
  }
}
