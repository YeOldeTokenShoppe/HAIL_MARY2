// The live planet for /space-scene, wired to Firestore and Base. Server only.

import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebaseAdmin";
import { publicClient } from "@/lib/viemClient";
import { PlanetError, createPlanet } from "@/lib/spacePlanetCore.mjs";

// A practice planet. For launch, use a new id with test: false. That starts a fresh
// planet, and it can't be reset.
export const PLANET = { planetId: "planet-one-test", test: true };

const chain = {
  // viem reuses a block number for a few seconds unless told not to, and Base mines
  // about 20 blocks in that time.
  latest: async () => Number(await publicClient.getBlockNumber({ cacheTime: 0 })),
  block: async (number) => {
    const block = await publicClient.getBlock({ blockNumber: BigInt(number) });
    return { hash: block.hash, timeMs: Number(block.timestamp) * 1000 };
  },
};

export const getPlanet = () =>
  createPlanet({ db: getAdminDb(), chain, randomHex: () => randomBytes(32).toString("hex"), ...PLANET });

const STATUS = { "bad-plot": 400, "not-open": 404, "no-plot": 404 };

export function planetErrorResponse(error, where) {
  if (error instanceof PlanetError) {
    return NextResponse.json({ error: error.code, ...error.details }, { status: STATUS[error.code] ?? 409 });
  }
  console.error(`[${where}]`, error);
  return NextResponse.json({ error: "failed" }, { status: 500 });
}
