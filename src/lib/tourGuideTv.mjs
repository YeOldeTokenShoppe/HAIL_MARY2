// The tour guide's television: a little set on a swivel stand, riding at
// the corner of the view. At each stop the rider turns to face the scene, so a
// screen fixed to the cart's nose would be out of sight just when the guide
// speaks; this one swings round with the rider, a moment behind. It shows a
// talking-face character live (lib/talkingFace), so there is no video to make.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createFaceRenderer } from './talkingFace/renderer.js';
import { createPerformer } from './talkingFace/performer.js';

const DISTANCE = 0.05;      // from the eye: nearer than the cart's rim, so the rim never cuts across it
const TALL = 0.3;           // share of the view's height, on a wide screen
const WIDE = 0.36;          // most of the view's width it may take, on a narrow one
const MARGIN = 0.06;        // gap to the right edge, as a share of the view's height
const LAG = 0.06;           // how far it may trail the rider's turn, in radians

export function createTourGuideTv({ scene, character, sharedAudio }) {
  const owned = [];
  const own = (thing) => { owned.push(thing); return thing; };
  const paint = (color, glow = 0.3, extra = {}) => own(new THREE.MeshStandardMaterial({
    color, emissive: color, emissiveIntensity: glow, roughness: 0.7, metalness: 0, flatShading: true, fog: false, ...extra,
  }));
  const red = paint('#5e1611'), brass = paint('#a87a2c', 0.35), dark = paint('#17110f', 0.2), steel = paint('#4a4d55', 0.25);

  // One unit is the set's own height.
  const tv = new THREE.Group();
  tv.name = 'TourGuideTv';
  const add = (geometry, material, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(own(geometry), material);
    mesh.position.set(x, y, z);
    mesh.frustumCulled = false;
    tv.add(mesh);
    return mesh;
  };
  add(new RoundedBoxGeometry(1, 1, 0.14, 2, 0.06), red, 0, 0, -0.07);
  add(new RoundedBoxGeometry(0.86, 0.8, 0.05, 2, 0.05), brass, 0, 0.055, 0.005);
  add(new RoundedBoxGeometry(0.8, 0.74, 0.05, 2, 0.04), dark, 0, 0.055, 0.015);

  // The picture.
  const [w, h] = character.size;
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = Math.round((320 * h) / w);
  const face = createFaceRenderer(canvas, character, { view: 'picture' });
  const performer = createPerformer({ sharedAudio });
  face.ready.catch((error) => console.warn('Tour guide face could not load', error));
  const texture = own(new THREE.CanvasTexture(canvas));
  texture.colorSpace = THREE.NoColorSpace; // nothing encodes the frame later, so show it as painted
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  const picture = own(new THREE.MeshBasicMaterial({ map: texture, fog: false }));
  const height = 0.69;
  add(new THREE.PlaneGeometry((height * w) / h, height), picture, 0, 0.055, 0.044);

  // Knobs, and a lamp that is lit while he speaks.
  const knob = new THREE.CylinderGeometry(0.03, 0.035, 0.04, 8).rotateX(Math.PI / 2);
  add(knob, brass, 0.33, -0.405, 0.01);
  add(knob, brass, 0.235, -0.405, 0.01);
  const lamp = own(new THREE.MeshBasicMaterial({ color: '#3a0a06', fog: false }));
  add(new THREE.SphereGeometry(0.02, 8, 6), lamp, -0.34, -0.405, 0.002);

  // The stand: a plate under the set, a swivel joint, and a straight post down into the cart.
  add(new THREE.BoxGeometry(0.36, 0.045, 0.13), steel, 0, -0.52, -0.08);
  add(new THREE.CylinderGeometry(0.045, 0.045, 0.1, 12), steel, 0, -0.585, -0.08);
  add(new THREE.CylinderGeometry(0.075, 0.075, 0.09, 16), dark, 0, -0.665, -0.08);
  add(new THREE.BoxGeometry(0.1, 1.4, 0.08), steel, 0, -1.4, -0.08);

  const mount = new THREE.Group();
  mount.add(tv);
  tv.rotation.set(0.03, -0.12, 0);
  scene.add(mount);

  const lagged = new THREE.Quaternion();
  const offset = new THREE.Vector3();
  let started = false, age = 0, height01 = 1;
  const self = {
    performer,
    raised: true, // false lowers the set out of sight into the cart
    // Call once the camera is in its final place for the frame.
    update(dt, camera) {
      age += dt;
      performer.update();
      // Up in about half a second, down a little slower.
      const goal = self.raised ? 1 : 0;
      height01 += Math.sign(goal - height01) * Math.min(Math.abs(goal - height01), dt / (self.raised ? 0.6 : 0.9));
      const up = height01 * height01 * (3 - 2 * height01);
      mount.visible = height01 > 0;
      if (mount.visible && age > 1 / 32) { age = 0; face.draw(performer.pose); texture.needsUpdate = true; }
      lamp.color.set(performer.speaking ? '#ff4a2a' : '#3a0a06');

      const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * DISTANCE;
      const wide = half * camera.aspect;
      const size = Math.min(TALL * 2 * half, WIDE * 2 * wide);
      const gap = MARGIN * 2 * Math.min(half, wide);
      if (!started) { started = true; lagged.copy(camera.quaternion); }
      lagged.slerp(camera.quaternion, 1 - Math.exp(-dt * 6));
      const behind = lagged.angleTo(camera.quaternion);
      if (behind > LAG) lagged.slerp(camera.quaternion, 1 - LAG / behind);
      offset.set(wide - gap - size * 0.55, -half + gap * 1.2 + size * 0.55 - (1 - up) * (size * 1.15 + gap * 1.2), -DISTANCE);
      mount.position.copy(offset.applyQuaternion(lagged)).add(camera.position);
      mount.quaternion.copy(lagged);
      mount.scale.setScalar(size);
    },
    dispose() {
      scene.remove(mount);
      performer.dispose();
      owned.forEach((thing) => thing.dispose());
    },
  };
  return self;
}
