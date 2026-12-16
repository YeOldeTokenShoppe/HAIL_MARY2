#!/usr/bin/env node
// TRIAL (2026-12-14): the vending machine with two drinks, Coffee and an energy drink. Sim only; reads the engine, changes nothing.
// Michelle: "i think i want to remove Fluid80. Coffee is popular and so are energy drinks. Alcohol is fun but could impair a trader with
// no obvious upside other than calming nerves." Then, of the energy drink: "One more action would be a good fit for an energy drink,
// but the sims will guide us." Fluid80 Tea (a Calamity may fail) leaves the machine; Hopium Hops becomes RL80 Energy. The pairs tried:
//   A  Coffee as built (on the next draw, look at three cards and keep one) · Energy: the next Asset sale pays $25M more (Hops, as built)
//   B  Coffee: draw a card now · Energy: the next sale pays $25M more
//   C  Coffee: draw a card now · Energy: one more action this turn
// The machine is otherwise as built: three coins each, the die eats the coin, gives the drink pressed, or pays the jackpot.
// As in pt3-trial-eight.mjs (--only dr): the General shuffle, two of the eight Traders at random; GREEDY A spends its coins on the drinks
// named, GREEDY B never goes to the machine. A line is GREEDY A's win rate, so 50% is a machine worth nothing.
//   node pt3-trial-twodrinks.mjs [--games 24000] [--seed 1]
import { Game, GreedyBot, ROSTER, RULES, makeRng } from './pt3-sim.js';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const GAMES = +arg('games', 24000), SEED = +arg('seed', 1);
const S0 = RULES.slot, TWO = { ...S0, drinks: { coffee: S0.drinks.coffee, energy: S0.drinks.energy }, once: { coffee: S0.once.coffee, energy: S0.once.energy } };
let V = null; // { coffee: 'peek' | 'draw', energy: 'sale' | 'action' }
class TwoGame extends Game {
  async pull(p, pick) { const r = await super.pull(p, pick); const out = p.lastPull && p.lastPull.n === p.stats.pulls ? p.lastPull.out : null;
    if (V && out === 'coffee' && V.coffee === 'draw') { p.peek = 0; await this.draw(p, true); p.stats.coffeeDraw = (p.stats.coffeeDraw || 0) + 1; }
    if (V && out === 'energy' && V.energy === 'action') { p.drink = null; p.extraActions = (p.extraActions || 0) + 1; p.stats.energyAct = (p.stats.energyAct || 0) + 1; }
    return r; }
}
class Presser extends GreedyBot { constructor(order) { super(); this.order = order; } picks(g, p) { return this.order.find((k) => !g.drinkHeld(p, k)) || null; } }
async function line(label, rules, v, order) { V = v; let n = 0, aw = 0, pulls = 0;
  for (let i = 0; i < GAMES; i++) { const rng = makeRng(SEED * 7919 + i), a = ROSTER.shuffle[Math.floor(rng() * 8)]; let b; do { b = ROSTER.shuffle[Math.floor(rng() * 8)]; } while (b === a);
    const players = [{ name: 'GREEDY A', recipe: 'shuffle', starter: a, policy: new Presser(order) }, { name: 'GREEDY B', recipe: 'shuffle', starter: b, policy: new Presser([]) }]; if (i % 2) players.push(players.shift());
    const g = new TwoGame({ players, seed: SEED + i, rules: rules ? { slot: rules } : {} }), r = await g.run(); if (!r.winner) continue; n++; if (r.winner === 'GREEDY A') aw++;
    pulls += g.players.find((p) => p.name === 'GREEDY A').stats.pulls || 0; }
  console.log(`  ${label.padEnd(44)} ${(aw / n * 100).toFixed(1).padStart(5)}%   ${(pulls / n).toFixed(2)} coins spent a game`); }
console.log(`THE MACHINE WITH TWO DRINKS · GREEDY A's win rate against a bot that never goes to the machine · ${GAMES} games a line · a line moves about ${(196 * Math.sqrt(0.25 / GAMES)).toFixed(1)} points either way by chance`);
await line('no machine', null, null, []);
await line('as built: Tea, Hops, Coffee', null, null, ['liquid80', 'energy', 'coffee']);
for (const [k, v] of Object.entries({ A: { coffee: 'peek', energy: 'sale' }, B: { coffee: 'draw', energy: 'sale' }, C: { coffee: 'draw', energy: 'action' } })) {
  const say = `${k}: Coffee ${v.coffee === 'peek' ? 'look at 3, keep 1' : 'draw a card now'} · Energy ${v.energy === 'sale' ? 'next sale +$25M' : 'one more action'}`;
  await line(say + ' · both', TWO, v, ['energy', 'coffee']);
  await line(`${k}:   Coffee only`, TWO, v, ['coffee']);
  await line(`${k}:   Energy only`, TWO, v, ['energy']); }
