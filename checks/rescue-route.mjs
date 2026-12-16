// Drive with the actual steering and braking logic at a fixed simulation step.
// The only position changes come from Street.tick and the enter/exit action.
export async function driveRoute(w, check = () => {}) {
  const { stops } = await import('/src/world/delivery.ts')
  const s = w.street, {stick,keys} = w
  w.enter('street')
  s.action()
  const path = []
  let previous = -1
  for(let j=0;j<300*60;j++){
    const stage = s.delivery.stage, target = stops[stage]
    if(stage !== previous){
      path.push([stage,Math.round(w.t),Math.round(s.p.x),Math.round(s.p.z)])
      previous = stage
    }
    if(!target) return {seconds:w.t,path}
    keys.clear()
    stick.set(0,0)
    const dx=target.x-s.p.x, dz=target.z-s.p.z
    if(stage===7){
      if(s.ride===1 && s.p.z > -10) keys.add('KeyW')
      else if(s.ride===1) s.action()
      else if(!s.ride && s.closest()===2) s.action()
      else if(!s.ride){
        w.yaw=0
        stick.set(dx,dz).normalize()
      }
    } else if(stage){
      const corner=stage===8 && s.p.z > -21
      const turn=Math.atan2(corner ? -4 : -dx,corner ? 7 : -dz)-s.heading
      const delta=Math.atan2(Math.sin(turn),Math.cos(turn))
      const slow=corner || Math.abs(delta)>.17 || Math.hypot(dx,dz)<17
      stick.x=-Math.max(-1,Math.min(1,delta*6))
      if(slow && s.speed>5)keys.add('Space')
      else stick.y=-1
    }
    w.t+=1/60
    s.tick(1/60)
    check()
  }
  return {seconds:0,path,stuck:[s.p.x,s.p.z,s.heading,s.ride]}
}
