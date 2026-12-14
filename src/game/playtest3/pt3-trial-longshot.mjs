#!/usr/bin/env node
// TRIAL (2026-12-13): a long-shot prayer for a player far behind. Sim only; reads the engine, changes nothing.
// Michelle, after a game BOT won by about $1.15 billion to her $350M: "I didn't have a chance to catch up. Is that still the best way
// to end the game? Should the Hail Mary be worth more on longer odds to give a player that is badly behind a shot at catching up on the
// last round?" Then: "yes, please run the trials".
//   node pt3-trial-longshot.mjs [--games 12000] [--seed 1] [--only base,A,B,C,C2]
// Two bots (GreedyBot), the starter decks (Devotion against Degen, a Trader of each deck's four at random), seats swapped each game.
// The same seeds on every line. The variants, all laid over the engine in memory:
//   base  the game as built
//   A     THE LONG SHOT, ANY ROUND: a player $300M or more behind, with under half the leader's cash, may pray it in place of the Hail
//         Mary: it answers only on an 8 (candles do not help) and pays half the gap. Once a game; it is the turn's main action and burns
//         the candles, as a Hail Mary does. No candle is needed.
//   B     as A, and it pays a flat $500M
//   C     THE LAST PRAYER: in the final round (the leader holds $1 billion and the round is not over), the player behind may pray it:
//         answered only on an 8, it pays the gap and $50M more, enough to overtake. Once a game, main action, no candle needed.
//   C2    as C, answered on a 7 or an 8
//   C0    as C, and no Miracle: it cannot be rolled again (a Miracle lifts an 8-only prayer from 12.5% to about 23%)
//   D     EVERYONE GETS A LAST TURN: when a player ends a turn at $1 billion, every other player has one more turn before the win is
//         read, wherever they sit (the rule as built ends at the end of the round, so a player who sits first and is overtaken by the
//         second has none). No prayer.
//   E     D, with the last prayer of C0 (an 8, no Miracle, the gap and $50M)
//   E1    D, with the last prayer of C (an 8, a Miracle may roll it again)
// The bots take it when it is worth more to them than the Hail Mary (its chance times its pay), and in the final round always: it is
// their only way to win.
import { Game, GreedyBot, ROSTER, makeRng } from './pt3-sim.js';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const GAMES = +arg('games', 12000), SEED = +arg('seed', 1), ONLY = (arg('only', 'base,A,B,C,C2,C0,D,E,E1')).split(',');
const V = {
  base: null,
  A: { when: 'behind', faces: 1, pay: (gap) => Math.max(200, Math.round(gap / 2 / 5) * 5) },
  B: { when: 'behind', faces: 1, pay: () => 500 },
  C: { when: 'final', faces: 1, pay: (gap) => gap + 50 },
  C2: { when: 'final', faces: 2, pay: (gap) => gap + 50 },
  C0: { when: 'final', faces: 1, pay: (gap) => gap + 50, noMiracle: true },
  D: { lastTurn: true, none: true },
  E: { lastTurn: true, when: 'final', faces: 1, pay: (gap) => gap + 50, noMiracle: true },
  E1: { lastTurn: true, when: 'final', faces: 1, pay: (gap) => gap + 50 },
};
let CUR = null;
const others = (g, p) => g.players.filter((q) => q !== p);
const leadCash = (g, p) => Math.max(...others(g, p).map((q) => g.netWorth(q)));
function eligible(g, p) { if (!CUR || CUR.none || p.longUsed || g.soulless(p)) return false; const top = leadCash(g, p), gap = top - g.netWorth(p);
  if (CUR.when === 'final') return top >= g.winAt && gap > 0;
  return gap >= 300 && g.netWorth(p) < top / 2; }
class LongGame extends Game {
  // D and E: the win is read once every other player has had a turn since someone first ended a turn at the goal
  async turn(p) { if (!(CUR && CUR.lastTurn)) return super.turn(p);
    await this.takeTurn(p); while (p.extraTurns > 0 && !this.over) { p.extraTurns--; await this.takeTurn(p); }
    if (this.reach) this.owed.delete(p); else if (this.netWorth(p) >= this.winAt) { this.reach = p; this.owed = new Set(this.rivals(p)); }
    if (this.reach && !this.owed.size) this.checkWin(p); }
  checkWin(active) { if (CUR && CUR.lastTurn && this.reach && this.owed.size) return; return super.checkWin(active); } // the round's opening check waits for the last turns owed
  endsGame(p) { if (!(CUR && CUR.lastTurn)) return super.endsGame(p); return !!this.reach && this.owed.size === 1 && this.owed.has(p); }
  legalActionsAll(p) { const A = super.legalActionsAll(p); if (eligible(this, p) && !p.hailUsed) A.push({ t: 'hail', long: true }); return A; }
  async act0(p, a) { if (a.t === 'hail' && a.long) return this.longShot(p); return super.act0(p, a); }
  async longShot(p) { const gap = leadCash(this, p) - this.netWorth(p), pay = CUR.pay(gap); p.longUsed = true; p.hailUsed = true; p.stats.ls = (p.stats.ls || 0) + 1;
    p.stats.lsFinal = (p.stats.lsFinal || 0) + (leadCash(this, p) >= this.winAt ? 1 : 0);
    let roll = 1 + Math.floor(this.rng() * 8); const win = (r) => r > 8 - CUR.faces;
    if (!win(roll) && !CUR.noMiracle && await this.miracle(p, { kind: 'hail', roll })) roll = 1 + Math.floor(this.rng() * 8);
    const ok = win(roll); this.log(`✝ ${p.name} prays the LONG SHOT for $${pay}M… the die shows ${roll}: ${ok ? 'ANSWERED' : 'unanswered'}`);
    if (ok) { for (const h of [...p.hazards]) this.clearHazard(p, h, p, 'grace'); p.stats.lsWon = (p.stats.lsWon || 0) + 1; p.cash += pay; }
    if (this.rules.rekindle) { p.deeds = 0; p.fountain = 0; p.hailUsed = false; }
    return true; }
}
class LongBot extends GreedyBot {
  score(g, p, a) { if (!(a.t === 'hail' && a.long)) return super.score(g, p, a);
    const top = leadCash(g, p), gap = top - g.netWorth(p), pay = CUR.pay(gap), ev = (CUR.faces / 8) * pay;
    if (top >= g.winAt) return 1e6; // the last round: nothing else wins
    const hailEV = g.canHail(p) ? (g.odds(p) / 8) * g.hailPay(p) : 0; return ev > hailEV ? ev / 4 : -1; }
}
const pct = (a, b) => (b ? (100 * a / b).toFixed(1) + '%' : '-');
for (const name of ONLY) { CUR = V[name];
  let n = 0, rounds = 0, first = 0, dev = 0, blow = 0, gapSum = 0, ls = 0, lsWon = 0, lsWins = 0, finalSpots = 0, finalBack = 0, hopeless = 0;
  for (let i = 0; i < GAMES; i++) { const rng = makeRng(SEED * 7919 + i);
    const recs = (i >> 1) % 2 ? ['degen', 'devotion'] : ['devotion', 'degen'], a = ROSTER[recs[0]][Math.floor(rng() * 4)], b = ROSTER[recs[1]][Math.floor(rng() * 4)];
    const players = [{ name: 'GREEDY A', recipe: recs[0], starter: a, policy: new LongBot() }, { name: 'GREEDY B', recipe: recs[1], starter: b, policy: new LongBot() }]; if (i % 2) players.push(players.shift());
    const g = new LongGame({ players, seed: SEED + i });
    // watch the final round: who was behind, by how much, and did they still have a turn?
    let spot = null; const turn0 = g.turn.bind(g);
    g.turn = async (p) => { if (!spot) { const top = g.players.find((q) => g.netWorth(q) >= g.winAt); if (top && top !== p) spot = { behind: p, gap: g.netWorth(top) - g.netWorth(p) }; } return turn0(p); };
    const r = await g.run(); if (!r.winner) continue; n++; rounds += r.turns;
    const W = g.winner, L = g.players.find((q) => q !== W); if (W === g.order[0]) first++; if (W.recipe === 'devotion') dev++;
    const gap = g.netWorth(W) - g.netWorth(L); gapSum += gap; if (g.netWorth(L) < g.netWorth(W) / 2) blow++;
    for (const p of g.players) { ls += (p.stats.ls || 0) + (p.stats.lastPrayer || 0); lsWon += (p.stats.lsWon || 0) + (p.stats.lastPrayerWon || 0); }
    if (W.stats.lsWon || W.stats.lastPrayerWon) lsWins++;
    if (spot) { finalSpots++; if (spot.gap >= 400) hopeless++; if (W === spot.behind) finalBack++; } }
  console.log(`${name.padEnd(5)} games ${n}  rounds ${(rounds / n).toFixed(2)}  first player wins ${pct(first, n)}  Devotion wins ${pct(dev, n)}  ` +
    `blowouts (loser under half the winner) ${pct(blow, n)}  average margin $${Math.round(gapSum / n)}M  ` +
    `| last turn for the one behind ${pct(finalSpots, n)} of games, $400M+ behind there ${pct(hopeless, finalSpots)}, came back to win ${pct(finalBack, finalSpots)}  ` +
    `| long shots ${(ls / n).toFixed(2)}/game, answered ${pct(lsWon, ls)}, games won by a long shot ${pct(lsWins, n)}`); }
