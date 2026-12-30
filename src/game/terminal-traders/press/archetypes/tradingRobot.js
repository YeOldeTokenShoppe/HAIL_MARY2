// CASE: "trading-robot". A robot that trades stocks, pitched by a robot that doesn't.
// Open it from /trade?case=quillfeather. Written to the rules at the top of guaranteedIncome.js.
// `term` and `learn` are explained in winningFund.js.

import { SHAPES, BACKING, LANES } from "../questions.js";
export { PRIORS, AUDITORS } from "../identities.js";

export const TOPIC = "wall";
export const ARCHETYPE_ID = "trading-robot";
export const ARCHETYPE_LABEL = "IT HAD ONLY EVER BEATEN THE PAST";
export const ARCHETYPE_TELL = "It's easy to win a race you've already watched. Ask whether the record is real money, or a test on old prices.";

export const OUTCOMES = [
  { outcome: "rug", truth: 1, weight: 55 },
  { outcome: "legit", truth: 0, weight: 45 },
];

/** The bot that pitches it, and the only one recorded for it: the monitor-headed one. */
export const PITCHER = "v2";

export const CLIENT = {
  name: "QUILLFEATHER",
  spoken: "Quillfeather",
  sector: "a stock-trading robot",
  pitching: "a trading robot",
  file: [
    ["TRADES", "STOCKS"],
    ["RECORD", "8 YEARS"],
    ["STAFF", "11"],
    ["CUSTOMERS", "900"],
    ["TO JOIN", "$5,000"],
  ],
};

export const OPENING = (v) => [
  `Thank you for having me. I'm here for ${v.spoken}, ${v.sector}. It's a robot, and I'm a robot. We've agreed not to make a thing of it.`,
  "I'm paid if you fund it. Every fact I give you is true. What it proves is for you and your team to decide.",
  `${v.count} points, and you can ask about every one. I have nowhere else to be.`,
];

/**
 * WHAT COMES BACK BAD. See rule 6 in guaranteedIncome.js, and mixFindings.
 *   winrate   can look fine in a bad deal, because it was worked out on old prices. In a good one it never looks
 *             bad: small wins and huge losses would sink it.
 *   custody   a good deal never keeps your money where only it can see it. That would be reason enough to leave.
 */
export const MIXED = {
  rug: { from: ["fee", "builder", "winrate", "custody", "license"], howMany: [1, 2] },
  legit: { from: ["fee", "builder", "license"], howMany: [1, 2, 3] },
};

export const SLOTS = [
  {
    id: "fee",
    lane: LANES.CHAIN,
    subject: "WHAT IT COSTS",
    shape: SHAPES.SELECTIVE_WINDOW,
    loadBearing: false,
    lead: "I'll start with the bill, because I like this part.",
    fact: "There's no monthly charge. It only takes a performance fee.",
    spin: "If it doesn't win, it doesn't get paid. I asked for the same deal, and they laughed.",
    term: ["Performance fee", "A share of the profit, taken only when there is one."],
    learn: ["High-water mark", "A fair rule: after a loss, no fee until you're back where you were."],
    tip: "A share of the winnings. How big is the share, and what happens after a loss?",
    desk: "I worked out what it takes from a win, and what it does after a loss. It's on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "It takes a share of each win. How big a share is in the agreement, on a page they've asked me to describe as \"later\".",
      receipt: { title: "THE PERFORMANCE FEE", partial: true, rows: [["Paid when it loses", "NO"], ["Its share of a win", "NOT STATED"]] },
    },
    rug: {
      sharp: {
        line: "It takes half of every win. After a loss, it starts charging again on the very next win. Robots don't get embarrassed. I've tried.",
        receipt: { title: "THE PERFORMANCE FEE", dents: true, rows: [["Its share of a win", "50%"], ["After a loss", "CHARGES AS BEFORE"]] },
      },
    },
    legit: {
      sharp: {
        line: "It takes a fifth of every win. After a loss, it charges nothing until you're back where you were. Robots can wait. It's most of what I do.",
        receipt: { title: "THE PERFORMANCE FEE", rows: [["Its share of a win", "20%"], ["After a loss", "FREE UNTIL YOU'RE EVEN"]] },
      },
    },
  },

  {
    id: "builder",
    lane: LANES.SOCIAL,
    subject: "WHO BUILT IT",
    shape: SHAPES.BORROWED_CREDIBILITY,
    loadBearing: false,
    lead: "You'll want to know who made it. I would.",
    fact: "It was built by a quant who used to work at the space agency.",
    spin: "He spent nine years around people who check everything twice. He says it rubs off.",
    term: ["Quant", "Someone who trades with math instead of hunches."],
    tip: "Lots of people work at a space agency. What did this one do there?",
    desk: "I called the space agency and asked what he did there. It's on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "He did work there, for nine years, and he still has the badge. I asked what he did, and he looked up at the sky for a while.",
      receipt: { title: "AT THE SPACE AGENCY", partial: true, rows: [["Worked there", "YES"], ["What he did", "NOT STATED"]] },
    },
    rug: {
      sharp: {
        line: "He ran the cafeteria. People there still talk about the soup. He taught himself to trade on his lunch break, which was after everybody else's.",
        receipt: { title: "AT THE SPACE AGENCY", dents: true, rows: [["Worked there", "9 YEARS"], ["What he did", "RAN THE CAFETERIA"]] },
      },
    },
    legit: {
      sharp: {
        line: "He worked out the flight paths. He says the stock market is harder, because a rocket never changes its mind when it sees another rocket.",
        receipt: { title: "AT THE SPACE AGENCY", rows: [["Worked there", "9 YEARS"], ["What he did", "FLIGHT PATHS"]] },
      },
    },
  },

  {
    id: "winrate",
    lane: LANES.CHART,
    subject: "HOW OFTEN IT WINS",
    shape: SHAPES.SELECTIVE_WINDOW,
    loadBearing: false,
    lead: "And it's hardly ever wrong.",
    fact: "Its win rate is nine trades in ten.",
    spin: "Most traders would be happy with six in ten. It takes its profit early, and it never gets greedy.",
    term: ["Win rate", "How often a trade makes money. It doesn't say how much."],
    tip: "It wins often. When it loses, how much does it lose?",
    desk: "I measured the size of its wins, and the size of its losses. It's on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "Nine in ten make money, and one in ten doesn't. The number they left out is how big that one is. I did ask. They said it was rare.",
      receipt: { title: "WINS AND LOSSES", partial: true, rows: [["Trades that win", "9 IN 10"], ["Size of a loss", "NOT STATED"]] },
    },
    rug: {
      sharp: {
        line: "A usual win is $20, and a usual loss is $400. It's right nearly all the time, and it costs a fortune when it isn't.",
        receipt: { title: "WINS AND LOSSES", dents: true, rows: [["A usual win", "$20"], ["A usual loss", "$400"]] },
      },
    },
    legit: {
      sharp: {
        line: "A usual win is $40, and a usual loss is $60. It's right nearly all the time, and it's a good sport when it isn't.",
        receipt: { title: "WINS AND LOSSES", rows: [["A usual win", "$40"], ["A usual loss", "$60"]] },
      },
    },
  },

  {
    // The deciding claim: asking the pitch bot is enough to solve it, so its answer differs.
    id: "record",
    lane: LANES.CHART,
    subject: "THE TRACK RECORD",
    shape: SHAPES.UNSOURCED,
    loadBearing: true,
    lead: "Now, the reason everyone's here.",
    fact: "Its track record shows eight years, and not one losing year.",
    spin: "Eight out of eight. I'm trying to be happy for it.",
    learn: ["Backtest", "Trying a trading plan on old prices, to see how it would have done."],
    tip: "Eight good years. Was that real money?",
    desk: "I checked its record against the day it was first given real money. It's on my screen.",
    backing: BACKING.HARD,
    rug: {
      generic: {
        line: "It was given real money in March. Everything before that was a test on old prices. It did very well in the past. It knew how things turned out.",
        receipt: { title: "THE TRACK RECORD", dents: true, rows: [["Years on the chart", "8"], ["Real money", "SINCE MARCH"]] },
      },
      sharp: {
        line: "On old prices, it made 31% a year. With real money, it has lost 9%. It's a wonderful robot, as long as it's last year.",
        receipt: { title: "THE TRACK RECORD", dents: true, rows: [["On old prices", "UP 31%"], ["With real money", "DOWN 9%"]] },
      },
    },
    legit: {
      generic: {
        line: "It's had real money for all eight years. They tested it on old prices before that, and left the test off the chart. I thought that was good manners.",
        receipt: { title: "THE TRACK RECORD", rows: [["Years on the chart", "8"], ["Real money", "ALL EIGHT YEARS"]] },
      },
      sharp: {
        line: "On old prices, it made 31% a year. With real money, it makes 12%, and that's the number on the chart. It's a decent robot, even when it's this year.",
        receipt: { title: "THE TRACK RECORD", rows: [["On old prices", "UP 31%"], ["With real money", "UP 12%"]] },
      },
    },
  },

  {
    id: "custody",
    lane: LANES.RECORD,
    subject: "WHERE THE MONEY SITS",
    shape: SHAPES.UNSOURCED,
    loadBearing: false,
    lead: "Your money is looked after, too.",
    fact: "Every customer's money sits in a brokerage account in their own name.",
    spin: "You can log in and look at it any time you like. Most people look far too often.",
    learn: ["Custodian", "A separate firm that holds your money, so the people trading it can't take it."],
    tip: "Your name is on it. Whose building is it in?",
    desk: "I looked up who holds the accounts, and who can take money out. It's on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "Your name is on the account. I asked who holds the account, and I was shown the name again. It's very clearly printed.",
      receipt: { title: "THE ACCOUNTS", partial: true, rows: [["In your name", "YES"], ["Who holds them", "NOT STATED"]] },
    },
    rug: {
      sharp: {
        line: "Quillfeather holds the accounts itself, and nobody else checks them. So the balance you see is whatever they say it is. They say it's very good.",
        receipt: { title: "THE ACCOUNTS", dents: true, rows: [["Who holds them", "QUILLFEATHER"], ["Anyone else checks", "NO"]] },
      },
    },
    legit: {
      sharp: {
        line: "A big separate broker holds the accounts. The robot can trade the money, but it can't take any out. It has asked.",
        receipt: { title: "THE ACCOUNTS", rows: [["Who holds them", "A SEPARATE BROKER"], ["Anyone else checks", "YES"]] },
      },
    },
  },

  {
    id: "license",
    lane: LANES.RECORD,
    subject: "THE REGULATOR",
    shape: SHAPES.BORROWED_CREDIBILITY,
    loadBearing: false,
    lead: "And it's all above board.",
    fact: "The company is registered with the financial regulator.",
    spin: "It had to tell them who runs it, how it charges, and whether it's ever been in trouble. It filled in every box.",
    tip: "Being on a list isn't the same as being checked. Has anyone been to look?",
    desk: "I asked the regulator whether they've ever been inside. It's on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "It's on the list, and I've seen the list. Whether anybody has come to check is a separate question. The answer wasn't in my notes.",
      receipt: { title: "THE REGULATOR", partial: true, rows: [["On the list", "YES"], ["Ever inspected", "NOT STATED"]] },
    },
    rug: {
      sharp: {
        line: "It registered by filling in a form, and nobody has come to check the answers. Being registered means they know who you are. It doesn't mean they like you.",
        receipt: { title: "THE REGULATOR", dents: true, rows: [["On the list", "YES"], ["Ever inspected", "NO"]] },
      },
    },
    legit: {
      sharp: {
        line: "The regulator has been to look twice, and found one spelling mistake. They've fixed it. It was the word \"mistake\".",
        receipt: { title: "THE REGULATOR", rows: [["On the list", "YES"], ["Ever inspected", "YES"]] },
      },
    },
  },

  {
    // THE DELIBERATE ZERO: identical in both versions, whoever you ask.
    id: "watching",
    lane: LANES.SOCIAL,
    subject: "WHAT IT WATCHES",
    shape: SHAPES.BORROWED_CREDIBILITY,
    loadBearing: false,
    lead: "And it never looks away.",
    fact: "The robot watches 3,000 stocks at once, every second the market is open.",
    spin: "A person can follow about 30, on a good day, with coffee.",
    term: ["Algorithmic trading", "Letting a computer decide what to buy and sell, by following set rules."],
    tip: "That's a lot of watching. Is watching the same as choosing well?",
    desk: "I checked how many stocks other trading programs can watch. It's on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "It does watch all 3,000. So does nearly every other trading program, including the ones that lose money. Looking was never the hard part.",
      receipt: { title: "HOW MANY STOCKS IT WATCHES", rows: [["This robot", "3,000"], ["Most trading programs", "3,000 OR MORE"]] },
    },
    rug: { sharp: WATCHING() },
    legit: { sharp: WATCHING() },
  },
];

function WATCHING() {
  return {
    line: "Nearly every trading program can watch that many. So it tells you this is a computer. It doesn't tell you it's a good one.",
    receipt: { title: "HOW MANY STOCKS IT WATCHES", rows: [["This robot", "3,000"], ["Most trading programs", "3,000 OR MORE"]] },
  };
}

const BESIDE = "TRUE, AND TRUE OF MOST ROBOTS — it did watch 3,000 stocks. So do the ones that lose money.";
export const AUTOPSY = {
  rug: {
    fee: "TRUE, AND EXPENSIVE — it was only paid when it won. It took half, and never made up for a loss. That's greedy. It isn't proof that it loses.",
    builder: "TRUE JOB, WRONG KITCHEN — he did work at the space agency. He ran the cafeteria. A self-taught trader can still be a good one.",
    winrate: "TRUE COUNT, LOPSIDED SIZES — it won nine times in ten. One loss wiped out 20 wins.",
    record: "TRUE CHART, OLD PRICES — the good years were a test on the past. With real money, it lost.",
    custody: "TRUE NAME, NO WITNESS — your name was on the account. The only people who could see inside were the ones trading it.",
    license: "TRUE LISTING, NEVER VISITED — it was on the regulator's list. Many honest small firms haven't been inspected yet either.",
    watching: BESIDE,
  },
  legit: {
    fee: "SUPPORTED — a fifth is a usual share, and it charged nothing until a loss was made up.",
    builder: "SUPPORTED — he really did do the math for rockets. It doesn't prove he can trade.",
    winrate: "SUPPORTED — it won often, and its losses weren't much bigger than its wins.",
    record: "SUPPORTED — all eight years were real trades with real money.",
    custody: "SUPPORTED — a separate broker held the money, so nobody at the company could walk off with it.",
    license: "SUPPORTED — the regulator had been to look, twice.",
    watching: BESIDE,
  },
};

export const RESOLUTION = {
  rug: (v) => `The ${v.spoken} robot lost money for nine more months, and then somebody switched it off. On old prices, it's still undefeated.`,
  legit: (v) => `The ${v.spoken} robot had a ninth good year, and then a slightly bad one. It took it better than the people did. It's still running.`,
};
