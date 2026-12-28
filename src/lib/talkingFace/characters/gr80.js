// Saint GR80 on /trade: the head at his desk, and the close-up on phones. All positions are pixels
// in each picture, from its top left. carny.js explains each field.

export const gr80 = {
  id: "gr80",
  volume: 2, // he records about 10 dB quieter than Connor; this makes up 6, so he stays soft-spoken
  picture: "/images/gr80_face.webp",
  size: [1000, 1226],
  skin: "#8f8b87",
  tint: [1.28, 1.3, 1.3],
  glowingEyes: true, // blue-white parts of the eyes skip the tint
  mouth: {
    center: [480, 887], // inside the dark bar, which splits into his lips
    halfWidth: 182,
    lipDrop: 58,
    lipLift: 12,
    jawDrop: 12,
    jawBlend: 150,
    corner: 0.4,
    purse: [70, 130, 70, 130],
    colors: { throat: "#0b0d0e", tongue: "#1d2224", teeth: "#96938f" },
  },
  // The lit panels only. Shut, they go as dark as the frames around them.
  eyes: [
    [220, 344, 412, 67],
    [628, 752, 412, 67],
  ],
  brow: { centerX: 480, halfWidth: 440, y: [130, 215, 405, 450], travel: 20, tilt: 14 },
  smile: { travel: 24, bandY: [50, 110] },
  head: { center: [480, 640], radius: [540, 700], pivot: [480, 1320] },

  // What his face does while he says each line in tradeLines.js.
  acting: {
    gr80_pitch_found: [["", "neutral"], ["and the reviewer", "smile"]],
    gr80_pitch_partial: [["", "neutral"], ["The name is real", "scowl"]],
    gr80_pitch_nothing: [["", "frown"], ["Not hidden", "neutral"], ["We cannot", "scowl"]],
    gr80_pitch_shallow: [["", "neutral"], ["but this is outside", "frown"], ["I can flag", "neutral"]],
    gr80_lobby_01: [["", "smile"], ["Before you trust", "neutral"]],
    gr80_lobby_02: [["", "neutral"], ["Welcome", "smile"]],
    gr80_lobby_03: [["", "neutral"], ["Nothing here", "smile"]],
    gr80_lobby_04: [["", "neutral"], ["the losses. Esp", "frown"]],
  },

  mesh: {
    face: "Monk_Face2",
    hides: ["Monk_Face1", "MonkEyeL", "MonkEyeR"],
    litEyes: true, // they glow on the 3D head, as his painted ones do
    points: [
      [0.652, 0.228, 597, 366], [0.656, 0.372, 597, 511], [0.871, 0.222, 785, 380], [0.49, 0, 476, 112],
      [0.523, 0.517, 478, 658], [0.985, 0.474, 866, 642], [0.88, 0.353, 785, 503], [1, 0.053, 898, 197],
      [0.385, 0.257, 371, 370], [0.161, 0.254, 188, 352], [0.388, 0.381, 369, 509], [0, 0.097, 64, 196],
      [0.172, 0.381, 188, 503], [0.069, 0.509, 97, 642], [0.536, 0.702, 477, 861], [0.32, 0.715, 295, 870],
      [0.18, 0.902, 165, 1072], [0.334, 0.751, 304, 909], [0.539, 0.747, 479, 910], [0.556, 1, 480, 1185],
      [0.757, 0.699, 665, 870], [0.926, 0.876, 800, 1072], [0.748, 0.737, 656, 910],
    ],
    triangles: [
      0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1, 1, 4, 5, 1, 5, 6, 1, 6, 2, 2, 6, 5, 2, 5, 7, 2, 7, 3, 8, 9, 10,
      9, 8, 11, 11, 8, 3, 3, 8, 10, 3, 10, 4, 4, 10, 12, 12, 10, 9, 4, 12, 13, 13, 12, 9, 13, 9, 11, 4, 13, 14,
      14, 13, 15, 15, 13, 16, 14, 15, 17, 17, 15, 16, 14, 17, 18, 18, 17, 16, 18, 16, 19, 4, 14, 5, 5, 14, 20,
      5, 20, 21, 20, 14, 22, 20, 22, 21, 22, 14, 18, 22, 18, 21, 21, 18, 19,
    ],
  },

  // The flat picture on phones: his head and shoulders.
  portrait: {
    picture: "/thumbnail_gr80.png",
    size: [574, 570],
    skin: "#000000",
    mouth: {
      center: [290, 369], halfWidth: 46, slant: 3, bow: -3, lipDrop: 20, lipLift: 5, jawDrop: 4, jawBlend: 34, corner: 0.4,
      purse: [18, 32, 16, 28], colors: { throat: "#0b0d0e", tongue: "#1d2224", teeth: "#96938f" },
    },
    // Heights are 10 more than painted, because a shut eye keeps a 13 pixel line.
    eyes: [[237, 268, 244, 30], [334, 370, 250, 31]],
    lidGap: 3,
    brow: { centerX: 300, halfWidth: 102, y: [172, 192, 246, 260], travel: 6, tilt: 5 },
    smile: { travel: 7, bandY: [14, 32] },
    head: { center: [298, 290], radius: [230, 320], pivot: [298, 600] },
  },
};
