// The fortune teller in her wagon on /hailmary. All positions are pixels in the picture, from
// its top left. carny.js explains each field.

export const fortunes = {
  id: "fortunes",
  picture: "/images/fortune_face.webp",
  size: [1000, 1261],
  skin: "#f7d5ba",
  tint: [1.06, 0.9, 0.85],
  mouth: {
    center: [529, 964],
    halfWidth: 126,
    line: { color: "#80594f", width: 9 }, // her lips are painted without a line between them
    lips: 1.3, // her painted lips end this many half widths out
    lipDrop: 56,
    lipLift: 16,
    jawDrop: 13,
    jawBlend: 125,
    corner: 0.5,
  },
  eyes: [
    [147, 373, 467, 120],
    [692, 893, 483, 109],
  ],
  brow: { centerX: 536, halfWidth: 440, y: [205, 258, 436, 468], travel: 22, tilt: 22 },
  smile: { travel: 28, bandY: [40, 110] },
  head: { center: [530, 660], radius: [540, 680], pivot: [530, 1360] },

  acting: {
    fortunes_greet_first_01: [["", "surprised"], ["Sit.", "neutral"], ["The ball has", "smile"], ["even if you", "scowl"]],
    fortunes_greet_first_02: [["", "scowl"], ["The field sends", "neutral"], ["Give me your eyes", "surprised"], ["and I will tell", "smile"]],
    fortunes_greet_return_01: [["", "smile"], ["The ball has", "frown"], ["and now I see", "surprised"], ["Sit.", "smile"]],
    fortunes_greet_return_02: [["", "scowl"], ["I like that", "smile"], ["It means", "neutral"], ["still negotiable", "smile"]],
    fortunes_greet_return_03: [["", "neutral"], ["Every well", "surprised"], ["and I am the only", "smile"]],
    fortunes_greet_return_04: [["", "frown"], ["The field grows", "neutral"], ["So do I", "smile"]],
    fortunes_greet_frequent_01: [["", "smile"], ["The tourists", "scowl"], ["Sit.", "smile"]],
    fortunes_greet_frequent_02: [["", "neutral"], ["I could do", "smile"], ["Tonight", "scowl"], ["let us read", "surprised"]],
  },

  mesh: {
    face: "Face3",
    hides: ["Face1", "Face2"], // painted face; eyes and brows
    // The outline of her face from the middle of the hairline, then her nose.
    points: [
      [0.492, 0, 541, 96], [0.408, 0.011, 453, 103], [0.31, 0.023, 350, 111], [0, 0.062, 18, 137],
      [0.029, 0.614, 57, 779], [0.152, 0.9, 189, 1096], [0.487, 1, 528, 1198], [0.834, 0.907, 843, 1065],
      [0.965, 0.619, 959, 770], [1, 0.093, 996, 240], [0.489, 0.624, 533, 780],
    ],
    triangles: Array.from({ length: 10 }, (_, i) => [10, i, (i + 1) % 10]).flat(),
  },
};
