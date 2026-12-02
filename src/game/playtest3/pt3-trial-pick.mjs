#!/usr/bin/env node
// TRIAL (2026-11-30): YOUR PICK AT THE MACHINE, AND ITS PRICE. Sim only. B always plays the machine and always presses one drink;
// A never goes near it. How often does B win, and what does a go earn? Compared with the machine before (SLOT_BLIND, $20M).
//   node pt3-trial-pick.mjs --games 4000
import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const { Game, GreedyBot, RULES, SLOT, SLOT_BLIND } = await import(pathToFileURL(path.join(HERE, 'pt3-sim.js')).href);
const ARGV = process.argv.slice(2); const GAMES = +(ARGV[ARGV.indexOf('--games') + 1] || 4000);
class Bot extends GreedyBot { constructor(m) { super(); this.m = m; } pulls() { return this.m; } }
const DIFF = { liquid80: 0.5, coffee: 1, energy: 1.5 }, STEEP = { liquid80: 0.5, coffee: 1.5, energy: 3 };
const CASES = [['before: $20M, button did not matter', { ...SLOT_BLIND }], ...['liquid80', 'coffee', 'energy'].flatMap((k) => [[`$5M flat · presses ${k}`, { ...SLOT, botPick: k }], [`$5/10/15M · presses ${k}`, { ...SLOT, price: DIFF, botPick: k }], [`$5/15/30M · presses ${k}`, { ...SLOT, price: STEEP, botPick: k }]])];
for (const [label, slot] of CASES) { let won = 0, B = 0, pulls = 0, net = 0, drinkM = 0, rounds = 0;
  for (let i = 0; i < GAMES; i++) { const recs = i & 2 ? ['degen', 'devotion'] : ['devotion', 'degen'];
    const players = [0, 1].map((j) => ({ name: 'AB'[j], recipe: recs[j], starter: null, policy: new Bot(!!j) })); if (i % 2) players.push(players.shift());
    const g = new Game({ players, seed: 818100 + i, rules: { ...RULES, slot } }); await g.run(); if (!g.winner) continue; won++; rounds += g.turnNo; if (g.winner.name === 'B') B++;
    const b = g.players.find((p) => p.name === 'B'); pulls += b.stats.pulls || 0; net += b.stats.pullNet || 0; drinkM += b.stats.drinkM || 0; }
  console.log(`${label.padEnd(40)} B wins ${(B / won * 100).toFixed(1)}% · ${(pulls / GAMES).toFixed(1)} goes a game · coins in/out $${(net / pulls).toFixed(1)}M a go · drinks paid $${(drinkM / pulls).toFixed(1)}M a go · rounds ${(rounds / won).toFixed(1)}`); }
