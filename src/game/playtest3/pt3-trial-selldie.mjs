#!/usr/bin/env node
// TRIAL (2026-11-30): A DIE ON EVERY SALE (rules.sellRoll in pt3-sim.js). Sim only. Michelle: "When the trader is ready to sell,
// they roll the d8 to determine profit or loss and by how much." Bots are the engine's own (the tables average to nothing, so
// there is nothing to plan). "luckier wins": how often the winner is the player the sale dice were kinder to (50% = no say).
//   node pt3-trial-selldie.mjs --games 2000
import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const { Game, GreedyBot, RULES } = await import(pathToFileURL(path.join(HERE, 'pt3-sim.js')).href);
const ARGV = process.argv.slice(2); const GAMES = +(ARGV[ARGV.indexOf('--games') + 1] || 2000);
const CASES = [['today: the printed price', null], ['mild: -50 -25 0 0 0 0 +25 +50 ($M)', { flat: [-50, -25, 0, 0, 0, 0, 25, 50] }], ['wide: -100 -50 -25 0 0 +25 +50 +100', { flat: [-100, -50, -25, 0, 0, 25, 50, 100] }],
  ['share: x0.5 x0.75 x1 x1 x1 x1 x1.25 x1.5', { mult: [0.5, 0.75, 1, 1, 1, 1, 1.25, 1.5] }], ['boom or bust: x0 x0.5 x1 x1 x1 x1 x1.5 x2', { mult: [0, 0.5, 1, 1, 1, 1, 1.5, 2] }]];
for (const [label, sellRoll] of CASES) { const R = { won: 0, rounds: 0, flips: 0, comeback: 0, lucky: 0, decided: 0, swing: 0, rolls: 0, first: 0 };
  for (let i = 0; i < GAMES; i++) { const recs = i & 2 ? ['degen', 'devotion'] : ['devotion', 'degen'];
    const players = [0, 1].map((j) => ({ name: 'AB'[j], recipe: recs[j], starter: null, policy: new GreedyBot() })); if (i % 2) players.push(players.shift());
    const g = new Game({ players, seed: 818100 + i, rules: { ...RULES, sellRoll } }); const firstP = g.players[0]; let lead = null, flips = 0, at3 = null;
    g.hooks = { onFate: () => { const [a, b] = g.players; const l = a.cash === b.cash ? lead : a.cash > b.cash ? a : b; if (l && lead && l !== lead) flips++; lead = l; if (g.turnNo === 4) at3 = lead; } };
    await g.run(); if (!g.winner) continue; R.won++; R.rounds += g.turnNo; R.flips += flips; if (g.winner === firstP) R.first++; if (at3 && at3 !== g.winner) R.comeback++;
    const w = g.winner, l = g.players.find((q) => q !== w), lw = w.stats.sellLuck || 0, ll = l.stats.sellLuck || 0; if (lw !== ll) { R.decided++; if (lw > ll) R.lucky++; }
    for (const q of g.players) { R.swing += q.stats.sellSwing || 0; R.rolls += q.stats.sellRolls || 0; } }
  console.log(`${label.padEnd(42)} rounds ${(R.rounds / R.won).toFixed(2)} · lead changes ${(R.flips / R.won).toFixed(2)} · behind at round 4 yet wins ${(R.comeback / R.won * 100).toFixed(0)}% · first player ${(R.first / R.won * 100).toFixed(1)}%` + (sellRoll ? ` · sale rolls ${(R.rolls / GAMES).toFixed(1)} a game · average swing $${(R.swing / R.rolls).toFixed(0)}M a sale · luckier wins ${(R.lucky / R.decided * 100).toFixed(0)}%` : '')); }
