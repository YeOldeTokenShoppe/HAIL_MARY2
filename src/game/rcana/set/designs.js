// R-cana — the set's designs. THE single source of truth for what each card
// does: key, name, type, cost, and its game stats and text.
//
// Lifted verbatim from the Playtest 2 table (public/playtest2/table.html),
// whose build source (src/game/playtest2/) was never committed — until that
// build is restored, this file is the master and the table's inline copy is
// a duplicate to be replaced by an import. The card FACES (number, rarity,
// flavour, art) live beside this in faces.js and the art/ folder; nothing
// printed on a card should restate what is defined here.
//
// Types: trader, asset, event, hazard, remedy, artifact, grace.
// A Trader's play cost EQUALS their LIQ (income).
// (An Event with `played: true` is called from the hand instead of firing on draw.)
//
// `printName` is what the CARD prints when it differs from the engine's name.
// The rule: lotería names for FIGURES, devotional objects and classic lotería
// The rule is by ROW: things you hold are lotería — Traders, Artifacts,
// Remedies, Graces (El Monje, La Máquina, La Campana, El Exvoto); the market
// is English — Assets, Events, Calamities (Blue Chip, Bull Run, Rug Pull).
// (Ride or Die was once the English exception in the lotería row; since
// 2026-11-15 it is The Lowrider, an Asset, and the words are its caption.) El Naranja,
// the exception the other way, was dropped 2026-11-10.
// Faces never carry a name.

// ── The twenty-four designs of the shared starter ──
// Players inhabit one active Trader at a time. Traders are cards in the deck;
// playing one is a main action, discarding the current Trader and taking the seat.
const D = (key, name, type, cost, o = {}) => ({ key, name, type, cost, ...o });
// THE SET (2026-12-17): the first set's name, chosen by Michelle. A second set gets its own entry when it is begun (roadmap, Phase 2).
export const SET = { code: 'MXM', name: 'Mater ex Machina', number: 1, year: 2027, owner: 'RL80', symbol: '/TCG/badges/materExMachinaMedallion-256.webp' }; // year: the copyright on every face (Michelle: 2027, the set is in private circulation until 2027-01-01)
export const DESIGNS = [
  // The trinity: every Trader carries LIQUIDITY (liq — income a turn),
  // CREDIBILITY (cred — reputation; Scandal erodes it, candles restore it, at
  // zero the Trader is discredited) and EQUANIMITY (eq — composure: a
  // Calamity played on you fails on a die roll of eq or lower). Three things
  // a real trader should hold onto; printed as three "-ity" words.
  D('unicornio', 'El Unicornio', 'trader', 3, { prefers: 'energy', companion: { card: 'semilla', short: 'Seed Round blooms in two', kind: 'special', sooner: 2, text: 'blooms in two rounds instead of four' }, liq: 3, cred: 20, eq: 1, abilityName: 'The Spectacle', /* the ability was The Narrative until 2026-11-23; until 2026-12-18 his unsold Assets counted toward the billion (`narrative`): cash is now the only score */ hype: { mult: 2, bull: true }, text: 'In a bull market, your Growth and Speculative Assets sell for double their target' }), // 2026-11-20: Compound Interest was arbitrary; a unicorn is worth a billion on paper, for as long as the story is believed
  D('gato', 'El Gato', 'trader', 2, { prefers: 'alcohol', companion: { card: 'realestate', short: 'Real Estate pays $10M rent', kind: 'special', rent: 1, text: 'pays him $10M rent each turn' }, liq: 2, cred: 16, eq: 1, abilityName: 'Clean Sweep', text: 'When seated, and at the start of each turn on a roll of 4+, knock one Calamity off your table, free' }),
  // The investigator: she reads the tape before the market does. Before her
  // turn's draw she peeks at the top card and may send it to the bottom —
  // the one Trader who can dodge the weather instead of weathering it.
  D('investigadora', 'La Investigadora', 'trader', 3, { prefers: 'espresso', companion: { card: 'bluechip', short: 'Blue Chip costs $20M less', kind: 'cost', off: 2, text: 'costs $20M less to buy' }, liq: 3, cred: 14, eq: 1, abilityName: 'Due Diligence', text: 'The top card of your deck is face up to you. Once on your turn, you may put it on the bottom' }),
  D('monje', 'El Monje', 'trader', 1, { prefers: 'espresso', companion: { card: 'rosary', short: 'The Rosary lights a candle', kind: 'special', candle: true, text: 'lights a candle when he equips it' }, liq: 1, cred: 22, eq: 2, abilityName: 'Vow of Prosperity', text: 'When you light a candle, bank 25 Prosperity' }),
  D('diablito', 'El Diablito', 'trader', 2, { prefers: 'energy', companion: { card: 'perp', short: 'Leveraged Fund doubles his wager', kind: 'special', wager: 2, text: 'doubles his wager while he holds it' }, liq: 2, cred: 10, eq: 0, abilityName: 'Devil’s Wager', text: 'At the start of your turn, flip a coin: heads, collect 1 Liquidity; tails, El Diablito loses 1 CRED' }),
  D('celebridad', 'The Influencer', 'trader', 3, { prefers: 'energy', companion: { card: 'meme', short: 'Meme Coin: +2 winning faces', kind: 'gamble', n: 2, text: 'moons on two more faces of the die' }, liq: 3, cred: 8, eq: 0, abilityName: 'Star Power', text: 'The influencer: pay 1 when banking from a card, +25 Prosperity', printName: 'La Influencer' }),
  D('abuela', 'La Abuela', 'trader', 2, { prefers: 'alcohol', companion: { card: 'racehorse', short: 'Racehorse: +1 winning face', kind: 'gamble', n: 1, text: 'wins on one more face of the die' }, liq: 2, cred: 18, eq: 1, abilityName: 'Lucky Streak', text: 'The gambling grandmother: your gambles moon on 4+ instead of 5+' }),
  // THE BAR (2026-11-26): `prefers` on a Trader is their own drink (DRINKS in pt3-sim.js): it has no comedown for them. The Octobot has
  // none: it takes the same five as power boosts, comedowns and all.
  // COMPANION CARDS AND SETS (2026-11-26). Every Trader has one card that does more in their hands (`companion` on the Trader:
  // `card` its key · `kind` 'sale' (it sells for `amount` $M more; no Trader uses it now), 'gamble' (it wins on `n` more faces) or 'special' (`more` coins
  // on The Short, `sooner` rounds off a Seed Round, `candle` on equipping) · `text` the line the table prints · `short` the same for the card's own Synergy line, 30 letters at most). And some Assets
  // belong to a `set` (metals, collector, income): while you hold two of a set, each sells for SET_BONUS more (pt3-sim.js).
  // The other five have a rule of their own too (the same day; they began as a plain $50M on the sale): `fast` The Octobot sells its
  // Tech Stock the turn it buys it · `wager` Connor's wager is multiplied while he holds the Leveraged Fund · `rent` Virgil collects that many
  // coins a turn from Real Estate · kind 'cost', `off` Marisol pays that many coins less for a Blue Chip · `growth` Byzantine
  // General's Savings Bond grows that many times as fast.
  // Garth Gila (2026-11-26): the 80s corporate raider. He makes money when the market falls: in a bear market his Assets sell
  // for more instead of less (`bearish`; saleBonusFor() in the engine). Logos 4, Ethos 2, Pathos 2 (trinity.js).
  D('garth', 'Garth Gila', 'trader', 2, { prefers: 'espresso', companion: { card: 'short', short: 'The Short pays $150M', kind: 'special', more: 5, text: 'pays $150M instead of $100M' }, abilityName: 'Avarice is Awesome', bearish: true, text: 'In a bear market, your Assets\' prices rise instead of fall' }),
  D('prospector', 'El Gambusino', 'trader', 2, { prefers: 'alcohol', companion: { card: 'oil', short: 'Oil Field Claim: +1 winning face', kind: 'gamble', n: 1, text: 'gushes on one more face of the die' }, liq: 2, cred: 15, eq: 1, abilityName: 'Prospector’s Eye', text: 'Assets you buy cost 1 less' }),
  // The Byzantine Generals: a Calamity has to reach consensus before it lands.
  D('general', 'Byzantine General', 'trader', 2, { prefers: 'alcohol', companion: { card: 'bono', short: 'Savings Bond grows double', kind: 'special', growth: 2, text: 'grows twice as fast' }, liq: 2, cred: 14, eq: 3, abilityName: 'Fault Tolerance', text: 'When a Calamity fails against your Equanimity, collect 1 Liquidity', printName: 'El General' }),
  // The trading bot: fat income, no soul. Scandal has nothing to grip; the shrine hears nothing.
  D('bot', 'The Bot', 'trader', 3, { companion: { card: 'tech', short: 'Tech Stock costs $20M less', kind: 'cost', off: 2, text: 'costs $20M less to buy' }, liq: 3, cred: 6, eq: 3, abilityName: 'High-Frequency Trading' /* 'Eight Arms, No Soul' until 2026-12-19 */, fastSell: true, text: 'You may sell an Asset on the turn you buy it', printName: 'El Octobot' }),
  D('tech', 'Tech Stock', 'asset', 3, { cash: 5, pros: 100, tech: true }),
  // The degen asset, and the only gamble: sell safe for cash, or roll the die for
  // Prosperity. (Was two cards — Meme Coin's body with Shitcoin's upside.)
  D('meme', 'Meme Coin', 'asset', 1 /* $20M until 2026-12-14 */, { cash: 0.5 /* the safe sale, $5M: a loss (it was $40M) */, pros: 250 /* $125M */, gamble: true, gambleOn: 7 /* an 8 only (6 or more until 2026-12-14) */, text: 'Sell for Prosperity: a die decides — 5+ moons for 125, else zero' }),
  // Collectibles — the flip that pays in standing more than in cash.
  // Slow and safe: the one pile The Bear cannot cap.
  D('realestate', 'Real Estate', 'asset', 5 /* $60M until 2026-12-17 (MORE VARIETY: picked 12% of the times it could be); $50M, target $150M until 2026-12-14 */, { cash: 8, pros: 120, bearProof: true, text: 'While held, immune to The Bear' }),
  // The old Moneda's job — a trickle of income — on a coin that holds its value.
  D('stablecoin', 'Money Market' /* Stablecoin until 2026-12-07: GENERAL INVESTING NAMES, below */, 'asset', 2, { set: 'income', cash: 3, pros: 30 /* $50M until 2026-12-14 */, income: 1, text: 'While held: collect 1 Liquidity at the start of your turn' }),
  // RISK AND REWARD (2026-12-14; Michelle: "It doesn't really make sense that 'Blue Chip' costs 60M if its valuation is 250M", then "Let's match
  // risk and profit potential" and "Usually Meme Coin is going to lose money as are all the speculative assets"). Safe Assets pay least,
  // growth Assets more, speculative most on the rare win, and most speculative buys lose money. Measured in pt3-trial-assets.mjs (the
  // General shuffle, each Trader against The Octobot): safe +$70M to +$107M a purchase, growth +$105M to +$139M, speculative most often a
  // loss (Meme Coin 64% of the time). Each card's numbers before are beside it.
  D('bluechip', 'Blue Chip', 'asset', 8, { cash: 10, pros: 150, bearProof: true, text: 'A bear market does not lower its price' }), // $60M, target $250M, no protection
  D('grail', 'Grail Card', 'asset', 3, { set: 'collector', cash: 5, pros: 100, gem: 250, text: 'Gem mint: valued at 250 while you hold three lit candles' }),
  D('rideordie', 'Classic Car', 'asset', 3, { set: 'collector', apparition: true, cash: 4, pros: 100, text: 'While the Classic Car is in your portfolio, your Assets stay with you — the Whale and the Wheel pass you by' }), // Classic Car since 2026-11-25 (Ride or Die before; the key and the face id keep that name) // titled The Lowrider until 2026-11-21
  // The Rooster left this set on 2026-11-21 (a card of the traditional lotería deck, reserved for that edition).
  // Cult of Personal80 took its number and its place in the Degen deck.
  // D('gallo', 'El Gallo', 'asset', 2, { cash: 2, pros: 75, rooster: true, text: 'The fighting rooster: at the start of your turn, roll — a 6 collects 2; a 1, and he is dead' }),
  // The Cow left this set on 2026-11-21 (lotería in style; kept for that edition). Diamond Hands took its number and its place in the Devotion deck.
  // D('vaca', 'La Vaca', 'asset', 3, { cash: 6, pros: 75, income: 1, text: 'Milk: collect 1 at the start of your turn — or sell her for meat, 6 Liquidity' }),
  // The Avocado left this set on 2026-11-21 (kept for the Lotería edition). The Prediction Market took its number and its place in the Degen deck.
  // D('aguacate', 'El Aguacate', 'asset', 3, { cash: 2, pros: 50, ripe: true, text: 'Green gold: ripe on the second round, worth 150. Green before, 50 — then it rots, 50 less each round' }),
  // AN APPARITION (2026-12-18; Michelle: "and also 'The Cellar'"): Our Lady is on the bottle's label, so buying it is an Epiphany.
  D('cava', 'La Cava', 'asset', 3, { apparition: true, cash: 3, pros: 75 /* $50M until 2026-12-14 */, grow: 25, uncork: true, text: 'Vintage: worth 25 more each round held — or uncork it: discard to light a candle' }),
  D('bono', 'Savings Bond', 'asset', 2, { cash: 2, pros: 25, grow: 25, bearProof: true, text: 'Grandmother’s gift: worth 25 more each round held, and immune to The Bear' }),
  D('plata', 'La Plata', 'asset', 3, { set: 'metals', cash: 3, pros: 125, silver: true, text: 'Flight to safety: in a Flash Crash you lose nothing, and bank 25' }),
  D('perp', 'Leveraged Fund' /* Perpetuals until 2026-12-07 */, 'asset', 4, { cash: 4, pros: 100 /* $75M until 2026-12-14 (the card prints double) */, perp: true, text: 'Leverage: valued at double — but a Bear Market played on you while it is held liquidates it' }),
  // Events you CALL: played from the hand for their cost, banked on the spot —
  // where the other Events fire the moment they are drawn. `played` is the flag.
  D('bull', 'Bull Run', 'event', 2, { pros: 100, played: true }),
  D('moon', 'Full Moon', 'event', 4, { pros: 150, played: true }),
  // The Inheritance (rule since 2026-11-23). It was "3 coins, or 50 Prosperity": two currencies made that a choice,
  // and with one money it was a flat $50M for nothing. Now the choice is time: $50M at once (cash), or put it in
  // trust and collect $100M five rounds on (pros, trust: the rounds; it waits on the desk like a planted Seed Round).
  // THE SHORT (2026-11-26, in The Whistleblower's place): a position against one Asset a rival holds. It stays with its player
  // until that Asset leaves the rival's portfolio by any road (sold, rugged, wrecked, panic-sold, moved), and then pays `short`
  // coins: unless the rival sold it in a round when the market adds to sale prices. An Event played from the hand, like Seed Round.
  D('short', 'The Short', 'event', 2, { played: true, short: 10, text: 'Play on an Asset your rival holds. When it leaves their portfolio, collect $100M, unless they sold it in a bull market' }),
  // LOST SOUL (2026-12-03; Michelle's name and her card: Degen's candle). An Opportunity that takes no action (`free`: one a turn, beside
  // the main action, as The Short is). It lights `lights` candles, or `behind` of them while a rival holds more cash than its player.
  // The trial (PLAYTEST3.md, "five new lines for cards"): a candle that costs the main action is not prayed on; this one is.
  D('lostsoul', 'Lost Soul', 'event', 1, { played: true, free: true, lights: 1, behind: 2, text: 'Bonus play: light a candle. If your rival has more cash than you, light two' }), // "Bonus play" since 2026-12-04, here and on the two cards below: they said "No action" (Michelle: "will probably not be understood")
  // DAY OF THE DEAD (2026-12-03; Michelle's name and her card: Degen's second candle). No action, as Lost Soul. It lights a candle for
  // each Calamity in its player's discard pile (`lights: 'dead'`): the frauds they have played, and the Calamities of theirs that were
  // turned away or have been cleared. One still sitting on a rival is not in the pile.
  D('muertos', 'Day of the Dead', 'event', 1, { played: true, free: true, lights: 'dead', text: 'Bonus play: light a candle for each Calamity in your discard pile' }),
  // THE PATTERN CARDS (2026-12-20, ON TRIAL; Michelle: "build it in so we can determine whether to keep it in the game"). Every Market
  // Report carries a candle (pt3-sim.js: CANDLE_NEWS, turnCandle), and these five are bets on the colour of the candles to come. A Bonus
  // play, made on the candle named in `when` (G green, R red, D a doji). It waits with its player (in the portfolio, locked, like a Seed
  // Round) and pays `pays` $M when a candle of the colour in `want` turns ('move': any green or red). It is lost if the colour in `stop`
  // turns first, or `within` reports pass. `odds`: how often it pays, for the bots (pt3-trial-trend.mjs). No faces yet: unprinted.
  D('bullflag', 'Bull Flag', 'event', 2, { played: true, free: true, pays: 125, pattern: { when: 'G', want: 'G', stop: 'R', within: 2, odds: 0.5 }, text: 'Bonus play, on a green candle: if another green candle turns within the next two Market Reports, before a red one, collect $125M' }),
  D('bearflag', 'Bear Flag', 'event', 2, { played: true, free: true, pays: 150, pattern: { when: 'R', want: 'R', stop: 'G', within: 2, odds: 0.4 }, text: 'Bonus play, on a red candle: if another red candle turns within the next two Market Reports, before a green one, collect $150M' }),
  D('morningstar', 'Morning Star', 'event', 2, { played: true, free: true, pays: 125, pattern: { when: 'R', want: 'G', stop: 'R', within: 2, odds: 0.54 }, text: 'Bonus play, on a red candle: if a green candle turns within the next two Market Reports, before another red one, collect $125M' }),
  D('eveningstar', 'Evening Star', 'event', 2, { played: true, free: true, pays: 150, pattern: { when: 'G', want: 'R', stop: 'G', within: 2, odds: 0.41 }, text: 'Bonus play, on a green candle: if a red candle turns within the next two Market Reports, before another green one, collect $150M' }),
  D('doji', 'Doji', 'event', 2, { played: true, free: true, pays: 75, pattern: { when: 'D', want: 'move', stop: null, within: 1, odds: 0.78 }, text: 'Bonus play, on a doji: if the next Market Report’s candle is green or red, collect $75M' }),
  // SEVEN MORE (2027-01-01; Michelle: "i'd like to have about a dozen or so", then "that would be great!"). Trial: pt3-trial-patterns12.mjs. They
  // do other jobs than the five. `when` may be 'M' (a green or a red candle) and `after` is the colour the candle before it must have been.
  // `each`: it pays for every candle of that colour within its reports, until the other colour turns. `does`, with `n` in $M, is no bet: it happens at
  // once. 'collect' · 'take' from the rival's cash · 'mine', your next Asset sale pays n more · 'theirs', the rival's next pays n less.
  D('soldiers', 'Three White Soldiers', 'event', 2, { played: true, free: true, pays: 100, pattern: { when: 'G', want: 'G', stop: 'R', within: 2, each: true, odds: 0.62, hits: 0.52 }, text: 'Bonus play, on a green candle: collect $100M for each of the next two Market Reports whose candle is green, until a red one turns' }),
  D('crows', 'Three Black Crows', 'event', 2, { played: true, free: true, pays: 125, pattern: { when: 'R', want: 'R', stop: 'G', within: 2, each: true, odds: 0.48, hits: 0.39 }, text: 'Bonus play, on a red candle: collect $125M for each of the next two Market Reports whose candle is red, until a green one turns' }),
  D('spinningtop', 'Spinning Top', 'event', 2, { played: true, free: true, pays: 250, pattern: { when: 'M', want: 'D', stop: null, within: 1, odds: 0.24 }, text: 'Bonus play, on a green or red candle: if the next Market Report’s candle is a doji, collect $250M' }),
  D('bullengulf', 'Bullish Engulfing', 'event', 2, { played: true, free: true, pattern: { when: 'G', after: 'R', does: 'collect', n: 60 }, text: 'Bonus play, on a green candle straight after a red one: collect $60M' }),
  D('bearengulf', 'Bearish Engulfing', 'event', 2, { played: true, free: true, pattern: { when: 'R', after: 'G', does: 'take', n: 40 }, text: 'Bonus play, on a red candle straight after a green one: take $40M from your rival' }),
  D('hammer', 'Hammer', 'event', 2, { played: true, free: true, pattern: { when: 'R', does: 'mine', n: 75 }, text: 'Bonus play, on a red candle: your next Asset sale pays $75M more' }),
  D('shootingstar', 'Shooting Star', 'event', 2, { played: true, free: true, pattern: { when: 'G', does: 'theirs', n: 75 }, text: 'Bonus play, on a green candle: your rival’s next Asset sale pays $75M less' }),
  // THE AUDIT (back in the set on 2026-12-03, as an Opportunity; it was a Relic until 2026-11-21, kept on file below). Devotion's look
  // at the rival's hand: it takes no action (`free`), opens the hand to its player, and one Calamity found there is discarded (`audit`),
  // to its owner's own discard pile. In the trial it had to take no action and be cheap to be played at all.
  D('audit', 'The Audit', 'event', 1, { played: true, free: true, audit: true, text: 'Bonus play: look at your rival’s hand and discard one Calamity from it' }),
  // LIMIT ORDER (2026-12-01, Michelle's pick for The Offering's place): the first card that plays with the market's offer. It is not
  // played as an action: when the die offers less than an Asset's price, discard this from your hand and the sale fills
  // at the price: the die is ignored (`limit`; sellAsset() in the engine). As a sell limit works. Free.
  D('limit', 'Limit Order', 'event', 0, { played: true, limit: true, text: 'When the market offers less than an Asset’s price, play this: sell at $25M over the price instead' }), // 'sell at the price instead' until 2026-12-19 (pt3-sim.js: rules.limitBonus)
  D('inherit', 'The Inheritance', 'event', 0, { cash: 5, pros: 100, trust: 5, choice: true, played: true, text: 'Take 5 Liquidity now — or put it in trust: five rounds on, bank 100' }),
  // The two that replaced Rocket (2026-11-10). Called Events that care what is on
  // your table: suffering pays for Devotion, the Degen windfall leaks to the room.
  D('squeeze', 'Short Squeeze', 'event', 3, { pros: 100, perHaz: 50, bearProof: true, played: true, text: 'Bank 100, plus 50 for each Calamity on you. Bear Market cannot cap it' }),
  D('ponzi', 'The Ponzi', 'event', 2, { pros: 0, perRivalAsset: 25, rivalsCollect: 1, played: true, text: 'New money pays the old: bank 25 for every Asset your rivals hold — then every rival collects 1' }),
  // Token Unlock is a FATE and a bear market since 2026-11-24 (trinity.js: MARKET, TRINITY_TEXT; pt3-sim lays that over this line), so it
  // prints as a Calamity (2026-11-25; it printed 'Opportunity', the default, with a bear on it). The numbers here are its first rule, kept on file.
  // THE SELL-OFF since 2026-11-26 (Token Unlock before: a crypto term; the set is general trading). Same card, same bear market; the key stays `unlock`.
  D('unlock', 'The Sell-Off', 'event', 4, { subtype: 'Calamity', pros: 200, rivalsCollect: 1, played: true, text: 'Bank 200 — and every rival collects 1 Liquidity' }),
  D('bear', 'Bear Market', 'hazard', 2, { text: 'Bank at most 75 Prosperity from a single card' }),
  // THE THREE FRAUDS (2026-11-20). A Calamity is either a CONDITION — it sits on the rival until cleared
  // (Bear Market, Tax Collector, Liquidity Trap, Scandal, The Inferno) — or a HIT (`hit: true`): a fraud that
  // happens once and is over. A hit is played on a rival, resolves and is discarded; there is nothing to
  // clear, so it can only be prevented (Sacred Heart, Equanimity, the Relics that ward it). `steal` and
  // `loss` are in $M. Playtest 2's engine does not read `hit` and still plays these three the old way.
  // $30M since 2026-11-26 (it was $20M): the cheapest fraud was also the most efficient, an $80M swing. All three frauds cost $30M now.
  D('hack', 'Quantum Hack', 'hazard', 3, { hit: true, steal: 40, text: 'Take $40M from your rival' }),
  // Performative piety: the candles are lit, and count for nothing.
  // The Virtue Signal left the set on 2026-11-21, the weakest card in it: it only stopped a rival's candles from
  // helping their Hail Mary, it had no cure of its own, and it was in neither starter deck. Paper Hands took
  // its number, which brought the set to 88.
  // D('virtue', 'The Virtue Signal', 'hazard', 2, { text: 'Performative piety: their candles add no winning faces to the Hail Mary until cleared' }),
  // Hellfire: a spiritual lock, not damage. Prayers do not leave hell. (Keeps
  // its Spanish name in the English row by the user's choice, like the apparitions.)
  // A CONDITION IS A BONUS PLAY (2026-12-19; Michelle: "yes, sounds good", of pt3-trial-calamity.mjs): The Inferno, Tax Collector, Liquidity Trap and
  // Scandal carry `free`, so they are played beside the turn's main action. One Calamity of any kind a turn (pt3-sim.js: rules.oneCalamity).
  // Their lines began 'Hellfire: they cannot…', 'Pay 1 to the bank…', 'Trapped: every Liquidity…', 'A strike when it lands…'.
  D('infierno', 'El Infierno', 'hazard', 3, { free: true, text: 'Bonus play: hellfire. They cannot ask Our Lady for her Favor or offer a Grace until cleared' }),
  D('rug', 'Rug Pull', 'hazard', 3, { hit: true, text: 'Your rival discards the Asset they bought most recently' }),
  // Paper Hands (2026-11-21): a condition. Each turn it stays, its victim sells the Asset they bought most
  // recently (the same Asset a Rug Pull would take) at its cash price, the lower of its two. Cleared by
  // The Stimulus or The Miracle Tortilla; Diamond Hands turns it away.
  // Paper Hands left the set on 2026-11-26 (the cut that made room for six more Assets and Garth Gila; PLAYTEST3.md). Kept on file.
  // D('paperhands', 'Paper Hands', 'hazard', 3, { text: 'At the start of each turn, they sell the Asset they bought most recently, for its cash price' }),
  D('taxman', 'Tax Collector', 'hazard', 2, { free: true, text: 'Bonus play: they pay 1 to the bank at the start of each turn' }),
  D('trap', 'Liquidity Trap', 'hazard', 3, { free: true, text: 'Bonus play: trapped. Every Liquidity they collect goes under this card instead. Clear it, and the pile is theirs' }),
  // SCANDAL, IN ONE STAGE (2026-12-19; Michelle: "let's simplify the Scandal card, eliminating the second stage that rarely occurs anyway"). The
  // engine has had one stage since 2026-12-03 (pt3-sim.js: rules.oneState): in good standing or in scandal, and nothing after it. What was
  // left was the word for counting them, "a strike", here, on Fall From Grace and in the Rules. The card said 'Bonus play: a strike when it
  // lands. While it stays, the Trader cannot return to good standing'.
  D('escandalo', 'Scandal', 'hazard', 2, { free: true, text: 'Bonus play: their Trader is in scandal. No candle restores them while this stays' }),
  // needsAsset (2026-11-28): an exit scam needs something to exit from. It can only be played on a rival who holds an Asset
  // (the Bot played it on Michelle before her first turn, with nothing in her portfolio).
  D('scam', 'The Swindle' /* Exit Scam until 2026-12-07 */, 'hazard', 3, { hit: true, loss: 75, needsAsset: true, text: 'Your rival loses $75M. Only a rival who holds an Asset can be swindled' }),
  // The Bell left the set on 2026-11-26 (the cut that made room for six more Assets and Garth Gila; PLAYTEST3.md). Kept on file.
  // D('bell', 'The Bell', 'remedy', 1, { clears: 'bear', printName: 'La Campana' }),
  // Not your keys, not your coins: the Keys answer the two Calamities that lock you out of
  // what is yours — the shop that shuts (The Swindle, Exit Scam until 2026-12-07) and the lock that is broken (Quantum Hack).
  // `clears` may be one design key, a list of them, or 'any'. (They cleared Rug Pull until 2026-11-20.)
  // `clears` on a Remedy may be one design key, a list of them, or 'any'.
  // The market cure (2026-11-20, in The Burro's place): one Remedy for the three market conditions.
  D('stimulus', 'The Stimulus', 'remedy', 2, { clears: ['bear', 'taxman', 'trap', 'paperhands'], pays: 5, text: 'Collect $50M. If a Bear Market, a Tax Collector or a Liquidity Trap is on your desk, clear it too' }),
  // The Whistleblower (2026-11-21): the answer to a fraud after the fact. The three frauds are hits: once
  // one has landed there is nothing on the table to clear, so until now they could only be prevented (The
  // Keys, The Audit). She undoes the last one played on you, and its player takes a strike. (whistle: the
  // engine's flag; the fraud is remembered on the victim as lastFraud.)
  // Rewind (2026-11-22): the eighties card, a VHS tape. Take back the last card you discarded (played,
  // sold or spent; not an Event that fired on the draw, and not another Rewind). You still pay to play
  // that card again. (rewind: the engine's flag.)
  D('rewind', 'Rewind', 'remedy', 1, { rewind: true, text: 'Take the last card you discarded back into your hand' }),
  // Any Calamity since 2026-11-25 (clears: 'any'): frauds alone left her unplayed in 88% of the hands that drew her.
  // The Whistleblower left the set on 2026-11-26: the game is about trading, not corporate governance. The Short has her number (42). Kept on file.
  // D('whistle', 'The Whistleblower', 'remedy', 2, { whistle: true, clears: 'any', text: 'Answer a Calamity played on you: undo the last fraud (take back what it cost you), or clear any other. The rival who played it takes a strike' }),
  D('tortilla', 'Miracle Tortilla', 'remedy', 2, { apparition: true, clears: 'any', printName: 'La Tortilla' }),
  // The thing the publicist hands you, not the man: the Remedies row is objects.
  // The Press Release left the set on 2026-11-23 (played about once in sixteen copies; Coin-op Confession and Miracle Tortilla do its two jobs). Kept on file.
  // D('publicista', 'The Press Release', 'remedy', 1, { clears: 'escandalo', savingGrace: 2, text: 'Clear a Scandal — or polish: your seated Trader regains 5 Credibility', printName: 'El Comunicado' }),
  // The refreshment: a Remedy that clears nothing. It replaces itself (the +1),
  // so it is never a dead card — the snack-item shape. The one-shot cousin of
  // the Enigma Machine's old cycle, which now decodes the deck instead.
  // La Horchata left this set on 2026-11-21 (kept for the Lotería edition). The Whistleblower took its number and its place in the Devotion deck.
  // D('horchata', 'Horchata', 'remedy', 0, { refresh: 2, text: 'Refresh: discard up to 2 cards, then draw that many plus one', printName: 'La Horchata' }),
  // RESERVED FOR THE LOTERÍA EDITION (out of this set since 2026-11-20; The Stimulus has its number, 65):
  // D('burro', 'The Burro', 'remedy', 2, { clears: 'any', bounce: true, text: 'Stubborn: clear one Calamity — and kick it back onto the rival who played it', printName: 'El Burro' }),
  D('heart', 'Sacred Heart', 'artifact', 2, { text: 'A shield, not a cure: discard to cancel a Calamity as it lands', printName: 'El Corazón' }),
  // THE PROTECTIONS, by what they guard: The Halo your standing, The Keys your cash, The Audit your Assets,
  // the Sacred Heart anything, once. `wards` lists the Calamities that cannot be played on whoever has the Relic equipped.
  // The Halo left the set on 2026-11-23 (played in 5 games in 100, to no effect; and "halo" is also a game term). Kept on file.
  // D('halo', 'The Halo', 'artifact', 3, { noStrikes: true, text: 'Calamities are not strikes against your seated Trader', printName: 'La Aureola' }),
  // Not your keys, not your coins: self-custody. (A Remedy until 2026-11-20; it cleared Rug Pull.)
  // The Keys left the set on 2026-11-21, merged with The Audit into The Talisman (below). Design, face and art kept.
  // D('keys', 'The Keys', 'artifact', 2, { wards: ['hack', 'scam'], text: 'Quantum Hack and Exit Scam cannot be played on you', printName: 'Las Llaves' }),
  D('rosary', 'The Rosary Beads', 'artifact', 2, { text: 'Your candles do not burn when you ask for Our Lady’s Favor. When you light a candle, draw a card', printName: 'El Rosario' }),
  // Intercepted traffic: the market's message is decoded before it is sent.
  // Enigma Machine left the set on 2026-11-26 (the cut that made room for six more Assets and Garth Gila; PLAYTEST3.md). Kept on file.
  // D('enigma', 'Enigma Machine', 'artifact', 2, { text: 'Intercept: when an Event fires on your draw, discard the Machine — the Event is cancelled for everyone', printName: 'El Enigma' }),
  // Exit liquidity, held rather than fired: the Skull's owner is the one every
  // seller pays.
  // Saint's Skull since 2026-11-23 (The Skull before): the relic the art already was.
  // Its rule since 2026-11-23: a cut of EVERY sale, the holder's own included (cut: coins a sale; cutAll). A rival's sales alone, at any price, did not pay (PLAYTEST3.md).
  D('skull', 'Saint’s Skull', 'artifact', 2, { cut: 2 /* 3 ($30M) until 2026-12-17: the player dealt it won 56.9%, $146M a game; at $20M, 52.1% (pt3-trial-card.mjs and a dealt-card test) */, cutAll: true, text: 'Whenever any player sells an Asset, collect 2 Liquidity', printName: 'La Calavera' }),
  // The relic that raises the dead: one disgrace, undone.
  // Cult of Personal80 (2026-11-21): the faithful do not read the news. While it is equipped, the seated
  // Trader collects $10M more each turn (flock, in coins) and is paid for good standing even in scandal;
  // the price is that no other Trader can be seated over them, and when they are discredited the cult
  // goes with them. Where The Halo stops the strike, the Cult
  // lets it land and pays anyway. (cult: the engine's flag.)
  // Diamond Hands (2026-11-21): patience, paid. An Asset held three rounds or more sells for $25M more
  // (diamond, in $M), and Paper Hands cannot be played on its holder.
  // Diamond Hands left the set on 2026-11-26 (the cut that made room for six more Assets and Garth Gila; PLAYTEST3.md). Kept on file.
  // D('diamond', 'Diamond Hands', 'artifact', 2, { diamond: 25, wards: ['paperhands'], text: 'Each Asset you have held three rounds or more sells for $25M more. Paper Hands cannot be played on you' }),
  // CUT on 2026-11-21, the day it was added: a card that pays a Trader for staying in scandal works against
  // what the game is about (Ethos, character, is the strongest attribute). Kept here as a record.
  // D('cult', 'Cult of Personal80', 'artifact', 2, { cult: true, flock: 1, text: 'The faithful pay in: your seated Trader collects $10M more each turn, and is paid for good standing even in scandal. You cannot seat another Trader over them. If they are discredited, discard this' }),
  // The Shroud left the set on 2026-11-21: the weakest of the cards that protect a Trader's standing, and in neither starter deck.
  // D('shroud', 'The Shroud', 'artifact', 2, { savingGrace: 5, text: 'When your seated Trader would be discredited, discard the Shroud instead: they stay, with 5 Credibility', printName: 'El Sudario' }),
  // Loyalty through the dip: the one defence for a PORTFOLIO. The Whale and
  // The Wheel are the only effects that move Assets between players; this
  // holder's stay put. Deliberately no printName (see the row rule above).
  // The kitsch dashboard Virgin: a lucky charm for the road. One bad roll, undone.
  // The scratcher: a Relic slot spent on a long shot that usually pays before the game ends.
  D('lottery', 'Lottery Ticket', 'artifact', 1, { text: 'Scratch it at the start of each turn: roll the die — a 6 wins 150 Prosperity, and the Ticket is spent', printName: 'El Boleto' }),
  // Ink of devotion: a slow, permanent heal for whoever sits at the desk.
  // Everything aligns: the called Events (Bull Run, Full Moon…) pay a little more.
  // Sacred Geom8ry left the set on 2026-11-26 (the cut that made room for six more Assets and Garth Gila; PLAYTEST3.md). Kept on file.
  // D('geometry', 'Sacred Geom8ry', 'artifact', 2, { text: 'Everything aligns: your called Events bank 25 more', printName: 'La Geometría' }),
  // The board that holds it all: the one card that touches the two-slot limit.
  D('motherboard', 'The Motherboard', 'artifact', 2, { apparition: true, slots: true, text: 'Expansion slots: the board takes no Relic slot, and you may hold a third Relic', printName: 'La Placa Madre' }),
  // Treasure Map left the set on 2026-11-26 (the cut that made room for six more Assets and Garth Gila; PLAYTEST3.md). Kept on file.
  // D('map', 'Treasure Map', 'artifact', 2, { text: 'X marks the spot: whenever you sell an Asset, draw a card', printName: 'El Mapa' }),
  D('tattoo', 'The Tattoo', 'artifact', 2, { apparition: true, text: 'Inked devotion: at the start of your turn, your seated Trader returns to good standing', printName: 'El Tatuaje' }),
  // Due diligence, done beforehand: prevention, not cure.
  // The Audit left the set on 2026-11-21, merged with The Keys into The Talisman. Design, face and art kept.
  // D('audit', 'The Audit', 'artifact', 2, { wards: ['rug'], text: 'Rug Pull cannot be played on you' }),
  // The Talisman (2026-11-21): one protection where there were two. The Keys stopped two frauds and The Audit
  // the third; frauds are rare, so each was usually a dead card. The Talisman stops all three, and it does
  // something every game besides: its wearer's Trader counts one more Pathos against any Calamity (pathos).
  // Printed as POCKET SAINT since 2026-11-25 (ENGLISH_TITLES): the little monk in his capsule, art/pocket-saint.js.
  // Pocket Saint (The Talisman) left the set on 2026-12-01; STOP LOSS has its place and its number (63). Kept on file:
  // D('talisman', 'The Talisman', 'artifact', 2, { wards: ['rug', 'hack', 'scam'], pathos: 1, text: 'Rug Pull, Quantum Hack and Exit Scam cannot be played on you. Your seated Trader counts one more Nerve against Calamities' }),
  // STOP LOSS (2026-12-01): standing protection against the market's offer, the thing every player meets each turn. A Relic: while it
  // is equipped the die's offer for your Assets is never worse than `stop` $M under the price (the -$50M and -$100M faces read -$25M).
  D('stoploss', 'Stop Loss', 'artifact', 2, { stop: 25, text: 'The market’s offer for your Assets is never worse than $25M under the price' }),
  D('dashboard', 'Dashboard Mary', 'artifact', 2, { apparition: true, noSlot: true, text: 'Our Lady of the Dashboard: an apparition for the road. She takes no Relic slot', printName: 'La Virgencita' }),
  // The Offering (La Ofrenda) left the set on 2026-12-01: a free candle and nothing else, once a good deed lights one too. Limit
  // Order has its place and its number (75). Kept on file.
  // D('ofrenda', 'La Ofrenda', 'grace', 0, { savingGrace: 2, text: 'Offer this card to Our Lady: it goes to the shrine and lights a candle' }),
  // THE OFFERING is back (2026-12-03) with a box to pass (`box`, in coins a candle): its candle, and then each rival pays its player
  // $10M for every candle that player has lit, this one counted. $10M at an empty shrine, $30M as the third candle. Card 92.
  D('ofrenda', 'La Ofrenda', 'grace', 1, { box: 1, text: 'To the shrine: light a candle. Pass the box: your rival pays you $10M for each candle you have lit' }),
  // SAVING GRACE N (keyword): discard this from your hand when your seated
  // Trader would be discredited — they stay, with N Credibility. Printed as a line
  // under the card's own text; the engine reads `savingGrace`. It gives a
  // Grace a second life once the shrine's three candles are lit.
  D('cherub', 'The Votive', 'grace', 1, { apparition: true, savingGrace: 3, text: 'To the shrine: light a candle, then draw a card', printName: 'El Exvoto' }),
  // Coins in the water: not a candle (the shrine holds three) but a better roll.
  // Absolution: a candle, and the slate wiped clean.
  // Someone prays on your behalf: a candle, and a Calamity lifted.
  // The Cleansing (La Limpia) left the set on 2026-11-22; kept on file.
  // D('limpia', 'La Limpia', 'grace', 2, { savingGrace: 3, text: 'To the shrine: light a candle, and the egg sweeps one Calamity off you' }),
  // The lonely soul in the flames: a discredited Trader comes back from purgatory.
  D('anima', 'Ánima Sola', 'grace', 1, { text: 'To the shrine: light a candle, and return the most recently discarded Trader, in scandal, to your empty seat or to your hand' }),
  // Her tears fall for the fallen: a plain candle, and the strongest rescue in the hand.
  // The Tears (Las Lágrimas) left the set on 2026-11-23: a plain candle for $10M beside The Offering's free one. Kept on file.
  // D('lagrimas', 'Las Lágrimas', 'grace', 1, { savingGrace: 4, text: 'To the shrine: light a candle' }),
  // The Visitor (2026-11-23, in The Tears' place): Our Lady in the beam of a hovering saucer, arriving or leaving;
  // the card does not say which, and is not meant to. A Grace and the twelfth apparition. It lights a candle, and
  // then its player says what they saw: she ARRIVES (draw two cards) or she DEPARTS (take any card back from your
  // discard pile: something comes, or something returns). (visit: the engine's flag.) A trial rule that sent a
  // seated Trader back to its owner's hand was too strong (its player won 62%) and was the wrong story; it stays
  // in the engine behind `abduct`, unset here.
  D('visitor', 'The Visitor', 'grace', 1, { apparition: true, visit: true, text: 'To the shrine: light a candle. Then choose: she arrives (draw two cards) or she departs (take a card back from your discard pile)' }),
  // Coin-Op Confession (The Confession until 2026-11-21, when its art arrived: a coin-operated booth with a robot confessor).
  D('confession', 'Coin-Op Confession', 'grace', 1, { savingGrace: 3, text: 'To the shrine: light a candle, and your seated Trader returns to good standing, even under a Scandal. The Inferno cannot stop it, and it lifts The Inferno', printName: 'La Confesión' }),
  D('fountain', 'The Fountain', 'grace', 1 /* $20M until 2026-12-17: the player dealt it won about 46% */, { apparition: true, text: 'Toss in 1 Liquidity: your odds of Our Lady’s Favor rise one step, even past the shrine’s three', printName: 'La Fuente' }),
  D('rose', 'The Rose', 'grace', 0, { apparition: true, pros: 50, cash: 2, text: 'Give it to a rival and light a candle. While your candles burn, they cannot play a Calamity on you. Play one on them, and the truce is broken', printName: 'La Rosa' }),
  // Locations — places you build. One stands per player, takes no Relic slot, is never sold.
  D('nacimiento', 'The Nativity', 'location', 2, { apparition: true /* Our Lady in the stable: an apparition since 2026-12-18 (Michelle: "the Nativity didn't count as an epiphany") */, text: 'Build it: place a figure at the start of each turn. At the third, the Niño arrives at midnight — light a candle and bank 75, then pack it away', printName: 'El Nacimiento' }),
  D('catedral', 'The Chart Cathedral', 'location', 2, { text: 'The market makes you two offers: take the better. Green candles: whenever any player lights a candle, collect $25M', printName: 'La Catedral' }),
  // The Prediction Market (2026-11-21): a place where you bet. First built as an Asset sold on a roll; a
  // market is a venue, so the same day it became the first Location of the Degen kind. Once on its
  // owner's turn, before the main action, they may stake `stake` coins and name their odds: market is
  // [the face needed, what it pays in $M] for each contract. A miss loses the stake.
  // THE TRACK (2026-11-26): the two racetrack cards have Synergy. While its holder has this Location open, their Racehorse wins on
  // `n` more faces (`venue` on the Asset names the Location; `synergy` here is what this card prints about it).
  D('predict', 'Prediction Market', 'location', 3, { synergy: { card: 'racehorse', short: 'Racehorse: +1 winning face', text: 'wins on one more face of the die while this is open' }, stake: 2, market: [[3, 30], [5, 50], [8, 200]], text: 'Once on your turn, before your main action, you may stake $20M and name your odds: 3+ pays $30M, 5+ pays $50M, an 8 pays $200M. Miss, and the stake is lost' }),
  // The Mission (2026-11-21): a place that looks after whoever is behind. While it stands, its owner collects
  // alms (in coins) at the start of any turn they begin with less cash than every rival. A place from the
  // RL80 website, and the set's samaritan.
  // Back to the 80s (2026-11-22): the portal, card 88 of 88. Rewind reaches into the past; this place has been
  // to the future. While it stands you look at one more card when you draw for your turn (the same look
  // a Trader's Logos gives, and added to it; it works with no Trader seated and through a scandal).
  // (foresight: the engine's flag.) Its art is to be a live 3D scene.
  D('eighties', 'Back to the 80s', 'location', 2, { foresight: 1, text: 'At the start of your turn, look at one extra card from your deck, then choose which to draw' }),
  // Pawn Shop (2026-11-23, in The Press Release's place): every card in your hand is worth something. Once on your
  // turn, before the main action, discard a card for $20M. It gives a use to the cards with nothing to do (a Remedy
  // with no trouble to clear, a Grace after the third candle) and a question every turn. (pawn: what it pays, in coins.)
  D('pawn', 'Pawn Shop', 'location', 2, { pawn: 2, text: 'Once on your turn, before your main action, you may discard a card from your hand: collect 2 Liquidity' }),
  // The Mission left the set on 2026-11-26 (the cut that made room for six more Assets and Garth Gila; PLAYTEST3.md). Kept on file.
  // D('mission', 'The Mission', 'location', 2, { alms: 2, text: 'At the start of your turn, if you have less cash than every rival, collect $20M' }),
  D('catacumbas', 'The Catacombs', 'location', 2, { vault: true, /* cold storage since 2026-11-24; it buried a Trader for cash before */ text: 'Cold storage: once a turn, move one Asset down or up. Below, nothing can touch it, and it cannot be sold', printName: 'Las Catacumbas' }),
  D('moneda', 'The Windfall' /* The Airdrop until 2026-12-07 */, 'event', 0, { text: 'Free money falls on holders: every player with at least one Asset collects 2 Liquidity' }), // holders only since 2026-11-25 (it paid everyone; 12,000 games each way: no change in balance)
  // Yield farming: fat income until the market moves and wipes it.
  // DIVIDEND STOCK since 2026-11-26 (Yield Farm before; the key stays `jardin`). The farm was discarded whenever an Event fired, and
  // since The Fates a Fate turns every round, so it never lasted one. Now it simply pays.
  D('jardin', 'Dividend Stock', 'asset', 4, { set: 'income', cash: 2, pros: 50, income: 2, text: 'While held: collect $20M at the start of your turn' }),
  // SIX MORE ASSETS (2026-11-26): the set was one Asset in six, and holding Assets is what wins. Each plays its own way.
  //   haven        a bear market raises its price instead of lowering it
  //   diversified  Rug Pull and Tech Wreck cannot take it
  //   junk         at the start of its holder's turn the die is rolled: on `junk` or lower it defaults (discarded) before it pays
  //   ripe         The Avocado's old rule: $50M, then $150M on the second round held, then $50M less each round
  //   swing        Forex (2026-12-12): its printed valuation, and this many $M on every second round held (the 2nd, 4th, 6th...). It never spoils
  //   bullOnly     it can only be sold in a round when the market adds to sale prices
  D('goldbar', 'Gold Bar', 'asset', 4, { set: 'metals', cash: 4, pros: 80 /* $100M until 2026-12-14 */, haven: true, text: 'Safe haven: a bear market raises its price instead of lowering it' }),
  D('index', 'Index Fund', 'asset', 3, { cash: 3, pros: 60 /* $75M until 2026-12-14 */, diversified: true, income: 1 /* MORE VARIETY (2026-12-17): it pays a dividend, as a fund does; picked 9% of the times it could be without it, 30% with */, text: 'Diversified: Rug Pull and Tech Wreck cannot take it. While held: collect $10M at the start of your turn' }),
  D('junk', 'Junk Bond', 'asset', 2, { set: 'income', cash: 2, pros: 50 /* $25M until 2026-12-14 */, income: 2, junk: 2 /* a 1 until 2026-12-14 */, text: 'At the start of your turn, roll the die: on a 1 or 2 it defaults and is discarded. Otherwise, collect $20M' }),
  // FOREX (2026-12-12; Michelle: "i'd like to replace Pork Bellies with another asset", then "What about Forex?"). The card that was Pork Bellies:
  // the same key, number (69), cost and place in Degen, with a new name, a new face (faces.js: "forex") and the rot taken out of its rule. A
  // currency does not spoil, so its rate swings: the peak comes round again (`swing`; pt3-sim.js baseProsOf). Pork Bellies, as it was, on file:
  // D('porkbellies', 'Pork Bellies', 'asset', 3, { cash: 2, pros: 50, ripe: true, text: 'Futures: worth $150M on the second round you hold them. Before that, $50M; after it, $50M less each round' }),
  D('porkbellies', 'Forex', 'asset', 3, { cash: 2, pros: 50, swing: 150, text: 'Exchange rate: worth $150M on every second round you hold it; $50M in between' }),
  D('fineart', 'Fine Art', 'asset', 8 /* $50M, target $300M until 2026-12-19: its holder won 58.9% (pt3-trial-fineart.mjs). A sale that waits for a bull market always carries the bull's bonus, so it fetched $417M for a $50M stake. At $80M and $250M: 54.1%, with the best of the other Assets. Michelle chose this over $50M with a $200M target */, { set: 'collector', cash: 5, pros: 250, bullOnly: true, text: 'It can only be sold in a bull market' }),
  D('racehorse', 'Racehorse', 'asset', 3, { venue: { location: 'predict', n: 1 }, cash: 1 /* $30M until 2026-12-14: a sale at a loss now */, pros: 350, gamble: true, gambleOn: 6, text: 'Sell her for $10M, or race her: on a 7 or 8 she wins $350M, else nothing' }),
  // Hail Mary Prospecting Co. — three claims:
  // the map leads somewhere (cards), the mine pays the longer you dig, the well is a wildcat.
  // The Mother Lode (The Mine until 2026-11-21): the heap of ore reads as Our Lady, mantle and rays, a happy
  // accident in the art. Named for it, it is an apparition: playing it is witnessing her. (The key stays `mine`.)
  D('mine', 'The Mother Lode', 'asset', 4, { apparition: true, cash: 4, pros: 100 /* $75M until 2026-12-14 */, grow: 25, text: 'Each round held, worth 25 more Prosperity' }),
  D('oil', 'Oil Field Claim', 'asset', 3, { cash: 1 /* $30M until 2026-12-14 */, pros: 225 /* $175M */, gamble: true, gambleOn: 5 /* 6 or more (4 or more until 2026-12-14) */, bust: 10 /* $25M */, text: 'Sell for Prosperity: a die decides — 3+ gushes for 175, else it runs dry for 25' }),
  D('semilla', 'Seed Round', 'event', 1, { pros: 150, bloom: 4, played: true, text: 'Plant it: four rounds on, it blooms — bank 150' }),
  // Events: the market's own voice. They fire the moment they are drawn, hit the whole
  // table, then the drawer draws a replacement card. Nobody chooses an Event.
  // On-draw events print a subtype by outcome (eventTemplate.js): a windfall
  // is an Opportunity (the default), a loss a Calamity, a shake-up whose
  // winner is unknown an Ambiguity.
  D('crash', 'Flash Crash', 'event', 0, { subtype: 'Calamity', text: 'Everyone holding 8+ Liquidity loses a quarter of it' }),
  // The dot-com bust: it finds every Tech Stock on the table, whoever holds it.
  // The reputational crash: the Calamity that makes SAVING GRACE matter.
  D('fall', 'Fall From Grace', 'event', 0, { subtype: 'Calamity', text: 'The fall: every Trader in good standing is in scandal' }), // 'every seated Trader takes a strike' until 2026-12-19 (SCANDAL, IN ONE STAGE)
  // Apparitions: Our Lady appears to the whole table, unbidden. Each is an
  // on-draw Event named for her; the names are hers, so the Spanish one stays.
  // MARKET APPARITIONS (2026-11-26): these two were handouts (draw a card and collect $10M; everyone collects $75M). Now they move the
  // market for the round they are turned, like the other market Fates. The Holy Roller rolls for it (marketRoll: `bull` or higher on the
  // die is a bull round, anything lower a bear round, by `amount` $M a sale), so nobody knows which until it resolves: an Ambiguity.
  // Animal Spirits (Fire Horse until 2026-12-12) is a bull round at +$75M (market), between the ordinary bull Fates (+$50M) and The God Candle (+$100M).
  D('holyroller', 'The Holy Roller', 'event', 0, { apparition: true, subtype: 'Ambiguity', marketRoll: { bull: 5, amount: 50 }, text: 'She rolls through. Roll the die: 5 or higher, a bull market; 4 or lower, a bear market. This round, every Asset\'s price is $50M higher or lower' }),
  D('fuego', 'Nuestra Señora del Fuego', 'event', 0, { apparition: true, market: 75, text: 'Confidence runs through the market: this round, every Asset\'s price is $75M higher' }),
  D('virtual', 'Virtual Mary', 'event', 0, { apparition: true, subtype: 'Ambiguity', text: 'She flickers on every screen: every player shuffles their hand into their deck and draws that many' }),
  // The feast day of the shrine's own saint: the whole table lights a candle.
  D('feast', 'The Feast of Perpetual Profit', 'event', 0, { text: 'Feast day: every player lights a candle' }),
  // Its rule since 2026-11-23 (wreck: 'best'): each player's most valuable Asset. Every Tech Stock alone wrecked something in one firing in six.
  D('techwreck', 'Tech Wreck' /* Tech Rekt from 2026-11-23 to 2026-12-07, Tech Wrecked before */, 'event', 0, { subtype: 'Calamity', wreck: 'best', text: 'The bubble bursts: each player’s most valuable Asset is wrecked — scrapped for 1 Liquidity' }),
  D('ballena', 'The Whale', 'event', 0, { subtype: 'Ambiguity', text: 'The whale surfaces: the richest portfolio’s best Asset moves to the poorest player' }),
  // Initiation: the drawer is taken into the society; fires on draw like the
  // other market weather but PRINTS as an Opportunity (the face sets subClass).
  D('illuminati', 'The Illumin80', 'event', 0, { text: 'Unseen hands: the player furthest behind is initiated — each rival passes them one random card' }), // "the drawer" until 2026-12-16 (rules.reportsForAll)
  D('rueda', 'The Wheel', 'event', 0, { subtype: 'Ambiguity', wheel: true, text: 'Every player spins, in turn order: roll the die and take the wedge it lands on' }), // "The two players swap portfolios" until 2026-12-14: the swap is one wedge of eight now (WHEEL, pt3-sim.js)
  D('godcandle', 'God Candle', 'event', 0, { text: 'A bull market: this round, every Asset’s price is $100M higher' }),

  // A reset, not a windfall: the weather clears and every hand grows. Whom it
  // helps depends on the table, so it prints as an Ambiguity, not an Opportunity.

  D('moralhazard', 'Moral Hazard', 'event', 0, { subtype: 'Ambiguity', text: 'The bailout: the poorest player collects 5; the richest loses 2' }),
  // Fat Tuesday, then Ash Wednesday: everyone catches something, and pays for
  // it the morning after — half the roll, in Credibility. An Ambiguity: the
  // bigger the party, the bigger the penance.
  // AN OPPORTUNITY (2026-12-18; Michelle: "it only brings good news"): the penance went with Credibility points on 2026-11-23, so nobody pays for the party.
  D('mardigras', 'Mardi Gras', 'event', 0, { apparition: true, subtype: 'Opportunity', text: 'Everyone rolls the die and collects $10M for each point rolled' }),
  // The Singular80 (2026-11-20): the point past which nothing slows down. On the draw it changes the
  // game for good: every player takes two main actions a turn from then on. An Ambiguity: it helps
  // whoever has more to do with a turn. Its art is a live 3D scene (art/the-singular80.js).
  // Special Offer (2026-11-25, in The 80/20 Rule's place and number): a sale. For the round it is turned, every Asset
  // costs half as much to buy (saleRate; it was $20M off, `sale: 2`, for its first hour), for everyone. The market Fates move what Assets sell for; this one moves
  // what they cost. An Ambiguity: it helps whoever has an Asset in hand and the cash to take it.
  // The 80/20 Rule (2026-11-22 to 2026-11-25) is kept on file: the richest collected $80M and everyone else $20M.
  // The Black Swan (2026-11-23, in The Halo's place): the long-tail event, an Ambiguity. On the draw its drawer rolls
  // the die. On a 1 the richest player loses $200M; on an 8 the poorest collects $200M; on any other face nothing
  // happens (each of them, if tied). Three times in four the market shrugs; the fourth turns the game around: a
  // leader's 62% becomes 34%, a trailer's 38% becomes 67% (PLAYTEST3.md). Its first rule, "the richest loses $50M",
  // was only ever bad news. (tails: how many faces at each end count, and the stakes in coins.)
  D('swan', 'The Black Swan', 'event', 0, { subtype: 'Ambiguity', tails: { low: 1, high: 1, lose: 20, gain: 20, flat: true }, text: 'Roll the die. On a 1, the richest player loses 20 Liquidity. On an 8, the poorest player collects 20 Liquidity. Otherwise, nothing happens' }),
  // D('pareto', 'The 80/20 Rule', 'event', 0, { subtype: 'Ambiguity', text: 'The richest player collects 8 Liquidity. Everyone else collects 2 Liquidity' }),
  D('special', 'Special Offer', 'event', 0, { subtype: 'Ambiguity', saleRate: 0.5, text: 'This round, every Asset costs half as much to buy' }),
  D('singular', 'The Singular80', 'event', 0, { subtype: 'Ambiguity', text: 'Time folds: from now on, every player takes two main actions each turn' }),

  // Locations (type 'location'): places you build, not things you hold. One
  // stands per player (a new one replaces the old), no Relic slot, never sold;
  // printed under the Artifact class with their own subtype. The engine and
  // the table support them; the row is empty in Genesis (The Neural Cathedral
  // stood here for an hour on 2026-11-12 and became Las Lágrimas, a Grace).
];

export const DESIGN_TYPES = ["trader", "asset", "event", "hazard", "remedy", "artifact", "grace", "location"];
export const designByKey = Object.fromEntries(DESIGNS.map((d) => [d.key, d]));

// ── APPARITIONS AND MIRACLES (2026-11-20) ────────────────────────────────────
// FOURTEEN, later the same day: The Votive, whose candle carries her icon (12,000 games: Devotion 48.2% to 49.2%, Octobot 55 to 52).
// THIRTEEN since 2026-11-25: The Visitor (2026-11-23) was the twelfth, and The Motherboard, Our Lady drawn in its traces, is
// the thirteenth (12,000 games each way: no change; the card is only in the General Shuffle). The note below is the first count.
// Eleven cards carry Our Lady's image (`apparition: true`): The Holy Roller, The Fire Horse, The Virtual Mary,
// Mardi Gras, The Rose, The Fountain, The Miracle Tortilla, The Tattoo, the Classic Car, Dashboard Mary and,
// since 2026-11-21, The Mother Lode. (The Rose is reserved for the Lotería edition; when it leaves, ten.)
// Whoever REVEALS one witnesses an apparition and takes a MIRACLE (an eight-pointed star; three at most):
// the player who draws an apparition Event, or who plays any other apparition card from their hand.
// A Miracle is spent to roll any one die of your own again. (The Dashboard Mary used to be that reroll,
// once, as a Relic; now it is the tenth apparition.) The art's lit halos are keyed by face id in apparitions.js.
export const APPARITION_KEYS = ["holyroller", "fuego", "virtual", "mardigras", "rose", "fountain", "tortilla", "tattoo", "rideordie", "dashboard", "mine", "visitor", "motherboard", "cherub", "nacimiento", "cava"];

// GENERAL INVESTING NAMES (2026-12-07, Michelle: "replace the crypto-related cards in favor of some more general investing cards"). Five crypto titles gave
// way to general ones. The rule, the price, the number, the design key and the art folder of each are as they were:
//   The Airdrop → The Windfall (moneda) · Tech Rekt → Tech Wreck (techwreck) · Exit Scam → The Swindle (scam) ·
//   Stablecoin → Money Market (stablecoin) · Perpetuals → Leveraged Fund (perp)
// Kept: God Candle, Rug Pull, Meme Coin, The Whale; and Degen, the starter deck's name. A card's title is its `name` here.
// ── EDITION (2026-11-19) ─────────────────────────────────────────────────────
// The set prints in English. The lotería titles ("El Gato", `printName`) are
// kept in this file, untouched, for a future Lotería edition: set EDITION to
// "loteria" and every title goes back to Spanish.
//
// ENGLISH_TITLES is the printed title of each design whose lotería title was
// Spanish, where it differs from the design's own `name`. To rename a card
// (a Trader to their character's name, say), change its line here: the card
// face, the binder and the Playtest 3 table all read it.
export const EDITION = "english";
export const ENGLISH_TITLES = {
  // Traders. Five go by their character's name: Connor (the little devil), Saint GR80 (the monk), Virgil (the cat), Eugene (the unicorn), Marisol (the investigator).
  diablito: "Connor", monje: "Saint GR80", abuela: "Miss Sadie", unicornio: "Eugene",
  celebridad: "Katy Trades", // "Katy" for an hour, then (Michelle): "maybe i should put 'Katy Trades' for the card title" // The Influencer until 2026-12-17 (Michelle: "'The Influencer' is the only trader without a name. Let's try 'Katy' and '@k80trades' (her social handle)"); her handle: HANDLE
  gato: "Virgil", investigadora: "Marisol", prospector: "Brent Crude" /* the oil man, a wildcatter; The Prospector until 2026-11-26 */,
  general: "Byzantine General", bot: "The Octobot",
  // Assets
  gallo: "The Rooster", vaca: "The Cow", aguacate: "The Avocado", cava: "The Cellar", plata: "Quicksilver" /* mercury: element 80. Silver until 2026-11-23 */,
  // Artifacts, Graces and Events
  tortilla: "Miracle Tortilla", rosary: "The Rosary", enigma: "Enigma Machine", horchata: "Horchata",
  map: "Treasure Map", anima: "Purgatory", fuego: "Animal Spirits" /* Fire Horse until 2026-12-12. Michelle: "I love the image but it seems like an odd fit for the overall theme." Keynes's phrase for the confidence that drives a boom: the horse is the animal, the apparition the spirit. The key, the face's id and art (fire-horse) and the card's line are as they were */, infierno: "The Inferno", ofrenda: "The Offering",
  talisman: "Pocket Saint", // The Talisman, renamed on 2026-11-25 when its art arrived
  // Not yet printed
  limpia: "The Cleansing", lagrimas: "The Tears",
};
export const loteriaTitleOf = (d) => d.printName || d.name;
// SYNERGY GLYPHS (2026-11-26): the mark of each Synergy that is not a Trader's own card (those show the Trader's portrait). SVG markup
// for a viewBox of -10 -10 20 20, drawn in currentColor: an ingot for the Metals set, a picture frame for Collector, a stack of
// coins for Income, a horseshoe for the track (Racehorse and Prediction Market). The card frame and the Playtest 3 table both read it.
export const SYNERGY_GLYPHS = {
  metals: '<polygon points="-8.5,5.5 -5.5,-4.5 5.5,-4.5 8.5,5.5" fill="currentColor"/><polygon points="-4.4,-2.6 4.4,-2.6 5.2,0.2 -5.2,0.2" fill="#1b1430" opacity=".3"/>',
  collector: '<rect x="-7.2" y="-7.2" width="14.4" height="14.4" rx="1.2" fill="none" stroke="currentColor" stroke-width="2.8"/><rect x="-2.8" y="-2.8" width="5.6" height="5.6" fill="currentColor"/>',
  income: '<ellipse cx="0" cy="5" rx="7.2" ry="2.9" fill="currentColor" stroke="#1b1430" stroke-width="1"/><ellipse cx="0" cy="0.4" rx="7.2" ry="2.9" fill="currentColor" stroke="#1b1430" stroke-width="1"/><ellipse cx="0" cy="-4.2" rx="7.2" ry="2.9" fill="currentColor" stroke="#1b1430" stroke-width="1"/>',
  track: '<path d="M -5.6,7.2 L -5.6,-1 A 5.6,5.6 0 0 1 5.6,-1 L 5.6,7.2" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/>',
};
// MEDALLIONS THAT SHOW INITIALS (2026-12-07). A medallion is a card's subject layer, cropped as for a face (50% 24%), and until now
// its initials were drawn under the art, so they showed through wherever the art is transparent (a "P" behind the roller coaster).
// The art now sits on the medallion's own ink. On four cards the subject layer does not reach the middle of that crop (measured:
// 0% to 1% opaque where the initials sit, and 28% or more on every other card), so their medallion was initials with a scrap of
// art at its edge: these show their initials alone, on the card frame and on the table. By face id. A card with no subject
// layer at all (Connor) needs no entry. After new art for one of the four, take it off this list and look at its medallion.
// THE THREE KINDS OF ASSET (2026-12-14). Michelle, after a test player who knew nothing about investing was "confused and discouraged":
// "the coach should explain how the assets are categorized", and "should we also give some visual indicators of the assets based on their
// risk category?" Each Asset is SAFE (earns a little, reliably: protected or steady), GROWTH (earns more, and the market can hurt it) or
// SPECULATIVE (usually loses money, now and then pays big), as the numbers were set (RISK AND REWARD, above). The word and its colour print
// on the Asset's tab, where "Invest" was (cardFace.js); the table, the Rules and the guided game's Coach say the same.
export const RISK = {
  safe: { word: 'Safe', color: '#2f6a3f', say: 'earns a little, reliably' },
  growth: { word: 'Growth', color: '#8a5a12', say: 'earns more, but the market can hurt it' },
  speculative: { word: 'Speculative', color: '#8e2a2a', say: 'usually loses money, now and then pays big' },
};
export const ASSET_RISK = {
  bono: 'safe', stablecoin: 'safe', jardin: 'safe', index: 'safe', goldbar: 'safe', realestate: 'safe', bluechip: 'safe',
  tech: 'growth', cava: 'growth', mine: 'growth', rideordie: 'growth', plata: 'growth', grail: 'growth', porkbellies: 'growth',
  meme: 'speculative', racehorse: 'speculative', oil: 'speculative', perp: 'speculative', junk: 'speculative', fineart: 'speculative',
};
// WHAT THE WORDS MEAN (2026-12-15; Michelle: "provide definitions/explanations for certain card types like 'limit order' or 'short'. Any
// investing terms that a non-trader might not know, including 'god candle'", and of the list: "short and informative"). Keyed by face id.
// Printed under the card's name like a dictionary entry (RcanaCard3), and shown larger when the card is enlarged on the table.
// A TRADER'S HANDLE (2026-12-17): printed under the name where an Asset prints what it means (DEFINE). Keyed by face id.
export const HANDLE = { "the-celebrity": "@k80trades" };
export const DEFINE = {
  // the pattern cards (2026-12-20, on trial), by design key until they have faces
  bullflag: 'a short pause in a rising market, after which traders expect it to go on rising',
  bearflag: 'a short pause in a falling market, after which traders expect it to go on falling',
  morningstar: 'a fall, a pause, then a rise: traders read it as the market turning up',
  eveningstar: 'a rise, a pause, then a fall: traders read it as the market turning down',
  doji: 'a candle with no body: the price ended where it began, and the market is undecided',
  soldiers: 'three rising candles in a row: traders read it as buyers taking charge',
  crows: 'three falling candles in a row: traders read it as sellers taking charge',
  spinningtop: 'a small candle with long wicks: neither buyers nor sellers won',
  bullengulf: 'a green candle bigger than the red one before it: buyers took over',
  bearengulf: 'a red candle bigger than the green one before it: sellers took over',
  hammer: 'a small candle with a long wick below: the price fell, then fought its way back',
  shootingstar: 'a small candle with a long wick above: the price soared, then fell back',
  'nativity-scene': 'the Niño is the Christ child, laid in the manger at midnight', // 2026-12-17 (Michelle: "what does that mean?")
  'el-toro': 'a stretch when prices keep rising',
  'el-oso': 'a stretch when prices keep falling',
  'blue-chip': 'stock in a big, long-trusted company',
  'meme-coin': 'a crypto coin driven by jokes and hype',
  'the-whale': 'an investor big enough to move prices alone',
  'seed-round': 'a startup’s first money from investors',
  'flash-crash': 'prices plunging in minutes, then bouncing back',
  'rug-pull': 'creators vanish with investors’ money',
  'stablecoin': 'a safe fund that pays steady interest',
  'yield-farm': 'a stock that pays you part of its profits',
  'short-squeeze': 'a rising price forces short sellers to buy, driving it higher',
  'god-candle': 'one huge green bar on a price chart',
  'the-perp': 'borrowed money that multiplies gains and losses',
  'limit-order': 'an order to trade only at a price you set',
  'the-short': 'a bet that a price will fall',
  'stop-loss': 'an order to sell before a loss gets bigger',
  'moral-hazard': 'taking risks because someone else pays for failure',
  'liquidity-trap': 'when cheap money stops getting anyone to spend',
  'black-swan': 'a rare shock nobody saw coming',
  'the-sell-off': 'everyone selling at once, so prices drop',
  'the-ponzi': 'early investors paid with newer investors’ money',
  'the-stimulus': 'government money pumped into the economy',
  'prediction-market': 'trading bets on what will happen',
  'junk-bond': 'a high-interest loan to a shaky company',
  'index-fund': 'one fund that owns a slice of the whole market',
  'forex': 'trading one country’s money for another’s',
  'savings-bond': 'a safe government loan that grows slowly',
  'tech-wreck': 'tech stocks crashing together',
  'fire-horse': 'the emotions that move markets',
  'collectibles': 'the rare card every collector wants',
};
export const MEDAL_INITIALS = ["savings-bond"]; // "garth-raider", "octobot", "the-short" until 2026-12-13: FACE_FOCUS (below) frames them from their card art
// FRAMED FROM THE CARD (2026-12-13). Michelle: "The assets with synergy traders need fixed so that the small round image is maximally
// visible. Some of the cards feature the first name letter, and some show a full body image instead of a head shot." A medallion
// was the partner's subject layer at one crop (50% 24%): a whole body for some, nothing at all for others (Connor has no subject
// layer; Leveraged Fund's is a shadow, The Short's a rooftop). A card listed here is framed from its own printed art (face3.webp)
// instead: [fx, fy, z] puts the point fx across and fy down the card (fractions of its width and height) at the circle's centre,
// with the card drawn z times the circle's width. A Trader's is a head and shoulders (z 2.3; fy no less than .177, or the circle
// shows the card's gold top edge); a companion card's is its subject, clear of the cost and valuation badges in its top corners.
// Used by the card frame's medallion (RcanaCard3.jsx), the table's Synergy mark and the table's Trader portraits (pt3-table).
// After new art for a card, look at its medallion and move its point. By face id.
export const FACE_FOCUS = {
  // Traders
  "el-unicornio": [0.46, 0.177, 2.3], "el-gato": [0.69, 0.177, 2.3], "la-investigadora": [0.55, 0.177, 2.3], "el-monje": [0.49, 0.177, 2.3],
  "el-diablito": [0.5, 0.177, 2.3], "the-celebrity": [0.48, 0.177, 2.3], "abuela": [0.5, 0.177, 2.3], "garth-raider": [0.48, 0.177, 2.3],
  "brent-crude": [0.5, 0.177, 2.3], "byzantine-general": [0.49, 0.18, 2.3], "octobot": [0.47, 0.19, 2.3],
  // their companion cards
  "seed-round": [0.47, 0.3, 1.8], "blue-chip": [0.5, 0.28, 1.8], "rosario": [0.52, 0.28, 2.0], "the-perp": [0.55, 0.3, 1.8],
  "meme-coin": [0.33, 0.195, 4.0], "racehorse": [0.4, 0.33, 1.8], "the-short": [0.47, 0.3, 1.9], "oil-field": [0.6, 0.32, 1.7], "tech-stock": [0.52, 0.3, 1.8],
};
// The card art's height over its width (face3.webp is 1024 x 1420), for placing a framed crop: top = 50% - fy * z * FACE_TALL.
export const FACE_TALL = 1420 / 1024;
export const titleOf = (d) => (EDITION === "loteria" ? loteriaTitleOf(d) : ENGLISH_TITLES[d.key] || d.name);

// The four that are cards of the traditional lotería deck itself (El Gallo, El
// Diablito, La Rosa, La Calavera), not only lotería in
// style. Reserved for the Lotería edition: still in this set until each is
// replaced or cut. Nothing reads this list yet; it is the record of the decision.
// (The Sacred Heart and The Bell were on this list; on 2026-11-20 both were kept in this set for good.
// The Burro, not a traditional lotería card but made for that edition, left the set the same day.)
export const LOTERIA_RESERVED = ["diablito", "rose", "skull"]; // El Gallo was the fourth; it left the set on 2026-11-21

// Each Asset carries its kind (THE THREE KINDS OF ASSET, above) as `risk`, for the engine: Our Lady's Favor pays off the speculative ones
// (2026-12-15, OUR LADY'S FAVOR, pt3-sim.js).
for (const d of DESIGNS) if (ASSET_RISK[d.key]) d.risk = ASSET_RISK[d.key];
