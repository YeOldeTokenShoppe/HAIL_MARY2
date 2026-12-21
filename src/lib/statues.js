// lib/statues.js
//
// The statues a supporter can become patron saint of. Shared by server
// and client, so: plain data only, no imports.
//
// Slot ids are the keys the scenes already use:
//   fountain  -> 'statue01'..'statue10'  (Statue01..10 nodes in the
//                fountain model; see the close-up code in fountain.html)
//   interior  -> 'gallery1'..'gallery7'  (the seven gallery statues;
//                "Gallery Statue N" in mission-interior/statueDisplays.mjs)

export const STATUE_PRICE_USD = 100; // per year
export const PATRON_NAME_MAX = 32;
export const PATRON_DEDICATION_MAX = 80;

const pad = (n) => String(n).padStart(2, '0');

export const STATUE_SLOTS = [
  ...Array.from({ length: 10 }, (_, i) => ({
    id: `statue${pad(i + 1)}`,
    location: 'fountain',
    label: `Fountain Statue ${i + 1}`,
  })),
  ...Array.from({ length: 7 }, (_, i) => ({
    id: `gallery${i + 1}`,
    location: 'mission-interior',
    label: `Gallery Statue ${i + 1}`,
  })),
];

// ---- Statue catalog -------------------------------------------------------
// Alternative statues a patron can stand in their niche instead of the one
// that is there. Included in the patronage price; any number of patrons
// can pick the same one. Empty catalog = the picker never shows.
//
// To add one:
//   1. Export the statue alone as a GLB into public/models/statues/
//      (Y-up, facing +Z, origin at the centre of its base; any size. The
//      scene scales it to the niche statue's height, puts its origin over
//      the plinth and turns it to face out. Draco compression is fine.)
//   2. Optionally add a portrait (2:3) thumbnail to public/images/statues/
//   3. Add an entry here. `id` is stored on patronages, so never rename
//      or reuse one; to retire a statue, delete its entry and patrons who
//      chose it fall back to the original.
//
//   { id: 'weeping-angel', name: 'Weeping Angel',
//     model: '/models/statues/weeping-angel.glb',
//     thumb: '/images/statues/weeping-angel.webp' },
//
// Optional fine-tuning per statue (find values live in the fountain's
// browser console with statueTune('id', { ... }), which prints the line):
//   scale: 0.95            multiplier on the automatic height fit
//   offset: [0, 0, 0.03]   metres [right, up, forward], facing the statue
//   turn: 5                degrees, + = anticlockwise seen from above
export const STATUE_CATALOG = [
  // `name` is only a label: rename freely. `id` is stored on patronages.
  { id: 'angel-male', name: 'Angel', model: '/models/statues/angel_male.glb', thumb: '/images/statues/angel.webp' },
  { id: 'asian-male', name: 'Sage', model: '/models/statues/asian_male.glb', thumb: '/images/statues/sage.webp' },
  { id: 'audit', name: 'Auditor', model: '/models/statues/audit.glb', thumb: '/images/statues/audit.webp' },
  { id: 'bird', name: 'Dove', model: '/models/statues/bird.glb', thumb: '/images/statues/bird.webp' },
  { id: 'goblet', name: 'Chalice Bearer', model: '/models/statues/goblet.glb', thumb: '/images/statues/goblet.webp' },
  { id: 'black-female', name: 'Candle Bearer', model: '/models/statues/black_female.glb', thumb: '/images/statues/black_female.webp' },
  { id: 'simplicity', name: 'Simplicity', model: '/models/statues/simplicity.glb', thumb: '/images/statues/simplicity.webp' },
  { id: 'ogre', name: 'Ogre', model: '/models/statues/ogre.glb', thumb: '/images/statues/ogre.webp' },
  // Seated and much broader than the standing figures: at full height he
  // would be ~0.8 m wide and deep. 0.62 is a first guess; tune in the scene.
  { id: 'bernard', name: 'Saint Bernard', model: '/models/statues/bernard.glb', thumb: '/images/statues/bernard.webp', scale: 0.62 },
];

export function getStatueDesign(id) {
  return STATUE_CATALOG.find((d) => d.id === id) || null;
}

// A patron's stored choice -> a catalog id that still exists, or null
// (the niche's original statue).
export function validDesign(id) {
  return typeof id === 'string' && getStatueDesign(id) ? id : null;
}

export const STATUE_SLOT_IDS = new Set(STATUE_SLOTS.map((s) => s.id));

export function getStatueSlot(id) {
  return STATUE_SLOTS.find((s) => s.id === id) || null;
}
