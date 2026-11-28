#!/usr/bin/env node
// TRIAL (2026-11-27): A CANDLE FROM THE VENDING MACHINE. Sim only: nothing here touches pt3-sim.js or the set.
//
//   The machine stocks ONE votive candle for each player in a game. Buying it is the "Play a card" action of the turn.
//   --mode now      (option 1) it lights at once: a candle like any other (a Hail Mary face, back in good standing, 3 at most)
//   --mode coaster  (option 2) it stands unlit on your coaster, in place of a can, and lights at the start of your next turn
//   The Octobot may buy one (it acquires the candle by paying, not by an act of faith; it is the only candle it can have).
//   --nobot         The Octobot may not buy one
//   --a / --b       buy (the bot buys when it scores it best) · none (never buys)
//   node pt3-trial-candle.mjs --games 12000 --decks starters|shuffle --a none --b buy
import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const SIM = process.env.PT3_SIM || path.join(HERE, 'pt3-sim.js');
const { Game, GreedyBot } = await import(pathToFileURL(SIM).href);
const ARGV = process.argv.slice(2); const arg = (k, d) => { const i = ARGV.indexOf('--' + k); return i < 0 ? d : ARGV[i + 1]; }; const flag = (k) => ARGV.includes('--' + k);
const GAMES = +arg('games', 8000), SEED = +arg('seed', 818100), DECKS = arg('decks', 'starters'), PA = arg('a', 'buy'), PB = arg('b', 'buy'), MODE = arg('mode', 'now'), NOBOT = flag('nobot');
const T = { bought: 0, round: 0, botBought: 0, scandalBuys: 0 };
class G extends Game {
  canCandle(p) { return this.active === p && !this.over && !p.candleBought && p.deeds < 3 && !(NOBOT && this.soulless(p)) && !(MODE === 'coaster' && p.can); }
  legalActionsAll(p) { const A = super.legalActionsAll(p); if (this.canCandle(p) && !this.armsOnly) A.splice(A.length - 1, 0, { t: 'candle' }); return A; }
  async act0(p, a) { if (a.t !== 'candle') return super.act0(p, a); if (!this.canCandle(p)) return false; p.candleBought = true; T.bought++; T.round += this.turnNo; if (this.soulless(p)) T.botBought++;
    if (p.trader && p.trader.credNow != null && p.trader.credNow < p.trader.cred) T.scandalBuys++;
    this.log(`${p.name} buys a candle from the vending machine`); if (MODE === 'coaster') { p.can = 'candle'; return true; } return this.lightBought(p); }
  async lightBought(p) { if (this.soulless(p)) { if (p.deeds >= 3) return false; p.deeds += 1; p.stats.candles++; this.restoreStanding(p, 'the candle it bought'); this.log(`${p.name}'s bought candle burns → ${p.deeds} of 3`); return true; } return this.lightCandle(p, 'bought from the machine'); }
  async takeTurn(p) { if (p.can === 'candle') { p.can = null; await this.lightBought(p); } return super.takeTurn(p); }
  canCovers(k, c) { return k === 'candle' ? false : super.canCovers(k, c); }
}
class Bot extends GreedyBot {
  constructor(mode) { super(); this.mode = mode; }
  score(g, p, a) { if (a.t !== 'candle') return super.score(g, p, a); if (this.mode === 'none') return 0;
    const t = p.trader, scandal = !!t && t.credNow != null && t.credNow < t.cred; return (!p.hailUsed ? 57 - p.deeds * 4 : scandal ? 30 : 2) + (scandal ? 15 : 0) - (MODE === 'coaster' ? 6 : 0); } // scored like a Grace in hand
}
const recsOf = (i) => DECKS === 'starters' ? (i & 2 ? ['degen', 'devotion'] : ['devotion', 'degen']) : ['shuffle', 'shuffle'];
const R = { noWin: 0, first: 0, rounds: 0, wins: {}, games: {}, st: {}, B: 0, hail: 0, hailWon: 0, candles: 0, cans: 0 };
for (let i = 0; i < GAMES; i++) { const recs = recsOf(i);
  const players = [0, 1].map((j) => ({ name: 'AB'[j], recipe: recs[j], starter: null, policy: new Bot(j ? PB : PA) })); if (i % 2) players.push(players.shift());
  const g = new G({ players, seed: SEED + i }); await g.run();
  for (const p of g.players) { R.hail += p.stats.hail || 0; R.hailWon += p.stats.hailWon || 0; R.candles += p.stats.candles || 0; R.cans += p.stats.cans || 0; }
  if (!g.winner) { R.noWin++; continue; } R.rounds += g.turnNo; if (g.winner === g.order[0]) R.first++; if (g.winner.name === 'B') R.B++;
  for (const p of g.players) { R.games[p.recipe] = (R.games[p.recipe] || 0) + 1; if (g.winner === p) R.wins[p.recipe] = (R.wins[p.recipe] || 0) + 1; const S = R.st[p.starter] ||= { g: 0, w: 0 }; S.g++; if (g.winner === p) S.w++; }
}
const pct = (a, b) => (b ? (a / b * 100).toFixed(1) + '%' : 'n/a'), won = GAMES - R.noWin, per = (n) => (n / GAMES).toFixed(2);
console.log(`\n== ${DECKS} · A CANDLE FROM THE MACHINE (${MODE === 'now' ? 'lit at once' : 'on the coaster, lit next turn'})${NOBOT ? ' · not The Octobot' : ''} · A ${PA} · B ${PB} · ${GAMES} games`);
console.log(`   rounds ${(R.rounds / won).toFixed(2)} · going first ${pct(R.first, won)} · ` + Object.keys(R.games).sort().map((k) => `${k} ${pct(R.wins[k] || 0, R.games[k])}`).join(' · ') + ` · no winner ${R.noWin}`);
if (PA !== PB) console.log(`   B (${PB}) beats A (${PA}) in ${pct(R.B, won)}`);
console.log(`   a game: candles bought ${per(T.bought)} (of them The Octobot ${per(T.botBought)}; while in scandal ${pct(T.scandalBuys, T.bought)}; bought in round ${(T.round / Math.max(1, T.bought)).toFixed(1)} on average) · candles lit in all ${per(R.candles)} · Hail Marys ${per(R.hail)}, answered ${pct(R.hailWon, R.hail)} · cans taken ${per(R.cans)}`);
console.log('   openers: ' + Object.entries(R.st).map(([k, v]) => [k, Math.round(v.w / v.g * 100)]).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(' · '));
