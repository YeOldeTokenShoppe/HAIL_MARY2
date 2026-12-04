// Lost Soul — the ghost lighting a candle, an Opportunity (Degen's candle).
// Four planes behind the plate: the night sky with its candlesticks adrift
// over the grid, on the scene rung; the ghost reaching out with its match to
// the green candle, inside the window on the subject rung; the match's flame
// on that same rung, drawn after the ghost so it sits on the match head and
// never slides off it on tilt, screened so it reads as light; and the two
// blurred candles, out of focus and nearest the window, which drift against
// the ghost on tilt the way a foreground out of focus does.
//
// No paths: public/TCG/rcana/lost-soul/<id>.webp by convention (artPath).
import { ART_PLANES } from "../artSpec.js";

export default {
  // No `frame`: the plate follows the card's type.

  // The sky's indigo into the violet cloud, for the sliver past the scene's edge on tilt.
  backdrop: "linear-gradient(180deg,#141a5a 0%,#2a2a8a 55%,#4a3aa0 100%)",

  layers: [
    // Far: the sky and its candles, over-scaled a touch so no edge shows on tilt.
    { id: "scene", z: ART_PLANES.scene, scale: 1.04 },

    // The ghost and the candle it lights, inside the window on the subject rung.
    { id: "subject", z: ART_PLANES.subject, scale: 1 },

    // The match's flame, on the ghost's own rung so it stays on the match. `flicker` is the
    // match head, in % of the layer (the foot of the flame's bright core, measured off the
    // sheet): on the live card the flame stretches, leans and dims a little about that point.
    { id: "prop", z: ART_PLANES.subject, scale: 1, blend: "screen", flicker: { x: 74.8, y: 17.3 } },

    // The blurred candles — nearest the window but still BEHIND the plate
    // (z < 44), so the frame clips them at its edge.
    { id: "prop1", z: 24, scale: 1 },
  ],
};
