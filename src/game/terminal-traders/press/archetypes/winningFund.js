// CASE: "winning-fund". A stock fund that has beaten the market ten years running.
// Open it from /trade?case=ferncliffe. Written to the rules at the top of guaranteedIncome.js.
//
// A WALL STREET CASE teaches real terms (Michelle, Dec 29, 2026: "expose new traders to some of the terminology of
// trad fi"). `term` is shown under the claim while it is on the floor, so it may never hint at the answer. Only words a new
// trader may not know get one: "track record" is "too basic to warrant an explanation" (Michelle, same day).
// `learn` is a word the answer turns on, and only shows at the end.

import { SHAPES, BACKING, LANES } from "../questions.js";
export { PRIORS, AUDITORS } from "../identities.js";

export const TOPIC = "wall";
export const ARCHETYPE_ID = "winning-fund";
export const ARCHETYPE_LABEL = "THE LOSING FUNDS WERE QUIETLY CLOSED";
export const ARCHETYPE_TELL = "If you start enough funds, one of them will look brilliant by luck. Ask how many they opened, and what happened to the rest.";

export const OUTCOMES = [
  { outcome: "rug", truth: 1, weight: 50 },
  { outcome: "legit", truth: 0, weight: 50 },
];

/** The bot that pitches it, and the only one recorded for it: the one with the hair. */
export const PITCHER = "v3";

export const CLIENT = {
  name: "FERNCLIFFE & MOSS",
  spoken: "Ferncliffe & Moss",
  sector: "a stock fund",
  pitching: "a stock fund",
  file: [
    ["BUYS", "BIG COMPANIES"],
    ["SIZE", "$240M"],
    ["RUNNING", "10 YEARS"],
    ["CUSTOMERS", "6,100"],
    ["TO JOIN", "$1,000"],
  ],
};

export const OPENING = (v) => [
  `Thank you for having me. I'm here for ${v.spoken}, ${v.sector}. They study 500 companies, and they own 40. I've read all of the reasons.`,
  "I'm paid if you fund it. Every fact I give you is true. What it proves is for you and your team to decide.",
  `${v.count} points, and you can ask about every one. I have nowhere else to be.`,
];

/**
 * WHAT COMES BACK BAD. See rule 6 in guaranteedIncome.js, and mixFindings.
 *   manager   if the one who did the winning has gone, that would be reason enough to stay away, so it never
 *             happens in a good deal.
 */
export const MIXED = {
  rug: { from: ["chart", "fee", "manager", "own", "rating"], howMany: [1, 2] },
  legit: { from: ["chart", "fee", "own", "rating"], howMany: [1, 2, 3] },
};

export const SLOTS = [
  {
    id: "chart",
    lane: LANES.CHART,
    subject: "THE GROWTH CHART",
    shape: SHAPES.SELECTIVE_WINDOW,
    loadBearing: false,
    lead: "Let's start with what it did for the people who stayed in.",
    fact: "$10,000 put in at the start would be $41,000 today.",
    spin: "That's about 15% a year. Most of the work was leaving it alone. People find that part very hard.",
    learn: ["Index fund", "A cheap fund that doesn't pick anything. It just buys the whole market."],
    tip: "That's a big number. What would the same money have done in the rest of the market?",
    desk: "I drew the rest of the market on the same chart. It's on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "Ten thousand became forty-one. The fair test is the whole market over the same ten years, and that isn't on their chart. I did bring it up.",
      receipt: { title: "$10,000, TEN YEARS LATER", partial: true, rows: [["In this fund", "$41,000"], ["In the whole market", "NOT STATED"]] },
    },
    rug: {
      sharp: {
        line: "The same money in a plain index fund would be $39,000. So all that stock picking earned about $200 a year. The market did the rest.",
        receipt: { title: "$10,000, TEN YEARS LATER", dents: true, rows: [["In this fund", "$41,000"], ["In an index fund", "$39,000"]] },
      },
    },
    legit: {
      sharp: {
        line: "The same money in a plain index fund would be $26,000. So the stock picking was worth $15,000. The market did the rest.",
        receipt: { title: "$10,000, TEN YEARS LATER", rows: [["In this fund", "$41,000"], ["In an index fund", "$26,000"]] },
      },
    },
  },

  {
    id: "fee",
    lane: LANES.CHAIN,
    subject: "THE FEE",
    shape: SHAPES.SELECTIVE_WINDOW,
    loadBearing: false,
    lead: "Choosing companies takes people, and people cost money.",
    fact: "The management fee is 1% a year.",
    spin: "That pays for nine analysts to read company accounts all day. I've met them. They could use some daylight.",
    term: ["Management fee", "What a fund charges every year for looking after your money, whether it wins or loses."],
    learn: ["Expense ratio", "Everything a fund costs you in a year, added up into one number."],
    tip: "That's the fee with a name. Are there any others?",
    desk: "I added up everything a customer pays in a year. It's on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "The management fee is 1%, and that's the one they advertise. Trading and paperwork are charged on top. How much is in the full documents, and I wasn't given those.",
      receipt: { title: "THE COST PER YEAR", partial: true, rows: [["Management fee", "1%"], ["Other costs", "NOT STATED"]] },
    },
    rug: {
      sharp: {
        line: "Everything together comes to 3% a year. They trade a lot, and every trade costs something. On $10,000, that's $300 a year, win or lose.",
        receipt: { title: "THE COST PER YEAR", dents: true, rows: [["Management fee", "1%"], ["Everything together", "3%"]] },
      },
    },
    legit: {
      sharp: {
        line: "Everything together comes to 1.1% a year. They hardly ever trade, so there's hardly anything to add. On $10,000, that's $110 a year.",
        receipt: { title: "THE COST PER YEAR", rows: [["Management fee", "1%"], ["Everything together", "1.1%"]] },
      },
    },
  },

  {
    id: "manager",
    lane: LANES.SOCIAL,
    subject: "THE MANAGER",
    shape: SHAPES.BORROWED_CREDIBILITY,
    loadBearing: false,
    lead: "A fund is only as good as the person choosing.",
    fact: "The fund manager has been in the business for 30 years.",
    spin: "He's been through two crashes, and he didn't sell in either. He says the trick is to go for a walk.",
    tip: "Thirty years in the business. How many of them were spent on this fund?",
    desk: "I asked around about the manager, and when he started on this fund. It's on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "Thirty years is right. The record belongs to this fund, though, so you'd want to know how long he's run this one. It isn't in my notes. I noticed that too.",
      receipt: { title: "THE MANAGER", partial: true, rows: [["In the business", "30 YEARS"], ["On this fund", "NOT STATED"]] },
    },
    rug: {
      sharp: {
        line: "He took over this fund in April. The woman who earned the record has retired. He may be very good. It's just that nothing on the chart is his.",
        receipt: { title: "THE MANAGER", dents: true, rows: [["In the business", "30 YEARS"], ["On this fund", "SINCE APRIL"]] },
      },
    },
    legit: {
      sharp: {
        line: "He's run it since the day it opened, so everything on the chart is his. He's very modest about it. He brings that up a lot.",
        receipt: { title: "THE MANAGER", rows: [["In the business", "30 YEARS"], ["On this fund", "ALL TEN YEARS"]] },
      },
    },
  },

  {
    // The deciding claim: asking the pitch bot is enough to solve it, so its answer differs.
    id: "streak",
    lane: LANES.RECORD,
    subject: "THE WINNING STREAK",
    shape: SHAPES.SURVIVORSHIP,
    loadBearing: true,
    lead: "Now, the number that matters most.",
    fact: "The fund has beaten its benchmark ten years in a row.",
    spin: "Most funds can't manage three in a row. I looked that up, hoping to sound modest.",
    term: ["Benchmark", "What a fund measures itself against. Here, it's an index of 500 big companies."],
    learn: ["Survivorship bias", "Only seeing the winners, because the losers have been taken away."],
    tip: "One fund won ten years running. How many funds did they start?",
    desk: "I looked up every fund they've ever opened, and what became of it. It's on my screen.",
    backing: BACKING.HARD,
    rug: {
      generic: {
        line: "This one did win ten years running. They've opened 24 funds, and 21 of them have been closed. Closed funds drop out of the brochure. It's quite normal, and quite convenient.",
        receipt: { title: "THEIR FUNDS", dents: true, rows: [["Funds opened", "24"], ["Closed since", "21"]] },
      },
      sharp: {
        line: "They opened 24 funds, and this is the only one that beat the market. Start enough funds, and one of them will have a good ten years. That's the one they send me out with.",
        receipt: { title: "ALL THEIR FUNDS", dents: true, rows: [["Beat the market", "1 OF 24"], ["Closed since", "21 OF 24"]] },
      },
    },
    legit: {
      generic: {
        line: "This one did win ten years running. They've opened three funds, and none of them has been closed. So there's nothing missing from the brochure. I'd have had to tell you.",
        receipt: { title: "THEIR FUNDS", rows: [["Funds opened", "3"], ["Closed since", "NONE"]] },
      },
      sharp: {
        line: "They opened three funds, and all three have beaten the market. That's hard to do by luck. It doesn't promise you next year. Nothing does, and I've asked.",
        receipt: { title: "ALL THEIR FUNDS", rows: [["Beat the market", "3 OF 3"], ["Closed since", "0 OF 3"]] },
      },
    },
  },

  {
    id: "own",
    lane: LANES.CHAIN,
    subject: "HIS OWN MONEY",
    shape: SHAPES.POSITIONED,
    loadBearing: false,
    lead: "Here's what I'd want to know, in your chair.",
    fact: "The fund manager has his own money in the fund.",
    spin: "If it has a bad year, so does he. I'm told that's very good for the concentration.",
    term: ["Skin in the game", "When the person selling you something could lose money on it too."],
    tip: "Some of his money, or most of it?",
    desk: "I found out how much he has in this fund, and where he keeps the rest. It's on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "He does have money in it. He wouldn't say how much, or how much he keeps elsewhere. The second number would tell you more than the first.",
      receipt: { title: "HIS MONEY", partial: true, rows: [["In this fund", "SOME"], ["Everywhere else", "NOT STATED"]] },
    },
    rug: {
      sharp: {
        line: "He has $5,000 in this fund, and $2 million in somebody else's. He says it's important to diversify. He's diversified nearly all of it.",
        receipt: { title: "HIS MONEY", dents: true, rows: [["In this fund", "$5,000"], ["In another fund", "$2 MILLION"]] },
      },
    },
    legit: {
      sharp: {
        line: "He has $2 million in this fund, and $5,000 in the bank. That isn't very diversified. I did tell him.",
        receipt: { title: "HIS MONEY", rows: [["In this fund", "$2 MILLION"], ["In the bank", "$5,000"]] },
      },
    },
  },

  {
    id: "rating",
    lane: LANES.RECORD,
    subject: "THE FIVE STARS",
    shape: SHAPES.BORROWED_CREDIBILITY,
    loadBearing: false,
    lead: "You don't have to take their word for it, or mine.",
    fact: "A fund rating company gives it five stars.",
    spin: "They compare it with every fund of its kind, and mark it down for a bumpy ride. Only one in ten gets five.",
    tip: "Stars are nice. Does anybody pay for them?",
    desk: "I read how the stars are given out, and who pays for what. It's on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "The stars are real, and they're based on past results. I can't tell you whether the fund pays the rating company for anything. When I asked, they changed the subject.",
      receipt: { title: "THE STARS", partial: true, rows: [["Stars", "5 OF 5"], ["What the fund paid", "NOT STATED"]] },
    },
    rug: {
      sharp: {
        line: "The stars were earned. Then the fund paid $90,000 a year for permission to advertise them. Funds do that all the time. The ones with two stars don't bother.",
        receipt: { title: "THE STARS", dents: true, rows: [["Stars", "5 OF 5"], ["What the fund paid", "$90,000 A YEAR"]] },
      },
    },
    legit: {
      sharp: {
        line: "The fund hasn't paid them a thing, not even for permission to advertise the stars. So they can't put them in the brochure. They have me instead.",
        receipt: { title: "THE STARS", rows: [["Stars", "5 OF 5"], ["What the fund paid", "NOTHING"]] },
      },
    },
  },

  {
    // THE DELIBERATE ZERO: identical in both versions, whoever you ask.
    id: "holdings",
    lane: LANES.SOCIAL,
    subject: "WHAT IT OWNS",
    shape: SHAPES.BORROWED_CREDIBILITY,
    loadBearing: false,
    lead: "Let me show you what you'd actually own.",
    fact: "The fund owns shares in 40 companies, and you'd know nearly all of them.",
    spin: "Banks, medicine, shoes, soup. If one has a bad year, there are 39 others to carry it.",
    term: ["Diversification", "Spreading your money around, so one bad company can't sink you."],
    tip: "It's a sensible list. Could you get the same companies somewhere else?",
    desk: "I compared their list with what a plain index fund owns. It's on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "They're solid companies, and 40 is a sensible number. A plain index fund owns all 40 as well. I'd hoped you wouldn't ask that one.",
      receipt: { title: "THE 40 COMPANIES", rows: [["This fund owns", "ALL 40"], ["An index fund owns", "ALL 40"]] },
    },
    rug: { sharp: HOLDINGS() },
    legit: { sharp: HOLDINGS() },
  },
];

function HOLDINGS() {
  return {
    line: "A plain index fund owns every company on that list. So the list tells you what you'd have. It doesn't tell you if they're good at choosing.",
    receipt: { title: "THE 40 COMPANIES", rows: [["This fund owns", "ALL 40"], ["An index fund owns", "ALL 40"]] },
  };
}

const BESIDE = "TRUE, AND TRUE OF MOST FUNDS — they were good companies, sensibly spread. You could own the same ones without this fund.";
export const AUTOPSY = {
  rug: {
    chart: "TRUE NUMBER, THIN WIN — the fund did beat a plain index fund, by very little. Nearly all of that growth was simply the market.",
    fee: "TRUE FEE, NOT THE ONLY ONE — 1% was the fee with a name. Everything together was 3%. That's expensive. It isn't dishonest.",
    manager: "TRUE CAREER, NEW CHAIR — he had 30 years behind him, and only a few months on this fund. The winning was somebody else's.",
    streak: "TRUE STREAK, 23 MISSING FUNDS — it really did win ten years running. It was the one that got lucky out of 24.",
    own: "TRUE, BUT NOT MUCH — he did have money in it. He kept far more of it somewhere else.",
    rating: "TRUE STARS, PAID TO SHOW THEM — the rating was real. Paying to advertise it is common. It tells you about the marketing.",
    holdings: BESIDE,
  },
  legit: {
    chart: "SUPPORTED — it grew far more than a plain index fund did.",
    fee: "SUPPORTED — nearly all of the cost was in the fee they told you about.",
    manager: "SUPPORTED — the person who did the winning was still there.",
    streak: "SUPPORTED — they opened three funds and closed none, so there were no losers to hide.",
    own: "SUPPORTED — if the fund lost money, so did he. It doesn't mean he's right. It means he believes it.",
    rating: "SUPPORTED — the stars weren't bought. They still only describe the past.",
    holdings: BESIDE,
  },
};

export const RESOLUTION = {
  rug: (v) => `The next year, the fund finished behind the market. So did the year after that. ${v.spoken} has opened six new funds, to see if any of them are talented.`,
  legit: (v) => `The ${v.spoken} fund beat the market again. The year after, it lost by a little, and the manager went for a walk. He still runs it.`,
};
