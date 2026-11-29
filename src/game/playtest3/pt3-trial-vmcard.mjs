#!/usr/bin/env node
// TRIAL (2026-11-28): THE VENDING MACHINE AS A CARD, WITH ONE EFFECT. Sim only: nothing here changes pt3-sim.js or the set.
//   A "Vending Machine" card (its own card type) is in the deck, --copies to a deck (in the General shuffle, twice that in the one
//   deck). Playing it is the Play a card action and opens the machine. While a machine is open, put the stake in once a turn (no
//   action) and the die decides:    1-3 nothing · 4-5 Hopium Hops · 6 Coffee · 7 Energy drink · 8 coin jackpot
//   EVERY DRINK DOES THE SAME THING, MORE OR LESS OF IT: it stands on your desk, and your next Asset sale pays that much more.
//   One drink on the desk: a new one replaces a weaker one; a weaker or equal one drops and is wasted.
//   --use shared (an open machine serves both players) · owner (only the player who opened it) · always (no card: the machine is
//         there from the first turn, as on the table now, with these outcomes)
//   --drinks 20,40,60 ($M: hops, coffee, energy)   --stake 2   --jackpot 10 (coins of $10M)   --table eat,eat,eat,hops,hops,coffee,energy,jackpot
//   --free      opening the machine takes no action          --keen 70   how much a bot wants to open it (when it takes an action)
//   --a / --b   never (neither opens nor pulls) · behind (pulls when poorer than the rival) · always
//   node pt3-trial-vmcard.mjs --games 6000 --decks starters|shuffle --use shared --copies 2 --a never --b behind
import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const SIM = process.env.PT3_SIM || path.join(HERE, 'pt3-sim.js');
const { Game, GreedyBot, RULES, SLOT } = await import(pathToFileURL(SIM).href);
const ARGV = process.argv.slice(2); const arg = (k, d) => { const i = ARGV.indexOf('--' + k); return i < 0 ? d : ARGV[i + 1]; };
const GAMES = +arg('games', 6000), SEED = +arg('seed', 818100), DECKS = arg('decks', 'starters'), PA = arg('a', 'never'), PB = arg('b', 'behind');
const KEEN = +arg('keen', 70); // how much a bot wants to open the machine (a main action)
const FREE = ARGV.includes('--free');
const USE = arg('use', 'shared'), COPIES = +arg('copies', 2), DR = arg('drinks', '20,40,60').split(',').map(Number);
const DRINK = { hops: DR[0], coffee: DR[1], energy: DR[2] };
const slot = { ...SLOT, stake: +arg('stake', 2), jackpot: +arg('jackpot', 10), table: arg('table', 'eat,eat,eat,hops,hops,coffee,energy,jackpot').split(',') };
const T = { opened: 0, openRound: 0, wasted: 0, drunk: 0, drunkM: 0 };
class G extends Game {
  constructor(o) { super(o); if (USE === 'always') return;
    const decks = this.shared ? [this.players[0].deck] : this.players.map((p) => p.deck);
    for (const d of decks) for (let i = 0; i < COPIES * (this.shared ? 2 : 1); i++) d.splice(Math.floor(this.rng() * (d.length + 1)), 0, { key: 'vending', name: 'Vending Machine', type: 'vending', cost: 0, text: 'Open it. While it is open, put $20M in once a turn.' }); }
  machineFor(p) { return USE === 'always' ? true : USE === 'shared' ? !!this.vmOpen : !!p.vmOpen; }
  canPull(p) { return this.machineFor(p) && super.canPull(p); }
  legalActionsAll(p) { // --free: opening takes no action (the card goes straight to the table from the hand of a player who wants it)
    if (FREE && p.policy.m !== 'never') for (const c of [...p.hand]) if (c.type === 'vending' && !(USE === 'shared' ? this.vmOpen : p.vmOpen)) { p.hand.splice(p.hand.indexOf(c), 1); p.vmOpen = true; this.vmOpen = p; T.opened++; T.openRound += this.turnNo; p.stats.vmOpened = 1; }
    const A = super.legalActionsAll(p); if (this.armsOnly) return A;
    for (const c of p.hand) if (c.type === 'vending' && !(USE === 'shared' ? this.vmOpen : p.vmOpen)) A.splice(A.length - 1, 0, { t: 'openvm', c }); return A; }
  async act0(p, a) { if (a.t !== 'openvm') return super.act0(p, a); p.hand.splice(p.hand.indexOf(a.c), 1); p.vmOpen = true; this.vmOpen = p; T.opened++; T.openRound += this.turnNo; p.stats.vmOpened = 1;
    this.log(`${p.name} opens a VENDING MACHINE`); return true; }
  async pull(p) { if (!this.canPull(p)) return false; const s = this.rules.slot, st = p.stats; p.liq -= s.stake; p.pulledTurn = this.turnNo; st.pulls = (st.pulls || 0) + 1;
    const roll = Math.min(this.rules.die, this.roll() + (s.lucky ? this.lucky(p) : 0)), out = s.table[roll - 1]; let net = -s.stake;
    if (out === 'jackpot') net += this.collect(p, s.jackpot) ? s.jackpot : 0;
    else if (DRINK[out]) { if (DRINK[out] > (p.drink || 0)) { if (p.drink) T.wasted++; p.drink = DRINK[out]; } else T.wasted++; }
    st['pull_' + out] = (st['pull_' + out] || 0) + 1; st.pullNet = (st.pullNet || 0) + net * this.rules.rate; this.log(`${p.name} puts ${this.m(s.stake)} in the machine: ${out}`); return true; }
  saleBonusFor(p, a) { return super.saleBonusFor(p, a) + ((p && p.drink) || 0); } // the drink on the desk: the next sale pays that much more
  async sell(p, a, wantPros) { const had = p.drink || 0, r = await super.sell(p, a, wantPros);
    if (had && wantPros && !p.invest.includes(a)) { p.drink = 0; T.drunk++; T.drunkM += had; p.stats.drinkM = (p.stats.drinkM || 0) + had; } return r; }
}
class Bot extends GreedyBot { constructor(m) { super(); this.m = m; }
  pulls(g, p, lead) { const m = this.m, d = lead ? g.netWorth(p) - g.netWorth(lead) : 0; return m === 'always' ? true : m === 'never' ? false : d < 0; }
  score(g, p, a) { if (a.t === 'openvm') return this.m === 'never' ? 0 : KEEN; return super.score(g, p, a); } }
const recsOf = (i) => DECKS === 'starters' ? (i & 2 ? ['degen', 'devotion'] : ['devotion', 'degen']) : ['shuffle', 'shuffle'];
const R = { won: 0, B: 0, rounds: 0, haz: 0, opener: { g: 0, w: 0 }, any: 0 }; const P = { A: {}, B: {} };
for (let i = 0; i < GAMES; i++) { const recs = recsOf(i);
  const players = [0, 1].map((j) => ({ name: 'AB'[j], recipe: recs[j], starter: null, policy: new Bot(j ? PB : PA) })); if (i % 2) players.push(players.shift());
  const g = new G({ players, seed: SEED + i, rules: { ...RULES, slot } }); await g.run();
  if (g.vmOpen) R.any++;
  for (const p of g.players) { R.haz += p.stats.hazPlayed || 0; const t = P[p.name]; for (const k of ['pulls', 'pullNet', 'drinkM']) t[k] = (t[k] || 0) + (p.stats[k] || 0); if (p.stats.vmOpened) { R.opener.g++; if (g.winner === p) R.opener.w++; } }
  if (!g.winner) continue; R.won++; R.rounds += g.turnNo; if (g.winner.name === 'B') R.B++; }
const pct = (a, b) => (b ? (a / b * 100).toFixed(1) + '%' : 'n/a'), per = (n) => (n / GAMES).toFixed(2);
console.log(`\n== ${DECKS} · ${USE}${USE === 'always' ? '' : ' · ' + COPIES + ' a deck' + (FREE ? ' · free to open' : '')} · drinks +$${DR.join('/')}M · stake $${slot.stake * 10}M · jackpot $${slot.jackpot * 10}M · A ${PA} · B ${PB} · ${GAMES} games`);
console.log(`   B (${PB}) beats A (${PA}) in ${pct(R.B, R.won)} · rounds ${(R.rounds / R.won).toFixed(2)} · Calamities landing ${per(R.haz)} a game`);
if (USE !== 'always') console.log(`   a machine is opened in ${pct(R.any, GAMES)} of games, in round ${(T.openRound / Math.max(1, T.opened)).toFixed(1)} on average · the player who opened one wins ${pct(R.opener.w, R.opener.g)}`);
for (const n of 'AB') { const t = P[n]; if (t.pulls) console.log(`   ${n}: pulls ${per(t.pulls)} a game · cash a pull $${(t.pullNet / t.pulls).toFixed(1)}M, and $${(t.drinkM / t.pulls).toFixed(1)}M more from drinks = $${((t.pullNet + t.drinkM) / t.pulls).toFixed(1)}M a pull`); }
console.log(`   drinks: used ${per(T.drunk)} a game (worth $${(T.drunkM / Math.max(1, T.drunk)).toFixed(0)}M each) · wasted ${per(T.wasted)} a game`);
