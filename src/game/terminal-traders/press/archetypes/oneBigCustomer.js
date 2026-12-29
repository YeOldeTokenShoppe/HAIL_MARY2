// CASE: "one-big-customer". A family ladder company, up for sale after three generations.
// Open it from /trade?case=hobday. Written to the rules at the top of guaranteedIncome.js.

import { SHAPES, BACKING, LANES } from "../questions.js";
export { PRIORS, AUDITORS } from "../identities.js";

export const ARCHETYPE_ID = "one-big-customer";
export const ARCHETYPE_LABEL = "ONE CUSTOMER WAS HOLDING THE LADDER";
export const ARCHETYPE_TELL = "Big sales can stand on one leg. Ask how many customers there are, and what happens if the biggest one leaves.";

export const OUTCOMES = [
  { outcome: "rug", truth: 1, weight: 45 },
  { outcome: "legit", truth: 0, weight: 55 },
];

/** The bot that pitches it, and the only one recorded for it: the small one. See castPitcher in ../pitchers.js. */
export const PITCHER = "v1";

export const CLIENT = {
  name: "HOBDAY & DAUGHTERS",
  spoken: "Hobday & Daughters",
  sector: "a family ladder company",
  pitching: "a family ladder company",
  file: [
    ["SINCE", "1961"],
    ["STAFF", "24"],
    ["SALES", "$8M A YEAR"],
    ["FOR SALE", "$5M"],
    ["OWNERS", "3 SISTERS"],
  ],
};

export const OPENING = (v) => [
  `Thank you for having me. I'm here for ${v.spoken}, ${v.sector}. Three sisters, one factory, and ladders of every height. They'd like somebody to take over.`,
  "I'm paid if you fund it. Every fact I give you is true. What it proves is for you and your team to decide.",
  `${v.count} points, and you can ask about every one. I have nowhere else to be.`,
];

/**
 * WHAT COMES BACK BAD. See rule 6 in guaranteedIncome.js, and mixFindings.
 *   profit, orders   look healthy for as long as the one big customer keeps buying. In a good deal they never look
 *                    bad: at that price, it wouldn't be one.
 */
export const MIXED = {
  rug: { from: ["newspaper", "profit", "orders", "factory", "staying"], howMany: [1, 2] },
  legit: { from: ["newspaper", "factory", "staying"], howMany: [1, 2, 3] },
};

export const SLOTS = [
  {
    id: "newspaper",
    lane: LANES.SOCIAL,
    subject: "THE NEWSPAPER",
    shape: SHAPES.BORROWED_CREDIBILITY,
    loadBearing: false,
    lead: "The whole town is fond of them.",
    fact: "The local newspaper called it \"the town's favorite business\".",
    spin: "In a headline. With a photograph. Everyone had been ironed.",
    tip: "The town's favorite, according to whom?",
    desk: "I found the newspaper, and asked how it decided. It's on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "It's a real newspaper, and I have the page here. The bottom of it has been folded under. I'm sure that's just how it folds.",
      receipt: { title: "THE HEADLINE", partial: true, rows: [["Printed", "YES"], ["Who decided", "NOT STATED"]] },
    },
    rug: {
      sharp: {
        line: "It was an advertisement. The company paid $1,200, and wrote the headline itself. It says so at the bottom, under the fold.",
        receipt: { title: "THE HEADLINE", dents: true, rows: [["Who decided", "THE COMPANY"], ["It paid", "$1,200"]] },
      },
    },
    legit: {
      sharp: {
        line: "It was a vote. Four thousand readers took part, and the company didn't pay for anything. It says so at the bottom, under the fold.",
        receipt: { title: "THE HEADLINE", rows: [["Who decided", "4,000 READERS"], ["It paid", "NOTHING"]] },
      },
    },
  },

  {
    id: "profit",
    lane: LANES.CHAIN,
    subject: "THE PROFIT",
    shape: SHAPES.UNSOURCED,
    loadBearing: false,
    lead: "It doesn't only sell ladders. It makes money doing it.",
    fact: "It made a profit of $900,000 last year.",
    spin: "Nine hundred thousand. I've counted it. It took me no time at all.",
    tip: "Profit is what's left at the end. Was everybody paid first?",
    desk: "I went through the wages, and looked for anyone who works there and isn't on the list. It's on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "It's a real profit, and the accounts are signed. Who was paid before they counted it is a family matter. I was asked not to bring it up at dinner.",
      receipt: { title: "THE PROFIT", partial: true, rows: [["Last year", "$900,000"], ["The sisters' wages", "NOT STATED"]] },
    },
    rug: {
      sharp: {
        line: "The three sisters work there, and don't take a wage. Pay somebody to do their jobs, and $300,000 is left. One of them says she's paid in ladders.",
        receipt: { title: "THE PROFIT", dents: true, rows: [["The sisters' wages", "NOT PAID"], ["Left after wages", "$300,000"]] },
      },
    },
    legit: {
      sharp: {
        line: "The three sisters work there, and all of them take a wage. The $900,000 is what was left after that. One of them asked to be paid in ladders. They said no.",
        receipt: { title: "THE PROFIT", rows: [["The sisters' wages", "PAID"], ["Left after wages", "$900,000"]] },
      },
    },
  },

  {
    // The deciding claim: asking the pitch bot is enough to solve it, so its answer differs.
    id: "customers",
    icon: "person",
    lane: LANES.CHART,
    subject: "THE SALES",
    shape: SHAPES.SELECTIVE_WINDOW,
    loadBearing: true,
    lead: "Next rung up: the sales.",
    fact: "It sold $8 million worth of ladders last year.",
    spin: "This is a company on its way up. They made me say that.",
    tip: "Eight million dollars, from how many customers?",
    desk: "I put last year's sales in order, with the biggest customer first. It's on my screen.",
    backing: BACKING.HARD,
    rug: {
      generic: {
        line: "More than half of that went to one customer, a chain of hardware stores. There are eight others. All eight would fit on one ladder.",
        receipt: { title: "WHO BUYS THEM", dents: true, rows: [["Customers", "9"], ["Biggest one buys", "MORE THAN HALF"]] },
      },
      sharp: {
        line: "One chain of stores buys 70% of the ladders, and its contract ends in March. Everybody here knows the name of that buyer's dog.",
        receipt: { title: "THE BIGGEST CUSTOMER", dents: true, rows: [["Buys", "70% OF THE LADDERS"], ["Contract", "ENDS IN MARCH"]] },
      },
    },
    legit: {
      generic: {
        line: "No customer bought more than a tenth of that. There are 140 of them. They would not all fit on one ladder.",
        receipt: { title: "WHO BUYS THEM", rows: [["Customers", "140"], ["Biggest one buys", "LESS THAN A TENTH"]] },
      },
      sharp: {
        line: "The biggest customer buys 8% of the ladders, and has done for 20 years. Everybody here knows the name of that buyer's dog.",
        receipt: { title: "THE BIGGEST CUSTOMER", rows: [["Buys", "8% OF THE LADDERS"], ["Has been buying for", "20 YEARS"]] },
      },
    },
  },

  {
    id: "orders",
    lane: LANES.CHART,
    subject: "THIS MONTH'S ORDERS",
    shape: SHAPES.SELECTIVE_WINDOW,
    loadBearing: false,
    lead: "And business is climbing.",
    fact: "Orders are up 30% on last month.",
    spin: "Up. It's the best direction for a ladder company.",
    tip: "Up on last month. But is there a season for ladders?",
    desk: "I compared this month with the same month last year. It's on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "That's this month against last month. I was given two months. I'm told there are twelve, and that some of them are different.",
      receipt: { title: "ORDERS", partial: true, rows: [["Against last month", "UP 30%"], ["Against last year", "NOT STATED"]] },
    },
    rug: {
      sharp: {
        line: "It's spring, and everybody buys ladders in spring. Against last spring, orders are down 12%. People looked at their gutters, and went back inside.",
        receipt: { title: "ORDERS", dents: true, rows: [["Against last month", "UP 30%"], ["Against last spring", "DOWN 12%"]] },
      },
    },
    legit: {
      sharp: {
        line: "It's spring, and everybody buys ladders in spring. But they're up 9% on last spring too. People looked at their gutters, and did something about it.",
        receipt: { title: "ORDERS", rows: [["Against last month", "UP 30%"], ["Against last spring", "UP 9%"]] },
      },
    },
  },

  {
    id: "factory",
    lane: LANES.RECORD,
    subject: "THE FACTORY",
    shape: SHAPES.BORROWED_CREDIBILITY,
    loadBearing: false,
    lead: "You'd be getting a building, too.",
    fact: "The company owns its factory, and it's fully paid for.",
    spin: "I walked around it. It took most of the afternoon.",
    tip: "A factory is a building, and what's inside it. We've heard about the building.",
    desk: "I looked up who owns the building, and then I checked the age of every machine in it. It's on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "The building is paid for, every brick. Nobody mentioned the machines inside it. I noticed that, because I'm a machine.",
      receipt: { title: "THE FACTORY", partial: true, rows: [["Building", "PAID FOR"], ["Machines inside", "NOT STATED"]] },
    },
    rug: {
      sharp: {
        line: "The machines inside are from 1974, and new ones would cost $2 million. One of them only starts if you kick it. I looked away.",
        receipt: { title: "INSIDE THE FACTORY", dents: true, rows: [["Machines", "FROM 1974"], ["Cost to replace", "$2 MILLION"]] },
      },
    },
    legit: {
      sharp: {
        line: "The machines inside are three years old, and they're paid for as well. One of them says good morning. I said it back.",
        receipt: { title: "INSIDE THE FACTORY", rows: [["Machines", "3 YEARS OLD"], ["Still owed on them", "NOTHING"]] },
      },
    },
  },

  {
    id: "staying",
    lane: LANES.RECORD,
    subject: "STAYING TO HELP",
    shape: SHAPES.UNSOURCED,
    loadBearing: false,
    lead: "And you won't be left on your own.",
    fact: "The eldest sister has promised to stay for a year and show you the ropes.",
    spin: "There are actual ropes. It's a ladder factory.",
    tip: "It's a kind promise. Is it written down anywhere?",
    desk: "I looked for that promise in the sale contract. What I found is on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "She said so, and I have the recording. I record everything. Most of it is about ladders.",
      receipt: { title: "THE PROMISE", partial: true, rows: [["She said so", "YES"], ["In the contract", "NOT STATED"]] },
    },
    rug: {
      sharp: {
        line: "It isn't in the contract, and nothing happens if she leaves. She's bought a house in Portugal. She says it's for weekends.",
        receipt: { title: "THE PROMISE", dents: true, rows: [["In the contract", "NO"], ["If she leaves", "NOTHING HAPPENS"]] },
      },
    },
    legit: {
      sharp: {
        line: "It's in the contract, and she isn't fully paid until the year is up. She's bought a house in Portugal. She says it can wait.",
        receipt: { title: "THE PROMISE", rows: [["In the contract", "YES"], ["If she leaves", "SHE ISN'T FULLY PAID"]] },
      },
    },
  },

  {
    // THE DELIBERATE ZERO: identical in both versions, whoever you ask.
    id: "tallest",
    lane: LANES.SOCIAL,
    subject: "THE TALLEST LADDER",
    shape: SHAPES.BORROWED_CREDIBILITY,
    loadBearing: false,
    lead: "I have to tell you about the big one.",
    fact: "It once built the tallest wooden ladder in the state.",
    spin: "Sixty-two feet. It doesn't lead anywhere.",
    tip: "That tells us they can build a tall ladder. Listen for anything about who's buying the short ones.",
    desk: "I found the ladder, the museum that keeps it and the man who dusts it. It's all on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "It's real, and it's in a museum. It isn't for sale, and it doesn't bring in any money. I looked up at it for a while, and something in my neck clicked.",
      receipt: { title: "THE TALLEST LADDER", rows: [["Height", "62 FEET"], ["Money it brings in", "NONE"]] },
    },
    rug: {
      sharp: {
        line: "It's very tall, and that's all it is. If it's the sales you're worried about, ask about the sales.",
        receipt: { title: "THE TALLEST LADDER", rows: [["Height", "62 FEET"], ["Money it brings in", "NONE"]] },
      },
    },
    legit: {
      sharp: {
        line: "It's very tall, and that's all it is. If it's the sales you're worried about, ask about the sales.",
        receipt: { title: "THE TALLEST LADDER", rows: [["Height", "62 FEET"], ["Money it brings in", "NONE"]] },
      },
    },
  },
];

export const AUTOPSY = {
  rug: {
    customers: "TRUE TOTAL, ONE BUYER — the sales were real. Seventy percent of them went to a single customer, whose contract was about to end.",
    profit: "TRUE PROFIT, UNPAID WORK — it looked bigger because the sisters worked for nothing. A new owner would have had to pay somebody.",
    factory: "TRUE BUILDING, TIRED MACHINES — the factory was paid for. What was inside it needed $2 million spending on it. That's a cost to plan for, not a reason the sales would stop.",
    orders: "TRUE MONTH, WRONG COMPARISON — ladders always sell in spring. This spring was worse than the last one.",
    staying: "TRUE PROMISE, NOTHING BEHIND IT — she did say it. It wasn't in the contract.",
    newspaper: "TRUE HEADLINE, PAID FOR — it was printed. The company bought it, and wrote it.",
    tallest: "TRUE, AND BESIDE THE POINT — it is a very tall ladder. That can be built by a good business or a struggling one.",
  },
  legit: {
    customers: "SUPPORTED — there were 140 customers, and losing any one of them wouldn't have hurt much.",
    profit: "SUPPORTED — everyone was paid first, and the profit was still there.",
    factory: "SUPPORTED — the building and the machines were both paid for.",
    orders: "SUPPORTED — they were up on last month, and up on last spring.",
    staying: "SUPPORTED — it was in the contract, with her money tied to it.",
    newspaper: "SUPPORTED — it was a real vote, by real readers.",
    tallest: "TRUE, AND BESIDE THE POINT — it is a very tall ladder. That can be built by a good business or a struggling one.",
  },
};

export const RESOLUTION = {
  rug: (v) => `In March, the chain of stores found cheaper ladders. Seven out of every ten orders left ${v.spoken} with it. The new owner still has the factory, and a great many ladders.`,
  legit: (v) => `The ladders went on selling, to 140 different customers who each needed to reach something. The new owner says ${v.spoken} is a steady business. For ladders, that's the main thing.`,
};
