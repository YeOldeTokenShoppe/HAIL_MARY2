// CASE: "going-public". A kettle company that is about to sell shares for the first time.
// Open it from /trade?case=wickersham. Written to the rules at the top of guaranteedIncome.js.
// `term` and `learn` are explained in winningFund.js.

import { SHAPES, BACKING, LANES } from "../questions.js";
export { PRIORS, AUDITORS } from "../identities.js";

export const TOPIC = "wall";
export const ARCHETYPE_ID = "going-public";
export const ARCHETYPE_LABEL = "THE PEOPLE WHO KNEW IT BEST WERE LEAVING";
export const ARCHETYPE_TELL = "When a company sells shares, ask whose shares they are. New ones pay for the company's future. Old ones pay the owners to leave.";

export const OUTCOMES = [
  { outcome: "rug", truth: 1, weight: 50 },
  { outcome: "legit", truth: 0, weight: 50 },
];

/** The bot that pitches it, and the only one recorded for it: the small one. */
export const PITCHER = "v1";

export const CLIENT = {
  name: "WICKERSHAM KETTLES",
  spoken: "Wickersham Kettles",
  sector: "a kettle company that's going public",
  pitching: "a kettle company",
  file: [
    ["SINCE", "2009"],
    ["STAFF", "210"],
    ["SALES", "$90M A YEAR"],
    ["A SHARE", "$18"],
    ["ON SALE", "NEXT MONTH"],
  ],
};

export const OPENING = (v) => [
  `Thank you for having me. I'm here for ${v.spoken}, ${v.sector}. Soon, anyone will be able to own a small piece of a kettle.`,
  "I'm paid if you fund it. Every fact I give you is true. What it proves is for you and your team to decide.",
  `${v.count} points, and you can ask about every one. I have nowhere else to be.`,
];

/**
 * WHAT COMES BACK BAD. See rule 6 in guaranteedIncome.js, and mixFindings.
 *   price, profit   never look bad in a good deal. Overpaying for a company that loses money is a bad deal,
 *                   whoever is selling it.
 */
export const MIXED = {
  rug: { from: ["growth", "price", "profit", "demand", "bank"], howMany: [1, 2] },
  legit: { from: ["growth", "demand", "bank"], howMany: [1, 2, 3] },
};

export const SLOTS = [
  {
    id: "growth",
    lane: LANES.CHART,
    subject: "THE GROWTH",
    shape: SHAPES.SELECTIVE_WINDOW,
    loadBearing: false,
    lead: "Let's start with the sales. They're the easy part to like.",
    fact: "Revenue has doubled in three years.",
    spin: "Most kettle companies grow about as fast as the population. This one didn't wait for more people.",
    term: ["Revenue", "All the money that comes in, before any bills are paid."],
    learn: ["Organic growth", "Growing by selling more, not by buying another company."],
    tip: "Doubled how? There's more than one way to get bigger.",
    desk: "I split the growth into kettles they sold, and companies they bought. It's on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "It's twice what it was. I asked how they did it, and they said \"hard work\". I've put it down as \"not stated\".",
      receipt: { title: "THREE YEARS OF GROWTH", partial: true, rows: [["Revenue", "UP 100%"], ["Where it came from", "NOT STATED"]] },
    },
    rug: {
      sharp: {
        line: "They bought another kettle company, and added its sales to their own. Their own kettles are up 8%. It's like getting heavier by picking up a chair.",
        receipt: { title: "THREE YEARS OF GROWTH", dents: true, rows: [["Revenue", "UP 100%"], ["Their own kettles", "UP 8%"]] },
      },
    },
    legit: {
      sharp: {
        line: "It's all their own kettles. They sell twice as many as they did. One woman bought nine. I don't know what's going on in that house.",
        receipt: { title: "THREE YEARS OF GROWTH", rows: [["Revenue", "UP 100%"], ["Their own kettles", "UP 100%"]] },
      },
    },
  },

  {
    id: "price",
    lane: LANES.CHART,
    subject: "THE PRICE",
    shape: SHAPES.SELECTIVE_WINDOW,
    loadBearing: false,
    lead: "And it's going for a very friendly price.",
    fact: "A share costs $18. A share in its biggest rival costs $60.",
    spin: "It's the same business, at less than a third of the price per share. Buyers notice that sort of thing.",
    learn: ["Market cap", "The price of the whole company: one share, times all the shares."],
    tip: "That's the price of one slice. How much for the whole cake?",
    desk: "I multiplied the price by the number of shares, for both companies. It's on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "Eighteen for this one, sixty for the other. How many shares each of them has is on another page. It's quite a lot of shares.",
      receipt: { title: "THE PRICE", partial: true, rows: [["One share", "$18"], ["The whole company", "NOT STATED"]] },
    },
    rug: {
      sharp: {
        line: "The whole of Wickersham would cost you $950 million. The rival sells four times as many kettles, and costs $900 million. It's a cheap slice of a very expensive cake.",
        receipt: { title: "THE WHOLE COMPANY", dents: true, rows: [["Wickersham", "$950 MILLION"], ["Its bigger rival", "$900 MILLION"]] },
      },
    },
    legit: {
      sharp: {
        line: "The whole of Wickersham would cost you $210 million. The rival sells four times as many kettles, and costs $900 million. It's a cheap slice of a fairly priced cake.",
        receipt: { title: "THE WHOLE COMPANY", rows: [["Wickersham", "$210 MILLION"], ["Its bigger rival", "$900 MILLION"]] },
      },
    },
  },

  {
    id: "profit",
    lane: LANES.CHAIN,
    subject: "THE PROFIT",
    shape: SHAPES.SELECTIVE_WINDOW,
    loadBearing: false,
    lead: "It makes money, as well as kettles.",
    fact: "It made an adjusted profit of $6 million last year.",
    spin: "Adjusting is meant to take out the odd costs, so you can see a normal year. I've been adjusted myself. It does help.",
    term: ["Adjusted profit", "A profit the company worked out its own way, usually leaving something out."],
    tip: "Adjusted means something was left out. What was it?",
    desk: "I put back every cost they'd left out. It's on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "It's six million once it's been adjusted. What they adjusted is in a footnote. The footnote has a footnote.",
      receipt: { title: "THE PROFIT", partial: true, rows: [["Adjusted profit", "$6 MILLION"], ["What was left out", "NOT STATED"]] },
    },
    rug: {
      sharp: {
        line: "They left out the rent and the advertising. Put those back, and it lost $3 million. It's a very flexible profit.",
        receipt: { title: "THE PROFIT", dents: true, rows: [["Adjusted", "$6 MILLION"], ["With every cost in", "A $3 MILLION LOSS"]] },
      },
    },
    legit: {
      sharp: {
        line: "They left out the cost of moving to a new factory, which happens once. Put it back, and it's still $5 million. Two kettles were hurt in the move.",
        receipt: { title: "THE PROFIT", rows: [["Adjusted", "$6 MILLION"], ["With every cost in", "$5 MILLION"]] },
      },
    },
  },

  {
    // The deciding claim: asking the pitch bot is enough to solve it, so its answer differs.
    id: "selling",
    lane: LANES.RECORD,
    subject: "THE BIG DAY",
    shape: SHAPES.UNSOURCED,
    loadBearing: true,
    lead: "Now, the big day itself.",
    fact: "Shares worth $90 million will be sold in the IPO.",
    spin: "Until now, you had to know somebody to own a piece of this. Next month, you only have to know about it.",
    term: ["IPO", "The first time a company sells its shares to the public."],
    learn: ["Lock-up", "A time after an IPO when the people inside aren't allowed to sell."],
    tip: "Ninety million dollars of shares. Whose shares are they?",
    desk: "I read the prospectus, to see whose shares are being sold. It's on my screen.",
    backing: BACKING.HARD,
    rug: {
      generic: {
        line: "Most of those shares belong to the owners, so most of the money goes to the owners. They've told me they're very excited about the future. It has a pool.",
        receipt: { title: "WHO GETS THE $90 MILLION", dents: true, rows: [["The company", "$9 MILLION"], ["The owners", "$81 MILLION"]] },
      },
      sharp: {
        line: "The founders are selling nine in ten of their shares. Nobody knows these kettles better than they do. They're each keeping one. A kettle, I mean.",
        receipt: { title: "THE FOUNDERS' SHARES", dents: true, rows: [["Being sold", "9 IN 10"], ["Can sell the rest", "RIGHT AWAY"]] },
      },
    },
    legit: {
      generic: {
        line: "Most of those shares are brand new, so most of the money goes to the company. They've told me they're very excited about the future. It has a second factory.",
        receipt: { title: "WHO GETS THE $90 MILLION", rows: [["The company", "$81 MILLION"], ["The owners", "$9 MILLION"]] },
      },
      sharp: {
        line: "The founders are selling one in ten of their shares. Nobody knows these kettles better than they do. They're keeping dozens. Kettles, I mean. And the shares.",
        receipt: { title: "THE FOUNDERS' SHARES", rows: [["Being sold", "1 IN 10"], ["Can sell the rest", "IN TWO YEARS"]] },
      },
    },
  },

  {
    id: "demand",
    lane: LANES.SOCIAL,
    subject: "WHO WANTS THEM",
    shape: SHAPES.BORROWED_CREDIBILITY,
    loadBearing: false,
    lead: "You'd have to be quick, though.",
    fact: "The sale is oversubscribed. People want three times the shares there are.",
    spin: "When that happens, the price often jumps on the first day. I'm not allowed to say it will. I'm allowed to say often.",
    term: ["Oversubscribed", "More people want shares than there are shares to sell."],
    learn: ["Flipping", "Buying shares in an IPO to sell them again within days."],
    tip: "They all want in. How long do they plan to stay?",
    desk: "I asked the buyers how long they plan to keep their shares. It's on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "Plenty of people want them. I asked if they want the company, or only the first day. The line went quiet, and then it moved forward.",
      receipt: { title: "THE BUYERS", partial: true, rows: [["Shares wanted", "3 TIMES OVER"], ["For how long", "NOT STATED"]] },
    },
    rug: {
      sharp: {
        line: "Seven in ten plan to sell on the first day. Most of them haven't seen the kettle. One of them asked me if it was an app.",
        receipt: { title: "THE BUYERS", dents: true, rows: [["Plan to sell at once", "7 IN 10"], ["Have seen the kettle", "2 IN 10"]] },
      },
    },
    legit: {
      sharp: {
        line: "One in ten plans to sell on the first day. Most of them own the kettle. One of them has given it a name.",
        receipt: { title: "THE BUYERS", rows: [["Plan to sell at once", "1 IN 10"], ["Own the kettle", "8 IN 10"]] },
      },
    },
  },

  {
    id: "bank",
    lane: LANES.CHAIN,
    subject: "THE BANK",
    shape: SHAPES.BORROWED_CREDIBILITY,
    loadBearing: false,
    lead: "It's all being done properly.",
    fact: "The underwriter is one of the most famous banks in the world.",
    spin: "It reads all the accounts before it puts its name on anything. It's a very well-read bank.",
    term: ["Underwriter", "The bank that runs the sale and finds the buyers."],
    tip: "A famous bank is selling it. Is it buying any?",
    desk: "I looked at what the bank is paid, and what it's keeping for itself. It's on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "It's a real bank, and it's good at this. I asked if it would be keeping any shares for itself. It told me that was an interesting question.",
      receipt: { title: "THE BANK", partial: true, rows: [["Selling the shares", "YES"], ["Keeping any", "NOT STATED"]] },
    },
    rug: {
      sharp: {
        line: "It's paid $6 million if the sale goes ahead, and it isn't keeping a single share. It did wish me luck. I didn't like how it said it.",
        receipt: { title: "THE BANK", dents: true, rows: [["Paid if it sells", "$6 MILLION"], ["Keeping any shares", "NO"]] },
      },
    },
    legit: {
      sharp: {
        line: "It's paid $6 million if the sale goes ahead, and it's keeping some shares for itself. It also bought a kettle. It has a lot of meetings.",
        receipt: { title: "THE BANK", rows: [["Paid if it sells", "$6 MILLION"], ["Keeping any shares", "YES"]] },
      },
    },
  },

  {
    // THE DELIBERATE ZERO: identical in both versions, whoever you ask.
    id: "listing",
    lane: LANES.SOCIAL,
    subject: "THE STOCK EXCHANGE",
    shape: SHAPES.BORROWED_CREDIBILITY,
    loadBearing: false,
    lead: "And it'll be in very respectable company.",
    fact: "The shares will be sold on the country's biggest stock exchange.",
    spin: "You can't just walk in. You need proper accounts, plenty of shareholders and a large fee. They have all three.",
    tip: "So they met the entry rules. Do the rules say it's a good buy?",
    desk: "I looked up the entry rules, and what they don't cover. It's on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "They did meet the rules, and the rules are strict. They're about size and paperwork. Plenty of companies have met them and gone bust later. The paperwork was excellent.",
      receipt: { title: "WHAT THE EXCHANGE CHECKS", rows: [["Size and paperwork", "YES"], ["If it's a good buy", "NO"]] },
    },
    rug: { sharp: LISTING() },
    legit: { sharp: LISTING() },
  },
];

function LISTING() {
  return {
    line: "The exchange checks that a company is big enough, and that its accounts are in order. It doesn't check that the price is fair. That's supposed to be you.",
    receipt: { title: "WHAT THE EXCHANGE CHECKS", rows: [["Size and paperwork", "YES"], ["If it's a good buy", "NO"]] },
  };
}

const BESIDE = "TRUE, AND TRUE OF THE BAD ONES TOO — the exchange checks size and paperwork. It never checks whether the shares are worth the price.";
export const AUTOPSY = {
  rug: {
    growth: "TRUE TOTAL, BOUGHT NOT EARNED — revenue doubled because they bought another company. Buying growth isn't wrong. It just isn't the same thing.",
    price: "TRUE PRICE, WRONG COMPARISON — $18 was less than $60. The whole company cost more than a rival four times its size.",
    profit: "TRUE, AFTER ADJUSTING — it was only a profit with the rent and the advertising left out.",
    selling: "TRUE TOTAL, HEADED FOR THE DOOR — most of the money went to the owners. The people who knew the company best were selling nearly all of it.",
    demand: "TRUE CROWD, SHORT STAY — lots of people wanted shares. Most of them wanted to sell by the end of the day.",
    bank: "TRUE BANK, PAID TO SELL — it was famous, and it wasn't keeping any. Most banks don't. Its job is the sale, not what comes after.",
    listing: BESIDE,
  },
  legit: {
    growth: "SUPPORTED — they doubled by selling twice as many kettles.",
    price: "SUPPORTED — the whole company was priced sensibly next to its rival.",
    profit: "SUPPORTED — the cost they left out was real, and only happened once. It made money either way.",
    selling: "SUPPORTED — most of the money went into the company, and the founders kept nearly all their shares.",
    demand: "SUPPORTED — most of the buyers wanted to stay. It doesn't tell you if they were right.",
    bank: "SUPPORTED — the bank kept some shares, so it had a reason to care what came next.",
    listing: BESIDE,
  },
};

export const RESOLUTION = {
  rug: (v) => `The shares went on sale, and the founders sold theirs. By summer, the shares had fallen by half. ${v.spoken} still makes a very good kettle. The founders have one each.`,
  legit: (v) => `The shares went on sale, and then everyone went back to work. ${v.spoken} built its second factory, and the shares crept up. The founders are still there. So is the kettle.`,
};
