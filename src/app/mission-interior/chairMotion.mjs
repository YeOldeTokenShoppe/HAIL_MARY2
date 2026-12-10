import * as THREE from 'three';

export function isSeatChair(object) {
  return /^Chair(?:[1-8]|_\d+)?$/i.test(object?.name || '');
}

export function findSeatChair(object) {
  for (let node = object; node; node = node.parent) if (isSeatChair(node)) return node;
  return null;
}

export function getChairSeatPose(chair) {
  chair.updateWorldMatrix(true, false);
  const position = chair.localToWorld(new THREE.Vector3(0, 1.05, 0.08));
  const forward = new THREE.Vector3(0, 0, 1).transformDirection(chair.matrixWorld);
  forward.y = 0;
  forward.normalize();
  return { position, target: position.clone().addScaledVector(forward, 3) };
}

// Turn about the chair's vertical world axis, preserving its position and scale.
// Rotate the seated eye offset too, so the camera stays attached to the seat.
export function swivelChair(chair, camera, angle) {
  if (!chair || !angle) return;
  const pivot = chair.getWorldPosition(new THREE.Vector3());
  const turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), angle);
  const orientation = chair.getWorldQuaternion(new THREE.Quaternion()).premultiply(turn);
  if (chair.parent) orientation.premultiply(chair.parent.getWorldQuaternion(new THREE.Quaternion()).invert());
  chair.quaternion.copy(orientation);
  chair.updateWorldMatrix(false, true);
  camera.position.sub(pivot).applyQuaternion(turn).add(pivot);
  camera.quaternion.premultiply(turn);
  camera.updateMatrixWorld();
}
