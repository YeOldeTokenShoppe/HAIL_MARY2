import * as m from './pt3-sim.js';
if (process.env.SF) m.RULES.safeFloor = +process.env.SF; if (process.env.INC) for (const k of Object.keys(m.byKey)) if (m.byKey[k].risk === 'safe' && !m.byKey[k].income) m.byKey[k].income = +process.env.INC;
const N = +process.env.N || 1500, R = m.ROSTER.shuffle;
// LEANING: the standard bot, but when it buys an Asset it buys one of the leaning kind if it can
class Lean extends m.GreedyBot { constructor(kind) { super(); this.kind = kind; }
  main(g, p) { const a = super.main(g, p); if (a && a.t === 'play' && a.c.type === 'asset' && a.c.risk !== this.kind) { const alt = g.legalActions(p).filter((x) => x.t === 'play' && x.c.type === 'asset' && x.c.risk === this.kind && !this.holdsFor(g, p, x)).sort((x, y) => this.score(g, p, y) - this.score(g, p, x))[0]; if (alt) return alt; } return a; } }
const res = {};
for (const kind of ['safe', 'growth', 'speculative']) { let w = 0, n = 0;
  for (let i = 0; i < N; i++) { const players = [{ name: 'A', recipe: 'shuffle', starter: R[i % 8], policy: new Lean(kind) }, { name: 'B', recipe: 'shuffle', starter: R[(i * 3 + 1) % 8], policy: new m.GreedyBot() }]; if (i % 2) players.push(players.shift());
    const g = new m.Game({ players, seed: 7000 + i }); await g.run(); if (!g.winner) continue; n++; if (g.winner.name === 'A') w++; }
  res[kind] = (100 * w / n).toFixed(1) + '%'; }
console.log(`leans ${JSON.stringify(res)} (SF=${process.env.SF ?? '-'} INC=${process.env.INC ?? '-'})`);
