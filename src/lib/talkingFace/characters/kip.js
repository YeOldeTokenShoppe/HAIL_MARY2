// Kip, at the LT TV news desk. All positions are pixels in the picture, from its top left.
// carny.js explains each field.

export const kip = {
  id: "kip",
  picture: "/images/kip_face.webp",
  size: [1000, 1355],
  skin: "#c3b2a0",
  tint: [1.13, 1.02, 1],
  mouth: {
    center: [470, 1032],
    halfWidth: 145,
    lipDrop: 66,
    lipLift: 18,
    jawDrop: 16,
    jawBlend: 130,
    corner: 0.4,
  },
  eyes: [
    [159, 309, 472, 84],
    [630, 777, 480, 81],
  ],
  brow: { centerX: 470, halfWidth: 460, y: [120, 235, 470, 520], travel: 26, tilt: 26 },
  smile: { travel: 30, bandY: [34, 78] },
  head: { center: [470, 700], radius: [560, 760], pivot: [470, 1450] },

  acting: {}, // his expressions come with each episode's script

  // The same face layout as the carny's.
  mesh: {
    face: "Face2",
    hides: ["Face1", "Face3"], // painted face; eyes, brow and mouth
    points: [
      [0.97, 0.525, 906, 767], [0.504, 0.544, 467, 780], [0.691, 0.679, 641, 953], [0.505, 0.679, 465, 949],
      [0.505, 0.808, 465, 1111], [0.693, 0.811, 641, 1116], [0.904, 0.895, 836, 1216], [0.293, 0.679, 266, 947],
      [0.323, 0.802, 294, 1101], [0.108, 0.894, 95, 1211], [0.505, 1, 465, 1346], [0.04, 0.531, 31, 756],
      [0.499, 0, 472, 92], [1, 0.069, 941, 209], [0, 0.085, 7, 191],
    ],
    triangles: [
      0, 1, 2, 1, 3, 2, 3, 4, 2, 4, 5, 2, 5, 6, 2, 6, 0, 2, 7, 8, 3, 8, 4, 3, 9, 10, 8, 10, 4, 8, 11, 9, 7, 9, 8, 7,
      12, 1, 13, 1, 0, 13, 4, 10, 5, 10, 6, 5, 12, 14, 1, 14, 11, 1, 11, 7, 1, 7, 3, 1,
    ],
  },
};
