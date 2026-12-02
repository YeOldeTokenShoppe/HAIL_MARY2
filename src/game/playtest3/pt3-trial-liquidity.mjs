#!/usr/bin/env node
// TRIAL (2026-12-01): LIQUIDITY AS A HEAD START (prayer.liq in pt3-sim.js). Sim only. Michelle: the opening roll decides who goes
// first, and a Trader's Liquidity (today's Ethos, 1 to 4) is the money they begin with, $50M a point; the aim is even odds for
// every Trader. Each line: how often each opening Trader wins (the bots' own play, starter decks), who goes first, and how long.
//   node pt3-trial-liquidity.mjs --games 8000
import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const { Game, GreedyBot, RULES } = await import(pathToFileURL(path.join(HERE, 'pt3-sim.js')).href);
const ARGV = process.argv.slice(2); const GAMES = +(ARGV[ARGV.indexOf('--games') + 1] || 8000);
const OLD = { prayer: { windfall: 20, rest: 10, candles: 2 }, liquidity: false }; // the opening before 2026-12-01
const CASES = [['before: prayer $200M / $100M + 2 candles', OLD], ['THE RULE: $100M + $25M a point, 2 candles', {}], ['$50M a point, sale bonus kept', { ...OLD, prayer: { liq: 5 } }], ['$50M a point, no sale bonus', { prayer: { liq: 5 } }], ['$50M + $25M a point, 2 candles', { prayer: { liq: 2.5, base: 5, candles: 2 } }], ['the rule, 1 candle', { prayer: { liq: 2.5, base: 10, candles: 1 } }]];
const NAME = { investigadora: 'Marisol', bot: 'Octobot', celebridad: 'Influencer', unicornio: 'Eugene', general: 'General', diablito: 'Connor', prospector: 'Brent', garth: 'Garth', gato: 'Virgil', monje: 'GR80', abuela: 'Gambler' };
for (const [label, rules] of CASES) { const R = { won: 0, first: 0, rounds: 0, st: {}, eth: {} };
  for (let i = 0; i < GAMES; i++) { const recs = i & 2 ? ['degen', 'devotion'] : ['devotion', 'degen'];
    const players = [0, 1].map((j) => ({ name: 'AB'[j], recipe: recs[j], starter: null, policy: new GreedyBot() })); if (i % 2) players.push(players.shift());
    const g = new Game({ players, seed: 818100 + i, rules: { ...RULES, ...rules } }); await g.run(); if (!g.winner) continue; R.won++; R.rounds += g.turnNo; if (g.winner === g.order[0]) R.first++;
    for (const p of g.players) { const S = R.st[p.starter] ||= { g: 0, w: 0 }; S.g++; if (g.winner === p) S.w++; } }
  const rows = Object.entries(R.st).map(([k, v]) => [NAME[k] || k, v.w / v.g * 100]).sort((a, b) => b[1] - a[1]);
  console.log(`${label.padEnd(44)} first player ${(R.first / R.won * 100).toFixed(1)}% · rounds ${(R.rounds / R.won).toFixed(2)} · spread ${rows[rows.length - 1][1].toFixed(0)} to ${rows[0][1].toFixed(0)}%\n     ` + rows.map(([n, w]) => `${n} ${w.toFixed(0)}`).join(' · ')); }
