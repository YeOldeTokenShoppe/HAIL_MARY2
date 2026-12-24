// PROTOTYPE ONLY. The master secret sits here in the open, and claims are counted in
// this browser tab. For the real planet this all moves to the server: a random
// secret in Firestore, a public claim log, and API routes that check who is asking.
// The Base blocks are real.

import { publicClient } from "@/lib/viemClient";
import { DECK, drawReport, sealFor } from "./geology.mjs";

const MASTER = "demo-master-not-for-launch";
const BLOCKS_AHEAD = 25; // About 5 seconds. Base mined one every 0.2s in December 2026.
const TRIES = 20;

let seal;
export const publishedSeal = () => (seal ??= sealFor(MASTER));

let left = [...DECK];
let claims = 0;
let queue = Promise.resolve();

// The block number must be fresh. viem reuses one for a few seconds by default (as
// lib/fetchBlockHash does), and then a "future" block may already exist.
const latestBlock = async () => Number(await publicClient.getBlockNumber({ cacheTime: 0 }));

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function draw(plot, blockNumber, blockHash) {
  const report = drawReport({ master: MASTER, claimNumber: claims + 1, plot, blockNumber, blockHash, left });
  claims += 1;
  left = left.filter((kg) => kg !== report.kg);
  return report;
}

async function claimOnBase(plot, onBlock) {
  const target = (await latestBlock()) + BLOCKS_AHEAD;
  onBlock(target);
  for (let i = 0; i < TRIES; i++) {
    await wait(1000);
    if ((await latestBlock()) >= target) {
      const { hash } = await publicClient.getBlock({ blockNumber: BigInt(target) });
      return draw(plot, target, hash);
    }
  }
  throw new Error("Base is slow to answer");
}

// One at a time, because each draw depends on what the last one left.
// onBlock is told which future block will settle this plot.
export function requestDraw(plot, onBlock) {
  const result = queue.then(() => claimOnBase(plot, onBlock));
  queue = result.catch(() => {});
  return result;
}

// Test links only: settle plots at once with made-up blocks.
export const drawPretend = (plots) =>
  new Map(plots.map((plot) => [plot, draw(plot, null, `0xpretend${plot}`)]));
