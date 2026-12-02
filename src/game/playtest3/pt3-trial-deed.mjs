#!/usr/bin/env node
// TRIAL (2026-12-01): A GOOD DEED LIGHTS A CANDLE (rules.deedCandle), in place of the earned halo. Sim only.
//   node pt3-trial-deed.mjs --games 5000
import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const { Game, GreedyBot, RULES } = await import(pathToFileURL(path.join(HERE, 'pt3-sim.js')).href);
const ARGV = process.argv.slice(2); const GAMES = +(ARGV[ARGV.indexOf('--games') + 1] || 5000);
const NAME = { investigadora: 'Marisol', bot: 'Octobot', celebridad: 'Influencer', unicornio: 'Eugene', general: 'General', diablito: 'Connor', prospector: 'Brent', garth: 'Garth', gato: 'Virgil', monje: 'GR80', abuela: 'Gambler' };
for (const [label, rules] of [['the halo ($10M a sale)', { deedCandle: false }], ['no reward for a good deed', { deedCandle: false, earnedHalo: false }], ['a good deed lights a candle', { deedCandle: true }]]) {
  const R = { won: 0, rounds: 0, first: 0, dev: 0, st: {}, s: {} };
  for (let i = 0; i < GAMES; i++) { const recs = i & 2 ? ['degen', 'devotion'] : ['devotion', 'degen'];
    const players = [0, 1].map((j) => ({ name: 'AB'[j], recipe: recs[j], starter: null, policy: new GreedyBot() })); if (i % 2) players.push(players.shift());
    const g = new Game({ players, seed: 818100 + i, rules: { ...RULES, ...rules } }); await g.run(); if (!g.winner) continue; R.won++; R.rounds += g.turnNo; if (g.winner === g.order[0]) R.first++; if (g.winner.recipe === 'devotion') R.dev++;
    for (const p of g.players) { const S = R.st[p.starter] ||= { g: 0, w: 0 }; S.g++; if (g.winner === p) S.w++; for (const k of ['candles', 'gifts', 'deedCandles', 'halos', 'remedyRival', 'hail', 'hailWon']) R.s[k] = (R.s[k] || 0) + (p.stats[k] || 0); } }
  const rows = Object.entries(R.st).map(([k, v]) => [NAME[k] || k, v.w / v.g * 100]).sort((a, b) => b[1] - a[1]), pp = (k) => ((R.s[k] || 0) / GAMES / 2).toFixed(2);
  console.log(`${label.padEnd(30)} rounds ${(R.rounds / R.won).toFixed(2)} · Devotion ${(R.dev / R.won * 100).toFixed(1)}% · first ${(R.first / R.won * 100).toFixed(1)}% · a player a game: candles ${pp('candles')} · gifts ${pp('gifts')} · rival's Calamity cleared ${pp('remedyRival')} · deed candles ${pp('deedCandles')} · halos ${pp('halos')} · Hail Marys prayed ${pp('hail')}, answered ${pp('hailWon')}\n     Traders ${rows[rows.length - 1][1].toFixed(0)} to ${rows[0][1].toFixed(0)}%: ` + rows.map(([n, w]) => `${n} ${w.toFixed(0)}`).join(' · ')); }
