// CASE: "uninspected-kitchen". A restaurant chain with an A on every door.
// For the Main Street topic (Dec 28, 2026). Open it from /trade?case=pickering.
// Written to the rules at the top of guaranteedIncome.js.

import { SHAPES, BACKING, LANES } from "../questions.js";
export { PRIORS, AUDITORS } from "../identities.js";

export const ARCHETYPE_ID = "uninspected-kitchen";
export const ARCHETYPE_LABEL = "THE INSPECTOR NEVER SAW THE KITCHEN";
export const ARCHETYPE_TELL =
  "A good grade only covers what was looked at. Ask what was on the inspector's list, and what wasn't.";

export const OUTCOMES = [
  { outcome: "rug", truth: 1, weight: 50 },
  { outcome: "legit", truth: 0, weight: 50 },
];

/** The bot that pitches it, and the only one recorded for it: the one with the hair. See castPitcher in ../pitchers.js. */
export const PITCHER = "v3";

export const CLIENT = {
  name: "PICKERING & PLUM",
  spoken: "Pickering & Plum",
  sector: "a restaurant chain",
  pitching: "a restaurant chain",
  file: [
    ["LOCATIONS", "14"],
    ["STAFF", "390"],
    ["RAISING", "$6M"],
    ["OPEN", "7 YEARS"],
    ["SALES", "$21M A YEAR"],
  ],
};

export const OPENING = (v) => [
  `Thank you for having me. I'm here for ${v.spoken}, ${v.sector}. Fourteen restaurants, one menu, and a great deal of soup.`,
  "I'm paid if you fund it. Every fact I give you is true. What it proves is for you and your team to decide.",
  `${v.count} points, and you can ask about every one. I have nowhere else to be.`,
];

/**
 * WHAT COMES BACK BAD. See rule 6 in guaranteedIncome.js, and mixFindings.
 *   sales, costs   can look healthy while the kitchen fails its inspections. In a good deal they never look bad:
 *                  a chain that loses money after the rent is a bad deal whatever the inspector says.
 */
export const MIXED = {
  rug: { from: ["saturday", "sales", "costs", "founders", "reviews"], howMany: [1, 2] },
  legit: { from: ["saturday", "founders", "reviews"], howMany: [1, 2, 3] },
};

export const SLOTS = [
  {
    id: "saturday",
    icon: "table",
    lane: LANES.CHART,
    subject: "HOW BUSY IT IS",
    shape: SHAPES.SELECTIVE_WINDOW,
    loadBearing: false,
    lead: "Try getting a table. I did.",
    fact: "Last Saturday night, every table was taken.",
    spin: "I had to stand. I always stand, but this time I noticed.",
    tip: "Saturday is one night. There are six others, and the rent is due for all of them.",
    desk: "I counted the full tables on every night of the week. The quiet ones are on my screen too.",
    backing: BACKING.HARD,
    generic: {
      line: "That was Saturday, and Saturday went very well. I was asked to talk about Saturday. I'm aware of the other days.",
      receipt: { title: "TABLES TAKEN", partial: true, rows: [["Saturday", "ALL OF THEM"], ["Other nights", "NOT STATED"]] },
    },
    rug: {
      sharp: {
        line: "On a Tuesday, two tables in ten are taken. I was at one of them. I don't eat. I just didn't want them to feel bad.",
        receipt: { title: "TABLES TAKEN", dents: true, rows: [["Saturday", "10 IN 10"], ["Tuesday", "2 IN 10"]] },
      },
    },
    legit: {
      sharp: {
        line: "On a Tuesday, eight tables in ten are taken. I was at one of them. I don't eat. I just wanted to feel included.",
        receipt: { title: "TABLES TAKEN", rows: [["Saturday", "10 IN 10"], ["Tuesday", "8 IN 10"]] },
      },
    },
  },

  {
    id: "sales",
    icon: "shop",
    lane: LANES.CHART,
    subject: "SALES ARE UP",
    shape: SHAPES.SELECTIVE_WINDOW,
    loadBearing: false,
    lead: "Now, a number that goes up.",
    fact: "Sales across the chain are up 22% on last year.",
    spin: "Up 22%. My battery only ever goes down.",
    tip: "A total can grow because there's more in it. Are these the same restaurants as last year?",
    desk: "I put every restaurant's sales next to its own sales from last year. It's on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "That's all the restaurants added together, this year against last year. I was given one number, so I brought one number. I could have carried more.",
      receipt: { title: "SALES", partial: true, rows: [["Compared with", "LAST YEAR"], ["Counted", "ALL TOGETHER"], ["New restaurants", "NOT STATED"]] },
    },
    rug: {
      sharp: {
        line: "Five of the restaurants opened this year. In the nine that were already open, sales fell 6%. It's like getting taller by standing on a chair.",
        receipt: { title: "SALES THIS YEAR", dents: true, rows: [["Opened this year", "5 OF 14"], ["Whole chain", "UP 22%"], ["Same restaurants", "DOWN 6%"]] },
      },
    },
    legit: {
      sharp: {
        line: "None of the restaurants opened this year. The same 14 were open last year, and they sold 22% more. It's like getting taller by growing. I've read about it.",
        receipt: { title: "SALES THIS YEAR", rows: [["Opened this year", "0 OF 14"], ["Whole chain", "UP 22%"], ["Same restaurants", "UP 22%"]] },
      },
    },
  },

  {
    // The deciding claim: asking the pitch bot is enough to solve it, so its answer differs.
    id: "inspection",
    icon: "shop",
    lane: LANES.RECORD,
    subject: "THE HEALTH INSPECTION",
    shape: SHAPES.BORROWED_CREDIBILITY,
    loadBearing: true,
    lead: "Then there's the letter on the door.",
    fact: "All 14 restaurants have an A from the health inspector.",
    spin: "Fourteen A's. All I was ever given is a serial number.",
    tip: "An inspection only covers the rooms it visited. Where is the food cooked?",
    desk: "I pulled the inspection files, and then I went looking for the kitchen. It's all on my screen.",
    backing: BACKING.HARD,
    rug: {
      generic: {
        line: "The inspector visited all 14 restaurants. The cooking is done somewhere else, in one central kitchen, and that isn't on the list. I noticed. I was hoping to be the only one.",
        receipt: { title: "WHAT WAS INSPECTED", dents: true, rows: [["Restaurants", "14 OF 14"], ["Food is cooked in", "ONE CENTRAL KITCHEN"], ["That kitchen", "NOT ON THE LIST"]] },
      },
      sharp: {
        line: "The inspector has been to the central kitchen twice, and it failed both times. All the food leaves from there at five every morning, in a van. The van is very clean.",
        receipt: { title: "THE CENTRAL KITCHEN", dents: true, rows: [["Food cooked there", "ALL OF IT"], ["Last two visits", "FAILED BOTH"]] },
      },
    },
    legit: {
      generic: {
        line: "The inspector visited all 14 restaurants. The cooking is done somewhere else, in one central kitchen, and that's on the list too. I noticed. I was hoping somebody would ask.",
        receipt: { title: "WHAT WAS INSPECTED", rows: [["Restaurants", "14 OF 14"], ["Food is cooked in", "ONE CENTRAL KITCHEN"], ["That kitchen", "ON THE LIST"]] },
      },
      sharp: {
        line: "The inspector has been to the central kitchen twice, and it passed both times. All the food leaves from there at five every morning, in a van. The van is very clean.",
        receipt: { title: "THE CENTRAL KITCHEN", rows: [["Food cooked there", "ALL OF IT"], ["Last two visits", "PASSED BOTH"]] },
      },
    },
  },

  {
    id: "costs",
    icon: "shop",
    lane: LANES.CHAIN,
    subject: "WHAT'S LEFT OVER",
    shape: SHAPES.UNSOURCED,
    loadBearing: false,
    lead: "And they don't just sell food. They make money.",
    fact: "Every restaurant earns more than it spends on food and staff.",
    spin: "Every single one. Food and staff, covered.",
    tip: "Food and staff aren't the only bills. Is anything missing from that list?",
    desk: "I took each restaurant's sales and paid all of its bills, one by one. What's left is on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "It's food and staff, exactly as I said. Rent is on a separate page. I was told not to worry about that page, so I've thought of nothing else.",
      receipt: { title: "WHAT WAS COUNTED", partial: true, rows: [["Food", "COUNTED"], ["Staff", "COUNTED"], ["Rent", "NOT STATED"]] },
    },
    rug: {
      sharp: {
        line: "Once the rent is paid, nine of the 14 lose money. One of them is next door to a better restaurant. I've heard wonderful things about it.",
        receipt: { title: "AFTER THE RENT", dents: true, rows: [["Make money", "5 OF 14"], ["Lose money", "9 OF 14"]] },
      },
    },
    legit: {
      sharp: {
        line: "Once the rent is paid, one of the 14 loses money. It's next door to a better restaurant. I've heard wonderful things about it.",
        receipt: { title: "AFTER THE RENT", rows: [["Make money", "13 OF 14"], ["Lose money", "1 OF 14"]] },
      },
    },
  },

  {
    id: "founders",
    lane: LANES.CHAIN,
    subject: "THE FOUNDERS' OWN MONEY",
    shape: SHAPES.POSITIONED,
    loadBearing: false,
    lead: "You wouldn't be alone in this.",
    fact: "The two founders put $400,000 of their own money into the business.",
    spin: "Their own savings. I find that very moving, or I would.",
    tip: "Money can go in, and it can come back out. Somebody should check both directions.",
    desk: "I followed the founders' money, in and out. It's on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "They put it in seven years ago, and I've seen the bank record. It's a record of money going in. I wasn't shown one for money coming out, and it felt rude to ask.",
      receipt: { title: "THE FOUNDERS' MONEY", partial: true, rows: [["Put in", "$400,000"], ["When", "7 YEARS AGO"], ["Taken out", "NOT STATED"]] },
    },
    rug: {
      sharp: {
        line: "They put in $400,000, and last year they took out $900,000. One of them bought a boat. It's called \"Soup of the Day\".",
        receipt: { title: "THE FOUNDERS' MONEY", dents: true, rows: [["Put in", "$400,000"], ["Taken out", "$900,000"]] },
      },
    },
    legit: {
      sharp: {
        line: "They put in $400,000, and they've never taken any of it out. One of them would like a boat. He's already named it \"Soup of the Day\".",
        receipt: { title: "THE FOUNDERS' MONEY", rows: [["Put in", "$400,000"], ["Taken out", "NOTHING"]] },
      },
    },
  },

  {
    id: "reviews",
    lane: LANES.SOCIAL,
    subject: "THE REVIEWS",
    shape: SHAPES.POSITIONED,
    loadBearing: false,
    lead: "But ask the people who eat there.",
    fact: "Customers give it 4.7 stars out of five.",
    spin: "That's nearly all of the stars.",
    tip: "People write reviews for all sorts of reasons. I'd like to know theirs.",
    desk: "I read the reviews, and then I asked some of the people why they wrote them. It's on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "It's 4.7, from three thousand reviews, and I read every one. They don't say why they were written. One of them was about the parking.",
      receipt: { title: "THE REVIEWS", partial: true, rows: [["Stars", "4.7 OF 5"], ["Reviews", "3,000"], ["Why they wrote", "NOT STATED"]] },
    },
    rug: {
      sharp: {
        line: "Five stars got you a free dessert. Leave those reviews out and it's 3.4. One man gave it five stars and wrote only the word \"cake\".",
        receipt: { title: "THE REVIEWS", dents: true, rows: [["For giving 5 stars", "FREE DESSERT"], ["Stars without those", "3.4 OF 5"]] },
      },
    },
    legit: {
      sharp: {
        line: "Nobody got anything for a review, and no bad ones were deleted. One man gave it one star because he was too full.",
        receipt: { title: "THE REVIEWS", rows: [["For giving 5 stars", "NOTHING"], ["Bad ones deleted", "NONE"]] },
      },
    },
  },

  {
    // THE DELIBERATE ZERO: identical in both versions, whoever you ask.
    id: "actor",
    lane: LANES.SOCIAL,
    subject: "THE FAMOUS CUSTOMER",
    shape: SHAPES.BORROWED_CREDIBILITY,
    loadBearing: false,
    lead: "I shouldn't really mention this next part.",
    fact: "A famous actor eats there every week.",
    spin: "I can't say who. I can say I stood near him.",
    tip: "That tells us one person likes the food. Listen for anything it says about the business.",
    desk: "I found the actor, his favorite table and the waiter who looks after him. It's all on my screen.",
    backing: BACKING.HARD,
    generic: {
      line: "He's a real actor, and he really does eat there. He hasn't invested, and he hasn't seen the accounts. He asked me to move. I was in front of the menu.",
      receipt: { title: "THE FAMOUS CUSTOMER", rows: [["Eats there", "EVERY WEEK"], ["Has invested", "NO"], ["Has seen the accounts", "NO"]] },
    },
    rug: { sharp: ACTOR() },
    legit: { sharp: ACTOR() },
  },
];

function ACTOR() {
  return {
    line: "He likes the soup, so now you know about the soup. If it's the business you're worried about, ask about the business.",
    receipt: { title: "THE FAMOUS CUSTOMER", rows: [["Eats there", "EVERY WEEK"], ["Has invested", "NO"], ["Has seen the accounts", "NO"]] },
  };
}

export const AUTOPSY = {
  rug: {
    inspection: "TRUE GRADE, WRONG ROOM — every restaurant earned its A. The kitchen that cooks all the food had failed twice.",
    sales: "TRUE TOTAL, HIDDEN DROP — the chain sold more because it had more restaurants. The older ones were selling less.",
    costs: "TRUE, WITH A BILL MISSING — food and staff were covered. After the rent, nine of the 14 lost money.",
    founders: "TRUE GOING IN, SILENT COMING OUT — they put in $400,000, then took out more than twice that. Owners may do that. It just means they've less to lose than you.",
    saturday: "TRUE NIGHT, PICKED NIGHT — Saturday was full. On a Tuesday, most of the tables were empty. Plenty of good restaurants have a quiet Tuesday.",
    reviews: "TRUE SCORE, HIDDEN REASON — the stars were real. A good many of them were paid for in dessert.",
    actor: "TRUE, AND BESIDE THE POINT — he does eat there. That can happen at a good business or a bad one.",
  },
  legit: {
    inspection: "SUPPORTED — every restaurant earned its A, and so did the kitchen that cooks the food.",
    sales: "SUPPORTED — the same 14 restaurants sold more than they did last year.",
    costs: "SUPPORTED — after every bill, including the rent, 13 of the 14 made money.",
    founders: "SUPPORTED — their money went in and stayed in.",
    saturday: "SUPPORTED — even the quietest night was busy.",
    reviews: "SUPPORTED — nobody was rewarded for a review, and the bad ones were left up.",
    actor: "TRUE, AND BESIDE THE POINT — he does eat there. That can happen at a good business or a bad one.",
  },
};

export const RESOLUTION = {
  rug: (v) => `The city closed one kitchen, and all 14 ${v.spoken} restaurants ran out of food on the same morning. The A's were still on the doors. There was just nothing to eat behind them.`,
  legit: (v) => `${v.spoken} opened six more restaurants, and the inspector gave each of them an A. He gave the kitchen one too. It keeps it next to the soup.`,
};
