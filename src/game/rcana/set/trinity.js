// R-cana — THE TRINITY: the three fixed numbers every Trader carries (2026-11-16).
// One source for the Playtest 3 engine (src/game/playtest3/pt3-sim.js) and the
// code-drawn card frame (src/components/RcanaCard3.jsx), keyed by design key.
//
//   liq   LIQUIDITY    what they earn each turn, and what they cost to play (cost = liq)
//   cred  CREDIBILITY  what they earn on top while in good standing
//   eq    EQUANIMITY   a Calamity played on you fails on a d8 roll of this or lower
//
// Liquidity runs 1-4, Credibility 0-2, Equanimity 0-3. Each point of the first
// two is $10M. Tuned on the two-player sim until every opener sat within a few
// points of 50% (src/game/playtest3/PLAYTEST3.md).
// 2026-11-24: TRADERS ARE FREE. A Trader is who you are, not something you buy, so `liq` is income only: any
// Trader may open, and seating another from the hand costs the main action and no money. Income now offsets
// character instead of price: the strongest abilities earn least. Band $20M to $30M (it was $15M to $40M).
// 16,000 games: every opener between 48% and 53%, Devotion 50.3%. The notes on the lines below are older.
export const TRINITY = {
  monje:         { liq: 2, cred: 2, eq: 2 }, // Money 15. Set on 2026-11-20 (at 10 he opened at 39%, at 20 at 59%). Tried at 10 on 2026-11-21 against bots that could not value Relics; once they could, 10 opened at 47% and 15 at 52%, so 15 it is. His Ethos 4 is what carries him, not his Vow
  gato:          { liq: 3, cred: 1, eq: 2 },
  general:       { liq: 3, cred: 1, eq: 3 }, // the rock
  diablito:      { liq: 2.5, cred: 0, eq: 0 }, // no halo, no composure: he lives on his wager
  prospector:    { liq: 2.5, cred: 1, eq: 1 },
  garth:         { liq: 2.5, cred: 1, eq: 2 }, // Garth Gila (2026-11-26)
  abuela:        { liq: 2.5, cred: 2, eq: 2 }, // respected, unflappable
  unicornio:     { liq: 2.5, cred: 1, eq: 1 },
  celebridad:    { liq: 2, cred: 2, eq: 0 }, // pays well, falls at the first Calamity
  investigadora: { liq: 2, cred: 1, eq: 2 },
  bot:           { liq: 3.5, cred: 0, eq: 3 }, // the grinder: no halo, the best income in the set
};

// ── LOGOS · ETHOS · PATHOS (2026-11-20: `attrs` in the Playtest 3 rules, on by default) ──
// Money is kept apart (it is `liq` above: what a Trader costs and makes), and a Trader's character is
// three attributes that always sum to EIGHT, each 1 to 4, no two Traders alike:
//   logos   INSIGHT    when you draw for your turn, look at this many cards and keep one
//   ethos   CHARACTER  what good standing pays, $5M a point
//   pathos  NERVE      a Calamity played on you fails on a d8 roll of this or lower
// INSIGHT · INFLUENCE · NERVE (2026-12-01, the evening): the three traits. The keys are still logos, ethos, pathos.
//   logos   INSIGHT    when you draw for your turn, look at this many cards and keep one (at 4, read the next Fate)
//   ethos   INFLUENCE  a Calamity you play that your rival's Nerve would turn away lands anyway on a d8 roll of this or lower
//   pathos  NERVE      a Calamity played on you fails on a d8 roll of this or lower; and when the market's offer die shows
//                      less than this, it is rolled again (you hold out for a second offer)
//                      (since 2026-12-04 the Calamity that fails goes back to its owner's hand with its price: pt3-sim.js, rules.nerveBack)
// Liquidity is gone from the traits: every player starts with the same money. The Influence numbers were dealt afresh to suit
// (pt3-trial-trait3.mjs: FIT_INFL), so a Trader's three no longer add up to eight.
export const ATTRS = {
  // MARISOL'S NERVE IS 2 (2026-12-04; it was 1). At 1 she was the last of the eleven with her own deck: 45% against 50 to 53 for
  // Devotion's other four, and still four or five behind them when every one of them drank the Tea. At 2 she stands with them
  // (PLAYTEST3.md, "Trials for Nerve and Insight" and "The vending machine in the trials"). The Influencer keeps her 1: she holds 50%.
  investigadora: { logos: 4, ethos: 2, pathos: 2 }, // Marisol: she reads everything
  bot:           { logos: 4, ethos: 1, pathos: 3 }, // The Octobot: all calculation, no name to lose
  celebridad:    { logos: 3, ethos: 4, pathos: 1 }, // The Influencer: her name is the product
  unicornio:     { logos: 3, ethos: 3, pathos: 2 }, // Eugene
  general:       { logos: 3, ethos: 3, pathos: 3 }, // Byzantine General
  diablito:      { logos: 3, ethos: 3, pathos: 4 }, // Connor: clever, shameless, all appetite
  prospector:    { logos: 2, ethos: 2, pathos: 3 }, // Brent Crude (The Prospector until 2026-11-26)
  garth:         { logos: 4, ethos: 3, pathos: 2 }, // Garth Gila: he knows exactly what he is doing, has a name to spend, and is not brave
  gato:          { logos: 2, ethos: 1, pathos: 4 }, // Virgil: nothing rattles a cat
  monje:         { logos: 1, ethos: 3, pathos: 3 }, // Saint GR80: faith over analysis
  abuela:        { logos: 1, ethos: 2, pathos: 4 }, // The Gambler: respected, and all heart
};
// ── A SPECIAL ABILITY AND A VULNERABILITY (2026-12-08): THE THREE TRAITS ARE OUT ──
// Michelle, of the trials in PLAYTEST3.md (a printed point of a trait was worth about a point of win rate, and with every Trader at
// 2 2 2 the tables hardly moved): "i think i need to strip out the traits and just have 'special ability' and 'vulnerability' for
// each trader." ATTRS above is history: the engine reads it only with rules.traits (pt3-sim.js), and the card frame and the table
// draw the discs only while TRAITS is true.
// A Trader's special ability is their one rule (TRINITY_TEXT below). Their VULNERABILITY is a nemesis, one Calamity or one Market
// Report that costs them more than it costs anyone else; a Market Report lies face up a round ahead, so its Trader sees it coming.
//   kind 'calamity'  when the Calamity `on` lands on them: they pay `pay` $M, or it takes `more` $M more, or their `candles` go out
//   kind 'report'    when the Market Report `on` is turned up: they pay `pay` $M
//   kind 'market'    when a bear market is turned up: they pay `perAsset` $M for each Asset they hold
//   kind 'die'       on their own roll of `roll` or lower: they pay `pay` $M (Connor's wager)
// The sizes are the first draft's, from bot trials (pt3-trial-strip.mjs): with them the eight stood between 47% and 53% in every mode.
// The Octobot is BOT's Trader in the General shuffle and has none. `text` is the line on the card.
export const TRAITS = false;
export const VULNERABILITY = {
  monje:         { kind: 'calamity', on: 'infierno', candles: true, text: 'The Inferno: when it lands on him, his candles go out.' },
  celebridad:    { kind: 'calamity', on: 'escandalo', pay: 50, text: 'Scandal: when it lands on her, she pays $50M.' },
  investigadora: { kind: 'calamity', on: 'scam', more: 75, text: 'The Swindle: it takes $150M from her, not $75M.' },
  unicornio:     { kind: 'report', on: 'techwreck', pay: 50, text: 'Tech Wreck: when it turns up, he pays $50M.' },
  diablito:      { kind: 'die', on: 'wager', roll: 1, pay: 30, text: 'On a 1, he pays $30M.' },
  prospector:    { kind: 'market', on: 'bear', perAsset: 25, text: 'A bear market: when one turns up, he pays $25M for each Asset he holds.' },
  abuela:        { kind: 'report', on: 'crash', pay: 50, text: 'Flash Crash: when it turns up, she pays $50M.' },
  garth:         { kind: 'report', on: 'squeeze', pay: 50, text: 'Short Squeeze: when it turns up, he pays $50M.' },
  bot:           { kind: 'calamity', on: 'hack', pay: 75, text: 'Quantum Hack: when it lands on it, it pays $75M.' }, // 2026-12-19: The Octobot is an ordinary Trader now ($75M with its Tech Stock Synergy: the Traders 49.7% against it; $50M: 48.6%)
};
// THE DIE'S EIGHT (2026-12-08, later). Michelle, with the new faces rendered: "the trader cards don't have numbers corresponding to
// the d8 roll, except for the tiny number at the bottom right" (that one is the collector number: Saint GR80 is 12 of 92, and 1 on
// the die). The eight a player rolls for in the General shuffle, in the order of the die's faces, 1 to 8. One list for all three:
// each of the eight prints its number in the d8 at the foot of its card (RcanaCard3.jsx: model.corner), the engine seats by it
// (pt3-sim.js: ROSTER.shuffle) and the table counts by it. The Octobot is BOT's and is never rolled: no number.
// A number is printed on a card, so moving a Trader in this list means rendering faces again.
export const TRADER_DIE = ['monje', 'celebridad', 'investigadora', 'unicornio', 'diablito', 'prospector', 'abuela', 'garth'];
export const dieOf = (key) => TRADER_DIE.indexOf(key) + 1; // 1 to 8, or 0 for a card the die does not give
// TRADE ONLY (2026-11-24, later the same day as free Traders): a Trader earns nothing for sitting at the desk. Money comes
// from trading, and Ethos is a better price: each point adds ETHOS_UNIT $M to every Asset sold in good standing.
// TRADER_INCOME is the switch the card frame and the table read; with it off, `liq` above is history (and --income in the sim).
export const TRADER_INCOME = false;
export const ETHOS_UNIT = 10; // $M per point of Ethos on each Asset sold while in good standing (it was $5M a turn until 2026-11-24)

// Rules text that changed with the Playtest 3 rules (one d8, one money, two-state
// Credibility), for the cards whose printed line would otherwise be wrong on the
// new frame and at the Playtest 3 table. Keyed by design key; any card type.
// THE MARKET (2026-11-24): the Fates that move the price of every Asset for the round they are turned, in $M a sale.
// The engine (pt3-sim.js) and the card frame both read this, so a market card prints what it does.
// Bear Market joined them on 2026-12-02 (Michelle): it was a Calamity played on a rival, and is the mirror of Bull Run now.
export const MARKET = { bull: 50, moon: 50, squeeze: 50, unlock: -50, crash: -50, bear: -50 };
// What The God Candle adds to every sale for the round it is turned in, in $M. The engine reads it (pt3-sim.js: GOD_CANDLE_BONUS)
// and so does the card frame, which prints it in the plate of the card (2026-12-07). It is not in MARKET: the engine makes a
// Market Report of every key there, and The God Candle burns by its own rule.
export const GOD_CANDLE = 100;
// THE CUT LIST (2026-12-03; src/game/playtest3/PLAYTEST3.md): Locations are no longer a card type in Playtest 3. Three are out of
// its set (RETIRED: no deck holds them and the binder has no pocket for them) and three stay under another type (RETYPE): The
// Nativity and Back to the 80s are Events played from the hand, and The Chart Cathedral is a Relic. designs.js keeps the Location
// lines for Playtest 2; the Playtest 3 engine, its table and the code-drawn frame (set/index.js: buildFace) lay these over them.
// THE BYZANTINE GENERAL (2026-12-07, Michelle: "I guess we can remove that one"): out of the set as well, an insider's reference in a
// general investing game. He is a Trader, so he also comes off Devotion's roster (pt3-sim.js: ROSTER), and the Savings Bond no longer
// wears his Synergy (the card frame and the table pass over a retired Trader's own card). His design, his number (1), his face and
// his art stay on file, and the engine keeps his rule (Fault Tolerance): to bring him back, take 'general' out of this list and put it back on the roster.
export const RETIRED = ['pawn', 'predict', 'catacumbas', 'general'];
export const RETYPE = {
  nacimiento: { type: 'event', played: true, subtype: 'Opportunity', pros: 75, bloom: 3, candle: true }, // planted like a Seed Round: three rounds on, a candle and $75M
  eighties: { type: 'event', played: true, subtype: 'Opportunity', pros: 0, standing: true }, // stays in effect once played: one more card at every draw (its `foresight`)
  catedral: { type: 'artifact' }, // the same two effects, from a Relic slot
  // VIRGIL IS A CARD (2026-12-08). Michelle: "move virgil to events (he knocks off the cards)". He was a Trader whose Clean Sweep knocked a
  // Calamity off the table; now he is a card that does it once. It plays as a Remedy, the type that clears a Calamity (`clears: 'any'`, in
  // the engine's overlay), in Devotion's deck where one of the two Miracle Tortillas was, and in the General set. It costs $10M, half a
  // Miracle Tortilla, which is Our Lady's card and brings an apparition with it. A card has no companion: Real Estate paid him rent while he
  // sat at a desk, and wears no Synergy now (the frame and the table look for a card's Trader through this table).
  gato: { type: 'remedy', cost: 1, companion: null, abilityName: null },
};
export const TRINITY_TEXT = {
  gato: "Knock one Calamity off your table.", // Virgil's card (RETYPE above). As a Trader: "When seated, and each turn on a roll of 5+, knock one Calamity off your table."
  // The wager is rolled on the game's own die, split down the middle (5 to 8 wins): there is no coin in the box. (It read "flip a coin" until 2026-11-23.)
  diablito: "At the start of your turn, roll the die: 5 or higher, collect $30M.", // $30M since 2026-12-08 ($20M): with the traits out he had lost the most
  celebridad: "Whenever a card pays you, pay $10M and collect $25M more.", // the face said "pay 1 and collect 25 more" until 2026-12-08
  investigadora: "When you draw for your turn, look at the top three cards and take one. The others go to the bottom of your deck.", // written out on 2026-12-08: with Insight gone nobody else looks
  abuela: "Every die you roll counts one in your favor.", // Lucky Streak, widened on 2026-11-24 (it was gambles only)
  prospector: "Assets you buy cost $20M less.",
  garth: "In a bear market, your Assets' prices rise instead of fall.", // "…sell for more instead of less" until 2026-12-13: no line promises a sale
  general: "When a Calamity fails against your Nerve, collect $10M.",
  bot: "You may sell an Asset on the turn you buy it. A long shot still waits a turn.", // long shots wait since 2026-12-20 (pt3-sim.js: quick). Until then: "You may sell an Asset on the turn you buy it."
  // bot (2026-12-19): // 2026-12-19 (High-Frequency Trading). Until then: "Opens with eight cards. Our Lady never appears to it: an apparition gives it no Miracle and no extra action." // "Goes first. Opens with eight cards but holds only five." until 2026-12-17 // "No religious observances: sells a Grace for $30M." until 2026-12-16: it keeps the faith now // Eight Arms, as speed (2026-11-24); everyone draws two since the fuller turn
  // The Spectacle counts $25M on each unsold Asset since 2026-12-04 (pt3-sim.js: PT3.unicornio); it printed "plus $50M".
  // EUGENE (2026-12-07, twice). "At its sale price" became "at its valuation": the engine counts the valuation, which the market does not move
  // (paperValue). Then, with his move to Devotion: no premium, and an Asset counts a round after it is bought, when it could first be sold
  // (pt3-sim.js: PT3.unicornio, `tellAfter`). It read "at its valuation plus $25M" and counted on the spot.
  unicornio: "In a bull market, your Growth and Speculative Assets sell for double their target.", // 2026-12-18: was "Each unsold Asset counts toward your billion at its target, a round after you buy it." (cash is the only score) // "at its valuation" until 2026-12-14 (TARGET) // "In good standing," went on 2026-12-08: in scandal every special ability is off
  monje: "When you light a candle, collect $10M.",
  // The Fates and the market (2026-11-24): what these cards print now.
  bull: "A bull market: this round, every Asset's price is $50M higher.", // "…sells for $50M more" until 2026-12-13, here and on the market cards below: the market moves the price, the die makes the offer
  moon: "A bull market: this round, every Asset's price is $50M higher.",
  squeeze: "The shorts are squeezed. A bull market: this round, every Asset's price is $50M higher.",
  unlock: "Everyone heads for the exit. A bear market: this round, every Asset's price is $50M lower.", // The Sell-Off (Token Unlock until 2026-11-26)
  crash: "Everyone holding $80M or more loses a quarter of it. A bear market: every Asset's price is $50M lower this round.",
  // Bear Market is a market state (2026-12-02), and the cards that spoke of the Calamity speak of the state.
  bear: "A bear market: this round, every Asset's price is $50M lower.",
  // THE GRAIL CARD (2026-12-07): its line came out of oneMoney as "Sells for $250M while three candles burn." The number on an Asset
  // is a valuation, and no card promises a sale (Michelle: "Let's update the Grail card wording"). The table prints this too.
  grail: "Its target is $250M while three candles burn.", // "Valued at…" until 2026-12-15 (TARGET, not VALUATION, since 2026-12-14)
  realestate: "A bear market does not lower its price.", // it opened with "Sell it for $150M." until 2026-12-07: the number is where the market's offer starts, not what the card sells for
  // GROWTH (2026-12-03): The Cellar, the Savings Bond and The Mother Lode said "$25M more each round". The engine has always added it
  // every SECOND round (pt3-sim.js: baseProsOf), and every balance figure was measured that way, so for now the cards say what the
  // engine does (Michelle: "ok change the text for now"). Making the engine match the old words moved Devotion from 50.6% to 53.0%.
  bono: "Worth $25M more every second round held. A bear market does not lower its price.",
  mine: "Every second round held: worth $25M more.",
  // THE SHORT takes no action since 2026-12-03 (pt3-sim.js: rules.shortFree): one a turn, beside the main action. Its printed line was
  // "Pin to a rival's Asset. When it goes, collect $100M; a bull market voids it."
  short: "Bonus play: pin to a rival's Asset. When it goes, collect $100M; a bull market voids it.", // "Bonus play" since 2026-12-04: it said "No action" (Michelle: "will probably not be understood")
  perp: "Leveraged: a bear market liquidates it.", // "Leverage: it sells for double" until 2026-12-07: the card prints $150M, which is the double already
  stimulus: "Collect $50M. Clear a Tax Collector or a Liquidity Trap if you have one.",
  // Three more market cards (2026-12-02). Their printed lines were still Playtest 2's handouts ("every player banks 75
  // Prosperity", "draws a card and collects 1 Liquidity", "until your next turn"). At this table each one is the round's market:
  // designs.js fuego.market and holyroller.marketRoll, and pt3-sim.js GOD_CANDLE_BONUS, which burns for the round it is turned in.
  fuego: "Confidence runs through the market. A bull market: this round, every Asset's price is $75M higher.", // "She rides the fire horse through the market" until 2026-12-16: the card is Animal Spirits (Keynes) since 2026-12-12
  rueda: "Every player spins, in turn order: roll the die and take the wedge it lands on.", // "Whoever turns it spins" until 2026-12-16: nobody turns a Market Report (rules.reportsForAll) // THE WHEEL, spun (2026-12-14): the eight wedges are in the art; the table and the Rules say what each does
  holyroller: "She rolls the die. 5 or higher: a bull market, every Asset's price $50M higher this round. 4 or lower: a bear market, $50M lower.",
  godcandle: "A bull market: this round, every Asset's price is $100M higher.",
  enigma: "When you turn a Fate, you may discard this: that Fate is cancelled for everyone.",
  singular: "From now on, every player takes one more action of any kind each turn.",
  geometry: "The Events you play from your hand pay $25M more.",
  // Not Traders, but their printed rule changed too: Credibility is two states now, and every roll is a d8.
  escandalo: "Bonus play: their Trader is in scandal. No candle restores them while this stays.", // a Bonus play, and one stage, since 2026-12-19 (designs.js); "A strike when it lands. While it stays, the Trader cannot return to good standing." before
  publicista: "Clear a Scandal — or polish: your seated Trader returns to good standing.",
  shroud: "When your seated Trader would be discredited, discard the Shroud instead: they stay, in scandal.",
  tattoo: "Inked devotion: at the start of your turn, your seated Trader returns to good standing.",
  // Purgatory returned the last discarded Trader. Since 2026-12-03 a Trader is chosen before the deal and never discarded, so the
  // card lit its candle and waited for a second line. It has one (2026-12-03, night; the trial's line, built at Michelle's word):
  // an Asset of the rival's waits with the soul in the fire, and cannot be sold on their next turn.
  anima: "Light a candle. One of your rival's Assets waits: it cannot be sold on their next turn.",
  confession: "Light a candle. Your seated Trader returns to good standing, even under a Scandal. It lifts The Inferno, which cannot stop it.",
  meme: "On sale, roll: an 8 moons for $250M, else zero. Or take the safe $5M.", // "6+ moons for $125M ... the safe $40M" until 2026-12-14 (RISK AND REWARD, designs.js)
  racehorse: "Sell her for $10M, or race her: on a 7 or 8 she wins $350M, else nothing.",
  junk: "At the start of your turn, roll: on a 1 or 2 it defaults and is lost. Otherwise, collect $20M.",
  bluechip: "A bear market does not lower its price.",
  oil: "On sale, roll: 6+ gushes for $225M, else $10M. Or take the safe $10M.", // "4+ gushes for $175M, else $25M ... the safe $30M" until 2026-12-14
  gallo: "Each turn, roll: an 8 collects $20M; a 1 kills him.",
  lottery: "At the start of each turn, roll: an 8 wins $150M, and the Ticket is spent.",
  // The odds are die faces, not coins: without this line oneMoney pins "3+" and "5+" as Liquidity pills.
  predict: "Once a turn, stake $20M and name your odds: 3+ pays $30M, 5+ pays $50M, an 8 pays $200M. A miss loses the stake.",
  // THE CUT LIST (2026-12-03): two Locations are Events now, and The Cellar is no longer uncorked for a candle. (The Chart Cathedral, a Relic now, keeps its printed line.)
  nacimiento: "Set it out. Three rounds on, the Niño arrives: light a candle and collect $75M.",
  eighties: "You have seen the future. For the rest of the game, look at one more card when you draw.",
  cava: "Vintage: worth $25M more every second round you hold it.", // "it sells for $25M more" until 2026-12-07: no Asset's line promises a sale (the Grail Card's, above)
};

// $M per point of Liquidity or Credibility, and per coin of an old cost.
export const MONEY_UNIT = 10;
