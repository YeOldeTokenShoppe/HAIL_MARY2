// Day of the Dead — the calavera at the ofrenda, an Opportunity (Degen's
// second candle). Four planes behind the plate: the stone arch and the teal
// wall hung with papel picado and marigolds, on the scene rung; the skeleton
// in his suit putting a match to the three green candles on the tiered
// altar, with the retired Calamities propped among them, inside the window
// on the subject rung; the three candle flames on that same rung, so they
// stay on their wicks on tilt; and the marigolds nearest the window, which
// drift against the altar on tilt.
//
// No paths: public/TCG/rcana/day-of-the-dead/<id>.webp by convention (artPath).
import { ART_PLANES } from "../artSpec.js";

export default {
  // No `frame`: the plate follows the card's type.

  // The wall's teal into the stone floor, for the sliver past the scene's edge on tilt.
  backdrop: "linear-gradient(180deg,#0f3a46 0%,#124250 60%,#3a2a24 100%)",

  layers: [
    // Far: the arch and the wall, over-scaled a touch so no edge shows on tilt.
    { id: "scene", z: ART_PLANES.scene, scale: 1.04 },

    // The calavera and the altar, inside the window on the subject rung.
    { id: "subject", z: ART_PLANES.subject, scale: 1 },

    // The three flames, on the altar's own rung so they stay on their wicks.
    // On the live card each one flickers on its own clock about its own wick
    // (flames: x, y the wick in % of the layer, measured off the sheet as the
    // foot of each flame's bright core; r the window cut around that flame in
    // px of the card), far to near: the top candle, the middle, the lowest.
    { id: "prop", z: ART_PLANES.subject, scale: 1, flames: [
      { x: 71.08, y: 24.51, r: 22 },
      { x: 57.89, y: 35.96, r: 22 },
      { x: 57.16, y: 49.93, r: 22 },
    ] },

    // The marigolds — nearest the window but still BEHIND the plate (z < 44),
    // so the frame clips them at its edge.
    { id: "prop1", z: 24, scale: 1 },
  ],
};
