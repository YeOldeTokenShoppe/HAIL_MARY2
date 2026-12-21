#!/usr/bin/env node
// NOTE (2026-12-20, evening): run against the engine as it stood BEFORE trends and the five pattern cards were built into pt3-sim.js and
// designs.js. Its figures are from then; run today it starts from a game that already has both (and its own trial cards clash with the built ones).
// TRIAL (2026-12-20): MAKING THE CHART MATTER. Michelle, after playing with the candles shown on the reports: "i really like the chart
// graphic that builds but it didn't seem to have an effect on the game." Sim only. Every report has a colour (as on the table):
// a market report by its market, a news report by CANDLE_NEWS, the rest a doji.
//   trend: { add, third, news }   a candle the same colour as the one before it is a TREND: the market moves `add` $M further that round
//                                 (`third` from the third in a row). news: false, only a bull/bear report can carry the trend's money
//                                 (a news candle still keeps the run going).
//   cards: true                   the five pattern cards, paid on the candles' COLOURS (no price lean on the news reports)
import { Game, GreedyBot, RULES, RECIPES, byKey } from './pt3-sim.js';
import { ChartGame } from './pt3-trial-chart.mjs';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; }; const GAMES = +arg('games', 12000), SEED = +arg('seed', 880000);
const NEWS = { G: ['moneda', 'feast', 'mardigras', 'special'], R: ['fall', 'techwreck', 'moralhazard', 'swan'] };
const CARDS = [['bullflag', 'Bull Flag', 'G', 'G', 'R', 2, 10, 0.5], ['bearflag', 'Bear Flag', 'R', 'R', 'G', 2, 12.5, 0.4], ['morningstar', 'Morning Star', 'R', 'G', 'R', 2, 10, 0.5], ['eveningstar', 'Evening Star', 'G', 'R', 'G', 2, 12.5, 0.4], ['doji', 'Doji', 'D', 'move', null, 1, 5, 0.78]]
  .map(([key, name, when, want, stop, within, pays, p]) => ({ key, name, type: 'event', played: true, free: true, cost: 2, pays, pattern: { when, want, stop, within, p } }));
const base = RECIPES.shuffle.slice(); const withCards = (on) => { RECIPES.shuffle = on ? [...base, ...CARDS.map((c) => [c.key, 1])] : base; for (const c of CARDS) { if (on) byKey[c.key] = c; else delete byKey[c.key]; } };
class TrendGame extends ChartGame {
  constructor(o) { super(o); this.row = []; this.P = {}; this.trends = 0; this.streak = 0; for (const p of this.players) p.bets = []; }
  colour(c) { const m = this.saleBonus(); return m > 0 && (c.market || c.key === 'godcandle' || c.key === 'holyroller') ? 'G' : m < 0 ? 'R' : NEWS.G.includes(c.key) ? 'G' : NEWS.R.includes(c.key) ? 'R' : 'D'; }
  stat(k) { return (this.P[k] ||= { played: 0, hit: 0, net: 0 }); }
  legalActionsAll(p) { return super.legalActionsAll(p).filter((a) => !(a.t === 'play' && a.c.pattern) || (this.row.length && this.row[this.row.length - 1] === a.c.pattern.when && p.betTurn !== this.turnNo)); }
  async playCard(p, c, choice = {}) { if (!c.pattern) return super.playCard(p, c, choice); const cost = this.costOf(p, c); if (!this.spend(p, cost)) return false; p.hand.splice(p.hand.indexOf(c), 1); p.stats.plays++; c.born = this.fateCount || 0; p.bets.push(c); p.betTurn = this.turnNo; const s = this.stat(c.key); s.played++; s.net -= cost * this.rules.rate; return true; }
  async flipFate0(d) { const n0 = this.fateCount || 0; await super.flipFate0(d); if ((this.fateCount || 0) === n0) return; const c = this.fateNow.card, T = this.rules.trend; const col = this.colour(c), prev = this.row[this.row.length - 1];
    this.streak = col !== 'D' && col === prev ? this.streak + 1 : col === 'D' ? 0 : 1; this.row.push(col);
    if (T && this.streak >= 2 && (T.news !== false || (this.market || 0) !== 0 || this.fx.godcandle)) { const add = (this.streak >= 3 && T.third ? T.third : T.add) * (col === 'G' ? 1 : -1), was = this.market || 0; this.market = was + add; this.trends++; this.log(`A TREND: ${this.streak} ${col === 'G' ? 'green' : 'red'} candles in a row, every Asset's price $${Math.abs(add)}M ${add > 0 ? 'higher' : 'lower'} still`); if (this.market < 0 && !(was < 0)) this.bearHits(); }
    for (const p of this.players) for (const b of p.bets.splice(0)) { const P = b.pattern, age = this.fateCount - b.born, S = this.stat(b.key);
      if (col === P.want || (P.want === 'move' && col !== 'D')) { this.collect(p, b.pays); S.hit++; S.net += b.pays * this.rules.rate; p.discard.push(b); } else if ((P.stop && col === P.stop) || age >= P.within) p.discard.push(b); else p.bets.push(b); } } }
class Bot extends GreedyBot { constructor(o = {}) { super(); this.waits = !!o.waits; }
  score(g, p, a) { if (!(a.t === 'play' && a.c.pattern)) return super.score(g, p, a); if (g.roundsLeft() < 2) return -1; return a.c.pattern.p * a.c.pays * g.rules.rate * 0.8 - g.costOf(p, a.c) * g.rules.rate * 0.5; }
  // waits: with a green candle up and no trend yet, it keeps an ordinary Asset one more round for the trend
  holdsFor(g, p, a) { if (super.holdsFor(g, p, a)) return true; if (!this.waits || !g.rules.trend || a.t !== 'sell' || !a.pros) return false; const x = a.a; if (x.gamble || x.ripe || x.swing || x.bullOnly || g.streak !== 1 || g.row[g.row.length - 1] !== 'G' || x._waited) return false;
    if (g.players.some((q) => g.netWorth(q) >= g.winAt)) return false; const all = g.legalActions(p).filter((y) => y.t === 'sell' && y.pros && !y.a.gamble).reduce((s, y) => s + g.saleValue(y.a), 0); if (p.cash + all >= g.winAt) return false; x._waited = true; return true; } }
async function run(label, { rules = {}, cards = false, bots = [{}, {}] } = {}) { withCards(cards); const R = { n: 0, rounds: 0, r4: 0, first: 0, flips: 0, back: 0, backN: 0, T: {}, C: {}, P: {}, trends: 0, A: 0, held: {} };
  for (let i = 0; i < GAMES; i++) { const players = [0, 1].map((j) => ({ name: 'AB'[j], recipe: 'shuffle', starter: null, policy: new Bot(bots[j]) })); if (i % 2) players.push(players.shift());
    const g = new TrendGame({ players, seed: SEED + i, rules: { ...RULES, ...rules } }); const had = g.players.map(() => new Set()); const pc0 = g.playCard.bind(g); g.playCard = async (p, c, ch) => { const ok = await pc0(p, c, ch); if (ok) had[p.idx].add(c.key); return ok; };
    const r = await g.run(); if (!g.winner) continue; R.n++; R.rounds += r.turns; if (r.turns <= 4) R.r4++; if (g.winner.idx === g.order[0].idx) R.first++; R.trends += g.trends; if ((i % 2 ? 1 - g.winner.idx : g.winner.idx) === 0) R.A++;
    let last = 0; for (const x of g.T.lead) { const s = Math.sign(x.d); if (s && last && s !== last) R.flips++; if (s) last = s; }
    if (r.turns > 4) { const xs = g.T.lead.filter((x) => x.round === 4), d = xs.length ? xs[xs.length - 1].d : 0; if (d) { R.backN++; if (Math.sign(d) !== (g.winner.idx === 0 ? 1 : -1)) R.back++; } }
    for (const p of g.players) { const o = (R.T[p.trader.key] ||= { g: 0, w: 0 }); o.g++; if (p === g.winner) o.w++; for (const k of ['fineart', 'perp', ...CARDS.map((c) => c.key)]) if (had[p.idx].has(k)) { const c = (R.C[k] ||= { g: 0, w: 0 }); c.g++; if (p === g.winner) c.w++; } }
    for (const [k, s] of Object.entries(g.P)) { const t = (R.P[k] ||= { played: 0, hit: 0, net: 0 }); for (const f of Object.keys(t)) t[f] += s[f]; } }
  const tr = Object.entries(R.T).map(([k, v]) => [byKey[k].name, 100 * v.w / v.g]).sort((a, b) => b[1] - a[1]), w = (k) => (R.C[k] ? (100 * R.C[k].w / R.C[k].g).toFixed(1) : '—');
  console.log(`${label}\n   ${(R.rounds / R.n).toFixed(2)} rounds · over by round 4 ${(100 * R.r4 / R.n).toFixed(1)}% · lead changes ${(R.flips / R.n).toFixed(2)} · behind after round 4 wins ${(100 * R.back / R.backN).toFixed(1)}% · first player ${(100 * R.first / R.n).toFixed(1)}% · trends ${(R.trends / R.n).toFixed(2)} a game\n   Traders ${tr[0][0]} ${tr[0][1].toFixed(1)} … ${tr[tr.length - 1][0]} ${tr[tr.length - 1][1].toFixed(1)} (Eugene ${tr.find((x) => x[0] === 'Eugene')[1].toFixed(1)}, Garth ${tr.find((x) => /Garth/.test(x[0]))[1].toFixed(1)}) · Fine Art played, won ${w('fineart')}% · Leveraged Fund ${w('perp')}%${bots[0].waits ? ` · the bot that waits for a trend wins ${(100 * R.A / R.n).toFixed(1)}%` : ''}`);
  if (cards) console.log('   ' + CARDS.map((c) => { const s = R.P[c.key] || { played: 0, hit: 0, net: 0 }; return `${c.name} $${c.pays * 10}M: pays ${(100 * s.hit / Math.max(1, s.played)).toFixed(0)}%, net $${(s.net / Math.max(1, s.played)).toFixed(0)}M, played it won ${w(c.key)}%`; }).join(' · ')); }
console.log(`${GAMES} games a line, same seeds (±${(196 * Math.sqrt(0.25 / GAMES)).toFixed(1)})`);
await run('AS IT STANDS');
await run('TREND +$25M, any candle', { rules: { trend: { add: 25 } } });
await run('TREND +$25M, only on a bull/bear report (news keeps the run going)', { rules: { trend: { add: 25, news: false } } });
await run('TREND +$50M, only on a bull/bear report', { rules: { trend: { add: 50, news: false } } });
await run('TREND +$25M, +$50M from the third, only on a bull/bear report', { rules: { trend: { add: 25, third: 50, news: false } } });
await run('… and one bot waits a round for the trend', { rules: { trend: { add: 50, news: false } }, bots: [{ waits: true }, {}] });
await run('PATTERN CARDS paid on the colours (no trend)', { cards: true });
await run('TREND +$50M on a bull/bear report AND the pattern cards', { rules: { trend: { add: 50, news: false } }, cards: true });
