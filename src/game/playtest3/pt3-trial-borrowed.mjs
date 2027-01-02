#!/usr/bin/env node
// TRIAL (2027-01-01): TWO IDEAS BORROWED FROM SHARD BUGS. Sim only; reads the engine, changes nothing.
//   answer    a Remedy in the hand may be discarded to stop a Calamity as it is played on you (it must be one that could clear that
//             Calamity; a fraud can be answered by an 'any' Remedy: Miracle Tortilla, Virgil). A Sacred Heart, if equipped, goes first.
//             pay: 0 free, 1 its printed cost. An answer is not a play: no Epiphany, no $50M from The Stimulus.
//   mulligan  once, before the first turn: shuffle the opening hand back and draw as many again.
// A row sets bot A against bot B on the same seeds, seats and who goes first alternating. "A wins" above 50% is what A's difference is worth.
// The answer and the second Virgil and Tortilla were BUILT the same day (rules.remedyAnswers, rules.twins), so this file sets both off and
// measures from the game as it stood. --part built plays the engine's own rule against that.
//   node pt3-trial-borrowed.mjs --part answer|more|choice|built|hands|mulligan|rescue|decks [--games 6000] [--seed 727000]
import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const { Game, GreedyBot, byKey, BOT_DECKS, BOT_DECKS_HARD, RECIPES } = await import(pathToFileURL(path.join(HERE, 'pt3-sim.js')).href);
const ARGV = process.argv.slice(2), arg = (k, d) => { const i = ARGV.indexOf('--' + k); return i < 0 ? d : ARGV[i + 1]; };
const GAMES = +arg('games', 6000), SEED = +arg('seed', 727000), PART = arg('part', 'answer');
const clears = (c, h) => c.clears === 'any' || (Array.isArray(c.clears) ? c.clears.includes(h.key) : h.key === c.clears);
const isAsset = (c) => c.type === 'asset';
const FIVE = { patternDeal: 5, patternKeep: ['bullflag', 'bearflag', 'morningstar', 'eveningstar', 'doji'] }; // the pattern cards there were then
const THEN = { remedyAnswers: false, twins: false, ...FIVE };
const BUILT = RECIPES.shuffle; RECIPES.shuffle = BUILT.map(([k]) => [k, 1]); // one of each, as it was
class G extends Game {
  async playCard(p, c, choice = {}) { const t = choice && choice.target;
    if (c.type !== 'hazard' || !t || t === p) return super.playCard(p, c, choice);
    t.stats.aimed = (t.stats.aimed || 0) + 1; const o = t.policy.answer;
    if (!o || t.artifacts.some((x) => x.key === 'heart')) return super.playCard(p, c, choice);
    const price = (r) => o.pay ? (r.cost || 0) * this.rules.rate : 0;
    const rem = t.hand.filter((x) => x.type === 'remedy' && clears(x, c) && t.cash >= price(x) && !(o.fraudsOnly && !c.hit)).sort((a, b) => (a.clears === 'any') - (b.clears === 'any') || a.cost - b.cost)[0];
    if (!rem) return super.playCard(p, c, choice);
    // played out through the Sacred Heart's own code, with the Remedy standing in for it
    const fake = { key: 'heart', name: rem.name }, pol = t.policy; t.artifacts.push(fake); pol.useHeart = async () => true;
    let r; try { r = await super.playCard(p, c, choice); } finally { delete pol.useHeart; }
    const at = t.artifacts.indexOf(fake); if (at >= 0) { t.artifacts.splice(at, 1); return r; }
    t.discard.splice(t.discard.indexOf(fake), 1); t.hand.splice(t.hand.indexOf(rem), 1); t.discard.push(rem); t.cash -= price(rem);
    t.stats.answers = (t.stats.answers || 0) + 1; if (c.hit) t.stats.answeredFraud = (t.stats.answeredFraud || 0) + 1; return r; }
  mulligan(p) { const n = p.hand.length; p.deck.push(...p.hand.splice(0)); this.shuffle(p.deck); this.dealing = true; for (let i = 0; i < n; i++) this.draw(p, true); this.dealing = false; p.stats.mull = 1; }
}
const affordable = (g, p, c) => isAsset(c) && g.costOf(p, c) * g.rules.rate <= p.cash;
const KEEP = { // true: throw the hand back
  'no Asset': (g, p) => !p.hand.some(isAsset), 'one Asset or none': (g, p) => p.hand.filter(isAsset).length < 2, 'two Assets or fewer': (g, p) => p.hand.filter(isAsset).length < 3,
  'always': () => true };
const bot = (o = {}) => { const b = new GreedyBot(); b.answer = o.answer || null; b.mull = o.mull || null; return b; };
const extra = (n) => n ? { shuffle: [...RECIPES.shuffle.map(([k, m]) => [k, m + (['gato', 'tortilla'].includes(k) ? n : 0)])] } : null;
async function match(A, B, { deckA = 'shuffle', deckB = 'shuffle', more = 0 } = {}) {
  const R = { n: 0, a: 0, first: 0, rounds: 0, aimed: 0, ans: 0, fraud: 0, back: 0, backN: 0, mull: [0, 0], trader: {}, opens: {}, games: GAMES, swing: 0, lead: 0 };
  const keep = RECIPES.shuffle; if (more) RECIPES.shuffle = extra(more).shuffle;
  try { for (let i = 0; i < GAMES; i++) {
    const players = [[A, 'A', deckA], [B, 'B', deckB]].map(([o, name, d]) => ({ name, recipe: d.keys ? 'custom' : d, ...(d.keys ? { deck: d.keys } : {}), starter: null, policy: bot(o) })); if (i % 2) players.push(players.shift());
    const g = new G({ players, seed: SEED + i, rules: more ? { remedyAnswers: false, ...FIVE } : THEN }); let seen = 0, half = null, up = null;
    for (const p of g.players) { const m = p.policy.mull; if (m && m(g, p)) { g.mulligan(p); R.mull[p.name === 'A' ? 0 : 1]++; } p.open0 = p.hand.filter(isAsset).length; p.openBuy = p.hand.filter((c) => affordable(g, p, c)).length; }
    const firstP = g.players[0];
    g.hooks = { onAction: () => { if (g.turnNo === seen) return; seen = g.turnNo; const [x, y] = g.players, d = g.netWorth(x) - g.netWorth(y), w = d > 0 ? x : d < 0 ? y : up; if (up && w !== up) R.lead++; up = w; if (seen === 5) half = w; } };
    await g.run(); const w = g.winner; if (!w) continue; R.n++; R.rounds += g.turnNo; if (w.name === 'A') R.a++; const f = (g.order && g.order[0]) || firstP; R.firstSeat = (R.firstSeat || 0) + (w === firstP);
    if (half) { R.backN++; if (half !== w) R.back++; }
    for (const p of g.players) { R.aimed += p.stats.aimed || 0; R.ans += p.stats.answers || 0; R.fraud += p.stats.answeredFraud || 0; const T = (R.trader[p.trader.key] ||= [0, 0]); T[1]++; if (p === w) T[0]++; const O = (R.opens[p.open0] ||= [0, 0]); O[1]++; if (p === w) O[0]++; }
  } } finally { RECIPES.shuffle = keep; }
  return R; }
const pc = (a, b) => (100 * a / b).toFixed(1);
const line = (label, R) => { const tr = Object.values(R.trader).filter((t) => t[1] > 200).map(([w, n]) => 100 * w / n);
  console.log(`${label.padEnd(46)} A wins ${pc(R.a, R.n)}% (±${(50 / Math.sqrt(R.n)).toFixed(1)}) · rounds ${(R.rounds / R.n).toFixed(2)} · Calamities aimed ${(R.aimed / R.n).toFixed(2)} · answered ${(R.ans / R.n).toFixed(2)} (frauds ${(R.fraud / R.n).toFixed(2)}) · mulligans ${pc(R.mull[0], R.n)}/${pc(R.mull[1], R.n)}% · behind at 5 yet wins ${pc(R.back, R.backN)}% · lead changes ${(R.lead / R.n).toFixed(2)} · Traders ${Math.min(...tr).toFixed(0)}-${Math.max(...tr).toFixed(0)}%`); };
const free = { answer: { pay: 0 } }, paid = { answer: { pay: 1 } };
if (PART === 'answer') { line('today', await match({}, {}));
  line('both answer, free', await match(free, free)); line('both answer, at the card’s cost', await match(paid, paid));
  line('A answers free, B never', await match(free, {})); line('A answers at cost, B never', await match(paid, {})); }
if (PART === 'more') { for (const n of [1, 2]) { line(`+${n} Virgil, +${n} Tortilla · no answers`, await match({}, {}, { more: n })); line(`+${n} each · both answer, free`, await match(free, free, { more: n })); line(`+${n} each · A answers free, B never`, await match(free, {}, { more: n })); } }
if (PART === 'hands') { const R = await match({}, {}); line('today', R); for (const [k, [w, n]] of Object.entries(R.opens)) console.log(`  opens with ${k} Assets: ${pc(n, 2 * R.n)}% of hands · wins ${pc(w, n)}%`); }
if (PART === 'mulligan') { for (const [k, f] of Object.entries(KEEP)) { line(`A mulligans on: ${k}`, await match({ mull: f }, {})); } for (const k of ['no Asset', 'one Asset or none']) { const R = await match({ mull: KEEP[k] }, { mull: KEEP[k] }); line(`both mulligan on: ${k}`, R); } }
if (PART === 'decks') { const D = { ...BOT_DECKS, ...Object.fromEntries(Object.entries(BOT_DECKS_HARD).map(([k, d]) => [k + '-hard', d])) };
  for (const [k, d] of Object.entries(D)) { const n = d.keys.filter((x) => byKey[x].type === 'remedy').length, h = d.keys.filter((x) => byKey[x].type === 'hazard').length; let out = `${d.name.padEnd(20)} Remedies ${n} · Calamities ${h} ·`;
    const foes = Object.entries(D).filter(([j]) => j !== k && j.endsWith('-hard') === k.endsWith('-hard'));
    for (const [lab, o] of [['today', {}], ['free', free], ['at cost', paid]]) { let a = 0, m = 0, an = 0; for (const [, e] of foes) { const R = await match(o, o, { deckA: d, deckB: e }); a += R.a; m += R.n; an += R.ans; } out += ` ${lab} ${pc(a, m)}%${an ? ` (${(an / m).toFixed(2)} answers)` : ''}`; }
    console.log(out); } }
if (PART === 'built') { for (const [lab, rules, recipe] of [['as it stood', THEN, RECIPES.shuffle], ['as built', FIVE, BUILT]]) { RECIPES.shuffle = recipe; let n = 0, r = 0, first = 0, ans = 0, aim = 0, cards = ''; const T = {};
  for (let i = 0; i < GAMES; i++) { const g = new Game({ players: [{ name: 'A', recipe: 'shuffle', starter: null, policy: new GreedyBot() }, { name: 'B', recipe: 'shuffle', starter: 'bot', policy: new GreedyBot() }], seed: SEED + i, rules }); cards ||= g.players.map((p) => p.deck.length + p.hand.length).join('/');
    g.hooks = { onAction: (p, a) => { if (a.t === 'play' && a.c.type === 'hazard') aim++; } }; const f0 = g.players.slice(); await g.run(); if (!g.winner) continue; n++; r += g.turnNo; for (const p of g.players) ans += p.stats.answers || 0; const k = f0[0].trader.key; (T[k] ||= [0, 0])[1]++; if (g.winner === f0[0]) { T[k][0]++; first++; } }
  console.log(`${lab.padEnd(12)} decks ${cards} · rounds ${(r / n).toFixed(2)} · Calamities ${(aim / n).toFixed(2)} · answered ${(ans / n).toFixed(2)} · Traders v The Octobot ${pc(first, n)}% · ` + Object.entries(T).map(([k, [w, m]]) => `${byKey[k].name} ${pc(w, m)}`).join(', ')); } }
// Is answering a decision? One bot answers everything it can, the other keeps its Remedies for frauds (which nothing can clear later).
if (PART === 'choice') { const fr = { answer: { pay: 0, fraudsOnly: true } }; line('A answers all, B frauds only', await match(free, fr)); line('A answers frauds only, B never', await match(fr, {})); }
// The mulligan, read only on the hands it is for: player A is dealt no Asset (or one, or none), and keeps or redraws, on the same seeds.
if (PART === 'rescue') { for (const k of ['no Asset', 'one Asset or none']) for (const redraw of [false, true]) { let n = 0, w = 0, as = 0;
  for (let i = 0; n < GAMES; i++) { const pl = ['A', 'B'].map((name) => ({ name, recipe: 'shuffle', starter: null, policy: bot() })); if (i % 2) pl.reverse(); const g = new G({ players: pl, seed: SEED + i, rules: THEN }), p = g.players.find((q) => q.name === 'A');
    if (!KEEP[k](g, p)) continue; if (redraw) g.mulligan(p); as += p.hand.filter(isAsset).length; await g.run(); if (!g.winner) continue; n++; if (g.winner === p) w++; }
  console.log(`dealt ${k}, ${redraw ? 'redraws' : 'keeps  '}: wins ${pc(w, n)}% (±${(50 / Math.sqrt(n)).toFixed(1)}) · Assets in the hand ${(as / n).toFixed(2)}`); } }
