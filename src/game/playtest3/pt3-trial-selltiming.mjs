#!/usr/bin/env node
// TRIAL (2026-12-02): IS WHEN YOU SELL A DECISION? Sim only; nothing here changes the rules.
// WHAT CAME OF IT (2026-12-03): the third line below, "any number of sales a turn", is the rule now, with next round's Market
// Report read by both players (RULES.sells, RULES.forecast in pt3-sim.js) and the bots waiting as `Waits` does here
// (GreedyBot.holdsFor). So that this trial still measures what it measured, every line sets its own number of sales and
// turns the shared forecast off: the "usual" player then never waits, and only `Waits` reads the next report.
// The review found that it was not: a player who sees next round's Market Report and waits for the better round LOSES to one who
// sells at once, because with one sale a turn a sale not made is a sale lost. This tries the two things that could turn that round:
//   sells   how many Assets may be sold in one turn (rules.sells; 1 was the rule)
//   die     the market's offer die (rules.sellRoll.flat; -100..+100 is the rule), here also at half the spread (-50..+50)
// Each rule is played three ways, decks and seats balanced, the same seeds for all of them:
//   control   both players sell as usual (the bots' habit: sell what you can, hold only the worst face of the die)
//   waits     A holds a sale when next round's market is $50M or more better than this one's (never a sale that wins, a gamble or
//             a fading Asset); B sells as usual. A's share less the control's is what waiting is worth.
//   both      both wait: what the game looks like when everyone times (its length, how many are over by round 4, the decks' split)
//   node pt3-trial-selltiming.mjs [--games 4000] [--only decks|shuffle]
import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const { Game, GreedyBot } = await import(pathToFileURL(path.join(HERE, 'pt3-sim.js')).href);
const ARGV = process.argv.slice(2); const arg = (k, d) => (ARGV.includes(k) ? ARGV[ARGV.indexOf(k) + 1] : d);
const GAMES = +arg('--games', 4000), ONLY = arg('--only', '');
const NARROW = [-50, -25, -25, 0, 0, 25, 25, 50]; const die = (flat) => ({ flat, offer: true, shop: true });
const nextMarket = (g) => { const n = g.nextFate(); return n ? (n.market || 0) + (n.key === 'godcandle' ? 100 : 0) : 0; };
class Waits extends GreedyBot { // sells as the bots do, but not into a round that the next one beats by $50M or more
  main(g, p) { const ok = (a) => { if (a.t !== 'sell' || !a.pros) return true; const x = a.a; if (x.gamble || x.ripe || p.cash + g.saleValue(x) >= g.winAt) return true; return nextMarket(g) - g.saleBonus() < 50; };
    let best = null, bs = -1; for (const a of g.legalActions(p)) { if (a.t !== 'pass' && !ok(a)) continue; const s = this.score(g, p, a); if (s > bs) { bs = s; best = a; } } return best; } }
const RULES = [['as it was: one sale a turn, the die -100..+100', { sells: 1 }], ['two sales a turn', { sells: 2 }], ['any number of sales a turn', { sells: 9 }],
  ['two sales, the die -50..+50', { sells: 2, sellRoll: die(NARROW) }], ['any number, the die -50..+50', { sells: 9, sellRoll: die(NARROW) }]].map(([name, r]) => [name, { ...r, forecast: false }]);
async function series(format, mk, rules) { let aw = 0, n = 0, rounds = 0, r4 = 0, dev = 0, first = 0;
  for (let i = 0; i < GAMES; i++) { const [da, db] = format === 'shuffle' ? ['shuffle', 'shuffle'] : [['devotion', 'degen'], ['degen', 'devotion']][Math.floor(i / 2) % 2];
    const A = { name: 'A', recipe: da, policy: mk[0]() }, B = { name: 'B', recipe: db, policy: mk[1]() };
    const g = new Game({ players: i % 2 ? [B, A] : [A, B], seed: 81000 + i, rules }); const r = await g.run(); if (!r.winner) continue; n++;
    if (r.winner === 'A') aw++; rounds += r.turns; if (r.turns <= 4) r4++; if (r.winnerIdx === 0) first++; if (g.players.find((p) => p.name === r.winner).recipe === 'devotion') dev++; }
  return { a: 100 * aw / n, rounds: rounds / n, r4: 100 * r4 / n, dev: 100 * dev / n, first: 100 * first / n }; }
const usual = () => new GreedyBot(), waits = () => new Waits();
for (const format of ['decks', 'shuffle']) { if (ONLY && ONLY !== format) continue;
  console.log(`\n${format === 'decks' ? 'DEVOTION AGAINST DEGEN' : 'THE GENERAL SHUFFLE'} · ${GAMES} games a line (about ±${(196 * Math.sqrt(0.25 / GAMES)).toFixed(1)} points)`);
  for (const [name, rules] of RULES) { const c = await series(format, [usual, usual], rules), w = await series(format, [waits, usual], rules), b = await series(format, [waits, waits], rules);
    console.log(`${name.padEnd(46)} waiting is worth ${(w.a - c.a >= 0 ? '+' : '') + (w.a - c.a).toFixed(1)} points (${w.a.toFixed(1)}% against a control of ${c.a.toFixed(1)}%)`
      + ` · as usual: ${c.rounds.toFixed(2)} rounds, ${c.r4.toFixed(1)}% over by round 4${format === 'decks' ? `, Devotion ${c.dev.toFixed(1)}%` : ''}`
      + ` · both waiting: ${b.rounds.toFixed(2)} rounds, ${b.r4.toFixed(1)}% over by round 4${format === 'decks' ? `, Devotion ${b.dev.toFixed(1)}%` : ''}, first player ${b.first.toFixed(1)}%`); } }
