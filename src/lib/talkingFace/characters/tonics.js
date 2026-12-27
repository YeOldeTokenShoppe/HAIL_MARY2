// The snake oil salesman at REMEDIES on /hailmary. All positions are pixels in the picture, from
// its top left. carny.js explains each field.

export const tonics = {
  id: "tonics",
  picture: "/images/snakeoil_salesman_face.webp",
  size: [1000, 1283],
  skin: "#7b6a5a", // the jaw after tinting; it shows as a hairline around the face
  tint: [0.42, 0.38, 0.36],
  tintPicture: true, // his own material glows, so the colour goes into the picture
  mouthSize: 1.3,
  mouth: {
    center: [515, 902],
    halfWidth: 198,
    bow: 14, // his closed mouth is drawn with the corners this much higher
    lips: 1.05,
    purse: [40, 80, 130, 190], // stops short of his mustache
    lipDrop: 84,
    lipLift: 24,
    jawDrop: 18,
    jawBlend: 170,
    corner: 0.45,
  },
  eyes: [
    [135, 291, 308, 74, 0.08],
    [668, 840, 340, 64, 0.06],
  ],
  brow: { centerX: 510, halfWidth: 480, y: [10, 66, 405, 500], travel: 26, tilt: 28 },
  smile: { travel: 28, bandY: [130, 270] }, // tall enough that his mustache moves as one piece
  head: { center: [510, 640], radius: [540, 700], pivot: [510, 1400] },

  acting: {
    tonics_greet_first_01: [["", "surprised"], ["Friend", "smile"], ["the single", "surprised"], ["luckiest", "smile"]],
    tonics_greet_first_02: [["", "smile"], ["Then the first", "neutral"], ["buy the second", "scowl"]],
    tonics_greet_return_01: [["", "surprised"], ["You have the look", "smile"], ["when it winks", "scowl"]],
    tonics_greet_return_02: [["", "smile"], ["One bottle", "neutral"], ["practically steers", "surprised"]],
    tonics_greet_return_03: [["", "smile"], ["Mostly", "frown"], ["The mustache", "smile"]],
    tonics_greet_return_04: [["", "surprised"], ["Dry holes", "frown"], ["I bottle luck", "smile"]],
    tonics_greet_return_05: [["", "neutral"], ["his boots", "smile"], ["and his marriage", "frown"], ["One bottle left", "surprised"]],
    tonics_greet_return_06: [["", "scowl"], ["Hope is free", "neutral"], ["I sell the bottle", "smile"]],
    tonics_greet_return_07: [["", "smile"], ["never trust", "scowl"], ["Present company", "smile"]],
    tonics_greet_return_08: [["", "neutral"], ["stand well back", "surprised"], ["That is all", "scowl"]],
    tonics_greet_return_09: [["", "neutral"], ["I improve it", "smile"], ["Small distinction", "scowl"], ["Big difference", "smile"]],
    tonics_greet_return_10: [["", "smile"], ["Statistically", "neutral"], ["Probably", "frown"]],
    tonics_greet_frequent_01: [["", "surprised"], ["For you", "smile"], ["Which is the special", "neutral"], ["Which is the price", "scowl"]],
    tonics_greet_frequent_02: [["", "surprised"], ["I would offer", "smile"], ["but loyalty", "frown"], ["is priceless", "smile"]],
  },

  mesh: {
    face: "Face2",
    hides: ["Face1"], // his painted face, brow and mustache included
    flat: true, // the mouth is cut apart in his own picture layout, so lay him out from the front
    points: [
      [0.5103, 0.4973, 515, 600], [0.0229, 0.4762, 32, 580], [0.5006, 0.6879, 524, 827], [0.2931, 0.6974, 319, 847],
      [0.085, 0.8952, 134, 1096], [0.2971, 0.8228, 331, 999], [0.4925, 0.8408, 525, 1012], [0.4845, 1.0, 518, 1218],
      [-0.0001, 0.0602, 8, 45], [0.5166, -0.0, 510, -60], [0.9523, 0.5153, 964, 604], [0.6874, 0.714, 709, 850],
      [0.8558, 0.928, 884, 1082], [0.6707, 0.8386, 699, 1001], [1.0, 0.1025, 972, 122],
    ],
    triangles: [
      0, 1, 2, 2, 1, 3, 1, 4, 3, 3, 4, 5, 5, 4, 6, 4, 7, 6, 6, 2, 5, 2, 3, 5,
      8, 1, 9, 1, 0, 9, 0, 2, 10, 2, 11, 10, 10, 11, 12, 11, 13, 12, 13, 6, 12, 6, 7, 12,
      11, 2, 13, 2, 6, 13, 0, 10, 9, 10, 14, 9,
    ],
  },
};
