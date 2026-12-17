// DOES IT GET OLD? (2026-12-17; Michelle: "can you do a sim that determines if the game gets 'old' or redundant after so many plays?")
// A simulation cannot measure fun, so this measures what goes stale in a game that is played many times: how alike the games are, whether
// one way of playing beats the rest (a solved game), whether the decisions are real ones, whether a game can turn round, and how much of the
// set a player meets. The General shuffle, the eight Traders, bot against bot.
//   node pt3-trial-replay.mjs --part self --games 2000      the shape of the games
//   node pt3-trial-replay.mjs --part styles --games 1200    one way of playing against the standard bot
import * as m from './pt3-sim.js';
const A = Object.fromEntries(process.argv.slice(2).map((a, i, r) => a.startsWith('--') ? [a.slice(2), r[i + 1]] : []).filter((x) => x.length));
const N = +(A.games || 1500), PART = A.part || 'self';
const R = m.ROSTER.shuffle, pct = (a, b) => (b ? (100 * a / b).toFixed(1) + '%' : '-'), mean = (x) => x.reduce((s, v) => s + v, 0) / (x.length || 1);
const sd = (x) => { const u = mean(x); return Math.sqrt(mean(x.map((v) => (v - u) ** 2))); }, q = (x, f) => { const y = [...x].sort((a, b) => a - b); return y[Math.floor(f * (y.length - 1))]; };
// A STYLE: the standard bot with some kinds of action taken away from it
const risk = (c) => m.ASSET_RISK && m.ASSET_RISK[c.key];
const STYLES = {
  // Not "buys only Safe Assets": that one won 5.8%, but because a deck holds 7 Safe Assets of 20 it starved for buys, not because Safe Assets are poor.
  // A bot that LEANS to a kind (buys one of it whenever it can) wins 48.4% (Safe), 49.9% (Growth), 49.3% (Speculative): each kind is a way to win.
  nofavor: { say: 'never asks Our Lady', drop: (g, a) => a.t === 'hail' || a.t === 'lastprayer' },
  nograce: { say: 'plays no Graces (no candles from cards)', drop: (g, a) => a.t === 'play' && a.c.type === 'grace' },
  peace: { say: 'plays no Calamities', drop: (g, a) => a.t === 'play' && a.c.type === 'hazard' },
  norelic: { say: 'plays no Relics', drop: (g, a) => a.t === 'play' && a.c.type === 'artifact' },
  nomachine: { say: 'never uses the vending machine', drop: (g, a) => a.t === 'pull' },
};
class Styled extends m.GreedyBot { constructor(drop) { super(); this.drop = drop; }
  main(g, p) { const L = g.legalActions.bind(g); g.legalActions = (q) => { const X = L(q); const Y = X.filter((a) => !this.drop(g, a)); return Y.length ? Y : X.filter((a) => a.t === 'pass'); }; try { return super.main(g, p); } finally { g.legalActions = L; } } }
// the standard bot, noting how close its choices are
class Watch extends m.GreedyBot { main(g, p) { const X = g.legalActions(p).filter((a) => a.t !== 'pass' && !this.holdsFor(g, p, a)); const s = X.map((a) => this.score(g, p, a)).sort((a, b) => b - a);
    if (s.length >= 2 && s[0] > 0) { DEC.n++; if (s[1] >= s[0] * 0.85) DEC.close++; } if (s.length) DEC.opts.push(X.length); return super.main(g, p); } }
const DEC = { n: 0, close: 0, opts: [] };
async function game(i, pa, pb) { const players = [{ name: 'A', recipe: 'shuffle', starter: R[i % 8], policy: pa }, { name: 'B', recipe: 'shuffle', starter: R[(i * 3 + 1) % 8], policy: pb }]; if (i % 2) players.push(players.shift());
  const g = new m.Game({ players, seed: 9000 + i }); const P = g.players.find((x) => x.name === 'A'), Q = g.players.find((x) => x.name === 'B');
  const seen = new Set(), played = { A: new Set(), B: new Set() }, leaders = [];
  const draw = g.draw.bind(g); g.draw = async (p, s) => { const n = p.hand.length; const r = await draw(p, s); if (p === P) for (const c of p.hand.slice(n)) seen.add(c.key); return r; };
  for (const c of P.hand) seen.add(c.key);
  const act = g.act.bind(g); g.act = async (p, a) => { const r = await act(p, a); if (r !== false && a && a.t === 'play') played[p.name].add(a.c.key); return r; };
  const turn = g.turn.bind(g); g.turn = async (p) => { await turn(p); if (p === g.order[g.order.length - 1]) leaders.push(P.cash > Q.cash ? 'A' : Q.cash > P.cash ? 'B' : '='); };
  const r = await g.run(); return { g, r, P, Q, seen, played, leaders, w: g.winner ? g.winner.name : null }; }

if (PART === 'self') {
  const rounds = [], margins = [], changes = [], seenN = [], sets = [], union = new Set(), cover = []; let comeback3 = 0, comebackHalf = 0, n = 0, wins = { A: 0, B: 0 };
  const lift = {};
  for (let i = 0; i < N; i++) { const x = await game(i, new Watch(), new Watch()); if (!x.w) continue; n++; wins[x.w]++;
    rounds.push(x.r.turns); margins.push(Math.abs(x.P.cash - x.Q.cash));
    let ch = 0; const L = x.leaders.filter((l) => l !== '='); for (let k = 1; k < L.length; k++) if (L[k] !== L[k - 1]) ch++; changes.push(ch);
    const at = (k) => x.leaders[Math.min(k, x.leaders.length) - 1]; const lose = x.w === 'A' ? 'B' : 'A';
    if (x.leaders.length >= 3 && at(3) === lose) comeback3++; if (at(Math.ceil(x.leaders.length / 2)) === lose) comebackHalf++;
    seenN.push(x.seen.size); for (const k of x.seen) union.add(k); if (i < 60) cover.push(union.size);
    sets.push(x.played[x.w]); for (const k of x.played[x.w]) (lift[k] ||= { w: 0, l: 0 }).w++; for (const k of x.played[lose]) (lift[k] ||= { w: 0, l: 0 }).l++; }
  let sim = 0, pairs = 0; for (let k = 0; k < 4000; k++) { const a = sets[Math.floor(Math.random() * sets.length)], b = sets[Math.floor(Math.random() * sets.length)]; if (a === b) continue; const inter = [...a].filter((x) => b.has(x)).length, uni = new Set([...a, ...b]).size; if (uni) { sim += inter / uni; pairs++; } }
  const set = m.RECIPES.shuffle.length;
  console.log(`THE SHAPE OF ${n} GAMES (General shuffle, standard bot against itself)`);
  console.log(`  length: ${mean(rounds).toFixed(1)} rounds on average (sd ${sd(rounds).toFixed(1)}); 10% of games end by round ${q(rounds, .1)}, 10% go past round ${q(rounds, .9)}; shortest ${Math.min(...rounds)}, longest ${Math.max(...rounds)}`);
  console.log(`  the lead changes hands ${mean(changes).toFixed(2)} times a game; ${pct(changes.filter((c) => c === 0).length, n)} of games are led start to finish by one player`);
  console.log(`  comebacks: the player behind after round 3 wins ${pct(comeback3, n)}; the player behind at the halfway round wins ${pct(comebackHalf, n)}`);
  console.log(`  final margin: median $${q(margins, .5)}M; ${pct(margins.filter((x) => x <= 150).length, n)} of games are won by $150M or less`);
  console.log(`  how alike two games are: the winners of two games share ${(100 * sim / pairs).toFixed(0)}% of the cards they played (Jaccard similarity, ${pairs} pairs)`);
  console.log(`  decisions: ${mean(DEC.opts).toFixed(1)} things it could do at each choice; at ${pct(DEC.close, DEC.n)} of choices the second-best was within 15% of the best (a real choice)`);
  console.log(`  the set: a player meets ${mean(seenN).toFixed(0)} of ${set} cards in a game; after 5 games ${cover[4]} different ones, after 10 ${cover[9]}, after 20 ${cover[19]}, after 60 ${cover[59]} (of ${new Set(m.RECIPES.shuffle.map(([k]) => k)).size} cards in the set; the Market Reports are not drawn, so a player can draw ${cover[59]} at most)`);
  const L2 = Object.entries(lift).filter(([, v]) => v.w + v.l >= n * 0.08).map(([k, v]) => [m.byKey[k].name, v.w / Math.max(1, v.l)]).sort((a, b) => b[1] - a[1]);
  console.log(`  cards most played by winners rather than losers: ${L2.slice(0, 6).map(([nm, r]) => `${nm} ${r.toFixed(2)}x`).join(' · ')}`);
  console.log(`  cards least so: ${L2.slice(-6).reverse().map(([nm, r]) => `${nm} ${r.toFixed(2)}x`).join(' · ')}`);
}
if (PART === 'styles') {
  console.log(`ONE WAY OF PLAYING AGAINST THE STANDARD BOT (${N} games each, General shuffle; 50% means it is as good a way as the standard one)`);
  const rnd = async () => { let w = 0, n = 0; for (let i = 0; i < N; i++) { const x = await game(i, new m.RandomBot(m.makeRng(77 + i)), new m.GreedyBot()); if (!x.w) continue; n++; if (x.w === 'A') w++; } return pct(w, n); };
  console.log(`  random legal moves: ${await rnd()}  (how much skill matters: far under 50% means choices count)`);
  for (const [k, s] of Object.entries(STYLES)) { let w = 0, n = 0; for (let i = 0; i < N; i++) { const x = await game(i, new Styled(s.drop), new m.GreedyBot()); if (!x.w) continue; n++; if (x.w === 'A') w++; } console.log(`  ${s.say}: ${pct(w, n)}`); }
}
