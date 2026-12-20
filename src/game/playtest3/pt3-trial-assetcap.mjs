#!/usr/bin/env node
// TRIAL (2026-12-19): HOW MANY ASSETS SHOULD A DECK HOLD? Sim only; reads the engine, changes nothing.
// Michelle: "let's cap the number of asset cards." DECK_RULES asks for at least 10 Assets in 35 cards and sets no upper limit.
// A deck of each Asset count is built from the cards that do best in the General shuffle (ranked here, by how often a player who
// held the card won: 8,000 games), the best Assets first, two copies at most, and the rest of the 35 from the best of the other
// cards (8 Calamities at most). Each deck then plays BOT's six decks (Standard and Hard), random Traders, seats alternating.
//   node pt3-trial-assetcap.mjs --games 3000
import { Game, GreedyBot, ROSTER, BOT_DECKS, BOT_DECKS_HARD, DECK_POOL, DECK_RULES, byKey } from './pt3-sim.js';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const GAMES = +arg('games', 3000), RANKG = +arg('rank', 8000), T = ROSTER.custom;
class G extends Game { async draw(p, silent) { const c = await super.draw(p, silent); if (c && p.hand.includes(c)) (p._held ||= new Set()).add(c.key); return c; } }
const S = {};
for (let i = 0; i < RANKG; i++) { const players = [0, 1].map((j) => ({ name: 'AB'[j], recipe: 'shuffle', starter: null, policy: new GreedyBot() })); if (i % 2) players.push(players.shift());
  const g = new G({ players, seed: 909000 + i }); await g.run(); for (const p of g.players) for (const k of p._held || []) { const s = (S[k] ||= { n: 0, w: 0 }); s.n++; if (g.winner === p) s.w++; } }
const rate = (k) => (S[k] ? S[k].w / S[k].n : 0.45), ranked = DECK_POOL.filter((k) => S[k]).sort((a, b) => rate(b) - rate(a));
const assets = ranked.filter((k) => byKey[k].type === 'asset'), others = ranked.filter((k) => byKey[k].type !== 'asset');
function deckOf(nAssets) { const keys = []; let cal = 0;
  for (let copy = 0; copy < DECK_RULES.copies && keys.length < nAssets; copy++) for (const k of assets) { if (keys.length >= nAssets) break; keys.push(k); }
  for (let copy = 0; copy < DECK_RULES.copies && keys.length < DECK_RULES.size; copy++) for (const k of others) { if (keys.length >= DECK_RULES.size) break; if (byKey[k].type === 'hazard') { if (cal >= DECK_RULES.maxCalamities) continue; cal++; } keys.push(k); }
  return keys; }
const FIELD = [...Object.values(BOT_DECKS), ...Object.values(BOT_DECKS_HARD)].map((d) => ({ name: d.name, deck: d.keys }));
async function score(keys, n, base) { let w = 0, rounds = 0, dead = 0, turns = 0;
  for (let i = 0; i < n; i++) { const opp = FIELD[i % FIELD.length], mine = T[(base + i) % 8], theirs = T[(base + i * 3 + 1) % 8 === (base + i) % 8 ? (base + i + 1) % 8 : (base + i * 3 + 1) % 8];
    const players = [{ name: 'A', deck: keys, starter: mine, policy: new GreedyBot() }, { name: 'B', deck: opp.deck, starter: theirs, policy: new GreedyBot() }]; if (i % 2) players.push(players.shift());
    const g = new Game({ players, seed: base * 1000 + i }); await g.run(); const a = g.players.find((p) => p.name === 'A'); if (g.winner === a) w++; rounds += g.turnNo;
    dead += a.hand.filter((c) => c.type === 'asset').length; turns++; }
  return { win: w / n, rounds: rounds / n, stuck: dead / turns }; }
console.log(`the best Assets: ${assets.slice(0, 6).map((k) => byKey[k].name + ' ' + (rate(k) * 100).toFixed(0)).join(', ')} · the best of the rest: ${others.slice(0, 6).map((k) => byKey[k].name + ' ' + (rate(k) * 100).toFixed(0)).join(', ')}`);
console.log(`each deck plays BOT's six decks, ${GAMES} games (±${(Math.sqrt(0.25 / GAMES) * 100).toFixed(1)})`);
const only = arg('only', null);
for (const n of (only ? only.split(',').map(Number) : [10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 35])) { const r = await score(deckOf(n), GAMES, 77);
  console.log(`  ${String(n).padStart(2)} Assets, ${String(DECK_RULES.size - n).padStart(2)} others · wins ${(r.win * 100).toFixed(1)}% · rounds ${r.rounds.toFixed(1)} · Assets left in hand at the end ${r.stuck.toFixed(1)}`); }
