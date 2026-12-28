// The hologram girl at the prize wheel on /hailmary. All positions are pixels in the picture,
// from its top left. carny.js explains each field.

export const promos = {
  id: "promos",
  picture: "/images/holoGirl.webp",
  size: [1000, 1153],
  skin: "#a188f6",
  tint: [0.66, 0.48, 0.75],
  glowingEyes: true, // blue-white parts of the eyes skip the tint
  mouth: {
    center: [500, 757], // the seam between her lips
    halfWidth: 110,
    slant: -2,
    lips: 1.3, // her painted lips end this many half widths out
    lipDrop: 62,
    lipLift: 17,
    jawDrop: 14,
    jawBlend: 130,
    corner: 0.5,
    colors: { throat: "#1c0a35", tongue: "#b0308f", teeth: "#ece6ff" },
  },
  eyes: [
    [115, 349, 263, 110],
    [665, 880, 259, 106],
  ],
  brow: { centerX: 507, halfWidth: 440, y: [50, 86, 233, 262], travel: 20, tilt: 20 },
  smile: { travel: 36, bandY: [36, 95] },
  head: { center: [507, 566], radius: [540, 640], pivot: [507, 1216] },

  acting: {
    promos_greet_first_01: [["", "surprised"], ["Then you get", "smile"], ["and I do not", "scowl"]],
    promos_greet_first_02: [["", "surprised"], ["I am the promotions", "smile"], ["and the entire", "frown"], ["Charmed", "smile"]],
    promos_greet_return_01: [["", "smile"], ["and every miss", "surprised"], ["a reason to", "smile"]],
    promos_greet_return_02: [["", "smile"], ["Caps", "neutral"], ["it got banned", "surprised"], ["that has not", "smile"]],
    promos_greet_return_03: [["", "neutral"], ["Everyone out here", "smile"], ["That is not a", "scowl"], ["that is meteorology", "smile"]],
    promos_greet_return_04: [["", "smile"], ["tell absolutely", "surprised"], ["That last part", "neutral"], ["I care about", "smile"]],
    promos_greet_return_05: [["", "neutral"], ["so the merchandise", "frown"], ["Sit with", "scowl"]],
    promos_greet_return_06: [["", "neutral"], ["Spin my wheel", "smile"], ["Future you", "surprised"], ["and I hear", "smile"]],
    promos_greet_return_07: [["", "frown"], ["It has been", "smile"], ["which is better", "neutral"], ["and sells", "smile"]],
    promos_greet_return_08: [["", "neutral"], ["spin anyway", "smile"], ["and you are", "surprised"]],
    promos_greet_frequent_01: [["", "smile"], ["You have spun", "neutral"], ["the paint", "surprised"]],
    promos_greet_frequent_02: [["", "surprised"], ["At this point", "scowl"], ["I approve", "smile"]],
    promos_wheel_10: [["", "neutral"], ["The wheel would", "smile"]],
    promos_wheel_20: [["", "neutral"], ["I did the math", "smile"]],
    promos_wheel_30: [["", "neutral"], ["Thirty what", "surprised"], ["That is between", "scowl"]],
    promos_wheel_40: [["", "smile"], ["Nobody has", "neutral"]],
    promos_wheel_50: [["", "neutral"], ["The wheel refuses", "scowl"]],
    promos_wheel_60: [["", "smile"]],
    promos_wheel_70: [["", "smile"], ["In school", "neutral"], ["Out here", "surprised"]],
    promos_wheel_80: [["", "surprised"], ["That is our", "smile"], ["required to gasp", "surprised"]],
    promos_wheel_90: [["", "surprised"], ["Act normal", "neutral"], ["The wheel can", "smile"]],
    promos_wheel_100: [["", "surprised"], ["I want to", "smile"]],
    promos_wheel_line: [["", "frown"], ["There are no", "surprised"], ["Spin again", "smile"]],
    promos_wheel_any_01: [["", "surprised"], ["The respect", "smile"]],
    promos_wheel_any_02: [["", "neutral"], ["It does not", "scowl"]],
    promos_wheel_any_03: [["", "smile"]],
    promos_wheel_any_04: [["", "smile"]],
    promos_wheel_any_05: [["", "smile"], ["Or a ticker", "neutral"]],
    promos_wheel_any_06: [["", "frown"], ["It is better", "smile"]],
  },

  mesh: {
    face: "Face2",
    // For the LT TV head, when an export has lost Face2's layout: see faceLayout.js.
    layout: [[2.673, -0.1613, -0.996, -0.7022], [0.0267, -2.8306, 0.1645, 4.2957], [-0.1789, -0.337, -1.1849, 1]],
    hides: ["Face1", "Face3"], // painted face; eyes and brows
    // The outline of her face, clockwise from the middle of the hairline, then her nose.
    points: [
      [0.484, 0, 501, 56], [0.636, 0.026, 639, 86], [0.812, 0.013, 792, 79], [0.931, 0.042, 894, 110],
      [1, 0.063, 951, 131], [0.999, 0.283, 950, 325], [0.994, 0.549, 945, 557], [0.864, 0.893, 838, 861],
      [0.487, 1, 513, 977], [0.133, 0.896, 174, 884], [0.011, 0.567, 49, 574], [0.004, 0.311, 38, 329],
      [0, 0.098, 31, 124], [0.063, 0.07, 94, 100], [0.17, 0.032, 200, 69], [0.337, 0.038, 362, 84],
      [0.483, 0.555, 507, 568],
    ],
    triangles: Array.from({ length: 16 }, (_, i) => [16, i, (i + 1) % 16]).flat(),
  },
};
