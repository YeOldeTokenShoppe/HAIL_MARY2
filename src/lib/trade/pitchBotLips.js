import * as THREE from "three";
import { setPitchBotDrawnMouth } from "./pitchBotExpressions";
import { followMouth } from "./pitchBotFaceState";

// BODY 3'S MOUTH. One white shape that opens, widens and rounds, in place of her three mouth plates
// (closed, mid, open). It hangs where they do, on her head bone, and wears the same glowing material.
// The plates stay in the model file, hidden. Her eyes and brows are still plates.
//
// It reads the voice and nothing else, so it can't give a deal away (VC_GAME.md §1 rule 3).

// All in her plates' own units, where the closed mouth is 0.056 wide.
const MOUTH = {
  middle: 1.5285, // Height on the face.
  half: 0.0272, // Half the width.
  wider: 0.18, rounder: 0.4, // Change in width for "ee" and for "oh".
  top: [0.0050, 0.0040], // Upper lip, up from the middle: shut, and how much more when open.
  bottom: [0.0066, 0.0145], // Lower lip, down from the middle.
  inTop: [0.0003, 0.0030], inBottom: [0.0006, 0.0128], // The dark inside. Shut, it is a thin line.
  inHalf: 0.78, // Its width, as part of the whole.
  dip: 0.14, // The notch in the upper lip, as in her open plate.
};
// How far forward her face is there, fitted to the plates: it curves away to the sides and the chin.
const depth = (x, height) => 0.1146 - 8 * x * x + 0.15 * (height - 1.529);

const COLUMNS = 41;
const DARK = "#04090b";
const pose = { open: 0, wide: 0, last: 0 };
const state = { mesh: null, drawn: "" };

/** Writes the mouth into `out`: four rows of points, from the top of the upper lip down. */
export function shapeLips(out, open, wide) {
  const round = Math.max(0, -wide) * Math.min(1, open * 2.5); // A shut mouth doesn't purse.
  const half = MOUTH.half * (1 + Math.max(0, wide) * MOUTH.wider - round * MOUTH.rounder);
  const inHalf = half * MOUTH.inHalf;
  const full = 0.85 - 0.3 * Math.max(round, Math.min(1, open)); // Lower is rounder.
  const at = ([shut, more]) => shut + more * open;
  const top = at(MOUTH.top) + round * 0.0035;
  const inTop = at(MOUTH.inTop) + round * 0.0028;
  for (let i = 0; i < COLUMNS; i++) {
    const s = -Math.cos((Math.PI * i) / (COLUMNS - 1));
    const arc = Math.max(0, 1 - s * s) ** full;
    const notch = 1 - MOUTH.dip * Math.exp(-((s / 0.2) ** 2));
    const rows = [
      [s * half, top * arc * notch],
      [s * inHalf, inTop * arc],
      [s * inHalf, -at(MOUTH.inBottom) * arc],
      [s * half, -at(MOUTH.bottom) * arc],
    ];
    rows.forEach(([x, up], row) => {
      const height = MOUTH.middle + up;
      const k = (row * COLUMNS + i) * 3;
      out[k] = x;
      out[k + 1] = depth(x, height);
      out[k + 2] = -height; // Up is -z in her plates.
    });
  }
}

/** Call after the plates are found and lined up, and before applyPitchBotHolo. */
export function initPitchBotLips(root, spec) {
  disposePitchBotLips();
  const plate = spec && root?.getObjectByName(spec.over);
  if (!plate) return false;

  const geometry = new THREE.BufferGeometry();
  const points = new Float32Array(COLUMNS * 4 * 3);
  shapeLips(points, 0, 0);
  geometry.setAttribute("position", new THREE.BufferAttribute(points, 3).setUsage(THREE.DynamicDrawUsage));
  const facing = new Float32Array(points.length);
  for (let i = 1; i < facing.length; i += 3) facing[i] = 1;
  geometry.setAttribute("normal", new THREE.BufferAttribute(facing, 3));
  const faces = [];
  const fillBetween = (row) => {
    for (let i = 0; i < COLUMNS - 1; i++) {
      const a = row * COLUMNS + i;
      const b = a + COLUMNS;
      faces.push(a, b, a + 1, a + 1, b, b + 1);
    }
  };
  fillBetween(0); // Upper lip.
  fillBetween(2); // Lower lip.
  const lips = faces.length;
  fillBetween(1); // Inside.
  geometry.setIndex(faces);
  geometry.addGroup(0, lips, 0);
  geometry.addGroup(lips, faces.length - lips, 1);

  const inside = new THREE.MeshBasicMaterial({ color: DARK, side: THREE.DoubleSide });
  inside.name = "Mouth_Inside_MAT";
  inside.userData.holoSkip = true; // See applyPitchBotHolo.
  const mesh = new THREE.Mesh(geometry, [plate.material, inside]);
  mesh.name = "Drawn_Mouth";
  mesh.frustumCulled = false;
  Object.assign(mesh.userData, { agentId: plate.userData.agentId, clickable: plate.userData.clickable });
  mesh.position.copy(plate.position);
  mesh.quaternion.copy(plate.quaternion);
  mesh.scale.copy(plate.scale);
  plate.parent.add(mesh);

  state.mesh = mesh;
  setPitchBotDrawnMouth(mesh);
  return true;
}

/** Once a frame, after tickPitchBotFaceState. Does nothing on the other bodies. */
export function tickPitchBotLips() {
  if (!state.mesh) return;
  followMouth(pose);
  const now = `${pose.open.toFixed(3)} ${pose.wide.toFixed(3)}`;
  if (now === state.drawn) return;
  state.drawn = now;
  const { position } = state.mesh.geometry.attributes;
  shapeLips(position.array, pose.open, pose.wide);
  position.needsUpdate = true;
}

export function disposePitchBotLips() {
  if (state.mesh) {
    setPitchBotDrawnMouth(null);
    state.mesh.removeFromParent();
    state.mesh.geometry.dispose();
  }
  Object.assign(state, { mesh: null, drawn: "" });
  Object.assign(pose, { open: 0, wide: 0, last: 0 });
}
