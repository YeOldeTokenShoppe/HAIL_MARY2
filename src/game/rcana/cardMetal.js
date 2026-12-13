// Default finish shared by live cards, exported faces, and the playable deck.
import { RCANA_SET } from "./cardFace.js";
import { designByKey } from "./set/designs.js";

export function defaultCardMetal(data, fallback = "mirror") {
  const face = RCANA_SET.find((card) => card.id === data?.id);
  if (designByKey[face?.designKey]?.apparition) return "pearl";
  return ["rainbow", "pearl"].includes(data?.metalFrame) ? data.metalFrame : fallback;
}
