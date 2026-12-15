// Development-only playthrough. Use the normal collision, ammunition and damage rules.
import type { Night } from './night'
import type { PerspectiveCamera } from 'three'
import { V, clamp } from './art'
import { session } from './profile'
export function trial(n: Night, cam: PerspectiveCamera) {
  if (n.wave > 10) return
  const player = n.move
  for (let i = 0; i < 19 && session.screen === 'play'; i++) {
    n.tick(1 / 60)
    const e = n.foes
      .filter((e) => e.o.position.y > -0.4)
      .sort((a, b) => a.o.position.distanceTo(player.pos) - b.o.position.distanceTo(player.pos))[0]
    player.keys.clear()
    if (e) {
      const dir = e.o.position
          .clone()
          .add(new V(0, e.big ? 2.3 : 1.11, 0))
          .sub(player.pos),
        d = Math.hypot(dir.x, dir.z)
      player.yaw = Math.atan2(-dir.x, -dir.z) + Math.asin(clamp(0.98 / d, 0, 0.84))
      player.pitch = Math.atan2(dir.y - 1.8, Math.max(1, d))
      if (d < 3.2) player.keys.add('KeyS')
      if (d > 9 && player.pos.length() > 7) player.keys.add('KeyW')
      player.camera(cam)
      if (n.shoot(cam)) n.audio.play(118, 33, 0.19, 0.22)
    }
    player.tick(1 / 60)
  }
}
