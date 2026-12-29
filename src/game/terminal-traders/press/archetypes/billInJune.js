// CASE: "bill-in-june". A laundry startup that mentions a bill, once, quietly.
// For the Main Street topic (Dec 28, 2026). Open it from /trade?case=pemberton.
// Written to the rules at the top of guaranteedIncome.js. This one is honest more often than not, so
// Main Street doesn't come to mean "scam".

import { SHAPES, BACKING, LANES } from "../questions.js";
export { PRIORS, AUDITORS } from "../identities.js";

export const ARCHETYPE_ID = "bill-in-june";
export const ARCHETYPE_LABEL = "THE BILL WAS ALREADY ON ITS WAY";
export const ARCHETYPE_TELL =
  "Nothing to pay yet still means something to pay. Ask how much, when, and whether the money is there.";

export const OUTCOMES = [
  { outcome: "rug", truth: 1, weight: 35 },
  { outcome: "legit", truth: 0, weight: 65 },
];

/** The bot that pitches it, and the only one recorded for it: the small one. See castPitcher in ../pitchers.js. */
export const PITCHER = "v1";

export const CLIENT = {
  name: "PEMBERTON ROW",
  spoken: "Pemberton Row",
  sector: "a laundry subscription startup",
  pitching: "a laundry startup",
  file: [
    ["CUSTOMERS", "9,000"],
    ["STAFF", "36"],
    ["RAISING", "$5M"],
    ["OPEN", "3 YEARS"],
    ["PRICE", "$29 A MONTH"],
  ],
};

export const OPENING = (v) => [
  `Thank you for having me. I'm here for ${v.spoken}, ${v.sector}. They collect your clothes dirty and bring them back clean. That's the whole idea. I checked.`,
  "I'm paid if you fund it. Every fact I give you is true. What it proves is for you and your team to decide.",
  `${v.count} points, and you can ask about every one. I have nowhere else to be.`,
];

/**
 * WHAT COMES BACK BAD. See rule 6 in guaranteedIncome.js, and mixFindings.
 *   customers, staying   can look healthy while the bill is on its way: a business people love can still run out of
 *                        money. In a good deal they never look bad, or it wouldn't be one.
 */
export const MIXED = {
  rug: { from: ["customers", "founder", "staying", "hotel", "investor"], howMany: [1, 2] },
  legit: { from: ["founder", "hotel", "investor"], howMany: [1, 2, 3] },
};

export const SLOTS = [
  {
    id: "customers",
    lane: LANES.CHART,
    subject: "PAYING CUSTOMERS",
    shape: SHAPES.SELECTIVE_WINDOW,
    loadBearing: false,
    lead: "Let's begin with the people who can't live without it.",
    fact: "It has 9,000 paying customers, twice as many as last year.",
    spin: "Nine thousand people who will never fold a towel again.",
    tip: "Paying is a wide word. Paying how much?",
    desk: "I sorted all 9,000 customers by what they paid this month. It's on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "Everyone counted paid something this month. How much each of them paid is on another list. It's a much longer list, so I left it behind.",
      receipt: { title: "CUSTOMERS", partial: true, rows: [["Paid this month", "9,000"], ["How much each paid", "NOT STATED"]] },
    },
    rug: {
      sharp: {
        line: "Two thousand of them pay the full price. The other 7,000 are on a one-dollar trial. They are paying customers. They're paying a dollar.",
        receipt: { title: "WHAT THEY PAY", dents: true, rows: [["Full price, $29", "2,000"], ["Trial price, $1", "7,000"]] },
      },
    },
    legit: {
      sharp: {
        line: "Eight thousand of them pay the full price. The other 1,000 are on a one-dollar trial. They are paying customers. They're paying a dollar.",
        receipt: { title: "WHAT THEY PAY", rows: [["Full price, $29", "8,000"], ["Trial price, $1", "1,000"]] },
      },
    },
  },

  {
    id: "founder",
    lane: LANES.RECORD,
    subject: "THE FOUNDER'S LAST COMPANY",
    shape: SHAPES.BORROWED_CREDIBILITY,
    loadBearing: false,
    lead: "Let me tell you who's running it.",
    fact: "The founder built a company before this one, and sold it.",
    spin: "Built it. Sold it. There was a cake.",
    tip: "Sold can be good news or bad news. It depends on the price.",
    desk: "I found the sale in the public records, and what her investors got back. It's on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "The sale is on the public record, and I've read it. The price isn't on the page. I asked her about it, and she told me about the cake.",
      receipt: { title: "HER LAST COMPANY", partial: true, rows: [["Sold", "YES"], ["Price", "NOT STATED"]] },
    },
    rug: {
      sharp: {
        line: "Investors put in $9 million, and it sold for $2 million. So most of their money was gone. The cake was lemon.",
        receipt: { title: "HER LAST COMPANY", dents: true, rows: [["Investors put in", "$9 MILLION"], ["It sold for", "$2 MILLION"]] },
      },
    },
    legit: {
      sharp: {
        line: "Investors put in $2 million, and it sold for $9 million. So they were all quite pleased. The cake was lemon.",
        receipt: { title: "HER LAST COMPANY", rows: [["Investors put in", "$2 MILLION"], ["It sold for", "$9 MILLION"]] },
      },
    },
  },

  {
    // The deciding claim: asking the pitch bot is enough to solve it, so its answer differs.
    id: "june",
    lane: LANES.CHAIN,
    subject: "PAYING FOR THE MACHINES",
    shape: SHAPES.UNSOURCED,
    loadBearing: true,
    lead: "Then there are the machines, which are magnificent.",
    fact: "Sixty new washing machines, and nothing to pay for them until June.",
    spin: "You should see them spin. I had to be led away.",
    tip: "One part of that went by quickly. What happens in June?",
    desk: "I read the contract for the machines, and then I looked at the bank account. Both are on my screen.",
    backing: BACKING.HARD,
    rug: {
      generic: {
        line: "In June the whole bill arrives at once, and it's more than the company has in the bank. I did say June. I said it quite fast.",
        receipt: { title: "THE MACHINES", dents: true, rows: [["First payment", "JUNE"], ["How it's paid", "ALL AT ONCE"], ["Money in the bank", "LESS THAN THE BILL"]] },
      },
      sharp: {
        line: "The bill is $4 million, and there's $600,000 in the bank. They've written June on the office calendar, in very small letters.",
        receipt: { title: "DUE IN JUNE", dents: true, rows: [["The bill", "$4 MILLION"], ["In the bank", "$600,000"]] },
      },
    },
    legit: {
      generic: {
        line: "In June the monthly payments begin, and the company already has the whole bill in the bank. I did say June. I said it quite fast.",
        receipt: { title: "THE MACHINES", rows: [["First payment", "JUNE"], ["How it's paid", "MONTHLY"], ["Money in the bank", "MORE THAN THE BILL"]] },
      },
      sharp: {
        line: "The bill is $600,000, and there's $4 million in the bank. They've written June on the office calendar, with a smiley face.",
        receipt: { title: "DUE IN JUNE", rows: [["The bill", "$600,000"], ["In the bank", "$4 MILLION"]] },
      },
    },
  },

  {
    id: "staying",
    icon: "person",
    lane: LANES.CHART,
    subject: "DO THEY STAY?",
    shape: SHAPES.SURVIVORSHIP,
    loadBearing: false,
    lead: "And once they join, they're in love.",
    fact: "Nine in ten new customers say they plan to stay.",
    spin: "That's an enviable retention rate in any industry.",
    tip: "People say one thing and do another. We can count the second one.",
    desk: "I took everyone who joined last January and checked who was still there in July. It's on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "That was a survey, and people filled it in on the day they joined. Everyone's happy on the first day. I was very excited about my charger.",
      receipt: { title: "THE SURVEY", partial: true, rows: [["Plan to stay", "9 IN 10"], ["Asked", "THE DAY THEY JOINED"], ["Did they stay", "NOT STATED"]] },
    },
    rug: {
      sharp: {
        line: "Six months later, three in ten were still customers. The others left. They were very polite about it, and some of them left a towel.",
        receipt: { title: "SIX MONTHS LATER", dents: true, rows: [["Said they'd stay", "9 IN 10"], ["Still there", "3 IN 10"]] },
      },
    },
    legit: {
      sharp: {
        line: "Six months later, eight in ten were still customers. The others left. They were very polite about it, and one of them left a towel.",
        receipt: { title: "SIX MONTHS LATER", rows: [["Said they'd stay", "9 IN 10"], ["Still there", "8 IN 10"]] },
      },
    },
  },

  {
    id: "hotel",
    lane: LANES.RECORD,
    subject: "THE HOTEL AGREEMENT",
    shape: SHAPES.BORROWED_CREDIBILITY,
    loadBearing: false,
    lead: "It isn't only socks, either.",
    fact: "A chain of 40 hotels has signed an agreement.",
    spin: "Forty hotels. Think of the pillowcases.",
    tip: "A signature means somebody agreed. Agreed to what?",
    desk: "I read the hotel agreement, all the way to the last page. What it promises is on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "It's signed, and I've seen both signatures. One of them is very stylish. What they agreed to is on the next page, and I only have this page.",
      receipt: { title: "THE AGREEMENT", partial: true, rows: [["Signed", "BY BOTH SIDES"], ["What it promises", "NOT STATED"]] },
    },
    rug: {
      sharp: {
        line: "It's an agreement to have a meeting. There's no price in it, and no laundry. They've had the meeting. I hear there were cookies.",
        receipt: { title: "THE AGREEMENT", dents: true, rows: [["They agreed to", "A MEETING"], ["Sheets sent so far", "NONE"]] },
      },
    },
    legit: {
      sharp: {
        line: "It's a two-year contract, with a price in it. The hotels have been sending sheets since March. They also send the little soaps. Nobody knows why.",
        receipt: { title: "THE AGREEMENT", rows: [["They agreed to", "A 2-YEAR CONTRACT"], ["Sheets sent so far", "SINCE MARCH"]] },
      },
    },
  },

  {
    id: "investor",
    lane: LANES.SOCIAL,
    subject: "WHO ELSE IS IN",
    shape: SHAPES.BORROWED_CREDIBILITY,
    loadBearing: false,
    lead: "And you'd be in very good company.",
    fact: "A well-known investor has already put money in.",
    spin: "You'd know the name. I've been asked not to shout it.",
    tip: "Being in could mean a fortune or the price of a lunch. Which was it?",
    desk: "I called the investor and asked what she put in, and why. I wrote down what she said.",
    backing: BACKING.HARD,
    generic: {
      line: "She did invest, and she's happy for me to say so. I don't have the amount. I asked her, and she said it was a personal question. I apologized to her coat.",
      receipt: { title: "THE INVESTOR", partial: true, rows: [["Has invested", "YES"], ["How much", "NOT STATED"]] },
    },
    rug: {
      sharp: {
        line: "She put in $5,000 at a charity dinner, without seeing the accounts. She thought it was a raffle. She's still waiting to hear if she won.",
        receipt: { title: "THE INVESTOR", dents: true, rows: [["Put in", "$5,000"], ["Read the accounts", "NO"]] },
      },
    },
    legit: {
      sharp: {
        line: "She put in $500,000, after a month with the accounts. She still sends them questions every Sunday. Nobody there looks forward to Sunday.",
        receipt: { title: "THE INVESTOR", rows: [["Put in", "$500,000"], ["Read the accounts", "YES"]] },
      },
    },
  },

  {
    // THE DELIBERATE ZERO: identical in both versions, whoever you ask.
    id: "magazine",
    lane: LANES.SOCIAL,
    subject: "THE MAGAZINE",
    shape: SHAPES.BORROWED_CREDIBILITY,
    loadBearing: false,
    lead: "Perhaps you've seen them in print.",
    fact: "A business magazine named it one of 50 startups to watch.",
    spin: "There's a photograph. The washing machine looks wonderful.",
    tip: "A list like that tells us what the magazine enjoyed. Listen for what it checked.",
    desk: "I found the magazine, the list and the person who wrote it. It's all on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "It's a real magazine, and a real list. They chose companies they found interesting, and they didn't look at the accounts. I'm in the photograph too. They cropped me.",
      receipt: { title: "THE MAGAZINE", rows: [["Chosen for", "BEING INTERESTING"], ["Accounts checked", "NO"]] },
    },
    rug: { sharp: MAGAZINE() },
    legit: { sharp: MAGAZINE() },
  },
];

function MAGAZINE() {
  return {
    line: "They chose it for being interesting. A house on fire is interesting. If it's the money you're worried about, ask about the money.",
    receipt: { title: "THE MAGAZINE", rows: [["Chosen for", "BEING INTERESTING"], ["Accounts checked", "NO"]] },
  };
}

export const AUTOPSY = {
  rug: {
    customers: "TRUE COUNT, TINY PAYMENTS — all 9,000 were paying. Most of them were paying a dollar.",
    june: "TRUE DATE, HIDDEN SIZE — there was nothing to pay until June. Then there was $4 million to pay, and most of your $5 million would have gone on it.",
    staying: "TRUE SURVEY, WRONG DAY — people meant it when they joined. Six months later, most of them had gone.",
    founder: "TRUE SALE, POOR PRICE — she did sell her last company, for far less than investors had put into it. That was the last company, not this one.",
    hotel: "TRUE SIGNATURE, EMPTY PROMISE — the hotels had only agreed to have a meeting. It didn't need the hotels to survive.",
    investor: "TRUE NAME, SMALL CHANGE — she did put money in. It was $5,000, and she hadn't seen the accounts.",
    magazine: "TRUE, AND BESIDE THE POINT — the magazine did choose it. It was for being interesting, which good and bad businesses can both be.",
  },
  legit: {
    customers: "SUPPORTED — nearly everyone was paying the full price.",
    june: "SUPPORTED — there was a bill coming, and the money to pay it was already in the bank.",
    staying: "SUPPORTED — people said they'd stay, and most of them did.",
    founder: "SUPPORTED — her last company sold for far more than investors had put into it.",
    hotel: "SUPPORTED — it was a real contract, and the sheets were already arriving.",
    investor: "SUPPORTED — she put in a serious amount, after reading the accounts.",
    magazine: "TRUE, AND BESIDE THE POINT — the magazine did choose it. It was for being interesting, which good and bad businesses can both be.",
  },
};

export const RESOLUTION = {
  rug: (v) => `June arrived, and so did the bill. ${v.spoken} couldn't pay it, and the supplier came and took the washing machines back. It took all day. They were very heavy, and very clean.`,
  legit: (v) => `June arrived, and so did the first bill. ${v.spoken} paid it before lunch, and went back to the washing. The machines are still spinning. They're very clean.`,
};
