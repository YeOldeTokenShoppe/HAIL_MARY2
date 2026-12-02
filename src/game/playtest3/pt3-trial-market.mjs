#!/usr/bin/env node
// TRIAL (2026-11-30): A MARKET THAT MOVES EVERY ROUND, AND VOLATILITY. Sim only: the rule in play is unchanged.
// Today 8 of the 20 Fates move the price of every Asset for the round (5 up, 2 down, The Holy Roller either way); 12 say nothing.
// Here the 12 get an arrow too (ARROWS: the same card always has the same arrow, as if printed), and some Assets feel the market
// more or less (VOL: 0 not at all, 2 twice over). Bots: `std` the engine's; `patient` will not sell into a falling market
// unless the sale wins the game. Each line: std v std (how the game changes), then patient v std (does waiting pay?).
// SECOND RUN (same night): `rules.sells`, more than one sale in a turn, so that holding through a bad round does not waste the turn.
// (The first run's cases, one sale a turn at +-25/50/100, are in PLAYTEST3.md.)
//   node pt3-trial-market.mjs --games 2000
import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const { Game, GreedyBot, RULES } = await import(pathToFileURL(path.join(HERE, 'pt3-sim.js')).href);
const ARGV = process.argv.slice(2); const GAMES = +(ARGV[ARGV.indexOf('--games') + 1] || 2000);
const DOWN = ['swan', 'ballena', 'rueda', 'techwreck', 'moralhazard', 'fall', 'illuminati'], UP = ['moneda', 'feast', 'mardigras'];
const arrows = (n, down = DOWN, up = UP) => Object.fromEntries([...down.map((k) => [k, -n]), ...up.map((k) => [k, n])]);
const VOL = { bono: 0, stablecoin: 0, jardin: 0, realestate: 0, meme: 2, tech: 2, perp: 2, oil: 2 };
const CASES = [['today, 1 sale a turn', {}, null, 1], ['today, 2 sales a turn', {}, null, 2], ['today, any number of sales', {}, null, 9],
  ['every round ±$50M, 1 sale', arrows(50), null, 1], ['every round ±$50M, 2 sales', arrows(50), null, 2], ['every round ±$50M, any number', arrows(50), null, 9],
  ['every round ±$50M + volatility, any number', arrows(50), VOL, 9]];
class Patient extends GreedyBot { score(g, p, a) { const s = super.score(g, p, a); if (a.t === 'sell' && a.pros !== false && g.saleBonusFor(p, a.a) < 0 && s < 5000) return Math.min(s, 0); return s; } }
async function run(ar, vol, mkB, sells = 1) { const R = { won: 0, B: 0, first: 0, rounds: 0, flips: 0, comeback: 0, sales: { up: 0, flat: 0, down: 0 }, mkt: 0, n: 0 };
  for (let i = 0; i < GAMES; i++) { const recs = i & 2 ? ['degen', 'devotion'] : ['devotion', 'degen'];
    const players = [0, 1].map((j) => ({ name: 'AB'[j], recipe: recs[j], starter: null, policy: j ? mkB() : new GreedyBot() })); if (i % 2) players.push(players.shift());
    const g = new Game({ players, seed: 818100 + i, rules: { ...RULES, vol, sells } }); for (const c of g.fates) if (ar[c.key] != null) c.market = ar[c.key];
    const firstP = g.players[0]; let lead = null, flips = 0, at3 = null;
    g.hooks = { onFate: () => { const [a, b] = g.players; const l = a.cash === b.cash ? lead : a.cash > b.cash ? a : b; if (l && lead && l !== lead) flips++; lead = l; if (g.turnNo === 4) at3 = lead; },
      onAction: (p, a, before, result) => { if (a.t === 'sell' && result && a.pros !== false) { const m = g.saleBonusFor(p, a.a); R.sales[m > 0 ? 'up' : m < 0 ? 'down' : 'flat']++; R.mkt += m; R.n++; } } };
    await g.run(); if (!g.winner) continue; R.won++; R.rounds += g.turnNo; R.flips += flips; if (g.winner.name === 'B') R.B++; if (g.winner === firstP) R.first++; if (at3 && at3 !== g.winner) R.comeback++; }
  return R; }
console.log(`${GAMES} games a line. A point or two either way is noise.`);
for (const [label, ar, vol, sells] of CASES) { const s = await run(ar, vol, () => new GreedyBot(), sells), p = await run(ar, vol, () => new Patient(), sells); const t = s.sales.up + s.sales.flat + s.sales.down;
  console.log(`${label.padEnd(38)} rounds ${(s.rounds / s.won).toFixed(2)} · lead changes ${(s.flips / s.won).toFixed(2)} · behind at round 4 yet wins ${(s.comeback / s.won * 100).toFixed(0)}% · first player ${(s.first / s.won * 100).toFixed(1)}% · sales up/flat/down ${[s.sales.up, s.sales.flat, s.sales.down].map((n) => Math.round(n / t * 100)).join('/')}% · market per sale $${(s.mkt / s.n).toFixed(0)}M · PATIENT beats std ${(p.B / p.won * 100).toFixed(1)}% (sells into a fall ${Math.round(p.sales.down / (p.sales.up + p.sales.flat + p.sales.down) * 100)}%)`); }
