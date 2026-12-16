import { random } from '../art'

export type Stall = { x: number; z: number; side: number; open: boolean; tea: boolean; sign: number }
export type Placement = [number, number, number, number, number, number, number]
type Lamp = { x: number; y: number; z: number; yaw: number; kind: number; d: number }
export const warm = 0xffb46b,
  cold = 0xcfe3ff
export function streetscape(shops: Stall[]) {
  const props: Record<string, Placement[]> = {},
    lights: Lamp[] = [],
    r = random(14289)
  function at(name: string, x: number, y: number, z: number, h: number, yaw = 0, sx = 1, sz = 1) {
    ;(props[name] ??= []).push([x, y, z, h, yaw, sx, sz])
  }
  for (const side of [-1, 1]) {
    const turn = (-side * Math.PI) / 2
    for (let j = -18; j <= 18; j++) {
      // Leave room for the rescue boat at the market quay.
      const x = 24 + side * (side === 1 && j === -1 ? 6.65 : 5.64),
        z = j * 26 + 9 + side * 3
      const curb = Math.abs(z - Math.round(z / 48) * 48) < 12 ? 0.295 : 0
      const led = (j + side + 99) % 3 === 1
      if (led) {
        at('power_poles', x, curb, z, 6.6, turn)
        at('streetlight_b', x - side * 0.26, curb + 5.71, z, 1.25, turn)
      } else at('streetlight', x, curb, z, 6.3, turn)
      lights.push({
        x: x - (led ? 0.57 : 0.14) * side,
        y: curb + (led ? 6.31 : 5.89),
        z,
        yaw: 0,
        kind: led ? cold : warm,
        d: 0,
      })
    }
    for (let j = -10; j <= 10; j++) {
      const z = j * 48,
        x = 24 + side * 5.9
      const pad = (id: string, u: number, v: number, h: number, t = 0, base = 0.296) =>
        at(id, x + side * u, base, z + v, h, turn + t)
      if (j % 3 === side) pad('bus_stop', 1.29, -15.76, 2.51, 0, 0.01)
      if ((j + side) % 3 === 0) pad('bicycle', 0.21, -6.7, 1.07, -0.34)
      if ((j + side) % 3 !== 0) pad('scooter', 0.47, 11.97, 1.12, 1.03, 0.018)
      if ((j + side) % 2 !== 0) {
        pad('traffic_cone', -0.96, 13.5, 0.66, 0.28, 0.018)
        pad('traffic_cone', -1.4, 15.95, 0.66, -0.17, 0.018)
      }
      at('power_poles', x, 0, z - 20, 8.36, turn)
      at('power_cables', x - side * 0.06, 6.72, z - 20, 1.09, turn)
      pad(j % 2 ? 'road_barrier_b' : 'road_barrier', 0.26, 15, 0.83, -0.09, 0.01)
      pad('fire_hydrant', 0.03, 8.73, 0.81)
      pad('utility_box', 0.66, 10.57, 1.22)
      pad('street_rat', -0.79, 9.3, 0.053, 0.93, 0.017)
      at('manhole', x - side * 1.28, -0.059, z + 9.68, 0.078, turn)
      pad('bin', 0.12, -9.72, 0.87)
      pad('trash_bag', 0.48, -10.49, 0.58, r() * 2)
      if (j % 2) pad('trash_bag', 0.05, -10.86, 0.41, 0.16)
      if ((j + side) % 2 === 0) {
        pad('covered_car', 2.66, 15.27, 1.46, Math.PI / 2 + 0.06, 0.249)
        pad('old_tyre', 1.21, 12.91, 0.63, 0.1, 0.25)
        pad('hand_truck', 0.65, 6.12, 1.21, -0.21)
        pad('cardboard_box', 0.57, 5.44, 0.4, -0.15)
        pad('cardboard_box', 0.57, 5.44, 0.34, 0.29, 0.696)
      } else {
        pad('bench', 0.56, 1.18, 0.72)
        pad('barrel_rusty', 0.64, 5.88, 0.9)
        pad('cement_bag', 0.27, 5.22, 0.18, 0.23)
        pad('cement_bag', 0.26, 5.24, 0.18, 0.18, 0.47)
        pad('jerrycan', 0.5, 4.61, 0.44)
      }
      if (j !== -1 || side !== -1) pad('planter', 0.57, -1.91, 0.45)
      pad('barrel', 0.33, -7.95, 0.84)
      const wallX = 24 + side * 7.42
      const industrial = (j + side + 90) % 3 === 1
      const height = industrial ? 16.18 : 10.13
      at(
        industrial ? 'factory_facade' : 'apartment_facade',
        wallX,
        4.35,
        z,
        height,
        turn,
        industrial ? 1.42 : 1.12,
      )
      at('fire_escape', wallX - side * 0.72, 4.52, z + side * (industrial ? 6.28 : -6.04), 7.12, turn)
      at('pipes', wallX - side * 0.29, 4.41, z + 8.63, 3.62, turn)
      at('air_duct', wallX - side * 0.43, 8.52, z + 1.13, 0.65, turn, 1.6, 0.18)
      at('gutter', wallX - side * 0.23, 4.5, z - 9.63, 2.82, turn)
      for (let row = 0; row < 3; row++) {
        for (let a = -2; a <= 2; a++) {
          if (r() < 0.29) continue
          at(
            'ac_unit',
            wallX - side * 0.34,
            5.11 + row * 3.22,
            z + a * 4.06 + 0.47,
            0.65 + r() * 0.17,
            turn,
          )
        }
      }
    }
  }
  for (const { x, z, side, open, tea, sign } of shops) {
    const yaw = (-side * Math.PI) / 2
    const place = (id: string, u: number, y: number, v: number, h: number, t = 0, sx = 1, sz = 1) =>
      at(id, x - side * v, y, z + side * u, h, yaw + t, sx, sz)
    if (!open) {
      const door = sign % 3 !== 1
      if (door) place('shop_shutter', 0, 0.304, 0.044, 2.55, 0, 3.57, 0.61)
      else place('window_shutter', 0, 0.84, 0.074, 1.95, 0, 1.84, 0.6)
      if (sign % 2) place('power_box', -2.11, 1.14, 0.28, 0.5)
      continue
    }
    if (sign % 2 === 0 || tea) place('caged_lamp', -1.62, 2.09, 0.82, 0.6)
    else place('wall_lamp', -2.1, 1.96, 0.27, 0.41)
    if (sign % 3 === 0) place('tube_lights', 0.02, 2.63, 0.32, 0.063, 0, 1.43, 0.46)
    if (sign === 2) place('security_camera', 2.02, 2.35, 0.38, 0.31, -0.4)
    if (sign === 5) place('security_light', 2.01, 2.17, 0.38, 0.42)
    if (tea || sign === 3) {
      place('stall_table', -0.53, 0.296, 1.03, 0.75, 0.12)
      place('plastic_chair', -1.31, 0.296, 0.94, 0.86, 1.03)
      place('gas_cylinder', 0.67, 0.296, 0.55, 0.6)
      place('crate_plastic', 1.34, 0.296, 0.82, 0.33, 0.13)
      place('crate_plastic', 1.34, 0.626, 0.82, 0.32, -0.21)
      place('crate_wood', 1.46, 0.296, 1.38, 0.32, 0.06)
      place('potted_plant', -1.96, 0.296, 0.64, 0.77, 0.5)
    } else if (sign === 6) {
      place('wet_floor_sign', -0.99, 0.296, 0.98, 0.62, 0.22)
      place('plastic_chair', 1.25, 0.296, 0.89, 0.93, -0.38)
    } else if (sign === 7) place('potted_plant', 0.53, 0.296, 0.71, 1.13)
  }
  return { props, lights }
}
