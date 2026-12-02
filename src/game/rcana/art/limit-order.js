// Limit Order — the patient angler, an Opportunity. Three planes behind the
// plate: the peach evening sky over the teal water on the scene rung; the
// fisherman in his lawn chair on the dock, his line dropped past the surface
// to the golden hook with its "LIMIT ORDER" tag, inside the window on the
// subject rung; and the loose gold coins drifting up toward the hook,
// nearest the window. The coins float free of the line, so they take the
// prop's own rung and drift against the hook on tilt — the bite he waits for.
//
// No paths: public/TCG/rcana/limit-order/<id>.webp by convention (artPath).
import { ART_PLANES } from "../artSpec.js";

export default {
  // No `frame`: the plate follows the card's type.

  // Sky into the water, for the sliver past the scene's edge on tilt.
  backdrop: "linear-gradient(180deg,#f3c9b2 0%,#f0bfa6 30%,#2d8a98 36%,#1f6d84 70%,#17566e 100%)",

  layers: [
    // Far: sky and sea, over-scaled a touch so no edge shows on tilt.
    { id: "scene", z: ART_PLANES.scene, scale: 1.04 },

    // The angler, his line and the tagged hook, inside the window on the subject rung.
    { id: "subject", z: ART_PLANES.subject, scale: 1 },

    // The coins — nearest the window but still BEHIND the plate (z < 44),
    // so the frame clips them at its edge.
    { id: "prop", z: 24, scale: 1 },
  ],
};
