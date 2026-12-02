#!/usr/bin/env node
// TRIAL (2026-12-01): A SECOND JOB FOR INFLUENCE, "talk it up". Sim only. When the market makes you an offer, roll the d8: on your
// Influence or lower the offer is $25M (or $50M) better. rules.inflOffer, off in RULES.   node pt3-trial-talk.mjs --games 6000
import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const { Game, GreedyBot, RULES } = await import(pathToFileURL(path.join(HERE, 'pt3-sim.js')).href);
const ARGV = process.argv.slice(2); const GAMES = +(ARGV[ARGV.indexOf('--games') + 1] || 6000);
const NAME = { investigadora: 'Marisol', bot: 'Octobot', celebridad: 'Influencer', unicornio: 'Eugene', general: 'General', diablito: 'Connor', prospector: 'Brent', garth: 'Garth', gato: 'Virgil', monje: 'GR80', abuela: 'Gambler' };
for (const [label, rules] of [['without it', { inflOffer: 0 }], ['talk it up, +$25M (built)', { inflOffer: 25 }], ['talk it up, +$50M', { inflOffer: 50 }]]) { const R = { won: 0, first: 0, rounds: 0, dev: 0, st: {}, s: {} };
  for (let i = 0; i < GAMES; i++) { const recs = i & 2 ? ['degen', 'devotion'] : ['devotion', 'degen'];
    const players = [0, 1].map((j) => ({ name: 'AB'[j], recipe: recs[j], starter: null, policy: new GreedyBot() })); if (i % 2) players.push(players.shift());
    const g = new Game({ players, seed: 828200 + i, rules: { ...RULES, ...rules } }); await g.run(); if (!g.winner) continue; R.won++; R.rounds += g.turnNo; if (g.winner === g.order[0]) R.first++; if (g.winner.recipe === 'devotion') R.dev++;
    for (const p of g.players) { const S = R.st[p.starter] ||= { g: 0, w: 0 }; S.g++; if (g.winner === p) S.w++; for (const k of ['talks', 'talkRolls', 'inflWins', 'offers', 'sells']) R.s[k] = (R.s[k] || 0) + (p.stats[k] || 0); } }
  const rows = Object.entries(R.st).map(([k, v]) => [NAME[k] || k, v.w / v.g * 100, v.g]).sort((a, b) => b[1] - a[1]), pp = (k) => ((R.s[k] || 0) / GAMES / 2).toFixed(2);
  console.log(`${label.padEnd(22)} Traders ${rows[rows.length - 1][1].toFixed(0)} to ${rows[0][1].toFixed(0)}% · Devotion ${(R.dev / R.won * 100).toFixed(1)}% · first ${(R.first / R.won * 100).toFixed(1)}% · rounds ${(R.rounds / R.won).toFixed(2)} · offers ${pp('offers')}, talked up ${pp('talks')}, Calamities carried ${pp('inflWins')} a player a game\n     ` + rows.map(([n, w, g]) => `${n} ${w.toFixed(0)}`).join(' · ') + `  (about ${Math.round(rows[0][2])} games each)`); }
