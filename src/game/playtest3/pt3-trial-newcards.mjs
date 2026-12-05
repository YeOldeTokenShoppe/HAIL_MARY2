#!/usr/bin/env node
// TRIAL (2026-12-03, evening): FIVE NEW LINES FOR CARDS. When it was run nothing here was in the game: the cards existed in this
// file only. BUILT since, the same evening: LOST SOUL (pt3-sim.js; two copies in Degen). So this file measures from the decks AS THEY
// STOOD at the trial (THEN, below) and plays its own stand-in for Lost Soul; `--now` plays the game as it is, with the engine's own.
// THE AUDIT, THE OFFERING AND PURGATORY'S HOLD were built that night, with the decks' stand-ins sent home (the last line here is that
// game, on this file's stand-ins; it was checked against the engine before the engine had the cards). Purgatory's hold is the engine's
// now, so it is switched off here unless a line asks for it (rules.lab.purgatory), and the old lines read as they did.
// DAY OF THE DEAD was built an hour later (one of each in Degen). `--native` runs the trial's lines from the old decks with the
// engine's own Lost Soul and Day of the Dead in place of the stand-ins: the check that the built cards are the cards that were tried.
// Michelle, of what the interaction change left to make (two Devotion cards that reach the rival, in place of the stand-ins
// Tax Collector and Scandal, and a Degen card that lights a candle): "any suggestions?", then "what about a card called 'lost
// soul'?", "or 'day of the dead'?", and of running them through the sim: "ok, go".
//   LOST SOUL        Degen · Opportunity · $10M   No action: light a candle. (--: if your rival has more cash than you, light two.)
//   DAY OF THE DEAD  Degen · Opportunity · $10M   No action: light a candle for each Calamity in your discard pile.
//   THE OFFERING     Devotion · Grace · $10M      Light a candle. Pass the box: your rival pays you $30M or takes a strike.
//   THE AUDIT        Devotion · Opportunity · $20M  Look at your rival's hand and discard one Calamity from it.
//   PURGATORY        Devotion · Grace · $10M (in the deck already, with no line of its own since the cut list)
//                    Light a candle. One of your rival's Assets waits: it cannot be sold until the end of their next turn.
// Also here: Lost Soul lighting two when its player is behind in cash; The Offering's box as a flat sum or $10M for each of its
// player's candles (the strike turned out to be no threat: PLAYTEST3.md); The Audit as a main action or as none; two copies of a
// candle card, one of each, and everything together.
// Each line is the game as built with one thing changed, on the same seeds; line 0 is the game as built and must give the built
// engine's own figures. A card that takes no action is one more kind of play in the turn (`lab`, with rules.slots raised to
// match), which is how the interaction trial tried The Short before it was built, and the built engine gave that line to the digit.
//   node pt3-trial-newcards.mjs [--rows 0,1,…] [--games 4000] [--seed 61000] [--log N]   (--log: the cards' lines from the first N games)
// A row reads: length · decks' split · then Devotion / Degen, per player per game. Findings: PLAYTEST3.md, "Trial: five new lines".
import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const { Game, GreedyBot, RECIPES, byKey } = await import(pathToFileURL(path.join(HERE, 'pt3-sim.js')).href);
const ARGV = process.argv.slice(2); const arg = (k, d) => (ARGV.includes(k) ? ARGV[ARGV.indexOf(k) + 1] : d);
const GAMES = +arg('--games', 4000), SEED = +arg('--seed', 61000), ROWS = arg('--rows', ''), LOG = +arg('--log', 0), NOW = ARGV.includes('--now'), NATIVE = ARGV.includes('--native');
// The two starter decks as they stood when the trial was run, in their order (the order is part of the shuffle).
const THEN = { devotion: [['tech',2],['goldbar',1],['cava',2],['plata',1],['bono',1],['stablecoin',1],['nacimiento',1],['catedral',1],['short',1],['index',1],['bluechip',1],['semilla',1],['trap',1],['rug',1],['junk',1],['tortilla',2],['skull',1],['limit',1],['heart',1],['stoploss',1],['rosary',1],['grail',1],['fineart',1],['cherub',1],['fountain',1],['confession',1],['anima',1],['visitor',1],['taxman',1],['escandalo',1]],
  degen: [['meme',1],['tech',3],['racehorse',1],['perp',1],['bluechip',2],['realestate',1],['jardin',1],['ponzi',1],['oil',1],['taxman',1],['rug',1],['hack',1],['scam',1],['short',2],['escandalo',1],['infierno',1],['stimulus',1],['tortilla',1],['heart',1],['stablecoin',1],['porkbellies',1],['rideordie',1],['lottery',1],['motherboard',1],['limit',1]] };
// The stand-in cards. They are added to this process's copy of the set and to a deck only inside series(), for one game at a time.
const TRIAL = {
  lostsoul: { key: 'lostsoul', name: 'Lost Soul', type: 'event', played: true, cost: 1, lab: 'soul', text: 'No action: light a candle' },
  muertos: { key: 'muertos', name: 'Day of the Dead', type: 'event', played: true, cost: 1, lab: 'dead', text: 'No action: light a candle for each Calamity in your discard pile' },
  offering: { key: 'offering', name: 'The Offering', type: 'grace', cost: 1, lab: 'offering', text: 'Light a candle. Pass the box: your rival pays you $30M or takes a strike' },
  audit: { key: 'audit', name: 'The Audit', type: 'event', played: true, cost: 2, lab: 'audit', text: 'Look at your rival’s hand and discard one Calamity from it' },
  plaingrace: { key: 'plaingrace', name: 'A plain Grace', type: 'grace', cost: 1, lab: 'plain', text: 'Light a candle' },
};
for (const [k, c] of Object.entries(TRIAL)) if (!((NOW || NATIVE) && byKey[k])) byKey[k] = c; // --now and --native keep a card the engine has since been given
if (!NOW && byKey.anima) byKey.anima = { ...byKey.anima, holds: false }; // Purgatory's hold is built (2026-12-03, night): here it is this file's own (L.purgatory), as at the trial
const good = (t) => !!t && (t.credNow == null || t.credNow >= t.cred);
// rules.lab: { soulTwo, offering: 'choice' | 'tithe' | 'percandle', pays: 'smart' | 'never' | 'always', fee (coins), auditFree, auditCost (coins), auditAny, purgatory }
class Lab extends Game {
  add(p, k, v = 1) { const T = (this.tally ||= { devotion: {}, degen: {} }); T[p.recipe][k] = (T[p.recipe][k] || 0) + v; }
  log(t) { if (this.keep) this.keep.push(`[T${this.turnNo}] ${t}`); super.log(t); } // --log: the lines are kept without the engine printing the whole game
  free(c) { const L = this.rules.lab || {}; return c.lab === 'soul' || c.lab === 'dead' || (c.lab === 'audit' && !!L.auditFree); }
  catOf(a) { return a.t === 'play' && a.c && a.c.lab && this.free(a.c) ? 'lab' : super.catOf(a); }
  costOf(p, c) { const L = this.rules.lab || {}; return c.lab === 'audit' && L.auditCost != null ? L.auditCost : super.costOf(p, c); } // The Audit at another price (coins)
  // (labCandles, not candlesFrom: the engine has had a method of that name since Lost Soul was built)
  labCandles(p, c) { const L = this.rules.lab || {}; if (this.soulless(p)) return 0; const room = 3 - p.deeds; if (room <= 0) return 0;
    if (c.lab === 'soul') return Math.min(room, L.soulTwo && this.rivals(p).some((r) => r.cash > p.cash) ? 2 : 1);
    if (c.lab === 'dead') return Math.min(room, p.discard.filter((x) => x.type === 'hazard').length);
    return 0; }
  frozen(p) { return this.rivals(p).flatMap((q) => this.hot(q).filter((a) => !a.limbo).map((a) => ({ q, a }))); } // what Purgatory may hold
  legalActionsAll(p) { return super.legalActionsAll(p).filter((a) => {
    if (a.t === 'sell' && a.a.limbo) return false; // it waits in Purgatory
    if (a.t === 'play' && (a.c.lab === 'soul' || a.c.lab === 'dead')) return this.labCandles(p, a.c) > 0;
    if (a.t === 'play' && a.c.lab === 'audit') return this.rivals(p).some((r) => r.hand.length > 0);
    return true; }); }
  async sell(p, a, w) { if (a.limbo) throw new Error(`${a.name} was sold out of Purgatory`); return super.sell(p, a, w); }
  async takeTurn(p) { this._touched = false; const waiting = p.invest.filter((a) => a.limbo);
    const r = await super.takeTurn(p); this.add(p, 'turns'); if (this._touched) this.add(p, 'touch');
    for (const a of waiting) { if (p.invest.includes(a)) { const act = { t: 'sell', a, pros: true }; delete a.limbo; // their turn is over: it is released. Would they have sold it?
      if (p.policy.score(this, p, act) > 1 && !p.policy.holdsFor(this, p, act)) this.add(p, 'saleHeldBack'); } else delete a.limbo; }
    return r; }
  async playCard(p, c, choice = {}) { const L = this.rules.lab || {}; const t = this.rivals(p)[0];
    if (c.lab === 'soul' || c.lab === 'dead') { const n = this.labCandles(p, c); if (!n || !this.spend(p, this.costOf(p, c))) return false;
      p.hand.splice(p.hand.indexOf(c), 1); p.stats.plays++; this.log(`${p.name} plays ${c.name.toUpperCase()}: ${n} candle${n === 1 ? '' : 's'}${c.lab === 'dead' ? ` for the ${p.discard.filter((x) => x.type === 'hazard').length} Calamities in the discard pile` : n === 2 ? ' (behind in cash)' : ''}`);
      let lit = 0; for (let i = 0; i < n; i++) if (await this.lightCandle(p, c.name)) lit++; p.discard.push(c); this.add(p, 'cardPlayed'); this.add(p, 'cardCandles', lit); return true; }
    if (c.lab === 'audit') { if (!t || !t.hand.length || !this.spend(p, this.costOf(p, c))) return false; p.hand.splice(p.hand.indexOf(c), 1); p.stats.plays++; p.discard.push(c);
      const cals = L.auditAny ? [...t.hand] : t.hand.filter((x) => x.type === 'hazard'); this.add(p, 'auditPlayed'); this._touched = true; // auditAny: any one card, not only a Calamity
      if (cals.length) { const pick = p.policy.auditPick ? p.policy.auditPick(this, p, cals) : cals[0]; t.hand.splice(t.hand.indexOf(pick), 1); t.discard.push(pick); this.add(p, 'auditHit'); this.log(`${p.name} plays THE AUDIT: ${t.name}'s hand of ${t.hand.length + 1} is opened, and ${pick.name} is discarded`); }
      else this.log(`${p.name} plays THE AUDIT: ${t.name}'s hand of ${t.hand.length} holds no Calamity`);
      return true; }
    const r = await super.playCard(p, c, choice); if (r === false) return r;
    if (c.type === 'hazard' || c.short) this._touched = true;
    if (c.lab === 'offering' && t) { const flat = L.offering === 'tithe' || L.offering === 'percandle'; const fee = (L.offering === 'percandle' ? p.deeds : (L.fee ?? 3)) * this.rules.rate; this.add(p, 'offeringPlayed'); this._touched = true;
      const can = t.cash >= fee, pays = flat ? true : can && (t.policy.offering ? await t.policy.offering(this, t, p, fee) : false);
      if (flat) { const n = Math.min(fee, t.cash); t.cash -= n; p.cash += n; this.add(p, 'offeringPaid'); this.add(p, 'offeringCash', n); this.log(`THE OFFERING: ${t.name} puts $${n}M in the box`); }
      else if (pays) { t.cash -= fee; p.cash += fee; this.add(p, 'offeringPaid'); this.add(p, 'offeringCash', fee); this.log(`THE OFFERING: ${t.name} pays $${fee}M`); }
      else { const was = good(t.trader); await this.strike(t, 'THE OFFERING, refused'); this.add(p, 'offeringRefused'); if (was && !good(t.trader)) this.add(p, 'offeringStruck'); this.log(`THE OFFERING: ${t.name} keeps the money${was ? (good(t.trader) ? ', and the strike does not land' : ' and takes the strike') : ' (already in scandal: the strike is nothing more)'}`); }
      this.checkWin(p); }
    if (c.key === 'anima' && L.purgatory) { const list = this.frozen(p); const pick = list.length ? (p.policy.purgatoryPick ? p.policy.purgatoryPick(this, p, list).a : list[0].a) : null;
      if (pick) { const sellable = list.filter((x) => !x.a.gamble), all = t.cash + sellable.reduce((n, x) => n + this.saleValue(x.a), 0); if (!pick.gamble && all >= this.winAt && all - this.saleValue(pick) < this.winAt) this.add(p, 'purgatoryStops'); // the rival could have reached the goal on their next turn by selling, and cannot without this one
        pick.limbo = true; this.add(p, 'purgatoryHeld'); this._touched = true; this.log(`PURGATORY: ${t.name}'s ${pick.name} waits, and cannot be sold until the end of their next turn`); } }
    return r; } }
// The bots. A card that takes no action is played first in the turn (it is scored just under a coin for the machine), or held.
class Bot extends GreedyBot {
  left(g, p) { const top = Math.max(...g.players.map((q) => g.netWorth(q))); return Math.max(1, Math.min(6, Math.ceil((g.winAt - top) / 90))); }
  visit(g, p, back) { return super.visit(g, p, back.filter((c) => c.lab !== 'audit')); } // The Visitor does not go back for The Audit (the standard bot fetches any Opportunity, and would spend her on it)
  // What the deck lists and the table show: how likely the rival's hand is to hold a Calamity.
  auditOdds(g, p, t) { const seen = t.discard.filter((x) => x.type === 'hazard').length + p.hazards.filter((h) => h.owner === t).length + p.discard.filter((x) => x.type === 'hazard' && x.owner === t).length;
    const cal = Math.max(0, (t._cal0 || 0) - seen), unknown = t.deck.length + t.hand.length; let none = 1; for (let i = 0; i < t.hand.length; i++) none *= Math.max(0, unknown - cal - i) / Math.max(1, unknown - i); return 1 - none; }
  auditPick(g, p, cals) { const order = ['scam', 'infierno', 'rug', 'hack', 'trap', 'taxman', 'escandalo']; const t = g.rivals(p)[0];
    if ((g.rules.lab || {}).auditAny) return [...cals].sort((a, b) => g.drawWorth(t, b) - g.drawWorth(t, a))[0]; // any card: the one worth most to its holder
    return [...cals].sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key))[0]; }
  purgatoryPick(g, p, list) { const r = list[0].q; const sellable = list.filter(({ a }) => !a.gamble); const all = r.cash + sellable.reduce((s, { a }) => s + g.saleValue(a), 0);
    const best = [...list].sort((x, y) => (g.saleValue(y.a) + Math.max(0, g.nextBonusFor(r, y.a) || 0)) - (g.saleValue(x.a) + Math.max(0, g.nextBonusFor(r, x.a) || 0)))[0];
    const stops = all >= g.winAt && all - g.saleValue(best.a) < g.winAt; return { a: best.a, bonus: stops ? 70 : (g.nextBonusFor(r, best.a) || 0) > 0 ? 25 : 10 }; }
  // The box: pay, or take the strike. A strike costs a Trader in good standing their Insight until a candle is lit (and Eugene his story).
  offering(g, t, from, fee) { const L = g.rules.lab || {}; if (L.pays === 'always') return true; if (L.pays === 'never') return false;
    const tr = t.trader; if (!good(tr) || g.hasHaz(t, 'escandalo')) return false; return !!tr.narrative || (tr.logos || 1) >= (L.payAt ?? 4); }
  score(g, p, a) { const L = g.rules.lab || {};
    if (a.t === 'play' && a.c.lab && a.c.lab !== 'plain') { const c = a.c, spend = g.costOf(p, c) * g.rules.rate * 0.5, left = this.left(g, p), t = g.rivals(p)[0];
      if (c.lab === 'soul' || c.lab === 'dead') { const n = g.labCandles(p, c); if (!n) return 0; const scandal = !!p.trader && !good(p.trader) && !g.hasHaz(p, 'escandalo');
        const more = (c.lab === 'dead' || L.soulTwo) && n < 2 && n < 3 - p.deeds && left > 2; return more && !scandal ? 0 : 90 + n; } // hold it while it would light one and could light two; play it to get out of a scandal
      if (c.lab === 'audit') { const P = L.auditAny ? 1 : this.auditOdds(g, p, t); return L.auditFree ? (P >= (L.auditAt ?? 0.5) ? 90 : 0) : P * 40 - spend; }
      if (c.lab === 'offering') return (!p.hailUsed ? 57 - p.deeds * 4 : 2) - spend + (L.offering === 'choice' ? 12 : 20); }
    let s = super.score(g, p, a);
    if (a.t === 'play' && a.c.key === 'anima' && L.purgatory) { const list = g.frozen(p); if (list.length) s += this.purgatoryPick(g, p, list).bonus; }
    return s; } }
const plus = (...keys) => (r) => [...r, ...keys.map((k) => [k, 1])];
const swap = (from, to) => (r) => r.map(([k, n]) => (k === from ? [to, n] : [k, n])); // in its place, so the shuffle deals the rest alike
const both = (...fs) => (r) => fs.reduce((x, f) => f(x), r);
// 2026-12-04: a bot chooses its drink and weighs Nerve as the roll does, a Calamity that Nerve turns away goes back to its owner's hand
// with its price, Marisol's Nerve is 2 and Eugene's premium is $25M. This file's lines are from before all five: the three rules are
// switched off for them (series, below) and the two numbers are put back on the seated Traders.
const asItWas = (g) => { for (const p of g.players) { const t = p.trader; if (t && t.key === 'investigadora') t.eq = 1; if (t && t.key === 'unicornio') t.premium = 50; } };
async function series({ dev = (r) => r, deg = (r) => r, lab = {}, rules = {} }, games = GAMES, log = 0) { const freeKind = (R) => R.some(([k]) => byKey[k].lab === 'soul' || byKey[k].lab === 'dead' || (byKey[k].lab === 'audit' && lab.auditFree));
  const decks = { devotion: dev(NOW ? RECIPES.devotion : THEN.devotion), degen: deg(NOW ? RECIPES.degen : THEN.degen) }; const R = { ...(NOW || NATIVE ? {} : { swanLevel: false, nerveBack: false, botDrink: false, botNerve: false, marketFrom: 1 }) /* The Black Swan hit both of two level players until 2026-12-04, the first Market Report was turned in round 1 until then too, and see asItWas: this file's lines are from before */, ...rules, lab, ...(freeKind(decks.devotion) || freeKind(decks.degen) || rules.slots ? { slots: rules.slots || 4 } : {}) };
  const D = { devotion: {}, degen: {} }; const add = (r, k, v = 1) => { D[r][k] = (D[r][k] || 0) + v; }; let n = 0, rounds = 0, r4 = 0, devWins = 0, first = 0; const lines = [];
  for (let i = 0; i < games; i++) { const [da, db] = [['devotion', 'degen'], ['degen', 'devotion']][Math.floor(i / 2) % 2];
    const A = { name: 'A', recipe: da, policy: new Bot() }, B = { name: 'B', recipe: db, policy: new Bot() }; const keep = { devotion: RECIPES.devotion, degen: RECIPES.degen }; RECIPES.devotion = decks.devotion; RECIPES.degen = decks.degen;
    let g; try { g = new Lab({ players: i % 2 ? [B, A] : [A, B], seed: SEED + i, rules: R }); if (!(NOW || NATIVE)) asItWas(g); if (i < log) g.keep = []; } finally { RECIPES.devotion = keep.devotion; RECIPES.degen = keep.degen; }
    for (const p of g.players) p._cal0 = [...p.deck, ...p.hand].filter((c) => c.type === 'hazard').length;
    const r = await g.run(); if (i < log) lines.push(...g.keep.filter((l) => /LOST SOUL|DAY OF THE DEAD|THE OFFERING|THE AUDIT|PURGATORY|Lost Soul|Day of the Dead|HAIL MARY|IN SCANDAL/.test(l)).map((l) => `  g${i} ${l}`));
    if (!r.winner) continue; n++; rounds += r.turns; if (r.turns <= 4) r4++; if (r.winnerIdx === 0) first++; if (g.players.find((p) => p.name === r.winner).recipe === 'devotion') devWins++;
    for (const p of g.players) { const k = p.recipe; add(k, 'games'); for (const [x, v] of Object.entries((g.tally || {})[k] || {})) add(k, x, v);
      add(k, 'candles', p.stats.candles || 0); add(k, 'hail', p.stats.hail || 0); add(k, 'hailWon', p.stats.hailWon || 0); add(k, 'strikes', p.stats.strikes || 0); add(k, 'calLanded', p.stats.hazPlayed || 0); add(k, 'shorts', p.stats.shorts || 0);
      add(k, 'cardInHand', p.hand.filter((c) => c.lab === 'soul' || c.lab === 'dead' || c.lights).length); add(k, 'cardPlayed', (p.stats.lostSouls || 0) + (p.stats.deadDays || 0)); /* the engine's own cards count their plays in stats.lostSouls and stats.deadDays */ add(k, 'auditInHand', p.hand.filter((c) => c.lab === 'audit').length); add(k, 'offeringInHand', p.hand.filter((c) => c.lab === 'offering').length);
      add(k, 'cardDrawn', [...p.hand, ...p.discard].filter((c) => c.lab === 'soul' || c.lab === 'dead' || c.lights).length); } }
  return { D, n, rounds: rounds / n, r4: 100 * r4 / n, dev: 100 * devWins / n, first: 100 * first / n, lines }; }
const ROWSET = [
  [NOW ? 'as it is now' : 'as it was at the trial', {}],
  ['the same, with a fourth kind of play allowed and no card to use it', { rules: { slots: 4 } }],
  ['DEGEN + Lost Soul: light a candle', { deg: plus('lostsoul') }],
  ['DEGEN + Lost Soul: one candle, two if behind in cash', { deg: plus('lostsoul'), lab: { soulTwo: true } }],
  ['DEGEN + Day of the Dead: a candle for each Calamity in your discard pile', { deg: plus('muertos') }],
  ['DEGEN + a plain Grace (light a candle, as the main action), for comparison', { deg: plus('plaingrace') }],
  ['DEVOTION: Purgatory holds one of the rival’s Assets for a turn', { lab: { purgatory: true } }],
  ['DEVOTION: The Offering for Scandal ($30M or a strike; the rival chooses well)', { dev: swap('escandalo', 'offering'), lab: { offering: 'choice' } }],
  ['  the same, and the rival never pays', { dev: swap('escandalo', 'offering'), lab: { offering: 'choice', pays: 'never' } }],
  ['  the same, and the rival always pays', { dev: swap('escandalo', 'offering'), lab: { offering: 'choice', pays: 'always' } }],
  ['DEVOTION: The Offering as a tithe (the rival pays $30M, no choice)', { dev: swap('escandalo', 'offering'), lab: { offering: 'tithe' } }],
  ['DEVOTION: The Audit for Tax Collector (the main action)', { dev: swap('taxman', 'audit') }],
  ['DEVOTION: The Audit for Tax Collector (no action)', { dev: swap('taxman', 'audit'), lab: { auditFree: true } }],
  ['DEVOTION: The Offering and The Audit for both stand-ins', { dev: both(swap('escandalo', 'offering'), swap('taxman', 'audit')), lab: { offering: 'choice', auditFree: true } }],
  ['DEVOTION: the same, and Purgatory holds an Asset', { dev: both(swap('escandalo', 'offering'), swap('taxman', 'audit')), lab: { offering: 'choice', auditFree: true, purgatory: true } }],
  ['ALL: Devotion as above; Degen + Lost Soul (two if behind)', { dev: both(swap('escandalo', 'offering'), swap('taxman', 'audit')), deg: plus('lostsoul'), lab: { offering: 'choice', auditFree: true, purgatory: true, soulTwo: true } }],
  ['ALL: Devotion as above; Degen + Day of the Dead', { dev: both(swap('escandalo', 'offering'), swap('taxman', 'audit')), deg: plus('muertos'), lab: { offering: 'choice', auditFree: true, purgatory: true } }],
  // what the box is worth, and other ways to fill it
  ['DEVOTION: The Offering with no box at all (a plain Grace in Scandal’s place)', { dev: swap('escandalo', 'plaingrace') }],
  ['DEVOTION: The Offering, the rival pays $10M (no choice)', { dev: swap('escandalo', 'offering'), lab: { offering: 'tithe', fee: 1 } }],
  ['DEVOTION: The Offering, the rival pays $20M (no choice)', { dev: swap('escandalo', 'offering'), lab: { offering: 'tithe', fee: 2 } }],
  ['DEVOTION: The Offering, the rival pays $10M for each of your candles', { dev: swap('escandalo', 'offering'), lab: { offering: 'percandle' } }],
  ['DEGEN + two Lost Souls (two if behind)', { deg: plus('lostsoul', 'lostsoul'), lab: { soulTwo: true } }],
  ['DEGEN + two Days of the Dead', { deg: plus('muertos', 'muertos') }],
  ['ALL, the box at $10M a candle: Devotion (Offering, Audit, Purgatory); Degen + Lost Soul (two if behind)', { dev: both(swap('escandalo', 'offering'), swap('taxman', 'audit')), deg: plus('lostsoul'), lab: { offering: 'percandle', auditFree: true, purgatory: true, soulTwo: true } }],
  ['ALL, the box at $10M a candle: Devotion (Offering, Audit, Purgatory); Degen + Day of the Dead', { dev: both(swap('escandalo', 'offering'), swap('taxman', 'audit')), deg: plus('muertos'), lab: { offering: 'percandle', auditFree: true, purgatory: true } }],
  ['ALL, the box at $20M: Devotion (Offering, Audit, Purgatory); Degen + Day of the Dead', { dev: both(swap('escandalo', 'offering'), swap('taxman', 'audit')), deg: plus('muertos'), lab: { offering: 'tithe', fee: 2, auditFree: true, purgatory: true } }],
  ['DEGEN + Lost Soul (two if behind) and Day of the Dead, one of each', { deg: plus('lostsoul', 'muertos'), lab: { soulTwo: true } }],
  ['ALL, the box at $20M: Devotion (Offering, Audit, Purgatory); Degen + Lost Soul and Day of the Dead', { dev: both(swap('escandalo', 'offering'), swap('taxman', 'audit')), deg: plus('lostsoul', 'muertos'), lab: { offering: 'tithe', fee: 2, auditFree: true, purgatory: true, soulTwo: true } }],
  ['The same without Purgatory’s hold', { dev: both(swap('escandalo', 'offering'), swap('taxman', 'audit')), deg: plus('lostsoul', 'muertos'), lab: { offering: 'tithe', fee: 2, auditFree: true, soulTwo: true } }],
  ['The same with Purgatory’s hold and no box (The Offering only lights its candle)', { dev: both(swap('escandalo', 'plaingrace'), swap('taxman', 'audit')), deg: plus('lostsoul', 'muertos'), lab: { auditFree: true, purgatory: true, soulTwo: true } }],
  ['DEVOTION: The Audit for Tax Collector, no action, at $10M', { dev: swap('taxman', 'audit'), lab: { auditFree: true, auditCost: 1 } }],
  ['DEVOTION: The Audit for Tax Collector, no action, free to play', { dev: swap('taxman', 'audit'), lab: { auditFree: true, auditCost: 0 } }],
  ['ALL, the box at $20M and The Audit at $10M; Degen + Lost Soul and Day of the Dead', { dev: both(swap('escandalo', 'offering'), swap('taxman', 'audit')), deg: plus('lostsoul', 'muertos'), lab: { offering: 'tithe', fee: 2, auditFree: true, auditCost: 1, purgatory: true, soulTwo: true } }],
  ['DEVOTION: The Audit discards any one card (the rival’s best), no action, $20M', { dev: swap('taxman', 'audit'), lab: { auditFree: true, auditAny: true } }],
  ['DEVOTION: The Audit discards any one card (the rival’s best), no action, $10M', { dev: swap('taxman', 'audit'), lab: { auditFree: true, auditAny: true, auditCost: 1 } }],
  // BUILT (2026-12-03, night): every stand-in out. The Audit at $10M and no action in Tax Collector's place, The Offering at $10M a candle in
  // Scandal's, Purgatory holding, Dashboard Mary and The Tattoo back in their places; Degen with its second Tax Collector and Rug Pull again.
  ['HER OWN CARDS (as built): no stand-ins; The Audit $10M, the box $10M a candle, the hold; Degen 33', { dev: (r) => { const out = []; for (const [k, n] of r) { out.push([k === 'escandalo' ? 'offering' : k === 'taxman' ? 'audit' : k, n]); if (k === 'grail') out.push(['dashboard', 1], ['tattoo', 1]); } return out; },
    deg: (r) => [...r.map(([k, n]) => [k, k === 'taxman' || k === 'rug' ? 2 : n]), ['lostsoul', 1], ['muertos', 1]], lab: { offering: 'percandle', auditFree: true, auditCost: 1, purgatory: true, soulTwo: true } }],
];
const want = ROWS ? ROWS.split(',').map(Number) : ROWSET.map((_, i) => i);
console.log(`\nFIVE NEW LINES · ${GAMES} bot games a line, the same seeds · Devotion / Degen, per player per game · a share is good to about ${GAMES >= 12000 ? '0.9' : '1.5'} points`);
for (const i of want) { const [label, cfg] = ROWSET[i]; const { D, n, rounds, r4, dev, first, lines } = await series(cfg, GAMES, LOG);
  const per = (d, k) => (D[d][k] || 0) / D[d].games, two = (k, f = 2) => `${per('devotion', k).toFixed(f)} / ${per('degen', k).toFixed(f)}`, pct = (d, k) => 100 * (D[d][k] || 0) / (D[d].turns || 1);
  console.log(`${String(i).padStart(4)} ${label.padEnd(78)} ${rounds.toFixed(2)} rounds · over by round 4 ${r4.toFixed(1)}% · Devotion ${dev.toFixed(1)}% · first player ${first.toFixed(1)}%`);
  console.log(`${' '.repeat(83)} touch ${pct('devotion', 'touch').toFixed(0)}% / ${pct('degen', 'touch').toFixed(0)}% of turns · candles lit ${two('candles')} · prayers ${two('hail')} · answered ${two('hailWon')} · strikes taken ${two('strikes')}`);
  const extra = [];
  if (D.degen.cardDrawn || D.devotion.cardDrawn) extra.push(`the candle card (Degen): drawn ${per('degen', 'cardDrawn').toFixed(2)} · played ${per('degen', 'cardPlayed').toFixed(2)} · candles from it ${per('degen', 'cardCandles').toFixed(2)} · in the hand at the end ${per('degen', 'cardInHand').toFixed(2)}`);
  if (D.devotion.offeringPlayed) extra.push(`The Offering: played ${per('devotion', 'offeringPlayed').toFixed(2)} · paid ${per('devotion', 'offeringPaid').toFixed(2)} ($${per('devotion', 'offeringCash').toFixed(0)}M) · refused ${per('devotion', 'offeringRefused').toFixed(2)}, of which a strike landed ${per('devotion', 'offeringStruck').toFixed(2)} · in the hand at the end ${per('devotion', 'offeringInHand').toFixed(2)}`);
  if (D.devotion.auditPlayed || D.devotion.auditInHand) extra.push(`The Audit: played ${per('devotion', 'auditPlayed').toFixed(2)} · discarded a card ${per('devotion', 'auditHit').toFixed(2)} · in the hand at the end ${per('devotion', 'auditInHand').toFixed(2)}`);
  if (D.devotion.purgatoryHeld) extra.push(`Purgatory: held an Asset ${per('devotion', 'purgatoryHeld').toFixed(2)} · a sale the rival would have made was held back ${per('degen', 'saleHeldBack').toFixed(2)} · it kept the rival from selling their way to $1B next turn ${per('devotion', 'purgatoryStops').toFixed(3)}`);
  for (const e of extra) console.log(`${' '.repeat(83)} ${e}`);
  for (const l of lines) console.log(l); }
