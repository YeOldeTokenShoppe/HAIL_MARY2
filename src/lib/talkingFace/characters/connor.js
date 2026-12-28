// Connor on /trade: the head at his desk, and the close-up on phones. All positions are pixels in
// each picture, from its top left. carny.js explains each field.

export const connor = {
  id: "connor",
  picture: "/images/connor_face.webp",
  size: [1000, 1202],
  skin: "#a09080",
  tint: [1.6, 1.45, 1.4],
  mouth: {
    center: [483, 888],
    halfWidth: 121, // as painted
    widen: [1.35, 184], // times wider than painted; the plain skin beside it ends this far out
    lipDrop: 62,
    lipLift: 16,
    jawDrop: 14,
    jawBlend: 130,
    corner: 0.45,
  },
  eyes: [
    [179, 317, 291, 75, 0.12],
    [641, 783, 287, 77, -0.12],
  ],
  brow: { centerX: 476, halfWidth: 460, y: [40, 120, 325, 368], travel: 24, tilt: 24 },
  smile: { travel: 26, bandY: [30, 74] },
  head: { center: [476, 600], radius: [540, 700], pivot: [476, 1300] },
  // What his face does while he says each line in tradeLines.js.
  acting: {
    connor_pitch_found: [["", "smile"], ["not just", "scowl"], ["Now we can", "neutral"]],
    connor_pitch_partial: [["", "neutral"], ["but a thin", "frown"]],
    connor_pitch_nothing: [["", "surprised"], ["That does not", "neutral"], ["it makes", "scowl"]],
    connor_pitch_shallow: [["", "scowl"], ["I can show", "neutral"], ["but a rising", "smile"]],
    connor_lobby_01: [["", "smile"], ["The others", "neutral"], ["I will tell", "smile"]],
    connor_lobby_02: [["", "scowl"], ["Of course", "smile"]],
    connor_lobby_03: [["", "neutral"], ["You want", "surprised"], ["Everybody", "smile"]],
    connor_lobby_04: [["", "scowl"], ["Sit down", "neutral"], ["I've been", "frown"]],
  },

  // The same face layout as the carny's.
  mesh: {
    face: "Face2",
    hides: ["Face1", "Eyes", "Eyes_1", "Pupil_L", "Pupil_R"],
    points: [
      [0.483, 0, 476, 2], [0, 0.101, 28, 100], [1, 0.065, 952, 80],
      [0.037, 0.496, 56, 551], [0.979, 0.476, 921, 553], [0.489, 0.492, 473, 571],
      [0.495, 0.684, 473, 811], [0.299, 0.701, 291, 816], [0.705, 0.695, 666, 820],
      [0.313, 0.825, 301, 965], [0.698, 0.821, 657, 970], [0.5, 0.839, 473, 997],
      [0.91, 0.896, 842, 1052], [0.123, 0.9, 131, 1038], [0.505, 1, 474, 1191],
    ],
    triangles: [
      5, 3, 6, 6, 3, 7, 3, 13, 7, 7, 13, 9, 9, 13, 11, 13, 14, 11, 11, 6, 9, 6, 7, 9, 1, 3, 0, 3, 5, 0,
      5, 6, 4, 6, 8, 4, 4, 8, 12, 8, 10, 12, 10, 11, 12, 14, 12, 11, 8, 6, 10, 6, 11, 10, 5, 4, 0, 4, 2, 0,
    ],
  },

  // The flat picture on phones: his head and shoulders.
  portrait: {
    picture: "/thumbnail_connor.png",
    size: [580, 612],
    skin: "#000000",
    mouth: { center: [293, 394], halfWidth: 54, bow: 8, lipDrop: 26, lipLift: 7, jawDrop: 5, jawBlend: 36, corner: 0.5, purse: [18, 30, 14, 24] },
    // Heights are 10 more than painted, because a shut eye keeps a 13 pixel line.
    eyes: [[225, 259, 248, 34, 0.22], [336, 370, 254, 32, -0.16]],
    brow: { centerX: 296, halfWidth: 105, y: [184, 200, 258, 274], travel: 7, tilt: 8 },
    smile: { travel: 10, bandY: [13, 32] },
    head: { center: [293, 300], radius: [250, 330], pivot: [293, 640] },
  },
};
