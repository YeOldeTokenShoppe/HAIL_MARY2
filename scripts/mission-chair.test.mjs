import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { getChairSeatPose, swivelChair, findSeatChair, isSeatChair } from '../src/app/mission-interior/chairMotion.mjs';
const close = (a, b) => assert.ok(a.distanceTo(b) < 1e-6, `${a.toArray()} != ${b.toArray()}`);
function setup() {
  const root = new THREE.Group(); root.position.set(2, 0, 3); root.rotation.y = .3;
  const chair = new THREE.Object3D(); chair.position.set(-1, -.4, -1.5); chair.rotation.y = Math.PI; root.add(chair);
  root.updateMatrixWorld(true);
  const camera = new THREE.PerspectiveCamera();
  const pose = getChairSeatPose(chair); camera.position.copy(pose.position); camera.lookAt(pose.target);
  return { root, chair, camera };
}
test('chair swivels around its origin without moving or resizing', () => {
  const { chair, camera } = setup();
  const pivot = chair.getWorldPosition(new THREE.Vector3());
  const position = chair.position.clone(), scale = chair.scale.clone();
  swivelChair(chair, camera, Math.PI / 2);
  close(chair.position, position); close(chair.scale, scale);
  close(chair.getWorldPosition(new THREE.Vector3()), pivot);
  close(camera.position, getChairSeatPose(chair).position);
});
test('camera keeps its relative look direction while the seat turns', () => {
  const { chair, camera } = setup();
  camera.rotateX(.35);
  const before = camera.getWorldDirection(new THREE.Vector3());
  swivelChair(chair, camera, .7);
  close(camera.getWorldDirection(new THREE.Vector3()), before.applyAxisAngle(new THREE.Vector3(0, 1, 0), .7));
});
test('reentering chair uses its rotated seat and forward direction', () => {
  const { chair, camera } = setup();
  const before = getChairSeatPose(chair);
  swivelChair(chair, camera, Math.PI);
  const after = getChairSeatPose(chair);
  close(after.target.clone().sub(after.position), before.target.clone().sub(before.position).negate());
  close(camera.position, after.position);
});
test('a full revolution returns to the same seat pose', () => {
  const { chair, camera } = setup();
  const before = getChairSeatPose(chair);
  for (let i = 0; i < 360; i++) swivelChair(chair, camera, Math.PI / 180);
  close(camera.position, before.position);
  close(getChairSeatPose(chair).target, before.target);
});


test('all eight numbered chairs resolve from their child meshes and block shots', async () => {
 const { isMoonShotBlocked } = await import('../src/app/mission-interior/moonProjectiles.mjs');
 for (let i = 1; i <= 8; i++) {
  const chair = new THREE.Group(); chair.name = 'Chair' + i;
  const child = new THREE.Mesh(); chair.add(child);
  chair.position.set(i * 2, 0, i); chair.rotation.y = i * .2;
  assert.equal(findSeatChair(child), chair);
  assert.equal(isMoonShotBlocked(child), true);
  close(getChairSeatPose(chair).position, chair.localToWorld(new THREE.Vector3(0, 1.05, .08)));
 }
 assert.equal(isSeatChair({ name: 'Chairperson' }), false);
 assert.equal(isSeatChair({ name: 'SM_Prop_SwivelChair' }), false);
});
