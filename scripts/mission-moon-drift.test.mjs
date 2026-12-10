import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { initialMoonVelocity, maintainMoonDrift, MOON_DRIFT_SPEED } from '../src/app/mission-interior/moonDrift.mjs';
import { moonFlightBounds } from '../src/app/mission-interior/moonFlightBounds.mjs';

test('moons start rising and falling at the same gentle total speed', () => {
 for(let i=0;i<5;i++) {
  const v=initialMoonVelocity(i);
  assert.ok(Math.abs(Math.hypot(v.x,v.y,v.z)-MOON_DRIFT_SPEED)<1e-10);
  assert.ok(Math.abs(v.y)>=.12);assert.equal(Math.sign(v.y),i%2?-1:1);
 }
});
test('flattened drift regains vertical motion while respecting rebounds and impulses', () => {
 let v={x:.24,y:0,z:0};for(let i=0;i<600;i++)v=maintainMoonDrift(v,0,1/60);
 assert.ok(v.y>.11);assert.ok(Math.abs(Math.hypot(v.x,v.y,v.z)-.24)<1e-8);
 const down=maintainMoonDrift({x:.2,y:-.02,z:.1},0,1/60);assert.ok(down.y<0);
 const impulse=maintainMoonDrift({x:3,y:-2,z:1},0,1/60);assert.ok(Math.hypot(impulse.x,impulse.y,impulse.z)>3);assert.ok(impulse.y<0);
});
test('flight bounds reach upper walls without changing camera bounds or following tiny outliers', () => {
 const model=new THREE.Group();
 const wall=new THREE.Mesh(new THREE.BoxGeometry(6,7.6,.2));wall.name='SM_Bld_Cuba_Hall_Room_01';wall.position.y=3.4;model.add(wall);
 const fragment=new THREE.Mesh(new THREE.BoxGeometry(.1,.01,.1));fragment.name='SM_Bld_Cuba_Hall_Room_02_1.3465';fragment.position.y=12;model.add(fragment);
 const camera=new THREE.Box3(new THREE.Vector3(-4,.1,-4),new THREE.Vector3(4,2.8,4));
 const result=moonFlightBounds(model,camera);
 assert.ok(Math.abs(result.max.y-6.95)<1e-5);assert.ok(Math.abs(result.min.y-.3)<1e-8);assert.equal(camera.max.y,2.8);
 assert.equal(result.max.x,camera.max.x);assert.equal(result.min.z,camera.min.z);
 assert.equal(moonFlightBounds(new THREE.Group(),camera).max.y,2.8);
});


test('moon lower boundary clears the tallest control desk without moving the camera', () => {
 const model = new THREE.Group();
 const desk = new THREE.Mesh(new THREE.BoxGeometry(2, 1.8, 1));
 desk.name = 'SM_Prop_ControlDesk_Vintage_3'; desk.position.y = .9;
 model.add(desk);
 const camera = new THREE.Box3(new THREE.Vector3(-4, .1, -4), new THREE.Vector3(4, 2.8, 4));
 const bounds = moonFlightBounds(model, camera);
 assert.ok(Math.abs(bounds.min.y - 1.95) < 1e-6);
 assert.equal(camera.min.y, .1);
});


test('renamed and grouped stations retain moon clearance after model exports', () => {
 const model = new THREE.Group();
 const camera = new THREE.Box3(new THREE.Vector3(-4, .1, -4), new THREE.Vector3(4, 6, 4));
 for (let i = 1; i <= 8; i++) {
  const station = new THREE.Group(); station.name = 'Station' + i;
  const desk = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
  desk.position.y = .5; station.position.y = i * .1;
  station.add(desk); model.add(station);
 }
 const bounds = moonFlightBounds(model, camera);
 assert.ok(Math.abs(bounds.min.y - 1.95) < 1e-6);
 assert.equal(camera.min.y, .1);
 const single = new THREE.Mesh(new THREE.BoxGeometry(1, 2, 1));
 single.name = 'Station1'; single.position.y = 1;
 assert.ok(Math.abs(moonFlightBounds(single, camera).min.y - 2.15) < 1e-6);
});
