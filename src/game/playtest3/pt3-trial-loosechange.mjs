#!/usr/bin/env node
// TRIAL (2026-12-03): LOOSE CHANGE. BUILT the same day: three coins each from the start and a $25M jackpot are the rule now
// (pt3-sim.js: LOOSE CHANGE, RULES.purse, SLOT_COIN), so the purse is the engine's own and this file only sets the numbers.
// "As it stands" below is the machine as it stood when the trial was run: $5M a go, $80M, no limit ({ purse: null, slot: SLOT_ATTR }).
// Michelle: "what if we let players have some 'loose change' for the vending machine? That way, it doesn't cost a ridiculous sum for a
// beverage, and it also creates some strategic scarcity for the feature if, for example, they have 3 coins. The payout could also be
// adjusted and could pay in millions still - run a sim to find the optimal amount, but probably something like $25M is my hunch."
// The rule tried: each player starts the game with `coins` coins. A coin is not money: it buys one go at the vending machine (still
// once a turn, still no action) and nothing else, and there is no way to get more. The machine itself is as it is: of the die's
// eight faces three eat the coin, four give the drink that was pressed, one pays the jackpot.
//   worth   A uses the machine and B never does. A's share of the wins, less the same seats' share when neither uses it, is what the
//           machine is worth to the player who uses it. `--a` says how A uses it: once (a coin a turn from the first turn, the
//           default), behind (only while poorer than the rival: the bots' habit with the $5M machine).
//   game    both use it: how long the game is and how the decks split.
// The bots press Hopium Hops every time (Influence): what a choice between the three drinks is worth is not in these numbers.
//   node pt3-trial-loosechange.mjs [--games 12000] [--coins 3] [--jackpots 0,10,25,50,80,120] [--a once|behind] [--only worth|game] [--paid]
//   --paid: the machine as it stands for comparison ($5M a go, $80M, no limit, the bots' habit)
//   --only stay | staygame: STAYING AT $5M A GO. Michelle, the same day: "let me know if staying with the original cost of $5M is the
//           better option." The machine kept at $5M a go in the shapes it could take (the jackpot as it is or smaller, no limit or
//           three goes a game), beside three coins at $25M. stay: what each is worth to the player who uses it. staygame: the game
//           when both use it that way. [--rows 0,1,…] picks lines; [--control N] reuses a figure for "neither uses it".
import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const { Game, GreedyBot, RULES, SLOT_ATTR } = await import(pathToFileURL(path.join(HERE, 'pt3-sim.js')).href);
const ARGV = process.argv.slice(2); const arg = (k, d) => (ARGV.includes(k) ? ARGV[ARGV.indexOf(k) + 1] : d), flag = (k) => ARGV.includes(k);
const GAMES = +arg('--games', 12000), COINS = +arg('--coins', 3), JACKPOTS = arg('--jackpots', '0,10,25,50,80,120').split(',').map(Number), HOW = arg('--a', 'once'), ONLY = arg('--only', '');
// The purse was a subclass here until the rule was built (rules.coins); it is the engine's rules.purse now. behind: only while poorer than the rival.
class Bot extends GreedyBot { constructor(how) { super(); this.how = how; } pulls(g, p, lead) { return this.how === 'never' ? false : this.how === 'once' ? true : !!lead && g.netWorth(p) < g.netWorth(lead); } }
const PAID = { purse: null, slot: SLOT_ATTR }; // the machine until 2026-12-03: $5M a go, $80M, no limit
const rulesFor = (J) => ({ purse: COINS, slot: { ...SLOT_ATTR, stake: 0, jackpot: J / RULES.rate } });
async function series(howA, howB, rules, games = GAMES) { let aw = 0, n = 0, rounds = 0, r4 = 0, dev = 0, first = 0; const A = { pulls: 0, jack: 0, drinks: 0, eat: 0, net: 0 };
  for (let i = 0; i < games; i++) { const [da, db] = [['devotion', 'degen'], ['degen', 'devotion']][Math.floor(i / 2) % 2];
    const a = { name: 'A', recipe: da, policy: new Bot(howA) }, b = { name: 'B', recipe: db, policy: new Bot(howB) };
    const g = new Game({ players: i % 2 ? [b, a] : [a, b], seed: 71000 + i, rules }); const r = await g.run(); if (!r.winner) continue; n++;
    if (r.winner === 'A') aw++; rounds += r.turns; if (r.turns <= 4) r4++; if (r.winnerIdx === 0) first++; if (g.players.find((p) => p.name === r.winner).recipe === 'devotion') dev++;
    const st = g.players.find((p) => p.name === 'A').stats; A.pulls += st.pulls || 0; A.jack += st.pull_jackpot || 0; A.eat += st.pull_eat || 0; A.net += st.pullNet || 0; A.drinks += (st.pulls || 0) - (st.pull_jackpot || 0) - (st.pull_eat || 0); }
  return { a: 100 * aw / n, rounds: rounds / n, r4: 100 * r4 / n, dev: 100 * dev / n, first: 100 * first / n, pulls: A.pulls / n, jack: A.jack / n, drinks: A.drinks / n, net: A.net / n }; }
const pm = (196 * Math.sqrt(0.5 / GAMES)).toFixed(1); // a difference of two shares
const STAY = ONLY === 'stay' || ONLY === 'staygame';
if (ONLY !== 'game' && !STAY) { const c = await series('never', 'never', rulesFor(0));
  console.log(`\nWHAT THE MACHINE IS WORTH to the player who uses it (${HOW === 'once' ? 'a coin a turn from the first turn' : 'only while behind'}), against one who never does · ${GAMES} games a line · a figure is good to about ${pm} points`);
  console.log(`  neither uses it: A wins ${c.a.toFixed(1)}%`);
  if (flag('--paid')) for (const [how, say] of [['behind', 'only while behind (the bots)'], ['once', 'every turn']]) { const r = await series(how, 'never', PAID); console.log(`  as it stands ($5M a go, $80M, no limit), ${say.padEnd(28)} worth ${(r.a - c.a >= 0 ? '+' : '') + (r.a - c.a).toFixed(1)} · ${r.pulls.toFixed(2)} goes a game · ${r.drinks.toFixed(2)} drinks · ${r.jack.toFixed(2)} jackpots · ${r.net >= 0 ? '+' : ''}$${r.net.toFixed(0)}M a game from it`); }
  for (const J of JACKPOTS) { const r = await series(HOW, 'never', rulesFor(J)); console.log(`  ${COINS} coins, jackpot $${String(J).padStart(3)}M                    worth ${(r.a - c.a >= 0 ? '+' : '') + (r.a - c.a).toFixed(1)} · ${r.pulls.toFixed(2)} goes a game · ${r.drinks.toFixed(2)} drinks · ${r.jack.toFixed(2)} jackpots · +$${r.net.toFixed(0)}M a game from it`); } }
if (ONLY !== 'worth' && !STAY) { const NG = Math.min(GAMES, 4000); console.log(`\nTHE GAME when both use it · ${NG} games a line`);
  { const r = await series('never', 'never', rulesFor(0), NG); console.log(`  no machine at all            ${r.rounds.toFixed(2)} rounds · over by round 4 ${r.r4.toFixed(1)}% · first player ${r.first.toFixed(1)}% · Devotion ${r.dev.toFixed(1)}%`); }
  if (flag('--paid')) { const r = await series('behind', 'behind', PAID, NG); console.log(`  as it stands                 ${r.rounds.toFixed(2)} rounds · over by round 4 ${r.r4.toFixed(1)}% · first player ${r.first.toFixed(1)}% · Devotion ${r.dev.toFixed(1)}%`); }
  for (const J of JACKPOTS) { const r = await series(HOW, HOW, rulesFor(J), NG); console.log(`  ${COINS} coins, jackpot $${String(J).padStart(3)}M   ${r.rounds.toFixed(2)} rounds · over by round 4 ${r.r4.toFixed(1)}% · first player ${r.first.toFixed(1)}% · Devotion ${r.dev.toFixed(1)}%`); } }
if (STAY) { const slot = (J, stake) => ({ ...SLOT_ATTR, jackpot: J / RULES.rate, ...(stake == null ? {} : { stake }) });
  const LINES = [
    ['$5M a go · $80M · no limit · every turn', 'once', PAID],
    ['$5M a go · $80M · no limit · only while behind', 'behind', PAID],
    ['$5M a go · $40M · no limit · every turn', 'once', { purse: null, slot: slot(40) }],
    ['$5M a go · $25M · no limit · every turn', 'once', { purse: null, slot: slot(25) }],
    ['$5M a go · $25M · no limit · only while behind', 'behind', { purse: null, slot: slot(25) }],
    ['$5M a go · $25M · three goes a game', 'once', { purse: 3, slot: slot(25) }],
    ['$5M a go · $80M · three goes a game', 'once', { purse: 3, slot: SLOT_ATTR }],
    ['three coins · $25M (the rule now)', 'once', { purse: 3, slot: slot(25, 0) }],
  ];
  const rows = arg('--rows', '') ? arg('--rows').split(',').map(Number) : LINES.map((_, i) => i), money = (v) => `${v >= 0 ? '+' : '-'}$${Math.abs(v).toFixed(0)}M`;
  if (ONLY === 'stay') { const c = arg('--control', '') ? +arg('--control') : (await series('never', 'never', rulesFor(0))).a;
    console.log(`\nSTAYING AT $5M A GO: what the machine is worth to the player who uses it, against one who never does · ${GAMES} games a line · good to about ${pm} points · neither uses it: A wins ${c.toFixed(2)}%`);
    for (const i of rows) { const [say, how, rules] = LINES[i]; const r = await series(how, 'never', rules); console.log(`  ${say.padEnd(48)} worth ${(r.a - c >= 0 ? '+' : '') + (r.a - c).toFixed(1)} · ${r.pulls.toFixed(2)} goes · ${r.drinks.toFixed(2)} drinks · ${r.jack.toFixed(2)} jackpots · ${money(r.net)} a game from it`); } }
  else { const NG = Math.min(GAMES, 4000); console.log(`\nSTAYING AT $5M A GO: the game when both use it that way · ${NG} games a line`);
    for (const i of rows) { const [say, how, rules] = LINES[i]; const r = await series(how, how, rules, NG); console.log(`  ${say.padEnd(48)} ${r.rounds.toFixed(2)} rounds · over by round 4 ${r.r4.toFixed(1)}% · first player ${r.first.toFixed(1)}% · Devotion ${r.dev.toFixed(1)}%`); } } }
