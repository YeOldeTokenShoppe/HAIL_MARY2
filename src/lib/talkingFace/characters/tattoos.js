// The tattoo artist at TATTOOS on /hailmary. All positions are pixels in the picture, from its
// top left. carny.js explains each field.

export const tattoos = {
  id: "tattoos",
  picture: "/images/tattooArtist_face.webp",
  size: [1000, 1240],
  skin: "#fbe9cc",
  tint: [0.93, 0.61, 0.55],
  mouth: {
    center: [485, 896],
    halfWidth: 122,
    bow: -6, // her lips meet slightly lower at the corners
    line: { color: "#a8675a", width: 9 }, // her lips are painted without a line between them
    lips: 1.18, // her painted lips end this many half widths out
    lipDrop: 60,
    lipLift: 17,
    jawDrop: 14,
    jawBlend: 130,
    corner: 0.5,
  },
  eyes: [
    [122, 339, 424, 112, 0.04],
    [650, 845, 440, 102, 0.02],
  ],
  brow: { centerX: 492, halfWidth: 460, y: [110, 215, 392, 424], travel: 15, tilt: 17 },
  smile: { travel: 28, bandY: [40, 110] },
  head: { center: [490, 620], radius: [540, 680], pivot: [490, 1330] },

  acting: {
    tattoos_greet_first_01: [["", "smile"], ["you are standing", "scowl"]],
    tattoos_greet_first_02: [["", "surprised"], ["Then we start", "neutral"], ["Something you can hide", "smile"]],
    tattoos_greet_first_03: [["", "neutral"], ["and nobody has", "smile"], ["Nobody knows", "scowl"]],
    tattoos_greet_return_01: [["", "neutral"], ["pull something", "scowl"], ["At least mine", "smile"]],
    tattoos_greet_return_02: [["", "scowl"], ["Names come off", "frown"], ["Pick something", "neutral"]],
    tattoos_greet_return_03: [["", "neutral"], ["I have put all", "smile"], ["The tonic was", "scowl"]],
    tattoos_greet_return_04: [["", "neutral"], ["Flinch", "scowl"], ["Either way", "smile"]],
    tattoos_greet_return_05: [["", "neutral"], ["Everybody wants", "scowl"], ["It stops being", "frown"]],
    tattoos_greet_return_06: [["", "neutral"], ["People commemorate", "surprised"]],
    tattoos_greet_return_07: [["", "neutral"], ["I cannot cover", "frown"], ["but I can make", "smile"]],
    tattoos_greet_return_08: [["", "neutral"], ["I would not", "scowl"], ["I have inked", "neutral"], ["Eight of them", "smile"]],
    tattoos_greet_return_09: [["", "neutral"], ["Not me", "smile"]],
    tattoos_greet_return_10: [["", "neutral"], ["Fine.", "scowl"], ["Temples have", "smile"]],
    tattoos_greet_return_11: [["", "neutral"], ["I have not done", "surprised"], ["It is very good", "smile"]],
    tattoos_greet_return_12: [["", "neutral"], ["I said", "scowl"], ["you tell me", "smile"]],
    tattoos_greet_frequent_01: [["", "smile"], ["At this rate", "scowl"]],
    tattoos_greet_frequent_02: [["", "surprised"], ["Good", "smile"], ["who lets me", "neutral"]],
    tattoos_greet_frequent_03: [["", "neutral"], ["Yours is", "smile"]],
    tattoos_greet_frequent_04: [["", "smile"], ["Left shoulder", "neutral"], ["just under", "scowl"]],
  },

  mesh: {
    face: "Face2",
    hides: ["Face1", "Face3"], // painted face; eyes and brows
    flat: "upright", // her two models hold their heads differently
    points: [
      [0.3594, 0.7757, 346, 888], [0.1657, 0.923, 149, 1034], [0.3595, 0.8119, 345, 926], [0.4966, 0.8258, 483, 947],
      [0.4969, 1.0, 479, 1131], [0.5883, 0.7389, 578, 849], [0.4966, 0.6298, 489, 745], [0.4967, 0.7227, 485, 838],
      [0.4055, 0.7404, 393, 852], [0.3941, 0.7737, 382, 887], [0.6363, 0.7736, 624, 882], [0.5998, 0.7732, 588, 883],
      [0.6353, 0.8096, 622, 918], [0.0357, 0.6346, 27, 720], [0.8331, 0.9191, 801, 1011], [0.9649, 0.629, 922, 715],
      [1.0, 0.0893, 958, 209], [0.4969, 0.0, 503, 79], [0.0, 0.0951, 8, 154],
    ],
    triangles: [
      0, 1, 2, 2, 1, 3, 1, 4, 3, 5, 6, 7, 8, 9, 7, 7, 9, 3, 3, 9, 2, 9, 0, 2,
      10, 11, 12, 12, 11, 3, 3, 11, 7, 11, 5, 7, 10, 5, 11, 8, 0, 9, 6, 8, 7, 6, 13, 8,
      8, 13, 0, 13, 1, 0, 10, 12, 14, 14, 12, 4, 12, 3, 4, 14, 15, 10, 10, 15, 5, 15, 6, 5,
      16, 17, 15, 17, 6, 15, 6, 17, 13, 17, 18, 13,
    ],
  },
};
