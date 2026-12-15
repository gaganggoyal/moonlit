import * as T from 'three'

const dir = new T.Vector3(),
  aim = new T.Vector3(),
  turn = new T.Quaternion(),
  parent = new T.Quaternion()
export function point(
  joint: T.Object3D,
  next: T.Object3D,
  world: T.Quaternion,
  x: number,
  y: number,
  z: number,
) {
  joint.parent!.getWorldQuaternion(parent).invert()
  aim.set(x, y, z).normalize().applyQuaternion(world).applyQuaternion(parent)
  dir.copy(next.position).normalize().applyQuaternion(joint.quaternion)
  joint.quaternion.premultiply(turn.setFromUnitVectors(dir, aim))
}
