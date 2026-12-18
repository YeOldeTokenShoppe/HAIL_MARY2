// BUILT DECKS, BOT AGAINST BOT (2026-12-17). Each of BOT's three decks (BOT_DECKS) against each other and against the starter decks, a
// random Trader of the eight for each side. Every deck is checked against DECK_RULES first.
//   node pt3-trial-decks.mjs --games 1000
import { Game, GreedyBot, ROSTER, RECIPES, BOT_DECKS, checkDeck } from './pt3-sim.js';
const A = Object.fromEntries(process.argv.slice(2).map((a, i, r) => a.startsWith('--') ? [a.slice(2), r[i + 1]] : []).filter((x) => x.length));
const N = +(A.games || 1000); const T = ROSTER.custom;
for (const [k, d] of Object.entries(BOT_DECKS)) { const c = checkDeck(d.keys); console.log(`${d.name}: ${c.n} cards, ${c.assets} Assets, ${c.calamities} Calamities ${c.ok ? 'legal' : 'ILLEGAL ' + c.errors.join('; ')}`); }
const sides = { ...Object.fromEntries(Object.entries(BOT_DECKS).map(([k, d]) => [d.name, { deck: d.keys }])), Devotion: { recipe: 'devotion' }, Degen: { recipe: 'degen' } };
const names = Object.keys(sides), wins = Object.fromEntries(names.map((n) => [n, { w: 0, n: 0 }])); let rounds = 0, games = 0;
for (let a = 0; a < names.length; a++) for (let b = a + 1; b < names.length; b++) { let w = 0, n = 0;
  for (let i = 0; i < N; i++) { const ta = T[i % 8], tb = T[(i * 5 + 3) % 8 === i % 8 ? (i + 1) % 8 : (i * 5 + 3) % 8];
    const players = [{ name: 'A', ...sides[names[a]], starter: ta, policy: new GreedyBot() }, { name: 'B', ...sides[names[b]], starter: tb, policy: new GreedyBot() }]; if (i % 2) players.push(players.shift());
    const g = new Game({ players, seed: 31000 + i }), r = await g.run(); if (!g.winner) continue; n++; games++; rounds += r.turns; if (g.winner.name === 'A') w++; }
  wins[names[a]].w += w; wins[names[a]].n += n; wins[names[b]].w += n - w; wins[names[b]].n += n;
  console.log(`  ${names[a].padEnd(14)} beats ${names[b].padEnd(14)} ${(100 * w / n).toFixed(1)}%`); }
console.log(`overall (${games} games, ${(rounds / games).toFixed(1)} rounds): ` + names.map((n) => `${n} ${(100 * wins[n].w / wins[n].n).toFixed(1)}%`).join(' · '));
