#!/usr/bin/env node
// NOTE (2026-12-20, evening): run against the engine as it stood BEFORE trends and the five pattern cards were built into pt3-sim.js and
// designs.js. Its figures are from then; run today it starts from a game that already has both (and its own trial cards clash with the built ones).
// TRIAL (2026-12-20): CANDLES ON THE MARKET REPORTS, AND PATTERN CARDS. Sim only; reads the engine, changes nothing. General shuffle, two bots.
// Michelle: "yes, let's try 1, 2, and 3": (1) every Market Report carries a candle (bull green, bear red, any other report a doji), and
// the turned reports in a row are the chart; (2) candlestick patterns (one to three candles), not chart patterns; (3) pattern cards
// are bets on what the next reports do, held in the deck like The Short: a Bonus play, paid or lost when the reports turn.
//   pattern: { when: 'bull' | 'bear' | 'quiet', want: 'bull' | 'bear' | 'move', within: reports, stop: 'bull' | 'bear' | null, p: the bots' estimate }
//   node pt3-trial-patterns.mjs [--games 12000] [--set draft|tuned|none] [--copies 1]
import { Game, GreedyBot, RULES, RECIPES, byKey } from './pt3-sim.js';
import { ChartGame } from './pt3-trial-chart.mjs';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const GAMES = +arg('games', 12000), SEED = +arg('seed', 880000), SET = arg('set', 'draft'), COPIES = +arg('copies', 1);
const FULL = +arg('full', 0); // EVERY REPORT A CANDLE: four event reports lean green and four red, by this many $M
const PAYS = { draft: { bullflag: 10, bearflag: 15, morningstar: 10, eveningstar: 15, doji: 8 }, tuned: JSON.parse(arg('pays', '{"bullflag":12.5,"bearflag":20,"morningstar":10,"eveningstar":15,"doji":10}')) }[SET === 'none' ? 'draft' : SET];
const CARDS = [
  { key: 'bullflag', name: 'Bull Flag', pattern: { when: 'bull', want: 'bull', within: 2, stop: 'bear', p: 0.33 }, text: 'Bonus play, in a bull market: if another bull market comes within two Market Reports, before a bear, collect' },
  { key: 'bearflag', name: 'Bear Flag', pattern: { when: 'bear', want: 'bear', within: 2, stop: 'bull', p: 0.2 }, text: 'Bonus play, in a bear market: if another bear market comes within two Market Reports, before a bull, collect' },
  { key: 'morningstar', name: 'Morning Star', pattern: { when: 'bear', want: 'bull', within: 2, stop: 'bear', p: 0.42 }, text: 'Bonus play, in a bear market: if a bull market comes within two Market Reports, before another bear, collect' },
  { key: 'eveningstar', name: 'Evening Star', pattern: { when: 'bull', want: 'bear', within: 2, stop: 'bull', p: 0.27 }, text: 'Bonus play, in a bull market: if a bear market comes within two Market Reports, before another bull, collect' },
  { key: 'doji', name: 'Doji', pattern: { when: 'quiet', want: 'move', within: 1, stop: null, p: 0.42 }, text: 'Bonus play, in a quiet market: if the next Market Report is a bull or a bear market, collect' },
].map((c) => ({ ...c, type: 'event', played: true, free: true, cost: 2, pays: PAYS[c.key] }));
const base = RECIPES.shuffle.slice(); const withCards = (on) => { RECIPES.shuffle = on ? [...base, ...CARDS.map((c) => [c.key, COPIES])] : base; for (const c of CARDS) { if (on) byKey[c.key] = c; else delete byKey[c.key]; } };
const state = (g) => { const m = g.saleBonus(); return m > 0 ? 'bull' : m < 0 ? 'bear' : 'quiet'; };
class PatternGame extends ChartGame {
  constructor(o) { super(o); if (FULL && this.fates) { const G = ['moneda', 'feast', 'mardigras', 'special'], Rd = ['fall', 'techwreck', 'moralhazard', 'swan']; for (const c of this.fates) if (!c.market) c.market = G.includes(c.key) ? FULL : Rd.includes(c.key) ? -FULL : 0; } this.row = []; this.P = {}; for (const p of this.players) p.bets = []; }
  stat(k) { return (this.P[k] ||= { played: 0, hit: 0, stopped: 0, expired: 0, open: 0, net: 0 }); }
  legalActionsAll(p) { return super.legalActionsAll(p).filter((a) => !(a.t === 'play' && a.c.pattern) || (this.fateNow && !this.fateNow.cancelled && state(this) === a.c.pattern.when && !(p.betTurn === this.turnNo))); }
  async playCard(p, c, choice = {}) { if (!c.pattern) return super.playCard(p, c, choice); const cost = this.costOf(p, c); if (!this.spend(p, cost)) return false;
    p.hand.splice(p.hand.indexOf(c), 1); p.stats.plays++; c.born = this.fateCount || 0; p.bets.push(c); p.betTurn = this.turnNo; const s = this.stat(c.key); s.played++; s.net -= cost * this.rules.rate; this.log(`${p.name} plays ${c.name}`); return true; }
  async flipFate0(d) { const n0 = this.fateCount || 0; await super.flipFate0(d); if ((this.fateCount || 0) === n0) return; const s = state(this); this.row.push(s === 'bull' ? 'G' : s === 'bear' ? 'R' : 'D');
    for (const p of this.players) for (const c of p.bets.splice(0)) { const P = c.pattern, age = this.fateCount - c.born, S = this.stat(c.key);
      if (s === P.want || (P.want === 'move' && s !== 'quiet')) { this.collect(p, c.pays); S.hit++; S.net += c.pays * this.rules.rate; p.discard.push(c); this.log(`${c.name.toUpperCase()} pays ${p.name} ${this.m(c.pays)}`); }
      else if (P.stop && s === P.stop) { S.stopped++; p.discard.push(c); } else if (age >= P.within) { S.expired++; p.discard.push(c); } else p.bets.push(c); } } }
class PatternBot extends GreedyBot { score(g, p, a) { if (!(a.t === 'play' && a.c.pattern)) return super.score(g, p, a); const c = a.c, P = c.pattern, R = g.rules.rate, spend = g.costOf(p, c) * R * 0.5;
    if (g.roundsLeft() < 2 && !g.foresees(p)) return -1; /* a bet the game will not see settled */
    const n = g.foresees(p) && g.nextFate(); if (n && n.key !== 'holyroller') { const m = (n.market || 0) + (n.key === 'godcandle' ? 100 : 0), s = m > 0 ? 'bull' : m < 0 ? 'bear' : 'quiet'; if (s === P.want || (P.want === 'move' && s !== 'quiet')) return c.pays * R - spend; if (s === P.stop || P.within === 1) return -1; }
    return P.p * c.pays * R * 0.8 - spend; } }
async function run(on) { withCards(on); const R = { n: 0, rounds: 0, r4: 0, first: 0, flips: 0, back4: 0, back4n: 0, margin: 0, P: {}, held: {}, row: { n: 0, G: 0, R: 0, D: 0 }, pat: {}, anyPat: 0, len: 0 };
  for (let i = 0; i < GAMES; i++) { const players = [0, 1].map((j) => ({ name: 'AB'[j], recipe: 'shuffle', starter: null, policy: new PatternBot() })); if (i % 2) players.push(players.shift());
    const g = new PatternGame({ players, seed: SEED + i, rules: { ...RULES } }); const held = g.players.map(() => new Set()); const d0 = g.draw.bind(g); g.draw = async (p, s) => { const c = await d0(p, s); if (c && c.pattern && p.hand.includes(c)) held[p.idx].add(c.key); return c; };
    const r = await g.run(); if (!g.winner) continue; R.n++; R.rounds += r.turns; if (r.turns <= 4) R.r4++; if (g.winner.idx === g.order[0].idx) R.first++;
    for (const p of g.players) for (const c of [...p.hand, ...p.bets, ...p.discard]) if (c.pattern) held[p.idx].add(c.key);
    let last = 0; for (const x of g.T.lead) { const s = Math.sign(x.d); if (s && last && s !== last) R.flips++; if (s) last = s; }
    if (r.turns > 4) { const xs = g.T.lead.filter((x) => x.round === 4), d = xs.length ? xs[xs.length - 1].d : 0; if (d) { R.back4n++; if (Math.sign(d) !== (g.winner.idx === 0 ? 1 : -1)) R.back4++; } }
    R.margin += Math.abs(g.players[0].cash - g.players[1].cash);
    for (const p of g.players) for (const c of p.bets) g.stat(c.key).open++;
    for (const [k, s] of Object.entries(g.P)) { const t = (R.P[k] ||= { played: 0, hit: 0, stopped: 0, expired: 0, open: 0, net: 0 }); for (const f of Object.keys(t)) t[f] += s[f]; }
    for (const p of g.players) for (const k of held[p.idx]) { const h = (R.held[k] ||= { n: 0, w: 0 }); h.n++; if (p === g.winner) h.w++; }
    const row = g.row.join(''); R.len += row.length; for (const ch of row) { R.row.n++; R.row[ch]++; }
    const found = { 'Morning star (red, doji, green)': /RDG/, 'Evening star (green, doji, red)': /GDR/, 'Bullish engulfing (red then green)': /RG/, 'Bearish engulfing (green then red)': /GR/, 'Three white soldiers (three green)': /GGG/, 'Three black crows (three red)': /RRR/, 'Two green in a row': /GG/, 'Two red in a row': /RR/, 'Doji then a move': /D[GR]/ };
    let any = false; for (const [k, re] of Object.entries(found)) if (re.test(row)) { R.pat[k] = (R.pat[k] || 0) + 1; if (!/Two|Doji/.test(k)) any = true; } if (any) R.anyPat++; }
  return R; }
const pc = (a, b) => (b ? (100 * a / b).toFixed(1) + '%' : '—');
const A = await run(false); const head = (l, R) => console.log(`${l.padEnd(34)} ${(R.rounds / R.n).toFixed(2)} rounds · over by round 4 ${pc(R.r4, R.n)} · lead changes ${(R.flips / R.n).toFixed(2)} · behind after round 4 wins ${pc(R.back4, R.back4n)} · first player wins ${pc(R.first, R.n)} · margin $${(R.margin / R.n).toFixed(0)}M`);
console.log(`${GAMES} games a line, the same seeds (a share is good to about ±${(196 * Math.sqrt(0.25 / GAMES)).toFixed(1)})\n`); head('THE GAME AS IT STANDS', A);
console.log(`\nTHE ROW OF REPORTS AS CANDLES · ${(A.len / A.n).toFixed(1)} candles a game · green ${pc(A.row.G, A.row.n)} · red ${pc(A.row.R, A.row.n)} · doji ${pc(A.row.D, A.row.n)}`);
for (const [k, v] of Object.entries(A.pat).sort((a, b) => b[1] - a[1])) console.log(`  ${k.padEnd(38)} in ${pc(v, A.n)} of games`); console.log(`  at least one named pattern (not counting the last three lines' pairs)   ${pc(A.anyPat, A.n)} of games`);
if (SET !== 'none') { const B = await run(true); console.log(''); head(`WITH THE FIVE PATTERN CARDS (${SET})`, B);
  console.log('\n  card            pays    held   played   paid    stopped  ran out  unsettled   net a play   holder wins');
  for (const c of CARDS) { const s = B.P[c.key] || { played: 0, hit: 0, stopped: 0, expired: 0, open: 0, net: 0 }, h = B.held[c.key] || { n: 0, w: 0 }; console.log(`  ${c.name.padEnd(14)} $${String(c.pays * 10).padStart(3)}M  ${String(h.n).padStart(6)}  ${pc(s.played, h.n).padStart(6)}  ${pc(s.hit, s.played).padStart(6)}  ${pc(s.stopped, s.played).padStart(6)}  ${pc(s.expired, s.played).padStart(6)}  ${pc(s.open, s.played).padStart(6)}    ${('$' + (s.net / Math.max(1, s.played)).toFixed(0) + 'M').padStart(7)}      ${pc(h.w, h.n)}`); }
  const tp = Object.values(B.P).reduce((t, s) => t + s.played, 0); console.log(`  pattern cards played ${(tp / B.n).toFixed(2)} a game`); }
