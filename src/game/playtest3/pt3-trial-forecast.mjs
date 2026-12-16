#!/usr/bin/env node
// TRIAL (2026-12-15): NEXT ROUND'S MARKET REPORT, FACE UP OR NOT. Sim only; reads the engine, changes nothing.
// Michelle: "Why do we show the next round's market conditions before the card is drawn? ... it seems to me that no one sees it until its
// turned, but go ahead and run the sim". Since 2026-12-03 (rules.forecast) the next report lies face up and every player reads it.
//   ON    both players see next round's report (the game as built)
//   OFF   nobody sees it until it is turned (a Coffee from the machine still shows it, as the engine has it)
//   ONE   one player sees it, the other doesn't: what the forecast is worth to whoever reads it (how much skill it adds)
// Every bot use of the next report goes through the seat's own sight here: selling into a better round, a bear market liquidating a
// Leveraged Fund, a vulnerability coming up, the timing value of a sale.
//   node pt3-trial-forecast.mjs [--games 8000] [--seed 1]
import { Game, GreedyBot, ROSTER, byKey, makeRng } from './pt3-sim.js';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const GAMES = +arg('games', 8000), SEED = +arg('seed', 1);

class SightGame extends Game {
  foresees(p) { if (p._sees == null) return super.foresees(p); return p._sees || (!!p.tip && !!this.fates); }
  nextBonusFor(p, a) { return this.foresees(p) ? super.nextBonusFor(p, a) : null; }
  nextKills(p, a) { return this.foresees(p) ? super.nextKills(p, a) : false; }
  nemesisNext(p) { return this.foresees(p) ? super.nemesisNext(p) : null; }
}
class SightBot extends GreedyBot {
  holdsFor(g, p, a) { const was = g.rules.forecast; g.rules.forecast = g.foresees(p); try { return super.holdsFor(g, p, a); } finally { g.rules.forecast = was; } }
}
const pct = (a, b) => b ? (100 * a / b).toFixed(1) + '%' : '—';

async function run(name, sees, table) {
  let n = 0, rounds = 0, first = 0, seerWins = 0, seerN = 0, close = 0, sales = 0, saleGain = 0, comeback = 0; const byT = {};
  for (let i = 0; i < GAMES; i++) {
    const rng = makeRng(SEED * 7919 + i), gvo = table === 'gvo';
    const a = gvo ? ROSTER.shuffle[i % 8] : ROSTER.shuffle[Math.floor(rng() * 8)];
    let b = gvo ? ROSTER.house : ROSTER.shuffle[Math.floor(rng() * 8)]; if (!gvo && b === a) b = ROSTER.shuffle[(ROSTER.shuffle.indexOf(a) + 1) % 8];
    const players = [{ name: 'A', recipe: 'shuffle', starter: a, policy: new SightBot() }, { name: 'B', recipe: 'shuffle', starter: b, policy: new SightBot() }];
    if (i % 2) players.push(players.shift());
    const g = new SightGame({ players, seed: SEED + i });
    for (const p of g.players) p._sees = sees(p.name, i);
    // who led at the midpoint (round 4), for comebacks
    let mid = null; const orig = g.flipFate?.bind(g);
    if (orig) g.flipFate = async (...x) => { if (g.turnNo === 4 && !mid) { const [p, q] = g.players; mid = p.cash > q.cash ? p : q.cash > p.cash ? q : null; } return orig(...x); };
    const sell = g.sellAsset.bind(g); g.sellAsset = async (p, aa, w) => { const before = p.cash; const ok = await sell(p, aa, w); if (ok) { sales++; saleGain += p.cash - before; } return ok; };
    const r = await g.run(); if (!r.winner) continue; n++; rounds += r.turns; if (g.winner === g.order[0]) first++;
    const [p, q] = g.players; if (Math.abs(p.cash - q.cash) < 150) close++;
    if (mid && mid !== g.winner) comeback++;
    if (gvo) { const t = (byT[a] ||= { n: 0, w: 0 }); t.n++; if (g.winner.name === 'A') t.w++; }
    const seer = g.players.filter((x) => x._sees); if (seer.length === 1) { seerN++; if (g.winner === seer[0]) seerWins++; }
  }
  const line = `${name.padEnd(34)} ${String(n).padStart(5)} games · rounds ${(rounds / n).toFixed(2)} · first player ${pct(first, n)} · comebacks ${pct(comeback, n)} · close finishes ${pct(close, n)} · sales/game ${(sales / n).toFixed(1)} · avg sale $${(saleGain / Math.max(1, sales)).toFixed(0)}M`;
  console.log(line + (seerN ? ` · THE ONE WHO SEES wins ${pct(seerWins, seerN)}` : ''));
  if (table === 'gvo') console.log('   Traders vs The Octobot: ' + ROSTER.shuffle.map((k) => `${byKey[k].name.replace(/^The /, '')} ${pct(byT[k].w, byT[k].n)}`).join(' · ') + ` · all ${pct(Object.values(byT).reduce((s, t) => s + t.w, 0), Object.values(byT).reduce((s, t) => s + t.n, 0))}`);
}

console.log(`${GAMES} games a line, two bots, the General shuffle, seats swapped each game, the same seeds on every line\n`);
console.log('— A Trader against The Octobot (the game as played) —');
await run('ON: both see next round', () => true, 'gvo');
await run('OFF: nobody sees until it turns', () => false, 'gvo');
console.log('\n— Two Traders, only one of them can see next round (how much the forecast is worth) —');
await run('ONE: A sees, B doesn\'t', (name) => name === 'A', 'mix');
await run('(control) both see', () => true, 'mix');
