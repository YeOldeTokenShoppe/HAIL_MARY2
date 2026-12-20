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

export const STATUE_SLOT_IDS = new Set(STATUE_SLOTS.map((s) => s.id));

export function getStatueSlot(id) {
  return STATUE_SLOTS.find((s) => s.id === id) || null;
}
