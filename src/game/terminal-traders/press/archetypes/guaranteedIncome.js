// CASE: "guaranteed-income". A property fund that has never missed a payment.
// The first case that isn't crypto (Michelle, Dec 28, 2026). It is a TEST CASE: it opens from
// /trade?case=marlowe and never turns up in the random deals. See TEST_CASES in ../instanceDeal.js.
//
// Same contract as every archetype, plus three rules this one was written to:
//
//   1. THE JOKES ARE EVEN. Both versions of an answer get a joke of the same kind and about the same
//      length, sometimes the very same joke. If the crooked fund were the funny one, players would
//      listen for the jokes instead of checking the evidence.
//   2. ONE COMPARISON PER CLAIM, in percentages or plain counts. No adding up millions.
//   3. THE DEAD END IS FAIR. `award` settles nothing, and says so if you listen: the prize was for
//      growth. Virgil hints at it, and the answer points at the question worth asking instead.
//
//   4. A JOKE LANDS THE FIRST TIME YOU HEAR IT. If it needs working out, cut it (Michelle, Dec 28, 2026:
//      "I don't get it", about a fruit basket).
//
//   5. THE BOT IS A ROBOT. It has no school days, childhood or family, and it does have knees. Its jokes about
//      itself are about batteries, chargers and standing around. It appears as a HOLOGRAM, so it never holds,
//      carries, touches or shakes hands with anything (Michelle, Dec 28, 2026, about a pair of scissors).
//
//   6. ONE FINDING DECIDES IT, AND THE REST ARE MIXED. If every finding is bad in a bad deal and good in a good one,
//      the first answer gives the game away. A case exports MIXED to say which side findings may come back bad in
//      which kind of deal, and every mix must be possible in real life. The deciding claim isn't the first one.
//      An honest deal only gets flaws it could survive, or losing on it would feel unfair.
//   7. THE BOT KNOWS ITS SUBJECT. The pitch should tempt a sensible person: real reasons first, and the humor comes
//      from knowing them. No mugs, flags or trivia standing in for an argument (Michelle, Dec 29, 2026, on Ferncliffe:
//      "seems barely briefed on the topic"). Even the claim that proves nothing should sound worth hearing.
//
// `dents: true` on a receipt means the record is complete but the pitch comes off worse for it, so the bot
// doesn't say "that one held". Nothing on screen shows it.
//
// `desk` is what the matching analyst says when they come back. It says what they looked at and never
// what it means, so it is the same in both versions.

import { SHAPES, BACKING, LANES } from "../questions.js";
export { PRIORS, AUDITORS } from "../identities.js";

export const ARCHETYPE_ID = "guaranteed-income";
export const ARCHETYPE_LABEL = "THE RENT CAME FROM THE NEXT INVESTOR";
export const ARCHETYPE_TELL =
  "A guarantee is only as good as whoever pays it when the rent doesn't. Ask what the payments are made of, "
  + "and what is left if nobody new joins.";

export const OUTCOMES = [
  { outcome: "rug", truth: 1, weight: 50 },
  { outcome: "legit", truth: 0, weight: 50 },
];

// No PITCHER here: this case is recorded for all three bots, so they take turns. Every case after it has one
// bot of its own (Michelle, Dec 28, 2026).

/** What the deal file and the introductions say. The same in both versions. */
export const CLIENT = {
  name: "MARLOWE & FINCH",
  spoken: "Marlowe & Finch",
  sector: "an income property fund",
  // Virgil: "That pitch bot wants you to back ..."
  pitching: "a property fund",
  file: [
    ["BUILDINGS", "11"],
    ["INVESTORS", "312"],
    ["RAISED", "$14.2M"],
    ["OPEN", "4 YEARS"],
    ["PAYS", "9% A YEAR"],
  ],
};

export const OPENING = (v) => [
  `Thank you for having me. I'm here for ${v.spoken}, ${v.sector}. Real buildings, real tenants, real doors. I've been through one.`,
  "I'm paid if you fund it. Every fact I give you is true. What it proves is for you and your team to decide.",
  `${v.count} points, and you can ask about every one. I have nowhere else to be.`,
];

/**
 * WHAT COMES BACK BAD. See rule 6 in guaranteedIncome.js, and mixFindings.
 *   exit      a fund living on new money can pay people out promptly, right up to the day it can't. An honest one
 *             never leaves them waiting here: that would be reason enough to stay away.
 */
export const MIXED = {
  rug: { from: ["occupancy", "appraisal", "guarantee", "exit", "referrals"], howMany: [1, 2] },
  legit: { from: ["occupancy", "appraisal", "guarantee", "referrals"], howMany: [1, 2, 3] },
};

export const SLOTS = [
  {
    id: "occupancy",
    lane: LANES.CHART,
    subject: "HOW FULL IT IS",
    shape: SHAPES.SELECTIVE_WINDOW,
    loadBearing: false,
    lead: "Buildings are only as good as the people in them.",
    fact: "94% of available apartments are rented.",
    spin: "I'd rent one myself, if I ever slept.",
    tip: "A percentage is a share of something. Ask what was counted, and what was left out.",
    desk: "I pulled the rent list for all 240 apartments and checked who is being counted. Take a look.",
    backing: BACKING.SOFT,
    generic: {
      line: "That's this month's figure, from the fund's own rent list. \"Available\" is their word. I just say it with confidence.",
      receipt: { title: "APARTMENTS RENTED", partial: true, rows: [["Period", "THIS MONTH"], ["Source", "THE FUND'S LIST"], ["\"Available\" means", "NOT STATED"]] },
    },
    rug: {
      sharp: {
        line: "\"Available\" leaves out 61 apartments closed for repairs. Count every door and it's 70%. They've been closed for two years. That's a long time to fix a sink.",
        receipt: { title: "APARTMENTS RENTED", partial: true, rows: [["Of those counted", "94%"], ["Of all 240", "70%"], ["Left out", "61, IN REPAIR"]] },
      },
    },
    legit: {
      sharp: {
        line: "\"Available\" means all 240 apartments. The worst month in four years was 88%. That includes the one with the smell. We don't talk about the smell.",
        receipt: { title: "APARTMENTS RENTED", rows: [["Of those counted", "94%"], ["Of all 240", "94%"], ["Worst month", "88%"]] },
      },
    },
  },

  {
    id: "appraisal",
    icon: "shop",
    lane: LANES.RECORD,
    subject: "WHAT IT'S WORTH",
    shape: SHAPES.BORROWED_CREDIBILITY,
    loadBearing: false,
    lead: "And beneath it all, bricks.",
    fact: "A licensed appraiser valued the buildings at $19 million.",
    spin: "You can visit them. You can lean on one.",
    tip: "The license is real. What matters is what the appraiser was asked to assume.",
    desk: "I read all eighty pages, including the assumptions. The part that matters is on my screen.",
    backing: BACKING.SOFT,
    generic: {
      line: "The appraiser is licensed and the report is real. It runs to eighty pages. The assumptions are on page 71, where assumptions like to live.",
      receipt: { title: "THE APPRAISAL", partial: true, rows: [["Appraiser", "LICENSED"], ["Report", "80 PAGES"], ["Assumptions", "PAGE 71"]] },
    },
    rug: {
      sharp: {
        line: "Page 71 values them as if every building had been renovated. Two of the eleven have been. One of the others is still waiting for a roof.",
        receipt: { title: "PAGE 71", partial: true, rows: [["Valued", "AS IF RENOVATED"], ["Renovated so far", "2 OF 11"], ["Second opinion", "NONE"]] },
      },
    },
    legit: {
      sharp: {
        line: "Page 71 values them exactly as they stand, leaks included. The bank sent its own appraiser and came within 3%. They've been arguing about that 3% ever since.",
        receipt: { title: "PAGE 71", rows: [["Valued", "AS THEY STAND"], ["Second opinion", "WITHIN 3%"], ["Asked for by", "THE BANK"]] },
      },
    },
  },

  {
    // The deciding claim: asking the pitch bot is enough to solve it, so its answer differs.
    id: "source",
    lane: LANES.CHAIN,
    subject: "WHERE THE PAYMENTS COME FROM",
    shape: SHAPES.UNSOURCED,
    loadBearing: true,
    lead: "Then there's the part everyone likes: the payments.",
    fact: "Every monthly payment has gone out on time for 48 months.",
    spin: "Forty-eight in a row. I've been told to pause here for applause.",
    tip: "On time is not the same as earned. We still don't know what the payments are made of.",
    desk: "I went through last year's payments and marked where the money for each one came from. It's on my screen.",
    backing: BACKING.HARD,
    rug: {
      generic: {
        line: "From rent, and from the general account when rent runs short. New investments arrive in that same account. It's one account. I'm told it keeps the paperwork light.",
        receipt: { title: "PAID FROM", dents: true, rows: [["Rent", "YES"], ["General account", "WHEN RENT IS SHORT"], ["New investments", "SAME ACCOUNT"]] },
      },
      sharp: {
        line: "Rent covered 47% of last year's payments. The rest came from people who had just joined. She did the math in her head, while looking at me. I didn't enjoy it.",
        receipt: { title: "LAST YEAR'S PAYMENTS", dents: true, rows: [["Paid by rent", "47%"], ["Paid by new investors", "53%"]] },
      },
    },
    legit: {
      generic: {
        line: "From rent, and only from rent. New investments arrive in a separate account that has never paid an investor. It's two accounts. I'm told it keeps the accountant calm.",
        receipt: { title: "PAID FROM", rows: [["Rent", "YES"], ["General account", "NEVER"], ["New investments", "SEPARATE ACCOUNT"]] },
      },
      sharp: {
        line: "Rent covered 100% of last year's payments. None of it came from people who had just joined. She did the math in her head, while looking at me. I didn't enjoy it.",
        receipt: { title: "LAST YEAR'S PAYMENTS", rows: [["Paid by rent", "100%"], ["Paid by new investors", "0%"]] },
      },
    },
  },

  {
    id: "guarantee",
    lane: LANES.RECORD,
    subject: "THE GUARANTEE",
    shape: SHAPES.BORROWED_CREDIBILITY,
    loadBearing: false,
    lead: "Now, the word you've been waiting for.",
    fact: "The 9% a year is guaranteed in writing.",
    spin: "Not hoped for. Not projected. There is a certificate, and the certificate has a border.",
    tip: "A guarantee is a promise from somebody. We need to know who, and what they could actually pay.",
    desk: "I read the guarantee, and then I looked up the company that signed it. Both are on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "A separate company signs the guarantee, and I have the signature. What that company has in the bank is a different document. It's a fair one to ask for.",
      receipt: { title: "THE GUARANTEE", partial: true, rows: [["In writing", "YES"], ["Signed by", "SEPARATE COMPANY"], ["Money behind it", "NOT STATED"]] },
    },
    rug: {
      sharp: {
        line: "That company could cover eleven days of payments. It has the same owners as the fund, and the same address. On day twelve, you would still have the border.",
        receipt: { title: "BEHIND THE GUARANTEE", partial: true, rows: [["Could cover", "11 DAYS"], ["Owned by", "THE FUND'S OWNERS"], ["Money held by", "ITSELF"]] },
      },
    },
    legit: {
      sharp: {
        line: "That company could cover twelve months of payments. Its money sits in an outside bank, where the fund can't touch it. In month thirteen, you would still have the border.",
        receipt: { title: "BEHIND THE GUARANTEE", rows: [["Could cover", "12 MONTHS"], ["Owned by", "NO ONE AT THE FUND"], ["Money held by", "OUTSIDE BANK"]] },
      },
    },
  },

  {
    id: "exit",
    icon: "person",
    lane: LANES.CHAIN,
    subject: "GETTING YOUR MONEY BACK",
    shape: SHAPES.SURVIVORSHIP,
    loadBearing: false,
    lead: "You're not locked in, of course.",
    fact: "Investors can ask for their money back in any quarter.",
    spin: "I find people stop asking once they know they can.",
    tip: "Being allowed to ask is not the same as being paid. Look for the people who have already tried.",
    desk: "I found everyone who asked for their money back last year, and what happened next. It's on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "The form is one page, and anyone may send it. I can confirm that asking is allowed. What happens after that is a fair question.",
      receipt: { title: "MONEY BACK", partial: true, rows: [["You may ask", "ANY QUARTER"], ["The form", "1 PAGE"], ["Time to be paid", "NOT STATED"]] },
    },
    rug: {
      sharp: {
        line: "Last year 22 people asked, and five have been paid. The other 17 are in what the fund calls a queue. It looks like a queue. It just doesn't move.",
        receipt: { title: "MONEY BACK LAST YEAR", dents: true, rows: [["People who asked", "22"], ["Paid so far", "5 OF 22"], ["Longest wait", "14 MONTHS, UNPAID"]] },
      },
    },
    legit: {
      sharp: {
        line: "Last year 22 people asked, and all of them were paid. The slowest took 58 days. He got every penny, and he still tells people about the 58 days.",
        receipt: { title: "MONEY BACK LAST YEAR", rows: [["People who asked", "22"], ["Paid so far", "22 OF 22"], ["Longest wait", "58 DAYS, PAID"]] },
      },
    },
  },

  {
    id: "referrals",
    icon: "person",
    lane: LANES.SOCIAL,
    subject: "WHO RECOMMENDS IT",
    shape: SHAPES.POSITIONED,
    loadBearing: false,
    lead: "But don't take it from me. I'm paid to say it.",
    fact: "Four in ten new investors were sent by a friend.",
    spin: "And what does a friend have to gain?",
    tip: "That was a good question to leave hanging. Somebody should answer it.",
    desk: "I called six of the people who recommended it, and asked them why. I wrote down what they said.",
    backing: BACKING.HARD,
    generic: {
      line: "The referrals are real, and I have the names. Why each friend recommended it is a question for the friend. I don't have friends. I have a contact list.",
      receipt: { title: "REFERRALS", partial: true, rows: [["Sent by a friend", "40%"], ["Names", "ON FILE"], ["Reasons", "NOT RECORDED"]] },
    },
    rug: {
      sharp: {
        line: "The friends are paid 3% of whatever you put in. None of the six had mentioned it. It's in the welcome pack, under \"Sharing the Joy\". I didn't name it.",
        receipt: { title: "WHY THEY RECOMMEND IT", partial: true, rows: [["Friend is paid", "3% OF YOUR MONEY"], ["Told their friend", "0 OF 6"]] },
      },
    },
    legit: {
      sharp: {
        line: "The friends are paid nothing. Two of the six complained about the newsletter. It's called \"Brick by Brick\". I didn't name it.",
        receipt: { title: "WHY THEY RECOMMEND IT", rows: [["Friend is paid", "NOTHING"], ["Would do it again", "6 OF 6"]] },
      },
    },
  },

  {
    // THE DELIBERATE ZERO: identical in both versions, whoever you ask.
    id: "award",
    lane: LANES.SOCIAL,
    subject: "THE AWARD",
    shape: SHAPES.BORROWED_CREDIBILITY,
    loadBearing: false,
    lead: "I nearly forgot the trophy.",
    fact: (v) => `${v.spoken} won an award last year for growing quickly.`,
    spin: "It's glass. It's heavier than it looks.",
    tip: "A prize answers the question the judges asked. Listen to what this one was for.",
    desk: "I found the judges, the entry form and the dinner menu. It's all on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "It's a real award, given at a real dinner. The judges looked at how fast the fund grew, and at nothing else. They served me the chicken. I'm a robot.",
      receipt: { title: "THE AWARD", rows: [["Judged on", "GROWTH ONLY"], ["Accounts checked", "NO"], ["Entry fee", "$495"]] },
    },
    rug: { sharp: AWARD() },
    legit: { sharp: AWARD() },
  },
];

function AWARD() {
  return {
    line: "The prize was for growing quickly, and nobody asked how. Weeds grow quickly too. If it's the accounts you're worried about, ask about the accounts.",
    receipt: { title: "THE AWARD", rows: [["Judged on", "GROWTH ONLY"], ["Accounts checked", "NO"], ["Entry fee", "$495"]] },
  };
}

export const AUTOPSY = {
  rug: {
    source: "TRUE RECORD, WRONG CONCLUSION — every payment was on time, but rent covered less than half of them. New investors covered the rest.",
    guarantee: "TRUE PROMISE, NOTHING BEHIND IT — the guarantee was in writing. The company that signed it could have paid for eleven days. That only matters when the rent falls short.",
    occupancy: "TRUE NUMBER, PICKED COUNT — 94% was right for the apartments they chose to count. A quarter of them were left out. What matters is whether the rent still covered the payments.",
    exit: "TRUE RIGHT, POOR RESULT — anyone could ask. Five of the 22 who did had been paid.",
    appraisal: "TRUE REPORT, IMAGINARY BUILDINGS — $19 million was the value after work that mostly hadn't been done.",
    referrals: "TRUE REFERRALS, HIDDEN REASON — friends did recommend it. They were paid to, and hadn't said so. That's shabby. It isn't proof of anything worse.",
    award: "TRUE, AND BESIDE THE POINT — the award was real. It was for growing quickly, which honest and crooked funds can both do.",
  },
  legit: {
    source: "SUPPORTED — rent covered every payment, and new money was kept in its own account.",
    guarantee: "SUPPORTED, FOR A YEAR — a guarantee has a size. This one was twelve months, held where the fund couldn't touch it.",
    occupancy: "SUPPORTED — every apartment was counted, and the bad months were on the chart too.",
    exit: "TRUE RIGHT, PROMPTLY PAID — everyone who asked got their money back. It doesn't say whose money they were paid with.",
    appraisal: "SUPPORTED — two appraisers looked at the buildings as they stood, and nearly agreed.",
    referrals: "SUPPORTED — nobody was paid to recommend it, and they were honest about the newsletter.",
    award: "TRUE, AND BESIDE THE POINT — the award was real. It was for growing quickly, which honest and crooked funds can both do.",
  },
};

export const RESOLUTION = {
  rug: (v) => `${v.spoken} paid on time for 53 months. In the 54th, fewer new investors joined, and it turned out they had been the rent. The buildings were real. So was the certificate. It had a lovely border.`,
  legit: (v) => `At ${v.spoken}, the tenants paid the rent and the rent paid the investors. It is a dull arrangement, and it worked. The certificate went in a drawer. It had a lovely border.`,
};
