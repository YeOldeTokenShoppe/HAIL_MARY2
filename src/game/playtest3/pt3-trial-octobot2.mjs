#!/usr/bin/env node
// TRIAL (2026-12-19): THE OCTOBOT AS AN ORDINARY TRADER. Michelle: "i'm a little uneasy with the different rules for Octobot - having a different
// number of cards, and not being able to see Our Lady ... Are there other ways to mitigate its winning percentage?" Each line: the eight Traders'
// win rate against The Octobot (each in turn), with the Octobot dealt five like anyone and seeing Our Lady, and a vulnerability like theirs.
//   node pt3-trial-octobot2.mjs [--games 8000] [--only built,plain,hack50]
import { Game, GreedyBot, ROSTER, byKey } from './pt3-sim.js';
import { VULNERABILITY } from '../rcana/set/trinity.js';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const GAMES = +arg('games', 8000), pct = (a, b) => (100 * a / b).toFixed(1) + '%';
const bot = byKey[ROSTER.house], ORIG = { opens: bot.opens, unseen: bot.unseen, fastSell: bot.fastSell, arms: bot.arms, companion: bot.companion };
const V = {
  built: {}, now75: { v: { kind: 'calamity', on: 'hack', pay: 75 } }, nosyn: { k: { companion: null } }, old: { k: { opens: 8, unseen: true, fastSell: false } }, plain: { k: { opens: 5, unseen: false } },
  hack50: { k: { opens: 5, unseen: false }, v: { kind: 'calamity', on: 'hack', pay: 50 } },
  hack75: { k: { opens: 5, unseen: false }, v: { kind: 'calamity', on: 'hack', pay: 75 } },
  fall50: { k: { opens: 5, unseen: false }, v: { kind: 'report', on: 'fall', pay: 50 } },
  crash50: { k: { opens: 5, unseen: false }, v: { kind: 'report', on: 'crash', pay: 50 } },
  bear25: { k: { opens: 5, unseen: false }, v: { kind: 'market', on: 'bear', perAsset: 25 } },
  opens6: { k: { opens: 6, unseen: false } },
  fast: { k: { opens: 5, unseen: false, fastSell: true } },
  fastHack: { k: { opens: 5, unseen: false, fastSell: true }, v: { kind: 'calamity', on: 'hack', pay: 50 } },
  arms: { k: { opens: 5, unseen: false, arms: true } },
};
const ONLY = arg('only', Object.keys(V).join(',')).split(',');
for (const name of ONLY) { const { k = {}, v } = V[name]; Object.assign(bot, ORIG, k); const V0 = (globalThis.__V0 ||= VULNERABILITY.bot); VULNERABILITY.bot = v || V0;
  let n = 0, w = 0, rounds = 0; const byT = {};
  for (let i = 0; i < GAMES; i++) { const a = ROSTER.shuffle[i % 8];
    const players = [{ name: 'A', recipe: 'shuffle', starter: a, policy: new GreedyBot() }, { name: 'B', recipe: 'shuffle', starter: ROSTER.house, policy: new GreedyBot() }]; if ((i >> 3) % 2) players.push(players.shift());
    const g = new Game({ players, seed: 1 + i }), r = await g.run(); if (!r.winner) continue; n++; rounds += r.turns; if (g.winner.name === 'A') w++; const t = (byT[a] ||= { n: 0, w: 0 }); t.n++; if (g.winner.name === 'A') t.w++; }
  const rates = Object.values(byT).map((t) => 100 * t.w / t.n);
  console.log(`${name.padEnd(8)} Traders ${pct(w, n)} · rounds ${(rounds / n).toFixed(2)} · each from ${Math.min(...rates).toFixed(1)}% to ${Math.max(...rates).toFixed(1)}%`); }
