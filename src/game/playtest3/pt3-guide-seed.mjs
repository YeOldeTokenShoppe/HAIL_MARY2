#!/usr/bin/env node
// THE GUIDED FIRST GAME'S DEAL (2026-12-14). Not part of the game. The guided game (pt3-table: GUIDE_GAME, GUIDE_PLAN, GUIDE_LINES) is
// one fixed deal: its seed decides the deal, the Market deck and every roll until the guide ends, and the script counts on what they
// give. When the decks or the cards change, the deal plays out otherwise and a new seed is needed. This plays seeds as the table would
// (YOU as GUIDE trader, BOT as The Octobot, the General shuffle; YOU follow the plan, BOT is a GreedyBot) and prints those where every
// lesson happens on cue: you move first; round 1 Blue Chip in hand and affordable; round 2 Bull Run turned, the offer on Blue Chip
// over its price, Money Market and The Offering in hand; round 3 The Feast turned, two candles lit, the Hail Mary answered, The Cellar
// in hand; the game reaches round 4.
//   node pt3-guide-seed.mjs [--from 1] [--count 200000] [--trader monje] [--show 5]
import { Game, GreedyBot, ROSTER, makeRng } from './pt3-sim.js';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const FROM = +arg('log', 0) || +arg('from', 1), COUNT = +arg('count', 200000), TRADER = arg('trader', 'monje'), SHOW = +arg('show', 5);
export const STACK = { decks: { 0: ['bluechip', 'stablecoin', 'ofrenda', 'cava'] }, fates: ['bull', 'feast'] }; // as GUIDE_GAME.stack in pt3-table (2026-12-14)
const PLAN = {
  1: [{ t: 'play', key: 'bluechip' }, { t: 'pass' }],
  2: [{ t: 'sell', key: 'bluechip' }, { t: 'play', key: 'stablecoin' }, { t: 'play', key: 'ofrenda' }, { t: 'pass' }],
  3: [{ t: 'hail' }, { t: 'play', key: 'cava' }, { t: 'pass' }],
};
class Fail extends Error {}
class Guide extends GreedyBot {
  constructor() { super(); this.i = {}; this.rec = {}; }
  main(g, p) { const R = g.turnNo, steps = PLAN[R]; if (!steps) return super.main(g, p);
    const k = this.i[R] || 0, s = steps[k]; if (!s) return { t: 'pass' }; this.i[R] = k + 1; const A = g.legalActions(p);
    if (s.t === 'pass') return { t: 'pass' };
    if (s.t === 'hail') { const a = A.find((x) => x.t === 'hail'); if (!a) throw new Fail('no hail'); this.rec.deeds = p.deeds; return a; }
    if (s.t === 'sell') { const a = A.find((x) => x.t === 'sell' && x.a.key === s.key && x.pros !== false); if (!a) throw new Fail('no sale ' + s.key); this.rec.cashBeforeSale = p.cash; return a; }
    const a = A.find((x) => x.t === 'play' && x.c.key === s.key); if (!a) throw new Fail(`R${R} no ${s.key}`); return a; }
  takeOffer(g, p, a, o) { if (a.key === 'bluechip' && g.turnNo === 2) { if (!(o.dice > 0)) throw new Fail('offer not over'); this.rec.offer = o; return true; } return super.takeOffer(g, p, a, o); }
  useMiracle() { return false; }
}
const found = [], why = {}; const no = (k) => { why[k] = (why[k] || 0) + 1; }; const reports = {};
for (let seed = FROM; seed < FROM + COUNT && found.length < SHOW; seed++) {
  const guide = new Guide();
  const players = [{ name: 'YOU', recipe: 'shuffle', starter: TRADER, policy: guide }, { name: 'BOT', recipe: 'shuffle', starter: ROSTER.house, policy: new GreedyBot() }];
  const LOG = +arg('log', 0); const g = new Game({ players, seed, stack: STACK, verbose: !!LOG }); const me = g.players[0]; let fates = {};
  const flip0 = g.flipFate0.bind(g); g.flipFate0 = async (d) => { await flip0(d); if (g.fateNow) fates[g.turnNo] = g.fateNow.card.key; };
  let hailOk = null; const hm = g.hailMary.bind(g); g.hailMary = async (p) => { const r = await hm(p); if (p === me) hailOk = r; return r; };
  g.maxTurns = 4;
  try { await g.run(); } catch (e) { if (e instanceof Fail) { no(e.message); continue; } throw e; }
  reports[fates[2]] = (reports[fates[2]] || 0) + 1;
  /* the Octobot moves first in the General shuffle, whatever the dice say: BOT's turn opens round 1 */ if (fates[2] !== 'bull') { no('round 2 not Bull Run'); continue; } if (fates[3] !== 'feast') { no('round 3 not The Feast: ' + fates[3]); continue; } if (guide.rec.deeds !== 2) { no('candles ' + guide.rec.deeds); continue; } if (!hailOk) { no('hail unanswered'); continue; }
  if (!me.invest.some((a) => a.key === 'cava')) continue; if (g.over && g.turnNo < 4) continue;
  const sold = guide.rec.offer; found.push(seed); if (LOG) { console.log(g.lines.join('\n')); break; }
  console.log(`seed ${seed}: Blue Chip sold for $${sold.price}M (offer die ${sold.dice > 0 ? '+' : ''}${sold.dice}), round 4 reached, BOT ${g.players[1].cash}M / YOU ${me.cash}M`); }
if (!found.length) console.log('none found in', COUNT, 'seeds');
console.log('why not:', JSON.stringify(Object.entries(why).sort((a, b) => b[1] - a[1]).slice(0, 12)));
console.log('round 2 reports:', JSON.stringify(reports));
