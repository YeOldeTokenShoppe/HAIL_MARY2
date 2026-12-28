// Detective Marisol on /trade: the head at her desk, and the close-up on phones. All positions are
// pixels in each picture, from its top left. carny.js explains each field.
// Her eyepiece is a 3D piece that covers her left eye, so the picture has the plain face under it.

export const marisol = {
  id: "marisol",
  picture: "/images/marisol_face.webp",
  size: [1000, 1346],
  skin: "#b89a86",
  tint: [2.05, 1.85, 1.75],
  tintPicture: true,
  keepDark: true, // or her black eye and brown brow would fade
  mouth: {
    center: [490, 946],
    halfWidth: 118,
    slant: -3,
    lips: 1.24, // her painted lips end this many half widths out
    lipDrop: 54,
    lipLift: 14,
    jawDrop: 12,
    jawBlend: 140,
    corner: 0.5,
    colors: { throat: "#2b1216", tongue: "#8a4038", teeth: "#e6dccb" },
  },
  eyes: [
    [122, 328, 462, 111],
    [642, 844, 457, 106],
  ],
  brow: { centerX: 483, halfWidth: 450, y: [215, 262, 420, 452], travel: 22, tilt: 22 },
  smile: { travel: 26, bandY: [40, 92] },
  head: { center: [488, 640], radius: [540, 760], pivot: [488, 1440] },

  // What her face does while she says each line in tradeLines.js.
  acting: {
    marisol_pitch_found: [["", "smile"], ["The amounts", "neutral"], ["This is evidence", "smile"]],
    marisol_pitch_partial: [["", "neutral"], ["then it disappears", "surprised"], ["That does not", "neutral"], ["it means the pitch", "scowl"]],
    marisol_pitch_nothing: [["", "frown"], ["Absence is", "neutral"]],
    marisol_pitch_shallow: [["", "scowl"], ["From the money", "neutral"], ["I can't verify", "frown"]],
    marisol_lobby_01: [["", "neutral"], ["Read", "smile"]],
    marisol_lobby_02: [["", "neutral"], ["it's clean", "smile"], ["Mostly", "scowl"]],
    marisol_lobby_03: [["", "frown"], ["Last sync", "neutral"], ["Don't quote", "scowl"]],
    marisol_lobby_04: [["", "frown"], ["I have receipts", "smile"], ["Sit down", "neutral"]],
    marisol_lobby_05: [["", "neutral"], ["That's the", "smile"]],
  },

  mesh: {
    face: "Detective_Face2",
    hides: ["Detective_Face1", "Detective_Eyes"],
    points: [
      [1, 0.119, 958, 209], [0.915, 0.696, 948, 756], [0.499, 0, 482, 102], [0.473, 0.653, 489, 774],
      [0.767, 0.966, 836, 1080], [0.594, 0.806, 634, 932], [0.551, 0.768, 585, 894], [0.47, 0.743, 490, 880],
      [0.561, 0.801, 597, 932], [0.466, 0.84, 489, 997], [0.591, 0.84, 634, 970], [0.46, 1, 492, 1201],
      [0.035, 0.64, 29, 780], [0, 0.084, 16, 216], [0.157, 0.919, 152, 1102], [0.339, 0.788, 347, 939],
      [0.385, 0.756, 397, 899], [0.373, 0.788, 384, 938], [0.339, 0.821, 347, 978],
    ],
    triangles: [
      0, 1, 2, 2, 1, 3, 4, 5, 1, 1, 5, 6, 1, 6, 3, 7, 8, 9, 10, 9, 8, 9, 10, 4, 9, 4, 11, 4, 10, 5, 5, 10, 8,
      5, 8, 6, 6, 8, 7, 6, 7, 3, 3, 12, 2, 2, 12, 13, 14, 12, 15, 15, 12, 16, 16, 12, 3, 16, 3, 7, 16, 7, 17, 16, 17, 15,
      17, 7, 9, 15, 17, 18, 18, 17, 9, 18, 9, 14, 18, 14, 15, 14, 9, 11,
    ],
  },

  // The flat picture on phones: her head and shoulders, with the eyepiece on.
  portrait: {
    picture: "/thumbnail_marisol.png",
    size: [636, 608],
    skin: "#000000",
    mouth: {
      center: [338, 409], halfWidth: 31, slant: 3.5, lipDrop: 15, lipLift: 4, jawDrop: 3, jawBlend: 24, corner: 0.5,
      purse: [14, 24, 10, 20], colors: { throat: "#2b1216", tongue: "#8a4038", teeth: "#e6dccb" },
    },
    eyes: [[261, 308, 267, 46]], // 10 taller than painted, because a shut eye keeps a 13 pixel line
    lidGap: 3,
    brow: { centerX: 338, halfWidth: 90, y: [200, 212, 264, 270], travel: 5, tilt: 5, until: [334, 341] },
    smile: { travel: 6, bandY: [9, 24] },
    head: { center: [335, 330], radius: [230, 300], pivot: [335, 640] },
  },
};
