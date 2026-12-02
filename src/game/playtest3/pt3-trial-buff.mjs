#!/usr/bin/env node
// TRIAL (2026-12-01): STRONGER EFFECTS FOR THE WEAK CARDS (rules.buff in pt3-sim.js), one at a time and together. Sim only.
// For each: the game as a whole, how often the card is used once drawn (it was: The Rosary 12%, Pocket Saint 38%, The Chart
// Cathedral 43%, The Stimulus 11% in the shuffle), and how its users fare.   node pt3-trial-buff.mjs --games 4000 [--decks shuffle]
import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const { Game, GreedyBot, RULES, BUFF_ALL } = await import(pathToFileURL(path.join(HERE, 'pt3-sim.js')).href);
const ARGV = process.argv.slice(2); const arg = (k, d) => { const i = ARGV.indexOf('--' + k); return i < 0 ? d : ARGV[i + 1]; }; const GAMES = +arg('games', 4000), DECKS = arg('decks', 'starters');
const WATCH = { rosary: 'The Rosary', catedral: 'The Chart Cathedral', stimulus: 'The Stimulus', infierno: 'The Inferno', stoploss: 'Stop Loss' };
const CASES = [['THE RULE (Rosary all, Cathedral both, Stimulus)', RULES.buff], ['none of the three (Stop Loss is in either way)', {}], ['The Rosary keeps a candle', { rosary: true }], ['The Rosary keeps two candles', { rosary: 2 }], ['The Rosary keeps every candle', { rosary: 'all' }], ['Chart Cathedral: two offers', { catedral: 'offer' }], ['Chart Cathedral: two offers + candle pay', { catedral: 'both' }], ['The Stimulus pays $50M', { stimulus: true }], ['The Inferno is debt too', { infierno: true }], ['ALL FIVE', BUFF_ALL]];
for (const [label, buff] of CASES) { const R = { won: 0, rounds: 0, dev: 0, first: 0, hail: 0, hailWon: 0, n: 0 }, C = {};
  for (let i = 0; i < GAMES; i++) { const recs = DECKS === 'starters' ? (i & 2 ? ['degen', 'devotion'] : ['devotion', 'degen']) : ['shuffle', 'shuffle'];
    const players = [0, 1].map((j) => ({ name: 'AB'[j], recipe: recs[j], starter: null, policy: new GreedyBot() })); if (i % 2) players.push(players.shift());
    const g = new Game({ players, seed: 818100 + i, rules: { ...RULES, buff } }); const seen = new Map(g.players.map((p) => [p, {}]));
    const note = (p, c, k) => { if (c && WATCH[c.key]) (seen.get(p)[c.key] ||= { d: 0, u: 0 })[k]++; }; for (const p of g.players) for (const c of p.hand) note(p, c, 'd');
    g.hooks = { onDraw: (p, c) => note(p, c, 'd'), onAction: (p, a, b, result) => { if (result && a.t === 'play') note(p, a.c, 'u'); } };
    await g.run(); if (!g.winner) continue; R.won++; R.rounds += g.turnNo; if (g.winner.recipe === 'devotion') R.dev++; if (g.winner === g.order[0]) R.first++;
    for (const p of g.players) { R.hail += p.stats.hail || 0; R.hailWon += p.stats.hailWon || 0; for (const [k, e] of Object.entries(seen.get(p))) { const r = C[k] ||= { d: 0, u: 0, gU: 0, wU: 0, gN: 0, wN: 0 }; r.d++; if (e.u) { r.u++; r.gU++; if (g.winner === p) r.wU++; } else { r.gN++; if (g.winner === p) r.wN++; } } } }
  const keys = Object.keys(buff).length ? Object.keys(WATCH).filter((k) => buff[k] || k === 'stoploss') : Object.keys(WATCH);
  console.log(`${label.padEnd(40)} rounds ${(R.rounds / R.won).toFixed(2)}${DECKS === 'starters' ? ` · Devotion ${(R.dev / R.won * 100).toFixed(1)}%` : ''} · first ${(R.first / R.won * 100).toFixed(1)}% · Hail Marys a player ${(R.hail / GAMES / 2).toFixed(2)}, answered ${(R.hailWon / GAMES / 2).toFixed(2)}\n` + keys.filter((k) => C[k]).map((k) => { const r = C[k]; return `      ${WATCH[k].padEnd(26)} used ${(r.u / r.d * 100).toFixed(0)}% of the times drawn · wins ${r.gU ? (r.wU / r.gU * 100).toFixed(0) : 'n/a'}% used, ${r.gN ? (r.wN / r.gN * 100).toFixed(0) : 'n/a'}% not`; }).join('\n')); }
