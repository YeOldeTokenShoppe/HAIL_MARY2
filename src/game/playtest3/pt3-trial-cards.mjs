#!/usr/bin/env node
// SURVEY (2026-12-01): WHICH CARDS PULL THEIR WEIGHT? Sim only, the bots' own play. For every card a player draws: how often it is
// then used (bought, played, opened, equipped, given), and how the players who used it at least once fared against those who drew
// it and never did. Low use = a card the bots would rather not spend a turn on. (A bot's taste is not a person's: read it as a lead.)
//   node pt3-trial-cards.mjs --games 3000 --decks starters|shuffle
import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const { Game, GreedyBot, RULES } = await import(pathToFileURL(path.join(HERE, 'pt3-sim.js')).href);
const ARGV = process.argv.slice(2); const arg = (k, d) => { const i = ARGV.indexOf('--' + k); return i < 0 ? d : ARGV[i + 1]; }; const GAMES = +arg('games', 3000), DECKS = arg('decks', 'starters');
const C = {}; const row = (c) => C[c.key] ||= { name: c.name, type: c.type === 'event' ? (c.played ? 'opportunity' : 'fate') : c.type === 'hazard' ? 'calamity' : c.type, drawn: 0, used: 0, gU: 0, wU: 0, gN: 0, wN: 0 };
for (let i = 0; i < GAMES; i++) { const recs = DECKS === 'starters' ? (i & 2 ? ['degen', 'devotion'] : ['devotion', 'degen']) : ['shuffle', 'shuffle'];
  const players = [0, 1].map((j) => ({ name: 'AB'[j], recipe: recs[j], starter: null, policy: new GreedyBot() })); if (i % 2) players.push(players.shift());
  const g = new Game({ players, seed: 818100 + i, rules: { ...RULES } }); const seen = new Map(g.players.map((p) => [p, new Map()]));
  const note = (p, c, k) => { if (!c || !c.key) return; const m = seen.get(p); const e = m.get(c) || { d: 0, u: 0, c }; e[k]++; m.set(c, e); };
  for (const p of g.players) for (const c of p.hand) note(p, c, 'd');
  g.hooks = { onDraw: (p, c) => note(p, c, 'd'), onAction: (p, a, before, result) => { if (!result) return; const c = a.c || (a.t === 'uncork' ? a.a : null); if (c && (a.t === 'play' || a.t === 'gift' || a.t === 'uncork')) note(p, c, 'u'); } };
  await g.run(); if (!g.winner) continue;
  for (const p of g.players) { const perKey = {}; for (const e of seen.get(p).values()) { const r = row(e.c); r.drawn += e.d ? 1 : 0; r.used += e.u ? 1 : 0; if (e.d) { const k = perKey[e.c.key] ||= { u: false }; if (e.u) k.u = true; } }
    for (const [key, k] of Object.entries(perKey)) { const r = C[key]; if (k.u) { r.gU++; if (g.winner === p) r.wU++; } else { r.gN++; if (g.winner === p) r.wN++; } } } }
const rows = Object.values(C).filter((r) => r.type !== 'trader' && r.drawn > GAMES * 0.02).map((r) => ({ ...r, use: r.used / r.drawn * 100, wu: r.gU ? r.wU / r.gU * 100 : NaN, wn: r.gN > 40 ? r.wN / r.gN * 100 : NaN })).sort((a, b) => a.use - b.use);
console.log(`${DECKS} · ${GAMES} games · least used first\n` + rows.map((r) => `${r.name.padEnd(22)} ${r.type.padEnd(11)} used ${r.use.toFixed(0).padStart(3)}% of the times drawn · wins ${isNaN(r.wu) ? ' n/a' : r.wu.toFixed(0) + '%'} when used, ${isNaN(r.wn) ? 'n/a' : r.wn.toFixed(0) + '%'} when drawn and not`).join('\n'));
