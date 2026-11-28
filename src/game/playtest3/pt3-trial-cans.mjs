#!/usr/bin/env node
// NOTE (2026-11-27): this ran against pt3-sim.js as it was on 2026-11-26 (the bar's drinks). The cans are in the engine now,
// so it will not run against the current engine unchanged. Its results are in PLAYTEST3.md.
// TRIAL (2026-11-27): A CAN ON THE DESK. The vending machine as a held, visible, one-shot shield. Sim only: pt3-sim.js is not
// changed (this script loads a patched copy of it from the temp folder, with one hook where a Calamity is about to land).
//
//   Once on your turn, if your desk has no can, you may take one from the machine (free, no action). It sits on your desk, in view,
//   and does nothing until the harm it covers arrives; then you open it, and it is spent.
//     Coffee       (Logos · insight)    a FRAUD played on you fails (Rug Pull, Quantum Hack, Exit Scam)
//     Stiff Drink  (Pathos · nerve)     a CONDITION played on you fails (Bear Market, Tax Collector, Liquidity Trap, Scandal, The Inferno)
//     RL80 Energy  (Ethos · character)  a strike does not land: your Trader keeps their standing (the Calamity itself still lands)
//   A can is opened only when needed: after the Sacred Heart and the Pathos roll have had their chance.
//   --stock N    N of each drink for each player in a game (0: no limit)            default 1
//   --rival respect|pop|ignore   does a bot play a Calamity into a can that will stop it?  default pop (only with a second one behind it)
//   --flat N    a can goes flat (is gone, unopened) at the start of your Nth turn after it reached your desk (0: it keeps)   default 0
//   --gift       BUY YOUR RIVAL A DRINK: in place of taking one, put a can on your rival's empty desk; it earns your Trader the halo
//   --a / --b    none · smart · coffee · stiff · energy (which can each seat takes)
//   node pt3-trial-cans.mjs --games 12000 --decks starters|shuffle --a none --b smart
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { pathToFileURL, fileURLToPath } from 'node:url'; import path from 'node:path';
const HERE = path.dirname(fileURLToPath(import.meta.url));
let src = readFileSync(path.join(HERE, 'pt3-sim.js'), 'utf8'); const ANCHOR = '        if (c.hit) { // a fraud: it happens once and is over';
if (src.split(ANCHOR).length !== 2) throw new Error('pt3-sim.js has changed: the landing hook has no place');
src = src.replace(ANCHOR, '        if (this.canStops && await this.canStops(t, c, p)) { p.discard.push(c); return true; }\n' + ANCHOR)
  .replace(/from '\.\.\/rcana\/set\/([a-z]+\.js)'/g, (_, f) => `from '${pathToFileURL(path.join(HERE, '..', 'rcana', 'set', f)).href}'`);
const TMP = path.join(tmpdir(), 'pt3-trial-cans'); mkdirSync(TMP, { recursive: true }); const copy = path.join(TMP, `pt3-sim.cans.${process.pid}.mjs`); writeFileSync(copy, src); // one copy a run, so runs side by side do not collide
const { Game, GreedyBot } = await import(pathToFileURL(copy).href);
const ARGV = process.argv.slice(2); const arg = (k, d) => { const i = ARGV.indexOf('--' + k); return i < 0 ? d : ARGV[i + 1]; }; const flag = (k) => ARGV.includes('--' + k);
const GAMES = +arg('games', 8000), SEED = +arg('seed', 616100), DECKS = arg('decks', 'starters'), PA = arg('a', 'smart'), PB = arg('b', 'smart'), STOCK = +arg('stock', 1), RIVAL = arg('rival', 'pop'), GIFT = flag('gift'), FLAT = +arg('flat', 0);
const KINDS = ['coffee', 'stiff', 'energy'], covers = (k, c) => (k === 'coffee' && !!c.hit) || (k === 'stiff' && !c.hit);
const T = { taken: {}, opened: {}, gifts: 0, halos: 0, wasted: 0, flat: 0 };
class G extends Game {
  // the rival can see the can. respect: it never plays into one. pop: it plays into one only with a second Calamity of that kind behind it. ignore: it plays as if the can were not there.
  canHit(t, c) { if (RIVAL !== 'ignore' && t.can && covers(t.can, c)) { const me = this.active; if (RIVAL === 'respect' || !me || me === t || me.hand.filter((x) => x.type === 'hazard' && covers(t.can, x)).length < 2) return false; } return super.canHit(t, c); }
  async canStops(t, c, p) { if (!t.can || !covers(t.can, c)) return false; T.opened[t.can] = (T.opened[t.can] || 0) + 1; this.log(`${t.name} opens the ${t.can}: ${c.name} fails`); t.can = null; return true; }
  async strike(t, why) { if (t.can === 'energy' && t.trader && !t.trader.disgraced) { T.opened.energy = (T.opened.energy || 0) + 1; this.log(`${t.name} opens the RL80 Energy: no strike (${why})`); t.can = null; return; } return super.strike(t, why); }
  left(p, k) { return STOCK ? STOCK - ((p.had || {})[k] || 0) : 1; }
  async barStep(p) { if (FLAT && p.can && this.turnNo - p.canTurn >= FLAT) { p.can = null; T.flat++; this.log(`${p.name}'s can has gone flat`); }
    const mode = p.policy.mode; if (mode === 'none') return; const r = this.rivals(p)[0], have = KINDS.filter((k) => this.left(p, k) > 0); if (!have.length) return;
    // buy your rival a drink: once, for the halo, when their desk is empty (it uses this turn's visit to the machine)
    if (GIFT && this.rules.earnedHalo && p.trader && !p.trader.earned && !p.trader.disgraced && !r.can) { const mine = (k) => p.hand.filter((c) => c.type === 'hazard' && covers(k, c)).length;
      const k = [...have].sort((a, b) => (a === 'energy') - (b === 'energy') || mine(a) - mine(b)).sort((a, b) => mine(a) - mine(b))[0]; (p.had ||= {})[k] = (p.had[k] || 0) + 1; r.can = k; r.canTurn = this.turnNo; T.gifts++; if (this.earnHalo(p, 'gift')) T.halos++; this.log(`${p.name} buys ${r.name} a ${k}`); return; }
    if (p.can) return; const k = p.policy.pickCan(this, p, have); if (!k) return; (p.had ||= {})[k] = (p.had[k] || 0) + 1; p.can = k; p.canTurn = this.turnNo; T.taken[k] = (T.taken[k] || 0) + 1; this.log(`${p.name} takes a ${k} from the machine`); }
}
class Bot extends GreedyBot {
  constructor(mode) { super(); this.mode = mode; }
  pickCan(g, p, have) { const m = this.mode; if (KINDS.includes(m)) return have.includes(m) ? m : null;
    const t = p.trader, goodNow = !!t && !t.disgraced && (t.credNow == null || t.credNow >= t.cred), here = (k) => p.hazards.some((h) => h.key === k);
    // what each kind of harm would cost right now, roughly, in $M
    const V = { coffee: Math.max(Math.min(75, p.cash), p.invest.length ? 90 : 0), stiff: 40 + (['bear', 'taxman', 'trap', 'escandalo', 'infierno'].filter((k) => !here(k)).length >= 3 ? 20 : 0), energy: goodNow ? 25 + 12 * ((t.ethos || 0) + (t.earned ? 1 : 0)) : 0 };
    const k = [...have].sort((a, b) => V[b] - V[a])[0]; return V[k] > 0 ? k : null; }
}
const recsOf = (i) => DECKS === 'starters' ? (i & 2 ? ['degen', 'devotion'] : ['devotion', 'degen']) : ['shuffle', 'shuffle'];
const res = { noWin: 0, first: 0, rounds: 0, wins: {}, games: {}, starter: {}, seat: { A: 0, B: 0 }, hazPlayed: 0, hazHeld: 0 };
for (let i = 0; i < GAMES; i++) { const recs = recsOf(i);
  const players = [0, 1].map((j) => ({ name: 'AB'[j], recipe: recs[j], starter: null, policy: new Bot(j ? PB : PA) })); if (i % 2) players.push(players.shift());
  const g = new G({ players, seed: SEED + i }); await g.run();
  for (const p of g.players) { res.hazPlayed += p.stats.hazPlayed || 0; if (p.can) T.wasted++; }
  if (!g.winner) { res.noWin++; continue; } res.rounds += g.turnNo; if (g.winner === g.order[0]) res.first++; res.seat[g.winner.name]++;
  for (const p of g.players) { res.games[p.recipe] = (res.games[p.recipe] || 0) + 1; if (g.winner === p) res.wins[p.recipe] = (res.wins[p.recipe] || 0) + 1; const S = res.starter[p.starter] ||= { g: 0, w: 0 }; S.g++; if (g.winner === p) S.w++; }
}
const pct = (a, b) => (b ? (a / b * 100).toFixed(1) + '%' : 'n/a'), won = GAMES - res.noWin, per = (n) => (n / GAMES).toFixed(2), sum = (o) => Object.values(o).reduce((s, n) => s + n, 0);
const op = Object.entries(res.starter).map(([k, v]) => [k, Math.round(v.w / v.g * 100)]).sort((a, b) => b[1] - a[1]);
console.log(`\n== ${DECKS} · A CAN ON THE DESK · A ${PA} · B ${PB} · stock ${STOCK || 'no limit'} · rival: ${RIVAL}${FLAT ? ' · flat after ' + FLAT + ' turns' : ''}${GIFT ? ' · buy your rival a drink' : ''} · ${GAMES} games`);
console.log(`   rounds ${(res.rounds / won).toFixed(2)} · going first ${pct(res.first, won)} · ` + Object.keys(res.games).sort().map((k) => `${k} ${pct(res.wins[k] || 0, res.games[k])}`).join(' · ') + ` · no winner ${res.noWin}`);
if (PA !== PB) console.log(`   B (${PB}) beats A (${PA}) in ${pct(res.seat.B, won)}`);
console.log(`   a game: cans taken ${per(sum(T.taken))} (${KINDS.map((k) => `${k} ${per(T.taken[k] || 0)}`).join(' · ')}) · opened ${per(sum(T.opened))} (${KINDS.map((k) => `${k} ${per(T.opened[k] || 0)}`).join(' · ')}) · gone flat ${per(T.flat)} · still on a desk at the end ${per(T.wasted)} · Calamities played ${per(res.hazPlayed)}${GIFT ? ` · drinks bought for the rival ${per(T.gifts)}, halos from them ${per(T.halos)}` : ''}`);
console.log(`   openers: ` + op.map(([k, v]) => `${k} ${v}`).join(' · '));
