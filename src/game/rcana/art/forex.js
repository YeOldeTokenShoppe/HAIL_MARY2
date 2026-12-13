// Forex — the two koi, an Asset (Pork Bellies' key and number since
// 2026-12-12; the butcher's table, art/porkbellies.js, is kept on file).
// Four planes behind the plate: the dark pool, its current curling in a
// yin-yang with petals on the water and a shaft of sun at the top left, on
// the scene rung; and, both on the subject rung, the white koi marked with
// the euro turning in from the right and the gold koi marked with the dollar
// turning in from the left, so the pair circle each other as one body and
// neither slides against the other on tilt; and over them the light on the
// water, cut around the fish.
//
// No paths: public/TCG/rcana/forex/<id>.webp by convention (artPath).
import { ART_PLANES } from "../artSpec.js";

export default {
  // No `frame`: the plate follows the card's type.

  // The pool's deep teal, for the sliver past the scene's edge on tilt.
  backdrop: "linear-gradient(180deg,#0a2a44 0%,#0d3a56 50%,#082236 100%)",

  layers: [
    // Far: the pool, over-scaled a touch so no edge shows on tilt.
    { id: "scene", z: ART_PLANES.scene, scale: 1.04 },

    // The euro koi, inside the window on the subject rung.
    { id: "subject", z: ART_PLANES.subject, scale: 1 },

    // The dollar koi, on the SAME rung as its partner (not nearer the
    // window), so the two keep their circle on tilt.
    { id: "prop", z: ART_PLANES.subject, scale: 1 },

    // The light on the water: a sheet of ripples and caustics with the two koi
    // cut out of it, drawn last on that same rung, since its holes are the
    // fish and would slide off them on any other. Normal blend: the sheet's
    // own tones show, not just its light.
    { id: "prop1", z: ART_PLANES.subject, scale: 1 },
  ],
};
