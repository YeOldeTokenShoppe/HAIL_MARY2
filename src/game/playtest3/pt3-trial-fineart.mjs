#!/usr/bin/env node
// TRIAL (2026-12-19): WHY IS FINE ART AN OUTLIER? Sim only; reads the engine, changes nothing. General shuffle, two bots.
// Michelle: "Let's look into the 'Fine Arts' card and why it is an outlier causing 58% win rates for holders."
// Part 1, every Asset: what it costs, what it fetches when sold (the market and the die included), how long it is held, how often it
// is sold at all, and the profit a purchase makes on average (an Asset never sold is its cost lost).
// Part 2, Fine Art changed one way at a time: how often the player who held it wins (a card dealt at random, so 50% is fair).
//   node pt3-trial-fineart.mjs --games 20000 [--part 1|2] [--case n]
import { Game, GreedyBot, byKey } from './pt3-sim.js';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const GAMES = +arg('games', 20000), PART = arg('part', null), ONLY = arg('case', null);
class G extends Game {
  async draw(p, silent) { const c = await super.draw(p, silent); if (c && p.hand.includes(c)) (p._held ||= new Set()).add(c.key); return c; }
  async playCard(p, c, choice = {}) { const c0 = p.cash, ok = await super.playCard(p, c, choice); if (ok && c.type === 'asset' && p.invest.includes(c)) { c._paid = c0 - p.cash; (this._buys ||= []).push(c); } return ok; }
  async sellAsset(p, a, w) { const c0 = p.cash, bull = this.saleBonus(), ok = await super.sellAsset(p, a, w); if (ok && !p.invest.includes(a) && a._paid != null && a._got == null) { a._got = p.cash - c0; a._heldFor = this.turnNo - a.bornTurn; a._bull = bull; } return ok; }
}
async function run(games, seed0) { const S = {}, A = {}; let bullTurns = 0, turns = 0;
  for (let i = 0; i < games; i++) { const players = [0, 1].map((j) => ({ name: 'AB'[j], recipe: 'shuffle', starter: null, policy: new GreedyBot() })); if (i % 2) players.push(players.shift());
    const g = new G({ players, seed: seed0 + i }); g.hooks = { onFate: () => { turns++; if (g.saleBonus() > 0) bullTurns++; } }; await g.run();
    for (const p of g.players) for (const k of p._held || []) { const s = (S[k] ||= { n: 0, w: 0 }); s.n++; if (g.winner === p) s.w++; }
    for (const c of g._buys || []) { const a = (A[c.key] ||= { n: 0, paid: 0, sold: 0, got: 0, held: 0, bull: 0, profit: 0 }); a.n++; a.paid += c._paid; a.profit -= c._paid; if (c._got != null) { a.sold++; a.got += c._got; a.held += c._heldFor; a.bull += c._bull; a.profit += c._got; } } }
  return { S, A, bull: bullTurns / Math.max(1, turns) }; }
const pct = (s) => (s ? (s.w / s.n * 100).toFixed(1) : '–');
if (PART !== '2') { const { S, A, bull } = await run(GAMES, 424200);
  console.log(`${GAMES} General shuffle games`);
  console.log('Asset                 cost   fetched   of which market   rounds held   sold   profit a purchase   holder wins');
  for (const [k, a] of Object.entries(A).sort((x, y) => y[1].profit / y[1].n - x[1].profit / x[1].n))
    console.log(`  ${byKey[k].name.padEnd(18)} $${String(Math.round(a.paid / a.n)).padStart(3)}M   $${String(Math.round(a.got / Math.max(1, a.sold))).padStart(3)}M   $${String(Math.round(a.bull / Math.max(1, a.sold))).padStart(3)}M            ${(a.held / Math.max(1, a.sold) / 2).toFixed(1)}           ${String(Math.round(a.sold / a.n * 100)).padStart(3)}%   $${String(Math.round(a.profit / a.n)).padStart(4)}M             ${pct(S[k])}%`); }
if (PART !== '1') { const F = byKey.fineart, WAS = { cost: F.cost, pros: F.pros, bullOnly: F.bullOnly };
  const CASES = [['today: $50M, target $300M, a bull market only', {}], ['target $250M', { pros: 250 }], ['target $200M', { pros: 200 }], ['target $150M', { pros: 150 }], ['costs $80M', { cost: 8 }], ['costs $100M', { cost: 10 }],
    ['costs $80M, target $250M', { cost: 8, pros: 250 }], ['sold in any market (target $300M)', { bullOnly: false }], ['sold in any market, target $150M', { bullOnly: false, pros: 150 }]];
  console.log(`\nFINE ART, changed one way at a time · ${GAMES} games a row (±${(Math.sqrt(0.25 / GAMES) * 100).toFixed(1)}, of the holders about ±0.5)`);
  for (const [i, [label, o]] of CASES.entries()) { if (ONLY != null && +ONLY !== i) continue; Object.assign(F, WAS, o); const { S, A } = await run(GAMES, 424200), a = A.fineart;
    console.log(`  ${label.padEnd(46)} holder wins ${pct(S.fineart)}% · bought ${a ? a.n : 0} · sold ${a ? Math.round(a.sold / a.n * 100) : 0}% · fetched $${a ? Math.round(a.got / Math.max(1, a.sold)) : 0}M · profit a purchase $${a ? Math.round(a.profit / a.n) : 0}M`); }
  Object.assign(F, WAS); }
