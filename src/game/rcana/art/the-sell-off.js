// The Sell-Off — a Fate. The red line falls down the wall and the traders
// bolt for the lit EXIT, briefcases in hand (re-drawn 2026-12-13; before that
// it was a vault spilling gold, with glows, glints, a flare and tarnish — all
// retired with that picture, none of it fits this one).
// Two planes behind the plate: the wall and the exit door on the scene rung;
// the running traders inside the window on the subject rung. No prop.
//
// No paths: public/TCG/rcana/the-sell-off/<id>.webp by convention (artPath).
import { ART_PLANES } from "../artSpec.js";

export default {
  // No `frame`: the plate follows the card's type.

  // The wall's navy, for the sliver past the scene's edge on tilt.
  backdrop: "linear-gradient(180deg,#221236 0%,#1b1838 60%,#090612 100%)",

  layers: [
    // Far: the wall and the door, over-scaled a touch so no edge shows on tilt.
    { id: "scene", z: ART_PLANES.scene, scale: 1.04 },

    // The traders, inside the window on the subject rung.
    { id: "subject", z: ART_PLANES.subject, scale: 1 },
  ],
};
