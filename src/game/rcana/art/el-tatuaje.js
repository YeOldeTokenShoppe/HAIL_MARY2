// El Tatuaje — Our Lady inked on the shoulder, a Relic. Four planes behind
// the plate: the parlour with the artist in her red beanie, the green lamp,
// the flash on the wall and the curtain; the client on the stool with the
// Guadalupe fresh on his arm and the needle at work, inside the window on
// the subject rung; the ink-cap tray on its arm nearest the window; and the
// neon sign on that same rung, under the rain. Everything stays under the frame.
//
// The scene is authored inset a touch (a 9% clear band along the bottom,
// 3% at the top) — the bottom lies under the plate and the over-scale
// covers the rest, with the backdrop behind for the sliver on tilt.
//
// No paths: public/TCG/rcana/el-tatuaje/<id>.webp by convention (artPath).
import { ART_PLANES } from "../artSpec.js";

export default {
  // Rainbow foil by default (2026-11-20): the code-drawn frame prints this card
  // in rainbow metal, and the painted frame lays the Terminal Traders rainbow
  // border over it. The binder's and bench's metal controls can still override.
  metalFrame: "rainbow",

  // No `frame`: the plate follows the card's type.

  // The parlour's purple wall into the dark floorboards, for the sliver past
  // the scene's edge on tilt.
  backdrop: "linear-gradient(180deg,#4a1d5a 0%,#5c2466 55%,#2a1430 100%)",

  layers: [
    // Far: the parlour, over-scaled a touch so no edge shows on tilt.
    { id: "scene", z: ART_PLANES.scene, scale: 1.04 },

    // The client and the needle, inside the window on the subject rung.
    { id: "subject", z: ART_PLANES.subject, scale: 1 },

    // The ink caps on the tray — nearest the window but still BEHIND the
    // plate (z < 44), so the frame clips the tray at its left edge.
    { id: "prop", z: 24, scale: 1 },

    // The neon TATTOOS sign (split out of the prop 2026-12-12 for a brighter
    // tone), on the SAME rung as the window frame it hangs from, drawn after
    // it and under the rain, so it stays on its rods on tilt and the drops
    // still sit over it.
    { id: "prop1", z: 24, scale: 1 },

    // Rain on the glass: a static sheet of drops, cut to the pane inside the
    // prop's window frame and riding one step ahead of it, so the drops sit
    // over the sign and the tray but never on the woodwork. Each drop's
    // refraction is baked from the four layers above — re-bake after an art
    // change (last baked 2026-12-12, with the sign in prop1):
    //   python3 scripts/rcana-rain-sheet.py public/TCG/rcana/el-tatuaje --scale 0.35 --density 2 --quality 80
    { id: "rain", z: 25, scale: 1 },
  ],
};
