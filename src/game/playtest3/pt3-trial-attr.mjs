#!/usr/bin/env node
// (2026-12-01: this file now runs the NEW OPENING with Liquid80 as cash; the first trial's lines are in PLAYTEST3.md.)
// TRIAL (2026-11-30): A DRINK FOR EACH ATTRIBUTE (SLOT_ATTR in pt3-sim.js). Sim only.
// Liquid80 lends Ethos, Coffee Logos, Energy Pathos: `boost` points until the end of your next turn. Eat and jackpot faces as now.
// Each line is 2 bots: A's habit against B's. Habits: never · liquid80 · coffee · energy (always that button) · wise (Liquid80
// with an Asset to sell, Energy when in good standing with nothing to sell, else Coffee).
//   node pt3-trial-attr.mjs --games 3000 --jackpot 10
import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const { Game, GreedyBot, RULES, SLOT, SLOT_ATTR } = await import(pathToFileURL(path.join(HERE, 'pt3-sim.js')).href);
const ARGV = process.argv.slice(2); const arg = (k, d) => { const i = ARGV.indexOf('--' + k); return i < 0 ? d : +ARGV[i + 1]; }; const GAMES = arg('games', 3000), JP = arg('jackpot', SLOT.jackpot);
class Bot extends GreedyBot { constructor(m) { super(); this.m = m; } pulls() { return this.m !== 'never'; }
  picks(g, p) { if (this.m !== 'wise') return this.m; return p.invest.length ? 'liquid80' : p.trader && !p.trader.disgraced ? 'energy' : 'coffee'; } }
async function run(slot, ma, mb, more = {}) { let won = 0, B = 0; const st = {};
  for (let i = 0; i < GAMES; i++) { const recs = i & 2 ? ['degen', 'devotion'] : ['devotion', 'degen'];
    const players = [['A', ma], ['B', mb]].map(([name, m], j) => ({ name, recipe: recs[j], starter: null, policy: new Bot(m) })); if (i % 2) players.push(players.shift());
    const g = new Game({ players, seed: 818100 + i, rules: { ...RULES, slot, ...more } }); await g.run(); if (!g.winner) continue; won++; if (g.winner.name === 'B') B++;
    const b = g.players.find((p) => p.name === 'B'); for (const k of ['pulls', 'ethosPaid', 'eqSaves', 'logosPicks', 'sip_ethos', 'sip_logos', 'sip_pathos', 'sip_cash', 'sipCashM']) st[k] = (st[k] || 0) + (b.stats[k] || 0); }
  return { w: B / won * 100, st }; }
const line = (label, r) => console.log(`${label.padEnd(34)} B wins ${r.w.toFixed(1)}% · a game: Ethos paid $${(r.st.ethosPaid / GAMES).toFixed(0)}M · Calamities blocked ${(r.st.eqSaves / GAMES).toFixed(2)} · Logos picks ${(r.st.logosPicks / GAMES).toFixed(2)} · Liquid80 cash $${((r.st.sipCashM || 0) / GAMES).toFixed(0)}M a game · drinks L/C/E ${[r.st.sip_cash || r.st.sip_ethos, r.st.sip_logos, r.st.sip_pathos].map((n) => ((n || 0) / GAMES).toFixed(1)).join('/')}`);
const NEW = { liquidity: true, prayer: { liq: 2.5, base: 10, candles: 2 } };
console.log(`THE NEW OPENING (Liquidity $100M + $25M a point, no sale bonus) with LIQUID80 AS CASH (d8 x $10M) · jackpot $${JP * 10}M · $5M a go · ${GAMES} games a line`);
{ const s = { ...SLOT_ATTR, jackpot: JP };
  for (const m of ['liquid80', 'coffee', 'energy', 'wise']) line(`never vs ${m}`, await run(s, 'never', m, NEW));
  for (const [a, b] of [['liquid80', 'coffee'], ['liquid80', 'energy'], ['coffee', 'energy']]) line(`${a} vs ${b}`, await run(s, a, b, NEW)); }
