// The RIDES attendant on /hailmary. All positions are pixels in the picture, from its top left.
// Plan: docs/talking-face-brief.md

export const carny = {
  id: "carny",
  picture: "/images/carny_face.webp",
  size: [1000, 1252],
  skin: "#c3aa98", // fills the edges behind the face
  // On the 3D head the scene's own light is added again. This brings the picture back to the
  // colours of his painted face, so nothing changes shade when he starts talking.
  tint: [1.32, 1.18, 1.15],
  mouth: {
    center: [490, 930],
    halfWidth: 128,
    lipDrop: 62, // how far the lower lip travels, fully open
    lipLift: 16,
    jawDrop: 14, // keep well under lipDrop, or he looks like a marionette
    jawBlend: 110,
    corner: 0.45, // 0.45 = angular low-poly mouth; 1 = pointed
  },
  // [left, right, top, height, and how much the brow above slopes, if it does]
  eyes: [
    [202, 344, 510, 68],
    [631, 770, 505, 68],
  ],
  // y: where the band that moves with the brow fades in, is full, is full until, and fades out.
  brow: { centerX: 485, halfWidth: 430, y: [215, 320, 545, 618], travel: 26, tilt: 30 },
  smile: { travel: 26, bandY: [30, 74] },
  head: { center: [487, 640], radius: [520, 700], pivot: [487, 1350] },

  // What his face does during each greeting: [the words it starts on, the expression].
  // An empty start is the beginning of the line. He goes back to neutral when the line ends.
  acting: {
    carny_greet_first_01: [["", "smile"], ["It's a roller", "surprised"], ["Two rides", "smile"], ["I ain't", "scowl"], ["but practically", "smile"]],
    carny_greet_first_02: [["", "smile"], ["You ride in", "neutral"], ["WHEN you", "surprised"]],
    carny_greet_return_01: [["", "smile"], ["Don't read it", "scowl"], ["Parts of it", "neutral"]],
    carny_greet_return_02: [["", "smile"], ["Safe as a house", "neutral"], ["Which is where", "frown"]],
    carny_greet_return_03: [["", "smile"], ["come down on a", "surprised"], ["We don't get", "frown"]],
    carny_greet_return_04: [["", "scowl"], ["That's just", "smile"], ["Into which", "surprised"]],
    carny_greet_return_05: [["", "neutral"], ["Or four", "surprised"], ["Depends", "smile"]],
    carny_greet_return_06: [["", "neutral"], ["knew right", "surprised"], ["Ain't seen", "frown"]],
    carny_greet_return_07: [["", "smile"], ["Folks come off", "neutral"], ["only they say", "scowl"]],
    carny_greet_return_08: [["", "scowl"], ["Ride's been", "neutral"], ["the calendar", "smile"]],
    carny_greet_return_09: [["", "frown"], ["Somebody's", "neutral"], ["Real important", "smile"]],
    carny_greet_return_10: [["", "neutral"], ["Clown's just", "smile"], ["Try not to", "scowl"]],
    carny_greet_frequent_01: [["", "smile"], ["Or you were", "surprised"], ["This ride makes", "frown"]],
    carny_greet_frequent_02: [["", "smile"], ["Same price as next", "surprised"], ["I went and", "smile"]],
  },

  // His 3D head. Each corner of the Face2 mesh, as [u, v, picture x, picture y], so the
  // picture's painted facets land on the real ones. Outer corners sit just inside the dark outline.
  mesh: {
    face: "Face2",
    hides: ["Face1"], // what the talking face replaces; his 3D eyes and brow are its children
    mustache: "Face3",
    points: [
      [0.501, 0, 487, 60], [0, 0.074, 56, 164], [1, 0.074, 915, 178],
      [0.037, 0.484, 78, 622], [0.963, 0.484, 890, 622], [0.501, 0.512, 487, 627],
      [0.501, 0.699, 487, 854], [0.302, 0.702, 306, 862], [0.698, 0.702, 669, 861],
      [0.314, 0.823, 315, 1010], [0.687, 0.823, 660, 1007], [0.501, 0.847, 487, 1037],
      [0.88, 0.883, 829, 1077], [0.121, 0.884, 142, 1088], [0.501, 1, 487, 1227],
    ],
    triangles: [
      5, 3, 6, 6, 3, 7, 3, 13, 7, 7, 13, 9, 9, 13, 11, 13, 14, 11, 11, 6, 9, 6, 7, 9, 1, 3, 0, 3, 5, 0,
      5, 6, 4, 6, 8, 4, 4, 8, 12, 8, 10, 12, 10, 11, 12, 14, 12, 11, 8, 6, 10, 6, 11, 10, 5, 4, 0, 4, 2, 0,
    ],
  },
};
