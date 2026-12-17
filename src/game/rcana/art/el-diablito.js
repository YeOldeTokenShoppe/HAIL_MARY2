// El Diablito (Connor) — art planes, far to near, with the flame sheet as a
// plane of its own at the very front. See art/README.md for how a card's art
// file is laid out.
//
// The flame was an `fx` sheet (drawn over the frame, with FLAME3_REFLECTION
// for its light) until 2026-12-16. The code-drawn frame (RcanaCard3) never
// draws fx sheets, so the frame-3 face had no fire over the figure. It is an
// ordinary layer now, which frame 3 clips at the window, and its light is a
// `facets` roll, as on Sacred Heart. The first frame's face.webp was rendered
// with the fx sheet and keeps that look.
import { ART_PLANES } from "../artSpec.js";

export default {
  // No `frame`: the plate follows the card's type (FRAME_BY_BOXES).

  // ---- THE BACKGROUND BEHIND EVERYTHING ----
  // Swap this line to change the sky. It takes either a CSS value (a
  // gradient or a flat colour) or a path to an image, which is then
  // covered and centred:
  //
  //   backdrop: "/TCG/loteria/background_layer/sky.webp",
  //   backdrop: "#1a0a0e",
  //
  // hell2.webp is clean — real alpha, no baked checkerboard — and leaves a
  // wide opening through its middle, so this shows through as the sky
  // behind the flames rather than only at the edges. It carries more of
  // the card than the backdrop did under the old scene.
  backdrop: "linear-gradient(180deg,#160a10 0%,#3a1410 44%,#7d2708 76%,#c2490b 100%)",

  layers: [
    { id: "scene", src: "/TCG/loteria/background_layer/hell2.webp", scale: 1.04 },

    // Drawn with the hand past the banner's top edge, so it rides in FRONT
    // of the frame and the overhang shows on its own.
    {
      id: "subject",
      src: "/TCG/loteria/Diablito2.webp",
      scale: 1.1,
      z: ART_PLANES.figureFront,
      // Nudge in percent of the card; positive y is down.
      offset: { x: 0, y: -1.0 },
    },

    // A thrown coin, in front of the figure and the frame; the fire is ahead of it.
    // Authored
    // on the frame's own canvas, so scale 1 and no offset land it exactly
    // where it was drawn. It is deliberately NOT in register with the
    // figure, which is over-scaled to 1.1: the coin reads as its own
    // object in its own airspace, which is what the rung is for.
    {
      id: "coin",
      src: "/TCG/loteria/Diablito_Coin.webp",
      scale: 1,
      z: ART_PLANES.prop,
    },

    // The fire. flame3.webp was drawn arch-up, and in the window, over the
    // hair, that read as fire hanging from the ceiling. flame.webp (in this
    // card's own folder, 2026-12-16) is that sheet on the card's canvas,
    // turned 180 degrees so the heavy band is low with the tongues rising,
    // and moved up 33.6% so the band sits just inside the window's foot
    // (the window ends at 68%): fire climbing round the figure from below,
    // the crescent now up the right, the tail at the left, the tuft right.
    // To re-bake: resize flame3.webp to 1027x1424, rotate 180, paste it
    // 33.6% of the height higher on a clear canvas, save as flame.webp.
    //
    // The TOPMOST plane, drawn last and ahead of the coin at FX_CEILING's
    // edge, and screened so it reads as light. Frame 3 clips it at the
    // window; the die badge is chrome drawn over it.
    //
    // `drift`: the fire FLOATS over the figure. The z-derived parallax clamps
    // at about z 75 (2.9% of the card), a hair more than the figure's 2.0%,
    // so by depth alone the two moved as one. 5.2% is its own travel at full
    // lean: 3.2% against the figure, 2.3% against the coin behind it. The
    // over-scale below leaves 4% past the card on either side and the window
    // begins 3.1% in, so the sheet's cut edges stay out of sight at 5.2%.
    //
    // `facets`: the light rolls round the sheet, tongue to tongue. The
    // patches are the sheet's own luminance peaks (the ten FLAME3_REFLECTION
    // used), turned and shifted with it; in % of the layer, r in px of the
    // card. cx, cy is the middle they all face away from. Nothing moves.
    {
      id: "flame",
      // Over-scaled: the tail (left) and the crescent (right) run to the
      // sheet's own edges, which the window's 3% margin hid at rest but not
      // on tilt. At 1.08 those edges sit 4% past the card on either side.
      scale: 1.08,
      z: 126,
      drift: 5.2,
      blend: "screen",
      facets: { cx: 50, cy: 32.4, period: 4.5, idle: 0.62, strength: 1,
        at: [
          { x: 89, y: 47.4, r: 30 }, // was the left crescent, now right
          { x: 81, y: 56.4, r: 30 },
          { x: 69, y: 61.4, r: 34 }, // the crown
          { x: 56, y: 62.4, r: 34 },
          { x: 42, y: 63.4, r: 34 },
          { x: 28, y: 60.4, r: 32 },
          { x: 18, y: 56.4, r: 30 }, // now bottom left
          { x: 9, y: 20.4, r: 30 }, // the tail, now left
          { x: 17, y: 11.4, r: 30 },
          { x: 85, y: 20.4, r: 26 }, // the tuft, now right
        ] },
    },
  ],
};
