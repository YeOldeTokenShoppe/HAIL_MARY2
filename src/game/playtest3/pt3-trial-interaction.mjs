#!/usr/bin/env node
// TRIAL (2026-12-03): INTERACTION. BUILT the same day: The Short takes no action (rules.shortFree) and the two starter decks are
// evened with stand-ins (pt3-sim.js: EVEN DECKS), which is the line "both decks even, and The Short takes no action" below. So
// this file measures from the game AS IT STOOD when the trial was run: the decks in THEN and shortFree: false. `--now` reads the
// census from the game as it is.
// Michelle: "I think the next thing to address is this item from your list: Thin interaction: open. Good deeds are gone. Calamities
// are up to 3.1 a game from 2.5, but lopsided: Degen plays 2.4 and Devotion 0.6."
//   census   the game as it stands, starter decks: what each deck does to the other (Calamities by card, The Short), what comes back
//            (Nerve, a Sacred Heart, a Remedy, paying to clear), how many turns touch the rival at all, and what stays in the hand.
//   levers   one change at a time on the same seeds, each against "as it stands":
//            · temperament: the bots play a lasting Calamity only while they are behind (GreedyBot.score). `hawk` plays every one it can.
//            · the decks' mix, with the set's own cards standing in for cards not yet made.
//            · the turn: The Short or a Calamity or a Remedy that does not take the main action; a Remedy answered from the hand.
//   node pt3-trial-interaction.mjs [--only census|levers] [--now] [--games 4000] [--rows 0,1,…] [--seed 61000]
// A row reads: length · decks' split · then Devotion / Degen for each count, per player per game. ("answered from the hand" is by the
// deck that was played on.) Findings: PLAYTEST3.md, "Trial: interaction".
import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const { Game, GreedyBot, RECIPES, byKey } = await import(pathToFileURL(path.join(HERE, 'pt3-sim.js')).href);
const ARGV = process.argv.slice(2); const arg = (k, d) => (ARGV.includes(k) ? ARGV[ARGV.indexOf(k) + 1] : d);
const GAMES = +arg('--games', 4000), SEED = +arg('--seed', 61000), ONLY = arg('--only', ''), ROWS = arg('--rows', ''), NOW = ARGV.includes('--now');
// The two starter decks as they stood when the trial was run, in their order (the order is part of the shuffle).
const THEN = { devotion: [['tech',2],['goldbar',1],['cava',2],['plata',1],['bono',1],['stablecoin',1],['nacimiento',1],['catedral',1],['short',1],['index',1],['bluechip',1],['semilla',1],['trap',1],['rug',1],['junk',1],['tortilla',2],['skull',1],['limit',1],['heart',1],['stoploss',1],['rosary',1],['grail',1],['dashboard',1],['tattoo',1],['fineart',1],['cherub',1],['fountain',1],['confession',1],['anima',1],['visitor',1]],
  degen: [['meme',1],['tech',3],['racehorse',1],['perp',1],['bluechip',2],['realestate',1],['jardin',1],['ponzi',1],['oil',1],['taxman',2],['rug',2],['hack',1],['scam',1],['short',2],['escandalo',1],['infierno',1],['stimulus',1],['tortilla',1],['heart',1],['stablecoin',1],['porkbellies',1],['rideordie',1],['lottery',1],['motherboard',1],['limit',1]] };
const clears = (c, h) => c.clears === 'any' || (Array.isArray(c.clears) ? c.clears.includes(h.key) : h.key === c.clears);
// The lab's turn. rules.lab: { short: 'buy' | 'free', cal: 'free', remedy: 'free', react: true }. A 'free' kind is one more kind of
// action in the turn (rules.slots is raised to match), so it is still one a turn. react: a Remedy in the hand that could clear the
// Calamity is discarded to stop it as it is played, before Nerve is rolled (it is played out through the Sacred Heart's own code).
class Lab extends Game {
  catOf(a) { const L = this.rules.lab || {}; if (a.t === 'play' && a.c) { if (a.c.short && L.short === 'buy') return 'buy'; if (a.c.short && L.short === 'free') return 'short'; if (a.c.type === 'hazard' && L.cal === 'free') return 'cal'; if (a.c.type === 'remedy' && L.remedy === 'free') return 'rem'; } return super.catOf(a); }
  async playCard(p, c, choice = {}) { const L = this.rules.lab || {}, t = choice && choice.target;
    if (c.type === 'hazard' && L.react && t && t !== p && !t.artifacts.some((x) => x.key === 'heart')) { const rem = t.hand.find((x) => x.type === 'remedy' && clears(x, c));
      if (rem) { const fake = { key: 'heart', name: rem.name, lab: true }; t.artifacts.push(fake); const u0 = t.policy.useHeart; t.policy.useHeart = async () => true; const r = await super.playCard(p, c, choice); t.policy.useHeart = u0;
        if (t.artifacts.includes(fake)) t.artifacts.splice(t.artifacts.indexOf(fake), 1); else { const i = t.discard.indexOf(fake); if (i >= 0) t.discard.splice(i, 1); t.hand.splice(t.hand.indexOf(rem), 1); t.discard.push(rem); t.stats.reacts = (t.stats.reacts || 0) + 1; }
        return r; } }
    return super.playCard(p, c, choice); } }
// A bot that plays a lasting Calamity whenever it can pay for it, as the standard bot does only while it is behind.
class Hawk extends GreedyBot { score(g, p, a) { const s = super.score(g, p, a); if (a.t === 'play' && a.c.type === 'hazard' && !a.c.hit) { const t = a.choice.target; return Math.max(s, 70 + g.netWorth(t) / 20 - (t.trader ? (t.trader.eq || 0) * 4 : 0) - g.costOf(p, a.c) * g.rules.rate * 0.5); } return s; } }
const plus = (keys) => (r) => [...r, ...keys.map((k) => [k, 1])];
const minus = (keys) => (r) => { const left = [...keys]; return r.map(([k, n]) => { let m = n; while (m > 0 && left.includes(k)) { left.splice(left.indexOf(k), 1); m--; } return [k, m]; }).filter(([, n]) => n > 0); };
const both = (...fs) => (r) => fs.reduce((x, f) => f(x), r);
// 2026-12-04: a bot chooses its drink and weighs Nerve as the roll does, a Calamity that Nerve turns away goes back to its owner's hand
// with its price, Marisol's Nerve is 2 and Eugene's premium is $25M. This file's lines are from before all five: the three rules are
// switched off for them (series, below) and the two numbers are put back on the seated Traders.
const asItWas = (g) => { for (const p of g.players) { const t = p.trader; if (t && t.key === 'investigadora') t.eq = 1; if (t && t.key === 'unicornio') t.premium = 50; } };
async function series({ decks = {}, rules = {}, bots = {}, now = false }, games = GAMES) { if (!now) rules = { shortFree: false, swanLevel: false /* The Black Swan hit both of two level players until 2026-12-04 */, nerveBack: false, botDrink: false, botNerve: false /* and see asItWas */, marketFrom: 1 /* the first Market Report was turned in round 1 until 2026-12-04 */, ...rules }; const D = { devotion: {}, degen: {} }; const add = (r, k, v = 1) => { D[r][k] = (D[r][k] || 0) + v; }; let n = 0, rounds = 0, r4 = 0, dev = 0, first = 0;
  for (let i = 0; i < games; i++) { const [da, db] = [['devotion', 'degen'], ['degen', 'devotion']][Math.floor(i / 2) % 2]; const mk = (r) => (bots[r] === 'hawk' || bots.all === 'hawk' ? new Hawk() : new GreedyBot());
    const A = { name: 'A', recipe: da, policy: mk(da) }, B = { name: 'B', recipe: db, policy: mk(db) }; const keep = {}; if (!now) for (const d of ['devotion', 'degen']) { keep[d] = RECIPES[d]; RECIPES[d] = (decks[d] || ((r) => r))(THEN[d]); }
    let g; try { g = new Lab({ players: i % 2 ? [B, A] : [A, B], seed: SEED + i, rules }); if (!now) asItWas(g); } finally { for (const d of Object.keys(keep)) RECIPES[d] = keep[d]; }
    for (const p of g.players) { const all = [...p.deck, ...p.hand]; p._n0 = { cal: all.filter((c) => c.type === 'hazard').length, rem: all.filter((c) => c.type === 'remedy').length, short: all.filter((c) => c.short).length, size: all.length }; }
    let turn = null; const tt = g.takeTurn.bind(g); g.takeTurn = async (p) => { turn = { p }; const r = await tt(p); const k = p.recipe; add(k, 'turns'); if (turn.touched) add(k, 'touch'); if (turn.couldCal) { add(k, 'couldCal'); if (!turn.cal) { add(k, 'heldCal'); add(k, 'instead: ' + (turn.main || 'no main action')); } } if (turn.couldShort && !turn.short) add(k, 'heldShort'); turn = null; return r; };
    for (const p of g.players) { const m0 = p.policy.main.bind(p.policy); p.policy.main = (gg, pp) => { if (turn && turn.p === pp) { const L = gg.legalActionsAll(pp); if (L.some((a) => a.t === 'play' && a.c.type === 'hazard')) turn.couldCal = true; if (L.some((a) => a.t === 'play' && a.c.short)) turn.couldShort = true; } return m0(gg, pp); }; }
    const pc = g.playCard.bind(g); g.playCard = async (p, c, ch = {}) => { const k = p.recipe, t = ch && ch.target, cal = c.type === 'hazard';
      const b = cal && t ? { eq: t.stats.eqSaves || 0, re: t.stats.reacts || 0, heart: t.artifacts.some((x) => x.key === 'heart'), tc: t.cash, pc: p.cash, inv: t.invest.length, cost: g.costOf(p, c) * g.rules.rate } : null;
      const r = await pc(p, c, ch); if (r === false) return r;
      if (turn && turn.p === p && Game.prototype.catOf.call(g, { t: 'play', c }) === 'main') turn.main = cal ? 'a Calamity' : c.short ? 'The Short' : c.type === 'event' ? 'an Opportunity' : c.type === 'artifact' ? 'a Relic' : c.type === 'grace' ? 'a Grace' : c.type === 'remedy' ? 'a Remedy' : c.type;
      if (cal) { add(k, 'calPlayed'); add(k, 'played ' + c.name); if (turn) { turn.touched = true; turn.cal = true; }
        if ((t.stats.reacts || 0) > b.re) add(k, 'calAnswered'); else if ((t.stats.eqSaves || 0) > b.eq) add(k, 'calNerve'); else if (b.heart && !t.artifacts.some((x) => x.key === 'heart')) add(k, 'calHeart');
        else { add(k, 'calLanded'); add(k, 'landed ' + c.name); c._at = g.turnNo; c._by = k; add(k, 'lostAtOnce', Math.max(0, b.tc - t.cash)); add(k, 'gainedAtOnce', Math.max(0, p.cash - (b.pc - b.cost))); if (t.invest.length < b.inv) add(k, 'assetsTaken'); } }
      if (c.short) { add(k, 'shortPlayed'); if (turn) { turn.touched = true; turn.short = true; } }
      if (c.type === 'remedy') { add(k, 'remPlayed'); if (ch && ch.hazard) add(k, 'remOnCal'); }
      return r; };
    const ch0 = g.clearHazard.bind(g); g.clearHazard = (victim, h, by, why) => { if (h._by) { add(h._by, 'calCleared'); add(h._by, 'calRounds', g.turnNo - h._at); const w = String(why); add(h._by, 'cleared: ' + (/pays \d/.test(w) ? 'the rival paid $30M' : /plays /.test(w) ? 'a Remedy (' + w.replace(/^.* plays /, '') + ')' : /knocks it off/.test(w) ? 'Virgil’s roll' : w.replace(/ —.*$/, '').slice(0, 30))); } return ch0(victim, h, by, why); };
    const r = await g.run(); if (!r.winner) continue; n++; rounds += r.turns; if (r.turns <= 4) r4++; if (r.winnerIdx === 0) first++; if (g.players.find((p) => p.name === r.winner).recipe === 'devotion') dev++;
    for (const p of g.players) { const k = p.recipe, rival = g.players.find((q) => q !== p); add(k, 'games'); add(k, 'shortPaid', p.stats.shortsPaid || 0); add(k, 'shortLost', p.stats.shortsLost || 0); add(k, 'shortOpen', (p.shorts || []).length);
      add(k, 'calInHand', p.hand.filter((c) => c.type === 'hazard').length); add(k, 'shortInHand', p.hand.filter((c) => c.short).length); add(k, 'remInHand', p.hand.filter((c) => c.type === 'remedy').length);
      add(k, 'calDrawn', p._n0.cal - p.deck.filter((c) => c.type === 'hazard').length); add(k, 'remDrawn', p._n0.rem - p.deck.filter((c) => c.type === 'remedy').length); add(k, 'shortDrawn', p._n0.short - p.deck.filter((c) => c.short).length); add(k, 'deckSize', p._n0.size);
      for (const h of rival.hazards) if (h._by === k) { add(k, 'calStillOn'); add(k, 'calRounds', g.turnNo - h._at); }
      add(k, 'payClear', 0); add(k, 'skull', p.stats.skullCut || 0); add(k, 'miracles', p.stats.miraclesSpent || 0); add(k, 'reacts', p.stats.reacts || 0); } }
  return { D, n, rounds: rounds / n, r4: 100 * r4 / n, dev: 100 * dev / n, first: 100 * first / n }; }
const per = (D, d, k) => (D[d][k] || 0) / D[d].games, pct = (D, d, k) => 100 * (D[d][k] || 0) / D[d].turns, two = (D, k, f = 2) => `${per(D, 'devotion', k).toFixed(f)} / ${per(D, 'degen', k).toFixed(f)}`;
if (ONLY !== 'levers') { const { D, n, rounds, dev } = await series({ now: NOW }); const DECK = NOW ? RECIPES : THEN;
  console.log(`\nINTERACTION ${NOW ? 'AS IT IS NOW' : 'AS IT STOOD'} · ${n} bot games, starter decks · ${rounds.toFixed(2)} rounds · Devotion wins ${dev.toFixed(1)}% · Devotion / Degen, per player per game`);
  const L = (label, v) => console.log(`  ${label.padEnd(58)} ${v}`);
  L('cards in the deck that are played on the rival', `Calamities ${DECK.devotion.filter(([k]) => byKey[k].type === 'hazard').reduce((s, [, c]) => s + c, 0)} / ${DECK.degen.filter(([k]) => byKey[k].type === 'hazard').reduce((s, [, c]) => s + c, 0)} · The Short ${DECK.devotion.filter(([k]) => byKey[k].short).reduce((s, [, c]) => s + c, 0)} / ${DECK.degen.filter(([k]) => byKey[k].short).reduce((s, [, c]) => s + c, 0)}`);
  L('turns that touch the rival (a Calamity or The Short)', `${pct(D, 'devotion', 'touch').toFixed(0)}% / ${pct(D, 'degen', 'touch').toFixed(0)}% of turns`);
  L('Calamities drawn · played · in the hand at the end', `${two(D, 'calDrawn')} · ${two(D, 'calPlayed')} · ${two(D, 'calInHand')}`);
  L('  of those played: landed · turned away by Nerve · stopped by a Sacred Heart', `${two(D, 'calLanded')} · ${two(D, 'calNerve')} · ${two(D, 'calHeart')}`);
  L('  turns with a Calamity it could play, and none played', `${pct(D, 'devotion', 'heldCal').toFixed(0)}% / ${pct(D, 'degen', 'heldCal').toFixed(0)}% of turns`);
  for (const k of [...new Set([...Object.keys(D.devotion), ...Object.keys(D.degen)])].filter((k) => k.startsWith('instead: ')).sort()) L('    ' + k, `${pct(D, 'devotion', k).toFixed(0)}% / ${pct(D, 'degen', k).toFixed(0)}%`);
  for (const k of [...new Set([...Object.keys(D.devotion), ...Object.keys(D.degen)])].filter((k) => k.startsWith('played ')).sort()) L('  ' + k + ' · landed', `${two(D, k)} · ${two(D, k.replace('played', 'landed'))}`);
  L('what a landed Calamity did at once: rival lost · player gained ($M) · Assets taken', `${two(D, 'lostAtOnce', 0)} · ${two(D, 'gainedAtOnce', 0)} · ${two(D, 'assetsTaken')}`);
  L('its lasting Calamities: cleared · still on at the end · rounds on the rival, in all', `${two(D, 'calCleared')} · ${two(D, 'calStillOn')} · ${two(D, 'calRounds')}`);
  for (const k of [...new Set([...Object.keys(D.devotion), ...Object.keys(D.degen)])].filter((k) => k.startsWith('cleared: ')).sort()) L('    ' + k, two(D, k));
  L('The Short: drawn · played · paid · lost to a bull-market sale · in the hand at the end', `${two(D, 'shortDrawn')} · ${two(D, 'shortPlayed')} · ${two(D, 'shortPaid')} · ${two(D, 'shortLost')} · ${two(D, 'shortInHand')}`);
  L('  turns with a Short it could play, and did not', `${pct(D, 'devotion', 'heldShort').toFixed(0)}% / ${pct(D, 'degen', 'heldShort').toFixed(0)}% of turns`);
  L('Remedies: drawn · played · played on a Calamity · in the hand at the end', `${two(D, 'remDrawn')} · ${two(D, 'remPlayed')} · ${two(D, 'remOnCal')} · ${two(D, 'remInHand')}`);
  L('Saint’s Skull: collected from sales ($M) · Miracles spent', `${two(D, 'skull', 0)} · ${two(D, 'miracles')}`); }
if (ONLY !== 'census') { const R4 = { slots: 4 }, R5 = { slots: 5 };
  const LEVERS = [
    ['as it stood', {}],
    ['bots that play every Calamity they can', { bots: { all: 'hawk' } }],
    ['… Degen only (is it better play?)', { bots: { degen: 'hawk' } }],
    ['… Devotion only', { bots: { devotion: 'hawk' } }],
    ['Devotion +2 Calamities (Tax Collector, Scandal)', { decks: { devotion: plus(['taxman', 'escandalo']) } }],
    ['Devotion +4 (and Quantum Hack, Exit Scam)', { decks: { devotion: plus(['taxman', 'escandalo', 'hack', 'scam']) } }],
    ['Devotion: two Relics out, two Calamities in', { decks: { devotion: both(minus(['dashboard', 'tattoo']), plus(['taxman', 'escandalo'])) } }],
    ['Degen -2 Calamities (a Tax Collector, a Rug Pull)', { decks: { degen: minus(['taxman', 'rug']) } }],
    ['both: Devotion 4 Calamities, Degen 6', { decks: { devotion: both(minus(['dashboard', 'tattoo']), plus(['taxman', 'escandalo'])), degen: minus(['taxman', 'rug']) } }],
    ['Devotion +1 Short', { decks: { devotion: plus(['short']) } }],
    ['The Short takes the Buy action, not the main one', { rules: { lab: { short: 'buy' } } }],
    ['The Short takes no action (one a turn)', { rules: { ...R4, lab: { short: 'free' } } }],
    ['a Calamity takes no action (one a turn)', { rules: { ...R4, lab: { cal: 'free' } } }],
    ['a Calamity takes no action, and the bots play every one', { rules: { ...R4, lab: { cal: 'free' } }, bots: { all: 'hawk' } }],
    ['a Remedy takes no action', { rules: { ...R4, lab: { remedy: 'free' } } }],
    ['a Remedy in the hand answers a Calamity as it is played', { rules: { lab: { react: true } } }],
    ['… and the bots play every Calamity', { rules: { lab: { react: true } }, bots: { all: 'hawk' } }],
    ['both decks even, and The Short takes no action', { decks: { devotion: both(minus(['dashboard', 'tattoo']), plus(['taxman', 'escandalo'])), degen: minus(['taxman', 'rug']) }, rules: { ...R4, lab: { short: 'free' } } }],
    ['both decks even, and a Remedy answers from the hand', { decks: { devotion: both(minus(['dashboard', 'tattoo']), plus(['taxman', 'escandalo'])), degen: minus(['taxman', 'rug']) }, rules: { lab: { react: true } } }],
    ['both decks even, The Short takes no action, a Remedy answers', { decks: { devotion: both(minus(['dashboard', 'tattoo']), plus(['taxman', 'escandalo'])), degen: minus(['taxman', 'rug']) }, rules: { ...R4, lab: { short: 'free', react: true } } }],
    ['Devotion: two Relics out, Quantum Hack and Exit Scam in', { decks: { devotion: both(minus(['dashboard', 'tattoo']), plus(['hack', 'scam'])) } }],
    ['both decks even with those two, The Short takes no action', { decks: { devotion: both(minus(['dashboard', 'tattoo']), plus(['hack', 'scam'])), degen: minus(['taxman', 'rug']) }, rules: { ...R4, lab: { short: 'free' } } }],
  ];
  const rows = ROWS ? ROWS.split(',').map(Number) : LEVERS.map((_, i) => i);
  console.log(`\nLEVERS · ${GAMES} bot games a line, the same seeds · Devotion / Degen, per player per game · a share is good to about ${(196 * Math.sqrt(0.25 / GAMES)).toFixed(1)} points`);
  for (const i of rows) { const [label, spec] = LEVERS[i]; const { D, rounds, r4, dev } = await series(spec);
    console.log(`  ${String(i).padStart(2)} ${label.padEnd(56)} ${rounds.toFixed(2)} rounds · over by round 4 ${r4.toFixed(1)}% · Devotion ${dev.toFixed(1)}%\n     ${''.padEnd(56)} touch ${pct(D, 'devotion', 'touch').toFixed(0)}% / ${pct(D, 'degen', 'touch').toFixed(0)}% of turns · Calamities played ${two(D, 'calPlayed')} · landed ${two(D, 'calLanded')} · Shorts played ${two(D, 'shortPlayed')} · paid ${two(D, 'shortPaid')} · answered from the hand ${per(D, 'degen', 'calAnswered').toFixed(2)} / ${per(D, 'devotion', 'calAnswered').toFixed(2)} · Remedies on a Calamity ${two(D, 'remOnCal')} · Assets taken ${two(D, 'assetsTaken')} · lost at once $${two(D, 'lostAtOnce', 0)}M`); } }
