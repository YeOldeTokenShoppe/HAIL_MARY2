#!/usr/bin/env node
// TRIAL (2026-11-27): THE VENDING MACHINE IS A SLOT MACHINE. Sim only: nothing here changes pt3-sim.js or the set.
//   Once a turn, for the stake and no action, the machine drops whatever the die says (SLOT in pt3-sim.js).
//   --a / --b    always · never · behind (pulls when poorer than the rival; the engine's bot) · ahead · half (every other turn)
//   --stake 2    coins ($10M each)      --jackpot 10    coins      --table eat,eat,refund,coffee,energy,beer,candle,jackpot
//   --nolucky    The Gambler's Lucky Streak does not count on the machine's die
//   node pt3-trial-slot.mjs --games 6000 --decks starters|shuffle --a never --b always
import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const SIM = process.env.PT3_SIM || path.join(HERE, 'pt3-sim.js');
const { Game, GreedyBot, RULES, SLOT } = await import(pathToFileURL(SIM).href);
const ARGV = process.argv.slice(2); const arg = (k, d) => { const i = ARGV.indexOf('--' + k); return i < 0 ? d : ARGV[i + 1]; }; const flag = (k) => ARGV.includes('--' + k);
const GAMES = +arg('games', 6000), SEED = +arg('seed', 818100), DECKS = arg('decks', 'starters'), PA = arg('a', 'never'), PB = arg('b', 'always');
const slot = { ...SLOT, stake: +arg('stake', SLOT.stake), jackpot: +arg('jackpot', SLOT.jackpot), lucky: !flag('nolucky'), table: arg('table', SLOT.table.join(',')).split(',') };
class Bot extends GreedyBot { constructor(m) { super(); this.m = m; }
  pulls(g, p, lead) { const m = this.m, d = lead ? g.netWorth(p) - g.netWorth(lead) : 0; return m === 'always' ? true : m === 'never' ? false : m === 'behind' ? d < 0 : m === 'ahead' ? d >= 0 : g.turnNo % 2 === 0; } }
const recsOf = (i) => DECKS === 'starters' ? (i & 2 ? ['degen', 'devotion'] : ['devotion', 'degen']) : ['shuffle', 'shuffle'];
const R = { won: 0, B: 0, rounds: 0, haz: 0, st: {}, by: {} }; const T = { A: {}, B: {} };
for (let i = 0; i < GAMES; i++) { const recs = recsOf(i);
  const players = [0, 1].map((j) => ({ name: 'AB'[j], recipe: recs[j], starter: null, policy: new Bot(j ? PB : PA) })); if (i % 2) players.push(players.shift());
  const g = new Game({ players, seed: SEED + i, rules: { ...RULES, slot } }); await g.run();
  for (const p of g.players) { R.haz += p.stats.hazPlayed || 0; const t = T[p.name]; for (const [k, v] of Object.entries(p.stats)) if (k.startsWith('pull')) t[k] = (t[k] || 0) + v;
    const S = R.st[p.starter] ||= { g: 0, w: 0, pulls: 0 }; S.g++; S.pulls += p.stats.pulls || 0; if (g.winner === p) S.w++;
    const jb = (p.stats.pull_jackpot || 0) > 0 ? 'jackpot' : (p.stats.pulls || 0) > 0 ? 'pulled' : 'none'; const J = R.by[jb] ||= { g: 0, w: 0 }; J.g++; if (g.winner === p) J.w++; }
  if (!g.winner) continue; R.won++; R.rounds += g.turnNo; if (g.winner.name === 'B') R.B++; }
const pct = (a, b) => (b ? (a / b * 100).toFixed(1) + '%' : 'n/a'), per = (n) => (n / GAMES).toFixed(2);
console.log(`\n== ${DECKS} · stake $${slot.stake * 10}M · jackpot $${slot.jackpot * 10}M · [${slot.table.join(' ')}]${slot.lucky ? '' : ' · no Lucky Streak'} · A ${PA} · B ${PB} · ${GAMES} games`);
console.log(`   B (${PB}) beats A (${PA}) in ${pct(R.B, R.won)} · rounds ${(R.rounds / R.won).toFixed(2)} · Calamities landing ${per(R.haz)} a game`);
for (const n of 'AB') { const t = T[n]; if (t.pulls) console.log(`   ${n}: pulls ${per(t.pulls)} a game · net $${(t.pullNet / t.pulls).toFixed(1)}M a pull · ` + slot.table.filter((k, i, a) => a.indexOf(k) === i).map((k) => `${k} ${per(t['pull_' + k] || 0)}`).join(' · ')); }
console.log('   wins by what the machine did for them: ' + Object.entries(R.by).map(([k, v]) => `${k} ${pct(v.w, v.g)} (${v.g})`).join(' · '));
console.log('   openers (win %, pulls a game): ' + Object.entries(R.st).map(([k, v]) => [k, Math.round(v.w / v.g * 100), (v.pulls / v.g).toFixed(1)]).sort((a, b) => b[1] - a[1]).map(([k, w, n]) => `${k} ${w} (${n})`).join(' · '));
