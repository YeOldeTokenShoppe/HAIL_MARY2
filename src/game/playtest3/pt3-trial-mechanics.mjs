#!/usr/bin/env node
// TRIAL (2026-12-03): WHICH MECHANICS EARN THEIR PLACE? Sim only; nothing here changes the rules.
// (The same day, later: the cut list this trial led to is built into the engine. "As it stands" is now that game, and the lines
// that take out what is already gone change nothing. The numbers of the trial itself are in PLAYTEST3.md.)
// Michelle, of the review's "about two dozen mechanics in a seven-round game": "Which ones should i get rid of?"
// Two measures, on the engine as it stands, seats balanced, the same seeds on every line (so compare a line with its control):
//   without   A plays as the bots do but never uses one thing; B is the standard bot. A's share of the wins, against the
//             control's (both standard), is what that decision is worth to the bots. A share near the control's means a player
//             can ignore the mechanic and lose nothing; a share above it means using it costs them. It says nothing of
//             whether the thing is fun, and a bot that plays a mechanic badly makes it look worse than it is.
//   removed   the mechanic is taken out for both players: what the game is then (length, early endings, the decks' split).
//             A line that takes cards out leaves the decks that much thinner; nothing is put in their place.
//   node pt3-trial-mechanics.mjs [--games 4000] [--only without|removed] [--rows "Location|Relic"] [--deck devotion|degen|shuffle]
//   --deck: A plays that deck in every game (the lines of one Location or Trader only mean something for the deck that carries it).
//   --deck shuffle: both draw from the General shuffle.
import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const { Game, GreedyBot } = await import(pathToFileURL(path.join(HERE, 'pt3-sim.js')).href);
const ARGV = process.argv.slice(2); const arg = (k, d) => (ARGV.includes(k) ? ARGV[ARGV.indexOf(k) + 1] : d);
const GAMES = +arg('--games', 4000), ONLY = arg('--only', ''), DECK = arg('--deck', ''), ROWS = arg('--rows', '').split('|').filter(Boolean);
const want = (label) => !ROWS.length || ROWS.some((r) => label.includes(r));
class Without extends GreedyBot { // the standard bot, less the actions `skip` names (it still waits for a better round, as the standard bot does)
  constructor(skip, extra = {}) { super(); this.skip = skip || (() => false); Object.assign(this, extra); }
  main(g, p) { let best = null, bs = -1; for (const a of g.legalActions(p)) { if (a.t !== 'pass' && (this.skip(a) || this.holdsFor(g, p, a))) continue; const s = this.score(g, p, a); if (s > bs) { bs = s; best = a; } } return best; } }
const play = (type) => (a) => a.t === 'play' && a.c.type === type, card = (...keys) => (a) => a.t === 'play' && keys.includes(a.c.key);
const WITHOUT = [
  ['control: both standard', () => new GreedyBot()],
  ['never prays the Hail Mary', () => new Without((a) => a.t === 'hail')],
  ['never plays a Calamity', () => new Without(play('hazard'))],
  ['never spends a Miracle', () => new Without(null, { useMiracle: () => false })],
  ['never plays a Grace', () => new Without(play('grace'))],
  ['never equips a Relic', () => new Without(play('artifact'))],
  ['never waits for a better round to sell', () => new Without(null, { holdsFor: () => false })],
  ['never plays an Opportunity', () => new Without(play('event'))],
  ['never uses the vending machine', () => new Without(null, { pulls: () => false })],
  ['never holds an offer (takes every one)', () => new Without(null, { takeOffer: () => true })],
  ['never pawns a card (Pawn Shop)', () => new Without(null, { pawnCard: () => null })],
  ['never uses a Limit Order', () => new Without(null, { useLimit: () => false })],
  ['never bets at the Prediction Market', () => new Without(null, { placeBet: () => null })],
  ['never plays a Remedy or pays to clear', () => new Without((a) => a.t === 'payclear' || play('remedy')(a))],
  ['never gives a card (a good deed)', () => new Without((a) => a.t === 'gift')],
  ['never plays The Short', () => new Without((a) => a.t === 'play' && !!a.c.short)],
  ['never becomes another Trader', () => new Without(play('trader'))],
  ['never uses cold storage (The Catacombs)', () => new Without(null, { coldMove: () => null })],
  ['never uncorks The Cellar', () => new Without((a) => a.t === 'uncork')],
  ['never visits a Location', () => new Without(play('location'))],
  // one Location at a time: run these with --deck (Devotion carries the first three, Degen the last two)
  ['never visits The Nativity', () => new Without(card('nacimiento'))],
  ['never visits the Chart Cathedral', () => new Without(card('catedral'))],
  ['never visits the Pawn Shop', () => new Without(card('pawn'))],
  ['never visits the Prediction Market', () => new Without(card('predict'))],
  ['never visits The Catacombs', () => new Without(card('catacumbas'))],
];
const strip = (out) => (g) => { for (const d of new Set(g.players.map((p) => p.deck))) for (let i = d.length - 1; i >= 0; i--) if (out(d[i])) d.splice(i, 1);
  for (const p of g.players) for (let i = p.hand.length - 1; i >= 0; i--) if (out(p.hand[i])) { p.hand.splice(i, 1); if (p.deck.length) p.hand.push(p.deck.shift()); } };
const ofType = (...types) => (c) => types.includes(c.type), ofKey = (...keys) => (c) => keys.includes(c.key);
const std = () => new GreedyBot(), noUncork = () => new Without((a) => a.t === 'uncork');
// trait3 'none', not '': with no third trait at all the engine pays cash for the third drink again (the old Liquidity), which is another game.
// Scandal as the only state: a strike on a Trader already in scandal does nothing more (no disgrace, so no Saving Face). Every Trader's cred is 2.
class OneState extends Game { async credDamage(p, n, why) { const t = p.trader; if (t && t.credNow != null && t.credNow < t.cred) return; return super.credDamage(p, n, why); } }
const CUTS = { earnedHalo: false, trait3: 'none', nerveOffer: false, apparitionGift: '' }; // the rules of the cut list (see PLAYTEST3.md, 2026-12-03)
const REMOVED = [
  ['as it stands', {}, null, std],
  ['no good deeds', { earnedHalo: false }, null, std],
  ['a Calamity is no strike (no scandal, no disgrace)', { calamityStrikes: false }, null, std],
  ['scandal only (no disgrace, no Saving Face)', {}, null, std, OneState],
  ['Influence does not carry a Calamity past Nerve', { trait3: 'none' }, null, std],
  ['no second offer for Nerve', { nerveOffer: false }, null, std],
  ['an apparition gives a Miracle only (no extra action)', { apparitionGift: '' }, null, std],
  ['no vending machine', { bar: false }, null, std],
  ['no uncorking', {}, null, noUncork],
  ['no Trader cards in the decks (you keep who you open as)', {}, strip(ofType('trader')), std],
  ['no Catacombs (no cold storage)', {}, strip(ofKey('catacumbas')), std],
  ['no Pawn Shop, no Prediction Market', {}, strip(ofKey('pawn', 'predict')), std],
  ['no Locations in the decks', {}, strip(ofType('location')), std],
  ['the cut list, less the apparition change', { ...CUTS, apparitionGift: 'action+miracle' }, strip(ofType('trader', 'location')), noUncork, OneState],
  ['the cut list together', CUTS, strip(ofType('trader', 'location')), noUncork, OneState],
];
async function series(mkA, mkB, rules, tweak, G = Game) { let aw = 0, n = 0, rounds = 0, r4 = 0, dev = 0, first = 0;
  for (let i = 0; i < GAMES; i++) { const [da, db] = DECK === 'shuffle' ? ['shuffle', 'shuffle'] : DECK ? [DECK, DECK === 'devotion' ? 'degen' : 'devotion'] : [['devotion', 'degen'], ['degen', 'devotion']][Math.floor(i / 2) % 2];
    const A = { name: 'A', recipe: da, policy: mkA() }, B = { name: 'B', recipe: db, policy: mkB() };
    const g = new G({ players: i % 2 ? [B, A] : [A, B], seed: 14000 + i, rules }); if (tweak) tweak(g); const r = await g.run(); if (!r.winner) continue; n++;
    if (r.winner === 'A') aw++; rounds += r.turns; if (r.turns <= 4) r4++; if (r.winnerIdx === 0) first++; if (g.players.find((p) => p.name === r.winner).recipe === 'devotion') dev++; }
  return { a: 100 * aw / n, rounds: rounds / n, r4: 100 * r4 / n, dev: 100 * dev / n, first: 100 * first / n }; }
const pm = (196 * Math.sqrt(0.25 / GAMES)).toFixed(1);
if (ONLY !== 'removed') { console.log(`\nA PLAYER WHO NEVER USES IT, against the standard bot${DECK === 'shuffle' ? ' · the General shuffle' : DECK ? ` · A plays ${DECK} in every game` : ''} · ${GAMES} games a line (about ±${pm} points)`);
  for (const [label, mk] of WITHOUT) { if (!want(label)) continue; const r = await series(mk, std, {}, null); console.log(`${label.padEnd(42)} wins ${r.a.toFixed(1)}% · ${r.rounds.toFixed(2)} rounds`); } }
if (ONLY !== 'without') { console.log(`\nTAKEN OUT FOR BOTH PLAYERS${DECK === 'shuffle' ? ' · the General shuffle' : ''} · ${GAMES} games a line`);
  for (const [label, rules, tweak, mk, G] of REMOVED) { if (!want(label)) continue; const r = await series(mk, mk, rules, tweak, G); console.log(`${label.padEnd(56)} ${r.rounds.toFixed(2)} rounds · over by round 4 ${r.r4.toFixed(1)}% · first player ${r.first.toFixed(1)}%${DECK === 'shuffle' ? '' : ` · Devotion ${r.dev.toFixed(1)}%`}`); } }
