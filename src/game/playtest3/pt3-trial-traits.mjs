#!/usr/bin/env node
// NOTE (2026-12-08, later the same day): the three traits are out of the engine (RULES.traits is false; PLAYTEST3.md, "The traits
// out: built"). --pairs still plays the game as built. --points, --whole and --stronger change ATTRS, which the engine no longer
// reads (--points now prints +0.0 on every line), and --drinks presses by a table of traits that are gone: for the drinks as they
// are, pt3-trial-eight.mjs --only dr. Kept as the record of what was measured.
// TRIAL (2026-12-08, early): a Trader that is drawn, and what a point of a trait is worth. Sim only; reads the engine, changes nothing.
// Michelle: "what if the player doesn't select their Trader and they draw one instead?" and "are the 3 traits not allowing us to
// tune the trader's chances of winning? Hopium Hops should only be the best drink for some traders, not all."
//   node pt3-trial-traits.mjs --pairs [--games 4000]
//        the General shuffle as built (dealt): every Trader against every other. What a draw can do to a player.
//   node pt3-trial-traits.mjs --points [--games 10000] [--mode general|starter] [--only <trader key>]
//        one trait a point higher or lower on a Trader's card (ATTRS, changed in memory for that game only), against a rival Trader at
//        random, on the same seeds as the card as printed. starter: the Trader's own deck against the other. All ten take a while
//        (700,000 games at the default): --only runs one Trader.
//   node pt3-trial-traits.mjs --drinks [--games 50000]
//        the vending machine in the General shuffle: a bot that presses by its Trader (BEST below, from --points; then its lowest
//        trait) against a bot that presses Hopium Hops
//   node pt3-trial-traits.mjs --discount 1.5 [--games 36000] [--mode general|starter]
//        Brent Crude's discount in coins of $10M (2 as built): the number in a Trader's own rule, for scale beside a trait
//   node pt3-trial-traits.mjs --whole [--mode general|starter] [--line n] [--games 20000] [--tgames 36000]
//        the three traits as a whole. Her next message: "if the traits only make about a point difference then they probably
//        aren't worth having or they need redesigned, right?" Tables with the cards as printed, with every Trader at 2 2 2, with
//        no traits and no vending machine (Insight 1, Influence 0, Nerve 0, no coins), and as printed with no vending machine;
//        then duels between Traders at random with one trait at 4 against the same trait at 1 (the other two at 2 for both), and all
//        three at 4 against all three at 1. --line runs one line of the list (they are long: 36,000 games a table by default).
//   node pt3-trial-traits.mjs --stronger [--mode general|starter] [--line n]
//        the same duels and the table with two traits made stronger, to see what a redesign could reach: Insight DIGS (the cards
//        looked at and not taken go to the bottom of the deck, for everyone: Marisol's own rule today) and Influence talks an
//        offer up by $50M (rules.inflOffer; $25M as built). A trial: neither is the rule.
//   --seed N (1)
import { Game, GreedyBot, ROSTER, byKey, makeRng } from './pt3-sim.js';
import { ATTRS } from '../rcana/set/trinity.js';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; }, has = (k) => process.argv.includes('--' + k);
const SEED = +arg('seed', 1), MODE = arg('mode', 'general'), T = ROSTER.shuffle;
const nm = (k) => byKey[k].name.replace(/^The /, ''), pct = (w, n) => (w / n * 100).toFixed(1);
const bot = (name, recipe, starter, P = GreedyBot) => ({ name, recipe, starter, policy: new P() });

if (has('pairs')) {
  const GAMES = +arg('games', 4000), W = {}; for (const a of T) W[a] = {}; let k = 0;
  for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++, k++) { const a = T[i], b = T[j]; let wa = 0, n = 0;
    for (let x = 0; x < GAMES; x++) { const players = [bot('GREEDY A', 'shuffle', a), bot('GREEDY B', 'shuffle', b)]; if (x % 2) players.push(players.shift());
      const r = await new Game({ players, seed: SEED + k * 100000 + x, rules: {} }).run(); if (!r.winner) continue; n++; if (r.winner === 'GREEDY A') wa++; }
    W[a][b] = wa / n * 100; W[b][a] = 100 - W[a][b]; }
  const avg = (a) => T.filter((b) => b !== a).reduce((s, b) => s + W[a][b], 0) / (T.length - 1), order = [...T].sort((a, b) => avg(b) - avg(a));
  console.log(`The General shuffle, dealt: every Trader against every other · ${GAMES} games a pairing (about ${(196 * Math.sqrt(0.25 / GAMES)).toFixed(1)} points either way by chance) · seed ${SEED}`);
  console.log(''.padEnd(12) + order.map((x) => nm(x).slice(0, 6).padStart(7)).join('') + '    all');
  for (const a of order) console.log(nm(a).padEnd(12) + order.map((b) => (a === b ? '·' : W[a][b].toFixed(0)).padStart(7)).join('') + '   ' + avg(a).toFixed(1));
  const all = []; for (const a of T) for (const b of T) if (a !== b) all.push([W[a][b], a, b]); all.sort((x, y) => x[0] - y[0]);
  console.log('the worst draws: ' + all.slice(0, 6).map(([p, a, b]) => `${nm(a)} against ${nm(b)} ${p.toFixed(1)}%`).join(' · '));
  console.log(`of the ${all.length} seatings: ${all.filter(([p]) => p >= 45 && p <= 55).length} between 45% and 55% · ${all.filter(([p]) => p < 42).length} under 42%`);
  process.exit(0);
}

if (has('points')) {
  const GAMES = +arg('games', 10000), ONLY = arg('only', null), deckOf = (k) => (ROSTER.devotion.includes(k) ? 'devotion' : 'degen');
  const V = [['Insight +1', 'logos', 1], ['Influence +1', 'ethos', 1], ['Nerve +1', 'pathos', 1], ['Insight -1', 'logos', -1], ['Influence -1', 'ethos', -1], ['Nerve -1', 'pathos', -1]];
  const series = async (x, attr, d) => { let bits = '';
    for (let i = 0; i < GAMES; i++) { const recs = MODE === 'general' ? ['shuffle', 'shuffle'] : [deckOf(x), deckOf(x) === 'devotion' ? 'degen' : 'devotion'];
      const players = [bot('GREEDY A', recs[0], x), bot('GREEDY B', recs[1], null)]; if (i % 2) players.push(players.shift());
      const keep = attr ? ATTRS[x][attr] : 0; if (attr) ATTRS[x][attr] = keep + d; let g; try { g = new Game({ players, seed: SEED + i, rules: {} }); } finally { if (attr) ATTRS[x][attr] = keep; }
      const r = await g.run(); bits += r.winner ? (r.winner === 'GREEDY A' ? '1' : '0') : '-'; }
    return bits; };
  const paired = (a, b) => { let up = 0, dn = 0, n = 0; for (let i = 0; i < a.length; i++) { if (a[i] === '-' || b[i] === '-') continue; n++; if (b[i] === '1' && a[i] === '0') up++; if (b[i] === '0' && a[i] === '1') dn++; } return [(up - dn) / n * 100, Math.sqrt(up + dn - (up - dn) ** 2 / n) / n * 100]; };
  console.log(`One printed point of a trait · ${MODE === 'general' ? 'the General shuffle, dealt' : 'own starter deck against the other'} · ${GAMES} games a line on the same seeds (${SEED}) · change in win rate, in points (± one standard error)`);
  console.log('Trader       I F N  printed | ' + V.map(([l]) => l.padStart(13)).join(' '));
  const sums = V.map(() => []);
  for (const x of (MODE === 'general' ? T : [...ROSTER.devotion, ...ROSTER.degen])) { if (ONLY && ONLY !== x) continue; const A = ATTRS[x], base = await series(x, null, 0), won = [...base].filter((c) => c === '1').length, n = [...base].filter((c) => c !== '-').length;
    let line = `${nm(x).padEnd(12)} ${A.logos} ${A.ethos} ${A.pathos}  ${pct(won, n).padStart(5)}%  |`;
    for (let v = 0; v < V.length; v++) { const [, attr, d] = V[v]; if (A[attr] + d < 1) { line += '·'.padStart(14); continue; } const [dd, se] = paired(base, await series(x, attr, d)); sums[v].push([dd, se]); line += `${(dd >= 0 ? '+' : '') + dd.toFixed(1)} ±${se.toFixed(1)}`.padStart(14); }
    console.log(line); }
  if (!ONLY) console.log('the ten together'.padEnd(29) + '|' + sums.map((s) => { const m = s.reduce((a, p) => a + p[0], 0) / s.length, se = Math.sqrt(s.reduce((a, p) => a + p[1] ** 2, 0)) / s.length; return `${(m >= 0 ? '+' : '') + m.toFixed(2)} ±${se.toFixed(2)}`.padStart(14); }).join(''));
  process.exit(0);
}

if (has('drinks')) {
  const GAMES = +arg('games', 50000);
  // the button worth most to each Trader in the General shuffle, by --points (2026-12-08): Tea is liquid80, Hops energy
  const BEST = { unicornio: 'liquid80', gato: 'energy', investigadora: 'liquid80', monje: 'liquid80', diablito: 'energy', celebridad: 'liquid80', abuela: 'coffee', garth: 'energy', prospector: 'coffee', bot: 'liquid80' };
  const room = (g, p, k) => { const s = g.rules.slot || {}, at = s.attr || {}; return !s.stack || ((p.sips || {})[at[k]] || 0) < s.stack; };
  class Hops extends GreedyBot { picks(g, p) { return ['energy', 'liquid80', 'coffee'].find((k) => room(g, p, k)); } }
  class ByTrader extends GreedyBot { picks(g, p) { const k = BEST[p.trader && p.trader.key] || 'energy'; return room(g, p, k) ? k : ['energy', 'liquid80', 'coffee'].find((x) => room(g, p, x)); } }
  // the lowest of the three as they stand, printed and drunk; level ones go Nerve, then Influence, then Insight
  class Lowest extends GreedyBot { picks(g, p) { const t = p.trader || {}, s = p.sips || {}; const v = [['liquid80', (t.eq || 0) + (s.pathos || 0)], ['energy', (t.ethos || 0) + (s.ethos || 0)], ['coffee', (t.logos || 0) + (s.logos || 0)]].filter(([k]) => room(g, p, k)); v.sort((a, b) => a[1] - b[1]); return v.length ? v[0][0] : 'energy'; } }
  console.log(`The vending machine in the General shuffle, dealt · against a bot that presses Hopium Hops · ${GAMES} games a line (about ${(196 * Math.sqrt(0.25 / GAMES)).toFixed(2)} points either way by chance) · seed ${SEED}`);
  for (const [label, P] of [['the button worth most to its Trader', ByTrader], ['its lowest trait', Lowest]]) { let w = 0, n = 0;
    for (let i = 0; i < GAMES; i++) { const players = [bot('GREEDY A', 'shuffle', null, P), bot('GREEDY B', 'shuffle', null, Hops)]; if (i % 2) players.push(players.shift());
      const r = await new Game({ players, seed: SEED + i, rules: {} }).run(); if (!r.winner) continue; n++; if (r.winner === 'GREEDY A') w++; }
    console.log(`    a bot that presses ${label.padEnd(36)} wins ${(w / n * 100).toFixed(2)}% (${w}/${n})`); }
  process.exit(0);
}

if (has('discount')) {
  const GAMES = +arg('games', 36000), OFF = +arg('discount', 2), st = {}; let dev = 0, n = 0;
  for (let i = 0; i < GAMES; i++) { const recs = MODE === 'general' ? ['shuffle', 'shuffle'] : i % 2 ? ['degen', 'devotion'] : ['devotion', 'degen'];
    const players = [bot('GREEDY A', recs[0], null), bot('GREEDY B', recs[1], null)]; if (MODE === 'general') for (let r = 0; r < i % 2; r++) players.push(players.shift());
    const g = new Game({ players, seed: SEED + i, rules: {} }); for (const p of g.players) if (p.trader && p.trader.key === 'prospector') p.trader.discount = OFF;
    const r = await g.run(); if (!r.winner) continue; n++; for (const p of r.players) { const s = (st[p.starter] ||= { g: 0, w: 0 }); s.g++; if (p.name === r.winner) { s.w++; if (p.recipe === 'devotion') dev++; } } }
  const rows = Object.entries(st).sort((a, b) => b[1].w / b[1].g - a[1].w / a[1].g), pc = rows.map(([, s]) => s.w / s.g * 100);
  console.log(`Brent Crude pays $${OFF * 10}M less for an Asset ($20M as built) · ${MODE === 'general' ? 'the General shuffle, dealt' : 'Devotion against Degen'} · ${n} games · seed ${SEED}${MODE === 'general' ? ` · best to worst ${(pc[0] - pc[pc.length - 1]).toFixed(1)} points` : ` · Devotion wins ${pct(dev, n)}%`}`);
  console.log('    ' + rows.map(([k, s]) => `${nm(k)} ${pct(s.w, s.g)}`).join(' · ')); process.exit(0);
}
if (has('whole') || has('stronger')) {
  const DG = +arg('games', 20000), TG = arg('tgames', null), LINE = arg('line', null), MODES = has('mode') ? [MODE] : ['general', 'starter'];
  const KEEP = JSON.parse(JSON.stringify(ATTRS)), setAll = (f) => { for (const k of Object.keys(ATTRS)) Object.assign(ATTRS[k], f ? f(KEEP[k]) : KEEP[k]); };
  class Dig extends Game { async turnDraw(p) { const n = Math.min(this.logos(p), p.deck.length); // Game.turnDraw, with Marisol's last line for everyone
    if (n > 1) { const seen = p.deck.slice(0, n); const pick = p.policy.pickDraw ? await p.policy.pickDraw(this, p, seen) : seen[0];
      if (pick && pick !== seen[0] && seen.includes(pick)) { p.deck.splice(p.deck.indexOf(pick), 1); p.deck.unshift(pick); p.stats.logosPicks = (p.stats.logosPicks || 0) + 1; }
      p.stats.logosLooks = (p.stats.logosLooks || 0) + 1; p.deck.push(...p.deck.splice(1, n - 1)); }
    return await this.draw(p); } }
  const table = async (mode, G, rules, flat) => { setAll(flat); const GAMES = +(TG || (mode === 'general' ? 36000 : 24000)), st = {}; let dev = 0, n = 0, rounds = 0, by4 = 0, first = 0;
    for (let i = 0; i < GAMES; i++) { const recs = mode === 'general' ? ['shuffle', 'shuffle'] : i % 2 ? ['degen', 'devotion'] : ['devotion', 'degen'];
      const players = [bot('GREEDY A', recs[0], null), bot('GREEDY B', recs[1], null)]; if (mode === 'general') for (let r = 0; r < i % 2; r++) players.push(players.shift());
      const g = new G({ players, seed: SEED + i, rules }), r = await g.run(); if (!r.winner) continue; n++; rounds += r.turns; if (r.turns <= 4) by4++; if (g.order[0] === g.winner) first++;
      for (const p of r.players) { const s = (st[p.starter] ||= { g: 0, w: 0 }); s.g++; if (p.name === r.winner) { s.w++; if (p.recipe === 'devotion') dev++; } } }
    setAll(null); const rows = Object.entries(st).sort((a, b) => b[1].w / b[1].g - a[1].w / a[1].g), pc = rows.map(([, s]) => s.w / s.g * 100);
    return `${mode === 'starter' ? `Devotion ${pct(dev, n)}% · ` : ''}${(rounds / n).toFixed(2)} rounds · over by round 4: ${pct(by4, n)}% · the player who goes first wins ${pct(first, n)}% · best to worst ${(pc[0] - pc[pc.length - 1]).toFixed(1)} points · ${n} games\n      ` + rows.map(([k, s]) => `${nm(k)} ${pct(s.w, s.g)}`).join(' · '); };
  const duel = async (mode, G, rules, hi, lo) => { let w = 0, n = 0;
    for (let i = 0; i < DG; i++) { const rng = makeRng(SEED * 7919 + i); let a, b, recs;
      if (mode === 'general') { a = T[Math.floor(rng() * T.length)]; do { b = T[Math.floor(rng() * T.length)]; } while (b === a); recs = ['shuffle', 'shuffle']; }
      else { recs = (i >> 1) % 2 ? ['degen', 'devotion'] : ['devotion', 'degen']; a = ROSTER[recs[0]][Math.floor(rng() * 5)]; b = ROSTER[recs[1]][Math.floor(rng() * 5)]; }
      const players = [bot('GREEDY A', recs[0], a), bot('GREEDY B', recs[1], b)]; if (i % 2) players.push(players.shift());
      Object.assign(ATTRS[a], hi); Object.assign(ATTRS[b], lo); let g; try { g = new G({ players, seed: SEED + i, rules }); } finally { Object.assign(ATTRS[a], KEEP[a]); Object.assign(ATTRS[b], KEEP[b]); }
      const r = await g.run(); if (!r.winner) continue; n++; if (r.winner === 'GREEDY A') w++; }
    return `${pct(w, n)}% of ${n}`; };
  const two = { logos: 2, ethos: 2, pathos: 2 }, four = { logos: 4, ethos: 4, pathos: 4 }, one = { logos: 1, ethos: 1, pathos: 1 }, TR = [['Insight', 'logos'], ['Influence', 'ethos'], ['Nerve', 'pathos']], JOBS = [];
  for (const mode of MODES) { const M = mode === 'general' ? 'General shuffle' : 'starter decks';
    if (has('whole')) {
      JOBS.push([`${M} · table, the cards as printed`, () => table(mode, Game, {}, null)]);
      JOBS.push([`${M} · table, every Trader 2 2 2`, () => table(mode, Game, {}, () => two)]);
      JOBS.push([`${M} · table, no traits (Insight 1, Influence 0, Nerve 0) and no vending machine`, () => table(mode, Game, { purse: 0 }, () => ({ logos: 1, ethos: 0, pathos: 0 }))]);
      JOBS.push([`${M} · table, as printed with no vending machine`, () => table(mode, Game, { purse: 0 }, null)]);
      for (const [l, k] of TR) JOBS.push([`${M} · ${l} 4 against 1, the other two at 2`, () => duel(mode, Game, {}, { ...two, [k]: 4 }, { ...two, [k]: 1 })]);
      JOBS.push([`${M} · all three at 4 against all three at 1`, () => duel(mode, Game, {}, four, one)]);
      JOBS.push([`${M} · 2 2 2 against 2 2 2 (a check: 50%)`, () => duel(mode, Game, {}, two, two)]);
    } else {
      JOBS.push([`${M} · Insight 4 against 1, Insight digs`, () => duel(mode, Dig, {}, { ...two, logos: 4 }, { ...two, logos: 1 })]);
      JOBS.push([`${M} · Influence 4 against 1, talks up $50M`, () => duel(mode, Game, { inflOffer: 50 }, { ...two, ethos: 4 }, { ...two, ethos: 1 })]);
      JOBS.push([`${M} · all three at 4 against all three at 1, both stronger`, () => duel(mode, Dig, { inflOffer: 50 }, four, one)]);
      JOBS.push([`${M} · table, the cards as printed, both stronger`, () => table(mode, Dig, { inflOffer: 50 }, null)]);
    } }
  console.log(`${has('whole') ? 'The three traits as a whole' : 'Two traits made stronger (a trial: Insight digs, Influence talks up $50M)'} · duels ${DG} games a line, Traders at random · seed ${SEED}`);
  for (let j = 0; j < JOBS.length; j++) { if (LINE != null && +LINE !== j) continue; console.log(`${String(j).padStart(2)}  ${JOBS[j][0].padEnd(62)} ${await JOBS[j][1]()}`); }
  process.exit(0);
}
console.log('one of --pairs, --points, --drinks, --discount N, --whole, --stronger (see the head of this file)');
