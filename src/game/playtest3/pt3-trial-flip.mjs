#!/usr/bin/env node
// TRIAL (2026-12-20): THE OCTOBOT'S SAME-TURN SALE. Sim only; reads the engine, changes nothing. Michelle: "it seems like the bot can make too
// large a gain in one turn, for example, buying racehorse and selling it same round for over $300M." High-Frequency Trading lets The Octobot
// sell an Asset the turn it buys it; BOT is The Octobot in every General shuffle game against BOT. Each line: the eight Traders in turn against
// The Octobot, seats swapped every game, same seeds.
//   flip    an Asset bought and sold in the same turn
//   node pt3-trial-flip.mjs [--games 4000] (a Trader; x8 games a line)
// NOTE (2026-12-20, late): "not a long shot" was BUILT that night (rules.flipGamble false). The lines below were run before it; to run them
// again from the game as it was, they are played with flipGamble: true and the variant on top.
import { Game, GreedyBot, RULES, ROSTER, byKey } from './pt3-sim.js';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; }; const GAMES = +arg('games', 4000);
class G extends Game {
  quick(p, a) { const V = this.rules.flip; if (V && a && p.trader && p.trader.fastSell && a.bornTurn === this.turnNo) { if (V === 'nogamble' && a.gamble) return false; if (V === 'nospec' && a.risk === 'speculative') return false; if (V === 'safe' && a.risk !== 'safe') return false; if (V === 'once' && p._flipTurn === this.turnNo) return false; if (V === 'off') return false; } return super.quick(p, a); }
  async sellAsset(p, a, w) { const flip = a.bornTurn === this.turnNo, cash = p.cash, keep = this.rules.sellRoll, V = this.rules.flip; if (flip && V === 'nodie' && !a.gamble) this.rules.sellRoll = null;
    let ok; try { ok = await super.sellAsset(p, a, w); } finally { this.rules.sellRoll = keep; }
    if (ok && !p.invest.includes(a) && flip) { p._flipTurn = this.turnNo; const got = p.cash - cash, cost = (a.cost || 0) * this.rules.rate; (p._flips ||= []).push({ key: a.key, got, net: got - cost }); } return ok; }
  async takeTurn(p) { const c0 = p.cash; const r = await super.takeTurn(p); const gain = p.cash - c0; p._best = Math.max(p._best || 0, gain); if (gain >= 300) p._big = (p._big || 0) + 1; return r; } }
const TRADERS = [...ROSTER.devotion, ...ROSTER.degen];
async function run(label, flip) { const R = { n: 0, botW: 0, rounds: 0, r5: 0, flips: 0, flipNet: 0, flipBig: 0, bigBot: 0, bigYou: 0, bestBot: 0, bestYou: 0, by: {}, T: {} };
  for (const t of TRADERS) for (let i = 0; i < GAMES; i++) { const players = [{ name: 'YOU', recipe: 'shuffle', starter: t, policy: new GreedyBot() }, { name: 'BOT', recipe: 'shuffle', starter: ROSTER.house, policy: new GreedyBot() }]; if (i % 2) players.push(players.shift());
    const g = new G({ players, seed: 505000 + i, rules: { ...RULES, flipGamble: true, flip } }); const r = await g.run(); if (!g.winner) continue; const bot = g.players.find((p) => p.name === 'BOT'), you = g.players.find((p) => p.name === 'YOU');
    R.n++; R.rounds += r.turns; if (r.turns <= 5) R.r5++; const o = (R.T[t] ||= { g: 0, w: 0 }); o.g++; if (g.winner === bot) { R.botW++; o.w++; }
    for (const f of bot._flips || []) { R.flips++; R.flipNet += f.net; if (f.net >= 200) R.flipBig++; const k = (R.by[f.key] ||= { n: 0, net: 0 }); k.n++; k.net += f.net; }
    R.bigBot += bot._big || 0; R.bigYou += you._big || 0; R.bestBot += bot._best || 0; R.bestYou += you._best || 0; }
  const tr = Object.entries(R.T).map(([k, v]) => [byKey[k].name, 100 * v.w / v.g]).sort((a, b) => b[1] - a[1]);
  console.log(`${label}\n   The Octobot wins ${(100 * R.botW / R.n).toFixed(1)}% (most against ${tr[0][0]} ${tr[0][1].toFixed(0)}%, least against ${tr[tr.length - 1][0]} ${tr[tr.length - 1][1].toFixed(0)}%) · ${(R.rounds / R.n).toFixed(2)} rounds · over by round 5 ${(100 * R.r5 / R.n).toFixed(1)}%`);
  console.log(`   same-turn sales ${(R.flips / R.n).toFixed(2)} a game, $${(R.flipNet / Math.max(1, R.flips)).toFixed(0)}M net each · of $200M or more net: ${(R.flipBig / R.n).toFixed(2)} a game · turns that gain $300M or more: Octobot ${(R.bigBot / R.n).toFixed(2)} a game, the other Trader ${(R.bigYou / R.n).toFixed(2)} · best turn, on average: Octobot $${(R.bestBot / R.n).toFixed(0)}M, the other $${(R.bestYou / R.n).toFixed(0)}M`);
  if (!flip) console.log('   flipped most: ' + Object.entries(R.by).sort((a, b) => b[1].n - a[1].n).slice(0, 8).map(([k, v]) => `${byKey[k].name} ${(v.n / R.n).toFixed(2)} a game ($${(v.net / v.n).toFixed(0)}M net)`).join(' · ')); }
console.log(`${GAMES * TRADERS.length} games a line (±${(196 * Math.sqrt(0.25 / (GAMES * TRADERS.length))).toFixed(1)})`);
await run('AS BUILT: The Octobot may sell any Asset the turn it buys it', null);
await run('not a long shot (Racehorse, Oil Field Claim, Meme Coin wait a turn)', 'nogamble');
await run('not a Speculative Asset (those, and Fine Art, Junk Bond, Leveraged Fund)', 'nospec');
await run('Safe Assets only', 'safe');
await run('one same-turn sale a turn', 'once');
await run('a same-turn sale takes the price as it stands: no offer die', 'nodie');
await run('no same-turn sale at all (for scale)', 'off');
