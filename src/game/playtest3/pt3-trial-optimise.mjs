// THE OPTIMISED-DECK SIMULATOR (2026-12-17; Phase 1 of "RL80 Trading Card Game, what a complete TCG needs": the gate before built decks go
// further is "no must-have card"). A bot builds the strongest 35-card deck it can: it starts from a deck, swaps one card at a time, and keeps
// a swap when the deck wins more against a field of opponents (BOT's three decks and the two starter decks, random Traders). Each try is
// played on the same games as the deck it would replace (same seeds), so luck cancels out; a new block of games every step keeps it from
// fitting one set of dice. Several climbs from different starts are run; a card that every climb ends up holding twice is a must-have.
//   node pt3-trial-optimise.mjs --run 1 --steps 40 --games 200 --out opt-1.json     one climb (start: --from income|longshots|raider|random)
//   --theme income|longshots|raider   keep the deck's character (THEMES, below): BOT's Hard decks are climbed this way
//   node pt3-trial-optimise.mjs --summary opt-*.json                                  what the climbs agree on
import { readFileSync, writeFileSync } from 'node:fs';
import { Game, GreedyBot, ROSTER, BOT_DECKS, DECK_POOL, DECK_RULES, checkDeck, byKey, makeRng } from './pt3-sim.js';
const A = Object.fromEntries(process.argv.slice(2).map((a, i, r) => a.startsWith('--') ? [a.slice(2), r[i + 1] && !r[i + 1].startsWith('--') ? r[i + 1] : true] : []).filter((x) => x.length));
const T = ROSTER.custom;
const FIELD = [...Object.values(BOT_DECKS).map((d) => ({ name: d.name, deck: d.keys })), { name: 'Devotion', recipe: 'devotion' }, { name: 'Degen', recipe: 'degen' }];
async function score(keys, base, n) { let w = 0; for (let i = 0; i < n; i++) { const opp = FIELD[i % FIELD.length], mine = T[(base + i) % 8], theirs = T[(base + i * 3 + 1) % 8 === (base + i) % 8 ? (base + i + 1) % 8 : (base + i * 3 + 1) % 8];
    const players = [{ name: 'A', deck: keys, starter: mine, policy: new GreedyBot() }, { name: 'B', ...(opp.deck ? { deck: opp.deck } : { recipe: opp.recipe }), starter: theirs, policy: new GreedyBot() }]; if (i % 2) players.push(players.shift());
    const g = new Game({ players, seed: base * 1000 + i }); await g.run(); if (g.winner && g.winner.name === 'A') w++; } return w / n; }
// THEMES (2026-12-17, for BOT's Hard decks): --theme keeps a deck's character while it climbs. A swap that breaks the theme is not tried.
const kind = (k) => byKey[k].type === 'asset' ? byKey[k].risk : byKey[k].type;
const THEMES = { income: (k) => k.filter((x) => kind(x) === 'safe').length >= 11 && !k.some((x) => kind(x) === 'speculative'),
  longshots: (k) => k.filter((x) => kind(x) === 'speculative').length >= 10 && k.filter((x) => kind(x) === 'grace').length >= 5,
  raider: (k) => k.filter((x) => kind(x) === 'hazard').length >= 7 };
const themeOk = (k) => !A.theme || THEMES[A.theme](k);
function mutate(keys, rng) { for (let t = 0; t < 200; t++) { const k = [...keys]; k.splice(Math.floor(rng() * k.length), 1); const c = checkDeck(k).count, add = DECK_POOL.filter((x) => (c[x] || 0) < DECK_RULES.copies);
    k.push(add[Math.floor(rng() * add.length)]); if (checkDeck(k).ok && themeOk(k) && k.slice().sort().join() !== keys.slice().sort().join()) return k; } return keys; }
function randomDeck(rng) { for (;;) { const k = []; const assets = DECK_POOL.filter((x) => byKey[x].type === 'asset'); while (k.filter((x) => byKey[x].type === 'asset').length < 12) { const a = assets[Math.floor(rng() * assets.length)]; if (k.filter((x) => x === a).length < 2) k.push(a); }
  while (k.length < DECK_RULES.size) { const a = DECK_POOL[Math.floor(rng() * DECK_POOL.length)]; if (k.filter((x) => x === a).length < 2) k.push(a); } if (checkDeck(k).ok) return k; } }
if (A.summary) { const files = process.argv.slice(process.argv.indexOf('--summary') + 1).filter((f) => f.endsWith('.json')); const runs = files.map((f) => JSON.parse(readFileSync(f, 'utf8')));
  const tally = {}; for (const r of runs) { const c = checkDeck(r.deck).count; for (const k of DECK_POOL) (tally[k] ||= []).push(c[k] || 0); }
  console.log(`${runs.length} climbs. Each ends with a deck and its win rate against the field on 1000 fresh games:`); for (const r of runs) console.log(`  climb ${r.run} from ${r.from}: ${(100 * r.start).toFixed(1)}% at the start, ${(100 * r.final).toFixed(1)}% at the end (${r.kept} swaps kept of ${r.steps})`);
  const rows = Object.entries(tally).map(([k, v]) => ({ k, avg: v.reduce((s, x) => s + x, 0) / v.length, all2: v.every((x) => x === 2), all: v.every((x) => x > 0), none: v.every((x) => x === 0) }));
  console.log('\nIn every optimised deck, twice (a must-have): ' + (rows.filter((r) => r.all2).map((r) => byKey[r.k].name).join(', ') || 'none'));
  console.log('In every optimised deck: ' + (rows.filter((r) => r.all && !r.all2).map((r) => `${byKey[r.k].name} (${r.avg.toFixed(1)})`).join(', ') || 'none'));
  console.log('In no optimised deck: ' + (rows.filter((r) => r.none).map((r) => byKey[r.k].name).join(', ') || 'none'));
  console.log('\nCopies per deck, on average, most first:'); console.log('  ' + rows.filter((r) => r.avg > 0).sort((a, b) => b.avg - a.avg).map((r) => `${byKey[r.k].name} ${r.avg.toFixed(1)}`).join(' · '));
  process.exit(0); }
const run = +(A.run || 1), steps = +(A.steps || 40), n = +(A.games || 200), rng = makeRng(run * 7919); const from = A.from || ['income', 'longshots', 'raider', 'random'][(run - 1) % 4];
let deck = A.start ? JSON.parse(readFileSync(A.start, 'utf8')).deck /* --start f.json: climb on from an earlier climb's deck */ : from === 'random' ? randomDeck(rng) : [...BOT_DECKS[from].keys]; const start = await score(deck, 900000 + run, 1000); let kept = 0;
for (let s = 0; s < steps; s++) { const base = run * 100000 + s * 7; const cand = mutate(deck, rng); const a = await score(deck, base, n), b = await score(cand, base, n);
  let keep = b > a + 0.015; if (keep) { const a2 = await score(deck, base + 3, n), b2 = await score(cand, base + 3, n); keep = b2 > a2; } /* a swap must win clearly, and again on fresh games: luck alone kept half of all swaps */
  if (keep) { deck = cand; kept++; } if (A.verbose) console.log(`step ${s + 1}: ${(100 * a).toFixed(1)}% → ${(100 * b).toFixed(1)}% ${b > a ? 'kept' : ''}`); }
const final = await score(deck, 900000 + run, 1000);
const out = { run, from, steps, games: n, start, final, kept, deck }; writeFileSync(A.out || `opt-${run}.json`, JSON.stringify(out));
console.log(`climb ${run} from ${from}: ${(100 * start).toFixed(1)}% → ${(100 * final).toFixed(1)}% (${kept} swaps kept)`);
