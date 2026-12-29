// CASE: "missing-owners". A dog-washing franchise with twenty happy owners in its brochure.
// Open it from /trade?case=thistle. Written to the rules at the top of guaranteedIncome.js.

import { SHAPES, BACKING, LANES } from "../questions.js";
export { PRIORS, AUDITORS } from "../identities.js";

export const ARCHETYPE_ID = "missing-owners";
export const ARCHETYPE_LABEL = "THE ONES WHO CLOSED AREN'T IN THE BROCHURE";
export const ARCHETYPE_TELL = "Anyone can show you the people it worked for. Ask how many started, and what happened to the rest.";

export const OUTCOMES = [
  { outcome: "rug", truth: 1, weight: 55 },
  { outcome: "legit", truth: 0, weight: 45 },
];

/** The bot that pitches it, and the only one recorded for it: the monitor-headed one. See castPitcher in ../pitchers.js. */
export const PITCHER = "v2";

export const CLIENT = {
  name: "THISTLE & WAG",
  spoken: "Thistle & Wag",
  sector: "a dog-washing franchise",
  pitching: "a dog-washing franchise",
  file: [
    ["OPENED", "60 SHOPS"],
    ["TOWNS", "48"],
    ["RAISING", "$3M"],
    ["RUNNING", "6 YEARS"],
    ["TO JOIN", "$70,000"],
  ],
};

export const OPENING = (v) => [
  `Thank you for having me. I'm here for ${v.spoken}, ${v.sector}. They wash dogs, and they'd like to wash a great many more. I've met one of the dogs.`,
  "I'm paid if you fund it. Every fact I give you is true. What it proves is for you and your team to decide.",
  `${v.count} points, and you can ask about every one. I have nowhere else to be.`,
];

/**
 * WHAT COMES BACK BAD. `owners` always tells the truth about the deal. Everything else is a side finding: its bad
 * version is the one written under `rug` and its good one is under `legit`, and either can turn up in either kind
 * of deal, as long as it could really be so (Michelle, Dec 28, 2026: "so it's too easy now?"). See mixFindings.
 *
 *   bank      takes the owner's house either way. Harsh, and it says nothing about the business.
 *   area      a good company can have a mean contract, and a bad one can have a generous one.
 *   income, busiest, openings
 *             can look healthy in a bad deal, because the closed shops aren't in them. In a good deal they never
 *             look bad: 54 owners in 60 couldn't be making a living.
 */
export const MIXED = {
  rug: { always: ["bank"], from: ["income", "busiest", "openings", "area"], howMany: [0, 1] },
  legit: { always: ["bank"], from: ["area"], howMany: [0, 1, 1, 1, 1] },
};

export const SLOTS = [
  {
    id: "income",
    lane: LANES.CHAIN,
    subject: "WHERE THE MONEY COMES FROM",
    shape: SHAPES.UNSOURCED,
    loadBearing: false,
    lead: "Now, the part with the money in it.",
    fact: "The company has made a profit every year.",
    spin: "Six years, six profits. I like it when numbers match.",
    tip: "It could make that money from washing dogs, or from selling shops. Which is it?",
    desk: "I split last year's income into two piles: joining fees, and washing dogs. It's on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "It earns money two ways: a fee when somebody joins, and a share of every wash. I have the total. Nobody has split it for me, and I didn't like to ask twice.",
      receipt: { title: "THE INCOME", partial: true, rows: [["Joining fees", "COUNTED"], ["Share of each wash", "COUNTED"], ["How it splits", "NOT STATED"]] },
    },
    rug: {
      sharp: {
        line: "Eighty percent of its money comes from people joining. It's a dog-washing company that mostly sells dog-washing companies.",
        receipt: { title: "WHERE IT COMES FROM", dents: true, rows: [["People joining", "80%"], ["Washing dogs", "20%"]] },
      },
    },
    legit: {
      sharp: {
        line: "Ten percent of its money comes from people joining. It's a dog-washing company that mostly washes dogs. I checked, because it seemed too easy.",
        receipt: { title: "WHERE IT COMES FROM", rows: [["People joining", "10%"], ["Washing dogs", "90%"]] },
      },
    },
  },

  {
    id: "busiest",
    icon: "dog",
    lane: LANES.CHART,
    subject: "HOW BUSY IT GETS",
    shape: SHAPES.SELECTIVE_WINDOW,
    loadBearing: false,
    lead: "You should see the place on a good day.",
    fact: "The busiest shop washes 40 dogs a day.",
    spin: "Forty wet dogs. I'm not allowed in the room.",
    tip: "That's the busiest one. I'd like to hear about an ordinary one.",
    desk: "I went through the appointment books for every shop that's still open, even the quiet ones. It's on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "That's the busiest shop, on a Saturday, after rain. I was asked for the best number I had, and that's the best number I had.",
      receipt: { title: "DOGS WASHED", partial: true, rows: [["Busiest shop", "40 A DAY"], ["An ordinary shop", "NOT STATED"]] },
    },
    rug: {
      sharp: {
        line: "An ordinary shop washes six dogs a day, and needs 15 to pay the rent. The staff know all of the dogs by name. They have the time.",
        receipt: { title: "AN ORDINARY SHOP", dents: true, rows: [["Dogs washed", "6 A DAY"], ["Needed for the rent", "15 A DAY"], ["Shops counted", "ONLY OPEN ONES"]] },
      },
    },
    legit: {
      sharp: {
        line: "An ordinary shop washes 22 dogs a day, and needs 15 to pay the rent. The staff know all of the dogs by name. The owners, not so much.",
        receipt: { title: "AN ORDINARY SHOP", rows: [["Dogs washed", "22 A DAY"], ["Needed for the rent", "15 A DAY"], ["Shops counted", "ONLY OPEN ONES"]] },
      },
    },
  },

  {
    id: "openings",
    icon: "shop",
    lane: LANES.CHART,
    subject: "NEW SHOPS",
    shape: SHAPES.SELECTIVE_WINDOW,
    loadBearing: false,
    lead: "And it's growing.",
    fact: "It opened 18 new shops last year.",
    spin: "Eighteen ribbon cuttings. Once, they handed me the scissors. I'm a hologram. The scissors hit the floor.",
    tip: "Shops open, and shops close. We've only heard about one of those.",
    desk: "I counted the doors that opened last year, and the doors that shut. It's on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "Eighteen opened, and I have the photographs. I was asked to talk about openings. If you'd like to talk about closings, that's a different photographer.",
      receipt: { title: "LAST YEAR", partial: true, rows: [["Shops opened", "18"], ["Shops closed", "NOT STATED"]] },
    },
    rug: {
      sharp: {
        line: "Eighteen opened, and 15 closed. So it's bigger by three. That's a lot of ribbon for three shops.",
        receipt: { title: "LAST YEAR", dents: true, rows: [["Shops opened", "18"], ["Shops closed", "15"]] },
      },
    },
    legit: {
      sharp: {
        line: "Eighteen opened, and one closed. So it's bigger by 17. That's a lot of ribbon, and they've kept all of it.",
        receipt: { title: "LAST YEAR", rows: [["Shops opened", "18"], ["Shops closed", "1"]] },
      },
    },
  },

  {
    // The deciding claim: asking the pitch bot is enough to solve it, so its answer differs.
    id: "owners",
    icon: "shop",
    lane: LANES.SOCIAL,
    subject: "THE HAPPY OWNERS",
    shape: SHAPES.SURVIVORSHIP,
    loadBearing: true,
    lead: "Let me introduce some very happy people.",
    fact: "The 20 shop owners in the brochure earn $90,000 a year on average.",
    spin: "They're all smiling. One of them is holding a poodle.",
    tip: "Twenty people in a brochure. Who chose them?",
    desk: "I called every owner they've ever had, not only the ones in the brochure. It's on my screen.",
    backing: BACKING.HARD,
    rug: {
      generic: {
        line: "They chose their best 20. Sixty shops have opened, and 26 have closed. The closed ones aren't in the brochure. It's hard to smile in front of a closed shop.",
        receipt: { title: "THE OWNERS", dents: true, rows: [["In the brochure", "THE BEST 20"], ["Shops opened", "60"], ["Shops closed", "26"]] },
      },
      sharp: {
        line: "Of all 60 owners, 22 make a living from it. The rest are losing money, or have closed. One of them kept the poodle.",
        receipt: { title: "ALL 60 OWNERS", dents: true, rows: [["Make a living", "22 OF 60"], ["Shops closed", "26"]] },
      },
    },
    legit: {
      generic: {
        line: "They chose 20 at random. Sixty shops have opened, and three have closed. The closed ones have a page of their own at the back. Nobody's smiling on that page.",
        receipt: { title: "THE OWNERS", rows: [["In the brochure", "20 AT RANDOM"], ["Shops opened", "60"], ["Shops closed", "3"]] },
      },
      sharp: {
        line: "Of all 60 owners, 54 make a living from it. The rest are losing money, or have closed. One of them kept the poodle.",
        receipt: { title: "ALL 60 OWNERS", rows: [["Make a living", "54 OF 60"], ["Shops closed", "3"]] },
      },
    },
  },

  {
    id: "area",
    icon: "shop",
    lane: LANES.RECORD,
    subject: "THE PROTECTED AREA",
    shape: SHAPES.BORROWED_CREDIBILITY,
    loadBearing: false,
    lead: "Every owner is looked after, too.",
    fact: "Each owner gets a protected area, where no other Thistle & Wag may open.",
    spin: "It's in the contract. It's in bold.",
    tip: "Protected is a comforting word. How big is the area?",
    desk: "I read the contract they give every owner, and then I got out a map. It's on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "It's in the contract, exactly as I said. The size of the area is further down, and that part isn't in bold.",
      receipt: { title: "THE PROTECTED AREA", partial: true, rows: [["In the contract", "YES"], ["How big it is", "NOT STATED"]] },
    },
    rug: {
      sharp: {
        line: "The protected area is two streets wide. One owner can see the next Thistle & Wag from his window. They wave.",
        receipt: { title: "THE PROTECTED AREA", dents: true, gap: 0.08, rows: [["How big it is", "TWO STREETS"], ["Nearest other shop", "ACROSS THE ROAD"]] },
      },
    },
    legit: {
      sharp: {
        line: "The protected area is ten miles wide. No owner has ever seen another Thistle & Wag from his window. They send cards.",
        receipt: { title: "THE PROTECTED AREA", gap: 1, rows: [["How big it is", "TEN MILES"], ["Nearest other shop", "14 MILES AWAY"]] },
      },
    },
  },

  {
    id: "bank",
    lane: LANES.RECORD,
    subject: "THE BANK",
    shape: SHAPES.BORROWED_CREDIBILITY,
    loadBearing: false,
    lead: "And you needn't take my word for it. Ask a bank.",
    fact: "A well-known bank lends money to people who want to join.",
    spin: "Banks are careful. That's the whole idea of a bank.",
    tip: "Banks lend for their own reasons. What does this one get if a shop fails?",
    desk: "I read the bank's side of the agreement, including what happens when a shop closes. It's on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "The bank is real, and so are the loans. I've seen the letter. What the bank gets if things go wrong is in a second letter, and I've only seen the envelope.",
      receipt: { title: "THE BANK", partial: true, rows: [["Lends to new owners", "YES"], ["If a shop fails", "NOT STATED"]] },
    },
    rug: {
      sharp: {
        line: "It lends because every owner puts up their house. If the shop fails, the bank gets the house. It sends each new owner a very nice pen.",
        receipt: { title: "IF A SHOP FAILS", dents: true, rows: [["Who loses", "THE OWNER"], ["What they lose", "THEIR HOUSE"]] },
      },
    },
    legit: {
      sharp: {
        line: "It lends because it went through five years of accounts first. If the shop fails, the bank takes the loss. It sends each new owner a very nice pen.",
        receipt: { title: "IF A SHOP FAILS", rows: [["Who loses", "THE BANK"], ["Accounts it checked", "5 YEARS"]] },
      },
    },
  },

  {
    // THE DELIBERATE ZERO: identical in both versions, whoever you ask.
    id: "dog",
    lane: LANES.SOCIAL,
    subject: "THE FAMOUS DOG",
    shape: SHAPES.BORROWED_CREDIBILITY,
    loadBearing: false,
    lead: "I've been saving this one.",
    fact: "A dog with two million followers had his bath there.",
    spin: "Two million. I don't get followers. I get updates.",
    tip: "That tells us one dog got clean. Listen for anything it says about the owners.",
    desk: "I found the dog, his manager and the towel. It's all on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "He's a real dog, and it was a real bath. He was paid in biscuits. He hasn't seen the accounts. I asked him, and he looked at me for quite a long time.",
      receipt: { title: "THE FAMOUS DOG", rows: [["Had a bath", "YES"], ["Has seen the accounts", "NO"]] },
    },
    rug: {
      sharp: {
        line: "He enjoyed the bath, so now you know about the bath. If it's the shops you're worried about, ask about the shops.",
        receipt: { title: "THE FAMOUS DOG", rows: [["Had a bath", "YES"], ["Has seen the accounts", "NO"]] },
      },
    },
    legit: {
      sharp: {
        line: "He enjoyed the bath, so now you know about the bath. If it's the shops you're worried about, ask about the shops.",
        receipt: { title: "THE FAMOUS DOG", rows: [["Had a bath", "YES"], ["Has seen the accounts", "NO"]] },
      },
    },
  },
];

export const AUTOPSY = {
  rug: {
    owners: "TRUE FOR TWENTY, SILENT ABOUT FORTY — the owners in the brochure did well. They were the best 20 of 60, and 26 had closed.",
    openings: "TRUE COUNT, HALF THE STORY — 18 shops opened. Fifteen closed in the same year.",
    income: "TRUE PROFIT, WRONG BUSINESS — it made its money by selling shops, not by washing dogs. That stops when people stop joining.",
    busiest: "TRUE SHOP, PICKED SHOP — one shop was that busy. An ordinary one couldn't pay its rent.",
    area: "TRUE PROMISE, TINY SIZE — the area was two streets wide. That's a mean contract. It isn't proof of a bad business.",
    bank: "TRUE LOANS, SAFE FOR THE BANK — it had the owners' houses, so it had no reason to care how the shops did.",
    dog: "TRUE, AND BESIDE THE POINT — he did have a bath. A dog can get clean at a good business or a bad one.",
  },
  legit: {
    owners: "SUPPORTED — the 20 were chosen at random, and most of the others were doing fine too.",
    openings: "TRUE FOR LAST YEAR — 18 shops opened, and only one closed. It doesn't say how many had closed before that.",
    income: "SUPPORTED — nearly all of its money came from washing dogs.",
    busiest: "TRUE OF THE OPEN ONES — an ordinary shop that was still open could pay its rent. The closed ones weren't counted.",
    area: "SUPPORTED — the area was big enough to mean something. It couldn't tell you whether the shops made money.",
    bank: "SUPPORTED — the bank checked the accounts and took the risk itself.",
    dog: "TRUE, AND BESIDE THE POINT — he did have a bath. A dog can get clean at a good business or a bad one.",
  },
};

export const RESOLUTION = {
  rug: (v) => `${v.spoken} opened twelve more shops, and closed fourteen. The brochure is still beautiful. There are nineteen people in it now, and the poodle.`,
  legit: (v) => `${v.spoken} opened twelve more shops, and eleven of them are doing well. There's a new brochure. The poodle got the cover.`,
};
