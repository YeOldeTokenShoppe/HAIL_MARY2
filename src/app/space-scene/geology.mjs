// What lies under the 50 plots, and how anyone can check it wasn't rigged.
//
// The deposits are a fixed deck, published up front, so the total can never change.
// Nothing is under a plot until it is claimed. Each claim then draws one deposit
// from those left, so an owner can survey straight away and nobody, the house
// included, can know where the good ones are beforehand.
//
//   1. SEAL    Before the first claim, make one secret per claim (1st, 2nd ... 50th)
//              and publish the seal, a Merkle root covering all 50.
//   2. CLAIM   Log the claim publicly with its number and a Base block that has not
//              been mined yet. That block's hash is the luck nobody controls.
//   3. DRAW    Once it is mined, secret + block hash + plot pick from the deposits
//              left. The owner gets a report holding everything needed to redo it.
//   4. REVEAL  When all 50 are claimed, publish every secret. Anyone can replay the
//              whole planet from the claim log.
//
// The secret keeps finds private: from the block hash alone, a stranger can't work
// out what an owner drew. The hashing comes from viem because browsers only offer
// their own on https pages.

import { sha256 as viemSha256, stringToBytes } from "viem";

export const FIELD_VERSION = "asteroid-draw-v2";

// Rarest last. min is the smallest deposit, in kg, that earns the grade.
export const GRADES = [
  { name: "Trace", min: 0, color: "#a89684" },
  { name: "Pocket", min: 80, color: "#6bc7d1" },
  { name: "Seam", min: 170, color: "#6f92ea" },
  { name: "Rich vein", min: 500, color: "#e0609c" },
  { name: "Motherlode", min: 2500, color: "#ffd24a" },
];

// The published deck: 50 deposits of goo, 10,000 kg in all.
export const DECK = [
  2500,
  800, 700, 600, 500,
  320, 300, 280, 260, 240, 220, 200, 190, 180, 170,
  150, 145, 140, 135, 130, 125, 120, 115, 110, 105, 100, 95, 90, 85, 80,
  55, 49, 48, 47, 46, 45, 44, 43, 42, 41, 40, 39, 38, 37, 36, 35, 34, 33, 32, 31,
];
export const FIELD_TOTAL = 10000;
export const POT_USD = 500;

export const valueOf = (kg) => (kg * POT_USD) / FIELD_TOTAL;

export const gradeOf = (kg) => GRADES.findLastIndex((grade) => kg >= grade.min);

const sha256 = (text) => viemSha256(stringToBytes(text)).slice(2);

// An endless run of random numbers, fixed entirely by the seed text.
function numbersFrom(seed) {
  let block = "";
  let used = 8;
  let counter = 0;
  const next32 = () => {
    if (used === 8) {
      block = sha256(`${seed}:${counter++}`);
      used = 0;
    }
    return parseInt(block.slice(used * 8, ++used * 8), 16);
  };
  return {
    // A whole number below n, with every value equally likely.
    below(n) {
      const limit = Math.floor(2 ** 32 / n) * n;
      let value = next32();
      while (value >= limit) value = next32();
      return value % n;
    },
    between: (low, high) => low + (next32() / 2 ** 32) * (high - low),
  };
}

// ---- The seal -------------------------------------------------------------

const leafHash = (claimNumber, secret) => sha256(`${FIELD_VERSION}:leaf:${claimNumber}:${secret}`);
const nodeHash = (left, right) => sha256(`${FIELD_VERSION}:node:${left}:${right}`);

// Server only: one secret per claim, all from a single master secret.
export const claimSecret = (master, claimNumber) =>
  sha256(`${master}:${FIELD_VERSION}:claim:${claimNumber}`);

function treeLevels(leaves) {
  const levels = [leaves];
  while (levels.at(-1).length > 1) {
    const below = levels.at(-1);
    const level = [];
    for (let i = 0; i < below.length; i += 2) {
      // An odd one out moves up unchanged.
      level.push(i + 1 < below.length ? nodeHash(below[i], below[i + 1]) : below[i]);
    }
    levels.push(level);
  }
  return levels;
}

const secretTree = (master) =>
  treeLevels(DECK.map((_, i) => leafHash(i + 1, claimSecret(master, i + 1))));

export const sealFor = (master) => secretTree(master).at(-1)[0];

// The neighbouring hashes that link one claim's secret to the seal.
export function sealPath(master, claimNumber) {
  const path = [];
  let index = claimNumber - 1;
  for (const level of secretTree(master).slice(0, -1)) {
    const sibling = index ^ 1;
    if (sibling < level.length) {
      path.push({ side: index % 2 ? "left" : "right", hash: level[sibling] });
    }
    index >>= 1;
  }
  return path;
}

function matchesSeal({ claimNumber, secret, path }, seal) {
  let hash = leafHash(claimNumber, secret);
  let index = claimNumber - 1;
  let width = DECK.length;
  for (const step of path) {
    // Skip levels where this branch was the odd one out.
    while (width > 1 && index % 2 === 0 && index + 1 === width) {
      index >>= 1;
      width = Math.ceil(width / 2);
    }
    if (step.side !== (index % 2 ? "left" : "right")) return false;
    hash = step.side === "left" ? nodeHash(step.hash, hash) : nodeHash(hash, step.hash);
    index >>= 1;
    width = Math.ceil(width / 2);
  }
  return hash === seal;
}

// ---- The draw -------------------------------------------------------------

// left: the deposits not yet drawn, in DECK order.
function pick({ claimNumber, plot, secret, blockHash, left }) {
  const luck = sha256(`${FIELD_VERSION}:draw:${claimNumber}:${plot}:${secret}:${blockHash}`);
  return { kg: left[numbersFrom(luck).below(left.length)], coreSeed: sha256(`${luck}:core`) };
}

// The owner's report. Anyone holding it can redo the draw with checkReport.
export function drawReport({ master, claimNumber, plot, blockNumber, blockHash, left }) {
  const secret = claimSecret(master, claimNumber);
  const claim = { claimNumber, plot, blockNumber, blockHash, secret, left: [...left] };
  return { ...claim, ...pick(claim), path: sealPath(master, claimNumber) };
}

// Is this what the sealed secret and the block really drew? Needs nothing private.
// The block's hash and the deposits left can be checked against Base and the log.
export function checkReport(report, seal) {
  if (report.left.length !== DECK.length - report.claimNumber + 1) return false;
  if (report.left.some((kg) => !DECK.includes(kg))) return false;
  const { kg, coreSeed } = pick(report);
  return kg === report.kg && coreSeed === report.coreSeed && matchesSeal(report, seal);
}

// After the reveal: replay every claim in order and return what each plot held,
// or null if the secrets don't match the seal.
export function replayPlanet({ master, seal, claims }) {
  if (sealFor(master) !== seal) return null;
  let left = [...DECK];
  return claims.map(({ plot, blockHash }, i) => {
    const secret = claimSecret(master, i + 1);
    const { kg } = pick({ claimNumber: i + 1, plot, secret, blockHash, left });
    left = left.filter((other) => other !== kg);
    return { plot, kg };
  });
}

// ---- The core sample ------------------------------------------------------

export const CORE_DEPTH_KM = 0.4;

const ROCKS = [
  { name: "Basalt", color: "#4b4358" },
  { name: "Ferrite", color: "#6e4438" },
  { name: "Ice shale", color: "#7f8ea3" },
  { name: "Olivine", color: "#5d6b4a" },
  { name: "Breccia", color: "#5c4a4a" },
];
const GOO_COLORS = ["#6bc7d1", "#3f66b8", "#b04878", "#d4a854"];
// By grade: how much of the core is goo, and in how many separate bands.
const GOO_SHARE = [0.035, 0.09, 0.17, 0.3, 0.5];
const GOO_BANDS = [1, 1, 2, 3, 2];

// The layers, top to bottom, drawn from the report alone. from and to run 0 to 1.
export function drawCore({ plot, kg, coreSeed }) {
  const random = numbersFrom(`${coreSeed}:layers`);
  const grade = gradeOf(kg);
  const bands = GOO_BANDS[grade];
  const share = GOO_SHARE[grade] * random.between(0.85, 1.15);

  const rocks = [...ROCKS];
  const takeRock = () => rocks.splice(random.below(rocks.length), 1)[0];
  const parts = [
    { name: "Regolith", color: "#8d7c6d", size: random.between(0.05, 0.09) },
    { name: "Silicate", color: "#a98645", size: random.between(0.05, 0.1) },
  ];
  const bandSizes = Array.from({ length: bands }, () => random.between(0.6, 1.4));
  const bandTotal = bandSizes.reduce((a, b) => a + b, 0);
  parts.push({ ...takeRock(), size: random.between(0.5, 1.5), filler: true });
  let left = kg;
  bandSizes.forEach((size, i) => {
    const amount = i === bands - 1 ? left : Math.round((kg * size) / bandTotal);
    left -= amount;
    parts.push({
      name: "Goo",
      goo: true,
      kg: amount,
      colors: GOO_COLORS.slice(0, Math.max(1, grade)),
      size: (share * size) / bandTotal,
    });
    parts.push({ ...takeRock(), size: random.between(0.5, 1.5), filler: true });
  });
  parts.push({ name: "Substrate", color: "#a32a2a", size: 0.035 });

  // Plain rock takes up whatever room is left.
  const fixed = parts.reduce((sum, p) => sum + (p.filler ? 0 : p.size), 0);
  const filler = parts.reduce((sum, p) => sum + (p.filler ? p.size : 0), 0);
  let depth = 0;
  const layers = parts.map(({ size, filler: isFiller, ...part }) => {
    const from = depth;
    depth += isFiller ? (size / filler) * (1 - fixed) : size;
    return { ...part, from, to: depth };
  });
  layers.at(-1).to = 1;

  const purity = [38, 55, 68, 80, 95][grade] + random.between(0, [15, 11, 10, 11, 4][grade]);
  return {
    layers,
    grade,
    purity: purity.toFixed(1),
    temperature: (-271.3 + random.between(0, 40)).toFixed(1),
    sampleId: `HM-${String(plot + 1).padStart(2, "0")}-${coreSeed.slice(0, 4).toUpperCase()}`,
  };
}
