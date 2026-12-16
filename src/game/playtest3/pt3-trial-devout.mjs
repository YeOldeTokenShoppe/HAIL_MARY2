#!/usr/bin/env node
// TRIAL (2026-12-16): THE OCTOBOT KEEPS THE FAITH, AND OUR LADY APPEARS TO EVERYONE. Sim only; reads the engine, changes nothing.
// Michelle: "The bot, like the player, even if not religious, per se, should play as if there's a chance Our Lady can really be helpful";
// and of an apparition on the Market Report (the report turns itself, the Miracle went to whoever's round it was): "yes, please simulate it".
//   devout   The Octobot lights candles and asks for Our Lady's Favor like any Trader (prays: true); it no longer sells its Graces for $30M
//   all      an apparition on the Market Report is witnessed by every player, each taking a Miracle (as built: only the player it was turned for)
// The Octobot holds 5 since 2026-12-15 (rebalanced when the Favor became help); its hand is tried again with its faith.
//   node pt3-trial-devout.mjs [--games 4800]
import { Game, GreedyBot, ROSTER, byKey } from './pt3-sim.js';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const GAMES = +arg('games', 4800), pct = (a, b) => (100 * a / b).toFixed(1) + '%';
const bot = byKey[ROSTER.house], ORIG = { holds: bot.holds, prays: bot.prays };

class TGame extends Game {
  async flipFate0(d) { this._inFate = true; try { return await super.flipFate0(d); } finally { this._inFate = false; } }
  witness(p, c) { if (this._allSee && this._inFate) { for (const q of this.players) super.witness(q, c); return; } return super.witness(p, c); }
}
async function run(name, { devout = false, all = false, holds = ORIG.holds } = {}) {
  Object.assign(bot, ORIG, { holds, prays: devout ? true : ORIG.prays });
  let n = 0, w = 0, rounds = 0, botFavor = 0, botMir = 0, trMir = 0, comeback = 0; const byT = {};
  for (let i = 0; i < GAMES; i++) { const a = ROSTER.shuffle[i % 8];
    const players = [{ name: 'A', recipe: 'shuffle', starter: a, policy: new GreedyBot() }, { name: 'B', recipe: 'shuffle', starter: ROSTER.house, policy: new GreedyBot() }]; if (i % 2) players.push(players.shift());
    const g = new TGame({ players, seed: 1 + i }); g._allSee = all;
    let mid = null; const flip = g.flipFate.bind(g); g.flipFate = async (...x) => { if (g.turnNo === 4 && !mid) { const [p, q] = g.players; mid = p.cash > q.cash ? p : q.cash > p.cash ? q : null; } return flip(...x); };
    const r = await g.run(); if (!r.winner) continue; n++; rounds += r.turns; if (g.winner.name === 'A') w++; if (mid && mid !== g.winner) comeback++;
    const B = g.players.find((q) => q.name === 'B'), A = g.players.find((q) => q.name === 'A'); botFavor += B.stats.hail || 0; botMir += B.stats.miracles || B.miraclesGot || 0;
    const t = (byT[a] ||= { n: 0, w: 0 }); t.n++; if (g.winner.name === 'A') t.w++; }
  const rates = Object.values(byT).map((t) => 100 * t.w / t.n);
  console.log(`${name.padEnd(44)} Traders ${pct(w, n)} · rounds ${(rounds / n).toFixed(2)} · Traders ${Math.min(...rates).toFixed(1)}–${Math.max(...rates).toFixed(1)}% · comebacks ${pct(comeback, n)} · Octobot asks her ${(botFavor / n).toFixed(2)}/game`); }

console.log(`${GAMES} games a line, a Trader against The Octobot (every Trader in turn), seats swapped each game, the same seeds on every line\n`);
await run('as built (holds 5, no faith, report Miracle to one)');
await run('Miracle to everyone', { all: true });
await run('Octobot devout', { devout: true });
await run('Octobot devout + Miracle to everyone', { devout: true, all: true });
for (const h of [4, 6, 7]) await run(`devout + everyone, holds ${h}`, { devout: true, all: true, holds: h });
