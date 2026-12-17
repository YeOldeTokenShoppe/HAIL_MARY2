#!/usr/bin/env node
// TRIAL (2026-12-17): HOW A CARD GETS INTO THE BINDER. Sim only; reads the engine, changes nothing.
// Michelle: "Currently if a player uses a card, they collect it. But is that the most engaging way to collect the cards?"
// A "career" is one player's run of General shuffle games against The Octobot, a Trader rolled on the d8 each game, a GreedyBot in
// the player's seat (it plays to win and never chases a pocket, so a person who wants a card will be a little quicker than this).
// Each game is watched once and every way of collecting is read off the same game:
//   built    as built: play as a Trader, invest in an Asset, play any other card, see a Market Report, beat The Octobot
//   deeds    a deed for each kind of card (see RULES_BY below), the strict set
//   gentle   the same, with the three slowest deeds eased
//   seen     the card has turned up: in your hand, played by either side, or turned as a Market Report
//   +pin N   WANTED: before the deal the player pins up to N cards the binder lacks, and they are dealt to the player's side of the
//            shuffle (anywhere in that deck; a card of the player's goes across in its place). Traders and Market Reports cannot be pinned.
//   node pt3-trial-binder.mjs [--careers 300] [--games 60] [--pin 3] [--pinonly]
import { Game, GreedyBot, ROSTER, RECIPES, byKey, makeRng } from './pt3-sim.js';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const CAREERS = +arg('careers', 300), GAMES = +arg('games', 60);
const SET = [...RECIPES.shuffle.map(([k]) => byKey[k]), ...ROSTER.shuffle.map((k) => byKey[k]), byKey[ROSTER.house]];
const isReport = (d) => d.type === 'event' && !d.played;
const kind = (d) => d.key === ROSTER.house ? 'trader' : isReport(d) ? 'report' : d.type === 'event' ? 'event' : d.type;
const KINDS = ['trader', 'asset', 'report', 'hazard', 'artifact', 'grace', 'remedy', 'event'];
const KIND_NAME = { trader: 'Traders', asset: 'Assets', report: 'Market Reports', hazard: 'Calamities', artifact: 'Relics', grace: 'Graces', remedy: 'Remedies', event: 'Events you play' };

// One game, watched from seat A. Returns the facts every rule reads.
class WGame extends Game {
  watch(me) { this._me = me; this._f = { seen: new Set(), played: new Set(), invested: new Set(), profit: new Set(), landed: new Set(), reports: new Set(), richer: new Set(), matured: new Set(), paid: new Map(), seeds: new Set(), snap: null, now: null }; }
  _look() { const me = this._me, f = this._f; if (!me) return; for (const c of me.hand) f.seen.add(c.key);
    for (const sd of me.seeds || []) f.seeds.add(sd); for (const sd of f.seeds) if (!(me.seeds || []).includes(sd)) { f.matured.add(sd.key); f.seeds.delete(sd); } }
  _worth() { const me = this._me; return me.cash + me.invest.reduce((s, a) => s + (this._f.paid.get(a) || 0), 0); } // cash, and the Assets held at what they cost: buying one is not a loss
  _closeRound() { const f = this._f; if (f.now && this._worth() > f.snap) f.richer.add(f.now); }
  async flipFate0(d) { const f = this._f; this._closeRound(); f.snap = this._worth(); await super.flipFate0(d); f.now = this.fateNow && this.fateNow.card && !this.fateNow.cancelled ? this.fateNow.card.key : null; if (f.now) { f.reports.add(f.now); f.seen.add(f.now); } this._look(); }
  async calamityLanded(p, t, c) { if (t === this._me) this._f.landed.add(c.key); return super.calamityLanded(p, t, c); }
  async act(p, a) { const me = this._me, f = this._f, cash = me.cash, held = a.t === 'sell' && me.invest.includes(a.a);
    const r = await super.act(p, a);
    if (a.t === 'play' && a.c && r !== false) { f.seen.add(a.c.key);
      if (p === me) { if (a.c.type === 'asset') { f.invested.add(a.c.key); f.paid.set(a.c, cash - me.cash); } else if (a.c.type !== 'trader') f.played.add(a.c.key); } }
    if (p === me && held && !me.invest.includes(a.a) && me.cash - cash > (f.paid.get(a.a) || 0)) f.profit.add(a.a.key);
    this._look(); return r; }
}
async function oneGame(seed, trader, swap, pins = null, rng = null) {
  const players = [{ name: 'A', recipe: 'shuffle', starter: trader, policy: new GreedyBot() }, { name: 'B', recipe: 'shuffle', starter: ROSTER.house, policy: new GreedyBot() }]; if (swap) players.push(players.shift());
  const g = new WGame({ players, seed }); const me = g.players.find((q) => q.name === 'A'); g.watch(me);
  if (pins && pins.length) { const them = g.players.find((q) => q !== me); for (const key of pins) { const from = [them.deck, them.hand].find((a) => a.some((c) => c.key === key)); if (!from) continue;
      const mine = me.deck.map((c, i) => i).filter((i) => !pins.includes(me.deck[i].key)); if (!mine.length) break; const j = mine[Math.floor(rng() * mine.length)], i = from.findIndex((c) => c.key === key); [from[i], me.deck[j]] = [me.deck[j], from[i]]; } }
  const r = await g.run(); g._closeRound(); g._look(); const f = g._f, won = r.winner === 'A';
  const limitKey = (SET.find((d) => d.limit) || {}).key, shortKey = (SET.find((d) => d.short) || {}).key;
  return { ...f, won, trader: me.trader ? me.trader.key : trader, turns: r.turns, relics: new Set(me.artifacts.map((c) => c.key)),
    limit: (me.stats.limits || 0) > 0 ? limitKey : null, shortPaid: (me.stats.shortsPaid || 0) > 0 ? shortKey : null, favor: (me.stats.hailWon || 0) > 0 };
}
// What each rule collects from one game, by kind of card. Each returns the keys of that kind earned this game.
const of = (set, k) => [...set].filter((key) => byKey[key] && kind(byKey[key]) === k);
const PLAY = (k) => (G) => of(G.played, k);
const eventsDone = (G) => [...of(G.played, 'event').filter((key) => { const d = byKey[key]; return !(d.short || d.bloom || d.trust); }), ...of(G.matured, 'event'), ...(G.limit ? [G.limit] : []), ...(G.shortPaid ? [G.shortPaid] : [])];
const RULES_BY = {
  trader: { 'play as them': (G) => [G.trader, ...(G.won ? [ROSTER.house] : [])], 'win as them': (G) => G.won ? [G.trader, ROSTER.house] : [] },
  asset: { 'invest in it': (G) => [...G.invested], 'sell it for more than you paid': (G) => [...G.profit] },
  report: { 'see it turn up': (G) => [...G.reports], 'come out of its round ahead': (G) => [...G.richer] },
  hazard: { 'play it': PLAY('hazard'), 'have it land on you': (G) => [...G.landed], 'either': (G) => [...new Set([...of(G.played, 'hazard'), ...G.landed])] },
  artifact: { 'equip it': PLAY('artifact'), 'still equipped at the end': (G) => [...G.relics], 'win with it equipped': (G) => G.won ? [...G.relics] : [] },
  grace: { 'play it': PLAY('grace'), 'play it, and her Favor is granted': (G) => G.favor ? of(G.played, 'grace') : [] },
  remedy: { 'play it': PLAY('remedy') },
  event: { 'play it': (G) => [...of(G.played, 'event'), ...(G.limit ? [G.limit] : [])], 'play it and see it pay': eventsDone },
};
const VERSIONS = {
  built: { trader: 'play as them', asset: 'invest in it', report: 'see it turn up', hazard: 'play it', artifact: 'equip it', grace: 'play it', remedy: 'play it', event: 'play it' },
  deeds: { trader: 'win as them', asset: 'sell it for more than you paid', report: 'come out of its round ahead', hazard: 'have it land on you', artifact: 'win with it equipped', grace: 'play it', remedy: 'play it', event: 'play it and see it pay' },
  gentle: { trader: 'play as them', asset: 'sell it for more than you paid', report: 'see it turn up', hazard: 'either', artifact: 'still equipped at the end', grace: 'play it', remedy: 'play it', event: 'play it and see it pay' },
};
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor((s.length - 1) / 2)]; }, p90 = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor((s.length - 1) * 0.9)]; };
const show = (v) => v > GAMES ? `${GAMES}+` : String(v);

const N = SET.length, byKind = Object.fromEntries(KINDS.map((k) => [k, SET.filter((d) => kind(d) === k)]));
const MARKS = [1, 2, 3, 5, 10, 20, 40, 60].filter((m) => m <= GAMES);
const curve = { seen: MARKS.map(() => 0) }, reach = {}, firstGame = {}, pageDone = {};
for (const v in VERSIONS) { curve[v] = MARKS.map(() => 0); reach[v] = { 50: [], 80: [], 100: [] }; firstGame[v] = {}; }
for (const k of KINDS) { pageDone[k] = {}; for (const r in RULES_BY[k]) pageDone[k][r] = []; }
const MAIN = !process.argv.includes('--pinonly'); // --pinonly: the WANTED lines alone (they play their own games, and take as long again)
let games = 0, wins = 0, rounds = 0;
for (let c = 0; c < (MAIN ? CAREERS : 0); c++) { const rng = makeRng(7919 * (c + 1));
  const have = { seen: new Set() }, pages = {}; for (const v in VERSIONS) have[v] = new Set();
  for (const k of KINDS) { pages[k] = {}; for (const r in RULES_BY[k]) pages[k][r] = { got: new Set(), at: GAMES + 1 }; }
  const at = {}; for (const v in VERSIONS) at[v] = { 50: GAMES + 1, 80: GAMES + 1, 100: GAMES + 1 };
  for (let i = 1; i <= GAMES; i++) { const G = await oneGame(1 + c * 1000 + i, ROSTER.shuffle[Math.floor(rng() * 8)], i % 2 === 0);
    games++; if (G.won) wins++; rounds += G.turns;
    for (const key of G.seen) if (byKey[key]) have.seen.add(key); have.seen.add(G.trader); have.seen.add(ROSTER.house);
    for (const k of KINDS) for (const r in RULES_BY[k]) { const pg = pages[k][r]; for (const key of RULES_BY[k][r](G)) if (key) pg.got.add(key); if (pg.at > GAMES && byKind[k].every((d) => pg.got.has(d.key))) pg.at = i; }
    for (const v in VERSIONS) { const h = have[v]; for (const k of KINDS) for (const key of RULES_BY[k][VERSIONS[v][k]](G)) if (key && !h.has(key)) { h.add(key); (firstGame[v][key] ||= []).push(i); }
      const n = SET.filter((d) => h.has(d.key)).length; for (const t of [50, 80, 100]) if (at[v][t] > GAMES && n >= Math.ceil(N * t / 100)) at[v][t] = i; }
    const m = MARKS.indexOf(i); if (m >= 0) { curve.seen[m] += SET.filter((d) => have.seen.has(d.key)).length; for (const v in VERSIONS) curve[v][m] += SET.filter((d) => have[v].has(d.key)).length; } }
  for (const v in VERSIONS) for (const t of [50, 80, 100]) reach[v][t].push(at[v][t]);
  for (const k of KINDS) for (const r in RULES_BY[k]) pageDone[k][r].push(pages[k][r].at);
}
if (MAIN) {
console.log(`${CAREERS} careers of ${GAMES} General shuffle games against The Octobot · ${N} pockets · the player wins ${(100 * wins / games).toFixed(1)}% · ${(rounds / games).toFixed(1)} rounds a game\n`);
console.log('CARDS IN THE BINDER (mean) after game'.padEnd(40) + MARKS.map((m) => String(m).padStart(6)).join(''));
for (const v of ['seen', ...Object.keys(VERSIONS)]) console.log(('  ' + v).padEnd(40) + curve[v].map((x) => (x / CAREERS).toFixed(1).padStart(6)).join(''));
console.log('\nGAMES TO REACH (median · 9 in 10 careers)'.padEnd(42) + 'half'.padStart(11) + '80%'.padStart(11) + 'all'.padStart(11) + `   full by game ${GAMES}`);
for (const v in VERSIONS) console.log(('  ' + v).padEnd(42) + [50, 80, 100].map((t) => `${show(med(reach[v][t]))} · ${show(p90(reach[v][t]))}`.padStart(11)).join('') + `   ${(100 * reach[v][100].filter((x) => x <= GAMES).length / CAREERS).toFixed(0)}%`.padStart(12));
console.log('\nA PAGE AT A TIME: games to fill every pocket of one kind (median · 9 in 10 careers · careers that fill it)');
for (const k of KINDS) { console.log(`  ${KIND_NAME[k]} (${byKind[k].length})`); for (const r in RULES_BY[k]) { const a = pageDone[k][r]; console.log(`      ${r.padEnd(36)} ${show(med(a)).padStart(4)} · ${show(p90(a)).padStart(4)} · ${(100 * a.filter((x) => x <= GAMES).length / CAREERS).toFixed(0)}%`); } }
for (const v of ['deeds', 'gentle']) { const rows = SET.map((d) => { const a = firstGame[v][d.key] || []; return { d, got: a.length / CAREERS, by20: a.filter((x) => x <= 20).length / CAREERS }; }).sort((x, y) => x.by20 - y.by20).slice(0, 12);
  console.log(`\nSLOWEST POCKETS, ${v}: collected by game 20 · by game ${GAMES}`); for (const r of rows) console.log(`  ${r.d.name.padEnd(30)} ${KIND_NAME[kind(r.d)].padEnd(16)} ${(100 * r.by20).toFixed(0).padStart(3)}% · ${(100 * r.got).toFixed(0).padStart(3)}%`); }
}
// WANTED: each version plays its own games, since what is pinned depends on what that binder lacks.
const PIN = +arg('pin', 0);
if (PIN) { console.log(`\nWANTED, ${PIN} pinned a game (the same seeds; each line plays its own games)`);
  console.log('  version'.padEnd(22) + 'wins'.padStart(7) + '   after game' + MARKS.map((m) => String(m).padStart(6)).join('') + 'half'.padStart(10) + '80%'.padStart(10) + 'all'.padStart(11) + '  full');
  const pinnable = SET.filter((d) => !['trader', 'report'].includes(kind(d)));
  for (const v in VERSIONS) for (const pinN of [0, PIN]) { const cv = MARKS.map(() => 0), rc = { 50: [], 80: [], 100: [] }; let n = 0, w = 0;
    for (let c = 0; c < CAREERS; c++) { const rng = makeRng(7919 * (c + 1)), prng = makeRng(104729 * (c + 1)), h = new Set(), at = { 50: GAMES + 1, 80: GAMES + 1, 100: GAMES + 1 };
      for (let i = 1; i <= GAMES; i++) { const lack = pinnable.filter((d) => !h.has(d.key)).map((d) => d.key), pins = []; while (pinN && pins.length < pinN && lack.length) pins.push(lack.splice(Math.floor(prng() * lack.length), 1)[0]);
        const G = await oneGame(1 + c * 1000 + i, ROSTER.shuffle[Math.floor(rng() * 8)], i % 2 === 0, pins, prng); n++; if (G.won) w++;
        for (const k of KINDS) for (const key of RULES_BY[k][VERSIONS[v][k]](G)) if (key) h.add(key);
        const have = SET.filter((d) => h.has(d.key)).length; for (const t of [50, 80, 100]) if (at[t] > GAMES && have >= Math.ceil(N * t / 100)) at[t] = i;
        const m = MARKS.indexOf(i); if (m >= 0) cv[m] += have; }
      for (const t of [50, 80, 100]) rc[t].push(at[t]); }
    console.log(('  ' + v + (pinN ? ` + pin ${pinN}` : '')).padEnd(22) + `${(100 * w / n).toFixed(1)}%`.padStart(7) + '             ' + cv.map((x) => (x / CAREERS).toFixed(1).padStart(6)).join('') + [50, 80, 100].map((t) => `${show(med(rc[t]))} · ${show(p90(rc[t]))}`.padStart(t === 100 ? 11 : 10)).join('') + `${(100 * rc[100].filter((x) => x <= GAMES).length / CAREERS).toFixed(0)}%`.padStart(6)); } }
