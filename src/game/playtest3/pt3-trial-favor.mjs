#!/usr/bin/env node
// TRIAL (2026-12-15): WHAT OUR LADY'S FAVOR GIVES. Sim only; reads the engine, changes nothing.
// Michelle: "what else could winning Our Lady's favor result in - a set cash payout doesn't feel quite right." Then, of the ideas: "yes,
// those sound like interesting options". Granted, the Favor still clears your Calamities; in place of the cash:
//   CASH    $200M the first time, $100M after (the game as built)
//   BLESS   she blesses your portfolio: each Asset you hold when she grants it sells, next time, at no less than its price (a low offer
//           die is lifted to the price; a gamble is left to its own die)
//   LONG    she turns a long shot: your next gamble wins (Meme Coin moons, the Racehorse wins, the Oil Field gushes), whenever you sell it
//   BLESSBIG the blessing, stronger: no offer under +$50
//   …100    the boon and half the cash ($100M the first time, $50M after)
//   MARKET  she moves the market: you choose next round's Market Report from the top three of the deck, and you alone know it
// The bots ask when they always have (their sense of the Favor's worth is unchanged), so the rules are compared on the same play.
//   (a) a Trader against The Octobot, both asking: balance and length
//   (b) two Traders, only A may ask: what the Favor is worth to whoever has it (A's win rate; 50% would be worth nothing)
//   node pt3-trial-favor.mjs [--games 8000] [--seed 1]
import { Game, GreedyBot, ROSTER, byKey, makeRng } from './pt3-sim.js';
import { ASSET_RISK } from '../rcana/set/designs.js';
const SPEC = (a) => ASSET_RISK[a.key] === 'speculative';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const GAMES = +arg('games', 8000), SEED = +arg('seed', 1);
const pct = (a, b) => b ? (100 * a / b).toFixed(1) + '%' : '—';

class FavorGame extends Game {
  hailPay(p) { const R = this._rule; if (R.startsWith('rescue')) return 0; return R === 'cash' ? super.hailPay(p) : /100$/.test(R) ? (super.hailPay(p) === 200 ? 100 : 50) : 0; } // the hybrids: half the cash, and the boon
  // RESCUE ONLY (Michelle: "If they have no calamities, no speculative assets, then they really don't have a reason to ask for help, do they?"):
  // nobody asks without one or the other, and the Favor has no double.
  canHail(p) { if (p._noFavor) return false; if (this._rule === 'rescueOnly' && !(p.hazards.length || p.invest.some((a) => SPEC(a) && !this.isCold(p, a)))) return false; return super.canHail(p); }
  async hailMary(p) {
    const hadHaz = p.hazards.length > 0;
    const ok = await super.hailMary(p); if (!ok) return ok; const R = this._rule.replace(/100$/, '');
    // RESCUE (Michelle, 2026-12-15): "a favor clears the player's calamities and makes any speculative asset they hold pay off in full? If neither
    // of these apply ... they receive double on the next asset they sell". rescueNow sells them at once, in full; rescueMark marks them to.
    if (R.startsWith('rescue')) { p.stats.favorGranted = (p.stats.favorGranted || 0) + 1; const spec = p.invest.filter((a) => SPEC(a) && !this.isCold(p, a));
      if (spec.length) { p.stats.rescueSpec = (p.stats.rescueSpec || 0) + 1;
        if (R === 'rescueNow' || R === 'rescueNow2' || R === 'rescueTwo' || R === 'rescueOnly') for (const a of spec) { const bt = a.bornTurn; a.bornTurn = -9; p._full = new Set([a]); await this.sellAsset(p, a, true); p._full = null; if (p.invest.includes(a)) a.bornTurn = bt; }
        else { p._full = new Set([...(p._full || []), ...spec]); } }
      else if (R !== 'rescueOnly' && (!hadHaz || R === 'rescueNow2' || R === 'rescueTwo')) { p._double = R === 'rescueTwo' ? 2 : 1; p.stats.rescueDouble = (p.stats.rescueDouble || 0) + 1; }
      return ok; } p.stats.favorGranted = (p.stats.favorGranted || 0) + 1;
    if (R === 'bless' || R === 'blessbig') { p._blessed = new Set(p.invest.filter((a) => !a.gamble)); p.stats.blessN = (p.stats.blessN || 0) + p._blessed.size; }
    if (R === 'long') p._lucky = true;
    if (R === 'market' && this.fates && this.fates.length) { const r = this.players.find((q) => q !== p), held = (q) => q.invest.filter((a) => !this.isCold(q, a)).length;
      const top = this.fates.slice(0, 3), val = (c) => (c.market || 0) * (held(p) - held(r) + 0.5);
      const best = top.reduce((b, c) => val(c) > val(b) ? c : b, top[0]); this.fates.splice(this.fates.indexOf(best), 1); this.fates.unshift(best); p.tip = true; }
    return ok;
  }
  gambleNeed(p, a) { return p._lucky || (p._full && p._full.has(a)) ? 1 : super.gambleNeed(p, a); }
  async sellAsset(p, a, w) {
    const full = p._full && p._full.has(a) && !a.gamble, dbl = p._double;
    const big = this._rule.startsWith('blessbig'), blessed = (p._blessed && p._blessed.has(a) && !a.gamble) || full, lucky = p._lucky && a.gamble, roll = this.roll;
    if (blessed) this.roll = (...x) => Math.max(big ? 7 : 4, roll.apply(this, x)); // blessbig: no offer under +$50 // the offer die: faces 4 and 5 are the price itself; under it is lifted
    try { const held = p.invest.includes(a), before = p.cash, ok = await super.sellAsset(p, a, w);
      if (held && !p.invest.includes(a)) { if (p._full) p._full.delete(a); if (dbl && p._double) { p._double = p._double === true ? 0 : p._double - 1; const got = p.cash - before; if (got > 0) { this.collect(p, got / this.rules.rate); p.stats.doubleGot = (p.stats.doubleGot || 0) + got; } } }
      if (held && !p.invest.includes(a)) { if (blessed && p._blessed) { p._blessed.delete(a); p.stats.blessUsed = (p.stats.blessUsed || 0) + 1; } if (lucky) { p._lucky = false; p.stats.luckUsed = (p.stats.luckUsed || 0) + 1; } }
      return ok; } finally { this.roll = roll; }
  }
}

async function run(rule, table, onlyA) {
  const RS = { spec: 0, dbl: 0, dblGot: 0, dblN: 0 }; let n = 0, rounds = 0, first = 0, aw = 0, asked = 0, granted = 0, used = 0, comeback = 0; const byT = {};
  for (let i = 0; i < GAMES; i++) {
    const rng = makeRng(SEED * 7919 + i), gvo = table === 'gvo';
    const a = gvo ? ROSTER.shuffle[i % 8] : ROSTER.shuffle[Math.floor(rng() * 8)];
    let b = gvo ? ROSTER.house : ROSTER.shuffle[Math.floor(rng() * 8)]; if (!gvo && b === a) b = ROSTER.shuffle[(ROSTER.shuffle.indexOf(a) + 1) % 8];
    const players = [{ name: 'A', recipe: 'shuffle', starter: a, policy: new GreedyBot() }, { name: 'B', recipe: 'shuffle', starter: b, policy: new GreedyBot() }];
    if (i % 2) players.push(players.shift());
    const g = new FavorGame({ players, seed: SEED + i }); g._rule = rule;
    if (onlyA) for (const p of g.players) if (p.name === 'B') p._noFavor = true;
    let mid = null; const flip = g.flipFate.bind(g); g.flipFate = async (...x) => { if (g.turnNo === 4 && !mid) { const [p, q] = g.players; mid = p.cash > q.cash ? p : q.cash > p.cash ? q : null; } return flip(...x); };
    const r = await g.run(); if (!r.winner) continue; n++; rounds += r.turns; if (g.winner === g.order[0]) first++; if (g.winner.name === 'A') aw++;
    if (mid && mid !== g.winner) comeback++;
    for (const p of g.players) { RS.spec += p.stats.rescueSpec || 0; RS.dbl += p.stats.rescueDouble || 0; RS.dblGot += p.stats.doubleGot || 0; RS.dblN += p.stats.doubleGot ? 1 : 0; asked += p.stats.hail || 0; granted += p.stats.favorGranted || 0; used += (p.stats.blessUsed || 0) + (p.stats.luckUsed || 0); }
    if (gvo) { const t = (byT[a] ||= { n: 0, w: 0 }); t.n++; if (g.winner.name === 'A') t.w++; }
  }
  const extra = rule.startsWith('bless') ? ` · blessed sales used ${(used / Math.max(1, granted)).toFixed(1)} a Favor` : rule.startsWith('long') ? ` · long shots used ${pct(used, granted)} of Favors` : '';
  if (rule.startsWith('rescue') && !onlyA) console.log(`     granted Favors: speculative paid off ${pct(RS.spec, granted)} · double next sale ${pct(RS.dbl, granted)} (avg extra $${(RS.dblGot / Math.max(1, RS.dblN)).toFixed(0)}M when used) · only Calamities cleared ${pct(granted - RS.spec - RS.dbl, granted)}`);
  if (onlyA) console.log(`  ${rule.padEnd(7)} the one who can ask wins ${pct(aw, n)}  (asks ${(asked / n).toFixed(2)}/game, granted ${pct(granted, asked)})`);
  else console.log(`  ${rule.padEnd(7)} Traders vs Octobot ${pct(aw, n)} · rounds ${(rounds / n).toFixed(2)} · first player ${pct(first, n)} · comebacks ${pct(comeback, n)} · Favors asked ${(asked / n).toFixed(2)}/game, granted ${pct(granted, asked)}${extra}`);
}

console.log(`${GAMES} games a line, two bots, the General shuffle, seats swapped each game, the same seeds on every line\n`);
console.log('(a) A Trader against The Octobot, both asking');
const RULES_ = (arg('only', 'cash,bless,blessbig,long,market,bless100,blessbig100,long100,market100')).split(',');
for (const r of RULES_) await run(r, 'gvo', false);
console.log('\n(b) What the Favor is worth: two Traders, only A may ask');
for (const r of RULES_) await run(r, 'mix', true);
