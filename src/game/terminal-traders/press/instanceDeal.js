// instanceDeal — roll a playable deal from an archetype. Pure and seeded.
//
// LAYER 1 (2026-07-26). Replaces the hand-written constant deal, whose
// `truth: 1` made the session a lookup after two plays. Same seed always
// produces the same deal, so a daily session is identical for every player
// (fair leaderboard, no reroll-fishing) while nothing is memorisable across
// days. Uses the repo's existing PRNG so replays and sims match the rest of
// the engine.

import { mulberry32 } from "../caseTable.js";
import * as BACKDOOR from "./archetypes/backdoorFork.js";
import * as MIRAGE from "./archetypes/yieldMirage.js";
import * as ANONREAL from "./archetypes/anonButReal.js";
import * as SUPPLYCLIFF from "./archetypes/supplyCliff.js";
import * as GUARANTEED from "./archetypes/guaranteedIncome.js";
import * as KITCHEN from "./archetypes/uninspectedKitchen.js";
import * as JUNE from "./archetypes/billInJune.js";
import * as OWNERS from "./archetypes/missingOwners.js";
import * as LADDERS from "./archetypes/oneBigCustomer.js";
import * as FUND from "./archetypes/winningFund.js";
import * as ROBOT from "./archetypes/tradingRobot.js";
import * as KETTLES from "./archetypes/goingPublic.js";
import { IDENTITIES, CHAINS, SECTORS } from "./identities.js";
import { rollFate, fateLine } from "./fates.js";
import { getCardById } from "../cards.js";
import { getCardArt } from "../templateCard.js";
import { countWord } from "./desk.js";
import { loadCases, nextUp } from "./cases.js";

export const ARCHETYPES = {
  [BACKDOOR.ARCHETYPE_ID]: BACKDOOR,
  [MIRAGE.ARCHETYPE_ID]: MIRAGE,
  [ANONREAL.ARCHETYPE_ID]: ANONREAL,
  [SUPPLYCLIFF.ARCHETYPE_ID]: SUPPLYCLIFF,
};
export const ARCHETYPE_IDS = Object.keys(ARCHETYPES);
/** How many claims a pitch has. */
export const CLAIMS_PLAYED = 6;

/* THE MAIN STREET AND WALL STREET CASES: pitches that aren't crypto. A case exports TOPIC = "wall" to be on Wall Street. Players reach them through the topic question
 * below, or one can be opened from a link: /trade?case=marlowe, plus &version=honest or &version=crooked to choose the ending. A line that
 * isn't recorded is read on screen instead of being sent to the live voice, so playing one costs
 * nothing. See `recordedOnly`. A case that exports DRAFT = true is left out of the recorder's list (lib/tradeLines),
 * and only its own link opens it. */
export const TEST_CASES = {
  marlowe: GUARANTEED, pickering: KITCHEN, pemberton: JUNE, thistle: OWNERS, hobday: LADDERS,
  ferncliffe: FUND, quillfeather: ROBOT, wickersham: KETTLES,
};
/* A draft can be played on Michelle's own computer, and never turns up on the live site. */
const released = (kase) => !kase.DRAFT || process.env.NODE_ENV === "development";
const casesIn = (topic) => Object.keys(TEST_CASES)
  .filter((id) => released(TEST_CASES[id]) && (TEST_CASES[id].TOPIC ?? "main") === topic);

/* What each crypto case is called in the list. It says what the pitch says out loud, and never what's behind it:
 * the pattern's own name gives that away, so it waits for the end of the game. One short line each. */
const CRYPTO_CASES = {
  [BACKDOOR.ARCHETYPE_ID]: ["The clean audit", "A project with named founders"],
  [MIRAGE.ARCHETYPE_ID]: ["The daily payout", "A vault that pays every day"],
  [ANONREAL.ARCHETYPE_ID]: ["The founders with no names", "A project with a secret team"],
  [SUPPLYCLIFF.ARCHETYPE_ID]: ["The locked supply", "A coin with growing fees"],
};
/** Every case a player can be dealt, for the list on the opening screen. */
const plain = (label) => label.charAt(0) + label.slice(1).toLowerCase();
export const ALL_CASES = [
  ...["wall", "main"].flatMap((topic) => casesIn(topic).map((id) => {
    const { spoken, sector } = TEST_CASES[id].CLIENT;
    return { id, topic, name: spoken, what: plain(sector.toUpperCase()) };
  })),
  ...ARCHETYPE_IDS.map((id) => ({ id, topic: "crypto", name: CRYPTO_CASES[id][0], what: CRYPTO_CASES[id][1] })),
];

/* THE TOPIC QUESTION on the opening screen. Players choose what the pitch is about, and never which deal
 * they get. On since Dec 28, 2026. Set this to false to hide it again: everyone then gets crypto, and
 * /trade?topics=1 still shows it. */
export const TOPICS_OPEN = true;
export const TOPICS = [
  { id: "wall", name: "Wall Street", note: "Funds, shares and trading, with the big words explained." },
  { id: "main", name: "Main Street", note: "Restaurants, startups and other businesses." },
  { id: "crypto", name: "Digital Assets", note: "Tokens, vaults and promises." },
  { id: "surprise", name: "Surprise me", note: "Could be any of them." },
].filter(({ id }) => id !== "wall" || casesIn("wall").length); // Hidden until it has a case to deal.

const inLink = (name) => (typeof window === "undefined" ? null
  : new URLSearchParams(window.location.search).get(name)?.toLowerCase() ?? null);
const caseInLink = () => {
  const id = inLink("case");
  return id && Object.hasOwn(TEST_CASES, id) ? id : null;
};
/** A link to one case has already chosen, so it isn't asked. */
export const topicsShown = () => (TOPICS_OPEN || inLink("topics") === "1") && !caseInLink();

// What this browser remembers: the topic, and the last case, so it isn't dealt twice running.
const TOPIC_KEY = "rl80_pitch_topic";
const LAST_CASE_KEY = "rl80_pitch_last_case";
const recall = (key) => { try { return window.localStorage.getItem(key); } catch { return null; } };
const remember = (key, value) => { try { window.localStorage.setItem(key, value); } catch { /* private browsing */ } };
/** The topic they chose last time, or null if they haven't been asked. */
export function savedTopic() {
  if (typeof window === "undefined" || !topicsShown()) return null;
  const saved = recall(TOPIC_KEY);
  return TOPICS.some((topic) => topic.id === saved) ? saved : null;
}
export const saveTopic = (id) => remember(TOPIC_KEY, id);
/** Call when the file is opened. */
export const noteDealt = (deal) => { if (deal.caseId) remember(LAST_CASE_KEY, deal.caseId); };

// The topic and the case ride a stream of their own, so a pinned ?dealseed still gives the same deal.
const TOPIC_SALT = 0x3c6ef372;

/** Which case this seed gives for a topic, or null for a crypto deal. */
export function caseForTopic(seed, topic, last = null, cases = {}) {
  const rand = mulberry32((seed ^ TOPIC_SALT) >>> 0);
  const roll = rand();
  const sides = { wall: casesIn("wall"), main: casesIn("main"), crypto: ARCHETYPE_IDS };
  let side = topic;
  if (topic === "surprise") {
    // Any of them, until every case on one side is solved. Then it stays with the others.
    const filled = Object.keys(sides).filter((name) => sides[name].length);
    const left = filled.filter((name) => sides[name].some((id) => cases[id] !== "solved"));
    const from = left.length ? left : filled;
    side = from[Math.floor(roll * from.length)];
  }
  if (side !== "wall" && side !== "main") return null;
  const ids = nextUp(sides[side], cases, last);
  return ids[Math.floor(rand() * ids.length)];
}

/** The deal for this sitting: the case they picked from the list, the one named in the link, or a random one from
 *  the topic they chose. How it turns out is always random, unless the link says. */
export function dealForSitting(seed, topic = null, picked = null) {
  if (picked && Object.hasOwn(ARCHETYPES, picked)) return instanceDeal(seed, picked);
  const linked = picked ? null : caseInLink();
  const cases = typeof window === "undefined" ? {} : loadCases();
  const id = picked ?? linked ?? (topicsShown() ? caseForTopic(seed, topic, recall(LAST_CASE_KEY), cases) : null);
  if (!id) {
    // A pinned ?dealseed always means the same deal. Otherwise move along to a pattern they haven't solved.
    const wanted = nextUp(ARCHETYPE_IDS, cases);
    let deal = instanceDeal(seed);
    for (let i = 1; i < 60 && !inLink("dealseed") && !wanted.includes(deal.archetype); i++) deal = instanceDeal((seed + i * 7919) >>> 0);
    return deal;
  }
  const version = linked ? { honest: "legit", crooked: "rug" }[inLink("version")] ?? null : null;
  return { ...instanceDeal(seed, id, version), caseId: id };
}

/* A pattern is named after one ending: "The inspector never saw the kitchen" is false of an honest restaurant.
 * Most are named after the crooked one. The post-deal screen says which it was. */
const patternFits = (id, branch) =>
  id === SUPPLYCLIFF.ARCHETYPE_ID || branch === (id === ANONREAL.ARCHETYPE_ID ? "legit" : "rug");

/** Backing is a property of the CLAIM, not of the branch — see slotBacking. */
export const backingOf = (slot) => slot.backing ?? slot.rug?.backing ?? null;

/**
 * Can pressing this slot tell you which branch you're in, and AT WHAT DEPTH?
 * Compares only what the player can observe — the receipts. Not the prose,
 * which can differ in wording while saying the same thing.
 *
 * TWO DEPTHS, MEASURED SEPARATELY, BECAUSE THE WHOLE DESK RESTS ON THE GAP.
 * The acceptance test on 2026-07-28 found generic and sharp discriminating
 * identically on 14 of 14 slots, which made every specialist decorative and let
 * three presses on the seller weakly dominate the desk. The cause was `backing`
 * being authored per branch: the engine zeroes every receipt on VIBES, so a
 * VIBES/HARD slot returned nothing to ANYONE in the rug branch. Backing is now
 * slot-level and cannot carry the signal; the receipts have to.
 *
 * `funding` in backdoor-fork is the deliberate zero on both axes — identical in
 * both branches at both depths, the impressive-sounding claim that tells you
 * nothing. A salesman disguises materiality on purpose, and scoring coverage of
 * the discriminating claims is what teaches that.
 */
export function genericDiscriminates(slot) {
  if (slot.generic) return false;   // hoisted: identical by construction
  const obs = (b) => JSON.stringify(b.generic?.receipt ?? null);
  return obs(slot.rug) !== obs(slot.legit);
}
export function sharpDiscriminates(slot) {
  const obs = (b) => JSON.stringify(b.sharp?.receipt ?? null);
  return obs(slot.rug) !== obs(slot.legit);
}
function slotDiscriminates(slot) {
  return genericDiscriminates(slot) || sharpDiscriminates(slot);
}

const pick = (rand, arr) => arr[Math.floor(rand() * arr.length)];
const between = (rand, lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));

function rollOutcome(rand, outcomes) {
  const total = outcomes.reduce((s, o) => s + o.weight, 0);
  let r = rand() * total;
  for (const o of outcomes) { r -= o.weight; if (r <= 0) return o; }
  return outcomes[outcomes.length - 1];
}

/**
 * @param {number} seed          deterministic; in production this is the UTC date
 * @param {string} archetypeId   which read this deal is an instance of
 * @returns a deal object in exactly the shape pressRun.js already consumes
 */
/** Mixed into the seed so the premise rides its own stream. See vars.sector. */
const SECTOR_SALT = 0x6a09e667;

/** What a claim counts in (shops, people, tables), for the pictures on the evidence screens. */
const withIcon = (block, icon) => (icon && block?.receipt ? { ...block, receipt: { ...block.receipt, icon } } : block);

const MIX_SALT = 0x4d495845;

/**
 * Which side findings come back bad, for a case that mixes them: `always` these, and `howMany`
 * (one of these numbers, drawn at random) `from` those. Only the deciding claim is tied to the truth, so
 * a player has to judge which finding matters instead of counting the bad ones. Returns null for a case that
 * doesn't mix: there, every finding matches the truth. On a stream of its own, so nothing else shifts.
 */
export function mixFindings(A, branch, playedIds, seed) {
  const plan = A.MIXED?.[branch];
  if (!plan) return null;
  const rand = mulberry32((seed ^ MIX_SALT) >>> 0);
  const { always = [], from, howMany } = plan;
  const inPlay = (ids) => ids.filter((id) => playedIds.includes(id));
  const bad = new Set(inPlay(always));
  const pool = inPlay(from);
  // A deal with nothing wrong in it would give itself away.
  const wanted = Math.max(howMany[Math.floor(rand() * howMany.length)], bad.size ? 0 : 1);
  for (let left = wanted; left > 0 && pool.length; left--) bad.add(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
  return bad;
}

export function instanceDeal(seed = 1, archetypeId = null, onlyBranch = null) {
  const rand = mulberry32(seed >>> 0);
  // Which READ you're facing is itself part of the shuffle. Pass an id to pin
  // one (tests/tuning); otherwise the seed picks.
  const pickedId = archetypeId || ARCHETYPE_IDS[Math.floor(rand() * ARCHETYPE_IDS.length)];
  const A = ARCHETYPES[pickedId] ?? (Object.hasOwn(TEST_CASES, pickedId) ? TEST_CASES[pickedId] : null);
  if (!A) throw new Error(`unknown archetype: ${pickedId}`);

  const chance = rollOutcome(rand, A.OUTCOMES);
  // `onlyBranch` comes from a test link. The roll still happens, so nothing after it shifts.
  const rolled = A.OUTCOMES.find((o) => o.outcome === onlyBranch) ?? chance;
  const branch = rolled.outcome; // "rug" | "legit"
  // THE NAME COMES FROM A SHARED POOL, NEVER FROM THE ARCHETYPE. Per-archetype
  // identity lists made the deal's name a perfect predictor of its pattern —
  // and therefore of its base rate — which is the one thing the player is meant
  // to work out. See identities.js.
  const id = { ...pick(rand, IDENTITIES), chain: pick(rand, CHAINS) };
  // Two DISTINCT prior roles — "ex-Aave, ex-Aave" reads as a bug, not a founder.
  const priorA = pick(rand, A.PRIORS);
  const priorB = pick(rand, A.PRIORS.filter((p) => p !== priorA));

  // Surface numbers. Deliberately NOT correlated with the outcome — the tape
  // and the listing stats must never leak ground truth, or the whole game
  // becomes "read the mcap". Only what the analysts can PRODUCE differs.
  const vars = {
    ...id,
    priorA,
    priorB,
    auditor: pick(rand, A.AUDITORS),
    seed: (between(rand, 8, 24) / 10).toFixed(1),   // $0.8M – $2.4M
    pump: between(rand, 18, 62),
    days: between(rand, 90, 420),          // yield-mirage: days paid without a miss
    apy: between(rand, 14, 41),            // yield-mirage: headline APY
    collapseDay: between(rand, 41, 88),
    age: `${between(rand, 22, 61)} days`,
    mcap: `$${(between(rand, 18, 92) / 10).toFixed(1)}M`,
    holders: String(between(rand, 900, 6400)),
    price: `$0.0${between(rand, 11, 89)}`,
    change24h: `+${between(rand, 2, 14)}%`,
    social: `${(between(rand, 55, 88) / 10).toFixed(1)}/10`,
  };

  /* WHAT THE PROJECT IS — off its own salted stream, for the same two reasons
     the pitcher and the fate are: the draw must not shift the sequence above it
     (a pinned ?dealseed has to keep describing the same deal), and riding a
     separate stream makes the independence STRUCTURAL rather than a promise.
     Nothing about the archetype or the branch is in scope at this line, so the
     premise cannot correlate with either — which is the whole requirement. See
     SECTORS in identities.js for why it may not be authored per archetype. */
  vars.sector = SECTORS[
    Math.floor(mulberry32((seed ^ SECTOR_SALT) >>> 0)() * SECTORS.length)];

  // A case that isn't crypto brings its own client: a name and a deal file, with no ticker or chain.
  const client = A.CLIENT ?? null;
  if (client) Object.assign(vars, client, { ticker: null, chain: null });

  const resolve = (v) => (typeof v === "function" ? v(vars) : v);

  // Off a salted stream, so it cannot shift the sequence above it — the same
  // reasoning as rollPitcher. Taken here rather than at the return so the
  // draw is unconditional and identical for every branch.
  const fate = rollFate(seed >>> 0);

  // Play SIX of the archetype's slots. loadBearing slots are always in (a deal
  // must stay solvable cardless); the rest are a seeded pick, so which question
  // shapes are live shifts day to day.
  //
  // EVERY LANE MUST SURVIVE THE CUT. A lane with exactly one slot in the
  // archetype is protected from being dropped, because dropping it leaves that
  // specialist with no claim they're deep on all session — measured at 95 of
  // 200 yield-mirage seeds before this guard, since RECORD and CHART have a
  // single slot each there. Under the gradient model they'd still be sendable,
  // so nothing would look broken; their expertise would just be silently
  // decorative, which is worse than an obvious failure.
  // A LANE ALSO HAS TO KEEP SOMETHING THAT CAN SETTLE SOMETHING (2026-08-03).
  // The count guard below stops a lane being emptied, and for a year that was
  // read as "no specialist is left without a deep target". It isn't the same
  // thing: a lane can survive the cut holding only a slot that returns the same
  // receipt in both branches — the DELIBERATE ZERO every archetype now carries
  // (§4 rule 7), or a VIBES slot that returns no receipt to anyone. The seat is
  // still sendable and still says something, so nothing looks broken, and the
  // one specialist you spent could never have moved your call.
  //
  //   yield-mirage  SOCIAL   26% of seeds — Eugene left holding `sustain` alone
  //   anon-but-real CHAIN    19% of seeds — Marisol left holding `funding` alone
  //   bad-tokenomics RECORD  26% of seeds — GR80 left holding `commission` alone
  //
  // So the last DISCRIMINATING slot in a lane is pinned too. Where a lane has
  // several this changes nothing; where it has exactly one, that one now always
  // plays. It cannot leak: `slotDiscriminates` compares the two authored
  // branches against each other and is a fact about the SLOT, identical for
  // every instance — the same reason `discriminates` is safe to derive here at
  // all. What it must never do is reach the floor, and it still doesn't.
  //
  // A single-slot lane whose one slot is VIBES stays exactly as it was —
  // backdoor-fork's and anon-but-real's `chart` are unsettleable on purpose,
  // and there is no discriminating slot in that lane to pin. Connor's job there
  // is to tell you price movement is not evidence, which is `[A§15]`'s lesson
  // and not a gap.
  const PLAYED = CLAIMS_PLAYED;
  const laneCounts = {};
  const laneDiscCounts = {};
  for (const s of A.SLOTS) {
    laneCounts[s.lane] = (laneCounts[s.lane] || 0) + 1;
    if (slotDiscriminates(s)) laneDiscCounts[s.lane] = (laneDiscCounts[s.lane] || 0) + 1;
  }
  const mustKeep = (s) =>
    s.loadBearing
    || laneCounts[s.lane] === 1
    || (slotDiscriminates(s) && laneDiscCounts[s.lane] === 1);

  const forced = A.SLOTS.filter(mustKeep);
  const optional = A.SLOTS.filter((s) => !mustKeep(s));
  for (let i = optional.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [optional[i], optional[j]] = [optional[j], optional[i]];
  }
  const chosen = new Set([...forced, ...optional.slice(0, Math.max(0, PLAYED - forced.length))].map((s) => s.id));
  // Keep authored order — the pitch has a rhythm and shuffling it reads wrong.
  const played = A.SLOTS.filter((s) => chosen.has(s.id));

  const mixed = mixFindings(A, branch, [...chosen], seed);
  const findingOf = (slot) => (!mixed || slot.loadBearing ? branch : mixed.has(slot.id) ? "rug" : "legit");

  const claims = played.map((slot) => {
    const b = slot[findingOf(slot)];
    return {
      id: slot.id,
      speaker: "demon",
      shape: slot.shape,
      // Which adviser could settle this, and its agenda-rail label. The lane
      // is public from second zero — the game is materiality and timing (which
      // claim inside a lane deserves the one use), not a lane map you memorise.
      lane: slot.lane,
      subject: slot.subject,
      // Does pressing this claim tell you WHICH BRANCH you're in? Derived from
      // the authored data rather than hand-tagged, so it can never drift out of
      // sync with the prose. Never sent to the FLOOR — autopsy only.
      // In a mixed case only the deciding claim does: the others can come back either way.
      discriminates: mixed ? !!slot.loadBearing : slotDiscriminates(slot),
      // loadBearing only means anything when there IS something to find.
      loadBearing: !!slot.loadBearing,
      // THE FRAMING SENTENCE THE SELLER OPENS THE POINT WITH. Slot-level and
      // therefore branch-independent by construction, exactly like `fact` and
      // `spin`: it is deck language, never evidence, so there is nothing in it
      // that could differ between a rug and an honest run. A claim now reads
      // lead → fact → spin: what this point is about, the checkable specifics,
      // and the inference sold on top of them.
      lead: resolve(slot.lead),
      fact: resolve(slot.fact),
      spin: resolve(slot.spin),
      backing: backingOf(slot) ?? b.backing,
      // GENERIC IS HOISTED TO THE SLOT on every rewritten claim, so the seller's
      // shallow answer CANNOT differ by branch — the leak is now impossible by
      // construction rather than caught by assertion. The per-branch fallback
      // exists for exactly one case: the loadBearing claim, which invariant 1
      // requires stay reachable on a free press and therefore MUST discriminate.
      press: { generic: withIcon(slot.generic ?? b.generic, slot.icon), sharp: withIcon(b.sharp, slot.icon) },
      // Optional, and the same in both branches: this claim's own lines for Virgil and the matching analyst.
      tip: slot.tip ?? null,
      desk: slot.desk ?? null,
      // Optional: a real word and its plain meaning. `term` shows under the claim, `learn` only at the end.
      term: slot.term ?? null,
      learn: slot.learn ?? null,
    };
  });

  return {
    id: `${pickedId}:${seed}`,
    archetype: pickedId,
    // The player-facing name of the pattern. `archetype` is a code slug and was
    // being printed on the post-deal screen; this is what the UI shows.
    archetypeLabel: A.ARCHETYPE_LABEL || pickedId,
    // Is the pattern's name true of this deal? See patternFits.
    patternFits: patternFits(pickedId, branch),
    // What would have given it away — the one thing the post-deal screen can
    // teach that the player's own deal can't, because it generalises.
    archetypeTell: A.ARCHETYPE_TELL || "",
    // The pattern library entry this deal is an instance of. Art + dossier are
    // shown at the autopsy — that's where the archetype gets NAMED, so the
    // player leaves with a read they can reuse rather than one token's answer.
    exemplar: (() => {
      const coin = getCardById(A.EXEMPLAR_COIN);
      return coin ? { id: coin.id, name: coin.name, ticker: coin.ticker,
        note: coin.caseRef?.note || "", art: getCardArt(coin.id) } : null;
    })(),
    ticker: vars.ticker,
    name: vars.name,
    chain: vars.chain,
    // WHAT IT IS, in words the record and the opening can both print. Rolled
    // blind of archetype and branch — see the note on vars.sector above.
    sector: vars.sector,
    // Only a case that isn't crypto has these. See CLIENT in archetypes/guaranteedIncome.js.
    file: client?.file ?? null,
    pitcher: A.PITCHER ?? null,
    pitching: client?.pitching ?? null,
    opening: A.OPENING ? A.OPENING({ ...vars, count: countWord(claims.length) }) : null,
    recordedOnly: !!client,
    truth: rolled.truth,          // 1 = rug, 0 = legit
    outcome: branch,
    collapseDay: branch === "rug" ? vars.collapseDay : null,
    verdictLabel: branch === "rug" ? "SHORT" : "LONG",
    surface: {
      age: vars.age, mcap: vars.mcap, holders: vars.holders,
      price: vars.price, change24h: vars.change24h, social: vars.social,
    },
    claims,
    autopsy: Object.fromEntries(A.SLOTS.map((slot) => [slot.id, A.AUTOPSY[findingOf(slot)][slot.id]])),
    // One claim decides it, and the rest are there to be weighed. See mixFindings.
    mixed: !!mixed,
    // WHAT BECAME OF IT — legit only, and narration only. See fates.js and §7
    // item 7: the archetype's legit line says the CLAIMS held, the fate says
    // what happened to the venture, and they are different axes. A rug branch
    // already has its ending, so it gets no fate.
    //
    // ROLLED OFF ITS OWN STREAM, always, even on a rug. Rolling it only on legit
    // would make the draw conditional on the branch, and the reason it rides a
    // salted stream at all (see FATE_SALT) is so that no roll here can disturb
    // or observe another. Nothing reads `fate` before the reveal.
    fate: branch === "legit" && !client ? fate : null,
    resolution: client ? A.RESOLUTION[branch](vars) : branch === "legit"
      ? `${A.RESOLUTION.legit(vars)} ${fateLine(fate, vars.name)}`
      : A.RESOLUTION.rug(vars),
  };
}

/* ---------------------------------------------------------------------- *
 * EVERY DEAL IS A FRESH ROLL.
 *
 * `pressRun.js` — the controller — never sees a seed; it takes a deal object.
 * So which deal you get is purely which number goes into instanceDeal(), which
 * is why changing this costs nothing and never touches the resolver.
 *
 * THE HISTORY, BECAUSE IT'S A RULE AND NOT A STORY. The deal used to always be
 * dailySeed(), which made the opening dice a lie: you pressed ROLL and received
 * something decided at midnight for everybody — *"if the deal is already
 * predetermined for the day, then rolling the dice is pointless"* (author,
 * 2026-07-28). A LOCAL/DAILY mode split was built to fix it, then cut the same
 * day once the daily's last justification went with the leaderboard:
 *
 *   - leaderboard fairness   -> rejected outright (VC_GAME.md §8)
 *   - anti-reroll-fishing    -> only matters when there's a rank to protect
 *   - BOOK continuity        -> local runs bank just as well
 *   - a shared talking point -> real, but Wordle-shaped, and entirely latent
 *                               until something is built to exploit it
 *
 * The last one is the only live argument and it is a bet on traction:
 * *"that seems like a build-out for the scenario where the game gets lots and
 * lots of traction and buzz — not likely. But I am hoping for a nice little
 * engagement puzzle."* A nice little engagement puzzle wants a fresh deal every
 * sitting and a collection to fill, not a daily ritual with nowhere to go.
 *
 * `dailySeed` is KEPT and unused. It is six lines, it is the whole restore
 * path, and deleting it would only mean rewriting it if a share hook ever
 * lands. Nothing calls it.
 * ---------------------------------------------------------------------- */

/**
 * A fresh deal, every time you sit down. Genuinely random per call — the one
 * place in this game where that's correct, because it IS the roll. Everything
 * downstream stays pure: instanceDeal(seed) is deterministic, so any run can
 * still be replayed exactly from its seed.
 */
export function rollSeed() {
  // 1..2^31, avoiding 0 because callers treat a falsy seed as "not set".
  return 1 + Math.floor(Math.random() * 2147483646);
}

/** UTC date seed. UNUSED — see the note above; kept as the restore path for a
 *  shared daily, which needs a social hook to be worth anything. */
export function dailySeed(d = null) {
  const now = d || new Date();
  return Number(
    `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, "0")}${String(now.getUTCDate()).padStart(2, "0")}`
  );
}
