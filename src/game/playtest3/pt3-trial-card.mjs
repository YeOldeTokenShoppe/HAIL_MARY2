// ONE CARD, TESTED (2026-12-17; the per-card test tool of "RL80 Trading Card Game, what a complete TCG needs"). For a new card, or any card:
// how often the bot plays it when it can, and whether the player who plays it wins more often than the one who does not. The General
// shuffle, bot against bot, the eight Traders against each other. A card the bot never plays is a card the bot cannot value: teach the bot
// (GreedyBot.score) before trusting the rest. A card far above the others in "wins when played" is a card to look at.
//   node pt3-trial-card.mjs --card ponzi --games 2000         one card
//   node pt3-trial-card.mjs --all --games 2000                 every card of the deck pool, sorted by its link to winning
import { Game, GreedyBot, ROSTER, DECK_POOL, byKey } from './pt3-sim.js';
const A = Object.fromEntries(process.argv.slice(2).map((a, i, r) => a.startsWith('--') ? [a.slice(2), r[i + 1] && !r[i + 1].startsWith('--') ? r[i + 1] : true] : []).filter((x) => x.length));
const N = +(A.games || 2000), keys = A.all ? DECK_POOL : String(A.card || '').split(',').filter(Boolean);
if (!keys.length || keys.some((k) => !byKey[k])) { console.log('Give --card <key> (one of: ' + DECK_POOL.join(', ') + ') or --all'); process.exit(1); }
const S = Object.fromEntries(keys.map((k) => [k, { offered: 0, chose: 0, games: 0, playedGames: 0, playedWins: 0, heldGames: 0, heldWins: 0 }]));
class Spy extends GreedyBot { main(g, p) { const L = g.legalActions(p); const can = new Set(L.filter((a) => a.t === 'play' && S[a.c.key]).map((a) => a.c.key)); const a = super.main(g, p);
    for (const k of can) S[k].offered++; if (a && a.t === 'play' && S[a.c.key]) S[a.c.key].chose++; return a; } }
const T = ROSTER.shuffle;
for (let i = 0; i < N; i++) { const players = [{ name: 'A', recipe: 'shuffle', starter: T[i % 8], policy: new Spy() }, { name: 'B', recipe: 'shuffle', starter: T[(i * 3 + 1) % 8 === i % 8 ? (i + 1) % 8 : (i * 3 + 1) % 8], policy: new Spy() }];
  const g = new Game({ players, seed: 50000 + i }); const played = new Map(); const act = g.act.bind(g);
  g.act = async (p, a) => { const r = await act(p, a); if (r !== false && a && a.t === 'play' && S[a.c.key]) { if (!played.has(a.c.key)) played.set(a.c.key, new Set()); played.get(a.c.key).add(p); } return r; };
  await g.run(); if (!g.winner) continue;
  for (const k of keys) { S[k].games++; const who = played.get(k); if (!who) continue; for (const p of who) { S[k].playedGames++; if (p === g.winner) S[k].playedWins++; } } }
const pct = (a, b) => (b ? (100 * a / b).toFixed(1) + '%' : '-');
const rows = keys.map((k) => ({ k, s: S[k], win: S[k].playedGames ? S[k].playedWins / S[k].playedGames : 0 })).sort((x, y) => y.win - x.win);
console.log(`${N} games, General shuffle, bot against bot. "Wins when played": how often the player who played the card won (50% is neutral; a player who is`);
console.log('behind plays some cards more, so read it as a pointer, not proof).');
console.log('  card                     type       played in   chosen when playable   wins when played');
for (const { k, s } of rows) console.log(`  ${byKey[k].name.padEnd(24)} ${byKey[k].type.padEnd(10)} ${pct(s.playedGames, s.games * 2).padStart(9)} of seats  ${pct(s.chose, s.offered).padStart(9)}             ${pct(s.playedWins, s.playedGames).padStart(7)}`);
