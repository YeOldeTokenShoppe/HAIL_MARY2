// Virgil, the office cat, who guides Pitch Bot on /trade. A flat picture everywhere, so no 3D head.
// All positions are pixels in the picture, from its top left. carny.js explains each field.

export const virgil = {
  id: "virgil",
  nod: 0, // Only his mouth moves when he talks. His head bobbed on every syllable (Michelle, Dec 28, 2026).
  skin: "#02100e",
  // What his face does while he says each line in press/virgil.js. The rest he says straight.
  acting: {
    virgil_rules_01: [["", "smile"], ["I sit on", "neutral"]],
    virgil_rules_02: [["", "scowl"], ["Your job", "neutral"]],
    virgil_rules_08: [["", "scowl"], ["Judge the", "neutral"]],
    virgil_rules_09: [["", "smile"]],
    virgil_after_04: [["", "neutral"], ["When you're", "smile"]],
  },
  portrait: {
    picture: "/cameo_kitty.webp",
    size: [741, 721],
    cutout: true, // the picture has a see-through background
    mouth: {
      center: [354, 486], // where the two halves of his lip meet, under the nose
      halfWidth: 40,
      bow: -14, hook: 14, // his closed lip is a shallow w
      lipDrop: 21,
      lipLift: 2,
      jawDrop: 11,
      jawBlend: 14,
      jawEnd: [28, 70], // below his chin is chest fur, which stays put
      corner: 0.75,
      purse: [-1, 0, -1, 0], // his lips never purse
      colors: { throat: "#4a1c20", tongue: "#d58a86", teeth: "#4a1c20" }, // no row of teeth on a cat
    },
    eyes: [[219, 305, 320, 56, 0.2], [403, 489, 320, 56, -0.2]],
    almondEyes: true, // the last number of each is how much it slants
    lidGap: 3,
    brow: { centerX: 354, halfWidth: 160, y: [225, 275, 308, 320], travel: 7, tilt: 7 },
    smile: { travel: 5, bandY: [7, 20] },
    head: { center: [354, 300], radius: [300, 290], pivot: [354, 640] },
  },
};
