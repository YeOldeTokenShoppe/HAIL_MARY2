// Stop Loss — the brakeman on the mine cart, a Relic. Three planes behind
// the plate: the canyon at dusk, the rails running off the cliff into the
// haze, on the scene rung; the brakeman hauling his lever, the cart heaped
// with gold coins behind him and the STOP LOSS plate on the brake housing,
// inside the window on the subject rung; and the sparks thrown off the
// brake shoe, nearest the window, screened so they read as light rather
// than paint, and drift against the wheel on tilt.
//
// No paths: public/TCG/rcana/stop-loss/<id>.webp by convention (artPath).
import { ART_PLANES } from "../artSpec.js";

export default {
  // No `frame`: the plate follows the card's type.

  // Dusk sky into the canyon's purple haze, for the sliver past the scene's edge on tilt.
  backdrop: "linear-gradient(180deg,#f28a8c 0%,#b05a9a 35%,#6a3aa0 70%,#4a2a7a 100%)",

  layers: [
    // Far: the canyon and the rails, over-scaled a touch so no edge shows on tilt.
    { id: "scene", z: ART_PLANES.scene, scale: 1.04 },

    // The brakeman and his cart, inside the window on the subject rung.
    { id: "subject", z: ART_PLANES.subject, scale: 1 },

    // The sparks — nearest the window but still BEHIND the plate (z < 44),
    // so the frame clips them at its edge; screened, so they glow over the haze.
    { id: "prop", z: 24, scale: 1, blend: "screen" },
  ],
};
