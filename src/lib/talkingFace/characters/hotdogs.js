// The hot dog seller on /hailmary. All positions are pixels in the picture, from its top left.
// carny.js explains each field.

export const hotdogs = {
  id: "hotdogs",
  picture: "/images/hotdogman_face.webp",
  size: [1000, 1369],
  skin: "#4a3a36",
  tint: [1.45, 1.08, 0.78],
  mouth: {
    center: [496, 984],
    halfWidth: 228,
    slant: -11, // the line is drawn tipping up to the right, by this much at the corner
    lips: 1.03,
    purse: [26, 64, 92, 120], // stays inside the bare patch, so his beard doesn't pinch
    lipDrop: 86,
    lipLift: 24,
    jawDrop: 18,
    jawBlend: 190,
    corner: 0.45,
  },
  eyes: [
    [180, 338, 372, 84, 0.04],
    [688, 835, 392, 88, 0.08],
  ],
  brow: { centerX: 520, halfWidth: 470, y: [110, 205, 460, 570], travel: 26, tilt: 30 },
  smile: { travel: 42, bandY: [44, 110] },
  head: { center: [510, 680], radius: [540, 740], pivot: [510, 1480] },

  acting: {
    hotdogs_greet_first_01: [["", "surprised"], ["First rule", "neutral"], ["never drill", "scowl"], ["Second rule", "neutral"], ["I am the only", "smile"]],
    hotdogs_greet_first_02: [["", "smile"], ["the field is cold", "frown"], ["and the gossip", "smile"]],
    hotdogs_greet_return_01: [["", "smile"], ["The only thing", "surprised"], ["fully cooked", "smile"]],
    hotdogs_greet_return_02: [["", "smile"], ["The secret", "neutral"], ["that I never", "scowl"]],
    hotdogs_greet_return_03: [["", "scowl"], ["Technically", "neutral"], ["But why", "smile"]],
    hotdogs_greet_return_04: [["", "smile"], ["and my complete", "scowl"], ["All included", "smile"]],
    hotdogs_greet_return_05: [["", "smile"], ["The bulk", "frown"], ["but the dogs", "smile"]],
    hotdogs_greet_return_06: [["", "smile"], ["Nobody has", "neutral"], ["Yet.", "surprised"]],
    hotdogs_greet_frequent_01: [["", "surprised"], ["Of course", "smile"], ["I had it", "neutral"], ["I saw you", "smile"]],
    hotdogs_greet_frequent_02: [["", "neutral"], ["who chews", "surprised"], ["I respect", "smile"]],
  },

  mesh: {
    face: "Face2",
    hides: ["Face1"], // his painted face, brow and eyes included
    canvas: [1280, 1280], // the face uses only about half of the mesh's picture space
    // Points that show in both his painted texture and the picture: brow, beard, lips, jaw.
    points: [
      [0.5016, 0.0598, 530, 3], [0.2392, 0.1356, 12, 80], [0.7656, 0.1419, 985, 168], [0.4992,
      0.1994, 526, 24], [0.2935, 0.236, 12, 98], [0.7057, 0.236, 938, 163], [0.2313, 0.236, 12, 98],
      [0.2313, 0.252, 12, 124], [0.2935, 0.252, 12, 124], [0.4992, 0.3046, 519, 248], [0.7057,
      0.252, 942, 182], [0.7496, 0.2871, 985, 240], [0.2313, 0.3573, 12, 368], [0.2911, 0.3573, 12,
      368], [0.4992, 0.3676, 524, 389], [0.7057, 0.3573, 955, 408], [0.7656, 0.3628, 985, 436],
      [0.2313, 0.4466, 15, 648], [0.2959, 0.4681, 15, 648], [0.4992, 0.4801, 510, 646], [0.7065,
      0.4657, 962, 653], [0.7656, 0.4466, 985, 655], [0.3812, 0.5678, 224, 918], [0.4992, 0.5431,
      496, 845], [0.6164, 0.5662, 767, 899], [0.3995, 0.5949, 268, 992], [0.4992, 0.5949, 497, 984],
      [0.5981, 0.5941, 724, 970], [0.5997, 0.6427, 735, 1078], [0.4992, 0.6715, 498, 1167], [0.3971,
      0.6427, 262, 1106], [0.3325, 0.6778, 110, 1198], [0.6675, 0.6778, 885, 1145], [0.2472, 0.6699,
      85, 1190], [0.7456, 0.6778, 945, 1140], [0.4992, 0.7504, 505, 1352], [0.4992, 0.7935, 508,
      1365], [0.3987, 0.7352, 262, 1264], [0.5981, 0.7384, 700, 1264]
    ],
    triangles: [
      17, 18, 33, 33, 37, 36, 22, 18, 19, 18, 22, 33, 4, 1, 0, 1, 4, 6, 3, 4, 0, 3, 9, 8, 4, 3, 8,
      9, 13, 8, 17, 13, 18, 3, 10, 9, 10, 15, 9, 38, 34, 36, 29, 37, 30, 38, 29, 28, 31, 37, 33, 37,
      31, 30, 22, 31, 33, 12, 13, 17, 11, 15, 10, 5, 10, 3, 5, 0, 2, 5, 3, 0, 11, 5, 2, 5, 11, 10,
      15, 14, 9, 14, 13, 9, 18, 14, 19, 13, 14, 18, 38, 32, 34, 32, 38, 28, 32, 24, 34, 37, 35, 36,
      29, 35, 37, 35, 38, 36, 35, 29, 38, 31, 25, 30, 25, 31, 22, 29, 26, 28, 26, 29, 30, 25, 26,
      30, 20, 21, 34, 24, 20, 34, 20, 15, 21, 20, 24, 19, 14, 20, 19, 20, 14, 15, 13, 7, 8, 12, 7,
      13, 15, 16, 21, 11, 16, 15, 16, 11, 2, 26, 27, 28, 27, 32, 28, 32, 27, 24, 24, 23, 19, 23, 22,
      19, 27, 23, 24, 23, 27, 26, 23, 25, 22, 23, 26, 25, 7, 4, 8, 4, 7, 6
    ],
  },
};
