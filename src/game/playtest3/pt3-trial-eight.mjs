#!/usr/bin/env node
// TRIAL (2026-12-08): the eight Traders in the game as built, with the three traits out. Sim only; reads the engine, changes nothing.
// Michelle: "i think i need to strip out the traits and just have 'special ability' and 'vulnerability' for each trader. For general
// shuffle, have 8 traders - move virgil to events (he knocks off the cards) and octobot is the bot opponent. Roll a d8 for a trader
// assignment of the remaining 8 traders." The first draft was trialled in pt3-trial-strip.mjs, laid over the engine as it then was;
// this plays the engine that came of it, two bots, and counts how each Trader does.
//   node pt3-trial-eight.mjs [--games 32000] [--seed 1] [--only gvo|g8|st|dr] [--drink none|coffee|liquid80|energy|order]
//     gvo  the General shuffle: each of the eight in turn (the faces of the d8), against The Octobot as BOT
//     g8   the General shuffle: two of the eight at random
//     st   the starter decks, a Trader of each deck's four at random
//   A Trader's line: win rate, and in brackets how often a game their vulnerability cost them.
//     dr   the vending machine, only when asked for (--only dr): the General shuffle, two of the eight at random. GREEDY A spends
//          its three coins on one drink and no other (or on none; or in the bots' own order, the Tea, then the Hops, then the
//          Coffee), GREEDY B never goes to the machine. The same seeds on every line; --drink runs one line. A Trader's column
//          is GREEDY A's win rate as that Trader: against the "no machine" line it is what that drink is worth to them.
import { Game, GreedyBot, ROSTER, byKey, makeRng } from './pt3-sim.js';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const GAMES = +arg('games', 32000), SEED = +arg('seed', 1), ONLY = arg('only', null), nm = (k) => byKey[k].name.replace(/^The /, '');
async function table(job) { const st = {}, add = (k, won, nem) => { const s = (st[k] ||= { g: 0, w: 0, nem: 0 }); s.g++; if (won) s.w++; s.nem += nem || 0; };
  let n = 0, rounds = 0, dev = 0, aw = 0, first = 0, landed = 0, teas = 0, stops = 0, by4 = 0;
  for (let i = 0; i < GAMES; i++) { const rng = makeRng(SEED * 7919 + i); let a, b, recs;
    if (job === 'gvo') { a = ROSTER.shuffle[i % 8]; b = ROSTER.house; recs = ['shuffle', 'shuffle']; }
    else if (job === 'g8') { a = ROSTER.shuffle[Math.floor(rng() * 8)]; do { b = ROSTER.shuffle[Math.floor(rng() * 8)]; } while (b === a); recs = ['shuffle', 'shuffle']; }
    else { recs = (i >> 1) % 2 ? ['degen', 'devotion'] : ['devotion', 'degen']; a = ROSTER[recs[0]][Math.floor(rng() * 4)]; b = ROSTER[recs[1]][Math.floor(rng() * 4)]; }
    const players = [{ name: 'GREEDY A', recipe: recs[0], starter: a, policy: new GreedyBot() }, { name: 'GREEDY B', recipe: recs[1], starter: b, policy: new GreedyBot() }]; if (i % 2) players.push(players.shift());
    const g = new Game({ players, seed: SEED + i }), r = await g.run(); if (!r.winner) continue; n++; rounds += r.turns; if (r.turns <= 4) by4++; const A = r.winner === 'GREEDY A'; if (A) aw++; if (g.order[0] === g.winner) first++;
    for (const p of g.players) { landed += p.stats.hazPlayed || 0; teas += p.stats.teas || 0; stops += p.stats.teaStops || 0; if (p.starter !== a && p.starter !== b) throw new Error('not seated as asked: ' + p.starter); }
    if (job === 'gvo') add(a, A, g.players.find((p) => p.name === 'GREEDY A').stats.nemesis); else for (const p of g.players) { add(p.starter, p === g.winner, p.stats.nemesis); if (p === g.winner && p.recipe === 'devotion') dev++; } }
  const rows = Object.entries(st).sort((x, y) => y[1].w / y[1].g - x[1].w / x[1].g), pc = rows.map(([, s]) => s.w / s.g * 100);
  const head = { gvo: `GENERAL SHUFFLE, the roll against The Octobot · the player wins ${(aw / n * 100).toFixed(1)}%`, g8: 'GENERAL SHUFFLE, two of the eight', st: `STARTER DECKS · Devotion wins ${(dev / n * 100).toFixed(1)}%` }[job];
  console.log(`${head} · ${(rounds / n).toFixed(2)} rounds · over by round 4: ${(by4 / n * 100).toFixed(1)}% · the player who goes first wins ${(first / n * 100).toFixed(1)}% · ${(landed / n).toFixed(2)} Calamities land a game · the Tea holds ${stops} of ${teas} · best to worst ${(pc[0] - pc[pc.length - 1]).toFixed(1)} points`);
  console.log('    ' + rows.map(([k, s]) => `${nm(k)} ${(s.w / s.g * 100).toFixed(1)} (${(s.nem / s.g).toFixed(2)})`).join(' · ')); }
console.log(`The eight Traders, the game as built · ${GAMES} games a table · seed ${SEED} · a Trader's rate moves about ${(196 * Math.sqrt(0.25 / (GAMES / 8))).toFixed(1)} points either way by chance in the first two tables, ${(196 * Math.sqrt(0.25 / (GAMES / 4))).toFixed(1)} in the third`);
for (const job of ['gvo', 'g8', 'st']) if (!ONLY || ONLY === job) await table(job);
// THE VENDING MACHINE, DRINK BY DRINK (--only dr). picks() is the bot's choice of button; an empty order is a bot that never has one,
// and a bot with nothing it wants does not go to the machine (GreedyBot.pulls).
class Presser extends GreedyBot { constructor(order) { super(); this.order = order; } picks(g, p) { const s = g.rules.slot || {}; return this.order.find((k) => !g.drinkHeld(p, k) && !(k === 'coffee' && g.logos(p) >= s.once.coffee)) || null; } }
const DRINKS = { none: ['no machine', []], coffee: ['Coffee only', ['coffee']], liquid80: ['Fluid80 Tea only', ['liquid80']], energy: ['Hopium Hops only', ['energy']], order: ['Tea, Hops, Coffee', ['liquid80', 'energy', 'coffee']] };
async function drinks(key) { const [label, order] = DRINKS[key], st = {}; let n = 0, aw = 0, pulls = 0, got = 0;
  for (let i = 0; i < GAMES; i++) { const rng = makeRng(SEED * 7919 + i), a = ROSTER.shuffle[Math.floor(rng() * 8)]; let b; do { b = ROSTER.shuffle[Math.floor(rng() * 8)]; } while (b === a);
    const players = [{ name: 'GREEDY A', recipe: 'shuffle', starter: a, policy: new Presser(order) }, { name: 'GREEDY B', recipe: 'shuffle', starter: b, policy: new Presser([]) }]; if (i % 2) players.push(players.shift());
    const g = new Game({ players, seed: SEED + i }), r = await g.run(); if (!r.winner) continue; n++; const A = r.winner === 'GREEDY A', me = g.players.find((p) => p.name === 'GREEDY A'); if (A) aw++;
    if (g.players.find((p) => p.name === 'GREEDY B').stats.pulls) throw new Error('GREEDY B went to the machine'); pulls += me.stats.pulls || 0; got += me.stats.drinks || 0;
    const s = (st[a] ||= { g: 0, w: 0 }); s.g++; if (A) s.w++; }
  console.log(`    ${label.padEnd(18)} ${(aw / n * 100).toFixed(1).padStart(5)}  | ${ROSTER.shuffle.map((k) => (st[k].w / st[k].g * 100).toFixed(1).padStart(6)).join(' ')}  | ${(pulls / n).toFixed(2)} coins spent a game`); }
if (ONLY === 'dr') { const one = arg('drink', null);
  console.log(`THE VENDING MACHINE in the General shuffle, two of the eight · GREEDY A's win rate against a bot that never goes to the machine · a Trader's rate moves about ${(196 * Math.sqrt(0.25 / (GAMES / 8))).toFixed(1)} points either way by chance, the whole line's ${(196 * Math.sqrt(0.25 / GAMES)).toFixed(1)}`);
  console.log(`    ${'GREEDY A buys'.padEnd(18)}   all  | ${ROSTER.shuffle.map((k) => nm(k).slice(0, 6).padStart(6)).join(' ')}`);
  for (const k of Object.keys(DRINKS)) if (!one || one === k) await drinks(k); }
