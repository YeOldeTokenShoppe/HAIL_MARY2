#!/usr/bin/env node
// TRIAL (2026-12-01): A DIFFERENT THIRD TRAIT. Sim only. Everyone starts with $150M (Liquidity is out of the traits), and the
// number that was Liquidity becomes PROBABILITY (a market's offer die showing less than it is rolled again) or INFLUENCE (a
// Calamity that Nerve would turn away lands anyway on a d8 roll of the attacker's Influence or lower). Two deals of the numbers:
// `old` each Trader keeps the number Liquidity had; `fit` the number is re-dealt to suit the trait (FIT_*, below; each Trader's
// three still add up to eight because Insight and Nerve are not touched).   node pt3-trial-trait3.mjs --games 5000
import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const { Game, GreedyBot, RULES } = await import(pathToFileURL(path.join(HERE, 'pt3-sim.js')).href);
const ARGV = process.argv.slice(2); const GAMES = +(ARGV[ARGV.indexOf('--games') + 1] || 5000);
const NAME = { investigadora: 'Marisol', bot: 'Octobot', celebridad: 'Influencer', unicornio: 'Eugene', general: 'General', diablito: 'Connor', prospector: 'Brent', garth: 'Garth', gato: 'Virgil', monje: 'GR80', abuela: 'Gambler' };
const EQUAL = { prayer: { liq: 0, base: 15, candles: 2 } };
const FIT_PROB = { abuela: 4, diablito: 3, bot: 3, garth: 3, prospector: 3, unicornio: 2, investigadora: 2, general: 2, gato: 2, celebridad: 1, monje: 1 }; // the gamblers and the calculators
const FIT_INFL = { celebridad: 4, diablito: 3, garth: 3, monje: 3, general: 3, unicornio: 3, investigadora: 2, prospector: 2, abuela: 2, bot: 1, gato: 1 }; // the names and the talkers
const CASES = [['as built: Liquidity, $100M + $25M a point', {}], ['equal $150M, two traits only', EQUAL], ['PROBABILITY (old numbers)', { ...EQUAL, trait3: 'prob' }], ['INFLUENCE (old numbers)', { ...EQUAL, trait3: 'infl' }], ['PROBABILITY (numbers re-dealt to fit)', { ...EQUAL, trait3: 'prob', third: FIT_PROB }], ['INFLUENCE (numbers re-dealt to fit)', { ...EQUAL, trait3: 'infl', third: FIT_INFL }]];
for (const [label, rules] of CASES) { const R = { won: 0, first: 0, rounds: 0, dev: 0, st: {}, s: {} };
  for (let i = 0; i < GAMES; i++) { const recs = i & 2 ? ['degen', 'devotion'] : ['devotion', 'degen'];
    const players = [0, 1].map((j) => ({ name: 'AB'[j], recipe: recs[j], starter: null, policy: new GreedyBot() })); if (i % 2) players.push(players.shift());
    const g = new Game({ players, seed: 818100 + i, rules: { ...RULES, ...rules } }); await g.run(); if (!g.winner) continue; R.won++; R.rounds += g.turnNo; if (g.winner === g.order[0]) R.first++; if (g.winner.recipe === 'devotion') R.dev++;
    for (const p of g.players) { const S = R.st[p.starter] ||= { g: 0, w: 0 }; S.g++; if (g.winner === p) S.w++; for (const k of ['probRolls', 'probGain', 'inflWins', 'eqSaves', 'hazPlayed', 'hazLanded']) R.s[k] = (R.s[k] || 0) + (p.stats[k] || 0); } }
  const rows = Object.entries(R.st).map(([k, v]) => [NAME[k] || k, v.w / v.g * 100]).sort((a, b) => b[1] - a[1]), pp = (k) => ((R.s[k] || 0) / GAMES / 2).toFixed(2);
  console.log(`${label.padEnd(42)} Traders ${rows[rows.length - 1][1].toFixed(0)} to ${rows[0][1].toFixed(0)}% · Devotion ${(R.dev / R.won * 100).toFixed(1)}% · first ${(R.first / R.won * 100).toFixed(1)}% · rounds ${(R.rounds / R.won).toFixed(2)}` + (rules.trait3 === 'prob' ? ` · offers rolled again ${pp('probRolls')} a player a game, worth $${(R.s.probGain / (R.s.probRolls || 1)).toFixed(0)}M each` : rules.trait3 === 'infl' ? ` · Calamities carried past Nerve ${pp('inflWins')} a player a game (blocked ${pp('eqSaves')})` : '') + `\n     ` + rows.map(([n, w]) => `${n} ${w.toFixed(0)}`).join(' · ')); }
