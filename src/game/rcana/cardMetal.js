// Default finish shared by live cards, exported faces, and the playable deck.
import { RCANA_SET } from "./cardFace.js";
import { designByKey } from "./set/designs.js";

export function defaultCardMetal(data, fallback = "mirror") {
  const face = RCANA_SET.find((card) => card.id === data?.id);
  // These Our Lady illustrations share the special finish without changing their game rules.
  if (designByKey[face?.designKey]?.apparition || ["nativity-scene", "la-cava"].includes(data?.id)) return "pearl";
  return ["rainbow", "pearl"].includes(data?.metalFrame) ? data.metalFrame : fallback;
}
