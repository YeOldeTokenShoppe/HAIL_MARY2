#!/usr/bin/env node
// TRIAL (2026-12-14): THE WHEEL spun on the die. Sim only; reads the engine, changes nothing.
// Michelle, of The Wheel ("The two players swap portfolios"): "It seems to kind of miss more interesting possibilities with the
// spinning wheel." Its art has eight wedges, as the die has eight faces: crown, bull, rising bars, laurel, hourglass, bear, empty purse,
// skull. Then: "let's run some sims, but it seems like it should apply to the player who pulled it." So the one who turns the Market
// Report rolls the d8 and takes that wedge. The tables tried:
//   now  the card as built: the two players swap portfolios
//   W1   1 crown: collect $100M · 2 bull: your next Asset sale pays $50M more · 3 rising bars: your next sale pays $100M more ·
//        4 laurel: light a candle ($25M if you cannot) · 5 hourglass: swap portfolios (the card as it was) · 6 bear: your next sale pays
//        $50M less · 7 empty purse: pay $50M · 8 skull: lose your least valuable Asset (cold storage is out of reach)
//   W2   W1, harder on the bad side: the purse costs $100M, the skull takes your most valuable Asset
//   W3   W1 with the hourglass a blank (nothing happens): no swap at all
//   node pt3-trial-wheel.mjs [--games 40000] [--seed 1] [--only now,W1,W2,W3]
// Two bots, the starter decks (Devotion against Degen, a Trader of each deck's four at random), seats swapped each game, the same
// seeds on every line. The Wheel is one card of the Market deck, so most games never see it: the lines count those that did.
import { Game, GreedyBot, ROSTER, makeRng } from './pt3-sim.js';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const GAMES = +arg('games', 40000), SEED = +arg('seed', 1), ONLY = arg('only', 'now,W1,W2,W3').split(',');
const W1 = ['crown', 'bull', 'bars', 'laurel', 'swap', 'bear', 'purse', 'skull'];
const T = { now: null, W1: { wedges: W1, purse: 50, skull: 'least' }, W2: { wedges: W1, purse: 100, skull: 'most' }, W3: { wedges: W1.map((w) => (w === 'swap' ? 'blank' : w)), purse: 50, skull: 'least' } };
let CUR = null;
class WheelGame extends Game {
  async event(p, c) {
    if (!(CUR && c.key === 'rueda')) return super.event(p, c);
    const r = 1 + Math.floor(this.rng() * 8), w = CUR.wedges[r - 1]; this.wheelSpin = { by: p, w }; (p.stats.wheel ||= {})[w] = 1;
    const rival = this.rivals(p)[0], val = (a) => this.paperValue(a);
    if (w === 'crown') p.cash += 100;
    else if (w === 'bull') p.wheelNext = (p.wheelNext || 0) + 50;
    else if (w === 'bars') p.wheelNext = (p.wheelNext || 0) + 100;
    else if (w === 'bear') p.wheelNext = (p.wheelNext || 0) - 50;
    else if (w === 'laurel') { if (!(await this.lightCandle(p, 'the Wheel'))) p.cash += 25; }
    else if (w === 'purse') p.cash -= Math.min(p.cash, CUR.purse);
    else if (w === 'skull') { const H = this.exposed(p).sort((x, y) => val(x) - val(y)), a = CUR.skull === 'most' ? H[H.length - 1] : H[0]; if (a) { p.invest.splice(p.invest.indexOf(a), 1); p.discard.push(a); } }
    else if (w === 'swap') return super.event(p, c); // the card as it was
    return true; }
  async sell(p, a, wantPros) { const held = p.invest.includes(a), ok = await super.sell(p, a, wantPros);
    if (held && !p.invest.includes(a) && p.wheelNext) { const m = p.wheelNext; p.wheelNext = 0; p.cash = Math.max(0, p.cash + m); }
    return ok; }
}
const pct = (a, b) => (b ? (100 * a / b).toFixed(1) + '%' : '-');
for (const name of ONLY) { CUR = T[name];
  let n = 0, rounds = 0, first = 0, dev = 0, seen = 0, spinnerWon = 0; const byW = {};
  for (let i = 0; i < GAMES; i++) { const rng = makeRng(SEED * 7919 + i);
    const recs = (i >> 1) % 2 ? ['degen', 'devotion'] : ['devotion', 'degen'], a = ROSTER[recs[0]][Math.floor(rng() * 4)], b = ROSTER[recs[1]][Math.floor(rng() * 4)];
    const players = [{ name: 'GREEDY A', recipe: recs[0], starter: a, policy: new GreedyBot() }, { name: 'GREEDY B', recipe: recs[1], starter: b, policy: new GreedyBot() }]; if (i % 2) players.push(players.shift());
    const g = new WheelGame({ players, seed: SEED + i }); let turner = null;
    const ev0 = g.event.bind(g); g.event = async (p, c) => { if (c.key === 'rueda' && !turner) turner = p; return ev0(p, c); };
    const r = await g.run(); if (!r.winner) continue; n++; rounds += r.turns; if (g.winner === g.order[0]) first++; if (g.winner.recipe === 'devotion') dev++;
    if (turner) { seen++; const won = g.winner === turner; if (won) spinnerWon++; const w = g.wheelSpin ? g.wheelSpin.w : 'swap'; const s = (byW[w] ||= { n: 0, won: 0 }); s.n++; if (won) s.won++; } }
  console.log(`${name.padEnd(4)} games ${n}  rounds ${(rounds / n).toFixed(2)}  first player ${pct(first, n)}  Devotion ${pct(dev, n)}  | The Wheel turned in ${pct(seen, n)} of games; the one who turned it won ${pct(spinnerWon, seen)}`);
  if (CUR) console.log('      by wedge (spinner\'s win rate): ' + Object.entries(byW).map(([w, s]) => `${w} ${pct(s.won, s.n)}`).join(' · ')); }
