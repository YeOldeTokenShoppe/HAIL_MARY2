import * as THREE from "three";
import { followMouth, setFaceVoice } from "./pitchBotFaceState";

// BODY 1'S MOUTH. His face is one picture on his visor, so this keeps a copy of that picture and
// redraws only the mouth on it. The picture file and the model are never changed, and at rest he
// shows the picture exactly as it was painted.
//
// It reads the voice and nothing else, so it can't give a deal away (VC_GAME.md §1 rule 3).

const SIZE = 704; // Pixels across the copy.

// Measured from the picture, which is 1321 pixels square.
const ART = 1321;
const SMILE = { left: [508, 767], right: [813, 759], sag: 38, line: 49 };
const ERASE = { x: 405, y: 705, w: 511, h: 150 }; // The painted smile and its colour fringe.
const CLEAN_X = 20; // Bare screen from here to the left edge of the eyes, to erase it with.
const MOUTH = {
  drop: 118, // How far the bottom goes down, fully open.
  rise: 26, // How far the top flattens.
  arch: 72, // How far the top bows up for "oh".
  wider: 0.2, rounder: 0.42, // Change in width for "ee" and for "oh".
  thin: 0.3, // How much thinner the line gets, open.
};

const state = { texture: null, ctx: null, picture: null, open: 0, wide: 0, drawn: "", last: 0 };

/** Draws the face at one mouth shape: `open` 0 to 1, `wide` -1 round to +1 wide. */
export function drawFaceScreen(ctx, picture, open, wide) {
  const k = ctx.canvas.width / ART;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.shadowColor = "transparent";
  ctx.drawImage(picture, 0, 0, ctx.canvas.width, ctx.canvas.height);
  if (open < 0.02 && Math.abs(wide) < 0.05) return;

  // The screen's lines run straight across, so a bare strip beside the mouth hides it.
  const scale = picture.width / ART;
  for (let x = 0; x < ERASE.w; x += 100) {
    const w = Math.min(100, ERASE.w - x);
    ctx.drawImage(picture, CLEAN_X * scale, ERASE.y * scale, w * scale, ERASE.h * scale,
      (ERASE.x + x) * k, ERASE.y * k, w * k, ERASE.h * k);
  }

  const [lx, ly] = SMILE.left;
  const [rx, ry] = SMILE.right;
  const middle = (lx + rx) / 2;
  const round = Math.max(0, -wide) * Math.min(1, open * 2.5); // A shut mouth doesn't purse.
  const half = ((rx - lx) / 2) * (1 + Math.max(0, wide) * MOUTH.wider - round * MOUTH.rounder);
  const left = middle - half;
  const right = middle + half;
  // Each edge is one curve; its middle hangs 3/4 as far as its handles.
  const top = ((SMILE.sag - open * MOUTH.rise - round * MOUTH.arch) * 4) / 3;
  const bottom = ((SMILE.sag + open * MOUTH.drop) * 4) / 3;
  const inTop = half * (2 / 3 - 0.4 * round);
  const inBottom = half * (2 / 3 - Math.max(0.42 * Math.min(1, open * 1.5), 0.55 * round)); // Fuller at the bottom, open.

  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.lineWidth = SMILE.line * (1 - MOUTH.thin * Math.min(1, open * 2));
  ctx.strokeStyle = "#fff";
  ctx.beginPath();
  ctx.moveTo(left, ly);
  ctx.bezierCurveTo(left + inTop, ly + top, right - inTop, ry + top, right, ry);
  ctx.bezierCurveTo(right - inBottom, ry + bottom, left + inBottom, ly + bottom, left, ly);
  ctx.closePath();
  // The picture's fringe: gold to the left, blue to the right. Shadows ignore the scale above.
  ctx.shadowBlur = 30 * k;
  for (const [color, x] of [["#c98a10", -20], ["#0a86c0", 20]]) {
    ctx.shadowColor = color;
    ctx.shadowOffsetX = x * k;
    ctx.stroke();
  }
  ctx.shadowColor = "transparent";
  ctx.fillStyle = "#000";
  ctx.fill();
  ctx.stroke();
}

/** Takes over the face of a rig that has one. Call before applyPitchBotHolo, which copies its material. */
export function initPitchBotFaceScreen(root, spec, voice) {
  disposePitchBotFaceScreen();
  if (!root || !spec?.mesh) return false;
  const mesh = root.getObjectByName(spec.mesh);
  const painted = mesh?.material?.map;
  if (!painted?.image) {
    console.warn(`[PitchBot] no painted face on "${spec.mesh}"; its mouth stays still.`);
    return false;
  }
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  state.ctx = canvas.getContext("2d");
  state.picture = painted.image;
  state.texture = new THREE.CanvasTexture(canvas);
  for (const key of ["flipY", "colorSpace", "wrapS", "wrapT", "channel", "anisotropy"]) state.texture[key] = painted[key];
  mesh.material = mesh.material.clone();
  // One picture is both the colour and the light, so both have to change together.
  mesh.material.map = mesh.material.emissiveMap = state.texture;
  setFaceVoice(voice);
  drawFaceScreen(state.ctx, state.picture, 0, 0);
  return true;
}

/** Once a frame, after tickPitchBotFaceState. Does nothing on the other bodies. */
export function tickPitchBotFaceScreen() {
  if (!state.texture) return;
  followMouth(state);
  const now = `${state.open.toFixed(2)} ${state.wide.toFixed(2)}`;
  if (now === state.drawn) return;
  state.drawn = now;
  drawFaceScreen(state.ctx, state.picture, state.open, state.wide);
  state.texture.needsUpdate = true;
}

export function disposePitchBotFaceScreen() {
  state.texture?.dispose();
  Object.assign(state, { texture: null, ctx: null, picture: null, open: 0, wide: 0, drawn: "", last: 0 });
}
