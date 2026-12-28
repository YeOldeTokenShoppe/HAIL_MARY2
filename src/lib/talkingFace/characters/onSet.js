// Connor and Saint GR80 as they sit on the LT TV set. Same faces and pictures as on /trade, but
// their heads there are other models, whose Face2 is laid out a little differently.

import { connor } from "./connor.js";
import { gr80 } from "./gr80.js";

// `layout` is where each of the character's own mesh points sits on the other head, in the same order.
const onSet = (character, layout) => ({
  ...character,
  id: `${character.id}OnSet`,
  mesh: { ...character.mesh, points: character.mesh.points.map(([, , x, y], i) => [...layout[i], x, y]) },
});

// On the set he is seen from further off, so his brows move further.
// `alone` slides the brow over his eyes, which stay where they are: its top and bottom in the
// picture, and a height where the forehead is plain.
const connorSeated = {
  ...connor,
  brow: {
    ...connor.brow, travel: 40, tilt: 34,
    alone: [140, 335, 130],
    edges: [[177, 301, 321, 314], [637, 311, 785, 297]], // its lower edge, where the eyes cover it
  },
};

export const connorOnSet = onSet(connorSeated, [
  [0.494, 0], [0, 0.089], [1, 0.083], [0.021, 0.482], [0.972, 0.482], [0.488, 0.484], [0.487, 0.679],
  [0.283, 0.692], [0.697, 0.693], [0.293, 0.818], [0.686, 0.82], [0.487, 0.835], [0.894, 0.896], [0.093, 0.892],
  [0.486, 1],
]);

const gr80Seated = {
  ...gr80,
  brow: {
    ...gr80.brow, travel: 30, tilt: 22,
    alone: [225, 442, 215],
    edges: [[218, 425, 346, 425], [626, 425, 754, 425]],
    keep: [[186, 372, 398, 425], [595, 787, 398, 425]], // the frames round his eyes
  },
};

export const gr80OnSet = onSet(gr80Seated, [
  [0.66, 0.238], [0.656, 0.382], [0.87, 0.24], [0.512, 0], [0.519, 0.525], [0.957, 0.49], [0.869, 0.369],
  [1, 0.078], [0.392, 0.257], [0.161, 0.246], [0.388, 0.382], [0, 0.078], [0.165, 0.375], [0.05, 0.501],
  [0.519, 0.708], [0.296, 0.714], [0.139, 0.894], [0.308, 0.751], [0.518, 0.753], [0.516, 1], [0.728, 0.707],
  [0.871, 0.878], [0.717, 0.743],
]);
