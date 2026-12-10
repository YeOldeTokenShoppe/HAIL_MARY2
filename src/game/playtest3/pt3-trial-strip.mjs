#!/usr/bin/env node
// SUPERSEDED (2026-12-08, later the same day): the draft this file lays over the engine is the engine now (PLAYTEST3.md, "The
// traits out: built"). Run with the draft's config it lays the vulnerabilities on a second time, and its figures are no longer the
// draft's. pt3-trial-eight.mjs plays the game as built. Kept as the record of what was tried.
// TRIAL (2026-12-08, morning): the game with the three traits taken out. Sim only; reads the engine, changes nothing.
// Michelle: "i think i need to strip out the traits and just have 'special ability' and 'vulnerability' for each trader. For general
// shuffle, have 8 traders - move virgil to events (he knocks off the cards) and octobot is the bot opponent. Roll a d8 for a trader
// assignment of the remaining 8 traders." She asked for a first draft of the eight vulnerabilities and for one-use drinks at the
// vending machine. Everything here is laid over the engine in memory (ATTRS, RECIPES, a subclass of Game): none of it is the rule.
//   node pt3-trial-strip.mjs '<json config>' <table> [games] [seed]
//   table   gvo  the General shuffle: each of the eight Traders in turn, against The Octobot as BOT
//           g8   the General shuffle: two of the eight at random
//           st   the starter decks with four Traders each (Devotion: Saint GR80, The Influencer, Marisol, Eugene; Degen: Connor,
//                Brent Crude, The Gambler, Garth Gila)
//   config  all of it optional; {} is the game as built, with those rosters
//     traits: "out"         no Insight, Influence or Nerve for anyone (and The Gambler's luck no longer counts as a point of Nerve)
//     marisol: 3            her ability written out: she looks at that many cards, takes one, and the rest go to the bottom
//     scandalOff: true      in scandal a Trader's special ability, and their own card's bonus, are off
//     virgil: "one"         Virgil as a card: knock one Calamity off your table (a Miracle Tortilla without its apparition, $10M).
//                           "sweep": every Calamity. virgilFor: "swap" puts it in place of one Miracle Tortilla in Devotion's deck;
//                           virgilIn: ["devotion", "shuffle"] is where it goes
//     drinks: "oneuse"      Coffee: look at three cards on your next draw and keep one. Fluid80 Tea: the next Calamity played on you
//                           fails (teaOdds: 5, only on that roll or higher; it is used up either way). Hopium Hops: your next sale is
//                           $25M better. The bots press Tea, then Hops, then Coffee (sipOrder). Without `drinks` nobody has coins.
//     vul: {...}            the vulnerabilities, each a nemesis. In $M: bust (Brent Crude, for each Asset he holds when a bear market
//                           turns up), squeeze (Garth Gila, the Short Squeeze), wreck (Eugene, Tech Wreck), crash (The Gambler, Flash
//                           Crash), swindleMore (Marisol, The Swindle), scandalCost (The Influencer, a Scandal), hackMore, vow (Saint
//                           GR80's pay for a candle). infernoOut: The Inferno puts Saint GR80's candles out. In coins of $10M:
//                           connorWager, connorLoss (the engine's wagerLoss, paid on a roll of 1 to 4: 0.75 is the average of $30M on
//                           a 1), brentOff (his discount), fragile. Tried and dropped: garthBull (a bull market does nothing for
//                           him), rug2 (a Rug Pull takes two of Brent Crude's Assets).
//   THE DRAFT PUT TO HER (PLAYTEST3.md, "The traits out: a first draft"):
//     '{"traits":"out","marisol":3,"virgil":"one","virgilFor":"swap","drinks":"oneuse","teaOdds":5,"scandalOff":true,"vul":{"bust":25,"squeeze":50,"swindleMore":75,"scandalCost":50,"infernoOut":true,"wreck":50,"crash":50,"connorWager":3,"connorLoss":0.75}}'
//   The bots know none of this: they aim no Calamity at a nemesis or at an ability, and sell no sooner for a report they dread.
import { Game, GreedyBot, ROSTER, RECIPES, byKey, makeRng } from './pt3-sim.js';
import { ATTRS } from '../rcana/set/trinity.js';
const C = JSON.parse(process.argv[2] || '{}'), JOB = process.argv[3] || 'st', GAMES = +(process.argv[4] || 24000), SEED = +(process.argv[5] || 1);
const DEV = ['monje', 'celebridad', 'investigadora', 'unicornio'], DEG = ['diablito', 'prospector', 'abuela', 'garth'], EIGHT = [...DEV, ...DEG];
const nm = (k) => byKey[k].name.replace(/^The /, ''), V = C.vul || {};
if (C.traits === 'out') for (const k of Object.keys(ATTRS)) Object.assign(ATTRS[k], { logos: 1, ethos: 0, pathos: 0 });
if (C.marisol) ATTRS.investigadora.logos = C.marisol; // her ability, written out: she looks at this many cards and takes one; the rest go to the bottom
if (C.virgil) { byKey.virgilcard = { ...byKey.tortilla, key: 'virgilcard', name: 'Virgil', apparition: false, cost: C.virgilCost ?? 1 }; for (const r of (C.virgilIn || ['devotion', 'shuffle'])) RECIPES[r].push(['virgilcard', 1]); if (C.virgilFor === 'swap') { const t = RECIPES.devotion.find(([k]) => k === 'tortilla'); t[1] -= 1; } }
const nem = (p) => { p.stats.nemesis = (p.stats.nemesis || 0) + 1; };
const key = (p) => p && p.trader && p.trader.key, inScandal = (p) => !!p.trader && p.trader.credNow != null && p.trader.credNow < p.trader.cred;
class Strip extends Game {
  nerveOf(t) { return C.traits === 'out' ? 0 : super.nerveOf(t); }
  soulless(p) { return key(p) === 'bot' && !p.trader.prays; }
  abilityOn(p) { return super.abilityOn(p) && !(C.scandalOff && inScandal(p)); } // IN SCANDAL, THE SPECIAL ABILITY IS OFF (trial)
  bonusIf(p, a, m, candle) { if (V.garthBull && m > 0 && key(p) === 'garth') m = 0; return super.bonusIf(p, a, m, candle); } // a bull market does nothing for him
  async playCard(p, c, choice = {}) { const haz = c.type === 'hazard', t = haz ? choice.target : null; const ok = await super.playCard(p, c, choice);
    if (ok && c.key === 'virgilcard' && C.virgil === 'sweep') while (p.hazards.length) this.clearHazard(p, p.hazards[0], p, 'VIRGIL knocks it off the table');
    if (ok && haz && t && (c.landed || t.hazards.includes(c))) { (t.stats.landedOn = (t.stats.landedOn || 0) + 1);
      if (V.fragile && key(t) === 'celebridad') { const n = Math.min(t.liq, V.fragile); t.liq -= n; }                       // The Influencer: each Calamity that lands costs her more
      if (V.rug2 && c.key === 'rug' && key(t) === 'prospector' && this.exposed(t).length) this.resolveHit(p, t, c);         // Brent Crude: a Rug Pull takes two
      if (V.hackMore && c.key === 'hack' && key(t) === 'investigadora') { const n = Math.min(t.cash, V.hackMore); t.cash -= n; p.cash += n; }
      if (V.swindleMore && c.key === 'scam' && key(t) === 'investigadora') { t.cash -= Math.min(t.cash, V.swindleMore); nem(t); }      // Marisol: The Swindle takes more
      if (V.scandalCost && c.key === 'escandalo' && key(t) === 'celebridad') { t.cash -= Math.min(t.cash, V.scandalCost); nem(t); }   // The Influencer: a Scandal costs her
      if (V.infernoOut && c.key === 'infierno' && key(t) === 'monje') { t.deeds = 0; nem(t); } }                                      // Saint GR80: The Inferno puts his candles out
    return ok; }
  // A NEMESIS AMONG THE MARKET REPORTS: when it is turned up, it costs that Trader
  async flipFate0(d) { const before = this.fateCount || 0; await super.flipFate0(d); if ((this.fateCount || 0) === before || !this.fateNow) return; const k = this.fateNow.card.key, bear = (this.market || 0) < 0;
    for (const p of this.players) { const t = key(p), pay = (m) => { p.cash -= Math.min(p.cash, m); nem(p); };
      if (V.bust && bear && t === 'prospector' && p.invest.length) pay(V.bust * p.invest.length);   // Brent Crude: a bear market, and every Asset he holds costs him
      if (V.squeeze && k === 'squeeze' && t === 'garth') pay(V.squeeze);                            // Garth Gila: the Short Squeeze
      if (V.wreck && k === 'techwreck' && t === 'unicornio') pay(V.wreck);                          // Eugene: Tech Wreck
      if (V.crash && k === 'crash' && t === 'abuela') pay(V.crash); } }                             // The Gambler: Flash Crash
  // ONE-USE TEA: with C.teaOdds the can stops the Calamity only on that roll or higher, and is used up either way
  async canStops(t, c, by) { if (!C.teaOdds || !t.can) return super.canStops(t, c, by); const r = this.roll(); if (r >= C.teaOdds) return super.canStops(t, c, by); this.openCan(t, t.can); return false; }
  async turnDraw(p) { if (!p.peek) return super.turnDraw(p); const n = Math.min(Math.max(this.logos(p), p.peek), p.deck.length); p.peek = 0; // ONE-USE COFFEE: look at three on this draw, keep one
    if (n > 1) { const seen = p.deck.slice(0, n); const pick = p.policy.pickDraw ? await p.policy.pickDraw(this, p, seen) : seen[0]; if (pick && pick !== seen[0] && seen.includes(pick)) { p.deck.splice(p.deck.indexOf(pick), 1); p.deck.unshift(pick); } if (this.is(p, 'investigadora')) p.deck.push(...p.deck.splice(1, n - 1)); }
    return await this.draw(p); }
  async pull(p, pick) { if (C.drinks !== 'oneuse') return super.pull(p, pick); const s = this.rules.slot; pick = p.policy.picks(this, p); if (!this.canPull(p, pick)) return false;
    p.purse = this.coinsLeft(p) - 1; p.pulledTurn = this.turnNo; p.stats.pulls = (p.stats.pulls || 0) + 1; const out = s.table[Math.min(this.rules.die, this.roll() + this.lucky(p)) - 1];
    if (out === 'pick') { if (pick === 'liquid80') p.can = 'alcohol'; else if (pick === 'energy') p.drink = { k: 'energy', m: 25 }; else p.peek = 3; p.stats['one_' + pick] = (p.stats['one_' + pick] || 0) + 1; }
    else if (out === 'jackpot') this.collect(p, s.jackpot);
    return true; } }
// the one-use machine: a shield first, then the sale, then the look
class Sipper extends GreedyBot { picks(g, p) { const free = { liquid80: !p.can, energy: !p.drink, coffee: !p.peek }; return (C.sipOrder || ['liquid80', 'energy', 'coffee']).find((k) => free[k]) || 'coffee'; } }
const P = () => (C.drinks === 'oneuse' ? new Sipper() : new GreedyBot()), rules = C.drinks ? {} : { purse: 0 };
const tune = (g) => { for (const p of g.players) { const t = p.trader; if (!t) continue;
  if (t.key === 'prospector' && V.brentOff != null) t.discount = V.brentOff; if (t.key === 'diablito' && V.connorLoss != null) t.wagerLoss = V.connorLoss; if (t.key === 'diablito' && V.connorWager != null) t.wager = V.connorWager;
  if (t.key === 'monje' && V.vow != null) t.vow = V.vow; if (t.key === 'unicornio' && V.eugenePremium != null) t.premium = V.eugenePremium; if (t.key === 'unicornio' && V.eugeneAfter != null) t.tellAfter = V.eugeneAfter; } };
const st = {}, add = (k, won) => { const s = (st[k] ||= { g: 0, w: 0 }); s.g++; if (won) s.w++; }; let n = 0, rounds = 0, dev = 0, aw = 0, first = 0, landed = 0;
for (let i = 0; i < GAMES; i++) { const rng = makeRng(SEED * 7919 + i); let a, b, recs;
  if (JOB === 'gvo') { a = EIGHT[i % 8]; b = 'bot'; recs = ['shuffle', 'shuffle']; }
  else if (JOB === 'g8') { a = EIGHT[Math.floor(rng() * 8)]; do { b = EIGHT[Math.floor(rng() * 8)]; } while (b === a); recs = ['shuffle', 'shuffle']; }
  else { recs = (i >> 1) % 2 ? ['degen', 'devotion'] : ['devotion', 'degen']; const pick = (r) => (r === 'devotion' ? DEV : DEG)[Math.floor(rng() * 4)]; a = pick(recs[0]); b = pick(recs[1]); }
  const players = [{ name: 'GREEDY A', recipe: recs[0], starter: a, policy: P() }, { name: 'GREEDY B', recipe: recs[1], starter: b, policy: P() }]; if (i % 2) players.push(players.shift());
  const g = new Strip({ players, seed: SEED + i, rules }); tune(g); const r = await g.run(); if (!r.winner) continue; n++; rounds += r.turns; const A = r.winner === 'GREEDY A'; if (A) aw++; if (g.order[0] === g.winner) first++;
  for (const p of g.players) { landed += p.stats.landedOn || 0; if (p.stats.nemesis) { const s = (st[p.starter] ||= { g: 0, w: 0 }); s.nem = (s.nem || 0) + p.stats.nemesis; } }
  if (JOB === 'gvo') add(a, A); else for (const p of r.players) { add(p.starter, p.name === r.winner); if (p.name === r.winner && p.recipe === 'devotion') dev++; } }
const rows = Object.entries(st).sort((x, y) => y[1].w / y[1].g - x[1].w / x[1].g), pc = rows.map(([, s]) => s.w / s.g * 100);
console.log(JSON.stringify({ job: JOB, n, rounds: +(rounds / n).toFixed(2), landed: +(landed / n).toFixed(2), first: +(first / n * 100).toFixed(1), player: JOB === 'gvo' ? +(aw / n * 100).toFixed(1) : null, devotion: JOB === 'st' ? +(dev / n * 100).toFixed(1) : null, spread: +(pc[0] - pc[pc.length - 1]).toFixed(1), traders: rows.map(([k, s]) => `${nm(k)} ${(s.w / s.g * 100).toFixed(1)}${s.nem ? ' (' + (s.nem / s.g).toFixed(2) + ')' : ''}`).join(' · ') }));
