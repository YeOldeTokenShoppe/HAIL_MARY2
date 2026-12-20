// R-cana — the PRINTED side of each card: what the face shows that the game
// design does not define. One entry per card in the set.
//
//   id       slug for the face and its art (src/game/rcana/art/<id>.js,
//            public/TCG/rcana/<id>/). Not the design key — "diablito" is the
//            game's name for the card, "el-diablito" the card's own.
//   design   key into designs.js (e.g. "bull") — never the card's name. Type,
//            cost and rules text come from there unless overridden here.
//            The printed name comes from the design too (`printName`).
//   number   the card's lotería number, unique across the set.
//   rarity   Common | Uncommon | Rare | Mythic (RARITY_ORDER).
//   halo / hydro   the two boxes, filled from the design by type: a Trader's
//            Grace and LIQ; an Asset's Prosperity and Liquidity on sale; a
//            called Event's Prosperity. Others print blank. Set them only to
//            override deliberately. Cost prints in the tab automatically.
//   ability  the rules line as printed. Defaults to the design's text, but a
//            printed line is usually shorter than a simulator's. Use \n at
//            a clause boundary to keep triggers and outcomes easy to scan.
//   abilityName  optional override of a Trader's named ability in designs.js.
//                The inherited name sits beside its centered ABIL80 badge.
//   flavor   the character's line (quoted) or narration, below the rules.
//   printed  slots the frame image already prints, so the face leaves blank.
export const FACES = [
  {
    id: "el-diablito",
    design: "diablito",
    // `gloss`: the Spanish title in English, for the viewer caption, the
    // binder label and the table's enlarged view. It never prints on the
    // face — lotería names stay in Spanish on the card.
    gloss: "The Little Devil",
    number: 7,
    rarity: "Mythic",
    // halo/hydro come from the design (cred 10 / liq 2); set them here only
    // to print something other than what the game plays.
    // The coin in his art is the wager: income versus his reputation.
    ability: "At turn start, flip a coin.\nHeads: +1 coin · Tails: -1 CRED.",
    // In his own voice, since a Trader's line is printed as a quotation.
    flavor: "I never lie about the price. Only about the cost.",
    // LOTERIA_FRAME2 prints no text at all — tab cells and banner both come
    // out empty — so every ink slot is live.
    printed: {},
  },
  {
    id: "el-toro",
    design: "bull", // prints as "El Toro" — the design's printName
    // PROVISIONAL number and rarity — set deliberately before the set grows.
    number: 11,
    rarity: "Common",
    // The design has no rules text of its own (it is a flat 100 Prosperity),
    // so the printed line is written here. Progress cards narrate rather
    // than speak, so the flavor follows the rule.
    ability: "Bank 100 Prosperity.",
    flavor: "Up and to the right, and nothing in its way.",
    printed: {},
  },
  {
    id: "el-monje",
    design: "monje",
    gloss: "The Monk",
    // PROVISIONAL number and rarity.
    number: 12,
    rarity: "Uncommon",
    // Separate the trigger from its payout; the title has its own alignment.
    ability: "When you light a candle,\nbank 25 Prosperity.",
    // A Trader speaks; the quotation follows the rules and flourish.
    flavor: "The lack of money is the root of much evil. Tech billionaires excepted.",
    printed: {},
  },
  {
    id: "el-oso",
    design: "bear",
    // PROVISIONAL number and rarity.
    number: 13,
    rarity: "Uncommon",
    // A Calamity narrates (the line follows the rule).
    ability: "The target banks at most 75\nfrom a single card.",
    flavor: "Everyone’s a long-term investor now.",
    printed: {},
  },
  {
    id: "tech-stock",
    design: "tech",
    // PROVISIONAL number and rarity.
    number: 14,
    rarity: "Common",
    // An Asset's line says what it sells for; the boxes print value (100)
    // and cost (3), so the text carries the cash option.
    ability: "Sell for 5 coins,\nor bank 100 Prosperity.",
    flavor: "The future is bright. The earnings are pending.",
    printed: {},
  },
  {
    id: "abuela",
    design: "abuela",
    gloss: "The Grandmother",
    // PROVISIONAL number and rarity.
    number: 15,
    rarity: "Rare",
    // Keep the new threshold and the comparison on two balanced lines.
    ability: "Your gambles moon on 4+\ninstead of 5+.",
    // A Trader speaks; the quotation follows the rules and flourish.
    flavor: "I believe in taking chances. Preferably yours.",
    printed: {},
  },
  {
    id: "tortilla",
    design: "tortilla",
    // PROVISIONAL number and rarity.
    number: 16,
    rarity: "Rare",
    ability: "Clear any one Calamity.",
    // A Remedy narrates; the line follows the rule.
    flavor: "She appeared at breakfast. The spread closed by noon.",
    printed: {},
  },
  // The Bell left the set on 2026-11-26. Its face, kept:
  // {
  //   id: "la-campana",
  //   design: "bell",
  //   gloss: "The Bell",
  //   // PROVISIONAL number and rarity.
  //   number: 17,
  //   rarity: "Uncommon",
  //   ability: "Clear Bear Market.",
  //   flavor: "When it rings, the bear goes back to the hills.",
  //   printed: {},
  // },
  {
    id: "rosario",
    design: "rosary",
    gloss: "The Rosary",
    // PROVISIONAL number and rarity.
    number: 18,
    rarity: "Uncommon",
    ability: "When you light a candle,\ndraw a card.",
    flavor: "An intercession for your portfolio.",
    printed: {},
  },
  {
    id: "la-calavera",
    design: "skull",
    gloss: "Saint’s Skull", // The Skull until 2026-11-23
    // PROVISIONAL number and rarity.
    number: 19,
    rarity: "Uncommon",
    ability: "Whenever any player sells an Asset,\ncollect $20M.", // $30M until 2026-12-17
    flavor: "A good head for business.",
    printed: {},
  },
  {
    id: "el-unicornio",
    design: "unicornio",
    gloss: "The Unicorn",
    // PROVISIONAL number and rarity.
    number: 20,
    rarity: "Rare",
    // halo/hydro come from the design (cred 20 / liq 3). Shorter than the
    // simulator's line; the trigger and the payout on their own lines.
    ability: "In a bull market, your Growth and Speculative\nAssets sell for double their target.", // 2026-12-18 (was: unsold Assets counted toward the billion)
    // A Trader speaks, so the line prints as a quotation.
    flavor: "In a dance-off, narrative beats numbers every time.",
    printed: {},
  },
  {
    id: "el-gato",
    design: "gato",
    gloss: "The Cat",
    // PROVISIONAL number and rarity.
    number: 21,
    rarity: "Uncommon",
    // halo/hydro come from the design (cred 16 / liq 2). The trigger and
    // the outcome on their own lines.
    ability: "When seated, and each turn on a\nroll of 4+, knock one Calamity\noff your table.",
    // A Trader speaks, so the line prints as a quotation.
    flavor: "If it's on the table, it's fair game.",
    printed: {},
  },
  {
    id: "meme-coin",
    design: "meme", // prints as "Meme Coin" — the design's name
    // PROVISIONAL number and rarity.
    number: 22,
    rarity: "Common",
    // An Asset's line says what it sells for. The boxes print value (125)
    // and cost (2); the text carries the cash option and the gamble.
    ability: "Sell for 4 coins, or roll:\n5+ banks 125 Prosperity, else zero.",
    // An Asset narrates, so the flavor follows the rule unquoted.
    flavor: "How I Learned to Love the Hype",
    printed: {},
  },
  {
    id: "la-rosa",
    design: "rose", // prints as "La Rosa" — the design's printName
    gloss: "The Rose",
    // PROVISIONAL number and rarity.
    number: 23,
    rarity: "Uncommon",
    // The offer and its two outcomes; the design's line is a simulator's.
    ability: "Give it to a rival and light a candle. While your\ncandles burn, they can play no Calamity on you.\nPlay one on them, and the truce is broken.", // 2026-12-18: attacking ends the truce // since 2026-12-17 (a $50M gift, then a $20M gift with a short truce) // 2026-12-16: a gift of your own (rules.roseGift); it joined their portfolio before
    // A Grace narrates; the line follows the rule.
    flavor: "Given freely, it is worth more than it costs.",
    printed: {},
  },
  {
    id: "the-whale",
    design: "ballena", // prints as "The Whale" — a market force keeps its market name
    // PROVISIONAL number and rarity.
    number: 24,
    rarity: "Rare",
    // An on-draw Event (an Ambiguity: it moves value, and who gains is not
    // known until it fires); the printed line is the effect alone.
    ability: "The richest portfolio's best Asset\nmoves to the poorest player.",
    // An Event narrates; the line follows the rule.
    flavor: "When it surfaces, the whole sea moves.",
    printed: {},
  },
  {
    id: "la-fuente",
    design: "fountain", // prints as "La Fuente" — the design's printName
    gloss: "The Fountain",
    // PROVISIONAL number and rarity.
    number: 25,
    rarity: "Uncommon",
    // The toss and what it buys; the design's line is a simulator's.
    ability: "Toss in $10M: your odds of\nOur Lady’s Favor rise one step, past the shrine's three.", // $20M until 2026-12-17
    // A Grace narrates; the line follows the rule.
    flavor: "The original liquidity pool.",
    printed: {},
  },
  {
    id: "la-investigadora",
    design: "investigadora", // prints as "La Investigadora" — the design's name
    gloss: "The Investigator",
    // PROVISIONAL number and rarity.
    number: 26,
    rarity: "Uncommon",
    // The peek and the choice; the design's line is a simulator's.
    ability: "Once a turn, peek at the deck's top card.\nYou may send it to the bottom.",
    // A Trader speaks; the quotation follows the rules and flourish.
    flavor: "Everything is in the ledger. I just read it closer than you.",
    printed: {},
  },
  {
    id: "brent-crude", // el-gambusino until 2026-11-26: the new art is the oil man, not the miner (the mine's art and folder are kept on file)
    design: "prospector", // prints as "Brent Crude" (ENGLISH_TITLES) — El Gambusino is the design's name
    gloss: "The Wildcatter", // Brent Crude, the oil man (The Prospector until 2026-11-26)
    // PROVISIONAL number and rarity.
    number: 27,
    rarity: "Uncommon",
    // The design's line is already a card's length; printed as is.
    ability: "Assets you buy cost 1 less.",
    // A Trader speaks; the quotation follows the rules and flourish.
    flavor: "When they say ‘running out,’ I hear ‘going up.’", // gold and dig until 2026-11-26
    printed: {},
  },
  {
    id: "the-illumin80",
    design: "illuminati", // prints as "The Illumin80" — the design's name
    // PROVISIONAL number and rarity.
    number: 28,
    rarity: "Rare",
    // The trigger and the take; the design's line is a simulator's.
    ability: "The player furthest behind is initiated.\nEach rival passes them one random card.", // "You are initiated" until 2026-12-16: nobody turns a Market Report
    // An Event narrates; the line follows the rule.
    flavor: "You never see them buy. You only see the price move.",
    printed: {},
  },
  {
    id: "the-celebrity",
    design: "celebridad", // prints as "La Influencer" — the design's print name (was La Celebridad until 2026-11-12)
    gloss: "The Influencer",
    // PROVISIONAL number and rarity.
    number: 29,
    rarity: "Uncommon",
    // The fee and the bonus; the design's line is a simulator's.
    ability: "Whenever a card pays you,\npay 1 and collect 25 more.",
    // A Trader speaks; the quotation follows the rules and flourish.
    flavor: "Every eye on me is a dollar in the bank.",
    printed: {},
  },
  {
    id: "collectibles", // the art id: the velvet case of graded cards in the vault
    design: "grail", // prints as "Grail Card" — the design's name (The Holy Grail until 2026-11-23)
    // PROVISIONAL number and rarity. The collector's grail: the one card
    // you chase. Number inherited from the retired El Cáliz Relic.
    number: 68,
    rarity: "Rare",
    // An Asset's line says what it sells for; the boxes print value (100)
    // and cost (3), so the text carries the cash option and the gem price.
    ability: "Sell for 5 coins, or bank 100 —\n250 while three candles burn.",
    // An Asset narrates, so the flavor follows the rule unquoted.
    flavor: "The quest is eternal. The supply is limited.",
    printed: {},
  },
  {
    id: "the-mine",
    design: "mine", // prints as "The Mother Lode" — the design's name (The Mine until 2026-11-21; the id and art folder keep the old name)
    // PROVISIONAL number and rarity. (Inherited from Gold, whose art this is.)
    number: 31,
    rarity: "Common",
    // An Asset's line says what it sells for; the boxes print value (75)
    // and cost (4), so the text carries the cash option and the growth.
    ability: "Sell for 4 coins, or bank 75 Prosperity.\nEach round held: worth 25 more.",
    // An Asset narrates, so the flavor follows the rule unquoted.
    flavor: "Those who diligently seek her find fortune.",
    printed: {},
  },
  {
    id: "real-estate",
    design: "realestate", // prints as "Real Estate" — the design's name
    // PROVISIONAL number and rarity.
    number: 32,
    rarity: "Rare",
    // An Asset's line says what it sells for; the boxes print value (150)
    // and cost (5), so the text carries the cash option and the bear-proofing.
    ability: "Sell for 8 coins, or bank 150 Prosperity.\nBear Market cannot cap it.",
    // An Asset narrates, so the flavor follows the rule unquoted.
    flavor: "The first and last refuge of the portfolio.",
    printed: {},
  },
  // Treasure Map left the set on 2026-11-26. Its face, kept:
  // {
  //   id: "treasure-map",
  //   design: "map", // prints as "El Mapa" — the design's printName
  //   // PROVISIONAL number and rarity.
  //   number: 33,
  //   rarity: "Uncommon",
  //   // A Relic: held, never sold. The box prints its cost (2).
  //   ability: "X marks the spot:\nwhenever you sell an Asset,\ndraw a card.",
  //   flavor: "Untold riches. Approximate directions.",
  //   printed: {},
  // },
  {
    id: "oil-field",
    design: "oil", // prints as "Oil Field Claim" — the design's name
    // PROVISIONAL number and rarity.
    number: 34,
    rarity: "Rare",
    // An Asset's line says what it sells for. The boxes print value (175)
    // and cost (3); the text carries the cash option and the gamble.
    ability: "Sell for 3 coins, or roll:\n3+ gushes 175 Prosperity, else 25.",
    // An Asset narrates, so the flavor follows the rule unquoted.
    flavor: "Yesterday’s dirt. Tomorrow’s dynasty.",
    printed: {},
  },
  {
    id: "ride-or-die",
    design: "rideordie", // prints as "Classic Car" — the design's name (Ride or Die until 2026-11-25; The Lowrider until 2026-11-21)
    // PROVISIONAL number and rarity.
    number: 35,
    rarity: "Rare",
    // An Asset since 2026-11-15: the boxes print value (100) and cost (3).
    // The caption painted on the car is the card's title now, so the rules line no longer opens with it.
    ability: "Your Assets stay with you.\nThe Whale and The Wheel pass you by.",
    flavor: "Our Lady. Your ride or die.",
    printed: {},
  },
  {
    id: "tax-collector",
    design: "taxman", // prints as "Tax Collector" — the design's name
    // PROVISIONAL number and rarity.
    number: 36,
    rarity: "Uncommon",
    // A Calamity narrates (the line follows the rule).
    ability: "The target pays 1 to the bank\nat the start of each turn.",
    flavor: "Your success has not gone unnoticed.",
    printed: {},
  },
  {
    id: "seed-round",
    design: "semilla", // prints as "Seed Round" — the design's name
    // PROVISIONAL number and rarity.
    number: 37,
    rarity: "Common",
    // A called Event you plant: the boxes print value (150) and cost (1);
    // the text carries the wait.
    ability: "Plant it: four rounds on,\nit blooms — bank 150.",
    flavor: "Everything that blooms was buried first.",
    printed: {},
  },
  {
    id: "flash-crash",
    design: "crash", // prints as "Flash Crash" — the design's name
    // PROVISIONAL number and rarity.
    number: 38,
    rarity: "Uncommon",
    // A Calamity narrates (the line follows the rule).
    ability: "Everyone holding 8 or more Liquidity\nloses a quarter of it.", // a quarter since Playtest 3 (RULES.crash 0.25); the line said half until 2026-11-23
    flavor: "Going down. Skipping floors.",
    printed: {},
  },
  {
    id: "rug-pull",
    design: "rug", // prints as "Rug Pull" — the design's name
    // PROVISIONAL number and rarity.
    number: 39,
    rarity: "Uncommon",
    // A Calamity narrates (the line follows the rule).
    ability: "Your rival discards the Asset\nthey bought most recently.",
    flavor: "Nobody checks who is holding the other end.",
    printed: {},
  },
  {
    id: "quantum-hack",
    design: "hack", // prints as "Quantum Hack" — the design's name
    // PROVISIONAL number and rarity.
    number: 40,
    rarity: "Uncommon",
    // A Calamity narrates (the line follows the rule).
    ability: "Take $40M from your rival.",
    flavor: "The lock held. The math did not.",
    printed: {},
  },
  {
    id: "mardi-gras",
    design: "mardigras", // prints as "Mardi Gras" — the design's name
    // PROVISIONAL number and rarity.
    number: 41,
    rarity: "Uncommon",
    // The throws, then Ash Wednesday; the design's line is a simulator's.
    ability: "Everyone rolls the die and collects\n$10M for each point rolled.", // "1 Liquidity" until 2026-12-18 (the old unit: $10M) // Playtest 3 has no Credibility points, so nothing is repented; the line still said so until 2026-11-23
    // An Event narrates; the line follows the rule.
    flavor: "Let the good times roll.",
    printed: {},
  },
  // La Horchata left this set on 2026-11-21 (reserved for the Lotería edition). Its face, kept for that edition:
  // {
  //   id: "la-horchata",
  //   design: "horchata", // prints as "La Horchata" — the design's printName
  //   gloss: "The Rice Drink",
  //   // PROVISIONAL number and rarity.
  //   number: 42,
  //   rarity: "Common",
  //   // The refresh; the design's line is a simulator's.
  //   ability: "Discard up to 2 cards,\nthen draw that many plus one.",
  //   // A Remedy narrates; the line follows the rule.
  //   flavor: "Time for something refreshing.",
  //   printed: {},
  // },
  {
    id: "stablecoin",
    design: "stablecoin", // prints as "Money Market" — the design's name (Stablecoin until 2026-12-07)
    // PROVISIONAL number and rarity.
    number: 43,
    rarity: "Common",
    // An Asset's line says what it sells for. The boxes print value (50)
    // and cost (2); the text carries the cash option and the yield.
    ability: "Sell for 3 coins, or bank 50 Prosperity.\nWhile held: collect 1 Liquidity each turn.",
    // An Asset narrates, so the flavor follows the rule unquoted.
    flavor: "Wealth building, like clockwork.", // "It never moons" until 2026-12-07, when the Stablecoin became the Money Market
    printed: {},
  },
  {
    id: "yield-farm",
    design: "jardin", // prints as "Dividend Stock" — the design's name (Yield Farm until 2026-11-26; the id and art folder keep the old name)
    // PROVISIONAL number and rarity.
    number: 44,
    rarity: "Uncommon",
    // An Asset's line says what it sells for. The boxes print value (50)
    // and cost (4); the text carries the cash option, the yield and the
    // catch (until 2026-11-26 an Event discarded it; Dividend Stock simply pays).
    ability: "Collect 2 Liquidity at the start of your turn.",
    // An Asset narrates, so the flavor follows the rule unquoted.
    flavor: "Reliable yields, season after season.",
    printed: {},
  },
  {
    id: "blue-chip",
    design: "bluechip", // prints as "Blue Chip" — the design's name
    // PROVISIONAL number and rarity.
    number: 45,
    rarity: "Rare",
    // An Asset's line says what it sells for. The boxes print value (250)
    // and cost (6); the text carries the cash option. No yield — it just
    // holds.
    ability: "Sell for 10 coins, or bank 250 Prosperity.",
    // An Asset narrates, so the flavor follows the rule unquoted.
    flavor: "It was here before you. It will be here after.",
    printed: {},
  },
  {
    id: "scandal",
    design: "escandalo", // prints as "Scandal" — the design's name
    // PROVISIONAL number and rarity.
    number: 46,
    rarity: "Uncommon",
    // A Calamity narrates (the line follows the rule). The design: the seated
    // Trader loses 5 Credibility when it breaks, then 2 more each turn until cleared.
    ability: "Until cleared, the seated Trader\nloses 5 Credibility now, then 2 each turn.",
    flavor: "Not all publicity is good when your reputation is your stock-in-trade.",
    printed: {},
  },
  {
    id: "exit-scam",
    design: "scam", // prints as "The Swindle" — the design's name (Exit Scam until 2026-12-07)
    // PROVISIONAL number and rarity.
    number: 47,
    rarity: "Uncommon",
    // A Calamity narrates (the line follows the rule). A one-time hit since 2026-11-20.
    ability: "Your rival loses $75M.",
    flavor: "The sign says closed. The money says gone.",
    printed: {},
  },
  {
    id: "tech-wreck",
    design: "techwreck", // prints as "Tech Wreck" — the design's name (Tech Wrecked until 2026-11-23, Tech Rekt until 2026-12-07)
    // PROVISIONAL number and rarity.
    number: 48,
    rarity: "Uncommon",
    // A Calamity narrates (the line follows the rule). The design: each player's
    // most valuable Asset is scrapped for 1 Liquidity (every Tech Stock, until 2026-11-23).
    ability: "Each player’s most valuable Asset is wrecked:\nits holder scraps it for 1 Liquidity.",
    flavor: "Once valued by potential. Now valued by weight.",
    printed: {},
  },
  {
    id: "full-moon",
    design: "moon", // prints as "Full Moon" — the design's name
    // PROVISIONAL number and rarity.
    number: 49,
    rarity: "Uncommon",
    // The design has no rules text of its own (it is a flat 150 Prosperity,
    // played from the hand), so the printed line is written here.
    ability: "Bank 150 Prosperity.",
    // An Event narrates; the line follows the rule.
    flavor: "Fortune is a matter of perspective.",
    printed: {},
  },
  {
    id: "holy-roller",
    design: "holyroller", // prints as "The Holy Roller" — the design's name
    // Number per set/numbers.js; rarity PROVISIONAL (Common until tiers are set).
    number: 52,
    rarity: "Common",
    // An on-draw Event; the design's line is a simulator's, so the printed
    // one is written here. This is Playtest 2's line: she is a market card at the Playtest 3 table, and the
    // code-drawn frame prints TRINITY_TEXT.holyroller (set/trinity.js) over it (2026-12-02).
    ability: "She rolls through: every player\ndraws a card and collects 1 Liquidity.",
    // An Event narrates; the line follows the rule.
    flavor: "Expect sudden shifts in direction.",
    printed: {},
  },
  {
    id: "virtual-mary",
    design: "virtual", // prints as "Virtual Mary" — the design's name (no article since 2026-11-23)
    // Number per set/numbers.js; rarity PROVISIONAL (Common until tiers are set).
    number: 54,
    rarity: "Common",
    // An on-draw Event (an Ambiguity: it reshuffles every hand, and whether
    // that helps is not known until it fires); the printed line is the
    // effect alone.
    ability: "Every player shuffles their hand\ninto their deck and draws that many.",
    // An Event narrates; the line follows the rule.
    flavor: "Sufficiently advanced technology or a miracle? You decide.",
    printed: {},
  },
  {
    id: "fire-horse",
    design: "fuego", // prints as "Nuestra Señora del Fuego" — the design's name
    gloss: "Our Lady on Fire",
    // Number per set/numbers.js; rarity PROVISIONAL (Common until tiers are set).
    number: 53,
    rarity: "Common",
    // An on-draw Event; the design's line is a simulator's, so the printed
    // one is written here. This is Playtest 2's line: she is a bull market at the Playtest 3 table, and the
    // code-drawn frame prints TRINITY_TEXT.fuego (set/trinity.js) over it (2026-12-02).
    ability: "Confidence runs through the market. A bull market:\nthis round, every Asset's price is $75M higher.",
    // An Event narrates; the line follows the rule.
    flavor: "To tame the market, know the nature of the beast.",
    printed: {},
  },
  {
    id: "anima-sola",
    design: "anima", // prints as "Ánima Sola" — the design's name
    gloss: "Purgatory", // The Lonely Soul until 2026-11-23
    // Number per set/numbers.js; rarity PROVISIONAL (Common until tiers are set).
    number: 79,
    rarity: "Common",
    // The candle and who it brings back; the design's line is a simulator's.
    ability: "Light a candle. One of your rival's Assets waits:\nit cannot be sold on their next turn.", // its second line since 2026-12-03 (it brought a discredited Trader back until the cut list)
    // A Grace narrates; the line follows the rule.
    flavor: "Poor planning. Long penance.",
    printed: {},
  },
  // Enigma Machine left the set on 2026-11-26. Its face, kept:
  // {
  //   id: "enigma-machine",
  //   design: "enigma", // prints as "El Enigma" — the design's printName
  //   gloss: "The Enigma",
  //   // Number per set/numbers.js; rarity PROVISIONAL (Common until tiers are set).
  //   number: 69,
  //   rarity: "Common",
  //   // A Relic equips; the printed line is the intercept, shorter than the
  //   // design's simulator line.
  //   ability: "Discard it when an Event fires on your draw:\nthat Event is cancelled for everyone.",
  //   // A Relic narrates; the line follows the rule.
  //   flavor: "Every message was read. Not one was received.",
  //   printed: {},
  // },
  {
    id: "byzantine-general",
    design: "general", // prints as "El General" — the design's printName
    gloss: "The General",
    // Number per set/numbers.js; rarity PROVISIONAL (Common until tiers are set).
    number: 1,
    rarity: "Common",
    // Equanimity 3 is his stat; the ability rewards the fail.
    ability: "When a Calamity fails against\nyour Equanimity, collect 1 coin.",
    // A Trader speaks; the quotation follows the rules and flourish.
    flavor: "Two of my generals say no. Then it is no.",
    printed: {},
  },
  {
    id: "octobot",
    design: "bot", // prints as "El Octobot" — the design's printName
    gloss: "The Octobot",
    // Number per set/numbers.js; rarity PROVISIONAL (Common until tiers are set).
    number: 2,
    rarity: "Common",
    // Eight Arms (2026-11-20): a second action, a sale; and still no prayers.
    ability: "You may sell an Asset on the\nturn you buy it.", // High-Frequency Trading (2026-12-19; was Eight Arms, No Soul) // the frame prints TRINITY_TEXT.bot; this line kept in step (2026-12-17)
    // A Trader speaks; the quotation follows the rules and flourish.
    flavor: "I don't hold. I execute.", // "I do not pray. I execute." until 2026-12-19: it sees Our Lady now
    printed: {},
  },
  // El Gallo left this set on 2026-11-21 (reserved for the Lotería edition). Its face, kept for that edition:
  // {
  //   id: "el-gallo",
  //   design: "gallo", // prints as "El Gallo" — the design's name
  //   gloss: "The Rooster",
  //   // Number per set/numbers.js; rarity PROVISIONAL (Common until tiers are set).
  //   number: 81,
  //   rarity: "Common",
  //   // An Asset's line says what it sells for. The boxes print value (75)
  //   // and cost (2); the text carries the cash option and the fight.
  //   ability: "Sell for 2 coins, or bank 75 Prosperity.\nEach turn, roll: a 6 collects 2; a 1 kills him.",
  //   // An Asset narrates, so the flavor follows the rule unquoted.
  //   flavor: "He crows every morning. One of them is his last.",
  //   printed: {},
  // },
  // Cult of Personal80 was CUT on 2026-11-21 (see designs.js). Its drafted face entry, kept as a record:
  // (design "cult"; it had no face yet: a face needs its art file
  // (art/cult-of-personal80.js, registered in art/index.js). The entry, ready for that day:
  // {
  //   id: "cult-of-personal80",
  //   design: "cult", // prints as "Cult of Personal80" — the design's name
  //   // Number per set/numbers.js (El Gallo's, until 2026-11-21); rarity PROVISIONAL.
  //   number: 81,
  //   rarity: "Uncommon",
  //   // A Relic equips; the printed lines are its rule and its price.
  //   ability: "Your Trader collects $10M more, and good standing\npays even in scandal. No other may take the seat.",
  //   // A Relic narrates; the line follows the rule. DRAFT.
  //   flavor: "They read the charges. Then they bought more.",
  //   printed: {},
  // },
  // La Vaca left this set on 2026-11-21 (reserved for the Lotería edition). Its face, kept for that edition:
  // {
  //   id: "la-vaca",
  //   design: "vaca", // prints as "La Vaca" — the design's name
  //   gloss: "The Cow",
  //   // Number per set/numbers.js; rarity PROVISIONAL (Common until tiers are set).
  //   number: 82,
  //   rarity: "Common",
  //   // An Asset's line says what it sells for. The boxes print value (75)
  //   // and cost (3); the text carries the meat price and the milk.
  //   ability: "Sell for 6 coins, or bank 75 Prosperity.\nMilk: collect 1 Liquidity each turn.",
  //   // An Asset narrates, so the flavor follows the rule unquoted.
  //   flavor: "Milk her every morning, or sell her once.",
  //   printed: {},
  // },
  // El Aguacate left this set on 2026-11-21 (reserved for the Lotería edition). Its face, kept for that edition:
  // {
  //   id: "el-aguacate",
  //   design: "aguacate", // prints as "El Aguacate" — the design's name
  //   gloss: "The Avocado",
  //   // Number per set/numbers.js; rarity PROVISIONAL (Common until tiers are set).
  //   number: 83,
  //   rarity: "Common",
  //   // An Asset's line says what it sells for. The boxes print value (50)
  //   // and cost (3); the text carries the cash option and the ripening —
  //   // 50 green, 150 on the second round held, then 50 less each round.
  //   ability: "Sell for 2 coins, or bank 50 Prosperity.\nRipe on round two: 150. Then 50 less a round.",
  //   // An Asset narrates, so the flavor follows the rule unquoted.
  //   flavor: "There is one perfect day. It is never today.",
  //   printed: {},
  // },
  {
    id: "la-cava",
    design: "cava", // prints as "La Cava" — the design's name
    gloss: "The Cellar",
    // Number per set/numbers.js; rarity PROVISIONAL (Common until tiers are set).
    number: 3,
    rarity: "Common",
    // An Asset's line says what it sells for. The boxes print value (50)
    // and cost (3); the text carries the cash option, the vintage's growth
    // and the uncorking (discard it to light a candle).
    ability: "Sell for 3 coins, or bank 50 Prosperity.\nWorth 25 more a round. Uncork: light a candle.",
    // An Asset narrates, so the flavor follows the rule unquoted.
    flavor: "It gets better every year you do not open it.",
    printed: {},
  },
  {
    id: "la-plata",
    design: "plata", // prints as "La Plata" — the design's name
    gloss: "Quicksilver", // mercury, element 80 (Silver until 2026-11-23)
    // Number per set/numbers.js; rarity PROVISIONAL (Common until tiers are set).
    number: 80, // element 80
    rarity: "Common",
    // An Asset's line says what it sells for. The boxes print value (125)
    // and cost (3); the text carries the cash option and the flight to
    // safety.
    ability: "Sell for 3 coins, or bank 125 Prosperity.\nIn a Flash Crash you lose nothing and bank 25.",
    // An Asset narrates, so the flavor follows the rule unquoted.
    flavor: "You cannot hold it. You can only hold onto it.",
    printed: {},
  },
  {
    id: "savings-bond",
    design: "bono", // prints as "Savings Bond" — the design's name (no article since 2026-11-23)
    // Number per set/numbers.js; rarity PROVISIONAL (Common until tiers are set).
    number: 84,
    rarity: "Common",
    // An Asset's line says what it sells for. The boxes print value (25)
    // and cost (2); the text carries the cash option, the growth and the
    // immunity to The Bear.
    ability: "Sell for 2 coins, or bank 25 Prosperity,\n+25 each round held. Bear Market cannot touch it.",
    // An Asset narrates, so the flavor follows the rule unquoted.
    flavor: "She bought it the day you were born.",
    printed: {},
  },
  {
    id: "the-perp",
    design: "perp", // prints as "Leveraged Fund" — the design's name (was The Perp, then Perpetuals until 2026-12-07)
    // Number per set/numbers.js; rarity PROVISIONAL (Common until tiers are set).
    number: 70,
    rarity: "Common",
    // An Asset's line says what it sells for. The boxes print value (75)
    // and cost (4); the text carries the cash option, the leverage and the
    // liquidation (a Bear Market played on its holder discards it).
    ability: "Sell for 4 coins, or bank 75 Prosperity.\nLeverage: sells double; Bear Market liquidates it.",
    // An Asset narrates, so the flavor follows the rule unquoted.
    flavor: "The ride never stops. The rider sometimes does.",
    printed: {},
  },
  {
    id: "el-tatuaje",
    design: "tattoo", // prints as "El Tatuaje" — the design's printName
    gloss: "The Tattoo",
    // Number per set/numbers.js; rarity PROVISIONAL (Common until tiers are set).
    number: 73,
    rarity: "Common",
    // A Relic equips; the printed line is the design's upkeep heal.
    ability: "Inked devotion: at the start of your turn,\nyour seated Trader regains 1 Credibility.",
    // A Relic narrates; the line follows the rule.
    flavor: "Universally beloved icon.",
    printed: {},
  },
  {
    id: "short-squeeze",
    design: "squeeze", // prints as "Short Squeeze" — the design's name
    // Number per set/numbers.js; rarity PROVISIONAL (Common until tiers are set).
    number: 9,
    rarity: "Common",
    // A played Event: the boxes print value (100) and cost (3); the text
    // carries the per-Calamity bonus and the immunity to The Bear's cap.
    ability: "Bank 100 Prosperity, +50 for each\nCalamity on you. Bear Market cannot cap it.",
    // An Event narrates; the line follows the rule.
    flavor: "Every exit was bought. The only way left is up.",
    printed: {},
  },
  {
    id: "god-candle",
    design: "godcandle", // prints as "God Candle" — the design's name (no article since 2026-11-23)
    // Number per set/numbers.js; rarity PROVISIONAL (a windfall, so Rare for now).
    number: 57,
    rarity: "Rare",
    // An on-draw Opportunity: it resolves as drawn, then leaves its bonus on
    // the table until the drawer's next turn. That is Playtest 2's rule: as a Market Report at the Playtest 3
    // table it burns for the round, and the code-drawn frame prints TRINITY_TEXT.godcandle over this line (2026-12-02).
    ability: "A bull market: this round,\nevery Asset’s price is $100M higher.",
    // An Event narrates; the line follows the rule.
    flavor: "The heavens opened. The shorts closed.",
    printed: {},
  },
  {
    id: "lottery-ticket",
    design: "lottery", // prints as "Lottery Ticket" — the design's name (no article since 2026-11-23) ("El Boleto" in the Lotería edition)
    gloss: "The Ticket",
    // Number per set/numbers.js; rarity PROVISIONAL (Common until tiers are set).
    number: 71,
    rarity: "Common",
    // A Relic equips; the printed line is the design's per-turn scratch.
    ability: "Scratch at the start of each turn: roll.\nA 6 wins 150 Prosperity, and the Ticket is spent.",
    // A Relic narrates; the line follows the rule.
    flavor: "Somebody has to win. Nobody said when.",
    printed: {},
  },
  // The Keys left this set on 2026-11-21 (merged into The Talisman). Its face, kept:
  // {
  //   id: "the-keys",
  //   design: "keys", // prints as "The Keys" — the design's name ("Las Llaves" in the Lotería edition)
  //   gloss: "The Keys",
  //   // Number per set/numbers.js; rarity PROVISIONAL (Uncommon, beside La Campana).
  //   number: 63,
  //   rarity: "Uncommon",
  //   // A Relic since 2026-11-20: self-custody, so the two frauds that take cash cannot be played on you.
  //   ability: "Quantum Hack and Exit Scam\ncannot be played on you.",
  //   // A Relic narrates; the line follows the rule. The proverb, answered.
  //   flavor: "Not your keys, not your coins. These are yours.",
  //   printed: {},
  // },
  // The Audit left this set on 2026-11-21 (merged into The Talisman). Its face, kept:
  // {
  //   id: "the-audit",
  //   design: "audit", // prints as "The Audit" — the design's name (a market name, no lotería title)
  //   // Number per set/numbers.js; rarity PROVISIONAL (Uncommon, beside The Keys among the protections).
  //   number: 87,
  //   rarity: "Uncommon",
  //   // A Relic equips; a protection: the one Calamity it wards cannot be played on you.
  //   ability: "Rug Pull cannot be played on you.",
  //   // A Relic narrates; the line follows the rule.
  //   flavor: "She read the fine print. There was no rug.",
  //   printed: {},
  // },
  // Sacred Geom8ry left the set on 2026-11-26. Its face, kept:
  // {
  //   id: "sacred-geometry",
  //   design: "geometry", // prints as "Sacred Geometry" — the design's name
  //   // Number per set/numbers.js; rarity PROVISIONAL. The first card with LIVE 3D art
  //   // (art/sacred-geometry.js: live3d).
  //   number: 72,
  //   rarity: "Rare",
  //   // A Relic equips; the printed line is the design's bonus on called Events.
  //   ability: "Everything aligns:\nyour called Events bank 25 more.",
  //   // A Relic narrates; the line follows the rule.
  //   flavor: "Look long enough and the lines agree.",
  //   printed: {},
  // },
  {
    id: "the-singular80",
    design: "singular", // prints as "The Singular80" — the design's name
    // Number per set/numbers.js; rarity PROVISIONAL (it changes the whole game, and there is one).
    // The second card with LIVE 3D art (art/the-singular80.js: live3d).
    number: 87,
    rarity: "Rare",
    // An on-draw Ambiguity: it resolves as drawn and never ends.
    ability: "From now on, every player takes\ntwo main actions each turn.",
    // An Event narrates; the line follows the rule. DRAFT.
    flavor: "After this, there is no later.",
    printed: {},
  },
  {
    id: "prediction-market",
    design: "predict", // prints as "Prediction Market" — the design's name (no article since 2026-11-23) (a market name, no lotería title)
    // Number per set/numbers.js; rarity PROVISIONAL (Uncommon until tiers are set).
    number: 83,
    rarity: "Uncommon",
    // The first printed Location: it builds, then offers its bet once a turn.
    // The design's line is a simulator's; the face keeps the odds and the stake.
    ability: "Stake $20M, name your odds: 3+ pays $30M,\n5+ pays $50M, an 8 pays $200M. A miss loses it.",
    // A Location narrates; the line follows the rule.
    flavor: "Everybody is certain. One ticket cashes.",
    printed: {},
  },
  {
    id: "confession",
    design: "confession", // prints as "Coin-Op Confession" — the design's name (The Confession until 2026-11-21)
    // Number per set/numbers.js; rarity PROVISIONAL (Uncommon until tiers are set).
    number: 81,
    rarity: "Uncommon",
    // A Grace goes to the shrine; the line is the candle and what it buys.
    // The design's line is a simulator's; the face matches the Card3 line in trinity.js.
    ability: "Light a candle: your Trader is restored,\neven under a Scandal. It lifts The Inferno.",
    // A Grace narrates; the line follows the rule.
    flavor: "Insert coin. Absolution while you wait.",
    printed: {},
  },
  // The Mission left the set on 2026-11-26. Its face, kept:
  // {
  //   id: "the-mission",
  //   design: "mission", // prints as "The Mission" — the design's name
  //   // Number per set/numbers.js; rarity PROVISIONAL (Uncommon until tiers are set).
  //   number: 77,
  //   rarity: "Uncommon",
  //   // The second printed Location: it builds, then pays alms to whoever is behind.
  //   // The design's line is a simulator's; the face keeps the test and the sum.
  //   ability: "Start your turn with less cash than\nevery rival, and collect $20M.",
  //   // A Location narrates; the line follows the rule.
  //   flavor: "Whoever has least is served first.",
  //   printed: {},
  // },
  {
    id: "nativity-scene",
    design: "nacimiento", // prints as "The Nativity" — the design's name
    // Number per set/numbers.js; rarity PROVISIONAL (Uncommon until tiers are set).
    number: 30,
    rarity: "Uncommon",
    // The third printed Location: it builds, fills over three turns, then pays and packs away.
    // The design's line is a simulator's; the face keeps the count and the payout.
    ability: "Set it out. Three rounds on, the Niño arrives:\nlight a candle and collect $75M.", // the Location's wording until 2026-12-17; now as TRINITY_TEXT.nacimiento
    // A Location narrates; the line follows the rule.
    flavor: "Even the bull and the bear kneel tonight.",
    printed: {},
  },
  {
    id: "the-catacombs",
    design: "catacumbas", // prints as "Las Catacumbas" — the design's printName
    // Number per set/numbers.js; rarity PROVISIONAL (Uncommon until tiers are set).
    number: 62,
    rarity: "Uncommon",
    // The fourth printed Location (2026-11-25): cold storage. The design's line is a
    // simulator's; the face keeps the move and what it buys.
    ability: "Once a turn, move one Asset down or up.\nBelow, nothing can touch it or sell it.",
    // A Location narrates; the line follows the rule. DRAFT.
    flavor: "Nothing down here has ever been lost.",
    printed: {},
  },
  {
    id: "the-stimulus",
    design: "stimulus", // prints as "The Stimulus" — the design's name
    // Number per set/numbers.js; rarity PROVISIONAL (Uncommon until tiers are set).
    number: 65,
    rarity: "Uncommon",
    // A Remedy's line names what it clears; this one clears four of the money Calamities.
    ability: "Collect $50M. Clear a Bear Market, a Tax\nCollector or a Liquidity Trap if you have one.",
    // A Remedy narrates; the line follows the rule.
    flavor: "Fresh off the press. The trouble is papered over.",
    printed: {},
  },
  // Diamond Hands left the set on 2026-11-26. Its face, kept:
  // {
  //   id: "diamond-hands",
  //   design: "diamond", // prints as "Diamond Hands" — the design's name (a market name, no lotería title)
  //   // Number per set/numbers.js; rarity PROVISIONAL (Uncommon until tiers are set).
  //   number: 82,
  //   rarity: "Uncommon",
  //   // A Relic equips; the printed line is the design's bonus and its ward.
  //   ability: "Assets held three rounds or more sell for $25M\nmore. Paper Hands cannot be played on you.",
  //   // A Relic narrates; the line follows the rule.
  //   flavor: "Hold. The pressure is what makes them.",
  //   printed: {},
  // },
  // Paper Hands left the set on 2026-11-26. Its face, kept:
  // {
  //   id: "paper-hands",
  //   design: "paperhands", // prints as "Paper Hands" — the design's name (a market name, no lotería title)
  //   // Number per set/numbers.js; rarity PROVISIONAL (Uncommon until tiers are set).
  //   number: 60,
  //   rarity: "Uncommon",
  //   // A Calamity narrates (the line follows the rule).
  //   ability: "Each turn the target sells the Asset\nthey bought last, for its cash price.",
  //   flavor: "They fold at the first gust.",
  //   printed: {},
  // },
  {
    id: "the-inferno",
    design: "infierno", // prints as "The Inferno" — ENGLISH_TITLES (the design is El Infierno)
    gloss: "The Inferno",
    // Number per set/numbers.js; rarity PROVISIONAL (Uncommon until tiers are set).
    number: 61,
    rarity: "Uncommon",
    // A Calamity narrates (the line follows the rule).
    ability: "The target cannot ask for\nOur Lady’s Favor or offer a Grace.",
    flavor: "Nine circles. Good news: your guide has nine lives. Bad news: you don't.",
    printed: {},
  },
  {
    id: "back-to-the-80s",
    design: "eighties", // prints as "Back to the 80s" — the design's name
    // Number per set/numbers.js (88 of 88: the portal closes the set); rarity PROVISIONAL (Rare, like
    // The Singular80 — the other card that is a door). The first FULL ART card (art/back-to-the-80s.js:
    // fullArt), its words set on the picture.
    number: 88,
    rarity: "Rare",
    // A Location builds; the line is the design's extra look on the draw.
    ability: "At the start of your turn, look at one extra card\nfrom your deck, then choose which to draw.",
    // A Location narrates; the line follows the rule.
    flavor: "The future was better the first time.",
    printed: {},
  },
  {
    id: "the-ponzi",
    design: "ponzi", // prints as "The Ponzi" — the design's name (a market name, no lotería title)
    // Number per set/numbers.js; rarity PROVISIONAL (Uncommon until tiers are set).
    number: 78,
    rarity: "Uncommon",
    // A played Event: the boxes print cost (2); the text carries the per-rival-Asset
    // take and the leak to the room.
    ability: "Bank 25 for each Asset a rival holds.\nThen each rival collects 1.",
    // An Event narrates; the line follows the rule.
    flavor: "Everyone gets paid, in order of arrival.",
    printed: {},
  },
  {
    id: "the-inheritance",
    design: "inherit", // prints as "The Inheritance" — the design's name
    // Number per set/numbers.js; rarity PROVISIONAL (Uncommon until tiers are set).
    number: 8,
    rarity: "Uncommon",
    // The choice is time (2026-11-23): 5 coins at once, or 100 Prosperity five rounds on. With one money the old
    // line (3 coins, or 50 Prosperity) was no choice at all.
    ability: "Take 5 coins now, or put it in trust:\nfive rounds on, bank 100 Prosperity.",
    // An Event narrates; the line follows the rule.
    flavor: "Where there’s a will, there are conditions.",
    printed: {},
  },
  {
    id: "fall-from-grace",
    design: "fall", // prints as "Fall From Grace" — the design's name
    // Number per set/numbers.js; rarity PROVISIONAL (Uncommon until tiers are set).
    number: 51,
    rarity: "Uncommon",
    // A Calamity narrates (the line follows the rule). Playtest 3 idiom (2026-11-23): Credibility is two
    // states, so the old "loses 4 Credibility" is one strike on everyone at the table, the caster included.
    ability: "The fall: every seated Trader takes\na strike, yours included.",
    flavor: "Fly high. Fall hard.",
    printed: {},
  },
  {
    id: "liquidity-trap",
    design: "trap", // prints as "Liquidity Trap" — the design's name (a market name, no lotería title)
    // Number per set/numbers.js; rarity PROVISIONAL (Uncommon until tiers are set).
    number: 58,
    rarity: "Uncommon",
    // A Calamity narrates (the line follows the rule). One money (2026-11-23): everything the target
    // collects piles under the card; clearing it hands the pile back (pt3-sim releaseTrap).
    // The tab already says "Until cleared", so the line does not repeat it. It is EVERYTHING the target collects
    // (a Trader's pay, sales, Event payouts), not only income; and what is trapped comes back when it is cleared.
    ability: "Everything the target collects goes under this card.\nWhen cleared, the pile is theirs.",
    flavor: "Deposits welcome. Withdrawals, not so much.",
    printed: {},
  },
  {
    id: "black-swan",
    design: "swan", // prints as "The Black Swan" — the design's name (a market name, no lotería title)
    // Number per set/numbers.js; rarity PROVISIONAL (Uncommon until tiers are set).
    number: 67,
    rarity: "Uncommon",
    // FULL ART (art/black-swan.js: fullArt). An on-draw Ambiguity: the drawer rolls, and only the ends of
    // the die do anything (designs.js tails: 20 coins flat, $200M at the Playtest 3 rate). DRAFT line.
    ability: "Roll. On a 1, the richest loses $200M.\nOn an 8, the poorest collects $200M.",
    // An Event narrates; the line follows the rule. DRAFT.
    flavor: "Nobody saw it. Everybody says they did.",
    printed: {},
  },
  {
    id: "feast",
    design: "feast", // prints as "The Feast of Perpetual Profit" — the design's name
    // Number per set/numbers.js; rarity PROVISIONAL (Uncommon until tiers are set).
    number: 55,
    rarity: "Uncommon",
    // FULL ART (art/feast.js: fullArt). An on-draw Opportunity for the whole table (pt3-sim: every player
    // lights a candle). DRAFT line.
    ability: "Feast day: every player lights a candle.",
    // An Event narrates; the line follows the rule. DRAFT.
    flavor: "The food was rich. So were the guests.",
    printed: {},
  },
  {
    id: "wheel-of-fortune",
    design: "rueda", // prints as "The Wheel" — the design's name (the art folder says Wheel of Fortune)
    // Number per set/numbers.js; rarity PROVISIONAL (Uncommon until tiers are set).
    number: 56,
    rarity: "Uncommon",
    // An on-draw Ambiguity. A two-player game, so "every portfolio passes one seat along" (pt3-sim) is a swap;
    // Ride or Die holds its owner's Assets, and then nothing moves.
    ability: "Every player spins, in turn order:\nroll the die and take the wedge it lands on.",
    flavor: "Round and round. What was theirs is yours.",
    printed: {},
  },
  {
    id: "limit-order",
    design: "limit", // Limit Order: in The Offering's place since 2026-12-01 (art landed 2026-12-01)
    gloss: "Limit Order",
    // Number per set/numbers.js; rarity PROVISIONAL (Uncommon until tiers are set).
    number: 75,
    rarity: "Uncommon",
    // Played when the market offers less than the price on a sale: the sale fills at the price. DRAFT lines.
    // 2026-12-07: "the printed price" became "an Asset's price". The sale fills at the price (the valuation, moved by the round's market), not at the printed number.
    ability: "When the market offers less than\nan Asset's price, sell at the price.",
    flavor: "My price is firm. My afternoon is free.",
    printed: {},
  },
  {
    id: "the-votive",
    design: "cherub", // prints as "The Votive" — the design's name (El Exvoto in the lotería edition)
    gloss: "The Votive",
    // Number per set/numbers.js; rarity PROVISIONAL (Uncommon until tiers are set).
    number: 76,
    rarity: "Uncommon",
    // A Grace goes to the shrine; the line is the candle and what it buys (pt3-sim: then draw). DRAFT line.
    ability: "Light a candle, then draw a card.", // the tab already says where it goes
    // A Grace narrates; the line follows the rule. DRAFT.
    flavor: "Praying for the next candle to be green.",
    printed: {},
  },
  {
    id: "the-visitor",
    design: "visitor", // prints as "The Visitor" — the design's name
    // Number per set/numbers.js; rarity PROVISIONAL (Uncommon until tiers are set).
    number: 6,
    rarity: "Uncommon",
    // A Grace goes to the shrine, and the twelfth apparition (art/the-visitor.js: rainbow by default). The
    // line is the candle and the choice she offers. DRAFT line.
    ability: "Light a candle. She arrives (draw two)\nor departs (take back a discard).",
    // A Grace narrates; the line follows the rule. DRAFT.
    flavor: "She did not say where she was from.",
    printed: {},
  },
  {
    id: "special-offer",
    design: "special", // prints as "Special Offer" — the design's name (in The 80/20 Rule's place, 2026-11-25)
    // Number per set/numbers.js; rarity PROVISIONAL (Uncommon until tiers are set).
    number: 85,
    rarity: "Uncommon",
    // A Fate: it happens to the table for the round it is turned. The line is the rule (pt3-sim: saleRate).
    ability: "This round, every Asset\nis half off.",
    // The voice on the television, after midnight. DRAFT line.
    flavor: "But wait. There is always more.",
    printed: {},
  },
  {
    id: "pawn-shop",
    design: "pawn", // prints as "Pawn Shop" — the design's name (a market name, no lotería title)
    // Number per set/numbers.js; rarity PROVISIONAL (Uncommon until tiers are set).
    number: 64,
    rarity: "Uncommon",
    // A Location builds, then offers its trade once a turn (designs.js pawn: 2 coins, $20M). DRAFT line.
    ability: "Once a turn, before your main action,\ndiscard a card: collect $20M.",
    // A Location narrates; the line follows the rule. DRAFT.
    flavor: "Everything must go. Everything came back.",
    printed: {},
  },
  {
    id: "dashboard-figurine",
    design: "dashboard", // prints as "Dashboard Mary" — the design's name (La Virgencita in the lotería edition)
    // Number per set/numbers.js; rarity PROVISIONAL (Uncommon until tiers are set).
    number: 74,
    rarity: "Uncommon",
    // A Relic equips, and an apparition (art/dashboard-figurine.js: rainbow by default). The line is the
    // design's: she rides along and costs no slot. DRAFT line.
    ability: "An apparition for the road.\nShe takes no Relic slot.",
    // A Relic narrates; the line follows the rule. DRAFT.
    flavor: "Recalculating your salvation.",
    printed: {},
  },
  {
    id: "sacred-heart",
    design: "heart", // prints as "Sacred Heart" — the design's name (El Corazón in the lotería edition)
    gloss: "Sacred Heart",
    // Number per set/numbers.js; rarity PROVISIONAL (Uncommon until tiers are set).
    number: 66,
    rarity: "Uncommon",
    // A Relic equips; the line is the design's: a one-use shield against a Calamity. DRAFT line.
    ability: "A shield, not a cure: discard it\nto cancel a Calamity as it lands.",
    // A Relic narrates; the line follows the rule. DRAFT.
    flavor: "This flame is your friend.",
    printed: {},
  },
  {
    id: "chart-cathedral",
    design: "catedral", // prints as "The Chart Cathedral" — the design's name (La Catedral in the lotería edition)
    gloss: "The Chart Cathedral",
    // Number per set/numbers.js; rarity PROVISIONAL (Uncommon until tiers are set).
    number: 4,
    rarity: "Uncommon",
    // FULL ART (art/chart-cathedral.js: fullArt). A Location builds, then pays on every candle at the table
    // (pt3-sim: bank 25, anyone's candle). DRAFT line.
    ability: "The market makes you two offers: take the\nbetter. Any candle lit: collect $25M.",
    // A Location narrates; the line follows the rule. DRAFT.
    flavor: "Every window is a chart. Every chart, a prayer.",
    printed: {},
  },
  {
    id: "rewind",
    design: "rewind", // prints as "Rewind" — the design's name
    // Number per set/numbers.js; rarity PROVISIONAL (Uncommon until tiers are set).
    number: 86,
    rarity: "Uncommon",
    // A Remedy; the line is the design's: the last card you discarded comes back to your hand
    // (not an Event that fired on the draw, not another Rewind). DRAFT line.
    ability: "Take the last card you discarded\nback into your hand.",
    // A Remedy narrates; the line follows the rule. DRAFT.
    flavor: "Be kind. Rewind.",
    printed: {},
  },
  {
    id: "motherboard",
    design: "motherboard", // prints as "The Motherboard" — the design's name (La Placa Madre in the lotería edition)
    gloss: "The Motherboard",
    // Number per set/numbers.js; rarity PROVISIONAL (Uncommon until tiers are set).
    number: 5,
    rarity: "Uncommon",
    // A Relic equips, and an apparition (art/motherboard.js: rainbow by default). The line is the design's:
    // the board takes no slot and opens a third. DRAFT line.
    ability: "Expansion slots: takes no Relic slot,\nand you may hold a third Relic.",
    // A Relic narrates; the line follows the rule. DRAFT.
    flavor: "She was always in the machine.",
    printed: {},
  },
  {
    id: "the-sell-off",
    design: "unlock", // prints as "The Sell-Off" — the design's name (Token Unlock until 2026-11-26; the id and art folder were renamed the-sell-off the same day)
    // Number per set/numbers.js; rarity PROVISIONAL (Uncommon until tiers are set).
    number: 10,
    rarity: "Uncommon",
    // A Fate, and a market card: the frame prints TRINITY_TEXT.unlock (set/trinity.js) over this line, so the
    // two are kept the same. DRAFT line.
    ability: "Everyone heads for the exit. A bear market: this\nround, every Asset sells for $50M less.",
    // A Fate narrates; the line follows the rule. DRAFT.
    flavor: "Everyone had an exit strategy. It was the same one.",
    printed: {},
  },
  {
    id: "stop-loss",
    design: "stoploss", // Stop Loss: in Pocket Saint's place since 2026-12-01 (art landed 2026-12-01)
    gloss: "Stop Loss",
    // Number per set/numbers.js; rarity PROVISIONAL (Uncommon until tiers are set).
    number: 63,
    rarity: "Uncommon",
    // A Relic equips; the line is the design's: wards the three frauds and lends a point of Pathos. DRAFT line.
    ability: "The market's offer is never worse\nthan $25M under the price.",
    // A Relic narrates; the line follows the rule. DRAFT.
    flavor: "Decide how much you can lose before you lose it.",
    printed: {},
  },
  {
    id: "moral-hazard",
    design: "moralhazard", // prints as "Moral Hazard" — the design's name
    // Number per set/numbers.js; rarity PROVISIONAL (Uncommon until tiers are set).
    number: 59,
    rarity: "Uncommon",
    // An Ambiguity; the line is the design's: the bailout, 5 and 2 in money (MONEY_UNIT 10). DRAFT line.
    ability: "The bailout: the poorest player collects\n$50M; the richest loses $20M.",
    // An Ambiguity narrates; the line follows the rule. DRAFT.
    flavor: "Someone always catches him. That is the problem.",
    printed: {},
  },
  {
    id: "airdrop",
    design: "moneda", // prints as "The Windfall" — the design's name (The Airdrop until 2026-12-07; La Moneda in the lotería edition)
    gloss: "The Windfall",
    // Number per set/numbers.js; rarity PROVISIONAL (Uncommon until tiers are set).
    number: 50,
    rarity: "Uncommon",
    // A Fate; the line is the design's: 2 Liquidity, in money (MONEY_UNIT 10), to every player who holds an Asset. DRAFT line.
    ability: "Every player holding an Asset\ncollects $20M.",
    // A Fate narrates; the line follows the rule. DRAFT.
    flavor: "The winds shift in your favor.",
    printed: {},
  },
  {
    id: "the-short",
    design: "short", // prints as "The Short" — the design's name
    // Number per set/numbers.js; rarity PROVISIONAL (Uncommon until tiers are set).
    number: 42,
    rarity: "Uncommon",
    // An Event that stays on a rival's Asset; the line is the design's, shortened for the frame. DRAFT line.
    ability: "Pin to a rival's Asset. When it goes,\ncollect $100M; a bull market voids it.",
    // An Event narrates; the line follows the rule. DRAFT.
    flavor: "Caught short, and hung out to dry.",
    printed: {},
  },
  {
    id: "lost-soul",
    design: "lostsoul", // prints as "Lost Soul" — the design's name
    // Number per set/numbers.js; rarity PROVISIONAL (Common until tiers are set).
    number: 89,
    rarity: "Common",
    // An Opportunity that takes no action: a candle, and a second for whoever is behind. The design's line, broken for the frame.
    ability: "Bonus play: light a candle. If your rival\nhas more cash than you, light two.", // "Bonus play" since 2026-12-04 (it said "No action")
    flavor: "Followed every signal. Lost the plot.",
    printed: {},
  },
  {
    id: "day-of-the-dead",
    design: "muertos", // prints as "Day of the Dead" — the design's name
    // Number per set/numbers.js; rarity PROVISIONAL (Common until tiers are set).
    number: 90,
    rarity: "Common",
    // An Opportunity that takes no action: a candle for each Calamity in its player's discard pile. The design's line, broken for the frame.
    ability: "Bonus play: light a candle for each\nCalamity in your discard pile.", // "Bonus play" since 2026-12-04
    // DRAFT: Michelle's to change.
    flavor: "A candle for every scheme laid to rest.",
    printed: {},
  },
  {
    id: "the-audit",
    design: "audit", // prints as "The Audit" — the design's name (a market name, no lotería title)
    // Back in the set on 2026-12-03 as an Opportunity (a Relic until 2026-11-21: "Rug Pull cannot be played on you."; that face is
    // kept in a comment further down). Number per set/numbers.js; rarity PROVISIONAL (Uncommon, as it was).
    number: 91,
    rarity: "Uncommon",
    // An Opportunity that takes no action: the rival's hand is opened, and one Calamity in it is discarded. The design's line, broken for the frame.
    ability: "Bonus play: look at your rival's hand\nand discard one Calamity from it.", // "Bonus play" since 2026-12-04
    // DRAFT: Michelle's to change. The Relic's line was "She read the fine print. There was no rug."
    flavor: "She read the fine print. Then she read yours.",
    printed: {},
  },
  {
    id: "the-offering",
    design: "ofrenda", // prints as "The Offering" — ENGLISH_TITLES (the design is La Ofrenda)
    gloss: "The Offering",
    // Back in the set on 2026-12-03 (out since 2026-12-01, when Limit Order took its number, 75). Number per set/numbers.js;
    // rarity PROVISIONAL (Uncommon, as it was).
    number: 92,
    rarity: "Uncommon",
    // A Grace goes to the shrine; then the box goes round. The design's line without the tab's words, broken for the frame.
    ability: "Light a candle. Pass the box: your rival pays\nyou $10M for each candle you have lit.",
    // The man in the picture, in his own words: a fat purse, one coin. Michelle's line, as it was.
    flavor: "A small token of my enormous devotion.",
    printed: {},
  },
  {
    id: "garth-raider",
    design: "garth", // prints as "Garth Gila" — the design's name
    // Number per set/numbers.js; rarity PROVISIONAL (Common until tiers are set, like the other Traders).
    number: 82,
    rarity: "Common",
    // Avarice: the line is the design's. DRAFT line.
    ability: "In a bear market, your Assets sell\nfor more instead of less.",
    // A Trader speaks; the quotation follows the rules and flourish. DRAFT.
    flavor: "Fear is a discount. I buy it.",
    printed: {},
  },
  {
    id: "gold-bar",
    design: "goldbar", // prints as "Gold Bar" — the design's name
    // Number per set/numbers.js; rarity PROVISIONAL (Common until tiers are set).
    number: 17,
    rarity: "Common",
    // An Asset's line says what it sells for; the boxes print value (100) and cost (4). The text carries
    // the safe haven (design: haven). DRAFT line.
    ability: "Safe haven: a bear market raises\nits price instead of lowering it.",
    // An Asset narrates, so the flavor follows the rule unquoted. DRAFT.
    flavor: "The oldest answer to the newest crisis.",
    printed: {},
  },
  {
    id: "racehorse",
    design: "racehorse", // prints as "Racehorse" — the design's name
    // Number per set/numbers.js; rarity PROVISIONAL (Common until tiers are set).
    number: 77,
    rarity: "Common",
    // An Asset's line says what it sells for; the boxes print value (350) and cost (3). The text carries
    // the cash option and the gamble (design: gambleOn 6, a 7 or 8 wins). DRAFT line.
    ability: "Sell her for $30M, or race her:\na 7 or 8 wins $350M, else nothing.",
    // An Asset narrates, so the flavor follows the rule unquoted. DRAFT.
    flavor: "A magnificent way to turn money into suspense.",
    printed: {},
  },
  {
    id: "fine-art",
    design: "fineart", // prints as "Fine Art" — the design's name
    // Number per set/numbers.js; rarity PROVISIONAL (Common until tiers are set).
    number: 72,
    rarity: "Common",
    // An Asset's line says what it sells for; the boxes print value (300) and cost (5). The text carries
    // the one condition (design: bullOnly). DRAFT line.
    ability: "Priceless until someone is buying:\nit can only be sold in a bull market.",
    // An Asset narrates, so the flavor follows the rule unquoted. DRAFT.
    flavor: "Beauty is in the eye of the affluent.",
    printed: {},
  },
  {
    id: "junk-bond",
    design: "junk", // prints as "Junk Bond" — the design's name
    // Number per set/numbers.js; rarity PROVISIONAL (Common until tiers are set).
    number: 60,
    rarity: "Common",
    // An Asset's line says what it pays; the boxes print value (25) and cost (2). The text carries the
    // income and the default (design: income 2, junk 1), shortened for the frame. DRAFT line.
    ability: "Each turn, roll: a 1 defaults it\n(discard). Otherwise, collect $20M.",
    // An Asset narrates, so the flavor follows the rule unquoted. DRAFT.
    flavor: "High yield. Higher regret.",
    printed: {},
  },
  {
    id: "index-fund",
    design: "index", // prints as "Index Fund" — the design's name
    // Number per set/numbers.js; rarity PROVISIONAL (Common until tiers are set).
    number: 33,
    rarity: "Common",
    // An Asset's line says what it sells for; the boxes print value (75) and cost (3). The text carries
    // the one protection (design: diversified). DRAFT line.
    ability: "Diversified: Rug Pull and Tech Wreck cannot take it.\nWhile held, collect $10M at the start of your turn.", // the dividend since 2026-12-17
    // An Asset narrates, so the flavor follows the rule unquoted. DRAFT.
    flavor: "Slow and steady owns the race.",
    printed: {},
  },
  // PORK BELLIES, off the set since 2026-12-12 (Forex has its design, its number and its place). Its face as it was, kept
  // on file with its art (public/TCG/rcana/porkbellies, art/porkbellies.js):
  // {
  //   id: "porkbellies",
  //   design: "porkbellies", // printed as "Pork Bellies"
  //   number: 69,
  //   rarity: "Common",
  //   ability: "Futures: $150M on the second round\nyou hold them. $50M before; less after.",
  //   flavor: "Fresh is a window, not a promise.",
  //   printed: {},
  // },
  {
    // FOREX (2026-12-12). A new face id, so that its art has a folder of its own (public/TCG/rcana/forex, art/forex.js) and
    // Pork Bellies' printed picture is not shown under a new rule while the art is made. Until a face is rendered the table
    // draws the card in words.
    id: "forex",
    design: "porkbellies", // prints as "Forex" — the design's name; the key is the card's old one
    // Number per set/numbers.js; rarity PROVISIONAL (Common until tiers are set).
    number: 69,
    rarity: "Common",
    // An Asset's line says what its valuation does; the boxes print the valuation (50, under an hourglass) and the cost (3).
    // The text carries the swing (design: swing), shortened for the frame. DRAFT line.
    ability: "Exchange rate: $150M on every second\nround you hold it. $50M in between.",
    // An Asset narrates, so the flavor follows the rule unquoted. DRAFT, for Michelle to change.
    flavor: "Currencies move in currents.",
    printed: {},
  },
];
