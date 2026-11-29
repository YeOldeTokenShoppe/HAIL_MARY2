#!/usr/bin/env node
// TRIAL (2026-11-28): THE HAIL MARY BURNS THE CANDLES, AND YOU CAN PRAY AGAIN. Sim only: nothing here changes pt3-sim.js.
//   Michelle: once the Hail Mary was used, mid-game, Graces and candles were noise. Here the prayer puts your candles out (and
//   The Fountain's coin with them); light --need new ones and the Hail Mary is yours again.
//   --mode once (the rule now) · burn      --need 1|2|3 candles lit before a later prayer      --repeat 200 ($M a later prayer pays)
//   node pt3-trial-rekindle.mjs --games 6000 --decks starters|shuffle --mode burn --need 2 --repeat 100
import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const SIM = process.env.PT3_SIM || path.join(HERE, 'pt3-sim.js');
const { Game, GreedyBot } = await import(pathToFileURL(SIM).href);
const ARGV = process.argv.slice(2); const arg = (k, d) => { const i = ARGV.indexOf('--' + k); return i < 0 ? d : ARGV[i + 1]; };
const GAMES = +arg('games', 6000), SEED = +arg('seed', 818100), DECKS = arg('decks', 'starters'), MODE = arg('mode', 'burn'), NEED = +arg('need', 1), REPEAT = +arg('repeat', 200);
const T = { later: 0, laterWon: 0, candlesAfter: 0, firstRound: 0, firsts: 0 };
class G extends Game {
  legalActionsAll(p) { const A = super.legalActionsAll(p); return MODE === 'burn' && p.prayers > 0 && p.deeds < NEED ? A.filter((a) => a.t !== 'hail') : A; }
  bank(p, n, src, ...r) { return super.bank(p, src === 'hail' && p.prayers > 1 ? REPEAT : n, src, ...r); }
  async hailMary(p) { p.prayers = (p.prayers || 0) + 1; if (p.prayers === 1) { T.firsts++; T.firstRound += this.turnNo; } else T.later++;
    const ok = await super.hailMary(p); if (ok && p.prayers > 1) T.laterWon++;
    if (MODE === 'burn') { p.deeds = 0; p.fountain = 0; p.hailUsed = false; this.log(`${p.name}'s candles burn out`); } return ok; }
  async lightCandle(p, why) { const r = await super.lightCandle(p, why); if (r && p.prayers > 0) T.candlesAfter++; return r; }
}
const recsOf = (i) => DECKS === 'starters' ? (i & 2 ? ['degen', 'devotion'] : ['devotion', 'degen']) : ['shuffle', 'shuffle'];
const R = { won: 0, rounds: 0, first: 0, wins: {}, games: {}, st: {}, hail: 0, hailWon: 0, candles: 0, plays: 0, prayed: { g: 0, w: 0 }, twice: { g: 0, w: 0 } };
for (let i = 0; i < GAMES; i++) { const recs = recsOf(i);
  const players = [0, 1].map((j) => ({ name: 'AB'[j], recipe: recs[j], starter: null, policy: new GreedyBot() })); if (i % 2) players.push(players.shift());
  const g = new G({ players, seed: SEED + i }); await g.run();
  for (const p of g.players) { R.hail += p.stats.hail || 0; R.hailWon += p.stats.hailWon || 0; R.candles += p.stats.candles || 0;
    if (p.prayers >= 2) { R.twice.g++; if (g.winner === p) R.twice.w++; } }
  if (!g.winner) continue; R.won++; R.rounds += g.turnNo; if (g.winner === g.order[0]) R.first++;
  for (const p of g.players) { R.games[p.recipe] = (R.games[p.recipe] || 0) + 1; if (g.winner === p) R.wins[p.recipe] = (R.wins[p.recipe] || 0) + 1; const S = R.st[p.starter] ||= { g: 0, w: 0 }; S.g++; if (g.winner === p) S.w++; }
}
const pct = (a, b) => (b ? (a / b * 100).toFixed(1) + '%' : 'n/a'), per = (n) => (n / GAMES / 2).toFixed(2);
console.log(`\n== ${DECKS} · ${MODE === 'once' ? 'ONCE A GAME (the rule now)' : `THE PRAYER BURNS THE CANDLES · ${NEED} to pray again · a later prayer pays $${REPEAT}M`} · ${GAMES} games`);
console.log(`   rounds ${(R.rounds / R.won).toFixed(2)} · going first ${pct(R.first, R.won)} · ` + Object.keys(R.games).sort().map((k) => `${k} ${pct(R.wins[k] || 0, R.games[k])}`).join(' · '));
console.log(`   a player, a game: Hail Marys ${per(R.hail)} (answered ${pct(R.hailWon, R.hail)}; the first in round ${(T.firstRound / Math.max(1, T.firsts)).toFixed(1)}) · later prayers ${per(T.later)} (answered ${pct(T.laterWon, T.later)}) · candles lit ${per(R.candles)}, of them after the first prayer ${per(T.candlesAfter)}`);
console.log(`   prayed twice or more: ${pct(R.twice.g, GAMES * 2)} of players, and they win ${pct(R.twice.w, R.twice.g)}`);
console.log('   openers: ' + Object.entries(R.st).map(([k, v]) => [k, Math.round(v.w / v.g * 100)]).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(' · '));
