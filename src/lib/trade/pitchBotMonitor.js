import * as THREE from "three";
import { followMouth, getFacePressure, setFaceVoice } from "./pitchBotFaceState";

// THE MONITOR-HEADED BOT'S FACE (pitchbot4). His eyes and smile are pieces of their own in the model,
// sitting on a glass screen. The screen goes dark, the eyes glow and blink, and the smile is replaced
// by one that talks: a single line when shut, opening into a mouth.
//
// It reads the voice, a blink timer and pressure(), and nothing else (VC_GAME.md §1 rule 3).

// In metres, as the robot was built: standing straight, with the middle of its face at x = 0.
const MOUTH = {
  middle: 1.6165, // Height.
  half: 0.036, // Half the width.
  wider: 0.22, rounder: 0.45, // Change in width for "ee" and for "oh".
  smile: 0.015, // How far the middle hangs below the corners.
  drop: 0.0255, // How much further the bottom goes, fully open.
  line: [0.0043, 0.003], // Half the line's thickness: shut, open.
};
// The glass leans back below this height. The mouth sits just in front of it.
const glass = (height) => 0.1272 - Math.max(0, 1.615 - height) * 0.36;

// pressure() → [how much he smiles, how open his eyes are].
const MOODS = { cool: [1, 1], backed: [1.3, 1], rattled: [0.1, 1], cornered: [-0.55, 0.62] };
const BLINK = { seconds: 0.13, every: [2.6, 6.8] };
const EYES = { wide: 0.956, tall: 0.574 }; // Michelle's own proportions, against the pieces in the model.
const COLUMNS = 41;
// Where the middles of the eyes and the smile were then. An export can move or turn the whole model, so
// the mouth is placed by where those three are now.
const BUILT = { left: [0.0384, 1.6746, 0.12265], right: [-0.0384, 1.6746, 0.12265], smile: [0, 1.60475, 0.1197] };

const pose = { open: 0, wide: 0, last: 0 };
const state = { mouth: null, eyes: [], group: null, smile: 1, lids: 1, drawn: "", blinkAt: 0, then: 0 };

/** Writes the mouth into `out`: two strokes, each an upper and a lower row of points. */
export function shapeSmile(out, said, wide, smile) {
  const open = said ** 0.75; // It is a small mouth, so quiet sounds are shown a little bigger.
  const round = Math.max(0, -wide) * Math.min(1, open * 2.5); // A shut mouth doesn't purse.
  const half = MOUTH.half * (1 + Math.max(0, wide) * MOUTH.wider - round * MOUTH.rounder);
  const sag = MOUTH.smile * smile;
  const corner = MOUTH.middle + sag / 2 - round * 0.003;
  const top = sag * (1 - 0.75 * open) - round * 0.008;
  const bottom = sag + open * MOUTH.drop;
  const line = MOUTH.line[0] + (MOUTH.line[1] - MOUTH.line[0]) * Math.min(1, open * 2);
  const full = 1 - 0.45 * Math.min(1, open * 1.5); // The bottom is rounder when open.
  const along = (i) => -Math.cos((Math.PI * i) / (COLUMNS - 1));
  // Two strokes of even thickness, one above the opening and one below. Shut, they lie on each other.
  const strokes = [
    (s) => corner - top * Math.max(0, 1 - s * s) ** (1 - 0.4 * round),
    (s) => corner - bottom * Math.max(0, 1 - s * s) ** full,
  ];
  strokes.forEach((heightAt, stroke) => {
    for (let i = 0; i < COLUMNS; i++) {
      const s = along(i);
      const before = along(Math.max(0, i - 1));
      const after = along(Math.min(COLUMNS - 1, i + 1));
      const dx = (after - before) * half;
      const dy = heightAt(after) - heightAt(before);
      const thick = (line * Math.sqrt(1 - s ** 14)) / Math.hypot(dx, dy); // Rounded ends.
      [1, -1].forEach((side, edge) => {
        const height = heightAt(s) + side * dx * thick;
        const k = ((stroke * 2 + edge) * COLUMNS + i) * 3;
        out[k] = s * half - side * dy * thick;
        out[k + 1] = height;
        out[k + 2] = glass(height);
      });
    }
  });
}

const middleOf = (geometry) => {
  geometry.computeBoundingBox();
  return geometry.boundingBox.getCenter(new THREE.Vector3());
};

// The place and the turn of a face, from three points on it.
function frameOf(left, right, smile) {
  const across = left.clone().sub(right).normalize();
  const up = left.clone().add(right).multiplyScalar(0.5).sub(smile);
  const forward = across.clone().cross(up).normalize();
  return new THREE.Matrix4().makeBasis(across, forward.clone().cross(across), forward).setPosition(smile);
}

function mouthGeometry() {
  const geometry = new THREE.BufferGeometry();
  const points = new Float32Array(COLUMNS * 4 * 3);
  shapeSmile(points, 0, 0, 1);
  geometry.setAttribute("position", new THREE.BufferAttribute(points, 3).setUsage(THREE.DynamicDrawUsage));
  const facing = new Float32Array(points.length);
  for (let i = 2; i < facing.length; i += 3) facing[i] = 1;
  geometry.setAttribute("normal", new THREE.BufferAttribute(facing, 3));
  const faces = [];
  for (const row of [0, 2]) { // One stroke each. The dark screen shows between them.
    for (let i = 0; i < COLUMNS - 1; i++) {
      const a = row * COLUMNS + i;
      const b = a + COLUMNS;
      faces.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  geometry.setIndex(faces);
  return geometry;
}

const nextBlink = (t) => t + BLINK.every[0] + Math.random() * (BLINK.every[1] - BLINK.every[0]);

/** Call before applyPitchBotHolo. `spec` names the pieces: { screen, smile, eyes: [left, right], bone }. */
export function initPitchBotMonitor(root, spec, voice) {
  disposePitchBotMonitor();
  const smile = spec && root?.getObjectByName(spec.smile);
  if (!smile?.skeleton) return false;
  const at = smile.skeleton.bones.findIndex((bone) => bone.name === spec.bone);
  if (at < 0) return false;

  // The same glow as the other bot's lit face: bright enough for the page's bloom.
  const glow = new THREE.MeshStandardMaterial({
    color: 0x000000, emissive: new THREE.Color(0.25, 0.95, 1), emissiveIntensity: 4, side: THREE.DoubleSide,
  });
  glow.name = "Monitor_Glow_MAT";
  glow.userData.holoSkip = true; // See applyPitchBotHolo.
  const { agentId, clickable } = smile.userData;
  const add = (geometry, parent) => {
    const mesh = new THREE.Mesh(geometry, glow);
    mesh.frustumCulled = false;
    Object.assign(mesh.userData, { agentId, clickable });
    parent.add(mesh);
    return mesh;
  };

  // Hung on the head bone, undoing the bone's own resting place, so the pieces keep the model's metres.
  const group = new THREE.Group();
  group.name = "Monitor_Face";
  group.matrixAutoUpdate = false;
  group.matrix.copy(smile.skeleton.boneInverses[at]);
  smile.skeleton.bones[at].add(group);
  state.group = group;
  state.mouth = add(mouthGeometry(), group);
  const smileAt = middleOf(smile.geometry);
  smile.removeFromParent(); // Hidden isn't enough: applyPitchBotHolo would still draw its depth.

  const eyesAt = [];
  // Each eye turns about its own middle, so it can shut in place.
  for (const name of spec.eyes) {
    const painted = root.getObjectByName(name);
    if (!painted) continue;
    painted.removeFromParent();
    const geometry = painted.geometry.clone();
    const middle = middleOf(geometry);
    eyesAt.push(middle);
    geometry.translate(-middle.x, -middle.y, -middle.z);
    const eye = add(geometry, group);
    eye.position.copy(middle);
    eye.scale.x = EYES.wide;
    state.eyes.push(eye);
  }

  if (eyesAt.length === 2) {
    const built = frameOf(...["left", "right", "smile"].map((key) => new THREE.Vector3(...BUILT[key])));
    state.mouth.matrixAutoUpdate = false;
    state.mouth.matrix.copy(frameOf(...eyesAt, smileAt)).multiply(built.invert());
  }

  const screen = root.getObjectByName(spec.screen);
  if (screen) {
    screen.material = new THREE.MeshStandardMaterial({ color: 0x030607, roughness: 0.35 });
    screen.material.name = "Monitor_Glass_MAT";
    screen.material.userData.holoSkip = true;
  }
  state.screen = screen;
  setFaceVoice(voice);
  state.blinkAt = nextBlink(performance.now() / 1000);
  return true;
}

/** Once a frame, after tickPitchBotFaceState. Does nothing on the other bodies. */
export function tickPitchBotMonitor() {
  if (!state.mouth) return;
  const t = performance.now() / 1000;
  const dt = Math.min(0.1, t - state.then);
  state.then = t;
  followMouth(pose);
  const [smile, lids] = MOODS[getFacePressure()] ?? MOODS.cool;
  const ease = 1 - Math.exp(-6 * dt);
  state.smile += (smile - state.smile) * ease;
  state.lids += (lids - state.lids) * ease;

  if (t > state.blinkAt + BLINK.seconds) state.blinkAt = nextBlink(t);
  const x = (t - state.blinkAt) / BLINK.seconds;
  const shut = x > 0 && x < 1 ? Math.sin(Math.PI * x) : 0;
  for (const eye of state.eyes) eye.scale.y = EYES.tall * Math.max(0.12, state.lids * (1 - shut));

  const now = [pose.open, pose.wide, state.smile].map((v) => v.toFixed(3)).join();
  if (now === state.drawn) return;
  state.drawn = now;
  const { position } = state.mouth.geometry.attributes;
  shapeSmile(position.array, pose.open, pose.wide, state.smile);
  position.needsUpdate = true;
}

/** No face until there is a body: see the cast in CyborgTempleScene. */
export function setPitchBotMonitorHidden(hidden) {
  if (!state.group) return;
  state.group.visible = !hidden;
  if (state.screen) state.screen.visible = !hidden;
}

export function disposePitchBotMonitor() {
  state.group?.removeFromParent();
  state.mouth?.geometry.dispose();
  for (const eye of state.eyes) eye.geometry.dispose();
  Object.assign(state, { mouth: null, eyes: [], group: null, screen: null, smile: 1, lids: 1, drawn: "", blinkAt: 0, then: 0 });
  Object.assign(pose, { open: 0, wide: 0, last: 0 });
}
