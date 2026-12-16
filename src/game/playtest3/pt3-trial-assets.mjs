#!/usr/bin/env node
// TRIAL (2026-12-15): RISK AND REWARD among the Assets. Sim only; reads the engine, changes nothing.
// Michelle, playing: "It doesn't really make sense that 'Blue Chip' costs 60M if its valuation is 250M. I wonder if i shouldn't
// restructure some of these asset cards." Then: "Let's match risk and profit potential." The safest Assets should pay least, the
// riskiest most; Blue Chip, safe and the best card in the set, is the plainest case of the opposite.
// For every Asset a bot buys: what it made (the sale, the die's offer included, plus income while held, less what it cost), whether it
// was lost without a sale (Rug Pull, Tech Wreck, a bear market's liquidation, The Wheel's skull...), and how much its result swings
// (the spread of the profit: its risk). Assets still held when the game ends are counted apart. Laid over the cards in memory:
//   now  the cards as built
//   P1   the draft: safe Assets (protected) pay least, growth Assets more, speculative most; see DRAFT below
//   node pt3-trial-assets.mjs [--games 20000] [--seed 1] [--only now,P1]
// Two bots, the starter decks (Devotion against Degen, a Trader of each deck's four at random) and the General shuffle in turn, seats
// swapped each game, the same seeds on every line.
import { Game, GreedyBot, ROSTER, RULES, byKey, makeRng } from './pt3-sim.js';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const GAMES = +arg('games', 20000), SEED = +arg('seed', 1), ONLY = arg('only', 'now,P1').split(','), R = RULES.rate, TABLE = arg('table', 'mix'); // --table gvo: the game as played since 2026-12-14, the General shuffle, each of the eight against The Octobot
// In $M: cost and target (the number at the top right). Other fields as the engine names them.
const DRAFT = {
  // SAFE: protected or steady; about +$80M to +$95M a purchase
  bluechip: { cost: 80, pros: 150, bearProof: true }, realestate: { cost: 60, pros: 120 }, goldbar: { cost: 40, pros: 80 },
  stablecoin: { cost: 20, pros: 30 }, index: { cost: 30, pros: 60 },
  // GROWTH: exposed; about +$110M to +$135M
  cava: { cost: 30, pros: 75 }, mine: { cost: 40, pros: 100 },
  // SPECULATIVE: a die or a catch decides; +$150M and more, with the widest swings
  meme: { cost: 10, pros: 250, gambleOn: Number(arg('memeOn', 7)), cash: 5 }, // USUALLY LOSE (Michelle: "Usually Meme Coin is going to lose money as are all the speculative assets"): moons on an 8 only; the safe sale is a loss // Michelle: "the Meme Coin could be even cheaper so that there's more upside"; cash: the safe sale
  racehorse: { pros: 350, gambleOn: 6, cash: 10 }, oil: { pros: 225, gambleOn: 5, cash: 10, bust: 10 }, perp: { pros: 100 }, junk: { pros: 50, junk: 2 },
  // (Meme Coin and Racehorse: Michelle, "Racehorse and Meme Coin might have payoffs that are too large" at $400M on 6+ and $600M on 7-8:
  // better odds and smaller prizes instead)
};
const ORIG = Object.fromEntries(Object.keys(byKey).map((k) => [k, { cost: byKey[k].cost, pros: byKey[k].pros, bearProof: byKey[k].bearProof, gambleOn: byKey[k].gambleOn, cash: byKey[k].cash, bust: byKey[k].bust, junk: byKey[k].junk }]));
function apply(t) { for (const [k, o] of Object.entries(ORIG)) Object.assign(byKey[k], o); if (!t) return;
  for (const [k, v] of Object.entries(t)) { const d = byKey[k]; if (v.cost != null) d.cost = v.cost / R; if (v.pros != null) d.pros = v.pros; if (v.bearProof != null) d.bearProof = v.bearProof; if (v.gambleOn != null) d.gambleOn = v.gambleOn; if (v.cash != null) d.cash = v.cash / R; if (v.bust != null) d.bust = v.bust; if (v.junk != null) d.junk = v.junk; } }
let ST = {};
const rec = (k) => (ST[k] ||= { n: 0, sold: 0, lost: 0, held: 0, sum: 0, sq: 0, neg: 0 });
class AGame extends Game {
  async playCard(p, c, choice = {}) { const asset = c.type === 'asset', before = p.cash; const ok = await super.playCard(p, c, choice);
    if (ok && asset && p.invest.includes(c)) { c._paid = before - p.cash; c._born = this.turnNo; rec(c.key).n++; } return ok; }
  async sell(p, a, wantPros) { const held = p.invest.includes(a), before = p.cash; const ok = await super.sell(p, a, wantPros);
    if (held && !p.invest.includes(a) && a._paid != null) { const inc = (a.income || 0) * R * Math.max(0, this.turnNo - a._born); const net = p.cash - before + inc - a._paid; const s = rec(a.key); s.sold++; s.sum += net; s.sq += net * net; if (net < 0) s.neg++; a._done = true; } return ok; }
}
const pct = (a, b) => (b ? (100 * a / b).toFixed(1) + '%' : '-');
for (const name of ONLY) { apply(name === 'P1' ? DRAFT : null); ST = {};
  let n = 0, rounds = 0, first = 0, dev = 0, devN = 0;
  const byT = {};
  for (let i = 0; i < GAMES; i++) { const rng = makeRng(SEED * 7919 + i), gvo = TABLE === 'gvo', shuffle = gvo || i % 3 === 2;
    const recs = shuffle ? ['shuffle', 'shuffle'] : (i >> 1) % 2 ? ['degen', 'devotion'] : ['devotion', 'degen'];
    const a = gvo ? ROSTER.shuffle[i % 8] : shuffle ? ROSTER.shuffle[Math.floor(rng() * 8)] : ROSTER[recs[0]][Math.floor(rng() * 4)]; let b = gvo ? ROSTER.house : shuffle ? ROSTER.shuffle[Math.floor(rng() * 8)] : ROSTER[recs[1]][Math.floor(rng() * 4)]; if (!gvo && shuffle && b === a) b = ROSTER.shuffle[(ROSTER.shuffle.indexOf(a) + 1) % 8];
    const players = [{ name: 'GREEDY A', recipe: recs[0], starter: a, policy: new GreedyBot() }, { name: 'GREEDY B', recipe: recs[1], starter: b, policy: new GreedyBot() }]; if (i % 2) players.push(players.shift());
    const g = new AGame({ players, seed: SEED + i }), r = await g.run(); if (!r.winner) continue; n++; rounds += r.turns; if (g.winner === g.order[0]) first++;
    if (!shuffle) { devN++; if (g.winner.recipe === 'devotion') dev++; }
    if (gvo) { const t = (byT[a] ||= { n: 0, w: 0 }); t.n++; if (g.winner.name === 'GREEDY A') t.w++; }
    for (const p of g.players) for (const c of [...p.invest, ...p.discard, ...p.deck, ...p.hand]) if (c.type === 'asset' && c._paid != null && !c._done) { const s = rec(c.key); if (p.invest.includes(c)) s.held++; else { s.lost++; const net = -c._paid + (c.income || 0) * R * Math.max(0, g.turnNo - c._born); s.sum += net; s.sq += net * net; if (net < 0) s.neg++; } c._done = true; } }
  console.log(`\n${name}: ${n} games · rounds ${(rounds / n).toFixed(2)} · first player ${pct(first, n)} · Devotion ${pct(dev, devN)} (starter decks)`);
  if (TABLE === 'gvo') console.log('  each Trader\'s win rate against The Octobot: ' + ROSTER.shuffle.map((k) => `${byKey[k].name.replace(/^The /, '')} ${pct(byT[k].w, byT[k].n)}`).join(' · '));
  console.log('  Asset              cost  target | bought/game  profit when done   spread   lost   still held at the end   lost money');
  const rows = Object.entries(ST).map(([k, s]) => { const done = s.sold + s.lost, mean = done ? s.sum / done : 0, sd = done ? Math.sqrt(Math.max(0, s.sq / done - mean * mean)) : 0; return { k, s, done, mean, sd }; }).sort((x, y) => x.mean - y.mean);
  for (const { k, s, done, mean, sd } of rows) console.log(`  ${byKey[k].name.padEnd(18)} ${('$' + byKey[k].cost * R).padStart(5)} ${('$' + byKey[k].pros).padStart(6)} | ${(s.n / n).toFixed(2).padStart(8)}     ${(mean >= 0 ? '+' : '') + Math.round(mean)}M`.padEnd(70) + `${('±' + Math.round(sd)).padStart(6)}   ${pct(s.lost, done).padStart(6)}   ${pct(s.held, s.n).padStart(6)}                ${pct(s.neg, done).padStart(6)}`); }
apply(null);
