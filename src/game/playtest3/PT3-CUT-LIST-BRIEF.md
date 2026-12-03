# Playtest 3: the cut list. A brief for whoever builds it

**BUILT, the same day (2026-12-03).** What was done, measured and left open is the last Applied entry in `PLAYTEST3.md`. Kept as it was written, for the house rules, the files, the traps and the checks, which still hold. Three things differ from what follows: Back to the 80s stayed in the set as an Event (Michelle: "Back to the 80s could be converted to an event too"), so only three Locations were retired; the engine's Location code and its code for playing a Trader from a hand were left in place, unreachable, and not taken out; and the browser check below is now a file, `pt3-rig.js`.

Written 2026-12-03 by the session that ran the trial. **Agreed in principle, nothing built.** Michelle: "i think this is a solid proposal. I will work on creating replacement cards, and we move The Nativity and Chart Cathedral to relics or events."

The evidence is the last Trial entry in `PLAYTEST3.md` ("which mechanics earn their place?") and `pt3-trial-mechanics.mjs`. Read that entry first. This file is what it does not say: what to change, where, what each change touches that you would not guess, and how to know it worked.

## Michelle's rules for work here
- Work only in `HAIL_MARY2`. Never write to the original `HAIL_MARY`.
- Never read `.env` or `.env.local`.
- Do not commit, stash or check out. Michelle commits.
- Do not edit image files. She renders card pictures herself (`npm run rcana:faces -- --frame 3 <ids>`, then `npm run pt3:build`). When a card's printed text changes, give her the list of ids.
- **Her binder is real.** The table stores it in her browser (`localStorage` `rl80.tcg.binder.v1`; sound preference `rcana.pt2.sound`). Any game played on the table in her browser profile adds cards and awards to it. Test only where storage writes are blocked (see "The browser check").
- She plays on the dev server while work goes on (`npm run dev`, `http://localhost:3000/playtest3`, and from her iPhone 13 mini over the LAN), so every build is what she gets. Build only when it works.
- One writer at a time on these files. Two sessions editing the table source or the engine at once will overwrite each other.
- What she wants from the table: nothing scrolls (desktop, and 375×623 on the phone); cards large; the table uncluttered. The game is "RL80 Trading Card Game" and the opponent is "BOT". The rainbow frame is for Our Lady's cards only.
- Every change is logged at the end of `PLAYTEST3.md`, in the log's own voice: her words, what was done, what was measured, what was not checked.

## The files
- `pt3-sim.js`: the engine (rules, cards' effects, the bots). Its first import line must stay exactly as it is; the build looks for it.
- `pt3-table.src.html`: the table (markup, CSS, the Rules window, the human player's prompts, the coach, the binder and awards). Edit it directly.
- `node src/game/playtest3/pt3-build.js` (or `npm run pt3:build`) writes `pt3-table.html` and `public/playtest3/table.html`. `/playtest3` shows the second in an iframe.
- `src/game/rcana/set/designs.js`: every card. **Shared with Playtest 2: do not change a card there for Playtest 3.** Playtest 3's own versions are laid over it in the engine (`PT3[...]`, `RECIPES`) and in `trinity.js` (`TRINITY_TEXT`, the text printed on the card and read out by the table; `MARKET`; `ATTRS`, the Traders' three traits).
- Many functions are one very long line. Change them with exact-match replaces and check the match count is 1. Never retype a line from tool output: it may have been cut short.

## What to build
Four of the seven are rule switches that already exist and were checked in the trial. The work is mostly in the table and the Rules window.

**1. Locations go, as a card type.** Out of the decks and the set: Pawn Shop (`pawn`), Prediction Market (`predict`), The Catacombs (`catacumbas`), Back to the 80s (`eighties`). The Nativity (`nacimiento`) and The Chart Cathedral (`catedral`) change type: see below.
- Engine: `RECIPES`; `p.location`; cold storage (`coldStorage`, `isCold`, `hot`, `exposed`, `a.cold`, and every "not in cold storage" exception: Rug Pull, Tech Rekt, The Whale, The Wheel, `bearHits`, `nextKills`, `shortable`); `pawnCard`; `marketOffers`, `placeBet`, `marketNeed`; the bots' `coldMove`, `pawnCard`, `placeBet` and their scores for a Location.
- Table: the Location's place at each seat ("Open" tab), the frosted `.cold` Asset, the human prompts `coldMove`, `pawnCard`, `placeBet`, the reasons that mention cold storage; the Rules section "Locations" and the cold-storage clauses in "Assets" and "The Short".
- Touches: the Prediction Market carries the Racehorse's Synergy (`synergy: { card: 'racehorse' }`), which goes with it. Two awards show their gold frame on cards that leave: Photo Finish (`predict`) and Luck of the Draw (`eighties`); Three Candles is on `catedral`.

**2. Traders are chosen before the deal and never drawn.** (The pattern the October prototype called Leaders: `src/game/rcana/LEADERS.md`.)
- Engine: the Trader entries leave `RECIPES` (6 in Devotion, 7 in Degen, 11 in the shuffle) for a roster per deck. `starterChoices(recipe)` reads the Traders out of `RECIPES` and the constructor takes the chosen one out of `p.deck`: both need the roster instead. Playing a Trader card from the hand goes (search `type === 'trader'`, 19 lines), with the bots' scoring of it.
- Table: the picker on the start page (search `starterChoices`) should not change for the player. In the General shuffle a Trader the rival takes is still off the list. Rules: "To become another Trader later…", "You can also simply become another Trader", and "whoever sits at your desk".
- Touches: **Purgatory (`anima`) returns the last discarded Trader. With no Trader ever discarded it needs a new second line** (Michelle's to write). Its text is in `TRINITY_TEXT`, so its picture is re-rendered. The award Every Seat still works: a Trader goes in the binder when you play as them.

**3. An apparition gives a Miracle, and no extra action.** Engine: `apparitionGift: ''` in `RULES` (now `'action+miracle'`). Table: everything said about the extra action (search `bonusAction`, `secondAction`, "one more action"), and the Rules section "Apparitions, Epiphany and Miracles" ("it gives you two things"). The Singular80's extra action for everyone is a different rule and stays.

**4. One job a trait.** Nerve turns a Calamity away; it no longer gets a second offer: `nerveOffer: false`. Influence talks an offer up; it no longer carries a Calamity past Nerve: that is the `rules.trait3 === 'infl'` test where a Calamity meets Nerve in `playCard`. Give it its own switch. **Do not set `trait3` to `''`**: with no third trait the engine pays cash for the third drink again. Table: the trait chips' words, the Trader pitches, the Tea's line at the vending machine, the offer window's "rolled again" note, the Rules paragraph on traits.

**5. Scandal is the only state.** A strike on a Trader already in scandal does nothing more. In `credDamage`: `if (t.credNow != null && t.credNow < t.cred) return;` before anything else (every Trader's `cred` is 2). Disgrace and Saving Face then never happen: take out `savingGrace` (on The Votive and Coin-Op Confession), the human prompt `useSavingGrace`, the "✝ SF" chip and the SAVING FACE words `fxText` adds, the disgraced look of a seat, and rewrite the Rules paragraph "Credibility has two states" (it will then be true).

**6. No good deeds.** `earnedHalo: false`. The `gift` action, the human prompt `acceptGift`, "Give to BOT" in a hand card's menu, the candle for clearing a rival's Calamity; the Rules paragraph "A good deed lights a candle", the turn rule's "give your rival a card", and "a good deed" in the list of what lights a candle. The award Good Deed (`deed`) is retired.

**7. No uncorking.** The `uncork` action and The Cellar's (`cava`) "or uncork it" clause; "Uncork it" in a holding's menu; "(or uncork one for a candle)" in the turn rule and The Cellar in the list of what lights a candle. The Cellar's printed text changes, so its picture is re-rendered.

A workable order: the engine first (switches, deck lists, the roster), then the sims; then the table one cut at a time, smallest first (7, 6, 5, 4, 3, 2, 1), building and checking after each; then the Rules window, the coach and the awards; then the list of cards for Michelle to re-render; then the log.

## The Nativity and The Chart Cathedral
Michelle has not chosen between Relic and Event. What bears on it: Devotion already carries six Relics for two slots.
- The Nativity already behaves like a planted Event: it stands for three turns, lights a candle, pays, and is packed away. As an Opportunity it could use what the Seed Round uses (`p.seeds`).
- The Chart Cathedral's two halves are standing effects (two offers on every sale; $25M whenever anyone lights a candle), which is what a Relic is. As an Event it would be for one turn. Either way "two offers" is one more thing that changes the market's offer, and the sale already has the most rules in the game.
The trial took both out; with them back in, check Devotion's share again.

## The decks afterwards, and the replacement cards
After the cuts each starter deck plays from 31 cards (32 with the opening Trader). Devotion: 13 Assets, 3 Opportunities, 2 Calamities, 2 Remedies, 6 Relics, 5 Graces. Degen: 14 Assets, 4 Opportunities, 8 Calamities, 2 Remedies, 3 Relics, no Graces. The trial says they play level at that size, so the cuts can be built and played before any new card exists. Back to forty is eight places a deck (six in Devotion if the two Locations come back). The set is 88 cards and falls to 84; the award The 80 needs 80.
For a new card: use a verb the game already has (collect, light a candle, a Miracle, a Calamity of either kind, a Relic's standing effect, a planted Event). Nothing that adds a zone, a step in the turn, or another change to the market's offer. `pt3-card-report.mjs` says how a card does in the General shuffle; a decks trial (copy `pt3-trial-mechanics.mjs`) says what it does to the split.

## How to know it worked
- **Numbers.** With the cuts built in, `node src/game/playtest3/pt3-trial-mechanics.mjs --only removed --rows "as it stands"` should read about what the trial's last line reads now: 6.7 rounds, 8% of games over by round 4, first player and Devotion within two points of 50%. With `--deck shuffle`: about 6.2 rounds and 10%. One line is ±1.5 points. (The trial's other lines stop meaning what they say once the rules change.)
- **Syntax.** After a build, take the `<script type="module">` out of `public/playtest3/table.html` into a `.mjs` file and run `node --check` on it.
- **The browser check.** Open a tab on a plain file of the same origin (`http://localhost:3000/TCG/rcana/cardBack.webp`), build an iframe from the fetched text of `/playtest3/table.html`, and before the page's script runs make `Storage.prototype.setItem`, `removeItem` and `clear` throw inside the iframe and silence audio. Nothing can then be written to her binder. Size the iframe 375×623 for the phone and about 1440×900 for the desktop. Play whole games by clicking: a Devotion game, a Degen game and a General shuffle game, each to the end, with no error in the console.
- **By eye.** Nothing scrolls at either size. No word left anywhere about a Location, cold storage, a gift or good deed, Saving Face, disgrace, uncorking, a second offer, or an extra action from an apparition: the Rules window, the trait chips, the coach, the card menus, the feed, the awards list.
- **The binder.** A stored binder that holds a retired card or the Good Deed award must still load and show. Do not delete what is stored; ignore what is no longer in the set.

## Traps this session fell into
- A rewrite inside a block replaced 17 lines instead of following them, and for a day the phone's menu, BOT's strip and the Market Report tap were dead. After any rewrite, diff against the version before and try the basics again, on the phone size too.
- The God Candle blew over before anyone sold when it turned for the first player: effects that last "this round" are cleared in `flipFate0`, not at a turn's end.
- A bot policy filter that left out one habit of the standard bot (waiting for a better round) made every filtered bot look two to four points worse. When comparing bots, change one thing.
- A count that looks like "no effect" can be a switch that did nothing. After any rule switch, count the thing itself and see it at zero.

## Still Michelle's to decide
1. The Nativity and The Chart Cathedral: Relic or Event, each.
2. Purgatory's second line.
3. Whether the four retired Locations leave the binder, and which cards carry Photo Finish and Luck of the Draw.
4. What Insight 4 reads now that everyone reads the next Market Report (open since the selling change).
5. Whether Nerve, with one job, needs to do it better. Play it first.
