#!/usr/bin/env node
// TRIAL (2026-12-15): THE OCTOBOT, after Our Lady's Favor became help (rules.favor 'rescue'). Sim only. The Octobot hardly uses candles,
// so the Favor's change lifted it from about 47.5% to 54% against the Traders. Its speed is its edge (PT3.bot: opens, holds, draws).
//   node pt3-trial-octobot.mjs [--games 4800]
import { Game, GreedyBot, ROSTER, byKey } from './pt3-sim.js';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const GAMES = +arg('games', 4800), pct = (a, b) => (100 * a / b).toFixed(1) + '%';
const bot = byKey[ROSTER.house], ORIG = { opens: bot.opens, holds: bot.holds, draws: bot.draws, first: bot.first };
async function run(name, knobs) { Object.assign(bot, ORIG, knobs); let n = 0, w = 0, rounds = 0; const byT = {};
  for (let i = 0; i < GAMES; i++) { const a = ROSTER.shuffle[i % 8];
    const players = [{ name: 'A', recipe: 'shuffle', starter: a, policy: new GreedyBot() }, { name: 'B', recipe: 'shuffle', starter: ROSTER.house, policy: new GreedyBot() }]; if (i % 2) players.push(players.shift());
    const g = new Game({ players, seed: 1 + i }), r = await g.run(); if (!r.winner) continue; n++; rounds += r.turns; if (g.winner.name === 'A') w++; const t = (byT[a] ||= { n: 0, w: 0 }); t.n++; if (g.winner.name === 'A') t.w++; }
  const rates = Object.values(byT).map((t) => 100 * t.w / t.n);
  console.log(`${name.padEnd(30)} Traders ${pct(w, n)} · rounds ${(rounds / n).toFixed(2)} · Traders from ${Math.min(...rates).toFixed(1)}% to ${Math.max(...rates).toFixed(1)}%`); }
console.log(`${GAMES} games a line, a Trader against The Octobot (every Trader in turn), seats swapped each game`);
await run(`as built (opens ${ORIG.opens}, holds ${ORIG.holds}, draws ${ORIG.draws})`, {});
await run('holds 7', { holds: 7 });
await run('holds 6', { holds: 6 });
await run('holds 5', { holds: 5 });
await run('opens 7', { opens: 7 });
await run('opens 7, holds 7', { opens: 7, holds: 7 });
await run('opens 6', { opens: 6 });
await run('does not always go first', { first: false });
