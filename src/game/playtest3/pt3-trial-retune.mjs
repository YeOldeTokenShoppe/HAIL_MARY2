#!/usr/bin/env node
// BOT'S BUILT DECKS, RETUNED (2027-01-01), after a Remedy could answer from the hand. Reads the engine, changes nothing.
// The aims are the decks' own (pt3-sim.js): Standard about even against the Standard decks and the Devotion starter; Hard about two in three.
//   node pt3-trial-retune.mjs --table [--games 4000] [--decks f.json]      every deck against that field (f.json: { std: {...}, hard: {...} }, lists of keys)
//   node pt3-trial-retune.mjs --aim --level std|hard --deck income|longshots|raider --run 1 --steps 40 --games 1500 --goal 50 --out f.json [--decks f.json]
//       walks a deck toward --goal a swap at a time, as few swaps as it takes, keeping the deck's character (THEMES: pt3-trial-optimise.mjs)
import { readFileSync, writeFileSync } from 'node:fs';
import { Game, GreedyBot, ROSTER, BOT_DECKS, BOT_DECKS_HARD, DECK_POOL, DECK_RULES, checkDeck, byKey, makeRng } from './pt3-sim.js';
const A = Object.fromEntries(process.argv.slice(2).map((a, i, r) => a.startsWith('--') ? [a.slice(2), r[i + 1] && !r[i + 1].startsWith('--') ? r[i + 1] : true] : []).filter((x) => x.length));
const T = ROSTER.custom, KEYS = ['income', 'longshots', 'raider'];
const D = { std: Object.fromEntries(KEYS.map((k) => [k, BOT_DECKS[k].keys])), hard: Object.fromEntries(KEYS.map((k) => [k, BOT_DECKS_HARD[k].keys])) };
if (A.decks) { const f = JSON.parse(readFileSync(A.decks, 'utf8')); for (const l of ['std', 'hard']) Object.assign(D[l], f[l] || {}); }
const field = (not) => [...KEYS.filter((k) => k !== not).map((k) => ({ name: BOT_DECKS[k].name, deck: D.std[k] })), { name: 'Devotion', recipe: 'devotion' }, ...(A.degen ? [{ name: 'Degen', recipe: 'degen' }] : [])]; // Degen is left out: every deck beats it six games in ten, so it only flatters them (--degen puts it back)
async function versus(keys, opp, n, seed) { let w = 0, m = 0, r = 0; for (let i = 0; i < n; i++) { const a = i % 8, b = (a + 1 + Math.floor(i / 8) % 7) % 8; // every pair of different Traders in turn
    const pl = [{ name: 'A', deck: keys, starter: T[a], policy: new GreedyBot() }, { name: 'B', ...(opp.deck ? { deck: opp.deck } : { recipe: opp.recipe }), starter: T[b], policy: new GreedyBot() }]; if (Math.floor(i / 56) % 2) pl.reverse();
    const g = new Game({ players: pl, seed: seed + i }); await g.run(); if (!g.winner) continue; m++; r += g.turnNo; if (g.winner.name === 'A') w++; } return { w, m, r, p: w / m }; }
// the mean over the field, each opponent weighing the same
async function score(keys, F, n, seed) { let s = 0; for (const o of F) s += (await versus(keys, o, Math.round(n / F.length), seed)).p; return 100 * s / F.length; }
const kind = (k) => byKey[k].type === 'asset' ? byKey[k].risk : byKey[k].type, many = (k, t) => k.filter((x) => kind(x) === t).length;
const THEMES = { income: (k) => many(k, 'safe') >= 11 && !many(k, 'speculative'), longshots: (k) => many(k, 'speculative') >= 10 && many(k, 'grace') >= 5, raider: (k) => many(k, 'hazard') >= 7 };
const show = (x) => x.toFixed(1).padStart(5);
if (A.table) { const n = +(A.games || 4000); for (const l of ['std', 'hard']) for (const k of KEYS) { const d = D[l][k], F = field(l === 'std' ? k : null), c = checkDeck(d); let s = 0, r = 0, m = 0, out = '';
  for (const o of F) { const v = await versus(d, o, n, +(A.seed || 5200000)); s += v.p; r += v.r; m += v.m; out += ` · ${o.name} ${show(100 * v.p)}`; }
  console.log(`${l.padEnd(4)} ${(l === 'std' ? BOT_DECKS : BOT_DECKS_HARD)[k].name.padEnd(18)} ${show(100 * s / F.length)}%  (${c.assets} Assets, ${c.calamities} Calamities, ${many(d, 'remedy')} Remedies, ${(r / m).toFixed(1)} rounds${c.ok ? '' : ', ILLEGAL'}${THEMES[k](d) ? '' : ', OFF THEME'})${out}`); } }
if (A.aim) { const k = A.deck, l = A.level, n = +(A.games || 1500), goal = +A.goal, rng = makeRng(+A.run * 7919 + KEYS.indexOf(k) * 31 + (l === 'hard' ? 5 : 0)), F = field(l === 'std' ? k : null), from = D[l][k]; let deck = [...from]; const swaps = [];
  const cur = await score(deck, F, 6000, 7700000); let at = cur;
  const ok = (d) => checkDeck(d).ok && THEMES[k](d);
  for (let s = 0; s < +(A.steps || 40) && Math.abs(at - goal) > 0.7; s++) { const c = checkDeck(deck).count; let d, out, inn;
    do { const i = Math.floor(rng() * deck.length), add = DECK_POOL.filter((x) => (c[x] || 0) < DECK_RULES.copies && x !== deck[i]); out = deck[i]; inn = add[Math.floor(rng() * add.length)]; d = [...deck]; d.splice(i, 1); d.push(inn); } while (!ok(d));
    const seed = 8000000 + +A.run * 100000 + s * 2000, a = await score(deck, F, n, seed), b = await score(d, F, n, seed), want = Math.sign(goal - at); if (want * (b - a) < 1.2) continue;
    const e = await score(d, F, 6000, 7700000); if (Math.abs(e - goal) < Math.abs(at - goal) - 0.4) { deck = d; at = e; swaps.push([out, inn, +e.toFixed(1)]); } }
  const fresh = await score(deck, F, 12000, 9100000 + +A.run * 20000); writeFileSync(A.out, JSON.stringify({ level: l, deck: k, run: +A.run, start: cur, at, fresh, swaps, keys: deck }));
  console.log(`${l} ${k} run ${A.run}: ${show(cur)} → ${show(at)} (fresh games ${show(fresh)}) · ${swaps.length} swaps: ${swaps.map(([o, i]) => `${byKey[o].name} → ${byKey[i].name}`).join(', ')}`); }
// --try "tortilla>junk,gato>tattoo;rewind>gato"   sets of swaps for one deck, each on the same games as the deck as it is
if (A.try) { const k = A.deck, l = A.level, F = field(l === 'std' ? k : null), n = +(A.games || 12000), seed = +(A.seed || 6100000);
  for (const set of ['', ...A.try.split(';')]) { const d = [...D[l][k]]; for (const s of set.split(',').filter(Boolean)) { const [o, i] = s.split('>'), at = d.indexOf(o); if (at < 0) throw new Error('not in the deck: ' + o); d[at] = i; }
    const c = checkDeck(d); console.log(`${l} ${k} ${(set || 'as it is').padEnd(44)} ${show(await score(d, F, n, seed))}%${c.ok && THEMES[k](d) ? '' : '  NOT ALLOWED ' + c.errors.join('; ')}`); } }
