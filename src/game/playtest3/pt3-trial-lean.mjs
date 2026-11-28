#!/usr/bin/env node
// NOTE (2026-11-27): this ran against pt3-sim.js as it was on 2026-11-26 (the bar's drinks). The cans are in the engine now,
// so it will not run against the current engine unchanged. Its results are in PLAYTEST3.md.
// TRIAL (2026-11-27): THE LEAN. The vending machine as one rule tied to the trinity. Sim only: nothing here touches pt3-sim.js or the set.
//
//   A drink moves points onto its attribute until your next turn (through your next draw, so Coffee's Logos is used):
//     Coffee        Logos  +2, Ethos −1, Pathos −1
//     Stiff Drink   Pathos +2, Logos −1, Ethos −1
//     RL80 Energy   Ethos  +1, nothing taken away        (--energy "2,1" tries +2 with −1/−1, like the others; "2,0" +2 free)
//   One drink a turn, or none; never the same one two turns running. No kicks, no comedowns, no usual.
//
//   node pt3-trial-lean.mjs --games 8000 --decks starters|shuffle --a <policy> --b <policy> [--energy "1,0"] [--repeat]
//   policies: built (the drinks as built, the bots' own ordering) · nobar · none (lean rule, never drinks) · smart ·
//             energy · coffee · stiff (that one whenever the machine allows) · always (smart, but never walks away)
import { Game, GreedyBot } from './pt3-sim.js';
const ARGV = process.argv.slice(2); const arg = (k, d) => { const i = ARGV.indexOf('--' + k); return i < 0 ? d : ARGV[i + 1]; }; const flag = (k) => ARGV.includes('--' + k);
const GAMES = +arg('games', 8000), SEED = +arg('seed', 515100), DECKS = arg('decks', 'starters'), PA = arg('a', 'smart'), PB = arg('b', 'smart'), REPEAT = flag('repeat');
const [EUP, EDOWN] = arg('energy', '1,0').split(',').map(Number), [CUP, CETH, CPAT] = arg('coffee', '2,1,1').split(',').map(Number), ABSTAIN = flag('abstain'); // --coffee "up,ethos down,pathos down" · --abstain (with --a built): A never goes to the machine
const BUILT = PA === 'built' || PA === 'nobar'; // both seats then play the game as built
const LEAN = { espresso: { logos: CUP, ethos: -CETH, eq: -CPAT }, alcohol: { eq: 2, logos: -1, ethos: -1 }, energy: { ethos: EUP, logos: -EDOWN, eq: -EDOWN } };
const T = { used: {}, turns: 0, drinkTurns: 0 };
const good = (t) => !!t && !t.disgraced && (t.credNow == null || t.credNow >= t.cred);
class G extends Game {
  // the lean sits on whoever is at the desk: if the Trader changes, it moves with the player
  sync(p) { const L = p.lean; if (p.leanOn && (p.leanOn.t !== p.trader || !L)) { const { t, was } = p.leanOn; Object.assign(t, was); p.leanOn = null; }
    if (L && p.trader && !p.leanOn) { const t = p.trader, was = { logos: t.logos, ethos: t.ethos, eq: t.eq }; p.leanOn = { t, was }; for (const [k, d] of Object.entries(LEAN[L])) t[k] = Math.max(0, (t[k] || 0) + d); } }
  syncAll() { for (const p of this.players) this.sync(p); }
  logos(p) { this.sync(p); return super.logos(p); }
  foresees(p) { this.sync(p); return super.foresees(p); }
  ethosBonus(p) { this.sync(p); return super.ethosBonus(p); }
  legalActionsAll(p) { this.syncAll(); return super.legalActionsAll(p); }
  async act(p, a) { this.syncAll(); return super.act(p, a); }
  canDrink(p, k) { return !!LEAN[k] && this.active === p && !this.over && p.drankTurn !== this.turnNo && (REPEAT || !(p.lastDrink === k && p.lastDrinkTurn === this.turnNo - 1)); }
  async drink(p, k) { if (!this.canDrink(p, k)) return false; p.drankTurn = this.turnNo; p.lastDrink = k; p.lastDrinkTurn = this.turnNo; p.lean = k; this.sync(p); T.used[k] = (T.used[k] || 0) + 1; T.drinkTurns++; p._drank = (p._drank || 0) + 1; this.log(`${p.name} takes ${k}`); return true; }
  async barStep(p) { T.turns++; p.lean = null; this.sync(p); /* last turn's drink has worn off, after the draw */ const k = await p.policy.orderDrink(this, p); if (k) await this.drink(p, k); }
}
class GB extends Game { async barStep(p) { T.turns++; const n = p.stats.drinks || 0; await super.barStep(p); if ((p.stats.drinks || 0) > n) { T.drinkTurns++; T.used[p.lastDrink] = (T.used[p.lastDrink] || 0) + 1; } } }
class Bot extends GreedyBot {
  constructor(mode) { super(); this.mode = mode; }
  orderDrink(g, p) { const m = this.mode, can = (k) => g.canDrink(p, k); if (m === 'none') return null;
    if (m === 'coffee-idle') { const sell = g.hot(p).some((a) => a.bornTurn !== g.turnNo); return !sell && good(p.trader) && can('espresso') ? 'espresso' : null; } // Coffee only on a turn with nothing to sell
    if (m === 'energy' || m === 'coffee' || m === 'stiff') { const k = { energy: 'energy', coffee: 'espresso', stiff: 'alcohol' }[m]; return can(k) ? k : null; }
    const t = p.trader, r = g.rivals(p)[0], ok = good(t) && g.abilityOn(p), selling = g.hot(p).some((a) => a.bornTurn !== g.turnNo && !(a.bullOnly && !(g.saleBonus() > 0)));
    // rough worth of each, in $M: a point of Ethos is $10M on a sale; two more looks at the deck; two more faces against a Calamity
    const threat = r.hand.length >= 2 && (p.invest.length >= 1 || p.cash >= 300) ? 1 : 0.4, eth = ok ? Math.min(1, t.ethos || 0) * 10 : 0;
    const V = { energy: ok && selling ? 10 * EUP - (EDOWN ? 6 : 0) : 0,
      espresso: (ok && p.deck.length >= 4 ? 4.5 * CUP : 0) - (selling ? eth * CETH : 0) - ((t && t.eq) ? 6 * threat * CPAT : 0),
      alcohol: (t && !t.disgraced ? 14 * threat : 0) - (selling ? eth : 0) - (ok && (t.logos || 1) > 1 ? 4 : 0) };
    const best = Object.keys(V).filter(can).sort((a, b) => V[b] - V[a])[0]; return best && (V[best] > 0 || m === 'always') ? best : null; }
}
const recsOf = (i) => DECKS === 'starters' ? (i & 2 ? ['degen', 'devotion'] : ['devotion', 'degen']) : ['shuffle', 'shuffle'];
const res = { noWin: 0, first: 0, rounds: 0, wins: {}, games: {}, starter: {}, seat: { A: 0, B: 0 }, dW: 0, dN: 0 };
for (let i = 0; i < GAMES; i++) { const recs = recsOf(i);
  const players = [0, 1].map((j) => ({ name: 'AB'[j], recipe: recs[j], starter: null, policy: BUILT ? new GreedyBot() : new Bot(j ? PB : PA) })); if (BUILT && ABSTAIN) players[0].policy.orderDrink = () => null; if (i % 2) players.push(players.shift());
  const g = BUILT ? new GB({ players, seed: SEED + i, rules: PA === 'nobar' ? { bar: false } : {} }) : new G({ players, seed: SEED + i, rules: { bar: true } }); await g.run();
  if (!g.winner) { res.noWin++; continue; } res.rounds += g.turnNo; if (g.winner === g.order[0]) res.first++; res.seat[g.winner.name]++;
  for (const p of g.players) { res.games[p.recipe] = (res.games[p.recipe] || 0) + 1; if (g.winner === p) res.wins[p.recipe] = (res.wins[p.recipe] || 0) + 1; const S = res.starter[p.starter] ||= { g: 0, w: 0, n: g.players.find((q) => q === p) && p.starter }; S.g++; if (g.winner === p) S.w++; }
}
const pct = (a, b) => (b ? (a / b * 100).toFixed(1) + '%' : 'n/a'), won = GAMES - res.noWin;
const op = Object.entries(res.starter).map(([k, v]) => [k, Math.round(v.w / v.g * 100)]).sort((a, b) => b[1] - a[1]);
console.log(`\n== ${DECKS} · ${BUILT ? (PA === 'nobar' ? 'NO MACHINE' : 'THE DRINKS AS BUILT') : `THE LEAN · A ${PA} · B ${PB} · energy +${EUP}/−${EDOWN} · coffee +${CUP}/−${CETH}/−${CPAT}${REPEAT ? ' · repeats allowed' : ''}`} · ${GAMES} games`);
console.log(`   rounds ${(res.rounds / won).toFixed(2)} · going first ${pct(res.first, won)} · ` + Object.keys(res.games).sort().map((k) => `${k} ${pct(res.wins[k] || 0, res.games[k])}`).join(' · ') + ` · no winner ${res.noWin}`);
if (BUILT && ABSTAIN) console.log(`   B (drinks) beats A (never drinks) in ${pct(res.seat.B, won)}`);
if (!BUILT && PA !== PB) console.log(`   B (${PB}) beats A (${PA}) in ${pct(res.seat.B, won)}`);
console.log(`   a drink on ${pct(T.drinkTurns, T.turns)} of turns · ` + ['espresso', 'energy', 'alcohol'].map((k) => `${k} ${pct(T.used[k] || 0, T.drinkTurns)}`).join(' · '));
console.log(`   openers: ` + op.map(([k, v]) => `${k} ${v}`).join(' · '));
