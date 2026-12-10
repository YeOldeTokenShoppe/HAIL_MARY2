#!/usr/bin/env node
// TRIAL (2026-12-07): five Traders a deck. Sim only; reads the engine, changes nothing.
// Written when the Byzantine General had left the set and Devotion offered four Traders to Degen's six: it moves one of Degen's
// Traders onto Devotion's roster for the length of the run, plays Devotion against Degen, and counts who wins, how long a game
// is, and how each Trader does. The bots take a Trader from their deck's roster at random, as the engine has them. (Eugene went
// to Devotion that night with a changed Spectacle, so the rosters are five and five and --move takes one of Degen's five.)
//   node pt3-trial-roster.mjs --games 12000                    the rosters as they are, then each of Degen's Traders moved in turn
//   node pt3-trial-roster.mjs --games 12000 --move unicornio   one move only (a design key; "none" = the rosters as they are)
//   --seed N (1, the sim's own default, so "none" gives the figures `node pt3-sim.js --games N` prints)
//   --premium N   Eugene's Spectacle premium in $M, for the run (0 as the engine has it; 25 until 2026-12-07): what each unsold Asset counts over its valuation
//   --mode shuffle   the General shuffle, the rosters as they are: each Trader's win rate there (--move is not read)
import { playOne, ROSTER, RECIPES, byKey } from './pt3-sim.js';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const GAMES = +arg('games', 4000), SEED = +arg('seed', 1), MOVE = arg('move', 'all'), PREMIUM = arg('premium', null), MODE = arg('mode', 'decks');
if (PREMIUM != null) byKey.unicornio.premium = +PREMIUM; // the engine copies byKey when it deals, so this holds for the run
const DEV0 = [...ROSTER.devotion], DEG0 = [...ROSTER.degen];
const nm = (k) => (byKey[k] ? byKey[k].name : k), pct = (w, g) => (g ? (w / g * 100).toFixed(1) + '%' : '-');
const copies = (deck, k) => (RECIPES[deck].find((x) => x[0] === k) || [0, 0])[1];

async function run(move) {
  ROSTER.devotion = move ? [...DEV0, move] : [...DEV0]; ROSTER.degen = move ? DEG0.filter((k) => k !== move) : [...DEG0];
  const T = { dev: 0, n: 0, rounds: 0, by4: 0, first: 0, st: {} };
  for (let i = 0; i < GAMES; i++) {
    const r = await playOne({ seed: SEED + i, nPlayers: 2, decks: MODE === 'shuffle' ? 'shuffle' : 'devotion,degen', rotate: i % 2 }).run();
    if (!r.winner) continue; T.n++; T.rounds += r.turns; if (r.turns <= 4) T.by4++; if (r.winnerIdx === 0) T.first++;
    const w = r.players.find((p) => p.name === r.winner); if (w.recipe === 'devotion') T.dev++;
    for (const p of r.players) { const s = (T.st[p.starter] ||= { g: 0, w: 0, deck: p.recipe }); s.g++; if (p.name === r.winner) s.w++; }
  }
  return T;
}
const line = (label, T) => `${label.padEnd(34)} Devotion wins ${pct(T.dev, T.n)} (${T.dev}/${T.n}) · ${(T.rounds / T.n).toFixed(2)} rounds · over by round 4: ${pct(T.by4, T.n)} · first player wins ${pct(T.first, T.n)}`;
const traders = (T) => ['devotion', 'degen'].map((d) => '    ' + d.padEnd(9) + Object.entries(T.st).filter(([, s]) => s.deck === d).sort((a, b) => b[1].w / b[1].g - a[1].w / a[1].g).map(([k, s]) => `${nm(k)} ${pct(s.w, s.g)} of ${s.g}`).join(' · ')).join('\n');

if (MODE === 'shuffle') { const T = await run(null); console.log(`The General shuffle · ${GAMES} games · seed ${SEED}${PREMIUM != null ? ` · Eugene's premium $${+PREMIUM}M` : ''} · ${(T.rounds / T.n).toFixed(2)} rounds · a Trader's win rate moves about ${(196 * Math.sqrt(0.25 / (GAMES / 5))).toFixed(1)} points either way by chance`);
  console.log('    ' + Object.entries(T.st).sort((a, b) => b[1].w / b[1].g - a[1].w / a[1].g).map(([k, s]) => `${nm(k)} ${pct(s.w, s.g)} of ${s.g}`).join(' · ')); process.exit(0); }
console.log(`Devotion against Degen${PREMIUM != null ? ` · Eugene's premium $${+PREMIUM}M` : ''} · ${GAMES} games a line · seed ${SEED} · a deck's win rate moves about ${(196 * Math.sqrt(0.25 / GAMES)).toFixed(1)} points either way by chance, a Trader's about ${(196 * Math.sqrt(0.25 / (GAMES / 5))).toFixed(1)}`);
const base = MOVE === 'all' || MOVE === 'none' ? await run(null) : null;
if (base) { console.log(line(`as they are (${DEV0.length} and ${DEG0.length})`, base)); console.log(traders(base)); }
for (const k of MOVE === 'all' ? DEG0 : MOVE === 'none' ? [] : [MOVE]) {
  if (!DEG0.includes(k)) { console.error(`--move: one of ${DEG0.join(' | ')} | none`); process.exit(1); }
  const T = await run(k), c = byKey[k].companion, own = c ? `${nm(c.card)}: ${copies('devotion', c.card)} in Devotion's deck, ${copies('degen', c.card)} in Degen's` : 'no card of their own';
  console.log(line(`${nm(k)} to Devotion (${DEV0.length + 1} and ${DEG0.length - 1})`, T)); console.log(`    their own card is ${own}`); console.log(traders(T));
}
