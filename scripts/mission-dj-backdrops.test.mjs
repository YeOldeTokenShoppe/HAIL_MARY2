import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createDJBackdrops, backdropGeometry } from '../src/app/mission-interior/djBackdrops.mjs';
function fixture() {
  const model = new THREE.Group();
  const music = new THREE.Group(); music.name = 'DJ_Backdrop_Music';
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(4, 2), new THREE.MeshStandardMaterial());
  screen.castShadow = true; music.add(screen);
  const quiet = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial()); quiet.name = 'DJ_Backdrop_NoMusic';
  const laptop = quiet.clone(); laptop.name = 'DJ_Screen';
  model.add(music, quiet, laptop);
  return { model, music, quiet, laptop, screen };
}
test('projects on NoMusic while preserving the wall and laptop', () => {
  const { model, music, quiet, laptop, screen } = fixture();
  const laptopMaterial = laptop.material;
  const wallMaterial = quiet.material, wallGeometry = quiet.geometry;
  const c = createDJBackdrops(model);
  c.setPlaying(false); assert.equal(music.visible, false); assert.equal(quiet.visible, true);
  c.setPlaying(true); assert.equal(music.visible, false); assert.equal(quiet.visible, true);
  const projection = quiet.getObjectByName('DJ_Backdrop_Projection');
  assert.ok(projection.material.isShaderMaterial); assert.equal(projection.visible, true);
  assert.equal(quiet.material, wallMaterial); assert.equal(quiet.geometry, wallGeometry);
  assert.equal(screen.getObjectByName('DJ_Backdrop_Projection'), undefined);
  c.setPlaying(false); assert.equal(projection.visible, false); assert.equal(quiet.visible, true);
  assert.ok(projection.material.isShaderMaterial); assert.equal(laptop.material, laptopMaterial);
  assert.equal(laptop.visible, true); c.dispose();
});
test('hidden shader clock pauses and long frames are clamped', () => {
  const { model, quiet } = fixture(); const c = createDJBackdrops(model);
  const screen = quiet.getObjectByName('DJ_Backdrop_Projection');
  c.setPlaying(false); c.update(1); assert.equal(screen.material.uniforms.time.value, 0);
  c.setPlaying(true); c.update(1); assert.equal(screen.material.uniforms.time.value, .05);
  c.setPlaying(false); c.update(5); assert.equal(screen.material.uniforms.time.value, .05);
  c.dispose();
});
test('cleanup restores model and disposes only replacement resources', () => {
  const { model, music, quiet: screen } = fixture(); music.visible = false;
  const original = { material: screen.material, geometry: screen.geometry };
  const c = createDJBackdrops(model); let disposed = 0;
  const projection = screen.getObjectByName('DJ_Backdrop_Projection');
  projection.material.addEventListener('dispose', () => disposed++);
  projection.geometry.addEventListener('dispose', () => disposed++);
  c.setPlaying(true); c.dispose();
  assert.equal(disposed, 2); assert.equal(screen.material, original.material);
  assert.equal(screen.geometry, original.geometry); assert.equal(screen.getObjectByName('DJ_Backdrop_Projection'), undefined);
  assert.equal(music.visible, false);
});
test('planar coordinates keep wide, tilted screens in proportion', () => {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(4, 2));
  mesh.rotation.set(.2, .6, 0); mesh.position.set(3, 4, 2);
  const { geometry, aspect } = backdropGeometry(mesh);
  assert.ok(Math.abs(aspect - 2) < 1e-5);
  const uv = geometry.attributes.uv.array;
  assert.ok([...uv].every(v => v >= -1e-5 && v <= 1.00001));
  geometry.dispose();
});
test('older models without new backdrops remain usable', () => {
  const c = createDJBackdrops(new THREE.Group());
  c.setPlaying(true); c.update(.016); c.setPlaying(false); c.dispose();
});
