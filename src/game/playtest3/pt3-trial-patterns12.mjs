#!/usr/bin/env node
// TRIAL (2027-01-01): A DOZEN PATTERN CARDS. Michelle: "assess if it would be beneficial to add additional candle pattern cards? I currently
// only have 5, but i'd like to have about a dozen or so." Sim only; reads the engine, changes nothing. General shuffle, two bots.
//   --set none|five|ten|twelve     no pattern cards · the five built · the five, two of each (more of the same) · the five and the seven below
//   --set nine     the five and Spinning Top, Bullish Engulfing, Hammer, Shooting Star
//   --set ladder   all twelve, with Soldiers and Crows played on the FIRST candle and paying for each of the next two of its colour; Bearish
//                  Engulfing takes $50M for its player instead of for the bank
//   --set six      the same twelve, but each General shuffle is dealt six of them, drawn by the seed
//   --part cards (default) | deck   deck: a built deck that leans on pattern cards, against BOT's Standard decks and the Devotion starter
import { Game, GreedyBot, RECIPES, byKey, ROSTER, BOT_DECKS, makeRng } from './pt3-sim.js';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const GAMES = +arg('games', 10000), SEED = +arg('seed', 990000), SET = arg('set', 'five'), PART = arg('part', 'cards');
const FIVE = ['bullflag', 'bearflag', 'morningstar', 'eveningstar', 'doji'];
// need: what the chart's last candles must be, this round's included. bet: as the five. now: it happens at once.
const SEVEN = [
  { key: 'soldiers', name: 'Three White Soldiers', need: /GG$/, pays: 175, pattern: { when: 'G', want: 'G', stop: 'R', within: 1, odds: 0.39 } }, // a third green
  { key: 'crows', name: 'Three Black Crows', need: /RR$/, pays: 225, pattern: { when: 'R', want: 'R', stop: 'G', within: 1, odds: 0.285 } }, // a third red
  { key: 'spinningtop', name: 'Spinning Top', need: /[GR]$/, pays: 250, pattern: { when: '*', want: 'D', stop: null, within: 1, odds: 0.24 } }, // a doji next
  { key: 'bullengulf', name: 'Bullish Engulfing', need: /RG$/, now: 'collect', n: 60, pattern: { when: 'G' } }, // green straight after red: collect
  { key: 'bearengulf', name: 'Bearish Engulfing', need: /GR$/, now: 'rival', n: 50, pattern: { when: 'R' } }, // red straight after green: the rival pays the bank
  { key: 'hammer', name: 'Hammer', need: /R$/, now: 'mynext', n: 75, pattern: { when: 'R' } }, // on red: your next Asset sale pays more
  { key: 'shootingstar', name: 'Shooting Star', need: /G$/, now: 'theirnext', n: 75, pattern: { when: 'G' } }, // on green: the rival's next Asset sale pays less
].map((c) => ({ ...c, type: 'event', played: true, free: true, cost: 2, text: '' }));
const LAD = SET === 'ladder' || SET === 'six';
if (LAD) { Object.assign(SEVEN[0], { need: /G$/, pays: 100, ladder: true, pattern: { when: 'G', want: 'G', stop: 'R', within: 2, odds: 0.62 } }); Object.assign(SEVEN[1], { need: /R$/, pays: 125, ladder: true, pattern: { when: 'R', want: 'R', stop: 'G', within: 2, odds: 0.48 } }); SEVEN[4].now = 'take'; SEVEN[4].n = 40; }
const ALL = [...FIVE, ...SEVEN.map((c) => c.key)];
// BUILT the same day (designs.js, rules.patternDeal), from the ladder and six rows. This file keeps its own drafts of the seven, laid over the built ones.
for (const c of SEVEN) byKey[c.key] = c; const base = RECIPES.shuffle.filter(([k]) => !ALL.includes(k));
RECIPES.shuffle = [...base, ...(SET === 'none' ? [] : FIVE.map((k) => [k, SET === 'ten' ? 2 : 1])), ...(SET === 'twelve' || LAD ? SEVEN.map((c) => [c.key, 1]) : SET === 'nine' ? SEVEN.filter((c) => ['spinningtop', 'bullengulf', 'hammer', 'shootingstar'].includes(c.key)).map((c) => [c.key, 1]) : [])]; const FULL = RECIPES.shuffle;
const pickSix = (seed) => { const r = makeRng(seed * 131 + 7), a = [...ALL]; while (a.length > 6) a.splice(Math.floor(r() * a.length), 1); RECIPES.shuffle = FULL.filter(([k]) => !ALL.includes(k) || a.includes(k)); };
class G extends Game {
  settleBets(col) { for (const p of this.players) for (const b of p.seeds.filter((x) => x.ladder)) { const P = b.pattern, age = this.fateCount - b.born; if (col === P.want) { this.collect(p, b.pays / this.rules.rate); } if (col === P.stop || age >= P.within) { p.seeds.splice(p.seeds.indexOf(b), 1); p.discard.push(b); } }
    const keep = this.players.map((p) => p.seeds.filter((x) => x.ladder)); this.players.forEach((p) => { p.seeds = p.seeds.filter((x) => !x.ladder); }); super.settleBets(col); this.players.forEach((p, i) => p.seeds.push(...keep[i])); }
  patternOpen(c) { const now = this.chart[this.chart.length - 1]; if (!c.need) return super.patternOpen(c); return !!now && !!this.fateNow && this.fateNow.card && this.fateNow.card.key === now.key && c.need.test(this.chart.map((x) => x.col).join('')); }
  async playCard(p, c, ch = {}) { if (!c.now) return super.playCard(p, c, ch); if (!this.patternOpen(c)) return false; const r = this.rivals(p)[0];
    p.cash -= this.costOf(p, c) * this.rules.rate; p.hand.splice(p.hand.indexOf(c), 1); p.discard.push(c); p.stats.plays++; p.betTurn = this.turnNo;
    if (c.now === 'collect') this.collect(p, c.n / this.rules.rate); if (c.now === 'take') { const m = Math.min(r.cash, c.n); r.cash -= m; p.cash += m; } if (c.now === 'rival') r.cash -= Math.min(r.cash, c.n); if (c.now === 'mynext') p.wheelNext = (p.wheelNext || 0) + c.n; if (c.now === 'theirnext') r.wheelNext = (r.wheelNext || 0) - c.n; return true; } }
class B extends GreedyBot { score(g, p, a) { const c = a.c; if (!(a.t === 'play' && c && c.now)) return super.score(g, p, a); const spend = g.costOf(p, c) * g.rules.rate * 0.5, r = g.rivals(p)[0];
    if (c.now === 'take') return 2 * Math.min(r.cash, c.n) - spend; if (c.now === 'rival') return Math.min(r.cash, c.n) - spend; if (c.now === 'mynext') return p.invest.length || p.hand.some((x) => x.type === 'asset') ? c.n * 0.8 - spend : -1; if (c.now === 'theirnext') return r.invest.length ? c.n * 0.8 - spend : -1; return c.n - spend; } }
const pc = (a, b) => (b ? (100 * a / b).toFixed(1) : '–') + '%';
if (PART === 'deck') { // from Steady Income: pattern cards in place of what it leans on least, k at a time
  const out = ['stoploss', 'limit', 'rug', 'short', 'trap', 'skull', 'catedral', 'ofrenda', 'taxman', 'stoploss', 'limit', 'ofrenda'], pats = [...FIVE, ...(SET === 'twelve' ? SEVEN.map((c) => c.key) : [])];
  for (const k of SET === 'twelve' ? [0, 5, 7, 12] : [0, 5, 10]) { const d = [...BOT_DECKS.income.keys], add = k === 7 ? SEVEN.map((c) => c.key) : Array.from({ length: k }, (_, i) => pats[i % pats.length]); add.forEach((x, i) => { d[d.indexOf(out[i])] = x; });
    let w = 0, n = 0, pl = 0; const F = [{ deck: BOT_DECKS.longshots.keys }, { deck: BOT_DECKS.raider.keys }, { recipe: 'devotion' }], T = ROSTER.custom;
    for (let i = 0; i < GAMES; i++) { const a = i % 8, b = (a + 1 + Math.floor(i / 8) % 7) % 8, P = [{ name: 'A', deck: d, starter: T[a], policy: new B() }, { name: 'B', ...F[i % 3], starter: T[b], policy: new B() }]; if (Math.floor(i / 56) % 2) P.reverse();
      const g = new G({ players: P, seed: SEED + i }); g.hooks = { onAction: (p, x, _b, ok) => { if (x.t === 'play' && x.c.pattern && ok !== false && p.name === 'A') pl++; } }; await g.run(); if (!g.winner) continue; n++; if (g.winner.name === 'A') w++; }
    console.log(`${SET}: Steady Income with ${k}${k === 7 ? ' (the seven)' : ''} pattern cards wins ${pc(w, n)} · ${(pl / n).toFixed(2)} played a game`); }
} else {
  const R = { n: 0, r: 0, first: 0, lead: 0, back: 0, bn: 0, plays: 0, assets: 0, stuck: 0, turns: 0, touch: 0, cards: 0 }, H = {}, T = {};
  for (let i = 0; i < GAMES; i++) { const pl = [0, 1].map((j) => ({ name: 'AB'[j], recipe: 'shuffle', starter: null, policy: new B() })); if (i % 2) pl.reverse(); if (SET === 'six') pickSix(SEED + i); const g = new G({ players: pl, seed: SEED + i, rules: { patternDeal: null } }), held = g.players.map(() => new Map()); R.cards += g.players[0].deck.length + 5;
    const look = () => g.players.forEach((p, j) => p.hand.forEach((c) => { if (c.pattern && !held[j].has(c.key)) held[j].set(c.key, 0); })); look(); let seen = 0, up = null, half = null;
    g.hooks = { onDraw: look, onAction: (p, a, _b, ok) => { look(); if (a.t === 'play' && ok !== false) { if (a.c.pattern) { held[p.idx].set(a.c.key, 1); R.plays++; if (a.c.now === 'rival' || a.c.now === 'take' || a.c.now === 'theirnext') R.touch++; } if (a.c.type === 'asset') R.assets++; }
      if (g.turnNo !== seen) { seen = g.turnNo; const d = g.netWorth(g.players[0]) - g.netWorth(g.players[1]), w = d > 0 ? g.players[0] : d < 0 ? g.players[1] : up; if (up && w !== up) R.lead++; up = w; if (seen === 5) half = w; } } };
    const f = g.players; await g.run(); look(); const w = g.winner; if (!w) continue; R.n++; R.r += g.turnNo; if (g.order && g.order[0] === w) R.first++; if (half) { R.bn++; if (half !== w) R.back++; }
    f.forEach((p, j) => { R.stuck += p.hand.filter((c) => c.pattern).length; const t = T[p.trader.key] ??= [0, 0]; t[1]++; if (p === w) t[0]++; for (const [k, v] of held[j]) { const h = H[k] ??= [0, 0, 0]; h[0]++; h[1] += v; if (p === w) h[2]++; } }); }
  const tr = Object.values(T).filter((t) => t[1] > 300).map(([a, b]) => 100 * a / b);
  console.log(`${SET.padEnd(7)} decks of ${(R.cards / GAMES).toFixed(0)} · rounds ${(R.r / R.n).toFixed(2)} · lead changes ${(R.lead / R.n).toFixed(2)} · behind at 5 yet wins ${pc(R.back, R.bn)} · pattern plays a player ${(R.plays / 2 / R.n).toFixed(2)} (at the rival ${(R.touch / 2 / R.n).toFixed(2)}) · left in hand ${(R.stuck / 2 / R.n).toFixed(2)} · Assets bought ${(R.assets / 2 / R.n).toFixed(2)} · Traders ${Math.min(...tr).toFixed(0)}-${Math.max(...tr).toFixed(0)}%`);
  for (const [k, [n, p, w]] of Object.entries(H)) console.log(`   ${byKey[k].name.padEnd(22)} played when held ${pc(p, n).padStart(6)} · holder wins ${pc(w, n)}`); }
