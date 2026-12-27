// Some vendor models were exported with every pose merged into one long animation. This cuts
// that back into the separate clips the page asks for by name.

import * as THREE from "three";

const FPS = 30;

// The chaplain: seconds into his one animation. He stands calmly only at the end. From 7.4 to
// 12.4 he shades his eyes to look around; left out, because his hand covers his mouth.
export const CHAPEL_CUTS = {
  preaching: [0.2, 7.4],
  yelling: [12.4, 18.4],
  idle: [18.7, 20.8, "there-and-back"],
};

// A clip the model already has by that name always wins, so a fuller export just works.
export function withCuts(animations, cuts) {
  if (!cuts || animations.length !== 1) return animations;
  const [whole] = animations;
  const made = Object.entries(cuts).map(([name, [from, to, mode]]) => {
    const clip = THREE.AnimationUtils.subclip(whole, name, from * FPS, to * FPS, FPS);
    return mode ? thereAndBack(clip) : clip;
  });
  return made;
}

// Plays forward and then in reverse, so a short clip loops without a jump.
function thereAndBack(clip) {
  const end = clip.duration;
  const tracks = clip.tracks.map((track) => {
    const size = track.getValueSize();
    const times = [...track.times];
    const values = [...track.values];
    for (let i = times.length - 2; i >= 0; i--) {
      times.push(2 * end - track.times[i]);
      values.push(...track.values.slice(i * size, (i + 1) * size));
    }
    return new track.constructor(track.name, times, values);
  });
  return new THREE.AnimationClip(clip.name, 2 * end, tracks);
}
