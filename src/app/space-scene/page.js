import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import SpaceScene from "./SpaceScene";

// Browsers keep .glb files for a year (see next.config.mjs). Tagging the address with
// the file's fingerprint means every re-export is picked up by itself.
async function tagged(model) {
  const file = await readFile(path.join(process.cwd(), "public", model));
  return `${model}?v=${createHash("md5").update(file).digest("hex").slice(0, 12)}`;
}

export default async function SpaceScenePage() {
  return (
    <SpaceScene
      modelUrl={await tagged("/models/new_space_scene.glb")}
      astronautUrl={await tagged("/models/astronaut1.glb")}
      gemsUrl={await tagged("/models/belt_gems.glb")}
    />
  );
}
