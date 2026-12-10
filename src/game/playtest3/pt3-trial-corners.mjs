#!/usr/bin/env node
// TRIAL (2026-12-07): the two corner numbers on an Asset, measured. Sim only; reads the engine, changes nothing.
// Michelle's question: are the price (top left) and the number opposite it (top right) arbitrary, and does a card that shows
// both promise a profit? This plays bot games and counts what the numbers did:
//   · each Asset: how often it was bought when drawn, what it sold for against what it prints, how often a sale landed on the
//     printed number, how often it sold for less than was paid
//   · the market's offers: how many came in under the printed number, and under what was paid
//   · whether the price ever stopped a purchase (a turn that ended with Assets in hand, none bought, none affordable)
// and can play the same games on another price ladder, to see what the prices are doing:
//   node pt3-trial-corners.mjs --games 12000                    Devotion against Degen, the prices as they are
//   node pt3-trial-corners.mjs --games 6000 --mode shuffle      the General shuffle
//   node pt3-trial-corners.mjs --games 6000 --cost free         every Asset free   (also: flat3 = all $30M · x2 · x3 ·
//                                                               third / half = a third / a half of the printed number,
//                                                               the three gambles left as they are)
//   node pt3-trial-corners.mjs --games 6000 --ev free           Opportunities and Calamities free (also: x2 · x3)
//   --seed N   --out none (no table of cards)
import { Game, GreedyBot, byKey, RULES } from './pt3-sim.js';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const GAMES = +arg('games', 2000), SEED = +arg('seed', 880000), MODE = arg('mode', 'decks'), COST = arg('cost', 'asis'), EV = arg('ev', 'asis'), OUT = arg('out', 'table');
const R = RULES.rate, printedOf = (d) => (d.perp ? d.pros * 2 : d.pros); // what the card's plate prints, in $M
// The price ladders, in coins ($10M each). The engine copies byKey when it deals, so setting a cost here reprices the game.
const orig = {}; for (const d of Object.values(byKey)) if (d.type === 'asset') orig[d.key] = d.cost;
const share = (n) => (d) => (d.gamble ? orig[d.key] : Math.max(1, Math.round(printedOf(d) / n / R)));
const LADDER = { asis: (d) => orig[d.key], free: () => 0, flat3: () => 3, x2: (d) => orig[d.key] * 2, x3: (d) => orig[d.key] * 3, third: share(3), half: share(2) };
if (!LADDER[COST]) { console.error('--cost: ' + Object.keys(LADDER).join(' | ')); process.exit(1); }
for (const d of Object.values(byKey)) if (d.type === 'asset') d.cost = LADDER[COST](d);
for (const d of Object.values(byKey)) if ((d.type === 'event' && d.played) || d.type === 'hazard') d.cost = EV === 'free' ? 0 : EV === 'x2' ? d.cost * 2 : EV === 'x3' ? d.cost * 3 : d.cost;

const S = {}; const row = (k) => (S[k] ||= { drawn: 0, bought: 0, paid: 0, sold: 0, safe: 0, got: 0, exact: 0, lost: 0, held: 0, min: 1e9, max: -1e9 });
const T = { n: 0, rounds: 0, by4: 0, dev: 0, devN: 0, turns: 0, withAsset: 0, pricedOut: 0, buys: 0, cashAtBuy: [], sales: 0, exact: 0, lost: 0, plain: 0, plainLost: 0, paid: 0, got: 0, die: 0, mkt: 0 };
const O = { n: 0, underPrinted: 0, underPaid: 0, taken: 0, bull: 0, flat: 0, bear: 0 };
// The bots as the engine has them, with each offer counted on its way past.
class Bot extends GreedyBot { takeOffer(g, p, a, o) { O.n++; O[g.saleBonus() > 0 ? 'bull' : g.saleBonus() < 0 ? 'bear' : 'flat']++; if (o.price < printedOf(a)) O.underPrinted++; if (o.price < (a._paid ?? 0)) O.underPaid++; const take = super.takeOffer(g, p, a, o); if (take) O.taken++; return take; } }
class G extends Game {
  async draw(p, silent) { const c = await super.draw(p, silent); if (c && c.type === 'asset' && p.hand.includes(c)) row(c.key).drawn++; return c; }
  async playCard(p, c, choice = {}) { const asset = c.type === 'asset', cost = asset ? this.costOf(p, c) * R : 0, cash = p.cash; const ok = await super.playCard(p, c, choice);
    if (ok && asset) { const s = row(c.key); s.bought++; s.paid += cost; c._paid = cost; T.buys++; T.cashAtBuy.push(cash); p._bought = true; } return ok; }
  bank(p, n, src, allowBonus, bearProof) { const ok = super.bank(p, n, src, allowBonus, bearProof); if (this._sale && ok !== false) this._sale.got += n; return ok; } // the sale's own price, before a Trader's or a drink's extra
  async sellAsset(p, a, wantPros) {
    const printed = printedOf(a), own = this.prosOf(a) - printed, mkt = this.saleBonusFor(p, a), born = a.bornTurn, outer = this._sale; this._sale = { got: 0 };
    const ok = await super.sellAsset(p, a, wantPros); const sale = this._sale; this._sale = outer;
    if (ok && !p.invest.includes(a)) { const s = row(a.key), got = wantPros ? sale.got : a.cash * R, paid = a._paid ?? 0; s.sold++; if (!wantPros) s.safe++; s.got += got; s.held += this.turnNo - born; s.min = Math.min(s.min, got); s.max = Math.max(s.max, got);
      T.sales++; T.paid += paid; T.got += got; if (got === printed) { s.exact++; T.exact++; } if (got < paid) { s.lost++; T.lost++; }
      if (!a.gamble) { T.plain++; if (got < paid) T.plainLost++; if (wantPros) { T.die += Math.abs(got - (printed + own + mkt)); T.mkt += Math.abs(mkt); } } }
    return ok; }
  async takeTurn(p) { p._bought = false; await super.takeTurn(p); T.turns++; const hand = p.hand.filter((c) => c.type === 'asset');
    if (hand.length) { T.withAsset++; if (!p._bought && hand.every((c) => this.costOf(p, c) * R > p.cash)) T.pricedOut++; } }
}
for (let i = 0; i < GAMES; i++) {
  const recs = MODE === 'shuffle' ? ['shuffle', 'shuffle'] : ['devotion', 'degen'];
  const players = [0, 1].map((j) => ({ name: 'AB'[j], recipe: recs[j], starter: null, policy: new Bot() })); if (i % 2) players.push(players.shift());
  const g = new G({ players, seed: SEED + i }); await g.run(); T.n++; T.rounds += g.turnNo; if (g.turnNo <= 4) T.by4++;
  if (MODE !== 'shuffle' && g.winner) { T.devN++; if (g.winner.recipe === 'devotion') T.dev++; }
}
const f = (x, d = 0) => (Number.isFinite(x) ? x.toFixed(d) : '–'), pc = (a, b, d = 1) => f(a / b * 100, d) + '%';
const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
console.log(`${MODE === 'shuffle' ? 'General shuffle' : 'Devotion against Degen'} · Asset prices: ${COST} · Event prices: ${EV} · ${GAMES} games`);
console.log(`  ${f(T.rounds / T.n, 2)} rounds · over by round 4: ${pc(T.by4, T.n)}` + (T.devN ? ` · Devotion wins ${pc(T.dev, T.devN)}` : '') + ` · ${f(T.buys / T.n, 1)} Assets bought and ${f(T.sales / T.n, 1)} sold a game`);
console.log(`  THE PRICE: median cash in hand when buying $${median(T.cashAtBuy)}M · turns that ended with Assets in hand and none affordable: ${pc(T.pricedOut, T.withAsset)} · what was paid is ${pc(T.paid, T.got, 0)} of what was got`);
console.log(`  THE SALE: on the printed number ${pc(T.exact, T.sales)} · for less than was paid ${pc(T.lost, T.sales)} (not counting the gambles ${pc(T.plainLost, T.plain)}) · a sale moved $${f(T.die / T.plain, 0)}M by the die and $${f(T.mkt / T.plain, 0)}M by the market, on average`);
console.log(`  THE OFFERS (${O.n}): under the printed number ${pc(O.underPrinted, O.n)} · under what was paid ${pc(O.underPaid, O.n)} · taken ${pc(O.taken, O.n)} · asked for in a bull round ${pc(O.bull, O.n, 0)}, a flat one ${pc(O.flat, O.n, 0)}, a bear one ${pc(O.bear, O.n, 0)}`);
if (OUT === 'table') { console.log('\n  Asset              price  prints  bought  sold for (least..most)  on the number  lost money  rounds held  made');
  for (const [k, s] of Object.entries(S).sort((a, b) => printedOf(byKey[a[0]]) - printedOf(byKey[b[0]]) || orig[a[0]] - orig[b[0]])) { const d = byKey[k];
    console.log('  ' + d.name.padEnd(18) + ` ${('$' + orig[k] * R).padStart(5)}  ${String(printedOf(d)).padStart(6)}  ${pc(s.bought, s.drawn, 0).padStart(6)}  ${('$' + f(s.got / s.sold) + 'M').padStart(8)} (${s.min}..${s.max})`.padEnd(46) + `${pc(s.exact, s.sold, 0).padStart(10)}  ${pc(s.lost, s.sold, 0).padStart(10)}  ${f(s.held / s.sold, 1).padStart(11)}  ${('$' + f(s.got / s.sold - s.paid / s.bought) + 'M').padStart(6)}`); }
  console.log('  ("bought": of the times it was drawn · "sold for": the sale itself, safe sales of a gamble included, a Trader\'s or a drink\'s extra left out · "made": sold for, less paid; income while held is not counted)'); }
