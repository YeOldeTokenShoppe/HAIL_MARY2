// The troll at TRADER BROS on /hailmary, a dealer in artifacts and collectibles. All positions are pixels in the picture, from its top left.
// carny.js explains each field.

export const rugs = {
  id: "rugs",
  picture: "/images/troll_face.webp",
  size: [1000, 1264],
  skin: "#8f9468",
  tint: [0.64, 0.645, 0.49],
  mouthSize: 1.25,
  // The outlines of his tusks: the mouth opens behind them.
  front: [
    [[210, 680], [237, 712], [281, 795], [303, 824], [310, 844], [299, 861], [255, 894], [184, 852], [166, 790], [175, 717]],
    [[769, 672], [806, 710], [818, 778], [806, 842], [733, 889], [691, 858], [682, 838], [710, 788], [739, 718]],
  ],
  mouth: {
    // The top edge of his jutting lower lip, right across. The lip is solid 3D, so the mouth
    // opens upward from it.
    center: [496, 834],
    halfWidth: 348,
    bow: -42, // the edge dips beside the tusks, then hooks up at the ends
    hook: 60,
    line: { color: "#4a4d2c", width: 9 },
    lips: 1,
    purse: [70, 130, 0, 12],
    lipDrop: 0,
    lipLift: 66,
    liftBlend: 158,
    jawDrop: 0,
    jawBlend: 60,
    corner: 0.3,
  },
  eyes: [
    [201, 340, 386, 94, 0.087],
    [640, 775, 380, 94, -0.108],
  ],
  brow: { centerX: 487, halfWidth: 440, y: [85, 165, 482, 610], travel: 24, tilt: 28 },
  smile: { travel: 20, bandY: [30, 90] },
  head: { center: [490, 650], radius: [540, 690], pivot: [490, 1390] },

  acting: {
    rugs_greet_first_01: [["", "surprised"], ["Welcome", "smile"], ["by people who", "frown"], ["That is how", "smile"]],
    rugs_greet_first_02: [["", "smile"], ["Looking is free", "neutral"], ["Everything after", "scowl"]],
    rugs_greet_return_01: [["", "smile"], ["Do not stare", "scowl"], ["It is competitive", "surprised"]],
    rugs_greet_return_02: [["", "surprised"], ["You wound", "frown"], ["The difference", "smile"], ["and I have", "scowl"]],
    rugs_greet_return_03: [["", "neutral"], ["Two of them", "smile"]],
    rugs_greet_return_04: [["", "neutral"], ["I have many", "smile"], ["Which would", "surprised"]],
    rugs_greet_return_05: [["", "smile"], ["Never opened", "neutral"], ["and never mentioned", "scowl"]],
    rugs_greet_return_06: [["", "neutral"], ["a story I have", "smile"]],
    rugs_greet_return_07: [["", "neutral"], ["I am a simple", "frown"], ["But my brother", "surprised"], ["and his house", "smile"]],
    rugs_greet_return_08: [["", "scowl"], ["I will not say", "neutral"], ["It would be", "smile"]],
    rugs_greet_return_09: [["", "scowl"], ["I sell what", "smile"], ["Decide which", "neutral"]],
    rugs_greet_return_10: [["", "surprised"], ["Tell me your taste", "smile"], ["discover your", "scowl"]],
    rugs_greet_frequent_01: [["", "smile"], ["it has behaved", "surprised"], ["Good", "smile"], ["Not all", "scowl"]],
    rugs_greet_frequent_02: [["", "neutral"], ["A collector", "smile"], ["and it ends", "surprised"], ["Come, there", "smile"]],
  },

  mesh: {
    face: "Face2",
    hides: ["Face1", "Face3"], // painted face; eyes, brow and tusks, which are in the picture
    flat: true, // his Face2 has no picture layout of its own, so lay it out as seen from the front
    points: [
      [0.4973, 0.0, 485, 70], [1.0, 0.0711, 939, 169], [0.0, 0.1022, 41, 179], [0.9781, 0.4844, 917,
      646], [0.5137, 0.4978, 490, 672], [0.0492, 0.5156, 77, 657], [0.9016, 0.6267, 848, 812],
      [0.5191, 0.6311, 491, 834], [0.7814, 0.6489, 735, 840], [0.1366, 0.6533, 150, 821], [0.2623,
      0.6667, 250, 847], [0.5191, 0.6578, 493, 888], [0.776, 0.68, 737, 898], [0.2678, 0.6933, 252,
      904], [0.9508, 0.6756, 881, 858], [0.0984, 0.7022, 118, 866], [0.9344, 0.7778, 867, 973],
      [0.5246, 0.7867, 497, 1018], [0.1202, 0.8044, 139, 985], [0.7978, 0.8178, 743, 1026], [0.2623,
      0.8356, 260, 1033], [0.918, 0.9067, 846, 1108], [0.1475, 0.9289, 162, 1119], [0.5355, 1.0,
      501, 1256],
    ],
    triangles: [
      0, 4, 2, 4, 0, 1, 3, 4, 1, 4, 5, 2, 19, 21, 23, 14, 3, 21, 3, 8, 4, 22, 20, 23, 10, 5, 4, 10,
      11, 13, 19, 16, 21, 16, 14, 21, 16, 19, 12, 14, 16, 12, 6, 14, 12, 8, 6, 12, 14, 6, 3, 6, 8,
      3, 20, 17, 23, 17, 19, 23, 11, 17, 13, 17, 20, 13, 19, 17, 12, 17, 11, 12, 7, 10, 4, 10, 7,
      11, 8, 7, 4, 7, 8, 12, 11, 7, 12, 5, 18, 22, 15, 18, 5, 18, 20, 22, 20, 18, 13, 18, 15, 13, 9,
      10, 13, 15, 9, 13, 10, 9, 5, 9, 15, 5,
    ],
  },
};
