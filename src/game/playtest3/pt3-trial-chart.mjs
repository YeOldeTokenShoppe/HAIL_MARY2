#!/usr/bin/env node
// NOTE (2026-12-20, evening): run against the engine as it stood BEFORE trends and the five pattern cards were built into pt3-sim.js and
// designs.js. Its figures are from then; run today it starts from a game that already has both (and its own trial cards clash with the built ones).
// TRIAL (2026-12-20): THE CHART, step 1. Sim only; reads the engine, changes nothing. General shuffle, two bots, same seeds a line.
// Michelle: "What if we were to experiment with cards with red or green candles and the game builds a chart pattern over the course
// of the game? ... they power the market instead of the characters. These might replace the 'market report' cards."
// Step 1 (no pattern cards): candles played by the players move one shared chart level; the level IS the market (this.market = level
// x step $M on every sale, above zero a bull market, below zero a bear), in place of the bull/bear Market Reports, and (die: false)
// in place of the offer die.
//   rules.chart: { step, timing: 'start' | 'end' | 'round' | 'auto', hand, cap, reports: 'events' | 'none' }
//     start  the player draws a candle and plays one before their turn        end  after their turn
//     auto   one candle off the deck each turn, nobody chooses (control)       round  one candle off the deck each round (control)
//     reports 'events': the bull/bear reports are blank ("Quiet market"), the other reports still turn; 'none': no Market Reports
//   node pt3-trial-chart.mjs [--games 6000] [--only a,b] [--seed 880000]
import { Game, GreedyBot, RULES, makeRng } from './pt3-sim.js';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const GAMES = +arg('games', 6000), SEED = +arg('seed', 880000), ONLY = arg('only', '');
const SIZES = [1, 1, 1, 2, 2, 3], MARKETS = ['bull', 'moon', 'squeeze', 'unlock', 'bear', 'holyroller', 'fuego', 'godcandle'];
export class ChartGame extends Game {
  constructor(o) { super(o); const C = this.rules.chart; this.T = { lead: [], sales: [], path: [], green: 0, played: 0, choice: 0 }; if (!C) return;
    this.crng = makeRng((o.seed || 1) * 7919 + 13); this.cdeck = []; this.cgone = []; this.level = 0; this.ch = this.players.map(() => []);
    if (this.fates && C.reports !== 'none') this.fates = this.fates.map((c) => (MARKETS.includes(c.key) ? { key: 'quiet', name: 'Quiet market', type: 'event', market: 0 } : c.key === 'crash' ? { ...c, market: 0 } : c));
    if (C.timing === 'start' || C.timing === 'end') for (const h of this.ch) for (let i = 0; i < (C.hand || 2); i++) h.push(this.cdraw()); }
  cdraw() { if (!this.cdeck.length) { const d = this.cgone.splice(0); if (!d.length) for (let k = 0; k < 4; k++) for (const v of SIZES) d.push([1, v], [-1, v]); for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(this.crng() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } this.cdeck = d; } return this.cdeck.pop(); }
  cplay(c, chose) { const C = this.rules.chart; this.cgone.push(c); let L = this.level + c[0] * c[1]; if (C.cap) L = Math.max(-C.cap, Math.min(C.cap, L)); this.level = L; this.T.path.push(L); this.T.played++; if (c[0] > 0) this.T.green++; if (chose) this.T.choice++; this.setMarket(); }
  setMarket() { const was = this.market || 0; this.market = this.level * this.rules.chart.step; if (this.market < 0 && !(was < 0)) this.bearHits(); }
  candleStep(p) { const C = this.rules.chart, h = this.ch[p.idx]; h.push(this.cdraw()); const c = p.policy.candle ? p.policy.candle(this, p, h) : h[0]; h.splice(h.indexOf(c), 1); this.cplay(c, new Set(h.concat([c]).map((x) => x[0])).size > 1); }
  async flipFate0(d) { const C = this.rules.chart; await super.flipFate0(d); if (C) { if (C.timing === 'round') this.cplay(this.cdraw(), false); else this.setMarket(); } }
  bonusIf(p, a, m, candle) { return super.bonusIf(this.rules.chart && this.rules.chart.garthOff ? null : p, a, m, candle); }
  sellTiming(p) { return this.rules.chart ? 0 : super.sellTiming(p); }
  nextBonusFor(p, a) { return this.rules.chart ? null : super.nextBonusFor(p, a); }
  nextKills(p, a) { return this.rules.chart ? false : super.nextKills(p, a); }
  async turn(p) { const C = this.rules.chart; if (C && !this.over) { if (C.timing === 'start') this.candleStep(p); else if (C.timing === 'auto') this.cplay(this.cdraw(), false); }
    await super.turn(p); if (C && C.timing === 'end' && !this.over) this.candleStep(p);
    const w = this.players.map((q) => q.cash + q.invest.reduce((s, a) => s + this.paperValue(a), 0)); this.T.lead.push({ round: this.turnNo, d: w[0] - w[1] }); }
  async sellAsset(p, a, wantPros) { const held = p.invest.includes(a), cash = p.cash; const r = await super.sellAsset(p, a, wantPros); if (held && !p.invest.includes(a) && wantPros && !a.gamble) this.T.sales.push({ m: this.market || 0, got: p.cash - cash, i: p.idx }); return r; } }
// The bot at the chart. candle(): which of its candles to play. `smart`: green when the sales the level helps are its own, red when
// they are the rival's. theta: it holds an Asset while the market is under theta ($M), for at most `patience` rounds (null: sells as ever).
export class ChartBot extends GreedyBot {
  constructor({ mode = 'smart', theta = null, patience = 2, lam = 0.6 } = {}) { super(); Object.assign(this, { mode, theta, patience, lam }); }
  candle(g, p, h) { if (this.mode === 'first') return h[h.length - 1]; const C = g.rules.chart, rival = g.players.find((q) => q !== p);
    const now = p.invest.filter((a) => a.bornTurn < g.turnNo && !a.gamble).length, later = p.invest.length - now, theirs = rival.invest.length;
    const w = this.mode === 'green' ? 1 : this.mode === 'red' ? -1 : C.timing === 'start' ? now + 0.6 * later - this.lam * theirs : 0.6 * (now + later) - theirs * (this.lam / 0.6);
    if (w === 0) return h.reduce((b, c) => (c[1] < b[1] ? c : b)); return h.reduce((b, c) => (w * c[0] * c[1] > w * b[0] * b[1] ? c : b)); }
  holdsFor(g, p, a) { if (super.holdsFor(g, p, a)) return true; if (!g.rules.chart || this.theta == null || a.t !== 'sell' || !a.pros) return false; const x = a.a;
    if (x.gamble || x.ripe || x.swing || x.haven || x.bearProof || (g.market || 0) >= this.theta || g.turnNo - x.bornTurn > this.patience) return false;
    if (p.trader && p.trader.bearish) return false; if (g.players.some((q) => g.netWorth(q) >= g.winAt)) return false;
    const all = g.legalActions(p).filter((y) => y.t === 'sell' && y.pros && !y.a.gamble).reduce((s, y) => s + g.saleValue(y.a), 0); return p.cash + all < g.winAt; } }
export async function series({ rules = {}, bots = [{}, {}], games = GAMES, seed = SEED }) { const R = { n: 0, rounds: 0, r4: 0, r12: 0, first: 0, flips: 0, back4: 0, back4n: 0, backMid: 0, backMidN: 0, farBack: 0, farBackN: 0, margin: 0, sales: 0, saleM: 0, saleUp: 0, saleDown: 0, green: 0, played: 0, choice: 0, hi: 0, lo: 0, fin: 0, both: 0, upOnly: 0, botA: 0, botAn: 0, trader: {}, stops: 0, limits: 0, liq: 0, fineart: 0, shape: {} };
  for (let i = 0; i < games; i++) { const players = [0, 1].map((j) => ({ name: 'AB'[j], recipe: 'shuffle', starter: null, policy: rules.chart ? new ChartBot(bots[j]) : new GreedyBot(), tag: j })); if (i % 2) players.push(players.shift());
    const g = new ChartGame({ players, seed: seed + i, rules: { ...RULES, ...rules } }); const r = await g.run(); if (!g.winner) continue; const T = g.T, wi = g.winner.idx; R.n++; R.rounds += r.turns; if (r.turns <= 4) R.r4++; if (r.turns >= 12) R.r12++; if (wi === g.order[0].idx) R.first++;
    const tagOf = (p) => (i % 2 ? 1 - p.idx : p.idx); R.botAn++; if (tagOf(g.winner) === 0) R.botA++;
    let last = 0; for (const x of T.lead) { const s = Math.sign(x.d); if (s && last && s !== last) R.flips++; if (s) last = s; }
    const at = (rd) => { const xs = T.lead.filter((x) => x.round === rd); return xs.length ? xs[xs.length - 1].d : 0; }; const wsign = wi === 0 ? 1 : -1;
    if (r.turns > 4) { const d = at(4); if (d) { R.back4n++; if (Math.sign(d) !== wsign) R.back4++; } if (Math.abs(d) >= 150) { R.farBackN++; if (Math.sign(d) !== wsign) R.farBack++; } }
    { const d = at(Math.max(1, Math.floor(r.turns / 2))); if (d) { R.backMidN++; if (Math.sign(d) !== wsign) R.backMid++; } }
    const cash = g.players.map((q) => q.cash); R.margin += Math.abs(cash[0] - cash[1]);
    for (const s of T.sales) { R.sales++; R.saleM += s.m; if (s.m > 0) R.saleUp++; if (s.m < 0) R.saleDown++; }
    for (const p of g.players) { const k = p.trader ? p.trader.key : 'none'; const O = R.trader[k] = R.trader[k] || { g: 0, w: 0 }; O.g++; if (p === g.winner) O.w++; R.stops += p.stats.stops || 0; R.limits += p.stats.limits || 0; R.liq += p.stats.liquidated || 0; }
    if (rules.chart && T.path.length) { const P = T.path, hi = Math.max(0, ...P), lo = Math.min(0, ...P), e = P[P.length - 1]; R.green += T.green; R.played += T.played; R.choice += T.choice; R.hi += hi; R.lo += lo; R.fin += e; if (hi >= 2 && lo <= -2) R.both++; if (lo >= 0) R.upOnly++;
      const k = hi >= 4 && hi - e >= 4 ? 'boom then bust' : lo <= -4 && e - lo >= 4 ? 'crash then recovery' : e >= 4 ? 'rally' : e <= -4 ? 'slide' : 'chop'; R.shape[k] = (R.shape[k] || 0) + 1; } }
  return R; }
const pc = (a, b) => (b ? (100 * a / b).toFixed(1) + '%' : '—');
export function show(label, R, chart) { const tr = Object.values(R.trader).map((o) => 100 * o.w / o.g); const names = Object.entries(R.trader).sort((a, b) => b[1].w / b[1].g - a[1].w / a[1].g);
  console.log(`\n${label}\n  ${(R.rounds / R.n).toFixed(2)} rounds · over by round 4 ${pc(R.r4, R.n)} · 12 rounds or more ${pc(R.r12, R.n)} · first player wins ${pc(R.first, R.n)}`);
  console.log(`  lead changes ${(R.flips / R.n).toFixed(2)} a game · behind after round 4 wins ${pc(R.back4, R.back4n)} · behind at half-way wins ${pc(R.backMid, R.backMidN)} · $150M+ behind after round 4 wins ${pc(R.farBack, R.farBackN)} · winning margin $${(R.margin / R.n).toFixed(0)}M`);
  console.log(`  sales ${(R.sales / R.n).toFixed(1)} a game · market at a sale $${(R.saleM / Math.max(1, R.sales)).toFixed(0)}M avg · sold in a bull ${pc(R.saleUp, R.sales)} · in a bear ${pc(R.saleDown, R.sales)} · Leveraged Funds liquidated ${(R.liq / R.n).toFixed(2)} · Stop Loss used ${(R.stops / R.n).toFixed(2)} · Limit Order ${(R.limits / R.n).toFixed(2)}`);
  console.log(`  Traders: ${names[0][0]} ${tr.length ? Math.max(...tr).toFixed(0) : 0}% … ${names[names.length - 1][0]} ${Math.min(...tr).toFixed(0)}%  (spread ${(Math.max(...tr) - Math.min(...tr)).toFixed(0)})`);
  if (chart) console.log(`  candles ${(R.played / R.n).toFixed(1)} a game · green ${pc(R.green, R.played)} · a real colour choice ${pc(R.choice, R.played)} · level high ${(R.hi / R.n).toFixed(1)} low ${(R.lo / R.n).toFixed(1)} end ${(R.fin / R.n).toFixed(1)} · never under zero ${pc(R.upOnly, R.n)} · both sides of zero (±2) ${pc(R.both, R.n)}\n  shapes: ${Object.entries(R.shape).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${pc(v, R.n)}`).join(' · ')}`); }
if (process.argv[1] && process.argv[1].endsWith('pt3-trial-chart.mjs')) {
  const NODIE = { sellRoll: null }, C = (o) => ({ chart: { step: 25, timing: 'start', hand: 2, reports: 'events', ...o } });
  const CASES = { base: ['THE GAME AS IT STANDS', {}],
    nodie: ['as it stands, no offer die (the printed price plus the market)', NODIE],
    round: ['CHART · one candle off the deck a round, nobody chooses · no die', { ...C({ timing: 'round' }), ...NODIE }],
    auto: ['CHART · one candle off the deck a turn, nobody chooses · no die', { ...C({ timing: 'auto' }), ...NODIE }],
    start: ['CHART · players play a candle BEFORE their turn · no die', { ...C({}), ...NODIE }],
    end: ['CHART · players play a candle AFTER their turn · no die', { ...C({ timing: 'end' }), ...NODIE }],
    startdie: ['CHART · candle before the turn · the offer die kept', C({})],
    enddie: ['CHART · candle after the turn · the offer die kept', C({ timing: 'end' })],
    none: ['CHART · candle before the turn · no die · NO Market Reports at all', { ...C({ reports: 'none' }), ...NODIE, fates: null }],
    step15: ['CHART · candle before the turn · no die · $15M a point', { ...C({ step: 15 }), ...NODIE }],
    step40: ['CHART · candle before the turn · no die · $40M a point', { ...C({ step: 40 }), ...NODIE }],
    garth: ['CHART · candle before the turn · no die · Garth Raider gains nothing from a bear', { ...C({ garthOff: true }), ...NODIE }],
    garthdie: ['CHART · candle before the turn · die kept · Garth gains nothing from a bear', C({ garthOff: true })],
    cap4: ['CHART · candle before the turn · no die · level kept within ±4', { ...C({ cap: 4 }), ...NODIE }] };
  for (const k of (ONLY ? ONLY.split(',') : Object.keys(CASES))) { const [label, rules] = CASES[k]; const t = Date.now(); const R = await series({ rules, bots: [{ theta: 50 }, { theta: 50 }] }); show(`${label}  (${R.n} games, ${((Date.now() - t) / 1000).toFixed(0)}s)`, R, !!rules.chart); } }
