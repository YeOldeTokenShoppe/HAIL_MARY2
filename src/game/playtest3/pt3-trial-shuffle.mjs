#!/usr/bin/env node
// TRIAL (2026-12-07, night): the General shuffle dealt into a deck each. Sim only; reads the engine, changes nothing.
// Michelle asked how the Traders could be made more even in the General shuffle. There every card in the set was ONE deck that both
// players drew from, and the cards Insight looks at and leaves were the rival's next draws. This plays the mode both ways on the
// same seeds, two bots with a Trader each at random (a Trader one takes is off the other's list), and counts how each Trader does,
// how long a game is, who goes first and how often a deck runs out.
//   node pt3-trial-shuffle.mjs --games 12000      one shared deck (rules.sharedDeck: true), then dealt into a deck each (the rule)
//   --seed N        (1)
//   --only shared | dealt
//   --drinks        the vending machine, dealt: one bot presses the same button all game, its rival another; each against each
//   --own           a third line, a trial and not the rule: dealt, with each Trader's own card (their companion's) in their own deck.
//                   After the deal, a Trader whose own card fell to the rival swaps it for a card of their own deck, at random.
import { Game, GreedyBot, byKey, DRINK_NAMES } from './pt3-sim.js';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; }, has = (k) => process.argv.includes('--' + k);
const GAMES = +arg('games', 4000), SEED = +arg('seed', 1), ONLY = arg('only', null);
const ownCard = (g) => { for (const p of g.players) { const c = p.trader && p.trader.companion; if (!c || p.deck.some((x) => x.key === c.card) || p.hand.some((x) => x.key === c.card)) continue;
  for (const q of g.players) { if (q === p) continue; for (const pile of [q.deck, q.hand]) { const j = pile.findIndex((x) => x.key === c.card); if (j < 0) continue; const m = Math.floor(g.rng() * p.deck.length); [pile[j], p.deck[m]] = [p.deck[m], pile[j]]; } } } };
const nm = (k) => (byKey[k] ? byKey[k].name : k), pct = (w, g) => (g ? (w / g * 100).toFixed(1) + '%' : '-');
class Counted extends Game { log(t) { if (typeof t === 'string' && t.endsWith(' reshuffles')) this.reshuffles = (this.reshuffles || 0) + 1; super.log(t); } }
// A bot that presses one button all game (a trait at its cap gives way to the next, as GreedyBot.picks does).
class Presses extends GreedyBot { constructor(k) { super(); this.k = k; }
  picks(g, p) { const s = g.rules.slot || {}, at = s.attr || {}, room = (k) => !s.stack || ((p.sips || {})[at[k]] || 0) < s.stack; return room(this.k) ? this.k : ['energy', 'liquid80', 'coffee'].find(room) || this.k; } }

async function play(rules, policies = null, own = false) {
  const T = { n: 0, rounds: 0, by4: 0, first: 0, reshuffled: 0, left: 0, a: 0, st: {} };
  for (let i = 0; i < GAMES; i++) {
    const players = [0, 1].map((j) => ({ name: `GREEDY ${'AB'[j]}`, recipe: 'shuffle', starter: null, policy: policies ? policies[j]() : new GreedyBot() }));
    for (let r = 0; r < i % 2; r++) players.push(players.shift());
    const g = new Counted({ players, seed: SEED + i, rules }); if (own) ownCard(g); const r = await g.run(); if (!r.winner) continue;
    T.n++; T.rounds += r.turns; if (r.turns <= 4) T.by4++; if (g.order[0] === g.winner) T.first++; if (g.reshuffles) T.reshuffled++; if (r.winner === 'GREEDY A') T.a++;
    T.left += g.players.reduce((s, p) => s + p.deck.length, 0) / (g.shared ? g.players.length : 1);
    for (const p of r.players) { const s = (T.st[p.starter] ||= { g: 0, w: 0 }); s.g++; if (p.name === r.winner) s.w++; }
  }
  return T;
}
const noise = (n) => (196 * Math.sqrt(0.25 / n)).toFixed(1);
if (has('drinks')) {
  console.log(`The vending machine in the General shuffle, dealt into a deck each · ${GAMES} games a line · seed ${SEED} · a line moves about ${noise(GAMES)} points either way by chance`);
  const K = ['coffee', 'liquid80', 'energy'];
  for (const a of K) for (const b of K) { if (a === b) continue; const T = await play({}, [() => new Presses(a), () => new Presses(b)]);
    console.log(`    ${DRINK_NAMES[a].padEnd(12)} against ${DRINK_NAMES[b].padEnd(12)} wins ${pct(T.a, T.n)} (${T.a}/${T.n})`); }
  process.exit(0);
}
const table = (label, T) => { const rows = Object.entries(T.st).sort((a, b) => b[1].w / b[1].g - a[1].w / a[1].g), p = rows.map(([, s]) => s.w / s.g * 100);
  console.log(`${label} · ${(T.rounds / T.n).toFixed(2)} rounds · over by round 4: ${pct(T.by4, T.n)} · the player who goes first wins ${pct(T.first, T.n)} · a deck ran out in ${pct(T.reshuffled, T.n)} of games · ${(T.left / T.n).toFixed(1)} cards undrawn at the end`);
  console.log('    ' + rows.map(([k, s]) => `${nm(k)} ${pct(s.w, s.g)}`).join(' · '));
  console.log(`    best to worst: ${(p[0] - p[p.length - 1]).toFixed(1)} points`); return T; };
console.log(`The General shuffle · ${GAMES} games a line · seed ${SEED} · about ${Math.round(GAMES / 5)} games a Trader, whose win rate moves about ${noise(GAMES / 5)} points either way by chance`);
if (ONLY !== 'dealt') table('ONE SHARED DECK (until 2026-12-07)', await play({ sharedDeck: true }));
if (ONLY !== 'shared') table('DEALT INTO A DECK EACH (the rule) ', await play({}));
if (has('own')) table('DEALT, OWN CARD IN OWN DECK (trial)', await play({}, null, true));
