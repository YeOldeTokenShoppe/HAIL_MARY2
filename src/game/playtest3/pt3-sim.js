#!/usr/bin/env node
// RL80 R-cana — Playtest 3: ONE MONEY (PLAYTEST3.md). A sim-only prototype, forked from
// playtest2/pt2-sim.js on 2026-11-16. Playtest 2 is untouched.
//
// Money is money. There is one currency, cash, counted in $M, and your cash is your score.
// An Asset counts for nothing until you sell it. First to $1B.
//
// How the fork does it with the Playtest 2 card set (designs.js is shared and unedited):
//   · every Liquidity number on a card — cost, income, "collect N" — is worth RULES.rate $M
//   · every Prosperity number is already $M: "bank 100" is "collect $100M"
//   · p.cash is the one pool. p.liq and p.pros still exist, as VIEWS of it, so the Playtest 2
//     rules text runs unchanged: p.liq is cash counted in old coins, p.pros is the score (cash;
//     with --assets, cash plus the portfolio at its sale price)
//   · an Asset has one sale price (its old Prosperity value); only a gamble keeps a second,
//     safe price. The winner is decided at the end of a turn, not the instant money lands.
//
//   node pt3-sim.js --games 2000              (two players, the default; --players 3 or 4 for more)
//   node pt3-sim.js --rate 10 --goal 1000 --start 5      (the knobs; see RULES)
//   node pt3-sim.js --verbose --seed 7
export function makeRng(seed) { let s = seed >>> 0 || 1; return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ── The set's designs live in src/game/rcana/set/designs.js — the one source of truth ──
// pt2-build.js inlines that file here for the browser table; Node imports it directly.
import { DESIGNS, titleOf, ASSET_RISK } from '../rcana/set/designs.js';
import { TRINITY, ATTRS, ETHOS_UNIT, MARKET, GOD_CANDLE, RETYPE, RETIRED, VULNERABILITY, TRADER_DIE } from '../rcana/set/trinity.js';
// THE VENDING MACHINE (rules.bar). ONE CAN AND A CANDLE since 2026-11-27 (evening): the three cans with their three lists were too
// much to read and decide (they opened in about one game in three and a user won 50.5%). Now there is one kind of can.
//   A CAN: taking it is an action (the "play a card" one of the three). It stands on your coaster and stops the next Calamity
//   played on you, by itself, after the Sacred Heart and the Pathos roll have had their chance. One can for each player in a game
//   (CAN_STOCK), whatever the flavour: Coffee, RL80 Energy and the Stiff Drink are the same can in different paint (`attr` is
//   flavour only). The Octobot does not drink: for it the can is a charge (`boost` is the name it sees).
//   PICK ONE (PICK_ONE): the can or the candle, one thing from the machine for each player in a game. Defence or luck.
//   Buying the rival a drink is off (CAN_TREAT): the bots did it in 2 to 3% of games. RL80 Energy no longer stops a strike.
//   A VOTIVE CANDLE is on the shelf too (the trial is pt3-trial-candle.mjs): one for each player in a game, bought with the same
//   action, and lit at once, a candle like any other (three at most). The Octobot may buy one: it acquires the candle by paying,
//   not by an act of faith, and it is the only candle it can have.
// The key `espresso` is Coffee and `alcohol` is the Stiff Drink (the keys the table's art uses).
const CAN_DOES = { stops: 'a Calamity', short: 'stops the next Calamity played on you', covers: 'The next Calamity played on you fails' };
export const DRINKS = {
  espresso: { name: 'Coffee', boost: 'Overclock', attr: 'logos', ...CAN_DOES },
  alcohol:  { name: 'Beer', boost: 'Firewall', attr: 'pathos', ...CAN_DOES },
  energy:   { name: 'RL80 Energy', boost: 'Power Surge', attr: 'ethos', ...CAN_DOES },
};
export const CAN_STOCK = 1; // cans (of any flavour) for each player in a game
export const PICK_ONE = true; // the machine sells each player ONE thing in a game: the can or the candle, never both (2026-11-27, late)
export const CAN_TREAT = false; // buying your rival a drink: off since the one-can machine
const SET_BONUS = 50; // $M more on each sale of an Asset while its holder has another of the same set (designs.js: `set`)
const GOD_CANDLE_BONUS = GOD_CANDLE; // flat Prosperity bonus per sale while The God Candle burns: $100M (trinity.js, where the card frame reads it too, 2026-12-07)
// The game calls every card what the CARD calls itself: a design's printed
// name (the lotería La Máquina over the engine's Enigma Machine) becomes its
// name here, so the table, the gallery and the log all match the print.
for (const d of DESIGNS) d.name = titleOf(d); // the printed title, by EDITION (designs.js)
// Playtest 3's own card values, layered over the shared set so designs.js (and Playtest 2) stay as they are.
export const PT3 = {
  // THE TRINITY, as three printed numbers (2026-11-16): Liquidity (liq, and cost = liq), Credibility (halo:
  // what good standing pays) and Equanimity (eq). The values live in ../rcana/set/trinity.js, which the
  // code-drawn card frame reads too, so the card and the engine cannot drift apart.
  ...Object.fromEntries(Object.entries(TRINITY).map(([k, t]) => [k, { liq: t.liq, cost: 0 /* Traders are free since 2026-11-24: liq is income only */, halo: t.cred, eq: t.eq }])),
};
// No halo and no composure: the devil lives on his wager, which is a plain money bet now — heads collect 3.
// (Heads paid 3 until 2026-11-20: with a full set of attributes as well, he opened at 62%.)
Object.assign(PT3.diablito, { wager: 3 /* $30M since 2026-12-08, with the traits out; $20M before, and "on a 1 he pays $30M" is his vulnerability (VULNERABILITY, trinity.js) */, wagerLoss: 0, text: 'At the start of your turn, roll the die: 5 or higher, collect 3 Liquidity' });
// THE DEGEN LEADS (2026-11-24): Connor, The Prospector and The Gambler are who a Degen plays as; Eugene is the deck's wild card.
// Connor's wager pays $30M (it was $20M); The Prospector's Assets cost $20M less (it was $10M); The Gambler's Lucky Streak covers
// every die she rolls (lucky(), below); Eugene's Spectacle adds $25M an Asset (it was $50M), and Degen carries one of him.
Object.assign(PT3.prospector, { discount: 2 });
// TRADE ONLY (2026-11-24): with no salary, the abilities that pay money each turn are the only steady income, so they were
// re-set: Connor's wager back to $20M (at $30M he opened at 60%), Saint GR80's Vow $15M a candle (it was $25M), and Eugene's
// Spectacle back to $50M an Asset (he had been cut to $25M that morning, and opened at 43% without it).
Object.assign(PT3.monje, { vow: 10 }); // $10M since 2026-11-28: with the prayer burning the candles more of them are lit (at $15M he opened at 57%, at $10M 55%)
// SPEED (The Octobot, 2026-11-24): a bot sees an opportunity and takes it before anyone else can. Whoever opens as The Octobot
// takes the first turn, and it draws two cards a turn. It has no religious observances: no candle lights for it, and a Grace
// in its hand is sold for $30M. This replaces Eight Arms (`arms`). Tried and set aside: two main actions a turn (`speed`), which
// it had too few cards to use (a player staying as it won 36%); both together (89%); selling the turn it buys (`fastSell`, +3).
// EIGHT ARMS, the same day: the eight is its signature. It opens with eight cards and holds eight (everyone else five and
// seven), on top of the first turn and two cards a turn. The bigger hand is not the engine (alone, a player staying as it won
// 31% to 36%); the two cards a turn are. Together: 53%. `arms` below is the old Eight Arms, an extra Asset bought or sold: off.
// THE MARKET (2026-11-24). A bull run happens to everybody, so the cards that paid one player for it are Fates now, and they
// move the price of every Asset for the round they are turned (`market`, in $M; Game.market, read by saleBonus()):
// Bull Run, Full Moon and Short Squeeze are bull Fates (+$50M a sale); Token Unlock (supply floods in) and Flash Crash are
// bear Fates (-$50M; Flash Crash still takes its quarter of the cash). The God Candle's +$100M is the same thing, larger.
// They were "pay $20M, collect $100M at once": free at the net amount played identically, so the price did nothing.
for (const [k, m] of Object.entries(MARKET)) PT3[k] = k === 'crash' ? { market: m } : { played: false, cost: 0, market: m, pros: 0, perHaz: 0, rivalsCollect: 0, text: `${m > 0 ? 'Bull' : 'Bear'} market: this round, every Asset's price is $${Math.abs(m)}M ${m > 0 ? 'higher' : 'lower'}` }; // MARKET is in ../rcana/set/trinity.js, shared with the card frame
// BEAR MARKET IS A MARKET STATE (2026-12-02; Michelle: "let's make bear and bull market cards both market states"). It was a Calamity
// played on a rival ("bank at most 75 from a single card"), and "bear market" was also what The Sell-Off, Flash Crash and The Holy
// Roller made of a round: one name for two things. The card is the mirror of Bull Run now, a Market Report that makes the round a bear
// market (MARKET.bear, trinity.js). The cards that spoke of the Calamity speak of the state: Real Estate and the Savings Bond
// (`bearProof`) are not lowered by a bear market (saleBonusFor), and a bear market liquidates the Leveraged Fund (`perp`: Perpetuals until 2026-12-07; bearHits). The Stimulus
// clears what is left for it to clear. In the decks a Liquidity Trap (Devotion) and a second Tax Collector (Degen) stand where Bear Market was: 6,000 bot games each way
// gave Devotion 50.5% and the first player 49.4%, games of 7.09 rounds and 2.06 Calamities played a game (before: 49.6%, 49.1%, 7.01, 2.08).
Object.assign(PT3.bear, { type: 'event', subtype: 'Calamity' });
PT3.stimulus = { ...(PT3.stimulus || {}), clears: ['taxman', 'trap', 'paperhands'], text: 'Collect $50M. If a Tax Collector or a Liquidity Trap is on your desk, clear it too' };
PT3.godcandle = { ...(PT3.godcandle || {}), text: 'A bull market: this round, every Asset\'s price is $100M higher' }; // it burns for the round (event(), below); the card and the table print TRINITY_TEXT.godcandle
Object.assign(PT3.bot, { speed: false, arms: false, draws: 2, opens: 8, prays: true /* KEEPS THE FAITH (2026-12-16; Michelle: "The bot, like the player, even if not religious, per se, should play as if there's a chance Our Lady can really be helpful"): it lights candles and asks for her Favor like any Trader, and no longer sells its Graces. Trial: pt3-trial-devout.mjs (Traders 51.9% with holds 5) */, unseen: true /* EIGHT ARMS, NO SOUL (2026-12-17; Michelle: "It says it 'goes first' and it holds 5 cards ... why would it only hold 5 cards? Especially when it has 8 arms?"): the dice decide who goes first, it holds seven like anyone, and Our Lady never appears to it (witness). Traders 49.8% against it (4000 games; 50.8% before, with first and holds 5) */ /* holds: 5, 8 until 2026-12-15: once Our Lady's Favor became help (rules.favor), the Octobot, which hardly uses candles, won 54%; holding five brings the Traders back to 51.6% (pt3-trial-octobot.mjs) */, fastSell: false, first: false /* true until 2026-12-17: it took the first turn whatever the dice said */, graceSale: 3, abilityName: 'Eight Arms' });
// THE OCTOBOT, AN ORDINARY TRADER (2026-12-19; Michelle: "i'm a little uneasy with the different rules for Octobot - having a different number of
// cards, and not being able to see Our Lady", then of the trial, pt3-trial-octobot2.mjs, "let's go with that"): dealt five like anyone, Our Lady
// appears to it like anyone, and it has an ability and a vulnerability like the eight. HIGH-FREQUENCY TRADING: it may sell an Asset on the turn
// it buys it (`fastSell`). Vulnerability: Quantum Hack costs it $75M (trinity.js). 16,000 games: the Traders win 49.7% against it, each 47.3-51.6%
// (eight cards and no apparitions: 53.6%; the same rules as everyone with no ability: 53.8%). Its Synergy with Tech Stock was "sells the same
// turn", which the ability now covers: Tech Stock costs it $20M less instead.
Object.assign(PT3.bot, { opens: 5, unseen: false, fastSell: true, abilityName: 'High-Frequency Trading', companion: { card: 'tech', short: 'Tech Stock costs $20M less', kind: 'cost', off: 2, text: 'costs $20M less to buy' }, text: 'You may sell an Asset on the turn you buy it. A long shot still waits a turn' });
// THE TRAITS ARE OUT (2026-12-08; rules.traits, and the note at VULNERABILITY in trinity.js). What a Trader's traits did that was theirs
// alone is written into their ability: Marisol LOOKS at three cards when she draws for her turn (`looks`; it was her Insight 4), and what
// she does not take goes to the bottom. VIRGIL IS A CARD, no longer a Trader: "Knock one Calamity off your table", a Remedy at $10M.
Object.assign(PT3.investigadora, { looks: 3 });
PT3.gato = { type: 'remedy', clears: 'any', cost: 1, companion: null, abilityName: null, text: 'Knock one Calamity off your table' };
// THE CUT LIST (2026-12-03). Michelle, of the trial in PLAYTEST3.md ("which mechanics earn their place?"): "i think this is a solid
// proposal", and "Players will now choose one Trader and stick with it through game." Seven things left the game together:
//   · Locations as a card type. Pawn Shop, Prediction Market and The Catacombs are out of the set (RETIRED, trinity.js); The Nativity
//     and Back to the 80s are Events and The Chart Cathedral is a Relic (RETYPE). The engine's Location code (p.location, cold
//     storage, the pawn, the market bets) is still below and nothing reaches it: no card in a Playtest 3 deck has that type.
//   · becoming another Trader: the Traders are a ROSTER a player chooses from before the deal, and no deck holds one. The code
//     that plays a Trader from a hand is still below too, and no hand can hold one.
//   · an apparition's extra action (rules.apparitionGift ''), Nerve's second offer (nerveOffer), Influence carrying a Calamity past
//     Nerve (inflCarry), disgrace and Saving Face (oneState: scandal is the only state), good deeds (earnedHalo), uncorking.
// THE NATIVITY is a planted Event: three rounds on, the Niño arrives: a candle, then $75M (`bloom` and `candle`, the Seed Round's way).
// BACK TO THE 80s is an Event that stays in effect (`standing`): its player looks at one more card when they draw, for the rest of the game.
// THE CHART CATHEDRAL does as a Relic what it did as a Location. THE CELLAR is no longer uncorked for a candle.
// PURGATORY returned the last discarded Trader. None is discarded now: it lights its candle, and waits for Michelle's new line.
// (Their types and numbers are in trinity.js: RETYPE, which the code-drawn frame reads too. Only the engine's own words are here.)
PT3.nacimiento = { ...(PT3.nacimiento || {}), text: 'Set it out: three rounds on, the Niño arrives. Light a candle and collect $75M' };
PT3.eighties = { ...(PT3.eighties || {}), text: 'You have seen the future: for the rest of the game, you look at one more card when you draw' };
PT3.catedral = { ...(PT3.catedral || {}), text: 'The market makes you two offers: take the better. Whenever any player lights a candle, collect $25M' };
PT3.cava = { ...(PT3.cava || {}), uncork: false, text: 'Vintage: worth $25M more every second round you hold it' };
// GROWTH (2026-12-03). The three Assets that grow said "each round"; the engine adds it every second round (baseProsOf, below). Michelle:
// "ok change the text for now". The cards' own lines are TRINITY_TEXT (trinity.js); these are the engine's and the table's words.
PT3.bono = { ...(PT3.bono || {}), text: 'Grandmother’s gift: worth $25M more every second round held, and a bear market does not lower its price' };
PT3.mine = { ...(PT3.mine || {}), text: 'Every second round held, worth $25M more' };
PT3.short = { ...(PT3.short || {}), text: 'Bonus play: pin it to an Asset your rival holds. When it leaves their portfolio, collect $100M, unless they sold it in a bull market' }; // rules.shortFree (2026-12-03); "Bonus play" since 2026-12-04 (it said "No action")
// EUGENE'S SPECTACLE COUNTS $25M ON EACH UNSOLD ASSET (2026-12-04). It was $50M, which designs.js keeps for Playtest 2. He headed both
// tables: 55% with his own deck and 63% in the General shuffle; at $25M, 51 and 61 (PLAYTEST3.md, "Trials for Nerve and Insight").
// With Nerve's new rule and Marisol's Nerve at 2 (below, and trinity.js) all eleven Traders stand between 46 and 52. The card's own
// line is TRINITY_TEXT.unicornio; this is the engine's number and the table's words.
// AND IT COUNTS AN ASSET FROM THE ROUND AFTER IT IS BOUGHT (2026-12-07, `tellAfter`), which is when anyone could first sell it. He went
// to Devotion's roster that night (Michelle: "make Eugene work in devotion somehow"), and with that deck an Asset that counted the
// moment it was bought won him 61% of his seats and the deck 53% to 54%: Fine Art bought for $50M was $325M on the spot. The wait
// and the premium at $0 bring him level with the deck's other Traders (PLAYTEST3.md, "Eugene in Devotion").
PT3.unicornio = { ...(PT3.unicornio || {}), premium: 0, tellAfter: 1, text: 'Each unsold Asset counts toward your billion at its valuation, a round after you buy it' };
// THE SPECTACLE, NEW (2026-12-18; Michelle: cash is the only score, and Eugene's Assets counting on paper kept raising questions; then "how about the
// speculative and growth assets sell for double?", and of the trial, pt3-trial-spectacle.mjs, "let's go with that"): in a bull market his Growth and
// Speculative Assets sell for double their target. Always double: 66.0% against The Octobot; in a bull market only: 55.4% (the others 50 to 55%).
PT3.unicornio = { ...PT3.unicornio, narrative: false, premium: 0, hype: { mult: 2, bull: true }, text: 'In a bull market, your Growth and Speculative Assets sell for double their target' };
PT3.anima = { ...(PT3.anima || {}), text: 'To the shrine: light a candle. One of your rival’s Assets waits: it cannot be sold on their next turn', holds: true }; // PURGATORY's second line (2026-12-03, night): `holds`
for (const k of ['cherub', 'confession']) PT3[k] = { ...(PT3[k] || {}), savingGrace: 0 };
export const byKey = Object.fromEntries(DESIGNS.map((d) => [d.key, { ...d, ...(RETYPE[d.key] || {}), ...(PT3[d.key] || {}) }]));
// A card's printed title, for the log: N('gato') is its name, U('gato') the same in capitals.
const N = (key) => byKey[key].name; const U = (key) => N(key).toUpperCase();
// CREDIBILITY IS A STATE, NOT A COUNT (2026-11-16). A Trader is IN GOOD STANDING or IN SCANDAL.
//   · in good standing they earn +1 income (the old full-Credibility bonus)
//   · a strike (any Calamity landing on you, Fall From Grace) puts them in scandal
//   · a second strike while in scandal DISCREDITS them — unless a Saving Face card or the Shroud is spent
//   · a candle, the Press Release, the Tattoo or the Confession puts them back in good standing; while a
//     Scandal card still sits on you, only the Press Release (which clears it) and the Confession can
// The engine keeps the state in the old fields: cred is 2 for every Trader, credNow 2 = good standing,
// 1 = in scandal, 0 = discredited. Nothing is counted at the table.
for (const d of Object.values(byKey)) if (d.type === 'trader') d.cred = 2;
const standing = (t) => (t.credNow == null || t.credNow >= t.cred ? 'in good standing' : 'in scandal');
// Two 40-card starter recipes: Devotion (deeds, remedies, slow money) and Degen
// (hazards, gambles, the Unicorn's compounding). Deck identity is the collectible premise.
export const RECIPES = {
  devotion: [ // SAINT'S SKULL AT $20M (2026-12-17) took Devotion from 50.4% to 44.0%: Coin-Op Confession, Limit Order and Dashboard Mary (set to 0) gave way to a second Chart Cathedral, Seed Round and Cellar: 50.7% (9000 games)
 // no Trader cards since 2026-12-03 (THE CUT LIST): its five Traders are ROSTER.devotion, chosen before the deal
    // THE MARKET (2026-11-24): Bull Run x2 and Short Squeeze x2 became Fates. In their place: a second Tech Stock and Cellar, a
    // Savings Bond and a Stablecoin (modest Assets: with Ethos 4 on every sale, strong ones gave Devotion 58% to 67%).
    ['tech', 1] /* MORE VARIETY (2026-12-17; Michelle: "Tech Stock and Blue Chip get used the most by far ... Will you evaluate and advise if i need more card options?"): copies cut to one, other Assets in their place. Devotion 49.9% (6000 games) */, ['jardin', 1], ['realestate', 1], ['goldbar', 1] /* Diamond Hands' place (2026-11-26) */, ['cava', 2], ['plata', 1], ['bono', 1], ['stablecoin', 1], ['nacimiento', 1], ['catedral', 2], /* The Black Swan and Tech Rekt left for THE FATES (2026-11-24); Tax Collector and Paper Hands came in */ ['short', 1] /* The Short where the Tax Collector was (2026-11-29): it was in neither starter deck */, ['index', 1] /* Paper Hands' place (2026-11-26) */, ['bluechip', 1], ['semilla', 2],
    ['trap', 1] /* a Liquidity Trap where Bear Market was (2026-12-02): Bear Market is a Market Report now, and this gives The Stimulus something of Devotion's to clear */, ['rug', 1],
    ['junk', 1] /* The Bell's place (2026-11-26) */, ['tortilla', 1], ['gato', 1] /* Virgil, a card since 2026-12-08, where the second Miracle Tortilla was */, ['skull', 1], /* The Offering's place (2026-12-01) */ // Saint's Skull where The Press Release was (2026-11-23)
    ['heart', 1], ['stoploss', 1] /* Pocket Saint's place (2026-12-01) */, /* the Pawn Shop, in The Halo's place since 2026-11-23, left with the Locations (2026-12-03) */ ['rosary', 1], ['grail', 1], ['tattoo', 1] /* Dashboard Mary and The Tattoo: out for a day for the stand-ins (EVEN DECKS, below), back with HER OWN CARDS */, ['fineart', 1] /* Sacred Geom8ry's place (2026-11-26) */,
    ['cherub', 1], ['fountain', 1], ['anima', 1], ['visitor', 1],
    // EVEN DECKS (2026-12-03; Michelle: "stand-in cards are fine for now"). Devotion played 0.6 Calamities a game to Degen's 2.5 and touched
    // its rival on 11% of its turns to Degen's 53%. Two cards that reach the rival stand in here, where Dashboard Mary and The Tattoo were,
    // until Michelle's own cards are made; Degen gave up a Tax Collector and a Rug Pull (44% of its Calamities ended the game in the hand).
    // HER OWN CARDS (2026-12-03, night; Michelle: "add 'The Audit', and 'The Purgatory', etc. - whatever is needed to achieve the balance and
    // optimal gameplay"). The stand-ins go home. The Audit has Tax Collector's place here and The Offering has Scandal's; Purgatory holds an
    // Asset; Dashboard Mary and The Tattoo are back (above); and Degen has its second Tax Collector and Rug Pull again. 35 cards and 33.
    // On the bots: Devotion 50.0% and 50.6% (12,000 games on each set of seeds; PLAYTEST3.md, "The Audit, The Offering and Purgatory, built").
    ['audit', 1], ['ofrenda', 1]], // The Visitor where The Tears was (2026-11-23); // Coin-op Confession where The Cleansing was (2026-11-22)
  degen: [ // no Trader cards since 2026-12-03 (THE CUT LIST): its five Traders are ROSTER.degen (six until 2026-12-07, when Eugene went to Devotion)
    // THE MARKET: Bull Run, Full Moon and Token Unlock became Fates. In their place: Real Estate, a second Blue Chip, a third Tech Stock.
    ['meme', 1], ['tech', 1] /* MORE VARIETY (2026-12-17; Michelle: "Tech Stock and Blue Chip get used the most by far ... Will you evaluate and advise if i need more card options?"): copies cut to one, other Assets in their place. Devotion 49.9% (6000 games) */, ['cava', 1], ['bono', 1] /* a Savings Bond, not the Classic Car: Devotion 49.8% to 47.2% (9000 games) */, ['index', 1], ['racehorse', 1] /* Paper Hands' place (2026-11-26) */, ['perp', 1], ['bluechip', 1], ['realestate', 1], ['jardin', 1], ['ponzi', 1],
    // THE FATES (2026-11-24): The Whale, The Wheel, Mardi Gras, God Candle, Fire Horse, The Illumin80 and Fall From Grace left for
    // the shared deck. In their place: Oil Field Claim, Bull Run, Full Moon, Tax Collector, and a second Bear Market, Rug Pull
    // and Exit Scam. Seven money cards in their place gave Degen 57% to 68%; none at all, 42%; this mix, 51%.
    ['oil', 1], ['taxman', 2] /* two again since 2026-12-03, night (HER OWN CARDS, above): the second, which stands where Bear Market was, was out for a day while Devotion borrowed the card */,
    ['rug', 2] /* two again (HER OWN CARDS) */, ['hack', 1], ['scam', 1], ['short', 2] /* two Shorts where the second Bear Market and Exit Scam were (2026-11-29): Garth Gila's own card was not in his deck */, ['escandalo', 1], ['infierno', 1], ['stimulus', 1] /* The Stimulus where Liquidity Trap was (2026-12-01): Devotion had drifted to 55% */,
    ['tortilla', 1],
    ['heart', 1], ['stablecoin', 1], ['porkbellies', 1] /* Forex since 2026-12-12 (the key is Pork Bellies'); the Enigma Machine's place (2026-11-26) */, // a Stablecoin where The Skull was (2026-11-21): the deck had lost two earning Assets that day
    ['rideordie', 1], ['lottery', 1], ['motherboard', 1],
    ['limit', 1],
    // LOST SOUL (2026-12-03): Degen's candle. Two copies: one is drawn in six games in ten and only nudges it; with two Degen prays as
    // often as Devotion and the decks' split does not move (PLAYTEST3.md, "five new lines for cards"). The second copy holds the place
    // of a second card with a candle (Day of the Dead, if it is made).
    // DAY OF THE DEAD (the same evening) is made, and has that place: one of each.
    ['lostsoul', 1], ['muertos', 1],
    ['bullflag', 2], ['bearflag', 2], ['morningstar', 2], ['eveningstar', 2], ['doji', 2]], // THE PATTERN CARDS (2026-12-20, on trial): two of each since that night (one of each: a player played 1.3 a game and often met none in a short one; with two, 2.2, and length, the first player's share and the Traders' spread do not move)
};
// THE GENERAL SHUFFLE (2026-11-20, a third mode for testing): no starter decks. Every card in the set, one
// copy each. When every player's recipe is 'shuffle' the Game deals it that way (Game.general): any Trader may
// open, and the Market deck holds every Market Report.
// DEALT INTO A DECK EACH (rules.sharedDeck: false, the rule since 2026-12-07, night). The Market Reports come out, the rest
// is shuffled and dealt round the table a card at a time, and each player draws from their own deck into their own discard
// pile, as with a starter deck. Each card is still in the game once: one in your deck is one your rival will not draw.
// Until then it was ONE deck that both players drew from, with one shared discard pile (sharedDeck: true; Game.shared).
// Why it changed: from one deck, the cards Insight looks at and leaves are the rival's next draws, so Insight did a second
// job there that it does nowhere else. Dealt, a point of Insight is worth what it is with a starter deck: no drink at the vending
// machine is worth more than another (from the one deck Coffee was worth four points), the player who goes first wins 48% (49% with
// the starter decks, 51% from the one deck), and the ten Traders stand 11 points apart where they stood 14 (pt3-trial-shuffle.mjs,
// 36,000 games a line; PLAYTEST3.md, "The General shuffle, dealt into a deck each").
// TWO OF THESE (2027-01-01), so that a Remedy is there to answer with (rules.remedyAnswers): with one Virgil and one Miracle Tortilla a Calamity
// is answered 0.7 times a game, with two of each 1.2. rules.twins false: one of each, for the guided First Game, whose deal is recorded.
const TWINS = ['gato', 'tortilla'];
// A DOZEN PATTERN CARDS, SIX A GAME (rules.patternDeal, 2027-01-01). All twelve at once crowded the hand and ran half a round longer. They are drawn
// by dice of their own, from the seed, so the rest of the deal is the seed's as it was. `keep` goes in first.
export const PATTERNS = DESIGNS.filter((d) => d.pattern).map((d) => d.key);
export function dealtPatterns(seed, n, keep) { if (n == null || n >= PATTERNS.length) return PATTERNS; const r = makeRng((Math.imul(seed | 0, 131) + 7) >>> 0), held = (keep || []).filter((k) => PATTERNS.includes(k)).slice(0, n), pool = PATTERNS.filter((k) => !held.includes(k));
  while (held.length + pool.length > n) pool.splice(Math.floor(r() * pool.length), 1); return PATTERNS.filter((k) => held.includes(k) || pool.includes(k)); }
RECIPES.shuffle = DESIGNS.filter((d) => byKey[d.key].type !== 'trader' && !RETIRED.includes(d.key)).map((d) => [d.key, TWINS.includes(d.key) ? 2 : 1]); // by the type Playtest 3 gives a card: Virgil is in it since 2026-12-08
// THE ROSTER (2026-12-03): who a player may open as. A Trader is chosen before the deal, is never drawn and is never replaced
// (the October prototype called them Leaders: rcana/LEADERS.md). In the General shuffle a Trader one player takes is off the other's list.
// The Byzantine General left the set on 2026-12-07 (RETIRED, trinity.js), and Eugene took Devotion's fifth seat the same night: five Traders
// a deck, and ten in the General shuffle. Seed Round, Eugene's own card, was in Devotion's deck already and was never in Degen's.
// EIGHT TRADERS (2026-12-08). Michelle: "For general shuffle, have 8 traders - move virgil to events (he knocks off the cards) and octobot is
// the bot opponent. Roll a d8 for a trader assignment of the remaining 8 traders." Four a deck now, and the eight of ROSTER.shuffle are the
// faces of the d8, in this order: Saint GR80, The Influencer, Marisol, Eugene, Connor, Brent Crude, The Gambler, Garth Gila. The Octobot is
// ROSTER.house: nobody rolls it; in the General shuffle the table seats BOT as it (a `starter` the constructor takes there and nowhere else).
export const ROSTER = { devotion: ['monje', 'celebridad', 'investigadora', 'unicornio'], degen: ['diablito', 'prospector', 'abuela', 'garth'], house: 'bot' };
ROSTER.shuffle = [...TRADER_DIE]; // THE DIE'S ORDER IS THE CARDS' (2026-12-08, later): each of the eight prints its number (trinity.js TRADER_DIE), so the list is read from there and not built from the two rosters
export const STARTER = RECIPES.devotion;
// BUILT DECKS (2026-12-17; Michelle: "Can we begin the first stage - deckbuilding step?"; the plan: RL80 Trading Card Game, what a complete TCG
// needs). A player brings a list of card keys (cfg.deck); the game shuffles it as it shuffles a starter deck. The rules are DECK_RULES, a
// starting point to test: 35 cards, two of a card at most, at least 10 Assets, at most 8 Calamities. The pool is every card of the set a deck
// can hold: not a Trader (chosen apart, as now) and not a Market Report (the Market deck stays shared). One check (checkDeck) serves the deck
// builder, the table and, online, the server. A built deck's Trader is any of the eight (ROSTER.custom).
// AT MOST 20 ASSETS (maxAssets, 2026-12-19; Michelle: "let's cap the number of asset cards"). The trial (pt3-trial-assetcap.mjs) found the game
// limits them itself, since one Asset is bought a turn: decks of 16 to 22 Assets do best, and from 28 up they lose. So 20 costs the best decks
// nothing; it keeps a new builder out of a deck that cannot work, and keeps 15 cards of every deck for everything else.
export const DECK_RULES = { size: 35, copies: 2, minAssets: 10, maxAssets: 20, maxCalamities: 8 };
const isReport = (d) => d.type === 'event' && !d.played;
export const DECK_POOL = RECIPES.shuffle.map(([k]) => byKey[k]).filter((d) => d && !isReport(d) && d.type !== 'trader').map((d) => d.key);
ROSTER.custom = [...TRADER_DIE];
// BOT'S DECKS (2026-12-17): three plans to meet a built deck with, each legal under DECK_RULES. `cards`: [key, copies].
const expand = (L) => L.flatMap(([k, n]) => Array.from({ length: n }, () => k));
// RETUNED 2027-01-01, once a Remedy could answer from the hand (pt3-trial-retune.mjs): one card in Long Shots and The Raider, two in each Hard deck.
// Against the Standard decks and the Devotion starter: Steady Income 48.6%, Long Shots 50.9%, The Raider 51.2%; Compound Interest 63.8%,
// Moonshots 64.2%, Corporate Raider 65.8% (15,000 fresh games or more each).
export const BOT_DECKS = {
  income: { name: 'Steady Income', say: 'Safe Assets, income and protection', cards: [['rug', 1], ['scam', 1], ['short', 1], ['mine', 1], ['porkbellies', 1], ['bluechip', 2], ['stablecoin', 2], ['jardin', 2], ['bono', 2], ['realestate', 2], ['index', 1], ['cava', 2], ['semilla', 2], ['limit', 2], ['stoploss', 2], ['skull', 1], ['catedral', 2], ['heart', 1], ['ofrenda', 2], ['gato', 1], ['tortilla', 1], ['stimulus', 1], ['taxman', 1], ['trap', 1]] },
  longshots: { name: 'Long Shots', say: 'Speculative Assets, candles and Our Lady', cards: [['catedral', 2], ['meme', 2], ['racehorse', 2], ['oil', 2], ['fineart', 1], ['perp', 2], ['junk', 2], ['mine', 2], ['plata', 1], ['ofrenda', 2], ['cherub', 2], ['fountain', 2], ['lostsoul', 2], ['muertos', 1], ['ponzi', 1], ['rosary', 1], ['lottery', 1], ['dashboard', 1], ['tattoo', 1], ['tortilla', 1], ['gato', 1], ['escandalo', 1], ['infierno', 1], ['short', 1]] },
  raider: { name: 'The Raider', say: 'Growth Assets, Calamities and Shorts', cards: [['catedral', 2], ['tech', 2], ['porkbellies', 2], ['grail', 2], ['plata', 1], ['rideordie', 1], ['cava', 1], ['mine', 1], ['stablecoin', 1], ['rug', 2], ['scam', 2], ['taxman', 2], ['hack', 1], ['trap', 1], ['short', 2], ['audit', 2], ['ponzi', 1], ['skull', 2], ['heart', 1], ['stimulus', 1], ['rewind', 1], ['anima', 2], ['ofrenda', 1], ['gato', 1]] },
};
for (const d of Object.values(BOT_DECKS)) d.keys = expand(d.cards);
// BOT'S HARD DECKS (2026-12-17; Michelle chose a Standard/Hard setting over making BOT's three decks stronger). Each was climbed by
// pt3-trial-optimise.mjs --theme from the Standard deck of the same plan, 150 steps of 300 games, and keeps its character (THEMES there).
// Against BOT_DECKS and the two starter decks, in 6000 fresh games each: Compound Interest 64.7%, Moonshots 65.0%, Corporate Raider 66.8%.
export const BOT_DECKS_HARD = {
  income: { name: 'Compound Interest', say: 'Safe Assets and income, with a sharper edge', cards: [['bluechip', 1], ['bono', 2], ['cava', 2], ['goldbar', 1], ['index', 1], ['jardin', 2], ['mine', 1], ['porkbellies', 1], ['realestate', 2], ['stablecoin', 2], ['tech', 2], ['inherit', 1], ['limit', 1], ['semilla', 2], ['short', 2], ['infierno', 1], ['rug', 2], ['scam', 1], ['taxman', 1], ['tortilla', 2], ['catedral', 1], ['heart', 1], ['skull', 2], ['gato', 1]] },
  longshots: { name: 'Moonshots', say: 'Speculative Assets and Our Lady, with teeth', cards: [['fineart', 2], ['grail', 1], ['meme', 2], ['mine', 2], ['oil', 2], ['perp', 2], ['plata', 1], ['racehorse', 2], ['eighties', 1], ['lostsoul', 2], ['semilla', 2], ['escandalo', 1], ['rug', 2], ['scam', 1], ['gato', 2], ['tortilla', 2], ['catedral', 1], ['dashboard', 1], ['skull', 1], ['cherub', 2], ['fountain', 1], ['ofrenda', 2]] },
  raider: { name: 'Corporate Raider', say: 'Calamities and a broad portfolio', cards: [['bono', 1], ['cava', 2], ['fineart', 1], ['grail', 2], ['junk', 1], ['plata', 2], ['porkbellies', 1], ['rideordie', 2], ['stablecoin', 1], ['tech', 2], ['audit', 1], ['ponzi', 1], ['semilla', 1], ['hack', 1], ['infierno', 1], ['rug', 2], ['scam', 1], ['taxman', 2], ['gato', 1], ['stimulus', 1], ['tortilla', 2], ['catedral', 2], ['heart', 2], ['skull', 2]] },
};
for (const d of Object.values(BOT_DECKS_HARD)) d.keys = expand(d.cards);
export function checkDeck(keys, R = DECK_RULES) { const errors = [], count = {}; for (const k of keys || []) count[k] = (count[k] || 0) + 1;
  const n = (keys || []).length, assets = (keys || []).filter((k) => byKey[k] && byKey[k].type === 'asset').length, cal = (keys || []).filter((k) => byKey[k] && byKey[k].type === 'hazard').length;
  if (n !== R.size) errors.push(n < R.size ? `${R.size - n} more card${R.size - n === 1 ? '' : 's'} needed: a deck is ${R.size} cards` : `${n - R.size} card${n - R.size === 1 ? '' : 's'} too many: a deck is ${R.size} cards`);
  for (const [k, c] of Object.entries(count)) { if (!DECK_POOL.includes(k)) errors.push(`${byKey[k] ? byKey[k].name : k} cannot go in a deck`); else if (c > R.copies) errors.push(`${byKey[k].name}: ${c} copies, ${R.copies} at most`); }
  if (assets < R.minAssets) errors.push(`${R.minAssets - assets} more Asset${R.minAssets - assets === 1 ? '' : 's'} needed: ${R.minAssets} at least`);
  if (R.maxAssets != null && assets > R.maxAssets) errors.push(`${assets - R.maxAssets} Asset${assets - R.maxAssets === 1 ? '' : 's'} too many: ${R.maxAssets} at most`);
  if (cal > R.maxCalamities) errors.push(`${cal - R.maxCalamities} Calamit${cal - R.maxCalamities === 1 ? 'y' : 'ies'} too many: ${R.maxCalamities} at most`);
  return { ok: !errors.length, errors, n, assets, calamities: cal, count }; }
export const HAIL_DIE_SIDES = 8;
export const MIRACLE_MAX = 3; // Miracles a player may hold at once
// The knobs of the one-money economy.
//   rate   $M per old Liquidity coin (costs, income, every "collect N")
//   goal   net worth that wins, in $M (1000 = $1B)
//   start  opening cash, in old coins (× rate)
//   crash  the share of their cash a Flash Crash takes from anyone holding 8+ coins' worth (was half)
//   rugFreezes  true: a Rug Pull also takes the victim's portfolio out of their net worth until cleared
//   countAssets false (the rule since 2026-11-16): CASH ONLY — an unsold Asset counts for nothing, you sell to score.
//               true (--assets) is the first draft, where the portfolio counted at its sale price
//   calamityStrikes true (the rule since 2026-11-16): any Calamity that lands on you is a strike (--nostrikes: only Scandal and the Fall)
//   die 8 (the rule since 2026-11-16): ONE DIE, a d8, for every roll in the game. 6 (--d6) is Playtest 2's mix:
//               a d6 for everything but the Hail Mary. On the d8 each target moves up one to keep its odds close:
//               gambles 5+ -> 6+ and 3+ -> 4+, El Gato 4+ -> 5+; El Gallo and the Lottery Ticket pay on an 8
//   earnedHalo  true (the rule since 2026-11-16; --nohalo turns it off): a Trader can EARN a halo by helping the
//               rival — offering them a card, which they may refuse (a refused offer still uses the turn),
//               or clearing a Calamity off their table. One halo at most: +1 income while in good standing,
//               knocked off by a strike. candleHalo (--candlehalo) adds your first candle as a third way.
//               giftBlind (--blind): the rival draws the card at random from your hand and cannot refuse it
//   scandalFuse  trial, off: a Scandal left on you for a full round is a second strike (--fuse)
//   finishRound true (the rule): the round is played out before the win is read, so everyone has had the same
//               number of turns. false (--sudden) ends the game on the turn someone gets there: going first then wins 56%
//   income      false (the rule since 2026-11-24): TRADE ONLY. A Trader earns nothing each turn; players open with more cash
//               (start: 10) and Ethos pays on each sale (ethosBonus). true (--income) is the old salary: liq + Ethos a turn, start 5
//   prayer      THE OPENING PRAYER (2026-11-24). Nobody starts with money. Before the first turn each player rolls the die, a
//               prayer for a windfall: the highest roll starts with `windfall` coins, everyone else with `rest` coins and
//               `candles` candles already lit (capital for one, grace for the other). A tie is rolled again. Plain rolls: no
//               Trader's ability touches them. null (--noprayer): everyone opens with `start` coins, as before
//   slots, draws THE FULLER TURN (2026-11-24). A turn is no longer one main action. You draw `draws` cards (2), then may do up to
//               `slots` things (3), one of each kind, in any order: BUY one Asset, SELL one Asset (or uncork one), and take one
//               MAIN ACTION (any other card, a gift, paying a Calamity off, the Hail Mary). Passing ends the turn. An apparition
//               and The Singular80 add free actions of any kind after those. slots: 0, draws: 1 (--oneaction) is the old turn.
//               More to do needed more cards: with one card a turn the slots went unused (1.45 actions a turn, openers 36-78%).
//   fates       THE FATES (2026-11-24). The Events that fire for the whole table are no longer in anyone's deck: they are one shared
//               deck, and one is turned at the start of each round (`per: 'turn'`, a trial: at the start of every turn). The
//               player it is turned FOR alternates by round: they witness an apparition, roll The Black Swan, are initiated by
//               The Illumin80, and their Enigma Machine may intercept it. The Singular80 is in it only in the General shuffle
//               (`skip`), as before. null (--nofates): such Events are drawn from the decks they are in, and fire on the draw
//   bar         THE VENDING MACHINE: one can and a candle (DRINKS, above). false (--nobar): no machine
//   trade       TRADING WITH THE RIVAL (2026-11-26). Once on your turn you may offer your rival one card at a price you name: an Asset
//               from your portfolio, or any card from your hand. They take it or leave it. `min`: the bots only offer a card worth
//               at least that many $M more to the buyer than to themselves (at $20M they traded three times a game and the
//               starters tilted; at $50M about once, nearly always for a companion or a set). null (--notrade): no trading
//   recycle     true (the rule since 2026-11-26): a sold Asset goes to its seller's discard pile and comes round again when the deck is
//               reshuffled. false: it leaves the game, as before; then the supply of Assets is finite, and once Fire Horse stopped
//               handing out money a table could run dry with nobody at the goal (PLAYTEST3.md)
//   disgrace    'stay' (the rule since 2026-11-24): a second strike DISGRACES the Trader. They stay at the desk, since a Trader is
//               who you play as, with no ability, no Ethos bonus, no Pathos and a blind draw, until they are back in good
//               standing (a candle, The Confession, The Press Release). null (--leave): they are discarded, as before
// THE SLOT MACHINE (rules.slot, 2026-11-27 late): the vending machine malfunctions. Put the stake in, once a turn, and it costs no
// action; the die decides what drops (`table`, one entry a face; the player is not shown it). Nothing is bought on purpose any more:
// while `slot` is set the can and the candle cannot be chosen (slot: null brings the pick-one machine back).
//   eat      nothing: the machine keeps the money          refund   the coins come back
//   coffee   you read the next Fate until it is turned     energy   one more action this turn
//   beer     it stands on your coaster and stops the next Calamity played on you (a second one: the coins come back)
//   candle   a votive candle, lit at once (a fourth: the coins come back)       jackpot  `jackpot` coins
// `lucky`: The Gambler's Lucky Streak counts on this die too.
// ONE EFFECT (2026-11-28): with `drinks` set, every drink does the same thing, more or less of it: it stands on your desk and your
// next Asset sale pays that many $M more (p.drink; paid in sell()). A stronger drink replaces a weaker one; a weaker or equal one
// is wasted. SLOT_MIXED is the first machine (a coffee that reads the Fate, an extra action, a beer shield, a candle): put it in
// RULES.slot to compare.
// YOUR PICK (2026-11-30): the machine has three buttons, and the one pressed matters. `table` entries: 'pick' it works, and the
// drink you pressed drops; 'other' it drops one of the other two (you may do better than you asked); 'eat', 'jackpot' as before.
// The stake is $5M (half a coin; the tags on the model's shelves say 5). `price` is there for a price for each drink, in coins
// (e.g. { liquid80: 0.5, coffee: 1, energy: 1.5 }); null: every drink costs the stake. Hopium Hops is Liquid80 now (the can in
// the model); 'hops' is kept in DRINK_NAMES so a game saved before the change still reads.
// THE THREE DRINKS AND THE THREE TRAITS (Michelle, 2026-12-01, the evening): Coffee, see clearly (Insight) · Fluid80 Tea, keep your
// cool (Nerve) · Hopium Hops, create a buzz (Influence). The keys are the model's cans until its art changes: `liquid80` is the
// tea and `energy` is the hops.
export const DRINK_NAMES = { liquid80: 'Fluid80 Tea', coffee: 'Coffee', energy: 'RL80 Energy', hops: 'Hopium Hops' }; // `energy` was Hopium Hops until 2026-12-14 (SLOT_TWO)
const ATTR_WORD = { logos: 'Insight', ethos: 'Influence', pathos: 'Nerve' }; // a trait by the name on the table, for the log (it said "ethos +1" until 2026-12-02)
export const SLOT = { stake: 0.5, price: null, jackpot: 10, lucky: true, drinks: { liquid80: 20, coffee: 40, energy: 60 }, table: ['eat', 'eat', 'eat', 'other', 'other', 'pick', 'pick', 'jackpot'] };
// A DRINK FOR EACH ATTRIBUTE (trial, 2026-11-30; not the rule): with `attr` set, a drink does not pay on a sale. It stands on the
// desk and lends `boost` points of its attribute (Liquid80 Ethos, Coffee Logos, Energy Pathos) until the end of the drinker's
// next turn (`lasts` rounds on; 99: until another drink replaces it). A new drink replaces the old one. `stack: n`: instead, every
// drink is a point for the rest of the game, up to n points from drinks on one attribute. Game.sip(p, attr) is the points on loan.
// THE RULE SINCE 2026-11-30 (late), for Michelle to play: every drink is one point for the rest of the game, up to three on an attribute.
export const SLOT_ATTR = { ...SLOT, jackpot: 8 /* $80M since 2026-12-01 (night): with no cash drink, $50M left the machine worth nothing */, table: ['eat', 'eat', 'eat', 'pick', 'pick', 'pick', 'pick', 'jackpot'] /* never the wrong drink (Michelle): it eats the coin, gives what you pressed, or pays out */, attr: { liquid80: 'ethos', coffee: 'logos', energy: 'pathos' }, boost: 1, lasts: 1, stack: 3 };
SLOT_ATTR.attr = { liquid80: 'pathos', coffee: 'logos', energy: 'ethos' }; // tea Nerve, coffee Insight, hops Influence
// LOOSE CHANGE (rules.purse, 2026-12-03). Michelle: "what if we let players have some 'loose change' for the vending machine? That
// way, it doesn't cost a ridiculous sum for a beverage, and it also creates some strategic scarcity for the feature if, for example,
// they have 3 coins." And, of the trial (pt3-trial-loosechange.mjs; PLAYTEST3.md): "let's do $25M. Let's give all the coins up
// front. It's up to the player to remember to use them all or not." Each player starts the game with `purse` coins (p.purse). A
// coin here is a token, not money (the engine counts money in "coins" of $10M: a different thing): it buys one go at the machine,
// still once a turn and still no action, and nothing else; there is no way to get more, and a coin not spent by the end is
// worth nothing. The machine takes no money (stake 0) and its jackpot is $25M. Until then it took $5M a go, with no limit, and
// paid $80M, which was worth 6.6 points of win rate to a player who had a go every turn: { purse: null, slot: SLOT_ATTR }.
export const SLOT_COIN = { ...SLOT_ATTR, stake: 0, jackpot: 2.5 };
// DRINKS THAT WORK ONCE (rules.slot: SLOT_ONCE, 2026-12-08). With the traits out a drink has no trait to raise, and Michelle chose "One-use
// drinks". Coffee: look at `coffee` cards on your next draw for the turn and keep one. Fluid80 Tea: the next Calamity played on you fails on
// a roll of `liquid80` or higher, and the Tea is used up either way (as she chose it, it always failed: bots that pressed Tea first then won
// 54% with Devotion's deck; at 5 or higher, 51%). Hopium Hops: your next Asset sale pays `energy` $M more. One of each may stand on the desk,
// and the machine does not sell a drink its player still holds (Game.drinkHeld). The coins, the die's table and the jackpot are SLOT_COIN's.
export const SLOT_ONCE = { ...SLOT_COIN, attr: null, stack: 0, once: { coffee: 3, liquid80: 5, energy: 25 } };
// TWO DRINKS (the rule since 2026-12-14, for Michelle to play). "i think i want to remove Fluid80. Coffee is popular and so are energy
// drinks. Alcohol is fun but could impair a trader", and, of the energy drink, "One more action would be a good fit". The machine sells
// Coffee and RL80 Energy (the Hopium Hops can, relabelled; the key stays `energy`, as the model's button does). Coffee: draw a card at
// once. RL80 Energy: one more action this turn. Neither waits on the desk, so either may be bought again on a later go. Measured in
// pt3-trial-twodrinks.mjs (option C; 16,000 games a line): a bot that spends its coins won 55.9% against one that never visits (54.3%
// with the three drinks as they were), Coffee alone 54.0%, Energy alone 55.9%. SLOT_ONCE: the three drinks.
export const SLOT_TWO = { ...SLOT_ONCE, drinks: { coffee: 40, energy: 60 }, once: { coffee: 'draw', energy: 'action' } };
export const SLOT_BLIND = { stake: 2, jackpot: 10, lucky: true, drinks: { liquid80: 20, coffee: 40, energy: 60 }, table: ['eat', 'eat', 'eat', 'liquid80', 'liquid80', 'coffee', 'energy', 'jackpot'] }; // until 2026-11-30: $20M, and the button did not matter
export const SLOT_MIXED = { stake: 2, jackpot: 10, lucky: true, table: ['eat', 'eat', 'refund', 'coffee', 'energy', 'beer', 'candle', 'jackpot'] };
// THE PRAYER BURNS THE CANDLES (rules.rekindle, 2026-11-28): the Hail Mary is no longer once a game. Praying puts your candles out
// (and The Fountain's coin with them); light `need` new ones and you may pray again. The first prayer pays `hailPay($200M)`, any
// later one `later` $M. null: once a game, as before. (Once it was used, mid-game, Graces and candles were noise.)
export const REKINDLE = { need: 1, later: 100 };
// TRADING IS OFF (2026-11-29): `trade: null`. Against the Bot it never came up (about half a trade a game between two bots, and no
// measurable effect on length or balance). `trade: TRADE` brings it back.
export const TRADE = { min: 50 };
// THE MARKET'S OFFER (the rule since 2026-11-30, late, for Michelle to play; sellRoll: null brings the printed price back). When you
// go to sell an Asset the d8 is rolled: the face adds to or takes from its price ($M, `flat`). That is the offer. Take it, or hold:
// the Asset stays, and (`shop`) the turn's sale is not spent, so you may ask about another Asset; one offer an Asset a turn.
// The gamble cards (Meme Coin, Racehorse, Oil Field Claim) keep their own roll. Trials: pt3-trial-selldie.mjs, pt3-trial-offer.mjs.
// THE CANDLES OF THE REPORTS THAT MOVE NO PRICE (2026-12-20, on trial; see Game.turnCandle): good news is a green candle, bad news a red
// one. Every other report that moves no price is a doji. A bull or bear report is green or red by its market.
export const CANDLE_NEWS = { green: ['moneda', 'feast', 'mardigras', 'special'], red: ['fall', 'techwreck', 'moralhazard', 'swan'] };
export const SELL_OFFER = { flat: [-100, -50, -25, 0, 0, 25, 50, 100], offer: true, shop: true };
// WHEN YOU SELL IS A DECISION (the rule since 2026-12-03, for Michelle to play: "ok we can try 'any number of sales and leave the die
// alone'"). With one sale a turn a sale not made was a sale lost, so a player who waited for the better round lost to one who sold at
// once (3.8 points in 4,000 bot games; pt3-trial-selltiming.mjs). Two things turn that round, and they come together:
//   sells     how many Assets may be sold in one turn. SELLS_ANY: as many as you hold (each still gets one offer a turn, and an
//             Asset bought this turn still waits a turn). 1 was the rule.
//   forecast  true: next round's Market Report lies face up, and every player reads it (foresees). It was Insight 4's alone
//             (false: as before, with rules.foresight).
// The bots wait as a player would (GreedyBot.holdsFor). In the trial waiting was then worth 4.0 points (3.0 in the General shuffle)
// and a game ran 6.58 rounds with 12.4% over by round 4 (7.04 and 6.8% before); the offer die is as it was.
export const SELLS_ANY = 99;
// THE OPENING ROLL AND LIQUIDITY (the rule since 2026-12-01, for Michelle to play). Roll the d8: the highest goes first, and whoever
// does not starts with `candles` lit (none since 2026-12-12: PRAYER, below). Nobody is given a windfall: each player begins with `base` coins plus `liq` coins for each
// point of their opening Trader's Liquidity (the attribute called Ethos until today; the key is still `ethos`): $125M to $200M.
// `liquidity: true`: the attribute no longer adds to a sale (only an earned halo does, $10M), and a Liquid80 from the machine is
// cash at once, d8 x $10M. PRAYER_WINDFALL is the opening before ($200M to the higher roll, $100M and two candles to the other),
// with `liquidity: false`. Trials: pt3-trial-liquidity.mjs, pt3-trial-attr.mjs.
// STRONGER EFFECTS FOR THE WEAK CARDS (trial, 2026-12-01; rules.buff, all off): Michelle would sooner strengthen them than cut them.
//   rosary     when you pray the Hail Mary, one candle stays lit (and it still draws a card for each candle lit)
//   catedral   'offer': The Chart Cathedral's holder rolls the market's offer twice and keeps the better, and it no longer pays on a
//              candle; 'both': it does both
//   stimulus   The Stimulus pays $50M when played, and clears a Bear Market, Tax Collector or Liquidity Trap if one is there
//   infierno   The Inferno is debt as well: its victim pays $20M at the start of each turn
//   stoploss   Pocket Saint is STOP LOSS instead: no wards and no Nerve; the market's offer is never worse than $25M under the price
export const BUFF_ALL = { rosary: true, catedral: 'offer', stimulus: true, infierno: true };
// THE RULE SINCE 2026-12-01 (later): The Rosary keeps every candle through a prayer, The Chart Cathedral does both, The Stimulus pays.
// The Inferno is as it was. Stop Loss is a card of its own now (designs.js: `stop`), in Pocket Saint's place.
export const BUFF = { rosary: 'all', catedral: 'both', stimulus: true };
export const DEED_WORTH = 25; // what a candle lit by a good deed is worth to the bots, in $M (a Grace is 20 to them)
// NO CANDLES FOR GOING SECOND (2026-12-12): `candles` was 2, lit for the player who does not go first. Michelle: "the roll is part of
// the game and the losing flip has to accept the slight disadvantage." The first turn is worth about three points with none: the
// player who goes first wins 53.1% with the starter decks, 52.0% in the General shuffle, and against The Octobot, which always goes
// first, the other player wins 48.4% (PLAYTEST3.md, "Going second without the two candles").
export const PRAYER = { liq: 0, base: 15, candles: 0 }; // $150M each since the evening of 2026-12-01 (it was $100M + $25M a point of Liquidity, { liq: 2.5, base: 10 })
export const PRAYER_WINDFALL = { windfall: 20, rest: 10, candles: 2 };
// THE LAST PRAYER (the rule since 2026-12-13, for Michelle to play). After a game BOT won by about $1.15 billion to her $350M she asked
// whether a player badly behind should have a shot at catching up on the last round; pt3-trial-longshot.mjs tried five ways. In the final
// round (someone else holds the goal and the round is not over), a player behind may pray once a game: answered only on the die's
// top `faces` (1: an 8; no candle needed, no Miracle may roll it again), it pays the gap and `plus` more, enough to overtake. It is the
// turn's main action and burns the candles, as a Hail Mary does. In 20,000 bot games a seed, the bots praying it whenever they may: 7% of games won by it,
// comebacks on the last turn 14% to 21%, and the first player's wins 53.4% to 48.8% (it falls to whoever moves after the leader). Answered on a 7 or an 8
// it won 12% and tipped the seats the other way; more money for a player far behind earlier in the game (half the gap, or $500M)
// changed almost nothing. lastPrayer: null, no prayer.
// THE WHEEL, SPUN (the rule since 2026-12-14, for Michelle to play). Michelle: "It seems to kind of miss more interesting possibilities
// with the spinning wheel", and "it should apply to the player who pulled it". Its art has eight wedges, as the die has eight faces: the
// one who turns the Market Report rolls and takes the wedge it lands on, clockwise from the pointer. `next` is on that player's next
// Asset sale. Table W2 of pt3-trial-wheel.mjs: in 40,000 bot games the spinner went on to win 50.3% (49.5% with the swap alone), from 59.7%
// on the crown to 38.1% on the skull; the seats and the decks did not move.
export const WHEEL = [
  { w: 'bull', name: 'The bull', next: 50 }, { w: 'bars', name: 'The rising bars', next: 100 }, { w: 'purse', name: 'The empty purse', pay: 100 },
  { w: 'skull', name: 'The skull', lose: 'best' }, { w: 'bear', name: 'The bear', next: -50 }, { w: 'hourglass', name: 'The hourglass', swap: true },
  { w: 'laurel', name: 'The laurel', candle: true, else: 25 }, { w: 'crown', name: 'The crown', collect: 100 },
];
export const LAST_PRAYER = { faces: 1, plus: 50 };
// OUR LADY'S FAVOR IS HELP (2026-12-15). Michelle: "a set cash payout doesn't feel quite right"; then "a favor clears the player's calamities and
// makes any speculative asset they hold pay off in full"; and of a Favor for nothing: "If they have no calamities, no speculative assets, then
// they really don't have a reason to ask for help, do they?" favor: 'rescue': she is asked only by a Trader with a Calamity on them or a
// Speculative Asset in their portfolio; granted, she clears the Calamities and every Speculative Asset held sells at once, in full (a gamble
// wins; any other sells at its price, no offer die). No cash of her own. null: the $200M / $100M of before. Trial: pt3-trial-favor.mjs
// (rescueOnly: Traders v Octobot 46.9% against 52.5% with cash; asked 0.9 a game; the one who can ask wins 53.2%).
// reportWitness 'all' (2026-12-16; Michelle, of a Miracle that went to BOT from a report that turned itself): an apparition on the Market Report gives
// every player a Miracle. null: only the player the round's report was turned for, as before. Trial: pt3-trial-devout.mjs (Traders 51.9%).
export const RULES = { lateSense: true /* THE LAST TURN, KNOWN FOR ONE (2027-01-01): see GreedyBot.late. false: the bots and the Coach score it like any other, as before */, patternDeal: 6 /* SIX PATTERN CARDS A GAME (2027-01-01): the set holds a dozen, and each General shuffle is dealt this many, drawn by the seed (dealtPatterns). null: all of them */, patternKeep: null /* pattern cards a deal must include: the table passes the ones a player has pinned in the binder */, remedyAnswers: true /* A REMEDY ANSWERS FROM THE HAND (2027-01-01): see answersTo. Trial: pt3-trial-borrowed.mjs. false: only an equipped Sacred Heart stops a Calamity */, flipGamble: false /* see Game.quick */, trend: { add: 25, newsMarket: false /* A TREND ON A NEWS CANDLE MOVES PRICES ONLY (2026-12-20, late; Michelle: "probably stop news-candle trend from counting as bull market, although i am uncertain about that one"; true: it is a bull or bear market like any other). See Game.turnCandle, bullMarket */ } /* THE TREND (2026-12-20, ON TRIAL; null: off): a candle the same colour as the one before it moves the market $25M further that round. See Game.turnCandle */, coffeeBury: true /* 2026-12-19: a Coffee may put the next Market Report at the bottom (pt3-trial-coffee.mjs) */, reportMiracle: false /* 2026-12-18: Our Lady on a Market Report gives the extra action, not a Miracle */, offerMiracle: true /* 2026-12-18: a Miracle may ask the market again */, roseLit: 'one' /* THE ROSE'S CANDLE (2026-12-17): see the Rose in play() */, roseTruce: true, coffeeLasts: 2, reportsForAll: true, roseGift: 20 /* $50M until 2026-12-17: now a truce comes with it (roseTruce) */, roseCandles: 2, favorShorts: true, reportWitness: 'all', favor: 'rescue', lastPrayer: LAST_PRAYER, rekindle: REKINDLE, sellRoll: SELL_OFFER, slot: SLOT_TWO /* SLOT_ONCE (three drinks) until 2026-12-14 */ /* drinks that work once, since 2026-12-08; SLOT_COIN: each drink a point of a trait for the game, with traits: true */, purse: 3 /* LOOSE CHANGE: coins for the vending machine, all of them from the start (null: no purse and no limit) */, bar: true, trade: null, recycle: true, disgrace: 'stay', fates: { per: 'round', skip: ['singular'] }, slots: 3, sells: SELLS_ANY, forecast: false /* NOBODY SEES NEXT ROUND (2026-12-15; Michelle: "it seems to me that no one sees it until its turned"; then "hide it with the coffee peek, but only the player who got the coffee sees it"). true from 2026-12-03: it lay face up for everyone. Trial: pt3-trial-forecast.mjs (on 51.6% Traders v Octobot, off 53.0%; whoever alone sees wins 53.7%) */, draws: 2, prayer: PRAYER, liquidity: true, trait3: 'infl', inflOffer: 25, nerveOffer: false, deedCandle: true, buff: BUFF, income: false, rate: 10, goal: 1000, start: 10, crash: 0.25, rugFreezes: false, countAssets: false, finishRound: true, calamityStrikes: true, scandalFuse: false, die: 8, earnedHalo: false, candleHalo: false, giftsAlwaysTaken: false, giftKeen: 1, giftBlind: false, attrs: true, apparitionGift: '' /* a Miracle, and no extra action (2026-12-03); it was 'action+miracle' */, inflCarry: false /* Influence carrying a Calamity past Nerve */, dailyDice: false /* THE DAY'S DICE (2026-12-19, the Daily Challenge): true gives every turn dice of its own, worked out from the seed and the turn's number, so what a player did in earlier turns does not change what the dice show in this one. Everyone who plays a seed meets the same dice turn by turn. Off, every die comes from the game's one stream, as always. The deal, the Trader and the opening roll are the seed's either way */, limitBonus: 25 /* A LIMIT ORDER FILLS AT $25M OVER THE PRICE (2026-12-19; Michelle: "yes"). At the price itself (0, the card until then) its holder won 48.1%: the fill only undid a poor die, and a poor die can be declined for nothing. At $25M over, 49.0% (pt3-trial-limit.mjs) */, oneCalamity: true /* ONE CALAMITY A TURN (2026-12-19): the four conditions are Bonus plays now (`free` in designs.js), so without this three or four could land on a player in one turn. A fraud counts, and so does one that is turned away. Trial: pt3-trial-calamity.mjs (the attacker's share is the same with the limit as without) */, shortFree: true /* THE SHORT takes no action: one a turn, beside the main action (2026-12-03; false: it is the turn's main action, as before) */, oneState: true /* scandal is the only state: no disgrace, no Saving Face */,
  extraAnytime: true /* a free action (The Singular80's) may be taken at any point of the turn, and a pass ends the turn (2026-12-04). false: it comes after the usual three, and a pass among the three only ends the three, as before */,
  marketFrom: 2 /* THE MARKET OPENS IN ROUND 2 (2026-12-04): the first Market Report is turned at the start of this round; before it none is, and the deck's top card waits face up as next round's. 1: a report every round from the first, as before */,
  nerveBack: 'refund' /* A CALAMITY THAT NERVE TURNS AWAY goes back to its owner's hand with what it cost (2026-12-04). true: the card comes back and the money is gone. false: it goes to their discard pile and the money is gone, as it did until then */,
  botDrink: true /* a bot chooses its drink at the vending machine (GreedyBot.picks, 2026-12-04). false: Hopium Hops every time, as before */,
  traits: false /* THE THREE TRAITS ARE OUT (2026-12-08): no Insight, Influence or Nerve. Everyone draws the top card, no Calamity is turned away by a roll and no offer is talked up. true: the three as they were (ATTRS, trinity.js), for which also slot: SLOT_COIN, scandalOff: false, nemesis: false */,
  scandalOff: true /* IN SCANDAL A TRADER'S SPECIAL ABILITY IS OFF, and their own card's bonus with it, until a candle returns them to good standing (2026-12-08). Until then scandal only made a Trader draw blind, which with Insight gone is nothing. false: that */,
  nemesis: true /* EACH TRADER'S VULNERABILITY (VULNERABILITY, trinity.js; 2026-12-08): one Calamity or one Market Report that costs them more. false: none */,
  sharedDeck: false /* THE GENERAL SHUFFLE IS DEALT (2026-12-07, night): the shuffled set is dealt into a deck for each player, each with their own discard pile. true: one deck and one discard pile that everyone draws from, as it was until then (--shareddeck) */,
  botNerve: true /* a bot weighs a Calamity against the Nerve it will really meet, and knows what comes back to it (GreedyBot.score, 2026-12-04). false: the number printed on the Trader, and a Calamity turned away counted as lost, as before */ };
export const ODDS = [1, 2, 3, 4, 5]; // winning faces, by recorded deeds (cap 3); the fifth rung is only reached by The Fountain
// The starting Trader (2026-11-16): before the deal, every player chooses one Trader from their deck
// and seats them, free. Only a junior may open at the desk — cost STARTER_MAX_COST or less; the
// stars are played from the hand at their price. Set it to null to let any Trader open.
export const STARTER_MAX_COST = null; // any Trader may open (2026-11-24, when Traders became free); it was 2, the juniors
export function starterChoices(recipe) {
  const traders = (ROSTER[recipe] || []).map((k) => byKey[k]).filter((d) => d && d.type === 'trader');
  const juniors = STARTER_MAX_COST == null ? traders : traders.filter((d) => d.cost <= STARTER_MAX_COST);
  if (juniors.length) return juniors;
  const cheapest = Math.min(...traders.map((d) => d.cost)); // a deck with no junior opens with its cheapest Trader
  return traders.filter((d) => d.cost === cheapest);
}

// A Remedy's `clears` is one Calamity's key, a list of keys, or 'any' (designs.js).
const clearsHaz = (c, h) => c.clears === 'any' || (Array.isArray(c.clears) ? c.clears.includes(h.key) : h.key === c.clears);
export class Game {
  constructor({ players, seed = 1, verbose = false, rules = {}, maxTurns = 300, stack = null }) {
    this.rng = makeRng(seed); Object.defineProperty(this, 'seed', { value: seed, enumerable: false }); Object.defineProperty(this, 'dice', { value: null, writable: true, enumerable: false }); /* THE DAY'S DICE (rules.dailyDice, diceFor): the seed, kept for them, and the turn's stream. Neither is enumerable, so neither is in a seat's view of an online game (pt3-net.js capture): the seed is every hidden card. pt3-view-test.mjs fails if it gets out */ this.verbose = verbose; this.lines = []; this.rules = { ...RULES, ...rules }; this.winAt = this.rules.goal; this.maxTurns = maxTurns;
    this.fx = {}; this.dealing = true;
    const inDeal = dealtPatterns(seed, this.rules.patternDeal, this.rules.patternKeep); // the pattern cards in this General shuffle
    this.players = players.map((cfg, idx) => ({ idx, name: cfg.name, policy: cfg.policy, trader: null, recipe: cfg.deck ? 'custom' : cfg.recipe || 'devotion', deckName: cfg.deckName || null,
      deck: this.shuffle(cfg.deck ? cfg.deck.filter((k) => byKey[k]).map((k) => ({ ...byKey[k] })) /* A BUILT DECK (DECK_RULES) */ : RECIPES[cfg.recipe || 'devotion'].filter(([k]) => !(byKey[k] && byKey[k].pattern) || (rules.patterns !== false && (cfg.recipe !== 'shuffle' || inDeal.includes(k)))) /* rules.patterns false: a game without the pattern cards (the guided First Game, whose deal and recordings are from before them) */.flatMap(([k, n]) => Array.from({ length: cfg.recipe === 'shuffle' && rules.twins === false ? 1 : n }, () => ({ ...byKey[k] })))),
      hand: [], discard: [], invest: [], seeds: [], standing: [], shorts: [], artifacts: [], location: null, hazards: [], deeds: 0, hailUsed: false, miracles: 0, purse: this.rules.purse ?? null,
      stats: { plays: 0, hires: 0, disgraces: 0, sells: 0, sellCash: 0, sellPros: 0, hazPlayed: 0, hazCleared: 0, remedyRival: 0, candles: 0, hail: 0, hailWon: 0, passes: 0, discards: 0, turns: 0, hazTurns: 0 } }));
    this.general = this.players.length > 1 && this.players.every((p) => p.recipe === 'shuffle'); // THE GENERAL SHUFFLE: every card in the set, any Trader
    this.shared = this.general && !!this.rules.sharedDeck; // one deck and one discard pile, held by everyone (the General shuffle until 2026-12-07)
    if (this.general) { const deck = this.players[0].deck; const discard = []; for (const p of this.players) { p.deck = deck; p.discard = discard; } } // one shuffled set of every card; unless it is shared it is dealt out below, once the Market Reports have left it
    // LOGOS · ETHOS · PATHOS (rules.attrs, the rule since 2026-11-20; --noattrs for the old three numbers): the three attributes take over from Credibility and Equanimity.
    // Pathos is the d8 roll (eq), Ethos is what good standing pays at $5M a point (halo, in coins), Logos is read in turnDraw.
    if (this.rules.attrs) for (const p of this.players) for (const c of p.deck) { const A = c.type === 'trader' && ATTRS[c.key]; if (A) { c.ethos = A.ethos; c.eq = A.pathos; c.halo = A.ethos * (this.rules.income ? 5 : ETHOS_UNIT) / this.rules.rate; c.logos = A.logos; } }
    if (this.rules.fates) { const F = this.rules.fates; const fate = (c) => c.type === 'event' && !c.played; const seen = new Set();
      for (const p of this.players) { if (seen.has(p.deck)) continue; seen.add(p.deck); for (let i = p.deck.length - 1; i >= 0; i--) if (fate(p.deck[i])) p.deck.splice(i, 1); } // any still in a deck go to the shared one
      const skip = this.general ? [] : (F.skip || []);
      this.fates = this.shuffle(RECIPES.shuffle.map(([k]) => byKey[k]).filter((d) => d && fate(d) && !skip.includes(d.key)).map((d) => ({ ...d }))); this.fatesGone = []; this.fateNow = null; }
    this.chart = []; this.streak = 0; // the candles of the reports turned so far (turnCandle)
    if (this.general && !this.shared) { const set = this.players[0].deck; for (const p of this.players) { p.deck = []; p.discard = []; } set.forEach((c, i) => this.players[i % this.players.length].deck.push(c)); } // DEALT INTO A DECK EACH: a card at a time round the table, until the set is out (56 cards: 28 each for two)
    // A STACKED DEAL (2026-12-14), for the guided first game only (pt3-table: GUIDE_GAME.stack). In the General shuffle the cards a lesson
    // needs are rarely where it needs them: the one Blue Chip of 79 cards is in your first hand about one game in eight. `stack.decks[i]`
    // puts those cards, wherever they were dealt, on top of seat i's deck in that order; `stack.fates` puts those Market Reports first. The
    // shuffle is otherwise as dealt, and the seed still rolls every die. Without `stack`, nothing here happens.
    if (stack) { const all = () => this.players.flatMap((q) => [q.deck]); const take = (key) => { for (const d of all()) { const i = d.findIndex((c) => c.key === key); if (i >= 0) return d.splice(i, 1)[0]; } return null; };
      for (const [i, keys] of Object.entries(stack.decks || {})) { const p = this.players[+i]; if (!p) continue; const top = keys.map(take).filter(Boolean); p.deck.unshift(...top); }
      if (stack.fates && this.fates) { const front = stack.fates.map((key) => { const i = this.fates.findIndex((c) => c.key === key); return i >= 0 ? this.fates.splice(i, 1)[0] : null; }).filter(Boolean); this.fates.unshift(...front); } }
    for (const p of this.players) this.oneMoney(p);
    // draw() is async, but while dealing no Event fires, so each call mutates
    // before its first await and the hands are full when the constructor returns.
    this.turnNo = 0; this.over = false; this.winner = null;
    // The starting Trader: the player's choice (cfg.starter) or, for a bot, one of its deck's
    // juniors at random. They leave the deck for the desk before the deal, free, so the game is
    // played from 39 cards and nobody begins with an empty seat. (This replaces the morning's
    // opening rule, the redeal of a hand with no Trader: with the seat filled it has nothing to do.)
    // A player's own choice is seated before a random one, and in the General shuffle a Trader already taken is no longer on offer.
    players.map((cfg, i) => [cfg, i]).sort((a, b) => !!b[0].starter - !!a[0].starter).forEach(([cfg, i]) => {
      const p = this.players[i]; const choices = starterChoices(p.recipe).filter((d) => !(this.general && this.players.some((q) => q.trader && q.trader.key === d.key))); if (!choices.length) return;
      const house = this.general && cfg.starter === ROSTER.house && byKey[ROSTER.house]; // THE OCTOBOT IS BOT'S (2026-12-08): seated in the General shuffle when asked for, never rolled
      // THE ROLL FOR A TRADER (2026-12-08, Michelle: "Roll a d8 for a trader assignment of the remaining 8 traders"). A seat that names no
      // Trader is given one by lot, as it always was; the lot is kept (p.traderRoll: the face, of how many) so the table can show the die.
      // In the General shuffle against The Octobot the eight are all on offer, in the roster's order: the face is the Trader's number.
      const lot = house || choices.some((d) => d.key === cfg.starter) ? -1 : Math.floor(this.rng() * choices.length);
      const key = lot < 0 ? cfg.starter : choices[lot].key; if (lot >= 0) p.traderRoll = { roll: lot + 1, of: choices.length };
      const t = { ...byKey[key] }; const A = this.rules.attrs && this.rules.traits && ATTRS[key]; if (A) { t.ethos = A.ethos; t.eq = A.pathos; t.halo = A.ethos * (this.rules.income ? 5 : ETHOS_UNIT) / this.rules.rate; t.logos = A.logos; } // from the roster, not from the deck (2026-12-03): the game is played from every card of the deck
      else if (!this.rules.traits) { t.ethos = 0; t.eq = 0; t.halo = 0; t.logos = 1; } // THE TRAITS ARE OUT (2026-12-08)
      t.credNow = t.cred; p.trader = t; p.starter = t.key; this.order = null;
      this.log(`${p.name} opens with ${t.name} at the desk (${this.rules.traits ? `income ${this.m(t.liq)} · in good standing · ${this.rules.attrs ? 'Nerve' : 'Equanimity'} ${t.eq || 0}` : 'in good standing'}${lot >= 0 && this.general ? ` · the die showed ${lot + 1}` : ''})`);
    });
    for (const p of this.players) p.cal0 = p.deck.filter((c) => c.type === 'hazard').length; // the Calamities a deck starts with: what the deck lists show, and what a bot weighing THE AUDIT counts down from
    // (Dealt from the General shuffle, no list says how the set's Calamities fell: a deck's own count is nobody's to know, and the bots count from the set's, calSet.)
    this.calSet = this.general && !this.shared ? this.players.reduce((n, p) => n + p.cal0, 0) : null;
    for (const p of this.players) for (let i = 0; i < ((p.trader && p.trader.opens) || 5); i++) this.draw(p, true); // EIGHT ARMS: The Octobot opens with eight
    this.dealing = false;
  }
  // ONE MONEY. p.cash ($M) is all the money a player has. p.liq reads it in old coins and p.pros
  // reads NET WORTH, so "spend 3", "collect 1" and "bank 100" all move the same pool.
  // Money for the log: coins (the old unit the engine still counts cards in) as $M.
  m(coins) { return `$${Math.round(coins * this.rules.rate)}M`; }
  oneMoney(p) {
    const g = this; p.cash = (this.rules.prayer ? 0 : this.rules.start) * this.rules.rate; // with the opening prayer, nobody starts with money
    Object.defineProperty(p, 'liq', { get() { return this.cash / g.rules.rate; }, set(v) { this.cash = Math.round(v * g.rules.rate); } });
    Object.defineProperty(p, 'pros', { get() { return g.netWorth(this); }, set(v) { this.cash += Math.round(v - g.netWorth(this)); } });
  }
  // What an Asset is worth on paper: its valuation (the round's market does not move it). A gamble counts at its safe price.
  paperValue(a) { return a.gamble ? a.cash * this.rules.rate : this.prosOf(a); }
  // THE SPECTACLE (Eugene, 2026-11-20; named The Narrative until 2026-11-23, and `narrative` is still its flag): while he is seated and in good standing, his player's unsold Assets count
  // toward the billion at their sale price. Everyone else has to sell to score; he only has to be believed.
  narrative(p) { const t = p.trader; return !!t && !!t.narrative && this.abilityOn(p) && (t.credNow == null || t.credNow >= t.cred); }
  // `premium`: what the story adds to each Asset, in $M. `tellAfter`: the rounds an Asset must have been held before the story counts it
  // (Eugene: 1, so an Asset counts from the round after it was bought; turnNo counts rounds). told(): does this Asset count for p yet?
  told(p, a) { const w = (p.trader && p.trader.tellAfter) || 0; return !w || a.bornTurn == null || this.turnNo - a.bornTurn >= w; }
  portfolioValue(p) { const N = this.narrative(p); return !(this.rules.countAssets || N) || (this.rules.rugFreezes && this.hasHaz(p, 'rug')) ? 0 : p.invest.reduce((s, a) => s + (N && !this.told(p, a) ? 0 : this.paperValue(a) + (N ? p.trader.premium || 0 : 0)), 0); }
  netWorth(p) { return p.cash + this.portfolioValue(p); }
  // The win is read when the round is complete (RULES.finishRound): anyone at the goal, the richest of
  // them takes it (the player whose turn it was breaks a tie).
  // THE LAST TURN OF THE GAME (2026-12-03, Endings): true when the win will be read as this turn ends (turn(), below) and someone is at
  // the goal. Nothing is discarded then: trimming a hand to its limit is a chore with no turn after it. (A player who gets there first
  // in the round still discards: their rival has a turn to come, and the game is not over until it is.)
  endsGame(p) { return !(p.extraTurns > 0) && (!this.rules.finishRound || p === this.order[this.order.length - 1]) && this.players.some((q) => this.netWorth(q) >= this.winAt); }
  checkWin(active) {
    if (this.over) return; this.settleShorts();
    const there = this.players.filter((q) => this.netWorth(q) >= this.winAt).sort((x, y) => this.netWorth(y) - this.netWorth(x) || (x === active ? -1 : y === active ? 1 : 0));
    if (there.length) { this.over = true; this.winner = there[0]; this.log(`*** ${this.winner.name} WINS with a net worth of $${this.netWorth(this.winner)}M ***`); }
  }
  async turn(p) { await this.takeTurn(p); while (p.extraTurns > 0 && !this.over) { p.extraTurns--; this.log(`✦ ${p.name} takes another turn`); await this.takeTurn(p); } if (!this.rules.finishRound || p === this.order[this.order.length - 1]) this.checkWin(p); }
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  log(t) { if (this.verbose) this.lines.push(`[T${this.turnNo}] ${t}`); }
  rivals(p) { return this.players.filter((q) => q !== p); }
  // IN SCANDAL THE SPECIAL ABILITY IS OFF (rules.scandalOff, 2026-12-08): is(), comp() and the rest ask abilityOn, so a Calamity that
  // lands switches off its target's ability and their own card's bonus until a candle (or The Tattoo, or the Confession) returns them to
  // good standing. abilityUp is the older half: not disgraced, not under a Quantum Hack. A vulnerability is not an ability: it never sleeps.
  inScandal(p) { const t = p && p.trader; return !!t && t.credNow != null && t.credNow < t.cred; }
  abilityUp(p) { return !(p.trader && p.trader.disgraced) && !(p.hazards.some((h) => h.key === 'hack') && !p.artifacts.some((a) => a.key === 'halo')); }
  abilityOn(p) { return this.abilityUp(p) && !(this.rules.scandalOff && this.inScandal(p)); }
  is(p, key) { return !!p.trader && p.trader.key === key && this.abilityOn(p); }
  // LUCKY STREAK (The Gambler, widened 2026-11-24): every die her player rolls counts one in their favour. A gamble and a market
  // bet need one less, the Hail Mary has one more winning face, her Pathos blocks on one more, Mardi Gras pays one more point,
  // The Lottery Ticket wins on the top two faces, and The Black Swan she draws moves one face her way.
  lucky(p) { return this.is(p, 'abuela') ? 1 : 0; }
  // SPEED, as knobs on the Trader (The Octobot): `opens` and `holds` its opening hand and hand limit · `speed` one more main action a turn · `fastSell` an Asset may be sold on the
  // turn it is bought · `draws` cards drawn for the turn · `first` whoever opens as this Trader takes the first turn ·
  // `graceSale` no religious observances: a Grace in hand may be sold for that many coins (the Trader still cannot pray).
  speedy(p) { return this.is(p, 'bot') && !!p.trader.speed; }
  // WHY A SALE ON THE TURN OF BUYING IS ALLOWED, said with it (2026-12-15; Michelle saw BOT buy Tech Stock and ask for an offer that turn, against the
  // rule): the exception is The Octobot's Synergy with Tech Stock (or a Trader's fastSell), and the log says so whenever it is used.
  sameTurnWhy(p, a) { if (a.bornTurn !== this.turnNo || !this.quick(p, a)) return ''; const c = this.comp(p, a.key);
    return c && c.fast ? ` (bought this turn: ${p.trader.name}'s Synergy lets ${a.name} be sold the turn it is bought)` : ` (bought this turn: ${p.trader.name} may sell the turn it buys)`; }
  quick(p, a) { return (!!p.trader && this.abilityOn(p) && !!p.trader.fastSell && !(a && a.gamble && !this.rules.flipGamble) /* A LONG SHOT WAITS A TURN (2026-12-20; Michelle: "it seems like the bot can make too large a gain in one turn, for example, buying racehorse and selling it same round for over $300M"; rules.flipGamble true: as before). Racehorse, Oil Field Claim and Meme Coin sit a round in The Octobot's portfolio like anyone's, where they can be shorted, pulled or wrecked. Trial: pt3-trial-flip.mjs (it wins 49% either way; same-turn sales of $200M or more go from 0.51 to 0.34 a game) */) || !!(a && (this.comp(p, a.key) || {}).fast) || !!(this.rules.specQuick && a && a.risk === 'speculative'); } // rules.specQuick (trial, 2026-12-17): a Speculative Asset may be sold the turn it is bought // or The Octobot's companion, its Tech Stock
  handLimit(p) { return (p.trader && p.trader.holds) || 7; } // EIGHT ARMS: a card for each
  drawsOf(p) { return Math.max(1, Math.max(this.rules.draws || 1, p.trader && this.abilityOn(p) && p.trader.draws ? p.trader.draws : 1)); }
  mainActions(p) { return (this.accelerated ? 2 : 1) + (this.speedy(p) ? 1 : 0); }
  hasHaz(p, key) { return p.hazards.some((h) => h.key === key); }
  // A Relic with `wards` (The Keys, The Audit): the listed Calamities cannot be played on its holder.
  // The Octobot cannot pray: its Graces go unheard (`prays` on the design lifts that, for testing).
  soulless(p) { return !!p.trader && p.trader.key === 'bot' && this.abilityUp(p) && !p.trader.prays; } // by who it is: a scandal does not make The Octobot devout
  buff(k) { return (this.rules.buff && this.rules.buff[k]) || false; }
  // THE THIRD TRAIT (trial, 2026-12-01; rules.trait3, off): with everyone starting on the same money (prayer.liq 0) the number that
  // was Liquidity is free to mean something else. 'prob' PROBABILITY: when the market's offer die shows less than it, the die is
  // rolled again and the second roll stands. 'infl' INFLUENCE: see where a Calamity meets Nerve. `rules.third`: { traderKey: n }
  // re-deals the number; without it the Trader's old Liquidity number is used.
  third(p) { const t = p.trader; if (!t || !this.rules.traits) return 0; const T = this.rules.third; return (T && T[t.key] != null ? T[t.key] : t.ethos || 0) + this.sip(p, 'ethos'); }
  // NERVE, as a Calamity played on t meets it: the Trader's own, a Relic's (The Talisman), The Gambler's Lucky Streak and the Tea drunk
  // at the vending machine; 0 with no Trader seated. The roll is in playCard, and the bots weigh a Calamity by this (GreedyBot.score).
  nerveOf(t) { return this.rules.traits && t.trader && !t.trader.disgraced ? (t.trader.eq || 0) + t.artifacts.reduce((n, x) => n + (x.pathos || 0), 0) + this.lucky(t) + this.sip(t, 'pathos') : 0; }
  warded(p, key) { return p.artifacts.some((a) => a.wards && a.wards.includes(key)); }
  // Can this Calamity be played on t? A condition, if t does not already have it; a hit (a fraud), if there
  // is something for it to take. Never through a Relic that wards it.
  canHit(t, c) {
    if (this.warded(t, c.key)) return false;
    if (!c.hit) return !this.hasHaz(t, c.key);
    if (c.needsAsset && !t.invest.length) return false; // THE SWINDLE (Exit Scam until 2026-12-07): only a rival who holds an Asset (cold storage counts: they are invested)
    return c.key === 'rug' ? this.exposed(t).length > 0 : t.cash > 0;
  }
  // The three frauds. Returns the line for the log.
  // VULNERABILITY (rules.nemesis; VULNERABILITY, trinity.js; 2026-12-08). A Trader's nemesis is theirs whatever their standing.
  vul(p) { return this.rules.nemesis && p && p.trader ? VULNERABILITY[p.trader.key] || null : null; }
  // Next round's Market Report lies face up: is it this player's nemesis? The card, or null. (A report that rolls for its market, The
  // Holy Roller, is nobody's until it has rolled.)
  nemesisNext(p) { if (!this.foresees(p)) return null; const v = this.vul(p), n = this.nextFate(); return v && n && ((v.kind === 'report' && v.on === n.key) || (v.kind === 'market' && v.on === 'bear' && (n.market || 0) < 0)) ? n : null; }
  nemesisPay(p, m, why) { const n = Math.min(p.cash, m); p.cash -= n; p.stats.nemesis = (p.stats.nemesis || 0) + 1; p.stats.nemesisM = (p.stats.nemesisM || 0) + n; p.nemesisNow = { turn: this.turnNo, why, m: n };
    this.log(`VULNERABILITY — ${why}: ${p.name} pays $${n}M`); return n; }
  // a Calamity has landed on t: is it theirs?
  async calamityLanded(p, t, c) { const v = this.vul(t); if (!v || v.kind !== 'calamity' || v.on !== c.key) return;
    if (v.pay) this.nemesisPay(t, v.pay, `${c.name} lands on ${t.trader.name}`);
    if (v.candles && t.deeds > 0) { const n = t.deeds; t.deeds = 0; this.endTruces(t); t.stats.nemesis = (t.stats.nemesis || 0) + 1; t.nemesisNow = { turn: this.turnNo, why: c.name, candles: n }; this.log(`VULNERABILITY — ${c.name} lands on ${t.trader.name}: ${n === 1 ? 'the candle goes' : `all ${n} candles go`} out`); }
    if (v.more) { t.stats.nemesis = (t.stats.nemesis || 0) + 1; t.nemesisNow = { turn: this.turnNo, why: c.name, m: v.more }; }
    if (this.hooks && this.hooks.onNemesis) await this.hooks.onNemesis(t, v, c); }
  // a Market Report has been turned up, and has done what it does to everyone: whose is it?
  async reportTurned(c) { for (const p of this.players) { const v = this.vul(p); if (!v) continue;
      if (v.kind === 'report' && v.on === c.key) this.nemesisPay(p, v.pay, `${c.name} turns up, and it is ${p.trader.name}'s`);
      else if (v.kind === 'market' && v.on === 'bear' && this.market < 0 && p.invest.length) this.nemesisPay(p, v.perAsset * p.invest.length, `a bear market, and ${p.trader.name} holds ${p.invest.length === 1 ? 'an Asset' : p.invest.length + ' Assets'}`);
      else continue;
      if (this.hooks && this.hooks.onNemesis) await this.hooks.onNemesis(p, v, c); } }
  resolveHit(p, t, c) {
    if (c.key === 'rug') { const a = this.exposed(t).pop(); t.invest.splice(t.invest.indexOf(a), 1); t.discard.push(a); t.stats.rugged = (t.stats.rugged || 0) + 1; t.lastFraud = { name: c.name, by: p, asset: a }; return `${t.name}'s ${a.name} goes to zero and is discarded`; }
    if (c.steal) { const n = Math.min(c.steal, t.cash); t.cash -= n; p.cash += n; t.lastFraud = { name: c.name, by: p, amount: n, stolen: true }; return `${p.name} takes $${n}M from ${t.name}`; }
    const v = this.vul(t), more = v && v.kind === 'calamity' && v.on === c.key && v.more ? v.more : 0; // a vulnerability: this fraud takes more from them
    const n = Math.min((c.loss || 0) + more, t.cash); t.cash -= n; t.lastFraud = { name: c.name, by: p, amount: n }; return `${t.name} loses $${n}M${more ? ` (${t.trader.name}'s vulnerability: $${c.loss || 0}M from anyone else)` : ''}`;
  }
  // A strike from a Calamity. The Halo (noStrikes) turns it aside.
  async strike(t, why) {
    if (t.trader && t.trader.ironclad && this.abilityOn(t)) { this.log(`${t.trader.name} keeps their standing (${why})`); return; } // a knob for The Octobot: no strike touches it
    if (t.trader && t.artifacts.some((a) => a.noStrikes)) { this.log(`THE HALO holds: ${t.trader.name} keeps their standing (${why})`); return; }
    if (await this.canHolds(t, why)) return; // A CAN ON THE DESK: RL80 Energy
    await this.credDamage(t, 1, why);
  }
  // Async: an on-draw Event can ask a player a question (SAVING FACE on a Fall).
  async draw(p, silent = false) {
    if (!p.deck.length && p.discard.length) { p.deck.push(...this.shuffle(p.discard.splice(0))); this.log(`${p.name} reshuffles`); } // in place: a shared deck stays shared
    const c = p.deck.shift(); if (!c) return null;
    if (c.type === 'event' && !c.played) {
      if (this.dealing) { p.deck.push(c); return await this.draw(p, silent); } // no weather before the game starts
      p.discard.push(c);
      const machine = p.artifacts.find((a) => a.key === 'enigma'); // Intercept: the Machine can cancel weather on its owner's draw
      if (machine && await p.policy.useEnigma(this, p, c)) { p.artifacts.splice(p.artifacts.indexOf(machine), 1); p.discard.push(machine); this.log(`✦ ${c.name} is drawn by ${p.name} — the ENIGMA MACHINE intercepts it: the message never goes out`); return await this.draw(p, silent); }
      this.witness(p, c, true); await this.event(p, c); return await this.draw(p, silent); // the market speaks, then you draw a replacement
    }
    if (c.type === 'trader') { delete c.credNow; delete c.earned; delete c.disgraced; }
    c.drawn = this.drawSeq = (this.drawSeq || 0) + 1; // THE AUDIT: which draw brought this card to a hand (a seen card that is shuffled away and drawn again is a new sight)
    p.hand.push(c);
    if (!silent) this.hooks?.onDraw?.(p, c);
    if (!silent) this.log(`${p.name} draws${p.policy && p.policy.human ? ' ' + c.name : ''}`);
    return c;
  }
  // REWIND takes the last card to reach your discard pile that can be held again: not an Event that fired on the
  // draw (it never was in a hand) and not a Rewind.
  rewindable(p) { for (let i = p.discard.length - 1; i >= 0; i--) { const x = p.discard[i]; if (!x.rewind && !(x.type === 'event' && !x.played)) return x; } return null; }
  async event(p, c) {
    this.log(`✦ EVENT — ${c.name} (drawn by ${p.name}): ${c.text}`);
    for (const q of this.players) for (const a of this.hot(q)) if (a.wither) { /* Yield Farm's old rule; Dividend Stock (the same key, jardin) does not wither */ q.invest.splice(q.invest.indexOf(a), 1); q.discard.push(a); this.log(`${q.name}'s YIELD FARM is wiped by the weather`); }
    // THE GOD CANDLE BURNS FOR ITS ROUND (2026-12-02). It was written to last "until the drawer's next turn", for a card a player drew
    // in their own turn. As a Market Report it is turned before anyone has played, so that rule put it out at once whenever it
    // was turned for the round's first player (nobody sold with it), and after one turn otherwise (only the first player did):
    // in 600 bot games 135 of 217 God Candles paid nothing. Turned as a Market Report (`fate`) it now lasts the round, like
    // every other market card, and flipFate0 puts it out when the next one turns. Drawn from a deck (--nofates) it is as it was.
    if (c.key === 'godcandle') this.fx[c.key] = { owner: p.idx, fate: !!(this.fateNow && this.fateNow.card === c) };
    // THE SINGULAR80 (2026-11-20): from here to the end of the game, every player takes two main actions a turn (turn(), below).
    if (c.key === 'singular') { if (this.accelerated) this.log('THE SINGULAR80 — time has already folded; nothing more happens'); else { this.accelerated = true; this.log('THE SINGULAR80 — time folds: from now on, every player takes two main actions each turn'); } }
    if (c.key === 'fall') for (const q of this.players) if (q.trader) await this.strike(q, 'the FALL FROM GRACE');
    if (c.key === 'feast') { this.log('THE FEAST OF PERPETUAL PROFIT — every player lights a candle'); for (const q of this.players) await this.lightCandle(q, 'the Feast'); }
    // THE HOLY ROLLER (2026-11-26): she rolls for the market. `marketRoll.bull` or higher is a bull round, lower a bear round. A plain roll: no Trader's ability touches it.
    if (c.key === 'holyroller' && c.marketRoll) { if (c.marketRoll.draw) for (const q of this.players) for (let i = 0; i < c.marketRoll.draw; i++) await this.draw(q, true); /* a knob: she still deals everyone a card */ const r = this.roll(), n = c.marketRoll.amount; this.market = r >= c.marketRoll.bull ? n : -n; this.fateRoll = { key: c.key, roll: r };
      this.log(`THE HOLY ROLLER rolls through — the die shows ${r}: a ${this.market > 0 ? 'BULL' : 'BEAR'} market, every Asset's price $${n}M ${this.market > 0 ? 'higher' : 'lower'} this round`); if (this.market < 0) this.bearHits(); }
    else if (c.key === 'holyroller') { for (const q of this.players) { this.collect(q, 1); await this.draw(q, true); } this.log(`THE HOLY ROLLER rolls through — every player draws a card and collects ${this.m(1)}`); }
    if (c.key === 'fuego' && c.market) this.log(`${U('fuego')} run through the market`); /* "rides" until 2026-12-12, when the card was Fire Horse: it is Animal Spirits now */ // a bull Fate since 2026-11-26: flipFate has set the market from c.market
    else if (c.key === 'fuego') { this.log(`${U('fuego')} run through the market`); for (const q of this.players) { this.bank(q, 75, N('fuego')); if (this.over) break; } }
    if (c.key === 'virtual') { for (const q of this.players) { const n = q.hand.length; q.deck.push(...q.hand.splice(0)); q.deck = this.shuffle(q.deck); for (let i = 0; i < n; i++) await this.draw(q, true); this.log(`THE VIRTUAL MARY flickers — ${q.name} shuffles ${n} back and draws ${n}`); } }
    if (c.key === 'techwreck') { let hit = 0;
      // TECH WRECK (Tech Rekt until 2026-12-07). What is wrecked depends on c.wreck: unset, every Tech Stock (the first rule); 'best', each player's most
      // valuable Asset; 'last', the Asset each bought most recently; 'most', the best Asset of whoever holds the most.
      const value = (a) => this.paperValue(a), H = (q) => this.exposed(q) /* cold storage and an Index Fund are out of reach */, best = (q) => H(q).sort((x, y) => value(y) - value(x))[0];
      const doomed = (q) => !c.wreck ? H(q).filter((a) => a.tech) : !H(q).length ? [] : c.wreck === 'best' ? [best(q)] : c.wreck === 'last' ? [H(q).pop()]
        : c.wreck === 'most' ? (H(q).length === Math.max(...this.players.map((x) => H(x).length)) ? [best(q)] : []) : [];
      for (const q of this.players) for (const a of doomed(q)) { q.invest.splice(q.invest.indexOf(a), 1); q.discard.push(a); this.collect(q, 1); hit++; q.stats.rekt = (q.stats.rekt || 0) + 1; this.log(`${q.name}'s ${a.name.toUpperCase()} is wrecked — scrapped for ${this.m(1)}`); } for (const q of this.players) if (q.location && q.location.tech) { this.log(`${q.name}'s ${q.location.name.toUpperCase()} burns down`); q.discard.push(q.location); q.location = null; hit++; }
      if (!hit) this.log('TECH WRECK — no tech on the table; the bubble bursts over nobody'); }
    if (c.key === 'crash') for (const q of this.players) {
      if (q.invest.some((a) => a.silver)) { this.log(`${q.name} holds ${U('plata')} — flight to safety`); this.bank(q, 25, N('plata')); continue; }
      if (q.liq >= 8) { const lost = Math.floor(q.liq * this.rules.crash); q.liq -= lost; this.log(`${q.name} loses ${this.m(lost)} in the crash`); } }
    if (c.key === 'ballena' || c.key === 'rueda') this.fateMoves = []; // for the table: which Assets changed hands (onEvent: result.moves)
    if (c.key === 'ballena') {
      const worth = (q) => this.hot(q).reduce((s2, a2) => s2 + this.prosOf(a2), 0); // what the Whale can reach: cold storage is not
      const sorted = [...this.players].sort((a2, b2) => worth(b2) - worth(a2));
      for (const q of sorted) { if (this.rideOrDie(q) && q.invest.length) this.log(`RIDE OR DIE: THE WHALE passes ${q.name}'s portfolio by`); }
      const givers = sorted.filter((q) => !this.rideOrDie(q));
      // THE POOREST PLAYER IS THE ONE WITH THE LEAST CASH (2026-12-19; Michelle: "although i am behind the Bot by $15M, my asset was given to the bot"): it was
      // the smallest portfolio, which the card does not say. Cash is the only score, so the card's "poorest player" is the one with the least of it.
      // The richest portfolio's holder can be that player too: then the Whale moves nothing.
      const rich = givers[0], poor = [...this.players].sort((a2, b2) => a2.cash - b2.cash || worth(a2) - worth(b2))[0];
      if (rich && rich !== poor && this.hot(rich).length && worth(rich) > 0) {
        const best = this.hot(rich).sort((a2, b2) => this.prosOf(b2) - this.prosOf(a2))[0];
        rich.invest.splice(rich.invest.indexOf(best), 1); poor.invest.push(best); this.fateMoves.push({ card: best, from: rich.idx, to: poor.idx });
        this.log(`THE WHALE moves ${best.name} from ${rich.name} to ${poor.name}`);
      }
    }
    if (c.key === 'moralhazard') {
      const byLiq = [...this.players].sort((a2, b2) => a2.liq - b2.liq);
      const poor = byLiq[0], rich = byLiq[byLiq.length - 1];
      if (poor !== rich && rich.liq > poor.liq) { this.collect(poor, 5); rich.liq = Math.max(0, rich.liq - 2); this.log(`TOO BIG TO FAIL: ${poor.name} is bailed out (+${this.m(5)}); ${rich.name} pays for prudence (-${this.m(2)})`); }
    }
    // NOBODY TURNS THE MARKET REPORT (rules.reportsForAll, 2026-12-16; Michelle: "the card is no longer turned by anyone?"). A report turns itself at the
    // round's start, so its cards no longer pick out a 'turning player': THE WHEEL spins for every player, in turn order (an hourglass swaps the
    // portfolios each time it comes up); THE ILLUMIN80 initiates whoever is furthest behind; GOD CANDLE was already every sale's, for the round.
    // Drawn from a deck (--nofates) or with the rule off, both are for the one who drew or turned it, as before.
    const forAll = this.rules.reportsForAll && this.fateNow && this.fateNow.card === c, p0 = p;
    if (c.key === 'rueda' && c.wheel) { // THE WHEEL, SPUN (WHEEL, above)
      this.wheelSpins = [];
      for (const p of (forAll ? [...this.order] : [p0])) {
      const roll = 1 + Math.floor((this.dice || this.rng)() * 8), W = WHEEL[roll - 1], val = (a) => this.paperValue(a); let lost = null, candle = false;
      this.wheelSpin = { by: p.idx, roll, ...W }; this.wheelSpins.push(this.wheelSpin); p.stats.wheel = W.w; this.log(`THE WHEEL turns for ${p.name}: the die shows ${roll}, ${W.name.toUpperCase()}`);
      if (W.collect) p.cash += W.collect;
      if (W.next) p.wheelNext = (p.wheelNext || 0) + W.next;
      if (W.pay) { const n = Math.min(p.cash, W.pay); p.cash -= n; this.wheelSpin.paid = n; }
      if (W.lose) { const H = this.exposed(p).sort((x, y) => val(y) - val(x)); lost = H[0] || null; if (lost) { p.invest.splice(p.invest.indexOf(lost), 1); p.discard.push(lost); this.wheelSpin.lost = lost.name; } }
      if (W.candle) { candle = await this.lightCandle(p, 'the Wheel'); if (!candle) p.cash += W.else; this.wheelSpin.candle = candle; }
          }
    }
    for (let sw = 0, nsw = c.key !== 'rueda' ? 0 : !c.wheel ? 1 : this.wheelSpins.filter((x) => x.swap).length; sw < nsw; sw++) { // the swap: the card as it was, and the Wheel's hourglass
      const seats = this.players.filter((q) => !this.rideOrDie(q)); const held = this.players.filter((q) => this.rideOrDie(q));
      const n = seats.length; const invs = seats.map((q) => this.hot(q)); const kept = seats.map((q) => q.invest.filter((a) => this.isCold(q, a))); // cold storage stays where it is
      for (let i = 0; i < n; i++) { if (n > 1) for (const a of invs[(i + n - 1) % n]) this.fateMoves.push({ card: a, from: seats[(i + n - 1) % n].idx, to: seats[i].idx }); seats[i].invest = [...kept[i], ...invs[(i + n - 1) % n]]; }
      this.log(n > 1 ? (n === 2 ? 'THE WHEEL turns — the two players swap portfolios' : 'THE WHEEL turns — every portfolio rotates one seat') : 'THE WHEEL turns — but nobody\'s portfolio moves');
      for (const q of held) this.log(`RIDE OR DIE: THE WHEEL passes ${q.name}'s portfolio by`);
    }
    if (c.key === 'swan') {
      // THE BLACK SWAN, the long tail (c.tails: { low, high } how many faces at each end count, and what happens there):
      // the drawer rolls. At the low end the richest player (each, if tied) loses; at the high end the poorest gains;
      // on any other face nothing happens. `lose` and `gain` are a share of their cash (0.5, 1 = half, double) or, with
      // `flat`, an amount in coins. Without c.tails it is the first rule: the richest loses c.swan coins.
      // LEVEL (2026-12-04): with every player on the same cash there is no richest and no poorest, so nothing happens and no roll
      // is shown or counted (SW.level, for the table). Until then both were "the richest": a 1 on the first Market Report took
      // everything from both. With three or more players, those level at the top or the bottom while another is not are each
      // still hit. The die is thrown all the same, unseen, so that every game the rule does not touch is the game it was.
      // rules.swanLevel: false is the rule as it was, for the old lines of the trial files (pt3-trial-newcards, pt3-trial-interaction).
      const cash = this.players.map((q) => q.cash), top = Math.max(...cash), bottom = Math.min(...cash);
      if (!c.tails) { for (const q of this.players.filter((x) => x.cash === top)) { const n = Math.min(c.swan * this.rules.rate, q.cash); q.cash -= n; q.stats.swanLost = (q.stats.swanLost || 0) + n; this.log(`THE BLACK SWAN — ${q.name}, the richest, loses $${n}M`); } }
      else { const T = c.tails; let roll = this.roll(); const level = top === bottom && this.rules.swanLevel !== false, SW = this.swanRoll = level ? { hits: [], level: true, cash: top } : { hits: [] }; /* for the table: the roll is shown, or that there was none (onEvent) */ if (!level) p.stats.swanRolls = (p.stats.swanRolls || 0) + 1;
        if (this.lucky(p) && top !== bottom && ((p.cash === top && roll === (T.low ?? 1)) || (p.cash === bottom && roll === this.rules.die - (T.high ?? 1)))) { roll++; this.log(`LUCKY STREAK — ${p.name}'s die counts as ${roll}`); }
        if (!level) SW.roll = roll;
        if (level) this.log(`THE BLACK SWAN — the players are level at $${top}M: nobody is the richest or the poorest, and nothing happens`);
        else if (roll <= (T.low ?? 1)) for (const q of this.players.filter((x) => x.cash === top)) { const n = T.flat ? Math.min(T.lose * this.rules.rate, q.cash) : Math.round(q.cash * T.lose); q.cash -= n; q.stats.swanLost = (q.stats.swanLost || 0) + n; this.swanHit = { idx: q.idx, kind: 'lost' }; SW.hits.push({ idx: q.idx, kind: 'lost', n }); this.log(`THE BLACK SWAN — the die shows ${roll}: ${q.name}, the richest, loses $${n}M`); }
        else if (roll > this.rules.die - (T.high ?? 1)) for (const q of this.players.filter((x) => x.cash === bottom)) { const n = T.flat ? T.gain * this.rules.rate : Math.round(q.cash * T.gain); q.cash += n; q.stats.swanWon = (q.stats.swanWon || 0) + n; this.swanHit = { idx: q.idx, kind: 'won' }; SW.hits.push({ idx: q.idx, kind: 'won', n }); this.log(`THE BLACK SWAN — the die shows ${roll}: ${q.name}, the poorest, gains $${n}M`); }
        else this.log(`THE BLACK SWAN — the die shows ${roll}: the market shrugs`); } }
    if (c.key === 'moneda') { // THE WINDFALL (The Airdrop until 2026-12-07; this rule since 2026-11-25): it goes to holders. Every player with at least one Asset (cold storage counts) collects $20M.
      const got = this.players.filter((q) => q.invest.length); for (const q of got) this.collect(q, 2);
      this.log(got.length ? `THE WINDFALL — ${got.map((q) => q.name).join(' and ')} hold${got.length === 1 ? 's' : ''} an Asset and collect${got.length === 1 ? 's' : ''} ${this.m(2)}` : 'THE WINDFALL — nobody holds an Asset: it falls on no one'); }
    const eventResult = {}; if (this.fateMoves) { eventResult.moves = this.fateMoves; this.fateMoves = null; } if (c.key === 'swan' && this.swanRoll) { eventResult.swan = this.swanRoll; this.swanRoll = null; }
    if (c.key === 'mardigras') {
      eventResult.rolls = this.players.map(player => {
        const roll = Math.min(this.rules.die, this.roll() + this.lucky(player)); // Lucky Streak: one more point
        const collected = this.collect(player, roll);
        return { player, roll, collected };
      });
      this.log('MARDI GRAS — ' + eventResult.rolls.map(({player, roll, collected}) =>
        `${player.name} rolled ${roll}: ${collected ? '+' + this.m(collected) : this.m(roll) + ' to the Liquidity Trap'}`).join(' · '));
    }
    if (c.key === 'illuminati') {
      const transfers = eventResult.transfers = [];
      // FOR ALL (above): the player furthest behind in net worth is initiated; level at the bottom, nobody is, and nothing passes.
      const W = this.players.map((q) => this.netWorth(q)), low = Math.min(...W), last = this.players.filter((q, k) => W[k] === low);
      const init = !forAll ? p : last.length === 1 ? last[0] : null; eventResult.initiate = init;
      if (!init) this.log(`THE ILLUMIN80 — the players are level at $${low}M: nobody is behind, and nobody is initiated`);
      else { const p = init; this.log(`THE ILLUMIN80 initiates ${p.name}${forAll ? ', the furthest behind' : ''}`);
      for (const from of this.rivals(p)) {
        if (!from.hand.length) {
          transfers.push({ from, card: null });
          continue;
        }
        const [card] = from.hand.splice(Math.floor(this.rng() * from.hand.length), 1);
        p.hand.push(card);
        transfers.push({ from, card });
        const visible = from.policy.human || p.policy.human;
        this.log(`THE ILLUMIN80 — ${from.name} passed ${visible ? card.name : 'a card'} to ${p.name}`);
      } }
    }
    if (this.hooks?.onEvent) await this.hooks.onEvent(p, c, eventResult);
  }
  celebrityBankBonus(p, n, bearProof = false) {
    return this.is(p, 'celebridad') && p.liq >= 1 && (bearProof || !this.hasHaz(p, 'bear')) && !(this.hasHaz(p, 'bear') && n + 25 > 75) ? 25 : 0;
  }
  bank(p, n, src, allowBonus = true, bearProof = false) {
    if (this.hasHaz(p, 'bear') && src !== 'hail' && !bearProof) { if (n > 75) return false; // larger payouts cannot be chosen
      p.pros += n; } else {
      if (allowBonus && src !== 'hail' && this.celebrityBankBonus(p, n, bearProof)) { p.liq -= 1; n += 25; }
      p.pros += n;
    }
    this.log(`${p.name} collects $${n}M (${src}) → net worth $${p.pros}M`);
    return true;
  }
  endTruces(p) { for (const q of this.players) if (q.truce && q.truce.lit && q.truce.giver === p.idx) { if (q !== p) this.log(`THE ROSE: ${p.name}'s candle is out — the truce with ${q.name} ends`); q.truce = null; } } // a Rose truce lasts while the giver's candle burns
  async lightCandle(p, why) {
    if (this.soulless(p)) { this.log(`${p.trader.name} has no religious observances — the candle (${why}) goes unlit`); return false; }
    if (p.deeds >= 3) return false;
    p.deeds += 1; p.stats.candles++;
    if (this.rules.candleHalo && p.deeds === 1 && !this.rules.deedCandle) await this.earnHalo(p, 'candle');
    if (this.is(p, 'monje')) this.bank(p, p.trader.vow ?? 25, N('monje'));
    this.restoreStanding(p, 'the candlelight');
    if (p.artifacts.some((a) => a.key === 'rosary')) await this.draw(p);
    this.log(`🕯 ${p.name} lights a candle (${why}) → ${p.deeds} of 3`);
    for (const q of this.players) if (q.artifacts.some((a) => a.key === 'catedral') && this.buff('catedral') !== 'offer') { this.log(`a green candle in ${U('catedral')}`); this.bank(q, 25, N('catedral')); }
    return true;
  }
  // A gift cuts both ways: the taker gets a card, the giver gets a halo. These two estimates let a bot weigh one
  // against the other — as taker (is the card worth more to me than the halo is to them?) and as giver.
  roundsLeft() { const top = Math.max(...this.players.map((q) => this.netWorth(q))); return Math.max(1, Math.min(6, Math.ceil((this.winAt - top) / 90))); }
  haloWorth(p) { if (this.rules.deedCandle) return this.canDeed(p) ? DEED_WORTH : 0; const good = p.trader && (p.trader.credNow == null || p.trader.credNow >= p.trader.cred); return good && !p.trader.earned ? this.rules.rate * Math.max(0, this.roundsLeft() - 1) * (this.rules.income ? 0.75 : 0.25) : 0; } // trade only: a halo is one more point of Ethos, paid on a sale, about one turn in four
  giftValue(to, c) {
    const R = this.rules.rate, price = this.costOf(to, c) * R;
    if (c.type === 'event') return this.hasHaz(to, 'scam') ? 0 : Math.max(0, this.eventPayout(to, c) * (c.bloom ? 0.6 : 1) - price);
    if (c.type === 'asset') return Math.max(0, (c.perp ? c.pros * 2 : c.pros) - price) + (c.income || 0) * R * 3;
    if (c.type === 'trader') return to.trader && c.liq + (c.halo ?? 1) <= to.trader.liq + (to.trader.halo ?? 1) ? 0 : 30;
    if (c.type === 'remedy') return to.hazards.some((h) => clearsHaz(c, h)) ? 45 : c.refresh ? 15 : 8;
    if (c.type === 'grace') return to.deeds >= 3 || to.hailUsed || this.soulless(to) ? 0 : 20;
    if (c.type === 'location') return to.location ? 0 : 20;
    return this.relicsHeld(to).length >= this.relicSlots(to) ? 5 : 18; // a Relic
  }
  // THE EARNED HALO: a good deed puts a halo marker on your seated Trader. One at most.
  // A GOOD DEED LIGHTS A CANDLE (rules.deedCandle, the rule since 2026-12-01): there is no halo any more. Giving your rival a card
  // they accept, or clearing a Calamity from their desk, lights one of your candles: once a turn, and only while one can be lit.
  canDeed(p) { return !!this.rules.deedCandle && !!this.rules.earnedHalo /* no good deeds since 2026-12-03 */ && !!p.trader && !this.soulless(p) && p.deeds < 3 && p.deedTurn !== this.turnNo; }
  async earnHalo(p, why) {
    if (this.rules.deedCandle) { if (!this.rules.earnedHalo || !this.canDeed(p)) return false; p.deedTurn = this.turnNo; p.stats.deedCandles = (p.stats.deedCandles || 0) + 1; p.stats['deed_' + why] = (p.stats['deed_' + why] || 0) + 1; this.log(`${p.name}'s good deed (${why}) lights a candle`); return this.lightCandle(p, 'a good deed'); }
    if (!this.rules.earnedHalo || !p.trader || p.trader.earned) return false;
    p.trader.earned = true; p.stats.halos = (p.stats.halos || 0) + 1; p.stats['halo_' + why] = (p.stats['halo_' + why] || 0) + 1;
    this.log(`◯ ${p.trader.name} earns a HALO (${why}) — +${this.m(1)} a turn while in good standing`); return true;
  }
  // Back in good standing. A Scandal card still on the table blocks it, unless the cure says otherwise.
  restoreStanding(p, why, evenUnderScandal = false) {
    const t = p.trader; if (!t || t.credNow == null || t.credNow >= t.cred) return false;
    if (!evenUnderScandal && this.hasHaz(p, 'escandalo')) return false;
    t.credNow = t.cred; delete t.disgraced; p.stats.restored = (p.stats.restored || 0) + 1; this.log(`${why}: ${t.name} is back in good standing`); return true;
  }
  // Credibility damage. At zero the Trader is discredited — unless the Shroud is on the
  // table, or a card with SAVING FACE is spent from the hand (the policy picks).
  async credDamage(p, n, why) {
    if (!p.trader) return;
    // SCANDAL IS THE ONLY STATE (rules.oneState, 2026-12-03): a strike on a Trader already in scandal does nothing more. Disgrace, and the
    // Saving Face that held it off, are out of the game; what follows the first strike below is kept for the trials that switch this off.
    if (this.rules.oneState && p.trader.credNow != null && p.trader.credNow < p.trader.cred) return;
    // (Until 2026-11-20 a Scandal could not touch The Octobot; with Eight Arms its card no longer says so.)
    p.trader.credNow = (p.trader.credNow == null ? p.trader.cred : p.trader.credNow) - 1; p.stats.strikes = (p.stats.strikes || 0) + 1;
    if (p.trader.earned) { p.trader.earned = false; p.stats.halosLost = (p.stats.halosLost || 0) + 1; this.log(`${p.trader.name}'s earned halo is knocked off`); }
    if (p.trader.credNow > 0) this.log(`${p.trader.name} is IN SCANDAL (${why})`);
    if (p.trader.credNow <= 0) {
      const shroud = p.artifacts.find((a) => a.key === 'shroud');
      if (shroud) { p.artifacts.splice(p.artifacts.indexOf(shroud), 1); p.discard.push(shroud); p.trader.credNow = 1; this.log(`✝ THE SHROUD is spent — ${p.trader.name} stays at ${p.name}'s desk, still in scandal`); }
      else {
        const saviours = p.hand.filter((c) => c.savingGrace);
        const pick = saviours.length ? await p.policy.useSavingGrace(this, p, saviours) : null;
        if (pick && saviours.includes(pick)) { p.hand.splice(p.hand.indexOf(pick), 1); p.discard.push(pick); p.trader.credNow = 1; p.stats.savingGrace = (p.stats.savingGrace || 0) + 1; this.log(`✝ SAVING FACE — ${p.name} gives up ${pick.name}: ${p.trader.name} stays at the desk, still in scandal`); }
        else if (this.rules.disgrace === 'stay') { if (!p.trader.disgraced) { p.trader.disgraced = true; p.stats.disgraces++; this.log(`☠ ${p.trader.name} is DISGRACED (${why}): no ability, no Nerve until back in good standing`); } p.trader.credNow = 0; }
        else { this.log(`☠ ${p.trader.name} is DISCREDITED and leaves ${p.name}'s desk`); p.discard.push(p.trader); p.trader = null; p.stats.disgraces++;
          const cult = p.artifacts.find((x) => x.cult); if (cult) { p.artifacts.splice(p.artifacts.indexOf(cult), 1); p.discard.push(cult); this.log(`the CULT OF PERSONAL80 disbands: it goes to ${p.name}'s discard pile`); } }
      }
    }
  }
  // The God Candle: a flat bonus on every Prosperity sale while it burns (was ×2 — a 500 swing in a race to 1,000).
  saleBonus() { return (this.fx.godcandle ? GOD_CANDLE_BONUS : 0) + (this.market || 0); } // what the round adds to (or takes off) every sale
  // A BULL OR BEAR MARKET comes from a Market Report (and a trend on top of one). A trend made by a news candle alone (this.trendOnly) moves
  // every Asset's price and is neither: Fine Art still waits, a Short still stands, nothing is liquidated, and no Asset or Trader is spared or favoured.
  bullMarket() { return this.saleBonus() > 0 && !this.trendOnly; }
  bearMarket() { return this.saleBonus() < 0 && !this.trendOnly; }
  saleLabel() { if (this.trendOnly) { const t = this.market || 0; return t ? ` · TREND ${t > 0 ? '+' : '-'}${Math.abs(t)}` : ''; } const m = this.market || 0; return (this.fx.godcandle ? ` · GOD CANDLE +${GOD_CANDLE_BONUS}` : '') + (m ? ` · ${m > 0 ? 'BULL MARKET +' : 'BEAR MARKET -'}${Math.abs(m)}` : ''); }
  // What the round adds for THIS seller and Asset. A bear market RAISES the price of a safe haven (Gold Bar: `haven`) and of
  // everything Garth Gila sells (`bearish` on the Trader), by the amount it lowers everyone else's.
  bonusIf(p, a, m, candle) { if (this.trendOnly && m === (this.market || 0)) return (candle ? GOD_CANDLE_BONUS : 0) + m; /* a news candle's trend: the same for every Asset and Trader */ if (m < 0 && ((a && a.haven) || (p && p.trader && p.trader.bearish && this.abilityOn(p)))) m = -m; else if (m < 0 && a && a.bearProof) m = 0; /* Real Estate, the Savings Bond: a bear market does not touch them */ { const v = this.rules.vol && a && this.rules.vol[a.key]; if (v != null) m *= v; } /* VOLATILITY (trial, rules.vol: { key: 0 | 2 }): how much of the market an Asset feels */ return (candle ? GOD_CANDLE_BONUS : 0) + m; }
  saleBonusFor(p, a) { return this.bonusIf(p, a, this.market || 0, !!this.fx.godcandle) + (this.rules.candleSale && p ? p.deeds * this.rules.candleSale : 0) + this.hypeBonus(p, a); }
  // EUGENE'S NEW SPECTACLE (trial, 2026-12-18; Michelle: cash is the only score, so his unsold Assets can no longer count on paper; "how about the
  // speculative and growth assets sell for double?"). `hype` on his design: { mult, risks } sells those kinds for mult times their price;
  // { flat } adds $M to every sale; { per } adds $M for each other Asset still held. In good standing only, as The Spectacle was.
  hypeBonus(p, a) { const t = p && p.trader, h = t && t.hype; if (!h || !this.abilityOn(p) || (t.credNow != null && t.credNow < t.cred)) return 0;
    if (h.bull && !this.bullMarket()) return 0; const kind = (h.risks || ['growth', 'speculative']).includes(ASSET_RISK[a.key]);
    if (h.mult) return kind ? Math.round((h.mult - 1) * this.prosOf(a)) : 0; // double the TARGET (the number at the card's top right); the bull market's own $50M is added once, as for everyone (doubling it too: 58% against The Octobot)
    if (h.kindFlat) return kind ? h.kindFlat : 0; if (h.flat) return h.flat; if (h.per) return h.per * p.invest.filter((x) => x !== a).length; return 0; } // CANDLES WORTH MORE (trial, rules.candleSale, $M a lit candle on each sale)
  // NEXT ROUND, for this seller and Asset (2026-12-03): what the Market Report lying face up would add or take, as far as it can be
  // read. null when there is none to read; The Holy Roller's roll cannot be read, so she counts as no market. `nextKills`: a bear
  // market next round would liquidate this Asset (the Leveraged Fund), for whoever it would (bearHits).
  // What next round holds is known only to whoever can see it (foresees: a Coffee, 2026-12-15): every reading of it goes through here.
  nextBonusFor(p, a) { if (!this.foresees(p)) return null; const n = this.nextFate(); return n ? this.bonusIf(p, a, n.market || 0, n.key === 'godcandle') : null; }
  nextKills(p, a) { if (!this.foresees(p)) return false; const n = this.nextFate(); return !!(n && (n.market || 0) < 0 && a.perp && !this.isCold(p, a) && !(p.trader && p.trader.bearish && this.abilityOn(p))); }
  saleValue(a) { const o = this.players.find((q) => q.invest.includes(a)); return Math.max(0, this.prosOf(a) + this.saleBonusFor(o, a)); }
  // THE NEXT FATE lies face down on the deck. A Trader with Logos 4, in good standing, reads it (insight is knowing what is
  // coming): Marisol and The Octobot. sellTiming is what waiting a round for it is worth to a sale, for the bots.
  nextFate() { return this.fates && this.fates.length ? this.fates[0] : null; }
  foresees(p) { const t = p.trader; if (this.rules.forecast && this.fates) return true; /* the next Market Report lies face up for everyone (2026-12-03) */ if (p.tip && this.fates) return true; /* a coffee from the machine */ return !!this.fates && !!t && this.abilityOn(p) && (t.credNow == null || t.credNow >= t.cred) && (!!t.reads || (t.logos || 1) + this.sip(p, 'logos') >= (this.rules.foresight ?? 4)); }
  sellTiming(p) { const n = this.foresees(p) && this.nextFate(); return n ? (this.market || 0) - (n.market || 0) - (n.key === 'godcandle' ? GOD_CANDLE_BONUS : 0) : 0; }
  eventPayout(p, c) { return c.pros + (c.perHaz ? c.perHaz * p.hazards.length : 0) + (c.perRivalAsset ? c.perRivalAsset * this.rivals(p).reduce((s, q) => s + q.invest.length, 0) : 0) + (p.artifacts.some((a) => a.key === 'geometry') ? 25 : 0); }
  rideOrDie(q) { return q.invest.some((x) => x.key === 'rideordie'); }
  // THE CATACOMBS, cold storage (2026-11-24). An Asset sent down stays in its owner's portfolio with `cold` set. While the
  // Catacombs stand nothing reaches it (Rug Pull, Tech Wreck, The Whale, The Wheel, Paper Hands, a Bear's liquidation, the
  // weather on a Yield Farm) and it cannot be sold or uncorked. It still ages, pays its income and counts for Eugene.
  // hot(q) is what the market can reach. If the Catacombs close, everything is hot again.
  isCold(q, a) { return !!a.cold && !!q.location && !!q.location.vault; }
  hot(q) { return q.invest.filter((a) => !this.isCold(q, a)); }
  // A BEAR MARKET LIQUIDATES LEVERAGE (2026-12-02): when a round turns bear, every Leveraged Fund in a portfolio is gone (not one in cold
  // storage, and not Garth Gila's while his ability is on: a bear market is his bull market). fateNow.liquidated is for the table.
  bearHits() { const gone = [];
    for (const q of this.players) { if (q.trader && q.trader.bearish && this.abilityOn(q)) continue;
      for (const a of this.hot(q)) if (a.perp) { q.invest.splice(q.invest.indexOf(a), 1); q.discard.push(a); q.stats.liquidated = (q.stats.liquidated || 0) + 1; gone.push({ idx: q.idx, name: a.name, key: a.key }); this.log(`${q.name}'s ${a.name} is LIQUIDATED by the bear market`); } }
    if (this.fateNow) this.fateNow.liquidated = gone; return gone; }
  // COMPANIONS AND SETS (2026-11-26; designs.js). comp(): the seated Trader's companion entry if `key` is their card, else null.
  comp(q, key) { const t = q && q.trader; return t && t.companion && t.companion.card === key && this.abilityOn(q) ? t.companion : null; }
  setMate(q, a) { return !!a.set && q.invest.some((x) => x !== a && x.set === a.set); }
  pairBonus(a) { const o = this.players.find((q) => q.invest.includes(a)); if (!o) return 0; const c = this.comp(o, a.key); return (c && c.kind === 'sale' ? c.amount : 0) + (c && c.growth && a.grow && a.bornTurn != null ? (c.growth - 1) * a.grow * Math.max(0, Math.floor((this.turnNo - a.bornTurn) / this.players.length)) : 0) /* Byzantine General's companion: his Savings Bond grows faster */ + (this.setMate(o, a) ? SET_BONUS : 0); }
  exposed(q) { return this.hot(q).filter((a) => !a.diversified); } // what a Rug Pull or Tech Wreck can take: not cold storage, not an Index Fund
  async coldStorage(p) {
    const loc = p.location; if (!loc || !loc.vault || !p.invest.length || !p.policy.coldMove) return;
    const a = await p.policy.coldMove(this, p, loc); if (!a || !p.invest.includes(a)) return;
    if (this.isCold(p, a)) { delete a.cold; p.stats.thawed = (p.stats.thawed || 0) + 1; this.log(`${p.name} brings ${a.name} up from ${U('catacumbas')}`); }
    else { a.cold = true; p.stats.stored = (p.stats.stored || 0) + 1; this.log(`${p.name} sends ${a.name} down into ${U('catacumbas')}: cold storage`); }
    if (this.hooks && this.hooks.render) await this.hooks.render();
  }
  // CULT OF PERSONAL80: while it is equipped and a Trader is seated, no other Trader can be played over them.
  cultBound(p) { return !!p.trader && p.artifacts.some((a) => a.cult); }
  // Relic slots: two, three with the Motherboard — which sits outside the count.
  relicSlots(p) { return 2 + (p.artifacts.some((a) => a.slots) ? 1 : 0); }
  relicsHeld(p) { return p.artifacts.filter((a) => !a.slots && !a.noSlot); }
  // DIAMOND HANDS: an Asset its holder has kept three rounds or more is worth that much more.
  diamondOf(a) { if (a.bornTurn == null || this.turnNo - a.bornTurn < 3) return 0; const o = this.players.find((q) => q.invest.includes(a)); const d = o && o.artifacts.find((x) => x.diamond); return d ? d.diamond : 0; }
  // THE PREDICTION MARKET, a Location. The face contract i needs: The Gambler's are one lower, except the
  // long shot (the top face is the top face for everyone).
  marketNeed(p, loc, i) { const face = loc.market[i][0]; return face >= this.rules.die ? face : Math.max(2, face - this.lucky(p)); }
  // The contracts open to p right now: none without the stake; under a Bear Market, none that pays over 75.
  marketOffers(p) { const loc = p.location; if (!loc || !loc.market || p.liq < loc.stake) return []; return loc.market.map((m, i) => i).filter((i) => !(this.hasHaz(p, 'bear') && loc.market[i][1] > 75)); }
  // One bet a turn, before the main action: stake, name the odds, roll. A Miracle can roll a miss again.
  // PAWN SHOP: once on your turn, before the main action, a card from the hand goes to the discard pile for cash.
  async pawnShop(p) {
    const loc = p.location; if (!loc || !loc.pawn || !p.hand.length || !p.policy.pawnCard) return;
    const c = await p.policy.pawnCard(this, p, loc); if (!c || !p.hand.includes(c)) return;
    p.hand.splice(p.hand.indexOf(c), 1); p.discard.push(c); this.collect(p, loc.pawn); p.stats.pawned = (p.stats.pawned || 0) + 1;
    this.log(`${p.name} pawns ${c.name} at the ${loc.name} for ${this.m(loc.pawn)}`);
    if (this.hooks && this.hooks.render) await this.hooks.render();
  }
  async marketBet(p) {
    const offers = this.marketOffers(p); if (!offers.length || !p.policy.placeBet) return;
    const i = await p.policy.placeBet(this, p, p.location, offers); if (i == null || !offers.includes(i)) return;
    const loc = p.location, pay = loc.market[i][1], need = this.marketNeed(p, loc, i);
    p.liq -= loc.stake; p.stats.marketCalls = (p.stats.marketCalls || 0) + 1; p.stats['marketCall' + i] = (p.stats['marketCall' + i] || 0) + 1;
    let roll = this.roll();
    if (roll < need && await this.miracle(p, { kind: 'gamble', name: loc.name, roll })) roll = this.roll();
    if (roll >= need) { p.stats.marketWins = (p.stats.marketWins || 0) + 1; this.bank(p, pay, `${loc.name} — ${p.name} staked ${this.m(loc.stake)} on ${need >= this.rules.die ? 'an ' + need : need + '+'}, the die shows ${roll}: IT RESOLVES YES`, false); }
    else this.log(`${loc.name} — ${p.name} staked ${this.m(loc.stake)} on ${need >= this.rules.die ? 'an ' + need : need + '+'}, the die shows ${roll}: it resolves NO, and the stake is lost`);
    if (this.hooks && this.hooks.render) await this.hooks.render();
  }
  prosOf(a) { return this.baseProsOf(a) + this.diamondOf(a) + this.pairBonus(a); }
  // FOREX (`swing`: its peak, in $M; 2026-12-12, in Pork Bellies' place). Its rate swings: the peak on every second round it is held (the 2nd, the
  // 4th, the 6th...), its printed valuation in between, and it never spoils. Measured before it was built: the decks do not move (PLAYTEST3.md,
  // "Forex for Pork Bellies"). swingWait(): between two peaks, what the next round (a peak) is worth over this one with both rounds' markets
  // counted; 0 at a peak, and 0 when this round's market makes up the difference (a God Candle now and a bear market next).
  swingPeak(a) { const held = this.turnNo - a.bornTurn; return !!a.swing && held >= 2 && held % 2 === 0; }
  swingWait(p, a) { if (!a.swing || this.swingPeak(a)) return 0; const now = this.saleBonusFor(p, a), next = this.nextBonusFor(p, a); return Math.max(0, a.swing - a.pros + (next ?? now) - now); }
  baseProsOf(a) {
    if (a.gem) { const o = this.players.find((q) => q.invest.includes(a)); return o && o.deeds >= 3 ? a.gem : a.pros; }
    if (a.swing) return this.swingPeak(a) ? a.swing : a.pros;
    if (a.ripe) { const held = this.turnNo - a.bornTurn; return held < 2 ? 50 : Math.max(0, 150 - 50 * (held - 2)); }
    if (a.perp) return a.pros * 2;
    // GROWTH IS EVERY SECOND ROUND with two players: the rounds held are divided by the number of players, from when turnNo counted one
    // player's turn (it counts rounds now). The cards said "each round" until 2026-12-03 and say "every second round" since (PT3.cava,
    // PT3.bono, PT3.mine above; TRINITY_TEXT). Dropping the division doubles their speed: Devotion 53.0% from 50.6% (PLAYTEST3.md).
    if (a.bloom && this.turnNo - a.bornTurn >= 4) return a.bloom; if (a.grow) return a.pros + a.grow * Math.max(0, Math.floor((this.turnNo - a.bornTurn) / this.players.length)); return a.pros; }
  clearHazard(victim, h, by, why) {
    this.releaseTrap(victim, h);
    victim.hazards.splice(victim.hazards.indexOf(h), 1); h.owner.discard.push(h); victim.stats.hazCleared++;
    this.log(`${why}: ${h.name} off ${victim.name}`);
  }
  // La Investigadora's open book: the card her player can see, and the once-a-turn burial.
  // LOGOS: insight. With the attributes on, a Trader in good standing looks at the top Logos cards of the
  // deck and draws one of them; the rest stay on top in their order. A Trader in scandal draws blind.
  logos(p) { const far = (p.standing || []).reduce((n, c) => n + (c.foresight || 0), 0); /* BACK TO THE 80s, an Event in effect (p.standing) since 2026-12-03: one more card */ const t = p.trader; if (!this.rules.attrs || !t) return 1 + far; if (!this.rules.traits) return (this.is(p, 'investigadora') ? t.looks || 1 : 1) + far; /* THE TRAITS ARE OUT: only Marisol looks, and not in scandal */ const good = t.credNow == null || t.credNow >= t.cred; return (good ? t.logos || 1 : 1) + far + this.sip(p, 'logos'); }
  async turnDraw(p) {
    const coffee = p.peek || 0; if (coffee) { p.peek = 0; p.stats.coffees = (p.stats.coffees || 0) + 1; this.log(`${p.name} drinks the ${DRINK_NAMES.coffee}: ${coffee} cards to choose from on this draw`); } // COFFEE, drunk once: this draw only
    const n = Math.min(Math.max(this.logos(p), coffee), p.deck.length);
    if (n > 1) { const seen = p.deck.slice(0, n); const pick = p.policy.pickDraw ? await p.policy.pickDraw(this, p, seen, coffee ? 'coffee' : null /* why there is a choice, for the table's words */) : seen[0];
      if (pick && pick !== seen[0] && seen.includes(pick)) { p.deck.splice(p.deck.indexOf(pick), 1); p.deck.unshift(pick); p.stats.logosPicks = (p.stats.logosPicks || 0) + 1; }
      p.stats.logosLooks = (p.stats.logosLooks || 0) + 1;
      // DUE DILIGENCE (Marisol): what she looked at and did not take goes to the bottom, so her next look is all new.
      if (this.is(p, 'investigadora')) p.deck.push(...p.deck.splice(1, n - 1)); }
    return await this.draw(p);
  }
  // What a card on top of the deck is worth to the player about to draw it (the bots' Logos choice).
  drawWorth(p, c) {
    if (c.type === 'event' && !c.played) return c.subtype === 'Calamity' ? -80 : c.subtype === 'Ambiguity' ? 5 : 25; // it fires, and a replacement is drawn
    if (c.type === 'hazard') return this.rivals(p).some((r) => this.canHit(r, c)) ? 35 : 5;
    return this.giftValue(p, c);
  }
  // (With the attributes on, Marisol's insight is her Logos, and her ability works on that draw: see turnDraw.)
  topCard(p) { return !this.rules.attrs && this.is(p, 'investigadora') ? p.deck[0] || null : null; }
  canBury(p) { return !this.rules.attrs && this.is(p, 'investigadora') && this.active === p && !p.buriedThisTurn && p.deck.length > 1; }
  bury(p) {
    if (!this.canBury(p)) return false;
    const top = p.deck.shift(); p.deck.push(top); p.buriedThisTurn = true; p.stats.buries = (p.stats.buries || 0) + 1;
    this.log(`DUE DILIGENCE — ${p.name} reads the tape and sends ${top.name} to the bottom`); return true;
  }
  // One die for the whole game (RULES.die). The targets printed for a d6 move up one on the d8.
  roll() { return 1 + Math.floor((this.dice || this.rng)() * this.rules.die); }
  // THE DAY'S DICE (rules.dailyDice): a stream of dice worked out from the seed, the round and whose turn it is (0: the round's own, before anyone plays)
  diceFor(who) { return makeRng(((Math.imul((this.seed ^ 0x9e3779b9) | 0, 0x85ebca6b) >>> 0) + Math.imul(this.turnNo * 8 + who, 0x9e3779b1)) >>> 0); }
  d8() { return this.rules.die === 8 ? 1 : 0; }
  // THE TRACK: an Asset with a `venue` wins on more faces while its holder has that Location open (Racehorse at the Prediction Market).
  atVenue(p, a) { return a.venue && p && p.location && p.location.key === a.venue.location ? a.venue.n : 0; }
  gambleNeed(p, a) { if (a._full) return 1; const c = this.comp(p, a.key); return (a.gambleOn || 5) + this.d8() - this.lucky(p) - (c && c.kind === 'gamble' ? c.n : 0) - this.atVenue(p, a); }
  gambleOdds(p, a) { return (this.rules.die + 1 - this.gambleNeed(p, a)) / this.rules.die; }
  spend(p, n) { if (p.liq < n) return false; p.liq -= n; return true; }
  // Income, not refunds: under a LIQUIDITY TRAP the coins pile on the card instead.
  collect(p, n) {
    if (!(n > 0)) return 0;
    const trap = p.hazards.find((h) => h.key === 'trap');
    if (trap) { trap.pile = (trap.pile || 0) + n; this.log(`${p.name}'s ${this.m(n)} falls into the LIQUIDITY TRAP (${this.m(trap.pile)} trapped)`); return 0; }
    p.liq += n; return n;
  }
  releaseTrap(victim, h) { if (h.key === 'trap' && h.pile) { victim.liq += h.pile; this.log(`the trap springs open: ${victim.name} recovers ${this.m(h.pile)}`); h.pile = 0; } }
  costOf(p, c) { let n = c.cost; { const k = this.comp(p, c.key); if (k && k.kind === 'cost') n = Math.max(0, n - k.off); } // Marisol's companion: a Blue Chip costs her less
    if (c.type === 'asset' && this.is(p, 'prospector')) n = Math.max(0, n - (p.trader.discount ?? 1)); if (c.type === 'asset' && this.sale) n = Math.max(0, n - this.sale); if (c.type === 'asset' && this.saleRate) n = n * (1 - this.saleRate); return n; } // SPECIAL OFFER: a round's sale comes off every Asset, on top of the Prospector's own
  odds(p) { const lit = this.hasHaz(p, 'virtue') ? 0 : Math.min(3, p.deeds); return Math.min(HAIL_DIE_SIDES, ODDS[Math.min(ODDS.length - 1, lit + (p.fountain || 0))] + this.lucky(p)); }

  // ── the main actions ──
  async playCard(p, c, choice = {}) {
    const cost = this.costOf(p, c); if (!this.spend(p, cost)) return false;
    p.hand.splice(p.hand.indexOf(c), 1); p.stats.plays++;
    switch (c.type) {
      case 'asset': c.bornTurn = this.turnNo; delete c.waits; p.invest.push(c); this.log(`${p.name} invests in ${c.name}`);
        break;
      case 'event': { // a played Event (Bull Run, Full Moon, The Inheritance); fired ones never reach a hand
        if (c.short) { // THE SHORT (2026-11-26): a position against one Asset a rival holds. It waits with its player (p.shorts) until that Asset leaves their portfolio: settleShorts()
          const list = this.shortable(p); const pick = choice.asset || (p.policy.shortPick ? await p.policy.shortPick(this, p, list) : list.length ? list[list.length - 1].a : null); const on = list.find((x) => x.a === pick);
          if (!on) { p.liq += cost; p.hand.push(c); p.stats.plays--; return false; }
          c.on = on.a; c.onPlayer = on.q; c.bornTurn = this.turnNo; on.a.shortBy = p.idx; c.pays = c.short + ((this.comp(p, c.key) || {}).more || 0); /* Garth Gila's companion: his Shorts pay more */ p.shorts.push(c); p.stats.shorts = (p.stats.shorts || 0) + 1; p.shortTurn = this.turnNo;
          this.log(`${p.name} plays ${c.name} on ${on.q.name}'s ${on.a.name}`); break; }
        if (c.pattern) { // A PATTERN CARD (2026-12-20, on trial): a bet on the candles to come. It takes no action, and waits in the portfolio (settleBets)
          if (!this.patternOpen(c)) { p.liq += cost; p.hand.push(c); p.stats.plays--; return false; }
          p.betTurn = this.turnNo; p.stats.bets = (p.stats.bets || 0) + 1;
          if (c.pattern.does) { const P = c.pattern, r = this.rivals(p)[0]; p.discard.push(c); // it happens at once: no bet
            if (P.does === 'collect') { this.collect(p, P.n / this.rules.rate); this.log(`${p.name} plays ${c.name}: collect $${P.n}M`); }
            else if (P.does === 'take') { const m = Math.min(P.n, r.cash); r.cash -= m; p.cash += m; c.took = m; this.log(`${p.name} plays ${c.name}: takes $${m}M from ${r.name}`); }
            else { const q = P.does === 'mine' ? p : r, m = P.does === 'mine' ? P.n : -P.n; (q.saleMods ||= []).push({ key: c.key, name: c.name, m }); this.log(`${p.name} plays ${c.name}: ${q.name}'s next Asset sale pays $${P.n}M ${m > 0 ? 'more' : 'less'}`); }
            break; }
          c.born = this.fateCount || 0; c.bornTurn = this.turnNo; delete c.hits; p.seeds.push(c); this.log(`${p.name} plays ${c.name}: ${c.pattern.want === 'move' ? 'a green or red candle next' : c.pattern.want === 'D' ? 'a doji next' : `${c.pattern.each ? 'each' : 'a'} ${c.pattern.want === 'G' ? 'green' : 'red'} candle within ${c.pattern.within} reports`} pays $${c.pays}M`); break; }
        if (c.lights) { // LOST SOUL (2026-12-03): a candle, or two for whoever is behind in cash. It takes no action (noAction, takeTurn).
          const n = this.candlesFrom(p, c, cost * this.rules.rate); if (!n) { p.liq += cost; p.hand.push(c); p.stats.plays--; return false; }
          const dead = c.lights === 'dead', stat = dead ? 'deadDays' : 'lostSouls'; // DAY OF THE DEAD is the same play: its candles are counted from the discard pile
          (p.freeTurn ||= {})[c.key] = this.turnNo; p.stats[stat] = (p.stats[stat] || 0) + 1; this.log(`${p.name} plays ${c.name}: ${n === 1 ? 'a candle' : n + ' candles'}${dead ? `, for the ${this.deadCount(p) === 1 ? 'Calamity' : this.deadCount(p) + ' Calamities'} in the discard pile` : n > c.lights ? ', being behind in cash' : ''}`);
          for (let i = 0; i < n; i++) await this.lightCandle(p, c.name); p.discard.push(c); break; }
        if (c.audit) { // THE AUDIT (2026-12-03, night): a rival's hand is opened to its player, and one Calamity found in it is discarded, to its owner's pile. It takes no action (noAction, takeTurn).
          const t = (choice.target && choice.target.hand.length ? choice.target : null) || this.rivals(p).find((r) => r.hand.length); if (!t) { p.liq += cost; p.hand.push(c); p.stats.plays--; return false; }
          (p.freeTurn ||= {})[c.key] = this.turnNo; p.stats.audits = (p.stats.audits || 0) + 1; p.discard.push(c);
          const cals = t.hand.filter((x) => x.type === 'hazard'), seen = t.hand.length; let pick = p.policy.auditPick ? await p.policy.auditPick(this, p, cals, t) : null; if (!cals.includes(pick)) pick = cals[0] || null; // a person is shown the hand either way; the bots only choose
          c.auditOn = t; c.found = pick; c.sawHand = seen;
          if (pick) { t.hand.splice(t.hand.indexOf(pick), 1); t.discard.push(pick); p.stats.auditHits = (p.stats.auditHits || 0) + 1; c.hitLine = `${t.name}'s hand of ${seen} is opened, and ${pick.name} is discarded`; }
          else c.hitLine = `${t.name}'s hand of ${seen} is opened: no Calamity in it`;
          this.log(`${p.name} plays ${c.name}: ${c.hitLine}`); break; }
        if (c.standing) { p.standing.push(c); this.log(`${p.name} plays ${c.name}: in effect for the rest of the game`); break; } // BACK TO THE 80s (2026-12-03): it stays with its player, like a planted Event that never leaves
        if (c.bloom) { c.bornTurn = this.turnNo - ((this.comp(p, c.key) || {}).sooner || 0); /* Eugene's companion: his Seed Round is that many rounds along already */ p.seeds.push(c); this.log(c.candle ? `${p.name} sets out ${c.name}: the Niño arrives in ${c.bloom} rounds` : `${p.name} plants ${c.name} — it blooms in ${c.bloom} rounds`); break; }
        if (c.choice && choice.cash) { this.collect(p, c.cash); p.discard.push(c); p.stats.inheritCash = (p.stats.inheritCash || 0) + 1; this.log(`${p.name} cashes ${c.name} for ${this.m(c.cash)}`); }
        // THE INHERITANCE in trust (c.trust, in rounds): not taken now, it is set aside like a planted seed and pays c.pros when it matures
        else if (c.choice && c.trust) { c.bornTurn = this.turnNo; p.seeds.push(c); p.stats.inheritTrust = (p.stats.inheritTrust || 0) + 1; this.log(`${p.name} puts ${c.name} in trust — it pays $${c.pros}M in ${c.trust} rounds`); }
        else { const n = this.eventPayout(p, c); const ok = this.bank(p, n, c.name + (c.perHaz && p.hazards.length ? ` · ${p.hazards.length} Calamit${p.hazards.length === 1 ? 'y' : 'ies'} squeezed` : '') + (p.artifacts.some((a) => a.key === 'geometry') ? ' · SACRED GEOMETRY +25' : ''), true, !!c.bearProof); if (!ok) { p.liq += cost; p.hand.push(c); p.stats.plays--; return false; } /* banked cards leave the deck */
          if (c.rivalsCollect) { for (const q of this.rivals(p)) this.collect(q, c.rivalsCollect); this.log(`${c.name.toUpperCase()}: every rival collects ${this.m(c.rivalsCollect)}`); } }
        break; }
      case 'hazard': {
        const t = choice.target; c.landed = false; if (!t || !this.canHit(t, c)) { p.liq += cost; p.hand.push(c); p.stats.plays--; return false; }
        p.calTurn = this.turnNo; // ONE CALAMITY A TURN (rules.oneCalamity): played is played, whether it lands, is stopped, or comes back to the hand
        // THE TRUCE BROKEN (2026-12-18; Michelle chose this): a Calamity played on the rival you gave the Rose ends the truce at once, and they are
        // free to hit back. The Rose's protection is yours only while you keep the peace.
        if (t.truce && t.truce.lit && t.truce.with === p.idx) { t.truce = null; p.stats.truceBroken = (p.stats.truceBroken || 0) + 1; this.log(`THE ROSE: ${p.name} plays a Calamity on ${t.name}: the truce is broken`); }
        // FLUID80 TEA, drunk once (rules.slot.once, 2026-12-08): the next Calamity played on its drinker fails on a roll of `liquid80` or higher.
        // It is used up either way, and it comes before the Sacred Heart, which its holder may still spend if the Tea does not hold.
        if (t.tea && this.rules.slot && this.rules.slot.once) { t.tea = false; const need = this.rules.slot.once.liquid80, r = Math.min(this.rules.die, this.roll() + this.lucky(t)); t.stats.teas = (t.stats.teas || 0) + 1; t.teaNow = { turn: this.turnNo, roll: r, need, held: r >= need, card: c.name };
          if (r >= need) { p.discard.push(c); t.stats.teaStops = (t.stats.teaStops || 0) + 1; this.log(`${t.name}'s ${DRINK_NAMES.liquid80} holds: the die shows ${r}. ${c.name} fails and goes to ${p.policy.human ? 'your' : p.name + '’s'} discard pile.`); return true; }
          this.log(`${t.name}'s ${DRINK_NAMES.liquid80} does not hold: the die shows ${r}, and it needed ${need} or higher. The Tea is spent.`); }
        // reaction: Sacred Heart
        const heart = t.artifacts.find((a) => a.key === 'heart');
        if (heart && await t.policy.useHeart(this, t, c, p)) { t.artifacts.splice(t.artifacts.indexOf(heart), 1); t.discard.push(heart); p.discard.push(c); this.log(`${t.name} spent ${heart.name} to block ${c.name}. ${c.name} went to ${p.policy.human ? 'your' : p.name + "’s"} discard pile.`); return true; }
        // A REMEDY ANSWERS FROM THE HAND (rules.remedyAnswers, 2027-01-01): discarded, it stops the Calamity. Free, and not a play: no Epiphany, no $50M
        // from The Stimulus. Asked only of a player who holds one that fits; a Sacred Heart has been offered first.
        const fits = this.answersTo(t, c); if (fits.length && t.policy.answerRemedy) { const rem = await t.policy.answerRemedy(this, t, c, p, fits);
          if (rem && fits.includes(rem)) { t.hand.splice(t.hand.indexOf(rem), 1); t.discard.push(rem); p.discard.push(c); t.stats.answers = (t.stats.answers || 0) + 1; (t.answered ||= []).push(rem.key);
            this.log(`${t.name} spent ${rem.name} from the hand to block ${c.name}. ${c.name} went to ${p.policy.human ? 'your' : p.name + "’s"} discard pile.`); return true; } }
        // EQUANIMITY: a seated Trader's composure. The Calamity fails on a roll of eq or lower — a stat, so a Quantum Hack does not switch it off.
        const eq = this.nerveOf(t); // THE TALISMAN: one more Pathos
        if (eq > 0) { let roll = this.roll();
          if (roll > eq && await this.miracle(t, { kind: 'pathos', name: `${t.trader.name}'s roll against ${c.name}`, roll })) roll = this.roll();
          // INFLUENCE (trial, rules.trait3 'infl'): the attacker's third trait. A Calamity that Nerve would turn away lands all the
          // same on a d8 roll of the attacker's Influence or lower.
          if (roll <= eq && this.rules.trait3 === 'infl' && this.rules.inflCarry && p.trader && !p.trader.disgraced) { const inf = this.third(p), r2 = this.roll(); if (r2 <= inf) { p.stats.inflWins = (p.stats.inflWins || 0) + 1; this.log(`${t.name}'s Nerve holds (${roll}), but ${p.name}'s INFLUENCE ${inf} carries it (${r2}): ${c.name} lands`); roll = 99; } }
          // A CALAMITY THAT NERVE TURNS AWAY GOES BACK TO ITS OWNER'S HAND, WITH WHAT IT COST (rules.nerveBack 'refund', 2026-12-04). Until
          // then it went to their discard pile and the money was gone: the card, $20M or $30M and the action, for nothing, 1.3 times a
          // game for Degen once Devotion's player drank the Tea. Now the turn's action is all it costs, and the card can be played again.
          // Bot games, Devotion on Tea and Degen on Hops (PLAYTEST3.md, "The vending machine in the trials"): Devotion 52.9% as it was and
          // 49.6% with this; with Marisol's Nerve at 2 and Eugene's premium at $25M as well, 51.0%, and every Trader between 46 and 52.
          // A refund, not income: a Liquidity Trap does not catch it. A Sacred Heart or a can that stops a Calamity still discards it.
          if (roll <= eq) { const back = this.rules.nerveBack, paid = back === 'refund' ? cost : 0, whose = p.policy.human ? 'your' : p.name + "’s";
            if (back) { p.hand.push(c); p.liq += paid; p.stats.calBack = (p.stats.calBack || 0) + 1; } else p.discard.push(c);
            this.log(`${t.name} blocked ${c.name}. ${t.trader.name} rolled ${roll} on a d${this.rules.die}. ${this.rules.attrs ? 'Nerve' : 'Equanimity'} ${eq} blocks on ${eq} or lower. ${back ? `${c.name} is back in ${whose} hand${paid ? `, and its ${this.m(paid)} with it` : ''}.` : `${c.name} went to ${whose} discard pile.`}`); t.stats.eqSaves = (t.stats.eqSaves || 0) + 1;
            if (this.is(t, 'general')) { this.collect(t, 1); this.log(`FAULT TOLERANCE — ${t.name} collects ${this.m(1)}`); } return true; }
          this.log(`the die shows ${roll} against ${this.rules.attrs ? 'NERVE' : 'EQUANIMITY'} ${eq} — ${c.name} lands`); }
        if (await this.canStops(t, c, p)) { p.discard.push(c); return true; } // A CAN ON THE DESK: it stops the next Calamity
        if (c.hit) { // a fraud: it happens once and is over — nothing stays on the table
          p.stats.hazPlayed++; c.landed = true; c.hitLine = this.resolveHit(p, t, c); this.log(`${p.name} plays ${c.name} on ${t.name}: ${c.hitLine}`); p.discard.push(c);
          if (this.rules.calamityStrikes) await this.strike(t, c.name);
          await this.calamityLanded(p, t, c);
          break; }
        c.owner = p; c.by = p.idx; t.hazards.push(c); p.stats.hazPlayed++;
        this.log(`${p.name} plays ${c.name} on ${t.name}`);
        if (c.key === 'bear') for (const a of this.hot(t)) if (a.perp) { t.invest.splice(t.invest.indexOf(a), 1); t.discard.push(a); this.log(`${t.name}'s ${a.name} is LIQUIDATED by the Bear`); }
        if (c.key === 'escandalo') await this.strike(t, 'the SCANDAL breaks');
        else if (this.rules.calamityStrikes) await this.strike(t, c.name); // any Calamity that lands is a strike
        await this.calamityLanded(p, t, c);
        break; }
      case 'remedy': {
        if (c.key === 'stimulus' && this.buff('stimulus')) { this.collect(p, 5); p.stats.stimulus = (p.stats.stimulus || 0) + 1; this.log(`${p.name} plays THE STIMULUS: ${this.m(5)}`); if (!choice.hazard) { p.discard.push(c); break; } }
        if (choice.refresh) { // Horchata: discard up to c.refresh, draw that many plus one
          const picked = (choice.discards || []).filter((x) => x !== c && p.hand.includes(x)).slice(0, c.refresh);
          for (const x of picked) { p.hand.splice(p.hand.indexOf(x), 1); p.discard.push(x); }
          p.discard.push(c); const drawn = []; for (let i = 0; i <= picked.length; i++) { const d = await this.draw(p, true); if (d) drawn.push(d); }
          this.log(`${p.name} drinks ${c.name.toUpperCase()} — lets go of ${picked.length} and draws ${drawn.length}`); break; }
        if (c.rewind) { // REWIND: the last card you discarded comes back to your hand
          const back = this.rewindable(p); if (!back) { p.liq += cost; p.hand.push(c); p.stats.plays--; return false; }
          p.discard.splice(p.discard.lastIndexOf(back), 1); if (back.type === 'trader') { delete back.credNow; delete back.earned; }
          p.hand.push(back); p.discard.push(c); p.stats.rewinds = (p.stats.rewinds || 0) + 1;
          this.log(`${p.name} plays ${c.name}: ${back.name} is back in hand`); break; }
        // THE WHISTLEBLOWER (any Calamity since 2026-11-25): on a fraud, it is undone (this branch); on any other Calamity played on
        // you, it is cleared (below). Either way the rival who played it takes a strike.
        if (c.whistle && (choice.whistle || !choice.hazard)) {
          const f = p.lastFraud; if (!f) { p.liq += cost; p.hand.push(c); p.stats.plays--; return false; }
          let got = 'nothing was left to take back';
          if (f.asset) { const k = p.discard.indexOf(f.asset); if (k >= 0) { p.discard.splice(k, 1); p.invest.push(f.asset); got = `${f.asset.name} is back in ${p.name}'s portfolio`; } }
          else if (f.stolen) { const n = Math.min(f.amount, f.by.cash); f.by.cash -= n; p.cash += n; got = `${p.name} takes $${n}M back from ${f.by.name}`; }
          else { p.cash += f.amount; got = `${p.name} is made whole: $${f.amount}M`; }
          p.lastFraud = null; p.discard.push(c); p.stats.whistles = (p.stats.whistles || 0) + 1;
          this.log(`${p.name} plays ${c.name} on ${f.name}: ${got}`);
          await this.strike(f.by, 'THE WHISTLEBLOWER');
          break; }
        if (choice.polish) { this.restoreStanding(p, 'THE PRESS RELEASE'); p.discard.push(c); break; }
        const t = choice.target || p; const h = choice.hazard || t.hazards.find((x) => clearsHaz(c, x));
        if (!h) { p.liq += cost; p.hand.push(c); p.stats.plays--; return false; }
        const back = c.bounce && h.owner !== t && !this.hasHaz(h.owner, h.key) && !this.warded(h.owner, h.key) ? h.owner : null;
        if (back) { this.releaseTrap(t, h); t.hazards.splice(t.hazards.indexOf(h), 1); t.stats.hazCleared++; back.hazards.push(h); this.log(`${p.name} plays ${c.name}: ${h.name} off ${t.name} — kicked back onto ${back.name}`); }
        else this.clearHazard(t, h, p, `${p.name} plays ${c.name}`);
        if (c.whistle && h.owner && h.owner !== p) { p.stats.whistles = (p.stats.whistles || 0) + 1; await this.strike(h.owner, 'THE WHISTLEBLOWER'); }
        if (c.key === 'publicista' && h.key === 'escandalo') this.restoreStanding(t, 'THE PRESS RELEASE');
        p.discard.push(c);
        if (t !== p) { p.stats.remedyRival++; await this.earnHalo(p, 'remedy'); }
        break; }
      case 'location': {
        if (p.location) { p.discard.push(p.location); this.log(`${p.name} tears down ${p.location.name}`); }
        for (const a of p.invest) delete a.cold; // a new place: nothing is in cold storage yet
        c.figures = 0; p.location = c; this.log(`${p.name} visits ${c.name}`); break; }
      case 'artifact': {
        if (!c.slots && this.relicsHeld(p).length >= this.relicSlots(p)) { const drop = choice.drop || this.relicsHeld(p)[0]; p.artifacts.splice(p.artifacts.indexOf(drop), 1); p.discard.push(drop); this.log(`${p.name} unequips ${drop.name}`); }
        p.artifacts.push(c); this.log(`${p.name} equips ${c.name}`); if ((this.comp(p, c.key) || {}).candle) await this.lightCandle(p, `${c.name}, in his own hands`); /* Saint GR80's companion */ break; }
      case 'trader': {
        if (p.trader) {
          this.log(`${p.name} discards ${p.trader.name} to seat ${c.name}`);
          p.discard.push(p.trader);
        }
        c.credNow ??= c.cred;
        p.trader = c;
        p.stats.hires++;
        this.log(`${p.name} seats ${c.name} at the desk (income ${this.m(c.liq)} · ${standing(c)} · ${this.rules.attrs ? 'Nerve' : 'Equanimity'} ${c.eq || 0})`);
        if (c.key === 'gato' && p.hazards.length && this.abilityOn(p)) {
          this.clearHazard(p, choice.hazard || p.hazards[0], p, `${U('gato')} knocks it off the table`);
        }
        break; }
      case 'grace': {
        if (c.key === 'rose') {
          const t = choice.target; if (!t) { p.liq += cost; p.hand.push(c); p.stats.plays--; return false; }
          this.log(`${p.name} offers THE ROSE to ${t.name}`);
          // THE ROSE IS A GIFT OF YOUR OWN (rules.roseGift, 2026-12-16; Michelle: "i had the rose in my portfolio, but that seems an odd item for an asset
          // to sell"; she chose "Give it to a rival with $50M of your own: if they accept, you light two candles"). Accepted, the giver pays the rival
          // roseGift ($M) and lights roseCandles; the Rose goes to the giver's discard pile, into nobody's portfolio. null: the Rose of before.
          // THE ROSE'S CANDLE (rules.roseLit, 2026-12-17; Michelle: "giving it lights one candle belonging to the giver and suspends attacks while
          // the candle is lit"). No money and no asking: the giver lights a candle, and the rival can play no Calamity on them until the giver's
          // candles go out (a prayer, or a Trader's vulnerability). 'mutual': neither can play one on the other.
          if (this.rules.roseLit) { p.discard.push(c); await this.lightCandle(p, 'the Rose'); t.truce = { with: p.idx, card: c, lit: true, giver: p.idx };
            if (this.rules.roseLit === 'mutual') p.truce = { with: t.idx, card: c, lit: true, giver: p.idx };
            this.log(`THE ROSE: a truce. ${t.name} ${this.rules.roseLit === 'mutual' ? 'and ' + p.name + ' cannot play a Calamity on each other' : 'cannot play a Calamity on ' + p.name} while ${p.name}'s candle burns`); }
          else if (await t.policy.acceptRose(this, t, p)) { const G = this.rules.roseGift;
            if (G) { this.spend(p, G / this.rules.rate); this.collect(t, G / this.rules.rate); p.discard.push(c); /* collect: a Liquidity Trap on the taker holds it, as any money they take */ this.log(`${t.name} accepts the Rose: ${p.name} gives $${G}M`); for (let k = 0; k < (this.rules.roseCandles || 1); k++) await this.lightCandle(p, 'the Rose, accepted');
              if (this.rules.roseTruce) { t.truce = { with: p.idx, card: c }; this.log(`THE ROSE: a truce. ${t.name} cannot play a Calamity on ${p.name} until the end of ${t.name}'s next turn`); } } // THE ROSE AS A TRUCE (rules.roseTruce, 2026-12-17)
            else { c.bornTurn = this.turnNo; t.invest.push(c); this.log(`${t.name} accepts the Rose`); await this.lightCandle(p, 'the Rose, accepted'); } }
          else { p.hand.push(c); p.roseRefused = this.turnNo; this.log(`${t.name} declines the Rose`); } // p.roseRefused: a bot does not offer it again for three rounds
          break; }
        if (c.key === 'fountain') { p.fountain = (p.fountain || 0) + 1; this.log(`${p.name} tosses a coin in THE FOUNTAIN — odds of Our Lady’s Favor rise to ${this.odds(p)}/${HAIL_DIE_SIDES}`); break; }
        // the card itself is the offering: it leaves the game for the shrine
        this.log(`${p.name} places ${c.name} at Our Lady’s shrine`);
        await this.lightCandle(p, c.name);
        if (c.key === 'cherub') await this.draw(p);
        if (c.visit) { // THE VISITOR: she arrives (draw two) or she departs (a card comes back from the discard pile)
          const back = p.discard.filter((x) => !(x.type === 'event' && !x.played));
          const pick = p.policy.visit ? await p.policy.visit(this, p, back) : null;
          if (pick && back.includes(pick)) { p.discard.splice(p.discard.lastIndexOf(pick), 1); if (pick.type === 'trader') { delete pick.credNow; delete pick.earned; } p.hand.push(pick); p.stats.departs = (p.stats.departs || 0) + 1; this.log(`THE VISITOR departs — and ${pick.name} is back in ${p.name}'s hand`); }
          else { p.stats.arrives = (p.stats.arrives || 0) + 1; const n = c.visit === true ? 2 : c.visit; this.log(`THE VISITOR arrives — ${p.name} draws ${n === 1 ? 'a card' : n + ' cards'}`); for (let k = 0; k < n; k++) await this.draw(p); } }
        if (c.abduct) { // THE VISITOR, a trial rule (unset on the design): a seated Trader goes back to its owner's hand, restored
          const seats = this.players.filter((q) => q.trader && (c.abduct === 'any' || (c.abduct === 'own' ? q === p : q !== p)));
          const who = seats.length && p.policy.abduct ? await p.policy.abduct(this, p, seats) : null;
          if (who && seats.includes(who)) { const t = who.trader; who.trader = null; delete t.credNow; delete t.earned; who.hand.push(t); p.stats.abducted = (p.stats.abducted || 0) + 1; if (who === p) p.stats.abductedOwn = (p.stats.abductedOwn || 0) + 1;
            this.log(`THE VISITOR — ${t.name} is taken up from ${who.name}'s desk, and set down in ${who === p ? 'their own' : who.name + "'s"} hand`); } }
        if (c.key === 'limpia' && p.hazards.length) this.clearHazard(p, choice.hazard || p.hazards[0], p, 'LA LIMPIA sweeps it away');
        if (c.key === 'anima') { const back = [...p.discard].reverse().find((x) => x.type === 'trader'); if (back) { p.discard.splice(p.discard.indexOf(back), 1); back.credNow = 1; if (p.trader) p.hand.push(back); else p.trader = back; this.log(`${U('anima')} — ${back.name} returns from purgatory to ${p.name}'s ${p.trader === back ? 'desk' : 'hand'}, in scandal`); } else if (!c.holds) this.log(`${U('anima')} — nobody to bring back`); }
        if (c.key === 'confession') { this.restoreStanding(p, 'THE CONFESSION absolves', true); const hell = p.hazards.find((h) => h.key === 'infierno'); if (hell) this.clearHazard(p, hell, p, 'THE CONFESSION absolves'); }
        if (c.box) { // THE OFFERING's box (2026-12-03, night): each rival pays its player $10M for every candle that player has lit, this one counted. A rival short of it puts in what they have.
          for (const t of this.rivals(p)) { const n = Math.min(c.box * p.deeds * this.rules.rate, t.cash); t.cash -= n; p.cash += n; p.stats.boxes = (p.stats.boxes || 0) + 1; p.stats.boxCash = (p.stats.boxCash || 0) + n; t.stats.boxPaid = (t.stats.boxPaid || 0) + n; c.boxPaid = n; c.boxFrom = t;
            c.hitLine = `${t.name} puts $${n}M in the box (${p.deeds === 1 ? 'one candle' : p.deeds + ' candles'})`; this.log(`${c.name}: ${c.hitLine}`); }
          this.checkWin(p); }
        if (c.holds) { // PURGATORY's second line (2026-12-03, night): one of a rival's Assets waits, and cannot be sold until the end of that rival's next turn
          const list = this.holdable(p); const want = choice.hold ? list.find((x) => x.a === choice.hold) : null;
          const got = want ? want.a : list.length ? (p.policy.holdPick ? ((await p.policy.holdPick(this, p, list)) || {}).a : list[0].a) : null; const on = list.find((x) => x.a === got);
          if (on) { on.a.waits = true; p.stats.holds = (p.stats.holds || 0) + 1; c.heldAsset = on.a; c.heldOf = on.q; c.hitLine = `${on.q.name}'s ${on.a.name} waits, and cannot be sold until the end of their next turn`; this.log(`${c.name}: ${c.hitLine}`); } }
        break; }
    }
    this.witness(p, c); // an apparition card played from the hand
    return true;
  }
  // ETHOS, trade only: a better price. Each point of the seated Trader's Ethos (and an earned halo, which is one more point)
  // adds ETHOS_UNIT $M to an Asset they sell while in good standing. A forced sale (Paper Hands) is not theirs, and pays none.
  ethosBonus(p) { const t = p.trader; if (this.rules.income || !t || !this.abilityOn(p) || !(t.credNow == null || t.credNow >= t.cred)) return 0;
    if (this.rules.liquidity) return t.earned ? ETHOS_UNIT : 0; /* LIQUIDITY (rules.liquidity): the attribute is the money you start with, not a better price. Only an earned halo still adds to a sale. */
    return ((t.ethos || 0) + (t.earned ? 1 : 0) + this.sip(p, 'ethos')) * (this.rules.ethosSale ?? ETHOS_UNIT); }
  async sell(p, a, wantPros) {
    const held = p.invest.includes(a), bonus = this.ethosBonus(p), cash0 = p.cash; const ok = await this.sellAsset(p, a, wantPros);
    if (held && !p.invest.includes(a) && bonus) { this.collect(p, bonus / this.rules.rate); p.stats.ethosPaid = (p.stats.ethosPaid || 0) + bonus; this.log(`${p.trader.name}'s good name: ${p.name} collects $${bonus}M more on the sale`); }
    // HAMMER, SHOOTING STAR (pattern.does 'mine', 'theirs'): what they promised this player's next sale. A Star takes no more than the sale paid.
    if (held && !p.invest.includes(a) && p.saleMods && p.saleMods.length) for (const x of p.saleMods.splice(0)) { const m = x.m > 0 ? x.m : -Math.min(-x.m, Math.max(0, p.cash - cash0)); p.cash += m; this.log(`${x.name.toUpperCase()}: ${p.name}'s sale pays $${Math.abs(m)}M ${m > 0 ? 'more' : 'less'}`); }
    if (held && !p.invest.includes(a) && p.wheelNext) { const m = p.wheelNext; p.wheelNext = 0; p.cash = Math.max(0, p.cash + m); this.log(`THE WHEEL: ${p.name}'s sale ${m > 0 ? 'pays' : 'loses'} $${Math.abs(m)}M ${m > 0 ? 'more' : ''}`.trim()); } // THE WHEEL's bull, rising bars or bear (WHEEL)
    if (held && !p.invest.includes(a) && p.drink && p.drink.m) { const d = p.drink; p.drink = null; this.collect(p, d.m / this.rules.rate); p.stats.drinks = (p.stats.drinks || 0) + 1; p.stats.drinkM = (p.stats.drinkM || 0) + d.m; this.log(`${p.name} drinks the ${DRINK_NAMES[d.k] || d.k}: $${d.m}M more on the sale`); } // THE VENDING MACHINE: the drink on the desk
    return ok;
  }
  async sellAsset(p, a, wantPros) {
    if (this.hasHaz(p, 'rug')) return false; if (a.bornTurn === this.turnNo && !this.quick(p, a)) return false; if (this.isCold(p, a)) return false; if (a.bullOnly && !this.bullMarket()) return false; // FINE ART: a bull market only
    const base = this.prosOf(a), diamond = this.diamondOf(a);
    // THE OFFER (trial, rules.sellRoll.offer): the die is the market's offer for this Asset, this turn. The seller sees the price and
    // takes it, or holds: the Asset stays, and the turn's sale is spent. `twice`: a Trader with that much Logos rolls two and keeps the better.
    if (wantPros && !a.gamble && this.rules.sellRoll && this.rules.sellRoll.offer) { const T = this.rules.sellRoll, one = () => { const r = a._full ? Math.max(4, this.roll()) : this.roll(); /* her Favor: never under its price */ let dice = T.flat ? T.flat[r - 1] : Math.round((T.mult[r - 1] - 1) * base / 5) * 5; const sl = p.artifacts.find((x) => x.stop); let stopped = false; if (sl && dice < -sl.stop) { dice = -sl.stop; stopped = true; p.stats.stops = (p.stats.stops || 0) + 1; } /* STOP LOSS */ return { r, dice, stopped }; };
      let o = one(); if ((T.twice && this.logos(p) >= T.twice) || (this.buff('catedral') && p.artifacts.some((a) => a.key === 'catedral'))) { const o2 = one(), pair = [o.r, o2.r]; if (o2.dice > o.dice) o = o2; o = { ...o, pair }; } // THE CHART CATHEDRAL: two offers, the better stands
      const quote = (x) => ({ ...x, price: Math.max(0, base + this.saleBonusFor(p, a) + x.dice), par: base + this.saleBonusFor(p, a) }); p.stats.offers = (p.stats.offers || 0) + 1;
      // LIMIT ORDER (as a sell limit works, 2026-12-01; it was a second roll for an afternoon): when the offer is under the Asset's
      // price, its holder may discard it and the sale fills at the price: the die is ignored. No taking or holding: it is sold.
      if (this.rules.nerveOffer && p.trader && !p.trader.disgraced && o.r < (p.trader.eq || 0) + this.sip(p, 'pathos')) { const o2 = one(); p.stats.probRolls = (p.stats.probRolls || 0) + 1; p.stats.probGain = (p.stats.probGain || 0) + o2.dice - o.dice; o = { ...o2, again: o.r }; } // NERVE HOLDS OUT (trial, rules.nerveOffer): an offer die showing less than your Nerve is rolled again
      if (this.rules.trait3 === 'prob' && p.trader && !p.trader.disgraced && o.r < this.third(p)) { const o2 = one(); p.stats.probRolls = (p.stats.probRolls || 0) + 1; p.stats.probGain = (p.stats.probGain || 0) + o2.dice - o.dice; o = { ...o2, again: o.r }; } // PROBABILITY: a low die is rolled again
      if (this.rules.inflOffer && this.rules.traits && p.trader && !p.trader.disgraced) { const t = this.roll(); p.stats.talkRolls = (p.stats.talkRolls || 0) + 1; if (t <= this.third(p)) { o = { ...o, dice: o.dice + this.rules.inflOffer, talk: t }; p.stats.talks = (p.stats.talks || 0) + 1; this.log(`${p.name} talks ${a.name} up (Influence, a ${t}): the offer is $${this.rules.inflOffer}M better`); } } // TALK IT UP (built 2026-12-01 night; rules.inflOffer, $M): on a d8 roll of your Influence or lower the market's offer is that much better
      // A MIRACLE FOR A POOR OFFER (trial, rules.offerMiracle, 2026-12-18): the market's offer is a die too; a Miracle may roll it again.
      if (this.rules.offerMiracle && !a._full && o.dice < 0 && await this.miracle(p, { kind: 'offer', name: a.name, roll: o.r, dice: o.dice, price: quote(o).price, par: quote(o).par })) { const o2 = one(); p.stats.offerMiracles = (p.stats.offerMiracles || 0) + 1; o = { ...o2, again: o.r }; }
      const lim = o.dice < 0 && p.hand.find((x) => x.limit); let filled = false; if (lim && p.policy.useLimit && await p.policy.useLimit(this, p, a, quote(o))) { p.hand.splice(p.hand.indexOf(lim), 1); p.discard.push(lim); p.stats.limits = (p.stats.limits || 0) + 1; const over = this.rules.limitBonus || 0; /* A LIMIT ORDER FILLS OVER THE PRICE (rules.limitBonus, in $M) */ p.stats.limitGain = (p.stats.limitGain || 0) - o.dice + over; this.log(`${p.name} plays LIMIT ORDER on ${a.name}: the die showed ${o.r}, and the sale fills at ${over ? '$' + over + 'M over its price' : 'its price all the same'}`); o = { r: o.r, dice: over, limit: true }; filled = true; }
      const price = quote(o).price;
      if (!filled && !a._full && p.policy.takeOffer && !(await p.policy.takeOffer(this, p, a, quote(o)))) { p.stats.offersHeld = (p.stats.offersHeld || 0) + 1; a.heldTurn = this.turnNo; this.log(`${p.name} is offered $${price}M for ${a.name} (the die shows ${o.r}) and keeps it${this.sameTurnWhy(p, a)}`); return false; }
      a.offer = o; }
    p.invest.splice(p.invest.indexOf(a), 1); p.stats.sells++; a.soldAt = { turn: this.turnNo, bull: this.bullMarket() }; // The Short reads how it was sold
    // SAINT'S SKULL: its holder takes a cut of each sale (`cut`, in old coins); of a rival's only, or of their own too (`cutAll`).
    for (const q of this.players) { const sk = q.artifacts.find((x) => x.key === 'skull'); if (sk && (q !== p || sk.cutAll)) { const n = sk.cut ?? 1; this.collect(q, n); q.stats.skullCut = (q.stats.skullCut || 0) + n * this.rules.rate; this.log(`${q.name} holds the SAINT’S SKULL: +${this.m(n)} from ${q === p ? 'their own' : p.name + "'s"} sale`); } }
    if (wantPros && a.gamble) {
      let roll = this.roll(); p.stats.sellPros++;
      const need = this.gambleNeed(p, a), rolls = [roll], cash0 = p.cash, prize = Math.max(0, a.pros + this.saleBonusFor(p, a) + diamond);
      // THE ROLL IS SHOWN (2026-12-21; Michelle: "When i rolled to sell the racehorse, nothing appears to happen other than my cash total change. There's no visible die roll or announcement of results"): hooks.onGamble, once the money has moved, with every roll, what was needed and what it paid
      const shown = async (won) => { await this.hooks?.onGamble?.(p, { key: a.key, name: a.name, rolls, need, won, prize, bust: a.bust || 0, paid: p.cash - cash0 }); };
      if (roll < need && await this.miracle(p, { kind: 'gamble', name: a.name, roll })) { roll = this.roll(); rolls.push(roll); }
      if (roll >= need) { const ok = this.bank(p, Math.max(0, a.pros + this.saleBonusFor(p, a) + diamond), `${a.name} — the die shows ${roll}: IT ${a.gambleOn ? 'GUSHES' : 'MOONS'}${this.saleLabel()}${this.hypeBonus(p, a) > 0 ? ' — THE SPECTACLE: double its target' : ''}`); if (!ok) { p.invest.push(a); p.stats.sells--; p.stats.sellPros--; return false; } await shown(true); }
      else if (a.bust) { p.discard.push(a); this.bank(p, a.bust, `${a.name} — the die shows ${roll}: it runs dry`); await shown(false); }
      else { p.discard.push(a); this.log(`${p.name} sells ${a.name}… the die shows ${roll}: it goes to zero`); await shown(false); }
      this.recycle(p, a); await this.mapDraw(p);
      return true;
    }
    // THE SALE DIE (trial, rules.sellRoll; off): every ordinary sale rolls the d8. `flat`: $M added for each face; `mult`: the
    // price is multiplied (rounded to $5M). The gamble cards keep their own roll.
    let dice = 0; if (wantPros && this.rules.sellRoll) { const T = this.rules.sellRoll, r = a.offer ? a.offer.r : this.roll(); dice = a.offer ? a.offer.dice : T.flat ? T.flat[r - 1] : Math.round((T.mult[r - 1] - 1) * base / 5) * 5; a.offer = null; dice = Math.max(dice, -(base + this.saleBonusFor(p, a))); p.stats.sellLuck = (p.stats.sellLuck || 0) + dice; p.stats.sellRolls = (p.stats.sellRolls || 0) + 1; p.stats.sellSwing = (p.stats.sellSwing || 0) + Math.abs(dice); this.log(`${p.name} rolls ${r} on the sale of ${a.name}: ${dice >= 0 ? '+' : '-'}$${Math.abs(dice)}M${this.sameTurnWhy(p, a)}`); }
    if (wantPros) { const bonus = this.saleBonusFor(p, a) + dice; const ok = this.bank(p, Math.max(0, base + bonus), a.name + (a.bloom && base === a.bloom ? ' IN BLOOM' : '') + this.saleLabel() + (this.hypeBonus(p, a) > 0 ? ' — THE SPECTACLE: double its target' : ''), true, !!a.bearProof); if (!ok) { p.invest.push(a); p.stats.sells--; return false; } p.stats.sellPros++; /* banked */ }
    else { this.collect(p, a.cash); p.discard.push(a); p.stats.sellCash++; this.log(`${p.name} sells ${a.name} for ${this.m(a.cash)}`); }
    this.recycle(p, a); await this.mapDraw(p);
    return true;
  }
  // ── THE VENDING MACHINE (rules.bar; DRINKS): a can on the desk ──
  drinkName(p, k) { return p.trader && p.trader.key === 'bot' ? DRINKS[k].boost : DRINKS[k].name; }
  canLeft(p) { return PICK_ONE && p.candleBought ? 0 : CAN_STOCK - Object.values(p.cansHad || {}).reduce((a, b) => a + b, 0); } // one can a game, whatever the flavour
  canTake(p, k) { return !!this.rules.bar && !this.rules.slot && !!DRINKS[k] && this.active === p && !this.over && !p.can && this.canLeft(p, k) > 0; }
  canTreat(p, q, k) { return CAN_TREAT && !!this.rules.bar && !!DRINKS[k] && this.active === p && !this.over && q !== p && !q.can && this.canLeft(p, k) > 0; }
  canCovers(k, c) { return !!DRINKS[k]; } // any can stops any Calamity
  async takeCan(p, k) { if (!this.canTake(p, k)) return false; (p.cansHad ||= {})[k] = (p.cansHad[k] || 0) + 1; p.can = k; p.stats.cans = (p.stats.cans || 0) + 1;
    this.log(`${p.name} ${p.trader && p.trader.key === 'bot' ? 'takes a charge from the charging station' : 'takes a can from the vending machine'}`); return true; }
  async treat(p, q, k) { if (!this.canTreat(p, q, k)) return false; p.stats.treatOffers = (p.stats.treatOffers || 0) + 1;
    this.log(`${p.name} offers to buy ${q.name} a drink`);
    if (q.policy.acceptCan && !(await q.policy.acceptCan(this, q, k, p))) { this.log(`${q.name} says no thanks`); return true; }
    (p.cansHad ||= {})[k] = (p.cansHad[k] || 0) + 1; q.can = k; q.canFrom = p.idx; p.stats.treats = (p.stats.treats || 0) + 1; this.log(`${q.name} takes it`); await this.earnHalo(p, 'drink'); return true; }
  // A Calamity is about to land on t (the Sacred Heart and the Pathos roll have had their chance): the can opens by itself. No prompt.
  async canStops(t, c, by) { const k = t.can; if (!k || !this.rules.bar || !this.canCovers(k, c)) return false;
    this.openCan(t, k); this.log(`${t.name} opens ${this.aCan(t, k)}: ${c.name} fails. ${c.name} went to ${by.policy.human ? 'your' : by.name + "’s"} discard pile.`); return true; }
  async canHolds(t, why) { const k = t.can; if (true) return false; /* retired with the one-can machine: no can stops a strike */ if (k !== 'energy' || !this.rules.bar || !t.trader || t.trader.disgraced) return false;
    if (t.policy.openCan && !(await t.policy.openCan(this, t, k, { why }))) return false;
    this.openCan(t, k); this.log(`${t.name} opens ${this.aCan(t, k)}: ${t.trader.name} keeps their standing (${why})`); return true; }
  aCan(t, k) { const n = this.drinkName(t, k); return (/^(?:[AEIOU]|RL80)/.test(n) ? 'an ' : 'a ') + n; }
  openCan(t, k) { t.can = null; delete t.canFrom; (t.cansOpened ||= []).push(k); t.stats.cansOpened = (t.stats.cansOpened || 0) + 1; }
  // THE CANDLE on the machine's shelf: one a game, lit at once. The Octobot's bought candle burns without a prayer.
  canCandle(p) { return !!this.rules.bar && !this.rules.slot && this.active === p && !this.over && !p.candleBought && p.deeds < 3 && !(PICK_ONE && Object.keys(p.cansHad || {}).length); }
  async buyCandle(p) { if (!this.canCandle(p)) return false; p.candleBought = true; p.stats.candlesBought = (p.stats.candlesBought || 0) + 1;
    this.log(`${p.name} buys a candle from the vending machine`);
    if (!this.soulless(p)) return this.lightCandle(p, 'bought from the vending machine');
    p.deeds += 1; p.stats.candles++; this.restoreStanding(p, 'the candle it bought'); this.log(`🕯 ${p.name}’s bought candle burns → ${p.deeds} of 3`); return true; }
  // THE SLOT MACHINE (rules.slot): once a turn, for the stake, no action. See SLOT, above. With a purse (rules.purse) a go also takes a coin from it.
  sip(p, attr) { const d = p && p.drink; return ((p && p.sips && p.sips[attr]) || 0) + (d && d.attr === attr && this.turnNo <= d.exp ? d.n : 0); } // p.sips: `stack`, drinks that are drunk for good
  pullCost(pick) { const s = this.rules.slot; return (s.price && s.price[pick]) ?? s.stake; }
  coinsLeft(p) { return this.rules.purse == null ? Infinity : (p.purse ?? this.rules.purse); } // LOOSE CHANGE: the coins p still has for the machine (no purse: no limit)
  canPull(p, pick) { const s = this.rules.slot; return !!this.rules.bar && !!s && this.active === p && !this.over && p.pulledTurn !== this.turnNo && this.coinsLeft(p) > 0 && p.liq >= (pick ? this.pullCost(pick) : Math.min(s.stake, ...Object.values(s.price || {}))) && !(s.once && (pick ? this.drinkHeld(p, pick) : Object.keys(s.once).every((k) => this.drinkHeld(p, k)))); }
  // DRINKS THAT WORK ONCE: is this one still on p's desk, unused? (The machine does not sell it again until it is.)
  drinkHeld(p, k) { if (this.rules.slot && this.rules.slot.once && typeof this.rules.slot.once[k] === 'string') return false; /* TWO DRINKS: they work at once, nothing waits on the desk */ return k === 'coffee' ? !!p.peek : k === 'liquid80' ? !!p.tea : k === 'energy' ? !!(p.drink && p.drink.m) : false; }
  async pull(p, pick) { const s = this.rules.slot; if (s && s.drinks && !s.drinks[pick]) pick = p.policy && p.policy.picks ? p.policy.picks(this, p) : s.botPick || 'energy';
    if (!this.canPull(p, pick)) return false; const st = p.stats, stake = this.pullCost(pick), purse = this.rules.purse != null; p.liq -= stake; if (purse) p.purse = this.coinsLeft(p) - 1; p.pulledTurn = this.turnNo; st.pulls = (st.pulls || 0) + 1;
    const raw = this.roll(), roll = Math.min(this.rules.die, raw + (s.lucky ? this.lucky(p) : 0)); let out = s.table[Math.min(s.table.length, roll) - 1];
    if (out === 'pick') out = pick; else if (out === 'other') { const rest = Object.keys(s.drinks).filter((k) => k !== pick); out = rest[Math.floor(this.rng() * rest.length)]; }
    if ((out === 'beer' && p.can) || (out === 'candle' && p.deeds >= 3)) out = 'refund'; // nowhere to put it: the coins come back
    const who = `${p.name} puts ${stake ? this.m(stake) : 'a coin'} in the vending machine${pick ? ' and presses ' + (DRINK_NAMES[pick] || pick) : ''}`; let net = -stake;
    const dm = s.drinks && s.drinks[out]; let kept = true;
    if (dm && s.once) { const name = DRINK_NAMES[out] || out; st['one_' + out] = (st['one_' + out] || 0) + 1; // DRINKS THAT WORK ONCE (SLOT_ONCE)
      if (out === 'coffee' && s.once.coffee === 'draw') { await this.draw(p); st.coffeeDraws = (st.coffeeDraws || 0) + 1; p.tip = this.fates ? (this.rules.coffeeLasts || 1) : 0; this.log(`${who}. ${name} drops: ${p.name} draws a card${p.tip ? ', and reads next round’s Market Report' : ''}.`);
        // COFFEE YOU CAN ACT ON (trial, rules.coffeeBury, 2026-12-19; Michelle: the Coffee "doesn't seem actionable compared to the energy drink"): having read
        // the next Market Report, the drinker may put it at the bottom of the Market deck, and the one after it is next (and read too).
        if (this.rules.coffeeBury && p.tip) p._buryAsk = true; } // asked once the machine's window is shut (below, after onPull) // THE COFFEE PEEK (2026-12-15): it wakes you up; the next report is yours alone to read until it is turned (p.tip, cleared in flipFate) // TWO DRINKS (SLOT_TWO)
      else if (out === 'energy' && s.once.energy === 'action') { p.extraActions = (p.extraActions || 0) + 1; (p.extraWhy ||= []).push('RL80 Energy'); st.energyActions = (st.energyActions || 0) + 1; this.log(`${who}. ${name} drops: one more action this turn.`); }
      else if (out === 'coffee') { p.peek = s.once.coffee; this.log(`${who}. ${name} drops: ${p.name} looks at ${s.once.coffee} cards on the next draw and keeps one.`); }
      else if (out === 'liquid80') { p.tea = true; this.log(`${who}. ${name} drops: the next Calamity played on ${p.name} fails on a roll of ${s.once.liquid80} or higher.`); }
      else { p.drink = { k: out, m: s.once.energy }; this.log(`${who}. ${name} drops: ${p.name}'s next Asset sale pays $${s.once.energy}M more.`); } }
    else if (dm && s.attr && this.rules.liquidity && !this.rules.trait3 && s.attr[out] === 'ethos') { const r = this.roll(), got = this.collect(p, r) ? r : 0; net += got; p.cashDrink = { r, m: r * this.rules.rate }; st.sip_cash = (st.sip_cash || 0) + 1; st.sipCashM = (st.sipCashM || 0) + r * this.rules.rate; this.log(`${who}. ${DRINK_NAMES[out] || out} drops: a cash infusion. The die shows ${r}: ${this.m(r)}.`); } // LIQUID80 IS CASH (2026-12-01): d8 x $10M, at once
    else if (dm && s.attr && s.stack && ((p.sips || {})[s.attr[out]] || 0) >= s.stack) { kept = false; this.log(`${who}. ${DRINK_NAMES[out] || out} drops, but ${p.name} has had all the ${ATTR_WORD[s.attr[out]] || s.attr[out]} the machine can give.`); }
    else if (dm && s.attr) { if (s.drinkCash) { net += this.collect(p, s.drinkCash) ? s.drinkCash : 0; } /* a drink also pays (trial knob: coins) */ if (s.stack) { (p.sips ||= {})[s.attr[out]] = Math.min(s.stack, (p.sips[s.attr[out]] || 0) + s.boost); p.drink = { k: out, attr: s.attr[out], n: 0, exp: this.turnNo }; } else p.drink = { k: out, attr: s.attr[out], n: s.boost, exp: this.turnNo + s.lasts }; st['sip_' + s.attr[out]] = (st['sip_' + s.attr[out]] || 0) + 1; this.log(`${who}. ${DRINK_NAMES[out] || out} drops: ${ATTR_WORD[s.attr[out]] || s.attr[out]} +${s.boost}${s.stack ? ' for the rest of the game' : ` until the end of ${p.name}'s next turn`}.`); }
    else if (dm) { const name = DRINK_NAMES[out] || out; if (dm > ((p.drink || {}).m || 0)) { p.drink = { k: out, m: dm }; this.log(`${who}. ${name} drops: ${p.name}'s next Asset sale pays $${dm}M more.`); }
      else { kept = false; this.log(`${who}. ${name} drops, but there is something stronger on the desk: it rolls away.`); } }
    else if (out === 'eat') this.log(`${who}. It rattles, and nothing comes out.`);
    else if (out === 'refund') { p.liq += stake; if (purse) p.purse += 1; net = 0; this.log(`${who}. The coins drop straight back into the tray.`); }
    else if (out === 'coffee') { p.tip = this.rules.coffeeLasts || 1; this.log(`${who}. A coffee drops: ${p.name} reads the next Market Report.`); }
    else if (out === 'energy') { p.extraActions = (p.extraActions || 0) + 1; (p.extraWhy ||= []).push('RL80 Energy'); this.log(`${who}. An RL80 Energy drops: one more action this turn.`); }
    else if (out === 'beer') { p.can = 'alcohol'; this.log(`${who}. A beer drops: it stops the next Calamity played on ${p.name}.`); }
    else if (out === 'candle') { this.log(`${who}. A votive candle drops.`);
      if (!this.soulless(p)) await this.lightCandle(p, 'from the vending machine'); else { p.deeds += 1; st.candles++; this.restoreStanding(p, 'the candle from the machine'); this.log(`🕯 ${p.name}’s candle burns → ${p.deeds} of 3`); } }
    else if (out === 'jackpot') { net += this.collect(p, s.jackpot) ? s.jackpot : 0; this.log(`${who}. JACKPOT: ${this.m(s.jackpot)}${purse ? '' : ' in coins'} pours out.`); } // with a purse a coin is a token, so the money is not called coins
    st['pull_' + out] = (st['pull_' + out] || 0) + 1; st.pullNet = (st.pullNet || 0) + net * this.rules.rate; p.lastPull = { roll, raw, out, kept, pick, m: dm || 0, n: st.pulls, cash: p.cashDrink && dm && s.attr && this.rules.liquidity && !this.rules.trait3 && s.attr[out] === 'ethos' ? p.cashDrink : null, attr: (dm && s.attr && s.attr[out]) || null, sips: dm && s.attr ? ((p.sips || {})[s.attr[out]] || 0) : 0 };
    await this.hooks?.onPull?.(p, p.lastPull);
    if (p._buryAsk) { p._buryAsk = false; if (this.fates.length > 1 && p.policy.buryFate && await p.policy.buryFate(this, p, this.fates[0])) { const c = this.fates.shift(); this.fates.push(c); st.fateBuried = (st.fateBuried || 0) + 1; this.log(`${p.name} puts ${c.name} at the bottom of the Market deck: ${this.fates[0].name} is next`); } }
    return true; } // the table holds the game here until the player has seen what dropped
  async barStep() {} // the bar's drink step (until 2026-11-27): a can is an action now, taken in the turn itself
  // ── TRADING WITH THE RIVAL (rules.trade) ──
  // What an Asset would fetch for q if q held it and sold it, in $M: its price, q's companion and set bonuses, q's Ethos, a gamble at q's odds.
  assetWorth(q, a) {
    let base = a.bornTurn != null && (a.ripe || a.swing || a.grow) ? this.baseProsOf(a) : a.gem ? (q.deeds >= 3 ? a.gem : a.pros) : a.perp ? a.pros * 2 : a.ripe ? 100 : a.swing ? (a.pros + a.swing) / 2 : a.pros;
    if (a.bullOnly) base *= 0.6;
    const c = this.comp(q, a.key);
    if (a.gamble) { const need = (a.gambleOn || 5) + this.d8() - this.lucky(q) - (c && c.kind === 'gamble' ? c.n : 0) - this.atVenue(q, a); const P = Math.max(0, Math.min(1, (this.rules.die + 1 - need) / this.rules.die)); base = Math.max(a.cash * this.rules.rate, P * a.pros + (1 - P) * (a.bust || 0)); }
    return base + (c && c.kind === 'sale' ? c.amount : 0) + (c && c.kind !== 'sale' && c.kind !== 'gamble' ? 25 : 0) + (a.set && q.invest.some((x) => x !== a && x.set === a.set) ? SET_BONUS : 0) + this.ethosBonus(q) + (a.income ? a.income * this.rules.rate * 2 : 0);
  }
  // What a card is worth to q, in $M: `held` in the portfolio (what it would sell for), or in the hand (less what it costs q to play).
  tradeWorth(q, c, held) {
    const R = this.rules.rate, k = this.comp(q, c.key);
    if (c.type === 'asset') { const w = this.assetWorth(q, c); return held ? w : Math.max(0, w - this.costOf(q, c) * R); }
    if (c.short) return Math.max(0, 0.5 * (c.short + ((k || {}).more || 0)) * R - this.costOf(q, c) * R);
    return this.giftValue(q, c) + (k ? 25 : 0);
  }
  tradeable(p) { return [...this.hot(p).map((c) => ({ c, held: true })), ...p.hand.map((c) => ({ c, held: false }))]; }
  canOffer(p) { return !!this.rules.trade && p.offeredTurn !== this.turnNo && this.rivals(p).length > 0; }
  // The offer: true if the rival bought it, false if they refused or could not pay, null if no offer could be made.
  async offerSale(p, c, price) {
    const r = this.rivals(p)[0], held = p.invest.includes(c); if (!this.canOffer(p) || !r || !(held ? !this.isCold(p, c) : p.hand.includes(c)) || !(price >= 0)) return null;
    p.offeredTurn = this.turnNo; p.stats.offersMade = (p.stats.offersMade || 0) + 1; const seen = p.policy.human || r.policy.human || held ? c.name : 'a card';
    if (r.cash < price) { this.log(`${p.name} offers ${seen} to ${r.name} for $${price}M — they cannot pay it`); return false; }
    if (!(r.policy.acceptTrade && await r.policy.acceptTrade(this, r, p, c, price, held))) { this.log(`${p.name} offers ${seen} to ${r.name} for $${price}M — declined`); return false; }
    r.cash -= price; p.cash += price;
    if (held) { p.invest.splice(p.invest.indexOf(c), 1); delete c.cold; r.invest.push(c); } else { p.hand.splice(p.hand.indexOf(c), 1); if (c.type === 'trader') { delete c.credNow; delete c.earned; } r.hand.push(c); }
    p.stats.tradesSold = (p.stats.tradesSold || 0) + 1; p.stats.tradeMoney = (p.stats.tradeMoney || 0) + price; this.log(`${p.name} sells ${c.name} to ${r.name} for $${price}M`);
    this.settleShorts(); return true; // a sale to the rival is a way of leaving the portfolio: a Short on it pays
  }
  async tradeStep(p) { if (!this.canOffer(p) || !p.policy.proposeTrade) return; const o = await p.policy.proposeTrade(this, p); if (o && o.c) await this.offerSale(p, o.c, o.price); }
  // A SOLD ASSET goes to its seller's discard pile (rules.recycle), so the Assets never run out.
  recycle(p, a) { if (this.rules.recycle && !this.players.some((q) => q.invest.includes(a) || q.discard.includes(a))) { delete a.cold; p.discard.push(a); } }
  // THE SHORT. What can be shorted: a rival's Asset that is not in cold storage and has no Short on it yet.
  shortable(p) { return this.rivals(p).flatMap((q) => this.hot(q).filter((a) => a.shortBy == null).map((a) => ({ q, a }))); }
  // A Short is settled when its Asset is no longer in that rival's portfolio, however it left: it pays `short` coins, unless the
  // rival sold it in a round when the market adds to sale prices (a bull Fate, The God Candle). Called after every action, after
  // each Fate, after the start-of-turn effects, and before the win is read.
  settleShorts() {
    for (const p of this.players) for (const c of [...(p.shorts || [])]) { const q = c.onPlayer, a = c.on; if (q.invest.includes(a)) continue;
      p.shorts.splice(p.shorts.indexOf(c), 1); p.discard.push(c); delete a.shortBy; delete c.on; delete c.onPlayer;
      if (a.soldAt && a.soldAt.turn === this.turnNo && a.soldAt.bull) { p.stats.shortsLost = (p.stats.shortsLost || 0) + 1; this.log(`${q.name} sold ${a.name} in a bull market: ${p.name}'s ${c.name} is lost`); }
      else { const n = c.pays ?? c.short; this.collect(p, n); p.stats.shortsPaid = (p.stats.shortsPaid || 0) + 1; this.log(`${c.name.toUpperCase()} pays: ${a.name} has left ${q.name}'s portfolio, and ${p.name} collects ${this.m(n)}`); } }
  }
  async mapDraw(p) { if (p.artifacts.some((a) => a.key === 'map')) { await this.draw(p); this.log(`${p.name} follows ${U('map')} and draws a card`); } }
  payClear(p, h) { if (!this.spend(p, 3)) return false; this.clearHazard(p, h, p, `${p.name} pays 3`); return true; }
  // The Dashboard Mary: when a die fails you, she may be spent for one more
  // roll. The policy decides (a human is asked); returns true when she was spent.
  // APPARITIONS AND MIRACLES (2026-11-20). Whoever reveals a card with Our Lady's image witnesses an apparition
  // and takes a Miracle, three at most. A Miracle is spent to roll one of your own dice again.
  witness(p, c, fromReport = false) {
    if (!c.apparition || this.rules.miracles === false) return;
    if (p.trader && p.trader.unseen && this.abilityUp(p)) { this.log(`Our Lady appears, and ${p.trader.name} sees nothing`); /* "has no soul:" until 2026-12-19: the card's ability name says it */ return; } // NO SOUL (trial, 2026-12-17): no apparition reaches The Octobot (trader.unseen)
    p.stats.witnessed = (p.stats.witnessed || 0) + 1;
    // THE APPARITION'S GIFT (rules.apparitionGift; 'action+miracle' since 2026-11-22): one more main action, taken on the
    // witness's own turn (this one, or their next if the card was revealed on a rival's), and a Miracle as before.
    // The other settings were tried in 8,000 games each and are kept for trials: 'turn' (another whole turn: whoever
    // saw more apparitions won 67%), 'action' alone, '' (the Miracle alone), and either with '+miracle'.
    const gift = this.rules.apparitionGift || '';
    if (gift.startsWith('turn')) { p.extraTurns = (p.extraTurns || 0) + 1; p.stats.extraTurns = (p.stats.extraTurns || 0) + 1; this.log(`✦ ${p.name} witnesses an apparition (${c.name}): ANOTHER TURN`); }
    if (gift.startsWith('action')) { p.extraActions = (p.extraActions || 0) + 1; (p.extraWhy ||= []).push('an apparition'); p.stats.extraActions = (p.stats.extraActions || 0) + 1; this.log(`✦ ${p.name} witnesses an apparition (${c.name}): ONE MORE ACTION`); }
    if (gift && !gift.endsWith('+miracle')) return;
    // NO MIRACLE FROM A MARKET REPORT (trial, rules.reportMiracle === false, 2026-12-18): Our Lady on a Market Report still gives everyone the
    // extra action, but a Miracle comes only from an apparition its witness played from their own hand.
    if (fromReport && this.rules.reportMiracle === false) { this.log(`✦ ${p.name} witnesses ${c.name} on the Market Report`); this.hooks?.onReportWitness?.(p, c); return; }
    if (p.miracles >= MIRACLE_MAX) { this.log(`✦ ${p.name} witnesses an apparition (${c.name}) and already holds ${MIRACLE_MAX} Miracles`); p.stats.miracleCapped = (p.stats.miracleCapped || 0) + 1; this.hooks?.onMiracleFull?.(p, c); return; }
    p.miracles++; this.log(`✦ ${p.name} witnesses an apparition (${c.name}): a MIRACLE, ${p.miracles} held`); this.hooks?.onMiracle?.(p, c);
  }
  async miracle(p, w) {
    if (!(p.miracles > 0) || !p.policy.useMiracle || !(await p.policy.useMiracle(this, p, w))) return false;
    p.miracles--; p.stats.miraclesSpent = (p.stats.miraclesSpent || 0) + 1;
    this.log(w.kind === 'offer' ? `the market offers $${w.price}M for ${w.name} — ${p.name} spends a MIRACLE: the market is asked again` : `${w.kind === 'hail' ? 'Our Lady’s Favor' : w.name} shows ${w.roll} — ${p.name} spends a MIRACLE: roll again`); return true;
  }
  hailPay(p) { if (this.rules.favor === 'rescue') return 0; const k = this.rules.rekindle; return k && (p.prayers || 0) > 0 ? k.later : 200; } // what the next prayer would pay
  // THE LAST PRAYER (RULES.lastPrayer): who leads, by how much, and whether p may pray it now.
  lastLead(p) { const top = this.rivals(p).sort((x, y) => this.netWorth(y) - this.netWorth(x))[0]; return top ? { top, gap: this.netWorth(top) - this.netWorth(p) } : null; }
  lastPrayerPay(p) { const L = this.lastLead(p); return L ? L.gap + this.rules.lastPrayer.plus : 0; }
  canLastPrayer(p) { const R = this.rules.lastPrayer, L = R && !p.lastPrayed && this.lastLead(p); return !!L && this.netWorth(L.top) >= this.winAt && L.gap > 0; }
  async lastPrayer(p) { const R = this.rules.lastPrayer, L = this.lastLead(p), pay = L.gap + R.plus; p.lastPrayed = true; p.stats.lastPrayer = (p.stats.lastPrayer || 0) + 1;
    const roll = 1 + Math.floor((this.dice || this.rng)() * HAIL_DIE_SIDES), ok = roll > HAIL_DIE_SIDES - R.faces;
    this.log(`✝ ${p.name} throws the HAIL MARY for $${pay}M (${L.top.name} holds $${this.netWorth(L.top)}M)… the die shows ${roll}: ${ok ? 'it LANDS' : 'it falls short'}`);
    if (ok) { for (const h of [...p.hazards]) this.clearHazard(p, h, p, 'grace'); p.stats.lastPrayerWon = (p.stats.lastPrayerWon || 0) + 1; p.cash += pay; }
    if (this.rules.rekindle) { p.deeds = 0; p.fountain = 0; this.endTruces(p); }
    await this.hooks?.onLastPrayer?.(p, { roll, ok, pay, faces: R.faces, top: L.top });
    return ok; }
  isSpec(a) { return a.risk === 'speculative'; }
  shortsOn(p) { return this.players.flatMap((q) => q === p ? [] : (q.shorts || []).filter((c) => c.onPlayer === p).map((c) => ({ q, c }))); } // the Shorts held against p's Assets
  favorNeed(p) { return p.hazards.length > 0 || p.invest.some((a) => this.isSpec(a) && !this.isCold(p, a)) || (this.rules.favorShorts && this.shortsOn(p).length > 0); } // what she helps with (rules.favor 'rescue')
  canHail(p) { if (this.rules.favor === 'rescue' && !this.favorNeed(p)) return false; const k = this.rules.rekindle; return !p.hailUsed && !this.hasHaz(p, 'infierno') && !(k && (p.prayers || 0) > 0 && p.deeds < k.need); }
  async hailMary(p) {
    const pay = this.hailPay(p); p.prayers = (p.prayers || 0) + 1;
    p.hailUsed = true; p.stats.hail++; const winningFaces = this.odds(p);
    const rolls = [this.nextHailRoll || 1 + Math.floor((this.dice || this.rng)() * HAIL_DIE_SIDES)]; this.nextHailRoll = 0; // nextHailRoll: the guided First Game sets her first answer (the table, 2026-12-15)
    if (rolls[0] > winningFaces && await this.miracle(p, { kind: 'hail', roll: rolls[0] })) {
      rolls.push(1 + Math.floor((this.dice || this.rng)() * HAIL_DIE_SIDES));
    }
    const roll = rolls[rolls.length - 1];
    const before = p.pros;
    const cleared = roll <= winningFaces ? p.hazards.map(h => h.name) : [];
    const ok = roll <= winningFaces;
    this.log(`✝ ${p.name} asks for OUR LADY’S FAVOR at ${winningFaces}/${HAIL_DIE_SIDES} with ${p.deeds} candle${p.deeds === 1 ? '' : 's'}… the die shows ${roll}: ${ok ? 'GRANTED' : 'not granted'}`);
    const paid = [], voided = [];
    if (ok) { for (const h of [...p.hazards]) this.clearHazard(p, h, p, 'grace'); p.stats.hailWon++; if (pay) this.bank(p, pay, 'hail');
      // HER FAVOR VOIDS THE SHORTS AGAINST YOU (rules.favorShorts, 2026-12-16; Michelle: "Bot had a short on one of my assets and it stayed on after
      // the 'answer'"): each goes to its holder's discard pile, unpaid, before a long shot is sold (a sale would have paid it).
      if (this.rules.favorShorts) for (const { q, c } of this.shortsOn(p)) { q.shorts.splice(q.shorts.indexOf(c), 1); q.discard.push(c); if (c.on) delete c.on.shortBy;
        voided.push({ by: q.name, on: c.on ? c.on.name : '' }); this.log(`Our Lady’s Favor: ${q.name}’s ${c.name} on ${c.on ? c.on.name : 'your Asset'} is void`); delete c.on; delete c.onPlayer; }
      if (this.rules.favor === 'rescue') for (const a of p.invest.filter((x) => this.isSpec(x) && !this.isCold(p, x))) { // her Favor pays off every long shot, in full
        const bt = a.bornTurn, c0 = p.cash; a._full = true; a.bornTurn = -9; this.log(`Our Lady’s Favor: ${a.name} comes good`);
        const sold = await this.sellAsset(p, a, true); a._full = false; if (p.invest.includes(a)) a.bornTurn = bt; if (sold) paid.push({ name: a.name, key: a.key, m: p.cash - c0 }); } }
    const burned = this.rules.rekindle ? p.deeds : 0;
    let kept = 0; if (this.rules.rekindle) { kept = this.buff('rosary') && p.deeds > 0 && p.artifacts.some((x) => x.key === 'rosary') ? (this.buff('rosary') === 'all' ? p.deeds : this.buff('rosary') === 2 ? Math.min(2, p.deeds) : 1) : 0; if (kept) { p.stats.rosaryKept = (p.stats.rosaryKept || 0) + 1; this.log(`${p.name}'s ROSARY keeps ${kept === 1 ? 'the candle' : 'all ' + kept + ' candles'} lit: she may be asked again, for $${this.rules.rekindle.later}M`); } p.deeds = kept; p.fountain = 0; this.endTruces(p); p.hailUsed = false; if (!kept) this.log(`${p.name}'s candles burn out${burned ? '' : ' (there were none)'}: light ${this.rules.rekindle.need === 1 ? 'one' : this.rules.rekindle.need} and she may be asked again, for $${this.rules.rekindle.later}M`); }
    await this.hooks?.onHailResult?.(p, { rolls, winningFaces, ok, banked: p.pros - before, cleared, burned, kept, again: !!this.rules.rekindle, paid, voided });
    return ok;
  }

  // Which of the turn's three kinds an action is (RULES.slots): buying an Asset, selling one, or the main action.
  // THE SHORT TAKES NO ACTION (rules.shortFree, 2026-12-03). Michelle, of the trial in PLAYTEST3.md ("Trial: interaction"): "yes, sounds good".
  // It is a kind of its own: one a turn (p.shortTurn), it does not spend the main action, and the turn's loop does not count it (takeTurn).
  // The trial: a quarter more plays on the rival, Devotion's reach doubled, and neither the decks' split nor the game's length moved.
  // LOST SOUL (2026-12-03) is the second card that takes no action (`free` on its design). Each such card is a kind of its own, one a
  // turn (p.freeTurn), and the turn's loop does not count it. noAction(c) is true of The Short too.
  noAction(c) { return !!c && ((!!c.short && !!this.rules.shortFree) || !!c.free); }
  catOf(a) { return a.t === 'pull' ? 'pull' : a.t === 'play' && a.c.short && this.rules.shortFree ? 'short' : a.t === 'play' && a.c.free ? 'free:' + a.c.key : a.t === 'play' && a.c.type === 'asset' ? 'buy' : a.t === 'sell' || a.t === 'uncork' ? 'sell' : 'main'; }
  // The candles a card that lights them would light for p now: `lights`, or `behind` while a rival holds more cash than p, up to the
  // shrine's three. `paid` ($M): what p has just paid to play it, so that the cash compared is what p held when the card was played.
  // The Remedies in t's hand that could stop c as it is played on them: the ones that could clear it, and for a fraud, which nothing clears once it
  // has hit, the ones that clear anything (Virgil, Miracle Tortilla). The narrowest first, then the cheapest.
  answersTo(t, c) { return this.rules.remedyAnswers ? t.hand.filter((x) => x.type === 'remedy' && x.clears && clearsHaz(x, c)).sort((a, b) => (a.clears === 'any') - (b.clears === 'any') || a.cost - b.cost) : []; }
  // DAY OF THE DEAD (`lights: 'dead'`, 2026-12-03): a candle for each Calamity in p's discard pile (deadCount): the frauds p has played and
  // the Calamities of p's that were turned away or have been cleared. (From one shared deck, rules.sharedDeck, the pile is everyone's.)
  deadCount(p) { return p.discard.filter((x) => x.type === 'hazard').length; }
  candlesFrom(p, c, paid = 0) { if (!c.lights || this.soulless(p)) return 0; const room = 3 - p.deeds; if (room <= 0) return 0; return Math.min(room, c.lights === 'dead' ? this.deadCount(p) : c.behind && this.rivals(p).some((r) => r.cash > p.cash + paid) ? c.behind : c.lights); }
  // PURGATORY (`holds`, 2026-12-03, night): what it may hold. One of a rival's Assets, out of cold storage and not already waiting. A waiting
  // Asset (a.waits) cannot be sold by its owner until the end of that owner's next turn (legalActionsAll, takeTurn). It is not protected:
  // a Rug Pull, a crash or a default still takes it, a Short on it still pays, and The Cellar can still be uncorked.
  holdable(p) { return this.rivals(p).flatMap((q) => this.hot(q).filter((a) => !a.waits).map((a) => ({ q, a }))); }
  // THE OFFERING (`box`, in coins a candle; 2026-12-03, night): what rival t would put in the box if p played it now. $10M for each candle p
  // will then have lit, the card's own counted, and never more than t has.
  boxFor(p, c, t) { return !c.box || this.soulless(p) || p.deeds >= 3 ? 0 : Math.min(c.box * (p.deeds + 1) * this.rules.rate, t.cash); }
  // While a free action is unspent (freeNow, set in the turn's loop), a kind already used this turn is open again: the free action is "of any kind".
  // The cards that are one a turn by their own rule (The Short, Lost Soul, Day of the Dead, The Audit) and the vending machine are not reopened.
  legalActions(p) { const A = this.legalActionsAll(p); if (!this.slots) return A; const free = this.freeNow > 0;
    return A.filter((a) => { if (a.t === 'pass') return true; const k = this.catOf(a); return !this.slots[k] || (free && (k === 'buy' || k === 'sell' || k === 'main')); }); }
  legalActionsAll(p) {
    const A = [];
    for (const c of p.hand) {
      const cost = this.costOf(p, c); if (p.liq < cost) continue;
      if (c.type === 'trader' && this.cultBound(p)) continue; // CULT OF PERSONAL80: no other Trader may take the seat
      if (c.type === 'asset' || c.type === 'artifact' || c.type === 'location' || c.type === 'trader') A.push({ t: 'play', c });
      else if (c.short) { if (this.shortable(p).length && !(this.rules.shortFree && p.shortTurn === this.turnNo)) A.push({ t: 'play', c }); } // THE SHORT needs a rival's Asset within reach; one a turn when it takes no action
      else if (c.pattern) { if (this.patternOpen(c) && p.betTurn !== this.turnNo) A.push({ t: 'play', c }); } // A PATTERN CARD: on the candle it names, while that report is the round's; one a turn
      else if (c.lights) { if (this.candlesFrom(p, c) > 0 && !(p.freeTurn && p.freeTurn[c.key] === this.turnNo)) A.push({ t: 'play', c }); } // LOST SOUL: while it would light a candle; one a turn
      else if (c.audit) { if (this.rivals(p).some((r) => r.hand.length > 0) && !(p.freeTurn && p.freeTurn[c.key] === this.turnNo)) A.push({ t: 'play', c }); } // THE AUDIT: a rival must hold a card to look at; one a turn
      else if (c.type === 'event' && c.played) { if (c.limit) continue; /* Limit Order is played on an offer, not as an action */ if (c.standing && p.standing.some((x) => x.key === c.key)) continue; /* already in effect */ if (this.hasHaz(p, 'scam')) continue; if (!c.choice) { if (c.bearProof || c.bloom || !(this.hasHaz(p, 'bear') && this.eventPayout(p, c) > 75)) A.push({ t: 'play', c }); } else { A.push({ t: 'play', c, choice: { cash: true } }); if (!(this.hasHaz(p, 'bear') && c.pros > 75)) A.push({ t: 'play', c, choice: {} }); } }
      else if (c.type === 'hazard') { if (!(this.rules.oneCalamity && p.calTurn === this.turnNo)) for (const r of this.rivals(p)) if (this.canHit(r, c) && !(p.truce && p.truce.with === r.idx)) A.push({ t: 'play', c, choice: { target: r } }); } // THE ROSE: no Calamity on the one who gave it
      else if (c.type === 'remedy') { if (c.key === 'stimulus' && this.buff('stimulus') && !p.hazards.some((h) => clearsHaz(c, h))) A.push({ t: 'play', c, choice: { target: p, hazard: null } }); for (const q of this.players) for (const h of q.hazards) if (clearsHaz(c, h) && !(c.whistle && q !== p)) A.push({ t: 'play', c, choice: { target: q, hazard: h } }); /* The Whistleblower answers only what was played on her own player */ if (c.key === 'publicista' && p.trader && p.trader.credNow != null && p.trader.credNow < p.trader.cred) A.push({ t: 'play', c, choice: { polish: true } }); if (c.refresh) A.push({ t: 'play', c, choice: { refresh: true } }); if (c.whistle && p.lastFraud) A.push({ t: 'play', c, choice: { whistle: true, target: p } }); if (c.rewind && this.rewindable(p)) A.push({ t: 'play', c, choice: { rewind: this.rewindable(p), target: p } }); }
      else if (c.type === 'grace' && this.soulless(p) && p.trader.graceSale) A.push({ t: 'sellgrace', c }); // no religious observances: it sells them
      else if (c.type === 'grace') { const absolves = c.key === 'confession' && this.hasHaz(p, 'infierno'); /* the one Grace The Inferno cannot stop */ if (this.soulless(p) || (this.hasHaz(p, 'infierno') && !absolves)) continue; if (c.key === 'fountain') { if (!p.hailUsed) A.push({ t: 'play', c }); } else if (p.deeds < 3 || absolves) { if (c.key === 'rose') { if (this.rules.roseLit || !this.rules.roseGift || p.cash >= this.rules.roseGift) for (const r of this.rivals(p)) A.push({ t: 'play', c, choice: { target: r } }); } else A.push({ t: 'play', c }); } }
    }
    for (const a of p.invest) if (a.uncork && !this.isCold(p, a) && p.deeds < 3 && !this.soulless(p)) A.push({ t: 'uncork', a });
    for (const a of p.invest) { if (this.hasHaz(p, 'rug') || (a.bornTurn === this.turnNo && !this.quick(p, a)) || this.isCold(p, a) || (a.bullOnly && !this.bullMarket()) || a.waits /* PURGATORY holds it */) continue;
      if (a.heldTurn === this.turnNo && this.rules.sellRoll && this.rules.sellRoll.shop) continue; // an offer already turned down this turn (`shop`: holding does not spend the sale; each Asset gets one offer a turn)
      if (a.gamble) A.push({ t: 'sell', a, pros: false }); if (a.bearProof || !(this.hasHaz(p, 'bear') && this.saleValue(a) > 75)) A.push({ t: 'sell', a, pros: true }); }
    if (this.rules.earnedHalo && p.trader && (this.rules.deedCandle ? this.canDeed(p) : !p.trader.earned)) { if (this.rules.giftBlind) { if (p.hand.length) A.push({ t: 'gift', c: null }); } else for (const c of p.hand) if (c.type !== 'hazard' && c.type !== 'asset' && !(c.type === 'event' && c.played)) A.push({ t: 'gift', c }); /* nor an Opportunity (Seed Round, The Short, The Inheritance, The Ponzi...): 2026-12-01 */ /* an Asset is not given away (2026-11-28): sell it to your rival in a trade */ }
    if (p.liq >= 3) for (const h of p.hazards) A.push({ t: 'payclear', h });
    if (this.canHail(p)) A.push({ t: 'hail' });
    if (this.canLastPrayer(p)) A.push({ t: 'lastprayer' }); // THE LAST PRAYER (RULES.lastPrayer)
    if (this.rules.bar) for (const k of Object.keys(DRINKS)) { if (this.canTake(p, k)) A.push({ t: 'can', k }); for (const q of this.rivals(p)) if (this.canTreat(p, q, k)) A.push({ t: 'treat', k, target: q }); } // THE VENDING MACHINE
    if (this.canCandle(p)) A.push({ t: 'candle' });
    if (this.canPull(p)) A.push({ t: 'pull' }); // THE SLOT MACHINE: once a turn, no action
    A.push({ t: 'pass' });
    if (this.armsOnly) return A.filter((a) => a.t === 'sell' || a.t === 'pass' || (p.trader && p.trader.armsBuy && a.t === 'play' && a.c.type === 'asset')); // Eight Arms: the second action is a sale, or nothing (armsBuy, a knob: or buying an Asset)
    return A;
  }
  async act(p, a) { const r = await this.act0(p, a); this.settleShorts(); return r; }
  async act0(p, a) {
    switch (a.t) {
      case 'play': return this.playCard(p, a.c, a.choice || {});
      case 'sell': return this.sell(p, a.a, a.pros);
      case 'sellgrace': { const c = a.c; p.hand.splice(p.hand.indexOf(c), 1); p.discard.push(c); this.collect(p, p.trader.graceSale); p.stats.gracesSold = (p.stats.gracesSold || 0) + 1; this.log(`${p.name} has no religious observances: ${c.name} is sold for ${this.m(p.trader.graceSale)}`); return true; }
      case 'uncork': { const w = a.a; p.invest.splice(p.invest.indexOf(w), 1); p.discard.push(w); this.log(`${p.name} uncorks ${w.name}`); await this.lightCandle(p, N('cava')); return true; }
      case 'gift': { // give a card from your hand to your rival; if they take it, your Trader earns a halo
        const to = a.target || [...this.rivals(p)].sort((x, y) => this.netWorth(x) - this.netWorth(y))[0];
        const blind = !a.c; const c = a.c || p.hand[Math.floor(this.rng() * p.hand.length)]; // giftBlind: the rival draws one at random, and cannot refuse
        this.log(`${p.name} offers ${to.policy.human || p.policy.human ? c.name : 'a card'} to ${to.name}`); p.stats.offers = (p.stats.offers || 0) + 1;
        if (!blind && to.policy.acceptGift && !(await to.policy.acceptGift(this, to, c, p))) { this.log(`${to.name} declines the gift`); return true; }
        p.hand.splice(p.hand.indexOf(c), 1); if (c.type === 'trader') { delete c.credNow; delete c.earned; } to.hand.push(c); p.stats.gifts = (p.stats.gifts || 0) + 1;
        await this.earnHalo(p, 'gift'); return true; }
      case 'candle': return this.buyCandle(p);
      case 'pull': return this.pull(p, a.pick);
      case 'can': return this.takeCan(p, a.k);
      case 'treat': return this.treat(p, a.target, a.k);
      case 'payclear': return this.payClear(p, a.h);
      case 'hail': return this.hailMary(p);
      case 'lastprayer': return this.lastPrayer(p);
      case 'pass': p.stats.passes++; this.log(`${p.name} passes`); return true;
    }
  }
  async takeTurn(p) {
    p.peekedThisTurn = false; p.buriedThisTurn = false; p.stats.turns++; if (p.hazards.length) p.stats.hazTurns++;
    const waiting = p.invest.filter((a) => a.waits); // PURGATORY: these wait through this turn, and are let go at its end
    for (const k of Object.keys(this.fx)) if (this.fx[k].owner === p.idx && !this.fx[k].fate) { delete this.fx[k]; this.log(`${byKey[k].name} blows over`); }
    // Compound Interest belongs to the active, enabled Trader. Resolve it
    // through bank() so Calamities and the victory check still apply.
    // CLEAN SWEEP (2026-11-16): the cat no longer swats only on arrival. While he sits, each turn
    // starts with a roll — 4+ and he knocks one Calamity off the table (his pick, not yours). It gives
    // him something to do when he opens the game at a clean desk. A Quantum Hack on the seat stops him.
    if (this.is(p, 'gato') && p.hazards.length) { const r = this.roll();
      if (r >= 4 + this.d8()) this.clearHazard(p, p.hazards[Math.floor(this.rng() * p.hazards.length)], p, `${U('gato')} rolls ${r} and knocks it off the table`);
      else this.log(`${U('gato')} rolls ${r} — he only looks at it`); }
    // COMPOUND INTEREST, with its knobs on the design: ciMin (the cash you must hold), ciPay, ciLead (only while you hold more
    // cash than every rival), ciGood (only in good standing).
    if (this.is(p, 'unicornio') && !p.trader.narrative && !p.trader.hype && p.pros >= (p.trader.ciMin ?? 100) && (!p.trader.ciLead || this.rivals(p).every((r) => p.cash > r.cash)) && (!p.trader.ciGood || p.trader.credNow == null || p.trader.credNow >= p.trader.cred)) {
      this.bank(p, p.trader.ciPay ?? 25, 'Compound Interest');
      if (this.over) {
        if (this.hooks && this.hooks.render) await this.hooks.render();
        return;
      }
    }
    if (p.artifacts.some((a) => a.key === 'tattoo')) this.restoreStanding(p, 'THE TATTOO');
    for (const g of [...p.invest]) if (g.rooster) { let r = this.roll();
      if (r === 1 && await this.miracle(p, { kind: 'rooster', name: g.name, roll: r })) r = this.roll();
      if (r === this.rules.die) { this.collect(p, 2); this.log(`${U('gallo')} wins the fight — ${p.name} collects ${this.m(2)}`); }
      else if (r === 1) { p.invest.splice(p.invest.indexOf(g), 1); p.discard.push(g); this.log(`${U('gallo')} rolls a 1 — he is dead, and ${p.name} gets nothing`); }
      else this.log(`${U('gallo')} rolls ${r} — he lives to fight again`); }
    const ticket = p.artifacts.find((a) => a.key === 'lottery');
    if (ticket) {
      const roll = this.roll();
      if (roll < this.rules.die - this.lucky(p)) this.log(`${p.name} scratches THE LOTTERY TICKET — the die shows ${roll}: not this time`);
      else if (this.bank(p, 150, `THE LOTTERY TICKET — the die shows ${roll}: a WINNER`)) { p.artifacts.splice(p.artifacts.indexOf(ticket), 1); p.discard.push(ticket); }
      else this.log(`${p.name} scratches THE LOTTERY TICKET — the top face! but the BEAR MARKET caps the prize; the Ticket is held`);
      if (this.over) { if (this.hooks && this.hooks.render) await this.hooks.render(); return; }
    }
    if (this.is(p, 'diablito')) {
      const wagerRoll = this.roll(); // the game's own die, split down the middle: the top half wins (even odds, as the coin was)
      if (wagerRoll > this.rules.die / 2) {
        const stake = (p.trader.wager ?? 1) * (p.invest.reduce((m, a) => Math.max(m, (this.comp(p, a.key) || {}).wager || 1), 1)); // Connor's companion: the Leveraged Fund, held, multiplies the wager
        this.collect(p, stake);
        this.log(`DEVIL'S WAGER — the die shows ${wagerRoll}: ${p.name} collects ${this.m(stake)}`);
      } else {
        const v = this.vul(p); // HIS VULNERABILITY: on a 1 the devil is paid
        if (v && v.kind === 'die' && wagerRoll <= v.roll) { this.nemesisPay(p, v.pay, `DEVIL'S WAGER, and the die shows ${wagerRoll}`); if (this.hooks && this.hooks.onNemesis) await this.hooks.onNemesis(p, v, null); }
        else if (p.trader.wagerLoss != null) { const lost = Math.min(p.liq, p.trader.wagerLoss); p.liq -= lost; this.log(`DEVIL'S WAGER — the die shows ${wagerRoll}: ${lost ? p.name + ' pays ' + this.m(lost) : 'nothing this turn'}`); }
        // tails costs him his good standing, never his seat: the devil cannot fall twice
        else if (p.trader.credNow == null || p.trader.credNow >= p.trader.cred) { p.trader.credNow = 1; this.log(`DEVIL'S WAGER — the die shows ${wagerRoll}: ${N('diablito')} is in scandal`); }
        else this.log(`DEVIL'S WAGER — the die shows ${wagerRoll}: nothing left to lose`);
      }
    }
    // EL NACIMIENTO: a figure a turn; the third brings the Niño, and the scene is packed away.
    // THE MISSION: alms for whoever starts the turn with less cash than every rival.
    { const sk = p.artifacts.find((x) => x.key === 'skull' && x.tithe); // SAINT'S SKULL, the tithe (a trial rule): each rival pays its holder at the start of the holder's turn
      if (sk) for (const q of this.rivals(p)) { const n = Math.min(sk.tithe * this.rules.rate, q.cash); if (n > 0) { q.cash -= n; p.cash += n; p.stats.skullCut = (p.stats.skullCut || 0) + n; this.log(`${q.name} pays the SAINT’S SKULL its tithe: $${n}M to ${p.name}`); } } }
    if (p.location && p.location.alms && this.rivals(p).every((r) => p.cash < r.cash)) { this.collect(p, p.location.alms); p.stats.alms = (p.stats.alms || 0) + 1; this.log(`${p.location.name} looks after its own — ${p.name} is behind, and collects ${this.m(p.location.alms)}`); }
    // THE NATIVITY was a Location that gained a figure here each turn. Since 2026-12-03 it is a planted Event (p.seeds, `candle`): below.
    // SEED ROUND: a planted Event blooms after its rounds; a Bear Market holds the harvest until it is cleared.
    for (const sd of [...p.seeds]) { if (sd.pattern) continue; /* a pattern card waits on the candles, not on the rounds (settleBets) */ if (this.turnNo - sd.bornTurn < (sd.bloom ?? sd.trust)) continue;
      if (sd.candle && !sd.lit) { sd.lit = true; this.log(`midnight at ${sd.name.toUpperCase()} — the Niño arrives for ${p.name}`); await this.lightCandle(p, sd.name); if (this.over) { if (this.hooks && this.hooks.render) await this.hooks.render(); return; } } // THE NATIVITY: a candle, then the money
      const ok = this.bank(p, this.eventPayout(p, sd), (sd.candle ? `${sd.name}: the Niño arrives` : `${sd.name} IN BLOOM`) + (p.artifacts.some((a) => a.key === 'geometry') ? ' · SACRED GEOMETRY +25' : ''));
      if (ok) { p.seeds.splice(p.seeds.indexOf(sd), 1); p.discard.push(sd); } else this.log(`${p.name}'s ${sd.name} is in bloom, but the BEAR MARKET holds the harvest`);
      if (this.over) { if (this.hooks && this.hooks.render) await this.hooks.render(); return; } }
    if (this.rules.scandalFuse && p.trader && this.hasHaz(p, 'escandalo') && p.scandalSeen) await this.credDamage(p, 1, 'the Scandal was left to burn'); // trial: a Scandal left on the table for a full round is a second strike
    p.scandalSeen = this.hasHaz(p, 'escandalo');
    const employed = p.trader && this.abilityOn(p);
    const spotless = employed && (p.trader.credNow == null || p.trader.credNow === p.trader.cred);
    const tithe = employed && p.trader.tithe ? p.trader.tithe * p.deeds : 0; // El Monje (Playtest 3): income for every candle lit
    const faithful = employed && !spotless && p.artifacts.some((a) => a.cult); // CULT OF PERSONAL80: in scandal, and paid anyway
    const halo = spotless || faithful ? (p.trader.halo ?? 1) + (p.trader.earned ? 1 : 0) : 0; // CREDIBILITY, the printed number: what good standing pays this Trader
    const cultCard = employed && p.artifacts.find((a) => a.cult), flock = cultCard ? cultCard.flock || 0 : 0; // CULT OF PERSONAL80: the faithful pay in, every turn
    if (this.rules.income) this.collect(p, employed ? p.trader.liq + halo + tithe + flock : 1);
    else if (employed && tithe + flock) this.collect(p, tithe + flock); // trade only: no salary, and no Ethos pay here (it is paid on a sale)
    if (flock) this.log(`the faithful pay in — ${p.name} collects +${this.m(flock)} from the CULT OF PERSONAL80`);
    if (tithe) this.log(`${p.trader.name}'s candles pay ${p.name} +${this.m(tithe)}`);
    if (halo && faithful) { p.stats.cultPaid = (p.stats.cultPaid || 0) + 1; this.log(`${p.trader.name} is in scandal, and the CULT OF PERSONAL80 pays anyway — ${p.name} collects +${this.m(halo)}`); }
    else if (halo && this.rules.income) this.log(`${p.trader.name} is in good standing — ${p.name} collects +${this.m(halo)}`);
    if (!employed && this.rules.income) this.log(`${p.name} is between Traders — collects only ${this.m(1)}`);
    if (this.buff('infierno') && this.hasHaz(p, 'infierno') && p.liq > 0) { const n = Math.min(typeof this.buff('infierno') === 'number' ? this.buff('infierno') : 2, p.liq); p.liq -= n; p.stats.infernoPaid = (p.stats.infernoPaid || 0) + n * this.rules.rate; this.log(`${p.name} pays ${this.m(n)} on the debt of THE INFERNO`); }
    if (this.hasHaz(p, 'taxman') && p.liq > 0) { p.liq -= 1; this.log(`${p.name} pays ${this.m(1)} to the TAX COLLECTOR`); }
    // PAPER HANDS: the Asset bought most recently is sold at its cash price. Diamond Hands, equipped since, holds.
    if (this.hasHaz(p, 'paperhands') && this.hot(p).length) {
      if (p.artifacts.some((x) => x.diamond)) this.log(`${p.name} has DIAMOND HANDS: nothing is sold`);
      else { const a = this.hot(p).pop(); p.invest.splice(p.invest.indexOf(a), 1); this.collect(p, a.cash); p.discard.push(a); p.stats.paperSold = (p.stats.paperSold || 0) + 1; this.log(`PAPER HANDS — ${p.name} panics and sells ${a.name} for ${this.m(a.cash)}`); } }
    for (const a of this.hot(p).filter((x) => x.junk)) { const r = this.roll(); if (r <= a.junk) { p.invest.splice(p.invest.indexOf(a), 1); p.discard.push(a); p.stats.defaults = (p.stats.defaults || 0) + 1; this.log(`${a.name.toUpperCase()} — the die shows ${r}: it defaults, and ${p.name} discards it`); } } // JUNK BOND
    const yield2 = p.invest.reduce((s2, a2) => s2 + (a2.income || 0) + ((this.comp(p, a2.key) || {}).rent || 0) /* Virgil's companion: Real Estate pays him rent */, 0);
    if (yield2) { this.collect(p, yield2); this.log(`${p.name} collects ${this.m(yield2)} from investments`); }
    if (this.rules.candleIncome && p.deeds > 0) { const n = p.deeds * this.rules.candleIncome; this.collect(p, n); p.stats.candleIncome = (p.stats.candleIncome || 0) + n * this.rules.rate; this.log(`${p.name}'s ${p.deeds} lit candle${p.deeds === 1 ? '' : 's'} draw${p.deeds === 1 ? 's' : ''} ${this.m(n)} in offerings`); } // CANDLES WORTH MORE (trial, rules.candleIncome, coins a candle a turn; 2026-12-17)
    // DUE DILIGENCE is an open book (2026-11-16): while La Investigadora sits, the top card of her
    // player's deck is face up to them, and once on their turn they may bury it (bury(), below).
    // Nobody is asked anything: a human uses the Bury button at the table, before or after the draw;
    // a bot decides here, before it draws. An empty deck is reshuffled first so there is a card to read.
    if (this.is(p, 'investigadora') && !p.deck.length && p.discard.length) { p.deck.push(...this.shuffle(p.discard.splice(0))); this.log(`${p.name} reshuffles`); }
    this.settleShorts(); // a panic sale (Paper Hands) at the start of the turn settles a Short on that Asset
    await this.tradeStep(p); // a bot makes its offer here, before it draws; a person uses the button during their turn
    if (p.policy.beforeDraw) await p.policy.beforeDraw(this, p);
    if (this.canBury(p) && p.policy.dueDiligence && await p.policy.dueDiligence(this, p, p.deck[0])) this.bury(p);
    await this.turnDraw(p);
    for (let k = 1; k < this.drawsOf(p) && !this.over; k++) await this.turnDraw(p); // SPEED: The Octobot sees more of the market
    if (!this.over) await this.barStep(p); // THE BAR: a bot orders here, after the draw; a person uses the button during their turn
    if (!this.over) await this.marketBet(p); // THE PREDICTION MARKET
    if (!this.over) await this.pawnShop(p);
    if (!this.over) await this.coldStorage(p); // THE CATACOMBS
    // One main action; two once THE SINGULAR80 has fired (this.accelerated). The second is a full main action, and is skipped when there is nothing to do with it.
    this.soldNow = 0; // SELLS A TURN (rules.sells; any number since 2026-12-03, 1 before): how many Assets may be sold in one turn's Sell
    const S0 = this.rules.slots || 0; // the fuller turn: S0 kinds of action, then the free ones (The Singular80, Speed, an apparition)
    // THE FREE ACTION AT ANY POINT OF THE TURN (rules.extraAnytime, 2026-12-04). It came after the usual three: at the table that meant
    // pressing End turn, which did not end the turn, to be offered it. Now, while one is unspent (freeNow), legalActions opens the
    // kinds already used, an action of a used kind spends it (`early`), and a pass ends the turn. With no free action in a turn
    // (every game without The Singular80, so both starter decks always) nothing here differs from the loop as it was.
    const ANY = !!S0 && this.rules.extraAnytime !== false; let early = 0;
    for (let n = 0; n < (S0 ? S0 + this.mainActions(p) - 1 : this.mainActions(p)) + (p.extraActions || 0) - early && !this.over; n++) {
      this.slots = S0 && n < S0 ? (this.slots || {}) : null;
      this.freeNow = ANY && this.slots ? this.mainActions(p) - 1 + (p.extraActions || 0) - early : 0;
      this.secondAction = S0 ? n >= S0 : n > 0; this.bonusAction = n >= (S0 ? S0 + this.mainActions(p) - 1 : this.mainActions(p)); // bonusAction: this one is an apparition's gift
      this.speedAction = !S0 && n > 0 && !this.bonusAction && this.speedy(p) && n === this.mainActions(p) - 1; // the one Speed adds
      if (n > 0 && !this.legalActions(p).some((a) => a.t !== 'pass')) break;
      const action = await p.policy.main(this, p) || { t: 'pass' }; const n0 = n, early0 = early;
      const before = this.hooks?.beforeAction?.();
      const result = await this.act(p, action); if (action.t !== 'pass') p.stats.acts = (p.stats.acts || 0) + 1;
      if (this.slots) { if (action.t === 'pass' && ANY) { n = 1e9; this.slots = null; /* End turn ends the turn: a free action not taken by now is given up */ } else if (action.t === 'pass') { n = S0 - 1; this.slots = null; action.endsThree = n + 1 < S0 + this.mainActions(p) - 1 + (p.extraActions || 0) && this.legalActions(p).some((x) => x.t !== 'pass'); /* for the table: this pass ends the usual three, and an extra action (The Singular80, Speed, an apparition) follows */ } else if (action.t !== 'pull') { if (action.t === 'sell' && !result && action.a && action.a.heldTurn === this.turnNo && this.rules.sellRoll && this.rules.sellRoll.shop) n--; /* turned the offer down: the sale is not spent */ else if (this.catOf(action) === 'sell' && result && ++this.soldNow < (this.rules.sells || 1)) n--; /* another sale may follow, and takes none of the three */ else if (ANY && this.slots[this.catOf(action)]) { early++; n--; p.stats.secondActions = (p.stats.secondActions || 0) + 1; /* a kind already used: this is the free action, taken among the three */ } else this.slots[this.catOf(action)] = true; } } // a pass ends the three; free actions may follow
      if (ANY && this.slots) this.freeNow = this.mainActions(p) - 1 + (p.extraActions || 0) - early; // what is left, for the table's count (the loop's head works it out again)
      // THE EXTRA ACTION, NAMED (2026-12-16; Michelle, of BOT buying twice beside a Calamity: "Bot's First turn shows it buying assets and playing a
      // calamity on me, all on the same turn"). An action beyond the usual three carries extra: true and where it came from (p.extraWhy, set
      // where the extra is given), so the table can say so: an RL80 Energy, an apparition, The Singular80.
      if (action.t !== 'pass' && action.t !== 'pull' && result !== false && (early > early0 || (S0 ? n0 >= S0 : n0 > 0))) { action.extra = true; action.extraWhy = (p.extraWhy || []).shift() || (this.accelerated ? 'The Singular80' : ''); }
      if ((S0 ? n >= S0 : n > 0) && action.t !== 'pass') p.stats.secondActions = (p.stats.secondActions || 0) + 1;
      await this.hooks?.onAction?.(p, action, before, result);
      if (action.t === 'pull' && result) n--; // the slot machine takes no action
      if (result && action.t === 'play' && this.noAction(action.c)) n--; // nor does a card that takes none: THE SHORT (one a turn: p.shortTurn), LOST SOUL (p.freeTurn)
    }
    this.slots = null; this.freeNow = 0; this.secondAction = false; this.bonusAction = false; this.speedAction = false; p.extraActions = 0; p.extraWhy = []; if (p.truce && !p.truce.lit) { this.log(`THE ROSE: ${p.name}'s truce ends`); p.truce = null; } p.stats.myTurns = (p.stats.myTurns || 0) + 1;
    // EIGHT ARMS (The Octobot, 2026-11-20): after its main action it may also buy or sell one Asset (armsBuy on the design; without it, sell only).
    if (!this.over && this.is(p, 'bot') && p.trader.arms !== false) {
      this.armsOnly = true;
      if (this.legalActions(p).some((a) => a.t !== 'pass')) { const extra = await p.policy.main(this, p) || { t: 'pass' };
        if (extra.t !== 'pass') { const b2 = this.hooks?.beforeAction?.(); const r2 = await this.act(p, extra); p.stats.armsSells = (p.stats.armsSells || 0) + 1; await this.hooks?.onAction?.(p, extra, b2, r2); } }
      this.armsOnly = false;
    }
    if (p.cdEnd) { p.cdEnd = false; if (p.hand.length && !this.endsGame(p)) { const d = await p.policy.discardOne(this, p); p.hand.splice(p.hand.indexOf(d), 1); p.discard.push(d); this.log(`${p.name} comes down from the sugar and discards a card`); } }
    while (!this.endsGame(p) && p.hand.length > this.handLimit(p)) { const d = await p.policy.discardOne(this, p); p.hand.splice(p.hand.indexOf(d), 1); p.discard.push(d); p.stats.discards++; }
    for (const a of waiting) delete a.waits; // PURGATORY: the turn they waited through is over
    if (this.hooks && this.hooks.render) await this.hooks.render();
  }
  // Who goes first: the players in their seats, unless exactly one of them opened as a Trader with `first` (The Octobot).
  // Becoming that Trader later changes nothing.
  seatOrder() { const fast = this.players.filter((q) => q.trader && q.trader.first); if (fast.length !== 1 || fast[0] === this.players[0]) return [...this.players]; const i = this.players.indexOf(fast[0]); this.log(`${fast[0].trader.name} is quicker: ${fast[0].name} takes the first turn`); return [...this.players.slice(i), ...this.players.slice(0, i)]; }
  // A CANDLE ON EVERY MARKET REPORT, AND THE TREND (2026-12-20, ON TRIAL; Michelle, of the chart shown on the table: "i really like the
  // chart graphic that builds but it didn't seem to have an effect on the game", then "build it in so we can determine whether to keep
  // it"). A report's candle is green in a bull market and red in a bear; a report that moves no price is green for good news, red for
  // bad (CANDLE_NEWS), otherwise a doji. this.chart is the row, oldest first; the colour is stamped on the card too (c.stick) for the table.
  // TREND (rules.trend: { add }): a green or red candle that follows one of its own colour moves the market `add` $M further that round.
  // Trial: pt3-trial-trend.mjs (1.7 trends a game; length, the first player's share and the Traders' spread do not move).
  candleColour(c) { const real = (c.market || 0) || (c.key === 'godcandle' ? GOD_CANDLE_BONUS : 0) || (c.key === 'holyroller' ? this.market || 0 : 0); return real > 0 ? 'G' : real < 0 ? 'R' : CANDLE_NEWS.green.includes(c.key) ? 'G' : CANDLE_NEWS.red.includes(c.key) ? 'R' : 'D'; }
  turnCandle(c) { const col = this.candleColour(c), last = this.chart.length ? this.chart[this.chart.length - 1].col : null, T = this.rules.trend;
    this.streak = col === 'D' ? 0 : col === last ? (this.streak || 1) + 1 : 1; let add = 0; this.trendOnly = false;
    if (T && T.add && this.streak >= 2) { add = T.add * (col === 'G' ? 1 : -1); const was = this.market || 0; this.market = was + add; this.trendOnly = !was && !this.fx.godcandle && T.newsMarket === false;
      this.log(`A TREND — ${this.streak} ${col === 'G' ? 'green' : 'red'} candles in a row: every Asset's price is $${Math.abs(add)}M ${add > 0 ? 'higher' : 'lower'} this round${was ? ' still' : ''}${this.trendOnly ? ` (prices only: not a ${add > 0 ? 'bull' : 'bear'} market)` : ''}`); if (this.market < 0 && !(was < 0) && !this.trendOnly) this.bearHits(); }
    c.stick = col; this.chart.push({ round: this.turnNo, key: c.key, name: c.name, col, m: (this.market || 0) + (this.fx.godcandle ? GOD_CANDLE_BONUS : 0), trend: add, run: this.streak }); if (this.fateNow) this.fateNow.trend = add;
    this.betsNow = []; this.settleBets(col); }
  betSettled(x) { (this.betsSettled ||= []).push(x); (this.betsNow ||= []).push(x); }
  // THE PATTERN CARDS (designs.js: `pattern`), settled as each candle turns. A bet waits among its player's planted cards (p.seeds).
  patternOpen(c) { const now = this.chart.length ? this.chart[this.chart.length - 1] : null; return !!now && !!this.fateNow && this.fateNow.card && this.fateNow.card.key === now.key && (c.pattern.when === 'M' ? now.col !== 'D' : now.col === c.pattern.when) && (!c.pattern.after || (this.chart.length > 1 && this.chart[this.chart.length - 2].col === c.pattern.after)); }
  settleBets(col) { const say = { G: 'green', R: 'red', D: 'a doji' };
    for (const p of this.players) for (const b of p.seeds.filter((x) => x.pattern)) { const P = b.pattern, age = (this.fateCount || 0) - b.born; let out = null;
      if (P.each) { // THREE WHITE SOLDIERS, THREE BLACK CROWS: paid for each candle of its colour, until the other turns or its reports are up
        if (col === P.want) { b.hits = (b.hits || 0) + 1; this.collect(p, b.pays / this.rules.rate); p.stats.betsPaid = (p.stats.betsPaid || 0) + 1; this.log(`${b.name.toUpperCase()} pays: the candle is ${say[col]}, and ${p.name} collects $${b.pays}M`); this.betSettled({ idx: p.idx, key: b.key, name: b.name, out: 'paid', pays: b.pays, round: this.turnNo }); }
        if (col !== P.stop && age < P.within) continue;
        if (!b.hits) { const why = col === P.stop ? 'stopped' : 'ran out'; this.log(why === 'stopped' ? `${p.name}'s ${b.name} is lost: the candle is ${say[col]}` : `${p.name}'s ${b.name} runs out: no ${say[P.want]} candle in time`); this.betSettled({ idx: p.idx, key: b.key, name: b.name, out: why, pays: b.pays, round: this.turnNo }); }
        p.seeds.splice(p.seeds.indexOf(b), 1); p.discard.push(b); continue; }
      if (col === P.want || (P.want === 'move' && col !== 'D')) { out = 'paid'; this.collect(p, b.pays / this.rules.rate); p.stats.betsPaid = (p.stats.betsPaid || 0) + 1; this.log(`${b.name.toUpperCase()} pays: the candle is ${say[col]}, and ${p.name} collects $${b.pays}M`); }
      else if (P.stop && col === P.stop) { out = 'stopped'; this.log(`${p.name}'s ${b.name} is lost: the candle is ${say[col]}`); }
      else if (age >= P.within) { out = 'ran out'; this.log(`${p.name}'s ${b.name} runs out: no ${P.want === 'move' ? 'green or red' : say[P.want]} candle in time`); }
      if (out) { p.seeds.splice(p.seeds.indexOf(b), 1); p.discard.push(b); this.betSettled({ idx: p.idx, key: b.key, name: b.name, out, pays: b.pays, round: this.turnNo }); } } }
  // THE FATES: turn the top card of the shared deck for player d, and let it happen to the table.
  async flipFate(d) { await this.flipFate0(d); this.settleShorts(); }
  async flipFate0(d) {
    for (const k of Object.keys(this.fx)) if (this.fx[k].fate) { delete this.fx[k]; this.log(`${byKey[k].name} blows over`); } // last round's God Candle
    if (!this.fates.length) { this.fates = this.shuffle(this.fatesGone.splice(0)); if (!this.fates.length) return; this.log('THE MARKET DECK is shuffled again'); }
    const c = this.fates.shift(); for (const q of this.players) q.tip = Math.max(0, (+q.tip || 0) - 1); /* THE COFFEE LASTS A ROUND (rules.coffeeLasts 2, 2026-12-16; Michelle, of a peek at The Feast that turned the moment her turn ended: "the insight was not early enough to be actionable"): a Coffee reads one report ahead until two have turned, so through the drinker's next turn. 1: until the next report turns, as before */ this.fatesGone.push(c); this.fateCount = (this.fateCount || 0) + 1; this.fateNow = { card: c, for: d.idx }; this.market = 0; this.sale = 0; this.saleRate = 0; // last round's market, and any sale, is over
    this.log(`MARKET REPORT, round ${this.turnNo}: ${c.name.toUpperCase()}, turned by ${d.name}`);
    if (this.hooks && this.hooks.onFate) await this.hooks.onFate(this.fateNow, d); // the table turns the card over before anything happens
    const machine = d.artifacts.find((a) => a.key === 'enigma'); // Intercept: the Machine can cancel the Fate turned for its owner
    if (machine && await d.policy.useEnigma(this, d, c)) { d.artifacts.splice(d.artifacts.indexOf(machine), 1); d.discard.push(machine); this.fateNow.cancelled = true; this.log(`✦ the ENIGMA MACHINE intercepts ${c.name}: the message never goes out`); if (this.hooks && this.hooks.render) await this.hooks.render(); return; }
    this.market = c.market || 0; if (this.market) this.log(`THE MARKET turns ${this.market > 0 ? 'BULL' : 'BEAR'}: every Asset's price is $${Math.abs(this.market)}M ${this.market > 0 ? 'higher' : 'lower'} this round`); if (this.market < 0) this.bearHits();
    this.sale = c.sale || 0; this.saleRate = c.saleRate || 0; if (this.sale) this.log(`SPECIAL OFFER: every Asset costs ${this.m(this.sale)} less to buy this round`); if (this.saleRate) this.log(`SPECIAL OFFER: every Asset is ${Math.round(this.saleRate * 100)}% off this round`); // a sale lasts the round, like a market
    if (this.rules.reportWitness === 'all') { for (const q of this.players) this.witness(q, c, true); } else this.witness(d, c, true); await this.event(d, c); // OUR LADY APPEARS TO EVERYONE (2026-12-16): an apparition on the Market Report is witnessed by every player
    await this.reportTurned(c); // a vulnerability among the Market Reports
    this.turnCandle(c); if (this.betsNow.length && this.hooks && this.hooks.onBets) await this.hooks.onBets(this.betsNow); // (the pattern cards that settled on it, for the table to show: 2027-01-01) // its candle, a trend if it makes one, and the pattern cards waiting on it (2026-12-20, on trial)
    if (this.hooks && this.hooks.render) await this.hooks.render();
  }
  async openingPrayer() {
    const P = this.rules.prayer, rounds = []; let praying = [...this.players];
    while (praying.length > 1) { const rolls = praying.map((q) => ({ idx: q.idx, roll: this.roll() })); rounds.push(rolls); const top = Math.max(...rolls.map((r) => r.roll)); praying = praying.filter((q) => rolls.find((r) => r.idx === q.idx).roll === top); }
    const blessed = praying[0];
    // LIQUIDITY AS A HEAD START (trial, 2026-12-01; prayer.liq): the roll only decides who goes first (the highest), and each player
    // starts with `base` + `liq` coins for each point of their Trader's Ethos (to be called Liquidity). `candles`: lit for those who do not go first.
    const fast = this.players.filter((q) => q.trader && q.trader.first), lead = P.liq != null && fast.length === 1 ? fast[0] : blessed; // The Octobot's Eight Arms still take the first turn, whatever the dice say
    if (P.liq != null) { this.order = [lead, ...this.order.filter((q) => q !== lead)]; for (const q of this.players) { q.cash = ((P.base || 0) + P.liq * ((q.trader && q.trader.ethos) || 0)) * this.rules.rate; if (q !== lead) q.deeds = Math.min(3, P.candles || 0); } }
    else for (const q of this.players) { if (q === blessed) q.cash = P.windfall * this.rules.rate; else { q.cash = P.rest * this.rules.rate; q.deeds = Math.min(3, P.candles || 0); } }
    this.prayed = { rounds, blessed: blessed.idx, windfall: P.windfall * this.rules.rate, rest: P.rest * this.rules.rate, candles: P.candles || 0, first: P.liq != null ? lead.idx : null, quick: lead !== blessed, cash: this.players.map((q) => q.cash) };
    if (P.liq != null) this.log(`THE OPENING ROLL — ${rounds.map((r) => r.map((x) => `${this.players[x.idx].name} ${x.roll}`).join(', ')).join(' · again: ')}. ${lead.name} goes first${lead !== blessed ? ' (quicker, whatever the dice say)' : ''}. ${this.players.map((q) => `${q.name} starts with $${q.cash}M`).join('; ')}${P.candles ? `; ${this.players.filter((q) => q !== lead).map((q) => q.name).join(' and ')} with ${P.candles} candles lit` : ''}`); else
    this.log(`THE OPENING PRAYER — ${rounds.map((r) => r.map((x) => `${this.players[x.idx].name} ${x.roll}`).join(', ')).join(' · again: ')}. ${blessed.name}'s prayer is answered: $${this.prayed.windfall}M. The rest begin with $${this.prayed.rest}M and ${this.prayed.candles} candles lit`);
    if (this.hooks && this.hooks.onPrayer) await this.hooks.onPrayer(this.prayed);
    if (this.hooks && this.hooks.render) await this.hooks.render();
  }
  async run() {
    this.order = this.order || this.seatOrder();
    if (this.rules.prayer && !this.prayed) await this.openingPrayer();
    while (!this.over && this.turnNo < this.maxTurns) { this.turnNo++; if (this.rules.dailyDice) this.dice = this.diceFor(0); /* THE DAY'S DICE: the round's own, for its Market Report */ if (this.rules.fates && this.rules.fates.per !== 'turn') { if (this.turnNo >= (this.rules.marketFrom || 1)) { await this.flipFate(this.order[(this.turnNo - 1) % this.order.length]); this.checkWin(null); } else { const nx = this.nextFate(); this.log(`THE MARKET opens in round ${this.rules.marketFrom}${nx ? `: ${nx.name} is next` : ''}`); /* rules.marketFrom: nothing is turned before the market opens; who turns each report goes by the round's number, as before, so the second player turns the first */ } } for (const p of this.order) { if (this.over) break; this.active = p; if (this.rules.dailyDice) this.dice = this.diceFor(p.idx + 1); /* and each player's turn in it has its own */ if (this.rules.fates && this.rules.fates.per === 'turn') await this.flipFate(p); if (this.over) break; if (this.hooks && this.hooks.render) await this.hooks.render(); await this.turn(p); } }
    if (this.verbose) { this.lines.forEach((l) => console.log(l)); console.log(`END turn ${this.turnNo}: ${this.players.map((q) => `${q.name} $${q.pros}M net ($${q.cash}M cash)/${q.deeds}d`).join(' · ')}`); }
    return { winner: this.winner ? this.winner.name : null, winnerIdx: this.winner ? this.winner.idx : -1, turns: this.turnNo,
      players: this.players.map((q) => ({ name: q.name, recipe: q.recipe, trader: q.trader ? q.trader.key : null, starter: q.starter || null, pros: q.pros, cash: q.cash, paper: q.invest.reduce((s, a) => s + this.paperValue(a), 0), ...q.stats })) };
  }
}

// ── policies ──
export class RandomBot {
  constructor(rng) { this.rng = rng; }
  pickDraw(g, p, seen) { return seen[Math.floor(this.rng() * seen.length)]; }
  useHeart() { return this.rng() < 0.5; }
  acceptRose() { return this.rng() < 0.6; }
  discardOne(g, p) { return p.hand[Math.floor(this.rng() * p.hand.length)]; }
  useMiracle() { return this.rng() < 0.5; }
  placeBet(g, p, loc, offers) { return this.rng() < 0.5 ? offers[Math.floor(this.rng() * offers.length)] : null; }
  pawnCard(g, p) { return this.rng() < 0.3 ? p.hand[Math.floor(this.rng() * p.hand.length)] : null; }
  abduct(g, p, seats) { return this.rng() < 0.7 ? seats[Math.floor(this.rng() * seats.length)] : null; }
  visit(g, p, back) { return back.length && this.rng() < 0.5 ? back[Math.floor(this.rng() * back.length)] : null; }
  useSavingGrace(g, p, cards) { return this.rng() < 0.5 ? cards[Math.floor(this.rng() * cards.length)] : null; }
  coldMove(g, p) { return this.rng() < 0.3 ? p.invest[Math.floor(this.rng() * p.invest.length)] : null; }
  useEnigma() { return this.rng() < 0.5; }
  acceptGift() { return true; }
  acceptCan() { return true; }
  openCan() { return true; }
  dueDiligence() { return this.rng() < 0.5; }
  main(g, p) { const A = g.legalActions(p); return A[Math.floor(this.rng() * A.length)]; }
}
export class GreedyBot {
  // THE SLOT MACHINE: the bot gives in when it is behind (a person may not be so sensible). LOOSE CHANGE: a coin buys nothing else, and a
  // drink or a jackpot is worth more the sooner it comes (pt3-trial-loosechange.mjs: +2.6 points spent at once, +1.8 kept for when behind),
  // so with a purse and a machine that takes no money the bot spends one a turn from its first turn.
  pulls(g, p, lead) { if (g.rules.slot.once && !this.picks(g, p)) return false; /* nothing it wants that is not on the desk already */ if (g.rules.purse != null && !g.rules.slot.stake) return true; return !!lead && g.netWorth(p) < g.netWorth(lead); }
  // WHICH DRINK (2026-12-04). Until then a bot pressed Hopium Hops every time, and so did every trial. Measured, 20,000 games a line
  // (PLAYTEST3.md, "The vending machine in the trials"): Fluid80 Tea is worth two and a half points to the player whose rival holds
  // the Calamities (Devotion against Degen: 52.4% on Tea, 49.9% on Hops, 49.6% on Coffee); no button is worth more than another to
  // Degen; and from a shared deck Coffee is worth four (54.1% against a rival on Hops, Tea 50.4%), because the cards Insight passes
  // over there are the rival's next draws. So: Coffee from a shared deck (rules.sharedDeck); Tea when the rivals' decks were dealt five Calamities
  // or more between them (p.cal0: Degen has eight, Devotion two); Hops otherwise. A trait the machine can raise no further gives way
  // to the next. rules.botDrink: false is Hops every time, for the old lines of the trial files. The table's Coach is this bot,
  // and names the drink it would press.
  // THE GENERAL SHUFFLE, DEALT INTO A DECK EACH (2026-12-07) is "Hops otherwise": nobody knows how the set's seven Calamities fell
  // (g.calSet), and no button was worth more than another there (pt3-trial-shuffle.mjs --drinks, 40,000 games a pair: Coffee 50.3%
  // against Tea and 50.2% against Hops, Tea 49.8% against Hops).
  // DRINKS THAT WORK ONCE (2026-12-08): the Tea first, a shield against the next Calamity; then the Hops, for the next sale; then the Coffee,
  // unless its Trader looks at as many cards anyway (Marisol). Never one still on the desk. This is the order pt3-trial-strip.mjs was run in.
  // THE COFFEE'S BURY (rules.coffeeBury): what the next report does to p, less what it does to the best rival, in $M; bury it when p loses by it.
  fateHurts(g, p, n) { if (!n) return 0; const v = g.vul(p), hit = v && ((v.kind === 'report' && v.on === n.key) || (v.kind === 'market' && v.on === 'bear' && (n.market || 0) < 0)) ? (v.pay || (v.perAsset || 0) * p.invest.length || 50) : 0;
    const mkt = (q) => q.invest.reduce((t, a) => t + g.bonusIf(q, a, n.market || 0, n.key === 'godcandle'), 0) * 0.5; // half: it is a round's price, sold or not
    const harsh = (q) => (n.subtype === 'Calamity' ? 40 + (n.wreck ? Math.max(0, ...q.invest.map((a) => g.prosOf(a))) : 0) : 0);
    const rival = g.rivals(p).sort((a, b) => g.netWorth(b) - g.netWorth(a))[0];
    return hit + harsh(p) - mkt(p) - (rival ? harsh(rival) - mkt(rival) : 0); }
  buryFate(g, p, n) { return this.fateHurts(g, p, n) > 20; }
  picks(g, p) { const s = g.rules.slot || {}; if (s.once && s.once.energy === 'action') return g.legalActions(p).some((a) => a.t !== 'pass' && a.t !== 'pull') ? 'energy' : 'coffee'; // TWO DRINKS: the extra action when there is something to do with it, else a card
    if (s.once) return ['liquid80', 'energy', 'coffee'].find((k) => !g.drinkHeld(p, k) && !(k === 'coffee' && g.logos(p) >= s.once.coffee)) || null;
    if (g.rules.botDrink === false) return s.botPick || 'energy';
    const at = s.attr || {}, room = (k) => !s.stack || ((p.sips || {})[at[k]] || 0) < s.stack;
    const want = g.shared ? 'coffee' : g.calSet == null && g.rivals(p).reduce((n, q) => n + (q.cal0 || 0), 0) >= 5 ? 'liquid80' : 'energy';
    return room(want) ? want : ['energy', 'liquid80', 'coffee'].find(room) || want; }
  constructor() {}
  pickDraw(g, p, seen) { return [...seen].sort((a, b) => g.drawWorth(p, b) - g.drawWorth(p, a))[0]; }
  useHeart() { return true; }
  answerRemedy(g, p, c, by, fits) { return fits[0]; } // always: keeping them for frauds alone wins no more (pt3-trial-borrowed.mjs --part choice)
  acceptRose(g, p, by) { if (!g.rules.roseTruce) return true; const could = p.hand.some((c) => c.type === 'hazard' && g.canHit(by, c)); return !could || g.netWorth(p) > g.netWorth(by) + 100; } // THE ROSE AS A TRUCE: $20M is not worth holding back a Calamity, unless it is well ahead
  // She is saved for the Hail Mary unless that prayer has already been said.
  useMiracle(g, p, w) { if (w.kind === 'offer') return w.dice <= -50 || p.miracles >= 2; return true; } // a failed roll is always worth a second look; a poor offer, when it is well under or Miracles are plenty
  // The Prediction Market: take the contract that would win the game if there is one; otherwise the best
  // average, and only with money to spare for the turn's play.
  placeBet(g, p, loc, offers) {
    const stake = loc.stake * g.rules.rate, P = (i) => (g.rules.die + 1 - g.marketNeed(p, loc, i)) / g.rules.die;
    const winning = offers.filter((i) => p.cash - stake + loc.market[i][1] >= g.winAt).sort((a, b) => P(b) - P(a))[0];
    if (winning != null) return winning;
    if (p.liq < loc.stake + 2) return null;
    const best = [...offers].sort((a, b) => P(b) * loc.market[b][1] - P(a) * loc.market[a][1])[0];
    return P(best) * loc.market[best][1] > stake ? best : null;
  }
  // THE VISITOR's choice: she departs when a card worth more than two unknown ones lies in the discard pile (a called
  // Event to call again, an Asset it can afford, a Trader for an empty desk); otherwise she arrives.
  visit(g, p, back) {
    const worth = (c) => g.costOf(p, c) > p.liq || c.audit /* she does not go back for The Audit: the hand it opened has been seen */ ? 0 : c.type === 'event' ? 75 : c.type === 'asset' ? 50 : c.type === 'trader' ? (p.trader ? 5 : 60) : c.type === 'hazard' ? 35 : 20;
    const best = [...back].sort((a, b) => worth(b) - worth(a))[0];
    return best && worth(best) >= 60 ? best : null;
  }
  // THE VISITOR: takes its own Trader back when it is deep in scandal and can be seated again; otherwise the Trader of the rival who is ahead.
  abduct(g, p, seats) {
    const t = p.trader;
    if (seats.includes(p) && t && t.credNow != null && t.credNow <= t.cred - (seats.length > 1 ? 6 : 3) && p.liq >= g.costOf(p, t) + 1) return p;
    const rivals = seats.filter((q) => q !== p).sort((a, b) => g.netWorth(b) - g.netWorth(a));
    return rivals[0] || null;
  }
  // Pawns a card with nothing left to do: a Remedy with no trouble on the table, a Grace past the third candle, a second
  // Location, a Calamity with nobody to land on, a Trader no better than the one seated. Anything else is worth keeping.
  pawnCard(g, p) {
    const good = p.trader && (p.trader.credNow == null || p.trader.credNow >= p.trader.cred);
    const dead = (c) => (c.type === 'remedy' && !c.refresh && !c.rewind && !g.players.some((q) => q.hazards.length) && !(c.whistle && p.lastFraud))
      || (c.type === 'grace' && (p.deeds >= 3 || p.hailUsed || g.soulless(p)))
      || c.type === 'location'
      || (c.type === 'hazard' && !g.rivals(p).some((r) => g.canHit(r, c)))
      || (c.type === 'trader' && good && (c.liq || 0) <= (p.trader.liq || 0));
    return p.hand.find(dead) || null;
  }
  // Intercepts the weather that is not a plain windfall: Calamities and shake-ups.
  useEnigma(g, p, c) { return c.subtype === 'Calamity' || c.subtype === 'Ambiguity'; }
  // The market's offer: the bots turn down only the worst face (the full discount), and never an offer that wins the game.
  useLimit(g, p, a, o) { return o.dice < 0 && p.cash + o.price < g.winAt; } // the bots play it on any offer under the price (unless the offer wins the game anyway)
  takeOffer(g, p, a, o) { const T = g.rules.sellRoll; return p.cash + o.price >= g.winAt || !T.flat || o.dice > Math.min(...T.flat); }
  // Always saves the Trader, with the card that leaves the most Credibility.
  // The Catacombs. Brings an Asset up on the turn selling it beats everything else on offer; otherwise sends down the
  // most valuable Asset it is not about to sell.
  coldMove(g, p) {
    const sale = (a) => this.score(g, p, { t: 'sell', a, pros: true });
    let best = null, bs = -1; for (const a of g.legalActions(p)) { const s = this.score(g, p, a); if (s > bs) { bs = s; best = a; } }
    const up = p.invest.filter((a) => g.isCold(p, a) && a.bornTurn !== g.turnNo).sort((x, y) => sale(y) - sale(x))[0];
    if (up && sale(up) > bs) return up;
    const selling = best && best.t === 'sell' ? best.a : null;
    return g.hot(p).filter((a) => a !== selling).sort((x, y) => g.paperValue(y) - g.paperValue(x))[0] || null;
  }
  useSavingGrace(g, p, cards) { return [...cards].sort((a, b) => b.savingGrace - a.savingGrace)[0]; }
  // Takes the card only when it is worth more to them than the halo is to the giver (RULES.giftsAlwaysTaken: any card).
  acceptGift(g, p, c, from) { return g.rules.giftsAlwaysTaken || g.giftValue(p, c) >= g.haloWorth(from); }
  acceptCan(g, p, k, from) { return 35 >= g.haloWorth(from); } // a free shield, unless the halo it buys them is worth more
  openCan() { return true; } // a bot opens the can the first time it would help
  // Bottoms the weather that would hurt (the Enigma's rule), a Trader when a spare is already affordable, or a card too dear to play soon.
  dueDiligence(g, p, c) {
    if (c.type === 'event' && !c.played) return c.subtype === 'Calamity' || c.subtype === 'Ambiguity';
    if (c.type === 'trader') return !!p.trader && p.hand.some(c => c.type === 'trader' && g.costOf(p, c) <= p.liq);
    if (c.type === 'location') return !!p.location;
    return c.cost > p.liq + 3;
  }
  discardOne(g, p) { const order = { hazard: 0, remedy: 1, artifact: 2, trader: 3, grace: 4, asset: 5, event: 6 } /* an event in hand is a played one */; return [...p.hand].sort((a, b) => (order[a.type] ?? 9) - (order[b.type] ?? 9))[0]; }
  // ONE MONEY changes what a play is worth, so the bot counts in net worth ($M) now:
  //   · an investment (Asset, called Event) scores what it adds: value minus price, plus what it will earn
  //   · everything else (Calamities, Remedies, Relics, Graces, a switch of Trader) keeps its Playtest 2
  //     weight, less half its price — spending is now paid for out of the score
  //   · selling adds nothing by itself (the Asset already counted); the bot sells to take a bonus, to get
  //     out of something about to lose value, or to raise cash for a card it cannot afford
  // What a Relic is worth to p, in $M, over the `left` rounds the game probably has. Income is counted in
  // full; protection at the odds of the thing it stops (per player and round, from the sims: a Scandal or a
  // Fall about 0.08, a fraud about 0.02, any Calamity about 0.06); a card drawn at about $12M.
  relicWorth(g, p, c, left, earns) {
    const R = g.rules.rate, t = p.trader, pay = t ? (t.halo ?? 1) * R : 0, keep = t ? earns(t) * R : 0;
    const inScandal = !!t && t.credNow != null && t.credNow < t.cred;
    const miracle = c.apparition && (p.miracles || 0) < MIRACLE_MAX ? 12 : 0; // equipping an apparition is a Miracle
    const hand = (f) => p.hand.filter(f).length;
    let w = 0;
    if (c.cult) w = !t ? 5 : p.hand.some((x) => x.type === 'trader' && earns(x) > earns(t) + 0.5) ? 0 : (c.flock || 0) * R * left + (inScandal ? pay * left * 0.6 : 0.08 * left * pay);
    else if (c.key === 'skull') w = c.tithe ? c.tithe * R * left * 1.5 : (c.cut ?? 1) * R * (c.cutAll ? 0.45 : 0.22) * left;    // a player sells about once in five rounds
    else if (c.key === 'lottery') w = 150 * (1 - Math.pow(1 - 1 / g.rules.die, left));
    else if (c.key === 'geometry') w = 25 * hand((x) => x.type === 'event' && x.played) + 6 * left;
    else if (c.diamond) w = 25 * p.invest.length * (left >= 3 ? 1 : 0.4) + 10 * hand((x) => x.type === 'asset') * (left >= 4 ? 1 : 0) + 2;
    else if (c.key === 'rosary') w = (p.deeds < 3 ? 12 * hand((x) => x.type === 'grace') + 6 : 0) + (g.buff('rosary') && !g.soulless(p) ? 8 * Math.min(left, 5) : 0); // buffed: a candle kept is most of another prayer
    else if (c.key === 'map') w = 12 * (p.invest.length + hand((x) => x.type === 'asset') * 0.5);
    else if (c.key === 'tattoo') w = inScandal && !g.hasHaz(p, 'escandalo') ? pay * left : 0.08 * left * pay * 2;
    else if (c.noStrikes) w = t ? 0.08 * left * (pay * 2 + (inScandal ? keep * 3 : 0)) : 0;
    else if (c.key === 'shroud') w = t ? (inScandal ? 0.08 : 0.02) * left * keep * 3 : 0;
    else if (c.key === 'heart') w = 0.06 * left * 70;
    else if (c.stop) w = 9 * left * (p.invest.length || hand((x) => x.type === 'asset') ? 1 : 0.5); // Stop Loss: about $12M a sale, most rounds
    else if (c.wards) w = 0.02 * left * 70 * c.wards.length * (c.wards.includes('rug') && !p.invest.length ? 0.7 : 1) + (c.pathos && t ? 0.06 * left * 70 * c.pathos / g.rules.die : 0);
    else if (c.key === 'enigma') w = 3 * left;
    else if (c.key === 'catedral') w = 10 * left * (p.invest.length || hand((x) => x.type === 'asset') ? 1 : 0.6); // The Chart Cathedral as a Relic (2026-12-03): the better of two offers on every sale, and $25M a candle
    else if (c.slots) { const waiting = p.hand.filter((x) => x.type === 'artifact' && !x.slots && !x.noSlot && x !== c); w = g.relicsHeld(p).length >= 2 && waiting.length ? Math.max(...waiting.map((x) => this.relicWorth(g, p, x, left, earns))) : 2; }
    return w + miracle;
  }
  // THE LAST TURN (rules.lateSense, 2027-01-01; Michelle: "the Coach advises me to buy assets on my last turn, when the Octobot has already surpassed 1
  // billion dollars. I can't sell the assets on this same last turn"). Once anyone is at the goal the round is played out and the game ends, so a play
  // is worth only the cash it brings before then. Returns a score for a play that is judged that way: -1 for one that can bring none (an Asset that
  // cannot be sold today, a seed, a bet, a Relic with nothing left to do), what a sale brings in, or null to score it as usual.
  late(g, p, a) {
    if (g.rules.lateSense === false || g.rules.countAssets || !g.rules.finishRound || p.extraTurns > 0 || !g.players.some((q) => g.netWorth(q) >= g.winAt)) return null;
    const R = g.rules.rate, rivals = g.rivals(p), toCome = !!g.order && g.order.indexOf(p) < g.order.length - 1, sells = p.invest.some((x) => x.bornTurn < g.turnNo || g.quick(p, x));
    const rescue = p.invest.some((x) => x.gamble || ASSET_RISK[x.key] === 'speculative') || p.hazards.some((h) => h.pile); // what her Favor, or a cleared Trap, could still turn into cash
    if (a.t === 'sell') { const x = a.a, bonus = g.saleBonusFor(p, x), need = Math.max(0, ...rivals.map((q) => g.netWorth(q))) - p.cash, shorted = x.shortBy != null && !g.bullMarket() ? 100 : 0;
      if (x.gamble && a.pros) { const P = g.gambleOdds(p, x), win = x.pros + bonus; return Math.max(0, P * win + (1 - P) * (x.bust || 0) - shorted + (win >= need ? 300 * P : 0)); }
      return Math.max(0, (x.gamble ? x.cash * R : Math.max(0, g.prosOf(x) + bonus)) + g.ethosBonus(p) - shorted); }
    if (a.t === 'payclear') return a.h && a.h.pile ? null : -1;
    if (a.t !== 'play') return null;
    const c = a.c;
    if (c.type === 'asset') return g.quick(p, c) && g.prosOf(c) + g.saleBonusFor(p, c) > g.costOf(p, c) * R ? g.prosOf(c) + g.saleBonusFor(p, c) - g.costOf(p, c) * R : -1;
    if (c.pattern) return !c.pattern.does ? -1 : c.pattern.does === 'mine' ? (sells ? null : -1) : c.pattern.does === 'theirs' ? (toCome && rivals[0].invest.length ? null : -1) : null;
    if (c.short) return toCome && rivals.some((q) => q.invest.length) ? null : -1;
    if (c.type === 'hazard') return toCome || (c.hit && c.key !== 'rug') || (c.key === 'rug' && rivals.some((q) => { const hot = g.exposed(q), x = hot[hot.length - 1]; return x && p.shorts.some((s) => s.on === x); })) ? null : -1;
    if (c.apparition) return null; // an Epiphany is one more action
    if (c.type === 'event') return c.lights ? (rescue ? null : -1) : c.standing || c.audit || c.bloom || c.candle || (c.choice && c.trust && !(a.choice && a.choice.cash)) ? -1 : null;
    if (c.type === 'grace') return c.box || rescue ? null : -1;
    if (c.type === 'artifact') return sells && (c.stop || c.key === 'catedral' || c.key === 'skull') ? null : -1;
    if (c.type === 'remedy') return c.pays || p.hazards.some((h) => h.pile) || (a.choice && a.choice.rewind && a.choice.rewind.type === 'event') ? null : -1;
    return null; }
  score(g, p, a) {
    if (a.t === 'lastprayer') return 1e6; // THE LAST PRAYER: in the final round, and behind, nothing else wins (above every other play: 99 lost it to two plays rated higher)
    { const last = this.late(g, p, a); if (last != null) return last; }
    const R = g.rules.rate, nw = (q) => g.netWorth(q);
    const counts = g.rules.countAssets || g.narrative(p); // do this player's unsold Assets count toward the goal?
    const lead = [...g.rivals(p)].sort((x, y) => nw(y) - nw(x))[0];
    const left = Math.max(1, Math.min(6, Math.ceil((g.winAt - Math.max(nw(p), nw(lead))) / 90))); // rounds the game probably has left
    const wins = (gain) => (nw(p) + gain >= g.winAt ? 9999 : 0);
    const price = a.t === 'play' ? g.costOf(p, a.c) * R : 0;
    const spend = price * 0.5;
    // THE NERVE A CALAMITY WILL REALLY MEET (rules.botNerve, 2026-12-04): the target's number as the roll counts it (Game.nerveOf: the
    // Tea, a Relic and the Lucky Streak included). Until then the bots read the number printed on the Trader. And since a Calamity
    // that Nerve turns away comes back with its price (rules.nerveBack), that share of the price is not spent: added back at the end.
    const nerveOn = (t) => (!t.trader ? 0 : g.rules.botNerve === false ? t.trader.eq || 0 : Math.min(g.rules.die, g.nerveOf(t)));
    const earns = (t) => t.liq + (t.halo ?? 1) * 0.75 + (t.narrative ? (t.premium ?? 50) / 20 : t.hype ? 2.5 : t.key === 'unicornio' ? (t.ciPay ?? 25) / g.rules.rate * 0.8 : 0) + (t.key === 'diablito' ? (t.wager || 0) * 0.5 : 0) + (t.key === 'bot' ? (t.speed || t.draws > 1 ? 2.5 : t.arms !== false ? 1.5 : 0) : 0) + (t.key === 'abuela' ? 1 : 0) + (t.key === 'prospector' ? (t.discount ?? 1) * 0.5 : 0) + (t.bearish ? 1 : 0); // what a Trader brings in a turn, abilities that pay included (so the bot does not trade Eugene away for less)
    const winningFaces = g.odds(p); const hailEV = (winningFaces / HAIL_DIE_SIDES) * 200;
    let s = 0;
    if (a.t === 'play' && a.c.type === 'event' && a.c.played) {
      const ev = g.eventPayout(p, a.c);
      const wait = a.c.bloom ?? (a.c.choice && !(a.choice && a.choice.cash) ? a.c.trust : null); // rounds until it pays, if it is planted or put in trust
      const gain = a.choice && a.choice.cash ? a.c.cash * R : wait ? (left >= wait ? ev * 0.75 : 0) - price : ev - price;
      s = gain - (a.c.rivalsCollect ? a.c.rivalsCollect * R * g.rivals(p).length * 0.5 : 0) + (wait ? 0 : wins(gain));
      if (a.c.candle && wait && left >= wait && p.deeds < 3 && !p.hailUsed && !g.soulless(p)) s += 20; // The Nativity: the candle it lights is worth about a third of a Grace played now
      if (a.c.standing) s = left >= 3 ? 45 - spend : 0; // Back to the 80s: one more card to choose from at every draw, if there are draws left to make
    }
    if (a.t === 'play' && a.c.short) s = 0.6 * a.c.short * R * 0.8 - spend;
    if (a.t === 'play' && a.c.pattern && a.c.pattern.does) { const P = a.c.pattern, r = g.rivals(p)[0]; // one that happens at once: what it is worth now
      s = P.does === 'collect' ? P.n - spend : P.does === 'take' ? 2 * Math.min(r.cash, P.n) - spend : (P.does === 'mine' ? p.invest.length || p.hand.some((x) => x.type === 'asset') : r.invest.length) ? P.n * 0.8 - spend + (P.does === 'mine' && p.invest.some((x) => x.bornTurn < g.turnNo) ? 300 : 0) /* before the sale it adds to, not after (2027-01-01) */ : -1; }
    else if (a.t === 'play' && a.c.pattern) { const P = a.c.pattern, n = g.foresees(p) && g.nextFate(); let sure = null; // A PATTERN CARD: its odds (designs.js), or what a Coffee shows of the next candle
      if (n && n.key !== 'holyroller') { const nc = g.candleColour(n); if (nc === P.want || (P.want === 'move' && nc !== 'D')) sure = true; else if (nc === P.stop || P.within === 1) sure = false; }
      s = sure === true ? a.c.pays - spend : sure === false || g.roundsLeft() < 2 ? -1 : P.odds * a.c.pays * 0.8 - spend; } // THE SHORT: it pays about half the time (PLAYTEST3.md)
    // LOST SOUL takes no action, so it is played first in the turn (just under a coin for the machine) or held. Held while it would light
    // one candle and could light two (ahead in cash, room on the shrine, rounds to go), unless a candle would end a scandal now.
    if (a.t === 'play' && a.c.lights) { const n = g.candlesFrom(p, a.c), scandal = !!p.trader && p.trader.credNow != null && p.trader.credNow < p.trader.cred && !g.hasHaz(p, 'escandalo');
      const most = a.c.lights === 'dead' ? 2 : a.c.behind; // Day of the Dead is held for a second Calamity in the pile, as Lost Soul is for the second candle
      s = !n ? 0 : most && n < most && n < 3 - p.deeds && left > 2 && !scandal ? 0 : 90 + n; }
    if (a.t === 'play' && a.c.audit) { const t = g.rivals(p).find((r) => r.hand.length); s = t && this.auditOdds(g, p, t) >= 0.5 ? 90 : 0; } // THE AUDIT takes no action: played first in the turn while the rival's hand more likely than not holds a Calamity, and held otherwise
    if (a.t === 'uncork') s = p.deeds === 2 && !p.hailUsed ? 52 : 0;
    if (a.t === 'sellgrace') s = 20 + p.trader.graceSale * R * 0.5;
    if (a.t === 'sell') {
      const x = a.a; const paper = g.paperValue(x); const bonus = g.saleBonusFor(p, x);
      const dear = p.hand.some((c) => (c.type === 'asset' || (c.type === 'event' && c.played)) && g.costOf(p, c) * R > p.cash && g.costOf(p, c) * R <= p.cash + paper);
      if (x.gamble && a.pros) { const P = g.gambleOdds(p, x); const edge = P * (x.pros + bonus) + (1 - P) * (x.bust || 0) - paper;
        s = nw(p) - paper + x.pros + bonus >= g.winAt ? 60 + 100 * P : edge > 0 ? 20 + edge : 0; }
      else { const fading = x.ripe && g.turnNo - x.bornTurn >= 2 ? 50 : 0; const earning = ((x.income || 0) * R + (x.grow || 0)) * left;
        s = bonus + fading - earning + (dear ? 22 : 0) + wins(bonus);
        if (x.swing) s = g.swingPeak(x) ? s + (x.swing - x.pros) : g.swingWait(p, x) > 0 ? -1000 + wins(bonus) : s; } // FOREX on paper: sold at a peak (it is $100M less next round), kept between two
      // CASH ONLY: the Asset counts for nothing until it is sold, so the sale itself is the gain.
      if (!counts) { const cashNow = x.gamble && !a.pros ? x.cash * R : null;
        if (x.gamble && a.pros) { const P = g.gambleOdds(p, x); s = P * (x.pros + bonus) + (1 - P) * (x.bust || 0) + (p.cash + x.pros + bonus >= g.winAt ? 40 * P : 0); }
        else { const v = (cashNow ?? Math.max(0, g.prosOf(x) + bonus)) + g.ethosBonus(p) + g.sellTiming(p); const ripening = x.ripe && g.turnNo - x.bornTurn < 2 ? 100 : 0; const waiting = x.gem && p.deeds < 3 && p.deeds >= 2 ? 100 : 0;
          s = v - 10 - ripening - waiting - Math.min(v * 0.4, ((x.income || 0) * R + (x.grow || 0)) * 1.5) + (p.cash + v >= g.winAt ? 9999 : 0);
          // FOREX between two peaks is kept for the next one, unless the sale wins the game or this round's market is worth the wait (swingWait).
          // The round's market is weighed once, there: under `ripening` it was weighed twice (the price and sellTiming), and the bot sold Pork
          // Bellies a round early in a bull market, almost a quarter of its sales (PLAYTEST3.md, "Forex for Pork Bellies").
          if (x.swing && !cashNow && g.swingWait(p, x) > 0) s = p.cash + Math.max(0, g.prosOf(x) + bonus) + g.ethosBonus(p) >= g.winAt ? 9999 : -1000; } }
    }
    if (a.t === 'play' && a.c.type === 'asset') {
      const x = a.c; const now = x.gamble ? x.cash * R : x.ripe ? 50 : x.swing ? x.pros : x.perp ? x.pros * 2 : x.bullOnly ? x.pros * 0.55 /* Fine Art waits for a bull market */ : x.pros;
      const P = x.gamble ? g.gambleOdds(p, x) : 0;
      const later = (x.income || 0) * R * left + (x.grow || 0) * left + (x.ripe && left >= 2 ? 100 : 0) + (x.swing && left >= 2 ? x.swing - x.pros : 0) + (x.gamble ? Math.max(0, P * x.pros + (1 - P) * (x.bust || 0) - now) : 0) + (x.gem && p.deeds >= 2 ? 100 : 0);
      s = counts ? 25 + (now - price) + later * 0.7 + (p.trader && p.trader.tellAfter ? 0 /* it does not count this round (2026-12-07): buying it cannot be the winning play */ : wins(now - price)) : 25 + (now - price) * 0.6 + later * 0.7; // cash only: the profit is a second action away
      const cp = g.comp(p, x.key); if (cp) s += cp.kind === 'sale' ? cp.amount * 0.6 : 25; if (x.set && p.invest.some((y) => y.set === x.set)) s += SET_BONUS * 0.6; // a companion, or the second card of a set
    }
    if (a.t === 'play' && a.c.type === 'hazard') s = (a.choice.target === lead && nw(lead) > nw(p) ? 70 + nw(lead) / 20 : 15) - (a.choice.target.trader ? nerveOn(a.choice.target) * 4 : 0) - spend - (a.choice.target.truce && a.choice.target.truce.lit && a.choice.target.truce.with === p.idx ? 45 : 0); // breaking a Rose's truce gives up its protection (2026-12-18)
    // A fraud is worth what it takes: the Asset it zeroes, the cash it moves (twice over when it comes to you).
    if (a.t === 'play' && a.c.type === 'hazard' && a.c.hit) { const t = a.choice.target; const take = a.c.key === 'rug' ? g.prosOf(g.exposed(t)[g.exposed(t).length - 1]) * 0.7 : a.c.steal ? Math.min(a.c.steal, t.cash) * 2 : Math.min(a.c.loss || 0, t.cash);
      s = take * (1 - (t.trader ? nerveOn(t) / g.rules.die : 0)) * 0.7 - spend; }
    if (a.t === 'play' && a.c.key === 'rug') { const hot = g.exposed(a.choice.target), x = hot[hot.length - 1], mine = x && p.shorts.find((c) => c.on === x); if (mine) s += mine.short * R; } // short it, then pull the rug
    if (a.t === 'sell' && a.a.shortBy != null && s < 9000 && !g.bullMarket()) s -= 60; // a shorted Asset: selling outside a bull market pays the rival
    const inGood = p.trader && (p.trader.credNow == null || p.trader.credNow >= p.trader.cred);
    const haloWorth = g.rules.deedCandle ? (g.rules.earnedHalo ? g.haloWorth(p) : 0) : g.rules.earnedHalo && inGood && !p.trader.earned && left >= 3 ? R * (left - 1) * (g.rules.income ? 0.75 : 0.25) : 0; // what an earned halo will pay (or, with deedCandle, what the candle is worth)
    if (a.t === 'play' && a.c.type === 'remedy') { const mine = a.choice.target === p; s = (mine ? 80 : 8 + (haloWorth ? haloWorth - 30 : 0)) - spend; }
    if (a.t === 'play' && a.c.rewind) { const b = a.choice.rewind; // worth what the card it brings back is worth to play again
      s = (b.type === 'event' ? 70 : b.type === 'asset' ? 45 : b.type === 'trader' ? (p.trader ? 5 : 40) : b.type === 'hazard' ? 35 : 20) - spend - g.costOf(p, b) * R * 0.5; }
    if (a.t === 'gift' && !a.c) { const avg = p.hand.reduce((t, c) => t + (c.type === 'event' ? 80 : c.type === 'asset' ? 60 : c.type === 'hazard' ? 40 : 25), 0) / p.hand.length; s = haloWorth ? haloWorth * g.rules.giftKeen - avg * 0.6 : 0; }
    else if (a.t === 'gift') { const c = a.c; const to = [...g.rivals(p)].sort((x, y) => nw(x) - nw(y))[0];
      const dead = (c.type === 'trader' && p.trader && earns(c) <= earns(p.trader) + 0.5) || (c.type === 'remedy' && !c.refresh && !c.rewind && !p.hazards.length && !(c.whistle && p.lastFraud)) || (c.type === 'grace' && (p.deeds >= 3 || p.hailUsed || g.soulless(p))) || (c.type === 'location' && !!p.location) || (c.type === 'artifact' && g.relicsHeld(p).length >= g.relicSlots(p));
      const keep = dead ? 0 : c.type === 'event' ? 80 : c.type === 'asset' ? 60 : 25; // what the card is worth to keep
      const taken = g.rules.giftsAlwaysTaken || g.giftValue(to, c) >= haloWorth; // a refused offer wastes the turn: do not make one
      s = haloWorth && taken ? haloWorth * g.rules.giftKeen - keep - g.giftValue(to, c) * 0.5 : 0; }
    if (a.t === 'play' && a.choice && a.choice.refresh) { const dead = p.hand.filter((c) => c !== a.c && c.type !== 'event' && c.cost > p.liq + 1).slice(0, a.c.refresh); a.choice.discards = dead; s = 28 + 10 * dead.length; }
    // A Relic is worth what it will do over the rounds left (relicWorth, below), scored like an Asset bought
    // for what it will earn. With both slots full it must beat the weakest Relic it would push out.
    if (a.t === 'play' && a.c.type === 'artifact') { const worth = this.relicWorth(g, p, a.c, left, earns);
      if (!a.c.slots && !a.c.noSlot && g.relicsHeld(p).length >= g.relicSlots(p)) { const out = [...g.relicsHeld(p)].sort((x, y) => this.relicWorth(g, p, x, left, earns) - this.relicWorth(g, p, y, left, earns))[0];
        a.choice = { ...(a.choice || {}), drop: out }; s = (worth - this.relicWorth(g, p, out, left, earns) - 15) * 0.7 - spend; }
      else s = 25 + worth * 0.7 - price * 0.6; }
    if (a.t === 'play' && a.c.type === 'location') s = p.location ? 0 : 58 - spend + (a.c.pawn ? 12 : 0); // never tear a standing place down for another
    if (a.t === 'play' && a.c.type === 'grace') s = (g.rules.candleIncome ? g.rules.candleIncome * g.rules.rate * 4 : 0) + (g.rules.candleSale ? g.rules.candleSale * 4 : 0) /* CANDLES WORTH MORE (trial): what a lit candle brings in, about four turns of it */ + (!p.hailUsed ? 57 - p.deeds * 4 : 2) + (a.c.key === 'rose' && g.rules.roseLit ? 15 : 0) + (a.c.key === 'rose' && !g.rules.roseLit && g.rules.roseGift ? 25 - g.rules.roseGift - (p.roseRefused != null && g.turnNo - p.roseRefused < 3 ? 200 : 0) : 0) /* THE ROSE: two candles, for $50M handed to the rival */ - spend + (a.c.abduct && a.c.abduct !== 'own' && g.rivals(p).some((r) => r.trader) ? 22 : 0) + (a.c.visit ? 15 : 0) + (a.c.box ? 20 : 0) /* THE OFFERING: the box */ + (a.c.holds && g.holdable(p).length ? this.holdPick(g, p, g.holdable(p)).bonus : 0); /* PURGATORY: the hold */
    if (a.t === 'play' && a.c.type === 'trader') s = !p.trader ? 72 + earns(a.c) * 3 : (p.trader.credNow < p.trader.cred && (a.c.credNow ?? a.c.cred) > p.trader.credNow ? 46 : earns(a.c) > earns(p.trader) + 0.5 && left >= 3 ? 75 : 0) - spend;
    if (a.t === 'play' && a.c.key === 'escandalo' && a.choice && !a.choice.target.trader) s = 5;
    if (a.t === 'play' && a.choice && a.choice.polish) s = (p.trader && p.trader.credNow < p.trader.cred && !g.hasHaz(p, 'escandalo') ? 42 : 0) - spend;
    // A CAN ON THE DESK. Worth an action on a quiet turn, more with something to lose. The flavour is taste (`mix`).
    // (Sim, 6,000 games: a bot that uses the machine beats one that never does in about 53%.)
    if (a.t === 'can') { const mix = ((p.idx + 1) * 31 + g.turnNo * 17 + a.k.length * 13) % 7 * 2;
      s = 37 + Math.min(75, p.cash) * 0.2 + (p.invest.length ? 10 : 0) + mix; }
    if (a.t === 'candle') { const t = p.trader, scandal = !!t && t.credNow != null && t.credNow < t.cred; s = (!p.hailUsed ? 57 - p.deeds * 4 : scandal ? 30 : 2) + (scandal ? 15 : 0); } // the machine's candle: scored like a Grace in hand
    if (a.t === 'treat') { const mine = p.hand.filter((c) => c.type === 'hazard'); // not the can that would stop its own Calamities
      s = haloWorth && a.target.policy.acceptCan && (a.target.policy.human || 35 >= haloWorth) ? haloWorth * g.rules.giftKeen - 2 - (a.k === 'energy' ? mine.length * 6 : mine.filter((c) => g.canCovers(a.k, c)).length * 18) : 0; }
    if (a.t === 'payclear') s = 66 - 3 * R * 0.5 + (a.h.key === 'trap' ? (a.h.pile || 0) * R : 0);
    if (a.t === 'hail') s = nw(p) + 200 >= g.winAt ? (winningFaces >= 3 ? 90 : 30) : winningFaces >= 4 ? 72 : lead && nw(lead) >= g.winAt - 150 ? 45 : hailEV / 4;
    if (a.t === 'play' && a.c.type !== 'asset' && g.comp(p, a.c.key)) s += 25; // the Trader's own companion card
    if (a.t === 'pull') s = this.pulls(g, p, lead) ? 96 : 0; // before anything else: it costs no action, and an energy drink is one more
    if (a.t === 'pass') s = 1;
    if (a.t === 'play' && a.c.apparition && g.active === p && (g.rules.apparitionGift || '').startsWith('action')) s += 18; // an apparition gives its action back
    if (a.t === 'play' && a.c.type === 'hazard' && g.rules.nerveBack === 'refund' && g.rules.botNerve !== false && a.choice.target.trader) s += spend * (nerveOn(a.choice.target) / g.rules.die); // what Nerve turns away comes back with its price
    return s;
  }
  // THE VENDING MACHINE: scored with the other actions (score, below).
  // TRADING. Offer the card that is worth most more to the rival than to me, if the gap is rules.trade.min or more, at the price that
  // splits the gap. Buy when it leaves me a gain, and one no smaller than the seller's: in a race of two, their gain is my loss.
  proposeTrade(g, p) { const r = g.rivals(p)[0], min = g.rules.trade.min ?? 50, R = g.rules.rate; let best = null;
    for (const { c, held } of g.tradeable(p)) { if (c.shortBy != null) continue; const vs = g.tradeWorth(p, c, held), vb = g.tradeWorth(r, c, held), S = vb - vs; if (!(S >= min) || (best && S <= best.S)) continue; const price = Math.round((vs + S / 2) / 10) * 10; if (r.cash >= price + (held ? 0 : g.costOf(r, c) * R)) best = { S, c, price }; }
    return best; }
  acceptTrade(g, p, seller, c, price, held) { const vb = g.tradeWorth(p, c, held), vs = g.tradeWorth(seller, c, held); return vb - price > 0 && vb - price >= price - vs && p.cash >= price + (held ? 0 : g.costOf(p, c) * g.rules.rate); }
  // THE SHORT: which of the rival's Assets. The one a Rug Pull in hand or Paper Hands will take, else a gamble, else the dearest.
  // THE AUDIT. What the deck lists and the table show: how likely rival t's hand is to hold a Calamity. Their deck's Calamities at the deal
  // (t.cal0), less the ones seen since (in their discard pile, or lying on this player's desk), over the cards of theirs not yet seen. In the
  // General shuffle from one shared deck (rules.sharedDeck) the deck and the pile are everyone's, and the bot's own hand is known to it too.
  // DEALT (g.calSet, 2026-12-07): nobody knows how the set's Calamities fell between the decks. The ones not yet seen (in a discard
  // pile, on a desk, in the bot's own hand) are somewhere among every deck's undrawn cards and the rivals' hands.
  auditOdds(g, p, t) { const haz = (L) => L.filter((x) => x.type === 'hazard').length;
    if (g.calSet != null) { const seen = g.players.reduce((n, q) => n + haz(q.discard) + q.hazards.length, 0) + haz(p.hand), cal = Math.max(0, g.calSet - seen);
      const unknown = g.players.reduce((n, q) => n + q.deck.length + (q === p ? 0 : q.hand.length), 0); let none = 1; for (let i = 0; i < t.hand.length; i++) none *= Math.max(0, unknown - cal - i) / Math.max(1, unknown - i); return 1 - none; }
    const seen = g.shared ? haz(t.discard) + g.players.reduce((n, q) => n + q.hazards.length, 0) + haz(p.hand) : haz(t.discard) + p.hazards.filter((h) => h.owner === t).length + p.discard.filter((x) => x.type === 'hazard' && x.owner === t).length;
    const cal = Math.max(0, (t.cal0 || 0) - seen), unknown = t.deck.length + t.hand.length; let none = 1; for (let i = 0; i < t.hand.length; i++) none *= Math.max(0, unknown - cal - i) / Math.max(1, unknown - i); return 1 - none; }
  auditPick(g, p, cals) { const order = ['scam', 'infierno', 'rug', 'hack', 'trap', 'taxman', 'escandalo']; return [...cals].sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key))[0]; } // the one it would least like played on it
  // PURGATORY: which of the rival's Assets waits. The one worth most at next round's market. `bonus` is what the hold adds to the card's
  // score: most when it keeps the rival from selling their way to the goal on their next turn.
  holdPick(g, p, list) { const r = list[0].q; const sellable = list.filter(({ a }) => !a.gamble); const all = r.cash + sellable.reduce((s, { a }) => s + g.saleValue(a), 0);
    const best = [...list].sort((x, y) => (g.saleValue(y.a) + Math.max(0, g.nextBonusFor(r, y.a) || 0)) - (g.saleValue(x.a) + Math.max(0, g.nextBonusFor(r, x.a) || 0)))[0];
    const stops = all >= g.winAt && all - g.saleValue(best.a) < g.winAt; return { a: best.a, bonus: stops ? 70 : (g.nextBonusFor(r, best.a) || 0) > 0 ? 25 : 10 }; }
  shortPick(g, p, list) { const rug = p.hand.some((c) => c.key === 'rug'); const sc = ({ q, a }) => { const hot = g.exposed(q), last = hot[hot.length - 1] === a; return (last && (g.hasHaz(q, 'paperhands') || (rug && !g.warded(q, 'rug'))) ? 1000 : 0) + (a.gamble ? 200 : 0) + g.paperValue(a); }; return list.length ? [...list].sort((x, y) => sc(y) - sc(x))[0].a : null; }
  // THE BOT TIMES THE MARKET (2026-12-03, with rules.forecast). It does not sell an Asset into a round that the next one beats by
  // $50M or more for that Asset. It sells all the same when the Asset is a gamble or is fading, when a bear market next round would
  // liquidate it, when the game ends with this round (someone is at the goal already), or when selling everything it may would win.
  // FOREX (2026-12-12) between two peaks is kept for the next one (swingWait), forecast or none, with the same two ways out as below; at a peak it
  // is not kept for a better market, since next round it is $100M less. The table's Coach reads this: it says "Hold Forex" where the score alone
  // (-1000, in score) would have left a sale at the head of its list.
  holdsFor(g, p, a) { if (a.t !== 'sell' || !a.pros) return false; const x = a.a;
    if (x.swing) { if (!(g.swingWait(p, x) > 0)) return false; }
    else { if (!g.foresees(p) || x.gamble || x.ripe || g.nextKills(p, x)) return false; // only a seller who can see next round (a Coffee) holds for it
      const next = g.nextBonusFor(p, x); if (next == null || next - g.saleBonusFor(p, x) < 50) return false; }
    if (g.players.some((q) => g.netWorth(q) >= g.winAt)) return false;
    const all = g.legalActions(p).filter((y) => y.t === 'sell' && y.pros && !y.a.gamble).reduce((sum, y) => sum + g.saleValue(y.a), 0); return p.cash + all < g.winAt; }
  main(g, p) {
    const A = g.legalActions(p);
    let best = null, bs = -1;
    for (const a of A) { if (this.holdsFor(g, p, a)) continue; const s = this.score(g, p, a); if (s > bs) { bs = s; best = a; } }
    return best;
  }
}

// ── CLI ──
const ARGV = typeof process !== 'undefined' && process.argv ? process.argv.slice(2) : [];
const args = Object.fromEntries(ARGV.map((a, i, arr) => (a.startsWith('--') ? [a.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true] : [])).filter((x) => x.length));
export function playOne({ seed = 1, nPlayers = 3, bots = null, decks = null, starters = null, verbose = false, rotate = 0, rules = {} }) {
  const kinds = (bots || 'greedy,greedy,greedy,greedy'.split(',').slice(0, nPlayers).join(',')).split(',').slice(0, nPlayers);
  const recs = (decks || 'devotion,degen,devotion,degen').split(',');
  const sts = starters ? starters.split(',') : [];
  const players = kinds.map((k, i) => ({ name: `${k.toUpperCase()} ${'ABCD'[i]}`, recipe: recs[i % recs.length], starter: sts[i] || null, policy: k === 'random' ? new RandomBot(makeRng(seed * 31 + i)) : new GreedyBot() }));
  for (let r = 0; r < rotate; r++) players.push(players.shift());
  return new Game({ players, seed, verbose, rules });
}
if (typeof process !== 'undefined' && process.argv[1] && process.argv[1].endsWith('pt3-sim.js')) {
  const games = +(args.games || 1000); const seed = +(args.seed || 1); const nPlayers = +(args.players || 2);
  const rules = {}; for (const k of ['rate', 'goal', 'start', 'crash']) if (args[k] != null) rules[k] = +args[k]; if (args.rug) rules.rugFreezes = true; if (args.assets) rules.countAssets = true; if (args.sudden) rules.finishRound = false; if (args.nostrikes) rules.calamityStrikes = false; if (args.noattrs) rules.attrs = false; if (args.noprayer) rules.prayer = null; if (args.nofates) rules.fates = null; if (args.notrade) rules.trade = null; if (args.nobar) rules.bar = false; if (args.leave) rules.disgrace = null; if (args.oneaction) { rules.slots = 0; rules.draws = 1; } if (args.income) { rules.income = true; if (args.start == null) rules.start = 5; } if (args.d6) rules.die = 6; if (args.nohalo) rules.earnedHalo = false; if (args.takeall) rules.giftsAlwaysTaken = true; if (args.blind) rules.giftBlind = true; if (args.keen != null) rules.giftKeen = +args.keen; if (args.candlehalo) { rules.earnedHalo = true; rules.candleHalo = true; } if (args.fuse) rules.scandalFuse = true; if (args.shareddeck) rules.sharedDeck = true;
  if (args.verbose) { await playOne({ seed, nPlayers, bots: args.bots, decks: args.decks, starters: args.starters, rules, verbose: true }).run(); process.exit(0); }
  const res = { first: 0, recipeWins: {}, recipeGames: {}, seatWins: [0, 0, 0, 0], turns: [], endTrader: {}, startTrader: {}, s: {}, noWin: 0, wCash: 0, wPaper: 0, n: 0 };
  for (let i = 0; i < games; i++) {
    const r = await playOne({ seed: seed + i, nPlayers, bots: args.bots, decks: args.decks, starters: args.starters, rules, rotate: i % nPlayers }).run();
    for (const p of r.players) res.recipeGames[p.recipe] = (res.recipeGames[p.recipe] || 0) + 1;
    if (!r.winner) { res.noWin++; continue; }
    const wp = r.players.find((p) => p.name === r.winner); res.recipeWins[wp.recipe] = (res.recipeWins[wp.recipe] || 0) + 1; res.wCash += wp.cash; res.wPaper += wp.paper; res.n++;
    res.seatWins[(r.winnerIdx + nPlayers - (i % nPlayers)) % nPlayers]++; res.turns.push(r.turns); if (r.winnerIdx === 0) res.first++;
    for (const p of r.players) { const O = res.startTrader[p.starter || 'none'] = res.startTrader[p.starter || 'none'] || { g: 0, w: 0 }; O.g++; if (r.winner === p.name) O.w++; }
    for (const p of r.players) { const T = res.endTrader[p.trader || 'none'] = res.endTrader[p.trader || 'none'] || { g: 0, w: 0 }; T.g++; if (r.winner === p.name) T.w++;
      for (const k of ['halos', 'halosLost', 'halo_gift', 'halo_remedy', 'halo_candle', 'gifts', 'offers', 'strikes', 'restored', 'savingGrace', 'plays', 'hires', 'disgraces', 'sells', 'hazPlayed', 'hazCleared', 'candles', 'hail', 'hailWon', 'turns', 'hazTurns', 'passes']) res.s[k] = (res.s[k] || 0) + (p[k] || 0); }
  }
  const avg = (x) => (x.reduce((s2, n) => s2 + n, 0) / Math.max(1, x.length)).toFixed(1);
  const R0 = { ...RULES, ...rules };
  console.log(`${games} games · ${nPlayers} players · ONE MONEY: $${R0.rate}M a coin, first to $${R0.goal}M, open with $${R0.start * R0.rate}M${R0.countAssets ? ' · unsold Assets count' : ' · cash only'}`);
  console.log(`the player who goes first wins ${(res.first / Math.max(1, games - res.noWin) * 100).toFixed(1)}% (even is ${(100 / nPlayers).toFixed(0)}%) | no winner ${res.noWin}`);
  console.log(`rounds to win avg ${avg(res.turns)}`);
  console.log('deck recipes:', Object.entries(res.recipeGames).map(([k, g2]) => `${k} wins ${Math.round((res.recipeWins[k] || 0) / Math.max(1, g2) * 100)}% of its seats (${res.recipeWins[k] || 0}/${g2})`).join(' | '));
  console.log(`the winner's $${Math.round((res.wCash + res.wPaper) / Math.max(1, res.n))}M: $${Math.round(res.wCash / Math.max(1, res.n))}M cash + $${Math.round(res.wPaper / Math.max(1, res.n))}M unsold Assets`);
  const s = res.s; const pg = (k) => (s[k] / games).toFixed(2);
  console.log(`Credibility, per game: scandals ${pg('strikes')} · back in good standing ${pg('restored')} · discredited ${pg('disgraces')} · Saving Face spent ${pg('savingGrace')}`);
  if (R0.earnedHalo) console.log(`Earned halos, per game: earned ${pg('halos')} (gift ${pg('halo_gift')} · clearing a rival's Calamity ${pg('halo_remedy')} · first candle ${pg('halo_candle')}) · knocked off ${pg('halosLost')}`);
  console.log(`per game (all players): cards played ${pg('plays')} switches ${pg('hires')} sales ${pg('sells')} calamities ${pg('hazPlayed')} cleared ${pg('hazCleared')} candles ${pg('candles')} hail ${pg('hail')} answered ${pg('hailWon')}`);
  console.log('opening Trader (win rate):', Object.entries(res.startTrader).map(([k, v]) => `${k} ${v.g} seats, ${Math.round(v.w / v.g * 100)}% win`).join(' | '));
  console.log('trader at the desk when the game ended (win rate):', Object.entries(res.endTrader).map(([k, v]) => `${k} ${v.g} seats, ${Math.round(v.w / v.g * 100)}% win`).join(' | '));
}
