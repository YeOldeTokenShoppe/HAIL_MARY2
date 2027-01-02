import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createDJReaction, findDJClips } from '../src/app/mission-interior/djReaction.mjs';

function fixture(withDuck = true) {
  const model = new THREE.Group();
  const head = new THREE.Object3D(); head.name = 'Head'; model.add(head);
  const slider = new THREE.Object3D(); slider.name = 'DJ_Turntable_01_Slider_01'; model.add(slider);
  const idle = new THREE.AnimationClip('ListenToMusic', 2, [
    new THREE.NumberKeyframeTrack('Head.position[y]', [0, 1, 2], [2, 2.1, 2]),
    new THREE.NumberKeyframeTrack('DJ_Turntable_01_Slider_01.position[x]', [0, 1, 2], [0, 0.1, 0]),
  ]);
  const duck = new THREE.AnimationClip('ducking', 0.5, [
    new THREE.NumberKeyframeTrack('Head.position[y]', [0, 0.25, 0.5], [2, 1, 2]),
  ]);
  const reaction = createDJReaction(model, withDuck ? [idle, duck] : [idle]);
  reaction.setThreatBounds(new THREE.Box3(new THREE.Vector3(-.3, 1.5, -.3), new THREE.Vector3(.3, 2.2, .3)));
  return { reaction, head, slider };
}
const approaching = (r) => r.observeProjectile({ x: 0, y: 2, z: 2 }, { x: 0, y: 0, z: -8 });

test('prefers the named DJ loop, with NLA-name fallback', () => {
  const clips = ['ListenToMusic', 'ducking', 'DJ_Slider_and_Green_Knob'].map(name => ({ name }));
  assert.equal(findDJClips(clips).idle, clips[2]);
  assert.equal(findDJClips(clips.slice(0, 2)).idle, clips[0]);
  assert.equal(findDJClips(clips).duck, clips[1]);
});
test('near incoming shot ducks once and releases the body from the DJ loop', () => {
  const { reaction: r, head } = fixture();
  assert.equal(approaching(r), true);
  assert.equal(approaching(r), false);
  r.update(.25);
  assert.ok(head.position.y < 1.2);
  assert.equal(r.state, 'ducking');
  r.dispose();
});
test('unrelated, receding, distant and slow balls do not trigger', () => {
  const { reaction: r } = fixture();
  for (const [p, v] of [
    [{x: 0,y: .2,z: 2}, {x: 0,y: 0,z: -8}],
    [{x: 0,y: 2,z: 2}, {x: 0,y: 0,z: 8}],
    [{x: 0,y: 2,z: 20}, {x: 0,y: 0,z: -8}],
    [{x: 0,y: 2,z: 2}, {x: 0,y: 0,z: -.1}],
  ]) assert.equal(r.observeProjectile(p,v), false);
  r.dispose();
});
test('equipment and DJ phase pause, then resume together after return blend', () => {
  const { reaction: r, slider } = fixture();
  r.update(.2);
  const idleTime = r.idle.time;
  const sliderTime = r.equipment[0].time;
  const sliderX = slider.position.x;
  approaching(r);
  r.update(.5);
  assert.equal(r.state, 'returning');
  assert.equal(r.idle.time, idleTime);
  assert.equal(r.equipment[0].time, sliderTime);
  assert.equal(slider.position.x, sliderX);
  r.update(.25);
  assert.equal(r.state, 'idle');
  r.update(.1);
  assert.ok(Math.abs(r.idle.time - (idleTime + .1)) < 1e-6);
  assert.ok(Math.abs(r.equipment[0].time - (sliderTime + .1)) < 1e-6);
  r.dispose();
});
test('cooldown prevents immediate reentry, later shots replay duck from start', () => {
  const { reaction: r } = fixture();
  approaching(r); r.update(.5); r.update(.25);
  assert.equal(approaching(r), false);
  r.update(.81);
  assert.equal(approaching(r), true);
  assert.equal(r.duck.time, 0);
  r.dispose();
});
test('older assets with no duck still play their DJ loop', () => {
  const { reaction: r } = fixture(false);
  assert.equal(approaching(r), false);
  r.update(.2);
  assert.equal(r.idle.time, .2);
  r.dispose();
});

test('actual mission GLB clips bind, duck, and return without missing targets', async () => {
  const { readFileSync } = await import('node:fs');
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const bytes = readFileSync(new URL('../public/models/mission_interior4.glb', import.meta.url));
  const jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
  const binaryStart = 20 + jsonLength;
  const binary = bytes.subarray(binaryStart + 8, binaryStart + 8 + bytes.readUInt32LE(binaryStart));
  // Keep the actual nodes, transforms, accessors and animation data, but omit
  // render-only assets so this regression runs in Node without a GPU/DOM.
  for (const node of json.nodes) { delete node.mesh; delete node.skin; delete node.extensions; }
  for (const key of ['meshes','skins','images','textures','materials','extensions','extensionsUsed','extensionsRequired']) delete json[key];
  json.buffers[0].uri = `data:application/octet-stream;base64,${binary.toString('base64')}`;
  if (!globalThis.ProgressEvent) globalThis.ProgressEvent = class { constructor(type, init) { this.type = type; Object.assign(this, init); } };
  const gltf = await new GLTFLoader().parseAsync(JSON.stringify(json), '');
  // As DJAnimation.jsx does: the room's own clips, or the spare ones if its export left them out.
  const own = findDJClips(gltf.animations);
  const spare = readFileSync(new URL('../public/models/dj_clips.glb', import.meta.url));
  const { animations } = own.idle || own.quietIdle ? gltf
    : await new GLTFLoader().parseAsync(spare.buffer.slice(spare.byteOffset, spare.byteOffset + spare.byteLength), '');
  const r = createDJReaction(gltf.scene, animations);
  assert.ok(r);
  assert.ok(r.duck);
  assert.notEqual(r.quietIdle, r.idle, 'actual GLB has its separate idle clip');
  assert.equal(r.variations.length, 2, 'actual GLB has bored and looking clips');
  r.update(0);
  gltf.scene.updateMatrixWorld(true);
  const head = gltf.scene.getObjectByName('Head');
  const origin = head.getWorldPosition(new THREE.Vector3());
  r.setThreatBounds(new THREE.Box3(origin.clone().addScalar(-.25), origin.clone().addScalar(.25)));
  const standingY = origin.y;
  assert.equal(r.observeProjectile(origin.clone().add(new THREE.Vector3(0, 0, 1)), new THREE.Vector3(0, 0, -8)), true);
  let minHeadY = Infinity;
  const duration = r.duck.getClip().duration;
  for (let t = 0; t < duration; t += 1/60) {
    r.update(1/60); gltf.scene.updateMatrixWorld(true);
    minHeadY = Math.min(minHeadY, head.getWorldPosition(new THREE.Vector3()).y);
  }
  assert.ok(minHeadY < standingY - .1, 'the exported duck lowers the head');
  for (let i = 0; i < 30; i++) r.update(1/60);
  assert.equal(r.state, 'idle');
  r.dispose();
});

function quietFixture() {
  const model = new THREE.Group();
  const head = new THREE.Object3D(); head.name = 'Head'; model.add(head);
  const clips = ['ListenToMusic', 'idle', 'bored', 'looking', 'ducking'].map((name, i) =>
    new THREE.AnimationClip(name, 1, [new THREE.NumberKeyframeTrack('Head.position[y]', [0, .5, 1], [2, 2 - i * .1, 2])]));
  const r = createDJReaction(model, clips, { musicPlaying: false, random: () => 0 });
  r.setThreatBounds(new THREE.Box3(new THREE.Vector3(-.3, 1.5, -.3), new THREE.Vector3(.3, 2.2, .3)));
  return r;
}
function advance(r, seconds) {
  for (let t = 0; t < seconds; t += 1/60) r.update(Math.min(1/60, seconds - t));
}
test('music off starts the quiet idle and loops without DJing', () => {
  const r = quietFixture();
  assert.equal(r.activeAction, r.quietIdle);
  advance(r, 4.5);
  assert.equal(r.state, 'idle');
  assert.ok(Math.abs(r.quietIdle.time - .5) < 1e-5);
  assert.equal(r.idle.time, 0);
  r.dispose();
});
test('quiet mode occasionally plays bored and looking exactly once, separated by idle', () => {
  const r = quietFixture();
  advance(r, 12.1);
  assert.equal(r.state, 'variation');
  const first = r.activeAction;
  assert.equal(first.loop, THREE.LoopOnce);
  advance(r, 1.5);
  assert.equal(r.state, 'idle');
  assert.equal(r.activeAction, r.quietIdle);
  advance(r, 12);
  assert.equal(r.state, 'variation');
  assert.notEqual(r.activeAction, first);
  r.dispose();
});
test('music starts during a variation and prevents quiet variations while playing', () => {
  const r = quietFixture(); advance(r, 12.2);
  r.setMusicPlaying(true); advance(r, .4);
  assert.equal(r.activeAction, r.idle);
  assert.equal(r.state, 'idle');
  advance(r, 30);
  assert.equal(r.activeAction, r.idle);
  r.setMusicPlaying(false); advance(r, .4);
  assert.equal(r.activeAction, r.quietIdle);
  r.dispose();
});
test('duck interrupts a quiet variation and honors music changes during the duck', () => {
  const r = quietFixture(); advance(r, 12.2);
  assert.equal(approaching(r), true);
  r.setMusicPlaying(true);
  assert.equal(r.activeAction, r.duck);
  advance(r, 1.4);
  assert.equal(r.state, 'idle');
  assert.equal(r.activeAction, r.idle);
  r.dispose();
});
test('duck returns to quiet idle when music is off', () => {
  const r = quietFixture(); approaching(r); advance(r, 1.4);
  assert.equal(r.state, 'idle');
  assert.equal(r.activeAction, r.quietIdle);
  r.dispose();
});
test('rapid music toggles retain normalized blend weights and latest requested mode', () => {
  const r = quietFixture();
  for (let i = 0; i < 10; i++) {
    r.setMusicPlaying(i % 2 === 0); r.update(.07);
    const sum = [r.idle, r.quietIdle, r.duck, ...r.variations].reduce((n,a) => n + a.getEffectiveWeight(), 0);
    assert.ok(Math.abs(sum - 1) < 1e-6);
  }
  advance(r, .4);
  assert.equal(r.activeAction, r.quietIdle);
  assert.equal(r.quietIdle.getEffectiveWeight(), 1);
  r.dispose();
});
