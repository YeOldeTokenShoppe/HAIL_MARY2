// THE DAY'S DICE (2026-12-19; rules.dailyDice, for the Daily Challenge). Reads the engine, changes nothing.
// 1 the deal is the seed's with or without them · 2 a seed plays the same twice · 3 a turn's dice do not depend on what was chosen before it
// (two players of one seed who choose differently: each round's own dice and each player's turn begin with the same faces) · 4, 5 the dice are fair
//   node pt3-trial-dailydice.mjs
const { Game, GreedyBot, RandomBot, RULES, makeRng } = await import('./pt3-sim.js');
const mk = (seed, daily, pol) => new Game({ players: [{ name: 'A', recipe: 'shuffle', starter: null, policy: pol() }, { name: 'B', recipe: 'shuffle', starter: null, policy: new GreedyBot() }], seed, rules: daily ? { dailyDice: true } : {} });
// 1. the deal is the seed's, with or without the day's dice
for (const seed of [11, 4242, 90001]) { const a = mk(seed, false, () => new GreedyBot()), b = mk(seed, true, () => new GreedyBot());
  const sig = (g) => JSON.stringify(g.players.map((p) => [p.trader && p.trader.key, p.hand.map((c) => c.key), p.deck.map((c) => c.key)]));
  if (sig(a) !== sig(b)) throw new Error('the deal differs'); }
// 2. same seed, same choices: the same game, twice
const r1 = await mk(77, true, () => new GreedyBot()).run(), r2 = await mk(77, true, () => new GreedyBot()).run(); if (JSON.stringify(r1) !== JSON.stringify(r2)) throw new Error('not repeatable');
// 3. the dice of a turn do not depend on what was done before it: log every die by turn, for two players who choose differently
const dice = async (pol) => { const g = mk(31337, true, pol), seen = {}; const real = g.roll.bind(g); g.roll = () => { const r = real(); (seen[g.turnNo + ':' + (g.active ? g.active.idx : 'x')] ||= []).push(r); return r; }; await g.run(); return seen; };
let n = 0; const rb = makeRng(5); class Odd extends GreedyBot { main(g, p) { const A = g.legalActions(p); return rb() < 0.5 ? A[Math.floor(rb() * A.length)] : super.main(g, p); } }
const d1 = await dice(() => new GreedyBot()), d2 = await dice(() => new Odd()); let same = 0, turns = 0, differsLater = false;
for (const t of Object.keys(d1)) { if (!d2[t]) continue; turns++; const k = Math.min(d1[t].length, d2[t].length); if (JSON.stringify(d1[t].slice(0, k)) === JSON.stringify(d2[t].slice(0, k))) same++; }
console.log(`turns both games reached: ${turns} · the dice began the same in ${same} of them`);
if (same !== turns) throw new Error('a turn\'s dice depended on earlier choices');
// and without the day's dice they drift (so the option is doing something)
const dice0 = async (pol) => { const g = mk(31337, false, pol), seen = {}; const real = g.roll.bind(g); g.roll = () => { const r = real(); (seen[g.turnNo + ':' + (g.active ? g.active.idx : 'x')] ||= []).push(r); return r; }; await g.run(); return seen; };
const e1 = await dice0(() => new GreedyBot()), e2 = await dice0(() => new Odd()); let s0 = 0, t0 = 0; for (const t of Object.keys(e1)) { if (!e2[t]) continue; t0++; const k = Math.min(e1[t].length, e2[t].length); if (JSON.stringify(e1[t].slice(0, k)) === JSON.stringify(e2[t].slice(0, k))) s0++; }
console.log(`without the day's dice: the same in ${s0} of ${t0}`);
// 4. dice are fair (old mix; see 5): 40,000 rolls from the per-turn streams
const c = Array(9).fill(0); for (let seed = 1; seed <= 400; seed++) for (let turn = 1; turn <= 20; turn++) { const f = makeRng(((Math.imul((seed ^ 0x9e3779b9) | 0, 0x85ebca6b) >>> 0) + Math.imul(turn, 0x9e3779b1)) >>> 0); for (let i = 0; i < 5; i++) c[1 + Math.floor(f() * 8)]++; }
console.log('faces 1..8 of 40,000:', c.slice(1).join(' '));
// 5. the engine's own streams are fair too
{ const g = mk(5, true, () => new GreedyBot()); const c2 = Array(9).fill(0); for (let t = 1; t <= 500; t++) { g.turnNo = t; for (const who of [0, 1, 2]) { const f = g.diceFor(who); for (let i = 0; i < 6; i++) c2[1 + Math.floor(f() * 8)]++; } } console.log('diceFor, faces 1..8 of 9,000:', c2.slice(1).join(' ')); }
console.log('ok');
