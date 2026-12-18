#!/usr/bin/env node
// TRIAL (2026-12-18): a new Spectacle for Eugene (El Unicornio). Cash is the only score, so his unsold Assets may no longer count on paper.
// Michelle: "how about the speculative and growth assets sell for double?" Each line: Eugene's win rate against The Octobot (the game as
// played, the General shuffle), and every other Trader's for comparison, on the same seeds.
//   node pt3-trial-spectacle.mjs [--games 8000] [--only now,none,x2,x15,flat25,per10]
import { Game, GreedyBot, ROSTER, byKey } from './pt3-sim.js';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const GAMES = +arg('games', 8000), SEED = +arg('seed', 1);
const V = { now: {}, old: { narrative: true, hype: undefined }, none: { narrative: false, hype: { flat: 0 } },
  x2: { narrative: false, hype: { mult: 2 } }, x15: { narrative: false, hype: { mult: 1.5 } }, x2g: { narrative: false, hype: { mult: 2, risks: ['growth'] } }, x2s: { narrative: false, hype: { mult: 2, risks: ['speculative'] } }, x125: { narrative: false, hype: { mult: 1.25 } }, x2bull: { narrative: false, hype: { mult: 2, bull: true } }, k25: { narrative: false, hype: { kindFlat: 25 } }, k50: { narrative: false, hype: { kindFlat: 50 } },
  flat25: { narrative: false, hype: { flat: 25 } }, per10: { narrative: false, hype: { per: 10 } }, per15: { narrative: false, hype: { per: 15 } } };
const ONLY = arg('only', Object.keys(V).join(',')).split(',');
const u = byKey.unicornio, orig = { narrative: u.narrative, hype: u.hype };
const pct = (a, b) => b ? (100 * a / b).toFixed(1) + '%' : '-';
for (const name of ONLY) { Object.assign(u, orig, V[name]); if (!V[name].hype) delete u.hype;
  const byT = {}; let eu = { n: 0, w: 0, sold: 0, cashW: 0 };
  for (let i = 0; i < GAMES; i++) { const a = ROSTER.shuffle[i % 8];
    const players = [{ name: 'A', recipe: 'shuffle', starter: a, policy: new GreedyBot() }, { name: 'B', recipe: 'shuffle', starter: ROSTER.house, policy: new GreedyBot() }]; if ((i >> 3) % 2) players.push(players.shift());
    const g = new Game({ players, seed: SEED + i }), r = await g.run(); if (!r.winner) continue;
    const t = (byT[a] ||= { n: 0, w: 0 }); t.n++; if (g.winner.name === 'A') t.w++; }
  console.log(`${name.padEnd(7)} Eugene ${pct(byT.unicornio.w, byT.unicornio.n)} · ` + ROSTER.shuffle.filter((k) => k !== 'unicornio').map((k) => `${byKey[k].name.replace(/^(The|El|La) /, '')} ${pct(byT[k].w, byT[k].n)}`).join(' · ')); }
