# RL80 R-cana — Playtest 3: One Money

A sim-only prototype (2026-11-16), forked from Playtest 2. There is no table yet; `pt3-sim.js` is the whole of it. Playtest 2 and the shared card set are untouched.

## The rules being tested

- **Two players.**
- **One currency: cash**, counted in $M. **Your cash is your score.**
- **An Asset counts for nothing until you sell it.** Buying is money out; selling is money back.
- **First to $1B**, read when the round is complete, so both players have had the same number of turns. If both are there, the richer wins.
- **Credibility is a state, not a count.** A Trader is *in good standing* or *in scandal* (see below).
- **One die: a d8, for every roll.** Playtest 2 rolled a d6 for everything but the Hail Mary. On the d8 each printed target moves up one to keep its odds close: gambles 5+ → 6+ (Meme Coin) and 3+ → 4+ (Oil Field Claim), La Abuela's 4+ → 5+, El Gato's 4+ → 5+. El Gallo and The Lottery Ticket pay on an 8 (12.5%, was 17%); El Gallo dies on a 1 (12.5%, was 17%). Mardi Gras pays the roll, so 1 to 8 coins. Equanimity keeps its values and blocks a little less: 1 is 12.5% (was 17%), 2 is 25% (33%), 3 is 37.5% (50%). `--d6` is the old mix.
- Everything else is Playtest 2: a starting Trader chosen from the juniors, one main action a turn, the Hail Mary.

## How the Playtest 2 cards convert

The card set (`../rcana/set/designs.js`) is shared and unedited.

- Every **Liquidity** number (a cost, a Trader's income, any "collect N") is worth **$10M a coin**. A Tech Stock costs $30M; El Unicornio earns $30M a turn; you open with $50M.
- Every **Prosperity** number is already $M. "Bank 100" is "collect $100M".
- An Asset has **one sale price**, its old Prosperity value. Only a gamble (Meme Coin, Oil Field Claim) keeps a second, safe price.
- **Flash Crash** takes a quarter of your cash, not half: cash is the score now.
- **Liquidity Trap** catches income-type money only, as before; the pile is not yours until the trap is cleared.

## The trinity: three printed numbers

Every Trader carries three fixed numbers (`PT3` in pt3-sim.js), and each Trader leans a different way:

- **Liquidity**: what they earn each turn, and what they cost to play.
- **Credibility**: what they earn on top while in good standing. It was a flat 1 for everyone.
- **Equanimity**: a Calamity played on you fails on a d8 roll of this or lower.

| Trader | Liquidity | Credibility | Equanimity | |
|---|---:|---:|---:|---|
| El Monje | 1 | 2 | 2 | humble income, a bright halo |
| El Gato | 2 | 1 | 2 | |
| El General | 2 | 1 | 3 | the rock |
| El Diablito | 2 | 0 | 0 | lives on his wager: heads collect 3 |
| El Gambusino | 2 | 1 | 1 | |
| La Abuela | 2 | 2 | 2 | respected, unflappable |
| El Unicornio | 3 | 1 | 1 | |
| La Influencer | 3 | 2 | 0 | pays well, falls at the first Calamity |
| La Investigadora | 3 | 1 | 2 | |
| El Octobot | 4 | 0 | 3 | the grinder: no halo, the best income |

Before this, Liquidity was only ever 2 or 3 and Credibility was 1 for all ten. The spread was tuned on the two-player sim. What did not work on the way: El Monje at 1 / 3 / 2 won 63% of his openings; La Influencer costing 2 (an opener at 2 / 3 / 0) won 69%. El Diablito's Devil's Wager is a plain money bet now, heads collect 3, and no longer touches his Credibility.

## The earned halo

The printed Credibility never changes, so a Trader could lose standing but never build it, and El Diablito and El Octobot (Credibility 0) had no reason to behave. **A Trader can earn one halo by helping the rival** (adopted 2026-11-16 as the offer that can be refused; `--nohalo` turns it off).

- **Offer your rival a card from your hand** as your main action. They may refuse it; if they take it, your seated Trader earns a halo. A refused offer still uses your turn.
- **Clear a Calamity off your rival's table** with a Remedy: the same.
- The halo is a marker on the Trader: **+1 income while in good standing**, one at most, **knocked off by a strike**, and it can be earned again. It leaves with the Trader.

Two-player sim, 5,000 to 6,000 games a row. The stock bot rarely gives (0.19 gifts a game), so the rows below use a bot told to:

| | Devotion / Degen | Rounds | Halos earned a game | Knocked off |
|---|---:|---:|---:|---:|
| No earned halo | 53% / 47% | 12.4 | – | – |
| Both give readily | 53% / 47% | 12.2 | 1.46 | 0.47 |
| Both give at every chance | 51% / 49% | 11.8 | 3.22 | 1.26 |
| Only Devotion gives | 54% / 46% | 12.3 | 0.99 | 0.37 |
| Only Degen gives | 51% / 49% | 12.4 | 0.66 | 0.18 |

- **Giving is worth about 1 to 1.5 points of win rate to the giver**, for either deck: a real reason to be generous, not a winning strategy by itself.
- **It does not favour a deck.** Tying the halo to candles does: with the first candle as a third way to earn it (`--candlehalo`) Devotion goes to 55%, and a plain +1 income per candle put it at 61%. Devotion holds seven cards that light candles, Degen one.
- Nobody cleared a rival's Calamity for a halo: in a two-player game the Calamity on your rival is one you played.

**A rival who thinks.** The rows above use a rival who takes any card. Taking one strengthens the giver, so the bot now weighs it: it accepts only when the card is worth more to it than the halo is to the giver (`--takeall` is the old behaviour). 5,000 games a row:

| | Gifts taken a game | Devotion / Degen |
|---|---:|---:|
| No earned halo | – | 52.5% / 47.5% |
| Rival weighs it, givers as before | 0.00 | 52.5% / 47.5% |
| Rival weighs it, givers four times as keen | 0.73 | 51.7% / 48.3% |
| ...only Devotion keen | 0.30 | 51.7% / 48.3% |
| ...only Degen keen | 0.36 | 52.2% / 47.8% |
| `--blind`: the rival draws at random from your hand and cannot refuse; only Devotion gives | 1.38 | 52.4% / 47.6% |
| `--blind`; only Degen gives | 1.25 | 51.2% / 48.8% |

- Against a rival who weighs it, **free generosity disappears**: a gift is only taken when it is a fair trade, so giving is worth nothing either way (within a point, which is noise at this sample).
- What does change hands is what is worth more to the taker than to the giver: spare Traders (54%), Remedies (22%), Assets (20%).
- The blind draw cannot be refused or gamed with a junk card. It is worth between nothing and about a point to the giver.
- Clearing a Calamity off your rival still earns the halo. The bots never do it.

## Credibility: two states

In play the Credibility number went unwatched, and the sim agrees it did nothing: Traders carried 6 to 22 points, lost about 3 a game, and were discredited once in 17 games. Even at a quarter of the points the balance did not move. The live part was the on/off bonus for being at full.

So the number is gone:

- **In good standing**, a Trader earns their Credibility number on top of their income ($10M a point).
- **A strike** puts them **in scandal**: no bonus. **Any Calamity that lands on you is a strike**, and so is Fall From Grace.
- **A second strike while in scandal discredits them**, unless a Saving Face card or The Shroud is spent; then they stay, still in scandal.
- **Back in good standing:** a candle, The Press Release, The Tattoo (at the start of your turn) or The Confession. While a Scandal card still sits on you, only The Press Release (which clears it) and The Confession work.
- Scandal no longer grinds each turn. Ánima Sola returns a Trader in scandal. Las Catacumbas pays $75M for a Trader in good standing, $25M for one in scandal.
- Equanimity is unchanged. It blocks 0.44 Calamities a game; with it at 0 for everyone the balance moves by about a point.

With only Scandal and the Fall dealing strikes, a discredit was a non-event: once in 50 games. Making every landed Calamity a strike (adopted 2026-11-16) puts a Trader at risk about every game and a half, with half of those saved by a Saving Face card:

| | Scandals a game | Discredited | Saving Face spent | Good standing | Devotion / Degen | Rounds |
|---|---:|---:|---:|---:|---:|---:|
| `--nostrikes`: only Scandal and the Fall strike | 0.98 | 0.02 | 0.04 | 85% | 52% / 48% | 12.1 |
| `--fuse`: a Scandal left on you for a full round is a second strike | 1.25 | 0.13 | 0.11 | 85% | 51% / 49% | 12.1 |
| **The rule: any Calamity that lands on you is a strike** | 2.33 | 0.32 | 0.32 | 75% | 52% / 48% | 12.5 |

## Calamities: hits and conditions (2026-11-20)

A Calamity is one of two kinds, decided by what the real thing is.

- **A condition** sits on the rival until cleared: Bear Market, Tax Collector, Liquidity Trap (market); Scandal, The Inferno (standing). (The Virtue Signal was a third until it left the set on 2026-11-21.)
- **A hit** happens once and is over. The three frauds are hits (`hit: true` in designs.js): they resolve and are discarded, so there is nothing to clear.
  - **Rug Pull** ($30M): the rival discards the Asset they bought most recently. Not playable on a rival with no Assets.
  - **Quantum Hack** ($20M): take $40M from the rival.
  - **Exit Scam** ($30M): the rival loses $75M.
- The market shocks that fire when drawn (Flash Crash, Tech Wreck, Fall From Grace) are unchanged.
- A hit that lands is still a strike. Sacred Heart and Equanimity work against hits as before.

**You prevent a hit and you cure a condition.**

| Protection (Relic) | Rule |
|---|---|
| The Keys | Quantum Hack and Exit Scam cannot be played on you |
| The Audit (new, no. 87) | Rug Pull cannot be played on you |
| The Halo | Calamities are not strikes against your seated Trader (it used to stop the old Quantum Hack) |
| Sacred Heart | unchanged: discard it to cancel any one Calamity as it lands |

| Remedy | Clears |
|---|---|
| The Stimulus (new, in The Burro's place, no. 65) | Bear Market, Tax Collector or Liquidity Trap |
| The Bell | Bear Market |
| The Press Release | Scandal |
| The Miracle Tortilla | any condition |

The Confession lifts The Inferno, and is the one Grace The Inferno cannot stop. The Burro left the set (kept in designs.js as a comment, for the Lotería edition). Devotion plays The Audit where it played The Burro.

Sim, 4,000 two-player games a row. The starter decks hold only Rug Pull of the three frauds, so the others were tried in Degen in place of a Tech Stock:

| | Devotion / Degen | Rounds |
|---|---:|---:|
| The starter decks as they are | 50.1% / 49.9% | 12.3 |
| Degen with Quantum Hack at $40M | 48.3% / 51.7% | 12.4 |
| ...at $60M | 44.8% / 55.2% | 12.4 |
| Degen with Exit Scam at $75M | 49.3% / 50.7% | 12.4 |
| ...at $100M | 47.5% / 52.5% | 12.5 |
| Degen with both (Tech Stock and Moral Hazard out) | 46.8% / 53.2% | 12.5 |

At $40M and $75M each fraud is worth about a point and a half to the deck that holds it. Quantum Hack at $60M is too much. Before this change the decks stood at 53% / 47%.

## The general shuffle: a third mode (2026-11-20)

A test of playing with no starter decks. Every card in the set, one copy each, in **one deck that both players draw from**, with one shared discard pile. Each player still opens with a junior Trader of their choice (six on offer; a Trader one player takes is gone for the other), so the shared deck is 85 cards. At the table it is the third player mode; in the sim, `--decks shuffle,shuffle`.

4,000 games (3,000 for the card counts), greedy bots:

| | |
|---|---:|
| The player who goes first wins | 48.4% |
| Rounds | 12.4 |
| Cards left in the deck at the end | 43 of 85 |
| Calamities played a game | 1.5 |
| A condition (Bear Market, Scandal...) is played | in 26 to 30% of games, each |
| A fraud is played | Quantum Hack 9%, Rug Pull 7%, Exit Scam 4% |
| A Remedy is played | Miracle Tortilla 11%, The Stimulus 6%, The Bell 4%, The Press Release 4% |
| ...and is still in a hand at the end | 17 to 20% |
| A protection is played | The Keys, The Audit, Sacred Heart 3%; The Halo 0% |

- The game is the same length and as fair to the second player as the starter decks.
- Only half the deck is seen in a game, so with one copy each a card and its answer rarely meet: a one-target Remedy is played in about one game in twenty and is a dead card four times as often.
- The bot's own habits are in these numbers: it rates a condition above a fraud and almost never equips a protection, so the fraud and protection rows say more about the bot than the cards.
- Cards written for a deck of your own read differently here: Marisol sees the top of the shared deck, Purgatory (The Lonely Soul until 2026-11-23) returns the last Trader anyone discarded.

## Logos, Ethos, Pathos: a trial (2026-11-20)

The rule since the evening of 2026-11-20, at the table too (`--noattrs` is the old three numbers). Money is kept apart: it is the Trader's Liquidity number, what they cost and make. Their character is three attributes that **always sum to eight**, each 1 to 4, no two Traders alike (`ATTRS` in ../rcana/set/trinity.js).

- **Logos** (reason): when you draw for your turn, look at that many cards from the top of the deck and keep one; the rest stay on top. A Trader in scandal draws blind.
- **Ethos** (character): what good standing pays, $5M a point. It takes over from Credibility.
- **Pathos** (feeling, heart): a Calamity played on you fails on a d8 roll of this or lower. It takes over from Equanimity.

| Trader | Logos | Ethos | Pathos |
|---|---:|---:|---:|
| Marisol | 4 | 3 | 1 |
| The Octobot | 4 | 1 | 3 |
| The Influencer | 3 | 4 | 1 |
| Eugene | 3 | 3 | 2 |
| Byzantine General | 3 | 2 | 3 |
| Connor | 3 | 1 | 4 |
| The Prospector | 2 | 3 | 3 |
| Virgil | 2 | 2 | 4 |
| Saint GR80 | 1 | 4 | 3 |
| The Gambler | 1 | 3 | 4 |

3,000 to 4,000 two-player games a row, greedy bots:

| | Devotion / Degen | Rounds |
|---|---:|---:|
| The old three numbers | 50.0% / 50.0% | 12.3 |
| Only Logos new | 52.0% / 48.0% | 12.1 |
| Only Ethos new | 44.6% / 55.4% | 11.9 |
| Only Pathos new | 47.7% / 52.3% | 11.8 |
| All three | 42% / 58% | 11.3 |
| ...with Saint GR80 at Money 20 | 46.0% / 54.0% | 11.2 |
| ...and Connor's wager paying $10M | 50.0% / 50.0% | 11.4 |

- **Logos is used.** A bot with Logos 2 or more looks about 14 times a game and takes a card other than the top one about 10 of them. By itself it barely moves the balance.
- **Equal sums undo the old compensation.** Connor and The Octobot had no Credibility and Saint GR80 had the lowest income; each was balanced by the others. With everyone at eight, Connor opens at 62% and Saint GR80 at 39%.
- **Money is not a lever while a Trader's cost equals their income**: the cost is paid once, the income every turn. Putting Saint GR80 at Money 20 and cutting Connor's wager to $10M brings the decks back to even, with the openers between 46% and 57%.
- **What was adopted:** Saint GR80 at Money 20, and Connor's wager at $20M. Marisol's ability changed with it: the cards she looks at and does not draw go to the bottom of the deck (she no longer has a face-up top card to bury). With those, 6,000 games: Devotion 51% / Degen 49%, 11.2 rounds, going first wins 49.4%, openers from 46% (Virgil) to 59% (Saint GR80, still the strongest opener).
- **Saint GR80 at Money 15** (later the same evening). At Money 20 he opened at 59%. The cause is Ethos 4, worth $20M a turn: with a 4 / 2 / 2 spread he opens at 48%, and taking his Vow away altogether only brings him to 54%. At Money 15: Devotion 49.5%, Saint GR80 52%, every opener between 47% and 52% (6,000 games).
- **Ethos is the strongest attribute, by design** (2026-11-20): character is the project's message, so a Trader with high Ethos is balanced through their Money (Saint GR80's 15), never by making Ethos pay less. It only pays in good standing, so it is also the easiest thing to lose.
- **The Traders who do not open** (6,000 games; each swapped for a junior to see what they are worth to their deck): The Influencer +2.5 points to Devotion, and whoever seats her wins 50%; Marisol +3.6, 56%; the two Eugenes +7.9 between them, 57%; The Octobot +0.2, and whoever seats it wins 38% (it is played in 15% of games). The Influencer's Ethos 4 at Money 30 is not a problem. Eugene is strong through Compound Interest, whose condition is always met in one money; The Octobot is not worth its $40M.
- **Eugene and The Octobot, tried** (5,000 games a row; nothing adopted yet). The bot was first taught to count a Trader's paying ability as income, so it no longer trades Eugene away for less; that alone puts the decks at Devotion 47% / Degen 53%.
  - Eugene, whoever seats him wins: as he is 59%; Compound Interest only in good standing 55% (decks 49 / 51); only above $500M 52%; $15M a turn 49%; only while richer than the rival 44%.
  - The Octobot, whoever seats it wins: as it is 38%; Money 30 34%; costs $30M and makes $40M 43%; able to pray 38%; no strike can touch it 38%; no strikes and the cheaper price 45%. No small change makes it worth seating. Swapped for a junior, its deck does not notice, so most of that 38% is who seats it: the player who has not found Eugene.
  - The knobs are on the designs (`ciMin`, `ciPay`, `ciLead`, `ciGood` for Compound Interest; `prays`, `ironclad` for The Octobot) and change nothing until set.
- **The Octobot: Eight Arms** (adopted 2026-11-20, replacing No Soul; it still cannot pray, and a Scandal can now touch it). After its main action it may also sell one Asset. 6,000 games a row:
  - Most of the Octobot's 38% is the deck it is seated in: Degen without Eugene wins 42% whatever else it holds.
  - With selling only, a bot uses the second action 0.5 to 0.7 times per seating and the deck gains about half a point. The bots are short of Assets to sell, not of actions.
  - With "buy or sell one Asset" (`armsBuy` on the design, off) it is used 1.6 to 1.8 times, whoever seats it wins 43%, and it is worth about 2.3 points over a junior to a Degen with no Eugene: The Influencer's level.
- **Adopted, later on 2026-11-20:** Eight Arms is "buy or sell one Asset", and Compound Interest pays only in good standing (its always-true $100M condition is gone).
- **At the table** the Logos look is a prompt: the top cards are shown and you tap the one to draw. The card frame prints a Trader's Money in the coin and the three attributes as a triangle in the text box.
- Calamities are played less (0.9 a game, from 1.3): the bots are put off by Pathos, which now averages nearly 3 where Equanimity averaged under 2.

## Eugene: The Spectacle (2026-11-20; named The Narrative until 2026-11-23)

The ability was renamed The Spectacle on 2026-11-23. The notes below were written under its first name, and the engine's flag is still `narrative`.

Compound Interest was an arbitrary fit for a unicorn. **The Narrative:** while Eugene is seated and in good standing, each of his player's unsold Assets counts toward the billion at its sale price plus $50M. Everyone else has to sell to score; he only has to be believed, and one strike ends the story. (A unicorn is a company worth a billion on paper.) The scoreboard shows the paper beside the cash.

6,000 games a row:

| Eugene | Devotion / Degen | Whoever seats him wins | Games won on paper |
|---|---:|---:|---:|
| Compound Interest in good standing (before) | 47% / 53% | 58% | – |
| No ability at all | 57% / 43% | 38% | – |
| The Narrative, Assets at their sale price | 56% / 44% | 39% | 11% |
| ...plus $25M each | 53% / 47% | 44% | 15% |
| **...plus $50M each (adopted)** | 51% / 49% | 49% | 17% |
| ...plus $75M each | 49% / 51% | 53% | 20% |

- Degen had been leaning on Compound Interest: without it the deck wins 43%.
- Counting Assets at their plain sale price is worth almost nothing to a bot. It saves the selling action, about one or two a game by the time he is seated, and a strike takes it away.
- At plus $50M the decks are level and the openers run from 45% (The Gambler) to 53% (Saint GR80). A person may get more from it than the bots do, by buying cheap Assets for the premium; the answer to that is a Calamity held for the right moment.

## Apparitions and Miracles (2026-11-20)

**Changed 2026-11-22: an apparition also grants one more main action. The keyword is Radi8** (the badge on every apparition card; `APPARITION_KEYWORD` in RcanaCard3.jsx). Revealing an apparition now gives one more
main action (this turn, or the witness's next if it was revealed on a rival's) as well as the Miracle
(`RULES.apparitionGift: 'action+miracle'`). Tried over 8,000 games each, two players:

| An apparition grants | Devotion wins | Rounds | Whoever saw more apparitions wins |
|---|---|---|---|
| a Miracle (the rule until now) | 49.9% | 11.7 | 51% |
| one more action | 47.3% | 11.7 | 53% |
| one more action and a Miracle (chosen) | 46.9% | 11.5 | 56% |
| another turn | 41.1% | 10.8 | 67% |
| another turn and a Miracle | 40.5% | 10.6 | 70% |

Another turn decided too many games. With the bots taught that an apparition gives its action back, the chosen rule
stands at Devotion 48.5% / Degen 51.5% over 10,000 games, going first 51.5%. Degen gains a little more because two
of its apparitions are Events that fire on the draw, for nothing. The decks were left as they were.

Ten cards carry Our Lady's image (`apparition: true` in designs.js): The Holy Roller, The Fire Horse, The Virtual Mary, Mardi Gras, The Rose, The Fountain, The Miracle Tortilla, The Tattoo, Ride or Die and the Dashboard Figure.

- **Whoever reveals one witnesses an apparition and takes a Miracle** (an eight-pointed star), three at most: the player who draws an apparition Event, or who plays any other apparition card from their hand.
- **A Miracle is spent to roll one of your own dice again**, when it has failed you: a gamble, the Hail Mary, your Trader's Pathos against a Calamity. (The Rooster's 1 was a fourth, until The Rooster left the set on 2026-11-21.)
- The Dashboard Figure was that reroll, once, as a Relic. Now it is the tenth apparition: equipping it is the apparition, and it takes no Relic slot.
- At the table: stars beside each player's Cash, a notice when someone witnesses one, a prompt when a roll of yours fails. On the card: a small star by the type line.

4,000 games, greedy bots: Devotion witnesses 0.30 apparitions a game and spends 0.12 Miracles; Degen 1.27 and 0.21 (its apparitions are Events, which reveal themselves; Devotion's are Relics and Graces, which the bots seldom play). 0.6 Miracles a player are still held at the end. The balance does not move (Devotion 46.4% with, 47.0% without). There are more Miracles than failed rolls to spend them on.

## Results

*(The table below was measured before the 2026-11-20 change above.)*

Greedy bots, juniors opening at random, 6,000 two-player games, with the trinity spread, two-state Credibility, every landed Calamity a strike, and one d8. (On the old dice the same run gives 53% / 47% and 12.5 rounds: the d8 changes nothing measurable.)

| | |
|---|---:|
| Devotion / Degen | 53% / 47% |
| The player who goes first wins | 48.6% |
| Rounds | 12.4 |
| Opening Traders | 45% (El Gambusino) to 53% (El Gato, El General) |
| Asset sales a game | 5.5 |
| Traders discredited a game | 0.32 |
| The loser's cash at the end | $822M |
| Games where the loser is within $200M | 61% |

Playtest 2 for comparison (two players): 49% / 51%, 15.9 rounds, going first wins 52.9%.

## What two players fixes

- **Degen's multiplayer weakness.** At three players Degen wins 29% of its seats (even is 33%) and at four 19% (even is 25%). A Calamity costs a card, a turn and now cash, and with several rivals it only slows one of them; Degen carries six. Its "everyone collects" cards also pay every rival. With one rival both problems go away.
- **The Whale, The Wheel, Moral Hazard** have one obvious reading: you and your rival.

## What it does not fix

- **Going first.** Ending the game the turn someone reaches $1B gives the first player 56%. Playing the round out fixes it (about 50%), and is the rule above. `--sudden` is the old ending.
- **El Unicornio.** Without Compound Interest Degen fell from 49% to 38% (measured before the Credibility change). His "at least 100 banked" condition is always true in one money, so he pays $25M every turn. Not yet addressed.
- **The other abilities are still light.** La Influencer's is worth about a point.

## How the rule was reached

1. **25 to 1 breaks.** Playtest 2's cards imply about 25 Prosperity to the coin, but at $25M a coin income alone wins in 7.8 rounds. At $10M the cards drive the game and cash funds them.
2. **Counting unsold Assets** (`--assets`) was the first draft. It balanced, but nobody sold (1.0 sales a game), The Skull, El Mapa and Rug Pull lost their jobs, and The Whale moved $250M of score at a stroke.
3. **Cash only** brings selling back (5.5 sales a game) and suits the cards that pay for waiting: you hold La Cava or El Aguacate until the price is right, then sell.

## Caveats

- **The bot was rewritten** to count in cash: it buys what will pay, charges itself half the price of anything that will not, and sells to score. These are that bot's numbers, not a human's.
- No card was redesigned beyond El Monje, El Diablito and the Credibility cards above. Card faces still print the old Credibility numbers.
- An exploit carried over from Playtest 2: with Las Catacumbas a bot buries a Trader for cash and seats another the same turn, repeatedly.

## Running it

    node src/game/playtest3/pt3-sim.js --games 4000
    node src/game/playtest3/pt3-sim.js --players 3
    node src/game/playtest3/pt3-sim.js --rate 10 --goal 1000 --start 5 --crash 0.25
    node src/game/playtest3/pt3-sim.js --assets        (unsold Assets count)
    node src/game/playtest3/pt3-sim.js --sudden        (end the turn someone gets there)
    node src/game/playtest3/pt3-sim.js --nostrikes     (only Scandal and the Fall are strikes)
    node src/game/playtest3/pt3-sim.js --d6            (Playtest 2's dice: a d6 for all but the Hail Mary)
    node src/game/playtest3/pt3-sim.js --nohalo        (no earned halo)
    node src/game/playtest3/pt3-sim.js --blind         (the rival draws the gift at random and cannot refuse)
    node src/game/playtest3/pt3-sim.js --keen 4        (bots four times as keen to offer)
    node src/game/playtest3/pt3-sim.js --fuse          (a Scandal left a full round is a second strike)
    node src/game/playtest3/pt3-sim.js --verbose --seed 7

`RULES` and `PT3` at the top of the file hold the defaults.

## The table (2026-11-17)

Playtest 3 is playable at `/playtest3`, against EL BOT.

- `pt3-table.src.html` is a fork of the Playtest 2 table, converted to one money: every amount on
  screen is cash in $M (`usd()` for $M, `coins()` for the old coin counts the engine still uses for
  costs and incomes). Edits to the Playtest 2 table no longer reach this one.
- `npm run pt3:build` (pt3-build.js) inlines pt3-sim.js, designs.js and trinity.js and writes
  pt3-table.html and public/playtest3/table.html. Re-run it after editing any of them.
- The scoreboard shows Cash and the distance to $1 billion. The Trader seat shows the trinity:
  Liquidity a turn, the Credibility bonus with the state (good standing / in scandal), Equanimity on the d8.
- The earned halo: every card in hand offers "Offer it to EL BOT as a gift"; when the bot offers
  you one, you are asked whether to accept.
- The engine's log lines are in $M (`Game.m()`).
- Card text whose rule changed (two-state Credibility, the d8) lives in `TRINITY_TEXT`
  (src/game/rcana/set/trinity.js), read by both the table and the code-drawn card face.

Checked by playing a whole game through the page with a random clicker: 14 rounds, no script
errors, a gift accepted and a halo earned, both Traders put in scandal by the Fall, the bot won at $1,020M.

## The Singular80 (2026-11-20)

Card 88, an on-draw Event (Ambiguity). When it is drawn, time folds: from then on every player takes
two main actions each turn, for the rest of the game, starting with the player who drew it. A second
copy of the effect does nothing. The Octobot's Eight Arms still adds its one Asset on top of both.
The Enigma Machine can intercept it like any other Event.

- Engine: `this.accelerated` (set in `event()`), the two-action loop in `turn()`, `this.secondAction`
  for the table's prompt, `stats.secondActions`.
- It is in the General shuffle only. The starter decks do not hold it.
- Art: a live 3D scene (`src/game/rcana/live3d/singularity.js`), the second after Sacred Geometry.

## Cult of Personal80 (2026-11-21)

Card 81, a Relic, cost $20M, in The Rooster's old slot (The Rooster is a card of the traditional lotería
deck and is reserved for that edition). The faithful do not read the news:

- While it is equipped, the seated Trader collects $10M more each turn (the faithful pay in), and is paid
  their good-standing income (Ethos) even in scandal.
- No other Trader can be played over them while it is equipped.
- If they are discredited, the Cult is discarded with them.

It does not stop a strike (that is The Halo) and it does not return anyone to good standing: abilities
that need good standing still need it. Engine: `cult` on the design, `cultBound(p)`, the `faithful`
branch of turn income, `flock` on the design, `stats.cultPaid`. It took The Rooster's place in the Degen deck.

The sims cannot judge it, or any Relic: the bots play 2 to 4 in every 100 Relics they hold (measured
2026-11-21 over 3,000 games; only The Lottery Ticket is higher, at 15). Until the bots value Relics, a
Relic in a starter deck plays as a dead card in simulation, and the win rates say what the deck does
without it.

## Four cards in, three out (2026-11-21)

The Cow, The Avocado and La Horchata left the set (lotería in style; their designs, faces and art are
kept for that edition). The set is 89.

- **The Prediction Market** (83, Asset, $30M; Degen, in The Avocado's place). Sell for a sure $30M, or
  name your odds and roll: 3+ pays $100M, 5+ pays $160M, an 8 pays $400M; a miss pays nothing. The Gambler
  needs one lower. `market` on the design, `marketNeed()`, a `call` on the sell action.
- **Diamond Hands** (82, Relic, $20M; Devotion, in The Cow's place). An Asset held three rounds or more
  sells for $25M more (`diamondOf()`, inside `prosOf()`), and Paper Hands cannot be played on its holder.
- **Paper Hands** (89, Calamity, $30M; General shuffle only). A condition: at the start of each turn its
  victim sells the Asset they bought most recently at its cash price. The Stimulus and The Miracle
  Tortilla clear it.
- **The Whistleblower** (42, Remedy, $20M; Devotion, in La Horchata's place). Undoes the last fraud
  played on you (`lastFraud` on the victim): the Asset returns from the discard pile, or the money comes
  back (from the thief, for a Quantum Hack), and the rival who played it takes a strike.

### Quantum Hack and Exit Scam join the Degen deck (2026-11-21)

In place of Tech Wreck and Moral Hazard (both still in the General shuffle). Degen now holds all three
frauds, so The Whistleblower in Devotion has something to answer besides a Rug Pull. In bot play this
moves little: over 4,000 games the bots play about one fraud every three games, The Whistleblower about
once in twenty, and the decks sit near Devotion 55 / Degen 45.

### A Stablecoin for The Skull in the Degen deck (2026-11-21)

Degen had lost The Rooster and The Avocado, two earning Assets, for cards the bots use less. A Stablecoin
in The Skull's place brings the decks back to even. The Skull is still in the set and the General shuffle.

### Tech Wreck moves to the Devotion deck; The Whistleblower to the General shuffle (2026-11-21)

Tech Wreck (kept for its art) takes The Whistleblower's place in Devotion: Devotion holds one Tech Stock
to Degen's two, so the wreck falls harder on its rival. Tried first in Full Moon's place, which cost
Devotion five points: its called Events are its income. The Whistleblower was played about once in
twenty bot games; she stays in the set and the General shuffle, like Paper Hands.

### The Prediction Market becomes a Location (2026-11-21)

A market is a venue, not a thing held and sold, so the card moved from Asset to Location: the first
Location of the Degen kind (the other three are sacred places). While it stands, once on its owner's
turn, after the draw and before the main action, they may stake $20M and name their odds: 3+ pays $30M,
5+ pays $50M, an 8 pays $200M; a miss loses the stake. The Gambler needs one lower on the first two; the
long shot is an 8 for everyone. A Miracle can roll a miss again. Under a Bear Market the $200M contract
is closed. Engine: `stake` and `market` on the design, `marketOffers()`, `marketBet()` (called in
`turn()` after `turnDraw()`), `policy.placeBet`, `stats.marketCalls / marketCall0..2 / marketWins`.
The Asset version's sale code is gone. It still competes with The Catacombs for Degen's one Location.

### The Virtue Signal is cut; the set is 88 (2026-11-21)

The weakest card: it only stopped a rival's candles from helping their Hail Mary, nothing but The Miracle
Tortilla cleared it, and it was in neither starter deck. Its design is kept as a comment. Paper Hands
moved from 89 to its number, 60, so the set runs 1 to 88.

### Saint GR80: Money $10M (2026-11-21)

Down from $15M. After the day's deck changes he opened at 56% and Devotion won 52%; at $10M he opens at
49% and the decks are even (8,000 games). His Ethos stays 4, the highest in the game: the cheapest Trader
with the best character. Deck swaps for Degen, Eugene's premium and his own candle income were tried
first and moved nothing.

### The bots learn what a Relic is worth (2026-11-21)

Until now every Relic scored a flat 35 less half its price, whatever it did, and the bots equipped 2 to 4
of every 100 in their decks. `GreedyBot.relicWorth()` now values each one in $M over the rounds left:
income in full (the Cult's flock, The Lottery Ticket's odds, The Skull), bonuses by what is in hand or
portfolio (Sacred Geometry, Diamond Hands, the Map, the Rosary), protection at the odds of what it stops
(The Halo, The Shroud, the Sacred Heart, The Keys, The Audit), and a Miracle for an apparition. A full
desk swaps out its weakest Relic only for a clearly better one.

Equipped per 100 copies in a starter deck (about half a deck is drawn in a game): Lottery Ticket 41,
Cult 21, Tattoo 20, Sacred Geometry 9, Sacred Heart 6, Dashboard Figure 6, the rest 0 to 3. The
protections stay rare because what they stop is rare.

With Relics in play the starter decks read Devotion 47 / Degen 53 at Saint GR80's Money $10M, and
49 / 51 at $15M: the $10M was fitted to bots that could not see Relics.

Saint GR80's Money went back to $15M the same day (Devotion 49 / Degen 51 over 10,000 games).

### The Talisman; The Shroud is cut; the set is 86 (2026-11-21)

- **The Talisman** (63, Relic, $20M; Devotion, in The Audit's place) is The Keys and The Audit merged:
  Rug Pull, Quantum Hack and Exit Scam cannot be played on you, and your seated Trader counts one more
  Pathos against Calamities (`wards`, `pathos` on the design; the Pathos is added where a Calamity is
  rolled against). The two it replaces were usually dead cards, because frauds are rare.
- **The Shroud** is cut: the weakest of the standing protections, and in neither starter deck. The Sacred
  Heart, The Halo, The Tattoo, the Press Release and Confession remain. Saving Face, from the hand, is
  untouched.
- Designs, faces and art of The Keys, The Audit and The Shroud are kept as comments.
- Numbers: The Talisman has The Keys' 63; Perpetuals moved from 86 to The Shroud's 70; The Singular80 is
  86, still the last card.

### Cult of Personal80 is cut; the set is 85 (2026-11-21)

Cut the day it was added: a card that pays a Trader for staying in scandal undercuts the game's premise,
that character (Ethos) is what pays. Its design is kept as a comment; the engine's `cult` code is unused.
Paper Hands takes its place in the Degen deck, its first starter deck: Devotion holds Diamond Hands,
which turns it away, and two Miracle Tortillas, which clear it. La Plata moved from 85 to 81; The
Singular80 is 85, still last. Devotion 50 / Degen 50 over 10,000 games.

### The Mission (2026-11-21)

Card 85, a Location, $20M: at the start of your turn, if you have less cash than every rival, collect
$20M. A place from the RL80 website, and the set's samaritan: it pays only the player who is behind, so it
shortens no game for the leader. `alms` on the design, checked at the start of `turn()`; `stats.alms`.
In the General shuffle only: each starter deck already holds two Locations and a desk holds one. The
Singular80 is 86, still last.

### The Mine is The Mother Lode, the eleventh apparition (2026-11-21)

The heap of ore in the card's art reads as Our Lady, mantle and rays: a happy accident, now the card's
name. It is an apparition (`apparition: true`; playing it grants a Miracle) with the lit-halo finish
(`apparitions.js`, on the scene layer). Its rule is unchanged, its key is still `mine`, and it is in
neither starter deck. Eleven apparitions until The Rose leaves for the Lotería edition; then ten.

## Saint's Skull (2026-11-23)

The Skull was renamed Saint's Skull and given a rule that pays. Tried over 8,000 games each, the card added to both decks ("holder wins": games where one player has it out and the other does not):

| Rule | Played in | Holder wins | Brings in, a game |
|---|---|---|---|
| $10M when a rival sells an Asset (the rule until now) | 10% | 47% | $1M |
| $30M when a rival sells | 25% | 44% | $11M |
| $50M when a rival sells | 36% | 51% | $35M |
| $30M on every sale, the holder's own included (chosen) | 43% | 53% | $55M |
| a tithe: each rival pays the holder $10M at the start of the holder's turn | 43% | 61% | $50M |

A player sells about once in five rounds, so a rival's sales alone never paid. The tithe was too strong (every $10M is a $20M swing) and costing it $30M did not tame it (59%). The trial settings stay in the engine (`cut`, `cutAll`, `tithe` on the design).

It went into the Devotion deck in The Press Release's place: Devotion 50.5% / Degen 49.5% over 8,000 games (48.5% before), going first 51.1%.

## The set on 2026-11-23: three out, two in

- **The Press Release left** (played about once in sixteen copies; Coin-op Confession and Miracle Tortilla do its two jobs). **Pawn Shop** took its number, 64: a Location, once on your turn before the main action discard a card for $20M. In both decks over 8,000 games: built in 37% of seats, 2.6 cards pawned per builder, a one-sided builder wins 49% (the bots pawn only dead cards).
- **The Halo left** (played in 5 games in 100, its player winning 49%; and "halo" is also a game term). **The Black Swan** took its number, 67: an Event on the draw, the richest player loses $50M (each of them, if tied). In both decks over 8,000 games it fired in 46% of games and the player it hit still won 54% (a richer player wins 62% at any other moment); at $100M that fell to 46%, so it stays at $50M. With The 80/20 Rule beside it: 57%.
- Devotion: Saint's Skull where The Press Release was, Pawn Shop where The Halo was. Neither The Black Swan, The 80/20 Rule, Rewind nor Back to the 80s is in a starter deck.

## The Visitor (2026-11-23)

The Tears left (a plain candle for $10M beside The Offering's free one). **The Visitor** took its number, 6, and its place in Devotion: Our Lady in the beam of a saucer, arriving or leaving, and deliberately not saying which. A Grace and the twelfth apparition (so one card in 7.3 now, not one in eight). It lights a candle, then its player chooses: she arrives (draw two cards) or she departs (take any card back from the discard pile).

Over 8,000 games each (its player's win rate is against 55% for the same card as a plain candle, since an apparition already gives an action and a Miracle):

| Rule | Devotion wins | Its player wins |
|---|---|---|
| a candle only | 52.4% | 55% |
| arrive (draw two) or depart, $10M (chosen) | 55.0% | 61% |
| the same, draw one | 54.2% | 59% |
| the same, $30M | 53.9% | 59% |
| a trial: send a seated Trader back to its owner's hand | 55.3% | 62% |

Cost and the number of cards hardly moved it, so the rule stayed as written and the decks were levelled another way: **The Black Swan went into Devotion in Full Moon's place.** The bots chose "arrives" about nine times in ten.

## Tech Rekt (2026-11-23)

Tech Wrecked was renamed Tech Rekt and made a general Calamity. Over 8,000 games each:

| On the draw, it wrecks | Wrecks something | Assets a firing | The player ahead still wins |
|---|---|---|---|
| every Tech Stock (the rule until now) | 18% of firings | 0.20 | 62% |
| each player's most valuable Asset (chosen) | 64% | 0.79 | 59% |
| each player's most recent Asset | 64% | 0.79 | 59% |
| the best Asset of whoever holds the most | 64% | 0.76 | 59% |

Players mostly hold one Asset at a time, so the three general rules pick the same card; the first is the plainest to read. Deck balance did not move (it fires in under a quarter of games). The others stay in the engine behind `wreck`.

## The Inheritance (2026-11-23)

It read "3 coins, or 50 Prosperity". Two currencies made that a choice; with one money it was $50M for nothing. The choice is now time. Over 8,000 games each, the card added to both decks (it is in neither starter deck):

| Rule | Taken now / put in trust, per 100 games | A lone player of it wins |
|---|---|---|
| $30M or $50M, both at once (as it was) | all take the $50M | 54% |
| $50M now, or $100M in 3 rounds | 14 / 87 | 60% |
| $50M now, or $80M in 3 rounds | 21 / 72 | 57% |
| $50M now, or $90M in 4 rounds | 22 / 75 | 57% |
| $50M now, or $100M in 5 rounds (chosen) | 27 / 71 | 57% |

Three rounds was too little to wait for double. Five rounds is close to half a game, so late in a game the money now is right, and about nine trusts in ten pay out before the game ends.

## The Black Swan, the long tail (2026-11-23)

Its first rule (the richest loses $50M) was only ever bad news, and a black swan is neither good nor bad: it is rare and large. Now its drawer rolls the die; a 1 hits the richest, an 8 lifts the poorest, and on 2 to 7 nothing happens. Over 12,000 games each, a copy in both decks (a player ahead wins 62% at an ordinary moment, a player behind 38%):

| On a 1, the richest / on an 8, the poorest | The richest then wins | The poorest then wins |
|---|---|---|
| loses half / doubles | 27% | 83% |
| loses a third / gains half again | 36% | 70% |
| loses $200M / gains $200M (chosen) | 34% | 67% |
| loses $150M / gains $150M | 41% | 60% |
| loses $100M / gains $100M | 50% | 52% |

Half and double ended games (a doubling is worth about $430M by the time it fires). $200M turns the game around and leaves a game to play. Deck balance and length did not move in any version. Also tried and set aside: doubling the next Event to fire; a one-in-eight swap of the two players' cash.

## Traders are free (2026-11-24)

A Trader is who you are, not something you buy, so the price is gone. **Any Trader in your deck may open**, and becoming another from your hand **costs the main action and no money**. Money on a Trader card is now income only (`liq` in ../rcana/set/trinity.js; `cost` is 0 and `STARTER_MAX_COST` is `null` in pt3-sim.js). The starter rule about juniors is retired with it.

The price was never the lever (it is paid once, the income every turn), but the income gap was. Free, with the incomes as they were, openers ran from 43% to 61% (Marisol 61%, The Influencer 60%, The Octobot 57%); free with everyone at $20M was worse (Saint GR80 64%, The Octobot 39%, Devotion 58%). So income now offsets character: the strongest abilities earn least.

| Trader | Income was | Income now | Opens at |
|---|---:|---:|---:|
| Saint GR80 | $15M | $20M | 52% |
| The Influencer | $30M | $20M | 49% |
| Marisol | $30M | $20M | 49% |
| The Gambler | $20M | $25M | 47% |
| Connor | $20M | $25M | 48% |
| The Prospector | $20M | $25M | 50% |
| Eugene | $30M | $25M | 53% |
| Virgil | $20M | $30M | 53% |
| Byzantine General | $20M | $30M | 52% |
| The Octobot | $40M | $30M | 48% |

16,000 two-player games, greedy bots choosing an opener at random, with The Catacombs as cold storage (below): Devotion 51.0%, 10.7 rounds (11.5 before), going first 51%. Logos, Ethos and Pathos and every ability are unchanged.

- Eugene was first left at $30M and opened at 58% to 60% once the Catacombs stopped burying him; $25M brings him to 53%. At $20M he opens at 49% but Devotion goes to 54%.
- Still open: Eugene is the Trader at the desk at the end of 29% of seats, and those seats win 55%. The Octobot, The Gambler and Connor end games at 37% to 41%.

## The Catacombs: cold storage (2026-11-24)

Burying your own character for cash made no sense once a Trader is who you are, and it carried the bury-and-reseat exploit. The Catacombs are now **cold storage** (`vault` on the design; `isCold`, `hot`, `coldStorage` in pt3-sim.js). Once on your turn, after the draw and before the main action (the Pawn Shop's moment), move one Asset down or bring one up.

- Down there nothing reaches it: Rug Pull, Tech Rekt, The Whale, The Wheel, Paper Hands, a Bear Market's liquidation of The Perp, the weather on a Yield Farm.
- It cannot be sold or uncorked until it is back up. It still ages, pays its income, and counts for Eugene.
- If the Catacombs close (a second Location is opened over them), everything is back in reach.

12,000 to 16,000 games: the bots use it in 12% of seats (the card is in Degen only), 0.42 Assets sent down and 0.13 brought up a game, and a player who used it wins 49%. Against the same card doing nothing, deck balance moves about a point. Assets are hit rarely (a Rug Pull 0.13, Tech Rekt 0.16, Paper Hands 0.11 a game), so it is insurance, not an engine. Bringing an Asset up and selling it happen on the same turn, so storage costs no tempo; the one exposed turn is the turn an Asset is bought.

## The Degen leads (2026-11-24)

Eugene was where Degen games ended: with two copies he was at the desk at the end of 59% of Degen's games, and those seats won 56%. Connor (10%, 41%), The Prospector (8%, 42%) and The Gambler (7%, 40%) are the Traders who behave like degens, so they now carry the deck and Eugene is its wild card.

- **Eugene**: one copy in Degen (a second Gambler in his place), and The Spectacle adds $25M an Asset, not $50M (`premium` in `PT3`).
- **Connor**: the wager pays $30M on 5 or higher (it was $20M).
- **The Prospector**: Assets cost $20M less (it was $10M; `discount` in `PT3`).
- **The Gambler**: Lucky Streak covers every die her player rolls (`lucky()` in pt3-sim.js): a gamble and a market bet need one less, the Hail Mary has one more winning face, her Pathos blocks on one more, Mardi Gras pays one more point, The Lottery Ticket wins on the top two faces, and a Black Swan she draws moves one face her way.
- **The Octobot**: income $35M (it was $30M this morning, $40M before). It was the weak opener at 40%.
- The bots now count The Gambler's and The Prospector's abilities when they weigh one Trader against another, as they already did Eugene's.

16,000 games: Degen 48%, 10.7 rounds, openers from 46% (The Octobot, The Gambler) to 55% (Virgil). Who Degen ends as: The Octobot 34% (wins 44%), Eugene 19% (54%), The Gambler 17% (47%), Connor 16% (50%), The Prospector 15% (48%). This supersedes the incomes table above for The Octobot only.

- Each $5M of income moves that Trader's opening about seven points, so there is no room between steps: The Gambler at $30M opens at 56%, Connor at $30M or with a $40M wager at 57%, The Octobot at $40M at 55%.
- The end-of-game shares follow the bots' taste (they move to whoever they value most), so read them as a rough guide. The Octobot's 34% is that.
- Still open: Degen sits a point or two under even, and Virgil opens at 54% to 55%.

## Trade only (2026-11-24)

Traders should earn through trading, not a salary. **A Trader now earns nothing each turn** (`RULES.income` false; `--income` in the sim is the old game, opening with $50M), **players open with $100M** (`start: 10`), and **Ethos is a better price**: each point adds $10M to every Asset sold in good standing (`ETHOS_UNIT`, `ethosBonus()`; a forced sale pays none). An earned halo counts as one more point of Ethos. `TRADER_INCOME` in trinity.js takes the Money coin off the Trader card; the `liq` values stay there as history. This supersedes the income tables in the two sections above; free Traders, cold storage and Lucky Streak stand.

Salary was about 40% of the money in the game, so the abilities that pay each turn became the only steady income and were re-set: **Connor's wager $20M** (at $30M he opened at 60% to 63%), **Saint GR80's Vow $15M a candle** (was $25M), **Eugene's Spectacle $50M an Asset** (was cut to $25M that morning; he opened at 43% without it).

Starting capital, 8,000 games a row in a trial with those settings:

| Opens with | Rounds | Passes a player | Devotion | Openers |
|---|---:|---:|---:|---|
| $10M | 18.4 | 4.4 | 40% | 35% to 69% |
| $50M | 17.0 | 1.0 | 51% | 40% to 55% |
| $100M (chosen) | 15.9 | 0.7 | 52% | 42% to 55% |
| $200M | 14.0 | 0.5 | 50% | 44% to 54% |
| $300M | 12.0 | 0.3 | 49% | 45% to 54% |

At $10M the game stalls (in rounds 1 to 4, 78% of turns begin with under $20M and 31% end in a pass) and belongs to whoever can make money from nothing: Connor 69%, The Prospector 68%. $100M is the least that never stalls (0% and 2%). $100M with the goal at $750M runs 10.9 rounds, the old length.

As built, 12,000 to 16,000 games: 16.2 rounds (10.8 with a salary), Devotion 53% to 54%, going first 50%, 3.2 sales a player, the Ethos bonus about $71M a player a game. Openers: Marisol 56, The Influencer 55, Saint GR80 54, The Prospector 53, Virgil 50, The Gambler 49, Byzantine General 49, Connor 48, Eugene 45, The Octobot 40.

- The built game leans a little more to Devotion than the trial did, because the bots now count the Ethos bonus when they decide to sell, and Devotion holds the high-Ethos Traders. At $5M a point it is the same (Devotion 52.5%), so the lean is not the size of the bonus.
- **Still open: The Octobot** (40%). Its strength was its income. Letting it pray changes nothing. It needs a trading ability. Eugene (45%) is low with it, and the two are why Degen is behind.
- Ethos at $5M a point paid about $29M a player a game, too little to matter; $10M is the rule.

## The Octobot: Speed (2026-11-24)

A bot's edge is speed: it sees an opportunity and takes it before a person can. With no salary The Octobot opened at 40%, and a player who stayed as it won 32%. **Speed** replaces Eight Arms (`PT3.bot`; knobs `first`, `draws`, `graceSale`, `fastSell`, `speed` in pt3-sim.js):

- Whoever **opens** the game as The Octobot takes the first turn (`seatOrder()`; becoming it later changes nothing, and two Octobots cancel out).
- It **draws two cards** each turn.
- It has **no religious observances** (the old "cannot pray"): no candle lights while it sits, so its Hail Mary odds cannot rise. A Grace in its hand is sold for $30M as a main action.

16,000 games each, counting players who opened as The Octobot and stayed as it (a first trial counted every opener, and read 50% for a version whose players were mostly leaving it):

| Version | Stays and wins | Degen |
|---|---:|---:|
| Eight Arms | 32% | 46% |
| Two main actions, sells the turn it buys | 33% to 36% | 46% |
| ...and an extra card when the hand is three or fewer | 42% | 48% |
| Two actions and two cards | 89% | 61% |
| First turn, two cards, sells Graces (chosen) | 49% | 50% |
| ...and sells the turn it buys | 52% | 50% |

Two actions were not worth much because it had one card a turn and no salary to spend: it passed on 40% of the second actions. Going first is worth a point or so (the round is always played out), and is there as a sign of what it is. Selling Graces does not move the numbers in Degen, which carries one.

With it, 12,000 games: Devotion 50.2%, 14.7 rounds, openers Marisol 56, The Influencer 54, The Prospector 53, The Octobot 52, Saint GR80 50, The Gambler 50, Connor 48, Virgil 46, Eugene 46, Byzantine General 45.

**Eight Arms, later the same day.** The ability keeps its old name and the eight becomes its signature: The Octobot **opens with eight cards and holds eight** (`opens`, `holds`; everyone else five and seven), with the first turn, two cards a turn and no religious observances as above. The bigger hand is not the engine: a hand limit of eight alone left a player staying as it at 31%, opening with eight as well at 36%, opening with ten at 40%. With two cards a turn: 54% (16,000 games), an opener at 52% to 55%, Devotion 50.3%, 14.6 rounds. The old Eight Arms (an extra Asset bought or sold) stays off behind `arms`.

## The opening prayer (2026-11-24)

Players are scrappy would-be capitalists, and some people simply start ahead. **Nobody starts with money.** Before the first turn each player rolls the die, a prayer for a windfall (`RULES.prayer`, `openingPrayer()`; `--noprayer` opens everyone with `start`). **The higher roll is answered and starts with $200M. The other starts with $100M and two candles lit**, so their Hail Mary begins at 3 in 8: capital for one, grace for the other. A tie is rolled again (12% of games). The rolls are plain: Lucky Streak does not touch them, and The Octobot keeps candles lit before the game. Both are open questions.

How much a head start decides, 12,000 games a row (set by hand, before the rule was built):

| Lucky / unlucky | The lucky player wins |
|---|---:|
| $150M / $100M | 57% |
| $200M / $100M | 63% |
| $200M / $50M | 69% |
| $300M / $100M | 74% |
| $200M / $0 | 84% (the other passes 2.3 turns a game) |
| $200M / $100M and one candle | 60% |
| $200M / $100M and two candles (chosen) | 55.5% |
| $200M / $100M and three candles | 53% |

Every $50M is worth six or seven points, so the bare windfall would settle too much on a roll nobody can answer. As built, 16,000 games: the answered prayer wins 55.3%, 13.1 rounds, Devotion 48%. Openers: The Octobot 57, The Prospector 54, The Influencer 52, Marisol 52, Connor 50, The Gambler 50, Eugene 49, Saint GR80 48, Byzantine General 44, Virgil 44.

- At the table the prayer is a dialog after the deal: both dice, a Roll button, the result, Begin.
- Still open: The Octobot rose to 57% with more money on the table at the start, and Virgil and the General sit at 44%.

## The fuller turn (2026-11-24)

Set beside Pokémon and One Piece, a turn here held too little: one card drawn, one main action, under one card played a turn. **A turn is now: draw two cards, then do up to three things in any order, one of each kind: buy one Asset, sell one Asset (or uncork one), and take one main action** (any other card, a gift, paying a Calamity off, the Hail Mary). Passing ends the turn (`RULES.slots`, `RULES.draws`, `catOf()`; `--oneaction` is the old turn). An apparition and The Singular80 add free actions of any kind after the three.

8,000 games a row, in a trial before it was built:

| Turn | Actions a turn | Rounds | Cards played a player | Devotion | Openers |
|---|---:|---:|---:|---:|---|
| Draw 1, one action (before) | 1.1 | 13.0 | 10.6 | 47% | 40% to 57% |
| Draw 1; buy, sell, main | 1.45 | 13.1 | 13.9 | 38% | 36% to 78% |
| Draw 2, one action | 1.2 | 9.6 | 8.1 | 50% | 38% to 59% |
| Draw 2; buy, sell, main (chosen) | 1.95 | 8.7 | 12.5 | 50% | 46% to 54% |
| Draw 3; buy, sell, main | 2.3 | 6.7 | 11.3 | 49% | 46% to 54% |

- **Card flow was the constraint.** With one card a turn the three kinds go unused, and only The Octobot (who drew two) could use them: 77%. It is why Speed as two actions failed the same morning.
- As built, 16,000 games: 8.7 rounds, 1.95 actions a turn, Devotion 50.4%, the answered prayer wins 54%, openers from 47% (The Gambler) to 53%. A player takes about 17 actions a game, against 14 before, in fewer rounds.
- **The Octobot** no longer draws more than anyone (everyone draws two): its edge is the first turn, eight cards to open and eight held. A player staying as it wins 50%; drawing three, 57%.
- It balances at $1 billion. With the goal at $1.5 billion the same turn gives Devotion 63% and openers from 34% to 67%.
- Still low: under one Calamity a player a game. The fuller turn makes the race busier, not more of a contest.
- At the table: three lines by the End turn button (Buy an Asset, Sell an Asset, Play a card) are struck through as they are used; the turn ends by itself when nothing is left to do.

## The Fates (2026-11-24)

The Events that fire for the whole table are no longer in anyone's deck. They are **The Fates**: one shared deck of 16 (17 in the General shuffle, which adds The Singular80), and **one is turned at the start of each round** (`RULES.fates`, `flipFate()`; `--nofates` puts them back in the decks, firing on the draw). Each Fate is turned *for* one player, alternating by round: that player witnesses an apparition, rolls The Black Swan, is initiated by The Illumin80, and their Enigma Machine may intercept. "Fires on draw, then draw a replacement" is gone, and a player's own deck is all theirs.

Degen carried seven of these Events and Devotion two, so the starter decks changed (both still 40):

- **Devotion**: out, The Black Swan and Tech Rekt. In, Tax Collector and Paper Hands.
- **Degen**: out, The Whale, The Wheel, Mardi Gras, God Candle, Fire Horse, The Illumin80, Fall From Grace. In, Oil Field Claim, Bull Run, Full Moon, Tax Collector, and a second Bear Market, Rug Pull and Exit Scam.

8,000 games a row, in a trial:

| Version | Rounds | Devotion | Openers | Calamities a player |
|---|---:|---:|---|---:|
| Events in the decks (before) | 8.7 | 51% | 47% to 53% | 0.96 |
| The Fates, decks not refilled | 8.5 | 58% | 38% to 60% | 1.01 |
| The Fates, one every turn | 7.9 | 61% | 37% to 62% | 0.94 |
| Degen refilled with seven money cards | 6.8 to 7.2 | 32% to 43% | up to 28% to 71% | 0.60 |
| Refilled with the mix above (chosen) | 8.7 | 49% | 46% to 54% | 1.09 |

As built: 8.5 rounds, 8.5 Fates a game, Devotion 49.4%, openers 47% to 54% (The Octobot highest), the answered prayer 53%, going first 53% (it was 51% to 52%).

- The refill is a first mix that balanced, not a designed deck.
- Interaction is unchanged: about one Calamity a player a game. The Fates share the weather; they do not make the players contest each other. Long and short positions on the next Fate are the idea for that, not built.
- Not built: the next Fate lying face down to be peeked at (Marisol, The Enigma Machine).
- At the table: the round label reads "Round 3 · The Fates: The Whale", and a Fate's notice is headed "The Fates · turned for you". Card text loses "Fires when drawn".

## Disgraced, not discarded (2026-11-24)

A second strike used to discard the Trader and leave an empty seat. A Trader is who you play as, so now they are **disgraced and stay** (`RULES.disgrace: 'stay'`; `--leave` is the old rule): no ability, no Ethos bonus, no Pathos and a blind draw, until they are back in good standing (a candle, The Confession) or the player becomes another Trader. The seat shows them drained of colour.

12,000 games each: it changes nothing in the balance (8.6 rounds, Devotion 49%, openers 45% to 55% in every version). A Trader is disgraced 0.35 times a game, and a player it happens to wins 55%, because the bots strike whoever is ahead. Also tried: no Trader, no buying or selling until one is seated (the same numbers; the bots reseat within a turn, a person in the General shuffle might wait much longer), and the same with the next Trader dug out of the deck.

## The market (2026-11-24)

A bull run happens to everybody. The four Events a player paid for and collected on at once (Bull Run, Full Moon, Short Squeeze, Token Unlock) are **Fates** now, and they move the price of every Asset for the round they are turned (`market` on the card, `Game.market`, read by `saleBonus()`): **Bull Run, Full Moon and Short Squeeze are bull markets, +$50M a sale; Token Unlock and Flash Crash are bear markets, -$50M** (Flash Crash still takes its quarter of the cash). The God Candle's +$100M is the same thing, larger. The Fates are 20 cards. **The next Fate lies face down, and a Trader with Logos 4 in good standing reads it** (`foresees()`: Marisol, The Octobot).

On the cards that left: free at the net amount (Bull Run collects $80M) played identically to paying $20M for $100M (8.6 rounds, Devotion 49%, the same openers), so the price did nothing; free at the full amount took a round off the game.

Starter decks (both 40): **Devotion** loses Bull Run x2 and Short Squeeze x2 for a second Tech Stock and Cellar, a Savings Bond and a Stablecoin. **Degen** loses Bull Run, Full Moon and Token Unlock for Real Estate, a second Blue Chip and a third Tech Stock. Devotion's are modest on purpose: Ethos 4 is paid on every sale, and with strong Assets in those slots Devotion won 58% to 67%.

As built, 16,000 games: 9.3 rounds, Devotion 48.5%, going first 52.5%, 4.9 sales a player (3.1 before), openers from 44% (The Influencer) to 57% (The Octobot).

- **The bots do not time the market.** In a trial bull rounds were 14% of rounds and saw 15% to 16% of the sales; bear rounds 13% and 12% to 13%. Reading the next Fate moves no opener by more than a point (nobody reads it, Marisol only, Logos 4, Logos 3: all the same). Whether a person uses it is for the table to show.
- Bear Market is still the Calamity played on one rival; as a Fate it would need that card renamed (a Bear Raid is the trader's word for an attack on one target).
- Sacred Geometry now adds $25M only to Seed Round, The Inheritance and The Ponzi, the Events still played from the hand. It needs a new job.
- The Octobot opens at 55% to 57% with or without the reading: its eight cards are worth more in a deck that is mostly Assets.
- At the table: the Fates band shows the market for the round (green for bull, red for bear) and the next Fate, face down, or its name and picture to a player who can read it.

## Special Offer (2026-11-25)

**The 80/20 Rule left the Fates; Special Offer took its place and its number (85).** The 80/20 Rule paid the richest player
$80M and everyone else $20M: a leader's card, and its picture never came right. Special Offer is a sale: for the round it is
turned, every Asset costs $20M less to buy, for everyone, on top of the Prospector's own discount (`sale: 2` on the design;
`Game.sale`, read in `costOf`, cleared when the next Fate is turned, like `Game.market`). The market Fates move what Assets
sell for; this is the first that moves what they cost.

12,000 games each, two players, seeds 424200+:

| Fate in slot 85 | rounds | Devotion | Octobot | Prospector | Influencer |
|---|---|---|---|---|---|
| The 80/20 Rule | 9.3 | 48.6% | 56 | 55 | 45 |
| nothing (blank card) | 9.7 | 48.6% | 56 | 55 | 45 |
| Special Offer, $20M off | 9.6 | 48.5% | 56 | 55 | 44 |
| Special Offer, $30M off | 9.5 | 48.3% | 57 | 55 | 44 |
| Special Offer, $50M off | 9.5 | 48.2% | 57 | 55 | 44 |

Balance does not move at any size, and it does not stack into a Prospector problem. The game is about a third of a round
longer than with The 80/20 Rule, which handed out $100M each time it turned. $20M stands. The bots do not hold a purchase
back for a sale; a person can.

**Half off (later the same day).** The sale became half price (`saleRate: 0.5`; the Prospector's $20M comes off first, then
the half, so a $60M Blue Chip costs him $20M). 12,000 games: 9.6 rounds, Devotion 48.4%, Octobot 56, Prospector 54,
Influencer 44: the same as $20M off. A flat $20M made the two cheapest Assets free and barely dented a Blue Chip; half off
saves $10M to $30M, most on the dearest, so the sale is the round to buy big. `sale` (a flat amount) still works.

## Thirteen and fourteen apparitions (2026-11-25)

**The Motherboard** (Our Lady drawn in its traces) and **The Votive** (her icon on the candle) joined the apparitions: playing
either gives one more action and a Miracle, as the other twelve do. 12,000 games each, two players, seeds 424200+:

| apparitions | rounds | Devotion | Octobot | Prospector | Influencer | apparition actions per player |
|---|---|---|---|---|---|---|
| 12 | 9.6 | 48.4% | 56 | 54 | 44 | not measured |
| 13, The Motherboard | 9.5 | 48.2% | 55 | 55 | 45 | 2.69 |
| 14, The Votive too | 9.5 | 49.2% | 52 | 55 | 46 | 2.81 |

The Motherboard is only in the General Shuffle and moves nothing. The Votive is in the Devotion starter: Devotion gains a
point and the Octobot, which was the strongest opener, loses three.

## The Airdrop and The Whistleblower (2026-11-25)

**The Airdrop goes to holders.** Every player with at least one Asset (cold storage counts) collects $20M; it paid everyone, so
it changed nothing. 12,000 games each way: 9.5 rounds, Devotion 49.3% before and 49.2% after. Tried and not taken: $20M per
Asset held, $10M plus $10M per Asset, $40M to players with no Asset, $40M to whoever holds fewest (all within a point).

**The Whistleblower answers any Calamity played on you** (`clears: 'any'`, her own player's only). A fraud is undone, as before;
any other Calamity on you is cleared; either way the rival who played it takes a strike. She is only in the General Shuffle.
There she was played in 12% of the hands that drew her and is now played in 27%, winning 55% of those; starter games are
unchanged (Devotion 49.2%). Not taken: a copy in the Devotion starter for Sacred Geom8ry (Devotion 52.7%, Gambler 44, Eugene 41).
A control, The Stimulus for Sacred Geom8ry, gave Devotion 50.0%: Sacred Geom8ry still wants a new job.

## The Short replaces The Whistleblower (2026-11-26)

**The Whistleblower left the set** (kept on file in designs.js): the game is about trading, and a whistleblower belongs to a
story about companies and regulators. Her number, 42, goes to **The Short**, an Event played from the hand for $20M.

**The Short.** Play it on an Asset your rival holds (the player chooses which; not one in cold storage, and one Short an Asset
at most). It waits on its player's desk (`p.shorts`) until that Asset leaves the rival's portfolio, however it leaves: sold,
rugged, wrecked, sold by Paper Hands, moved by The Whale or The Wheel. Then it pays $100M (`short: 10` on the design), unless
the rival sold it in a round when the market adds to sale prices (a bull Fate or The God Candle): then The Short is lost.
`settleShorts()` runs after every action, after each Fate, after the start-of-turn effects and before the win is read. Frauds
that have landed have no answer now, which is the hit-versus-condition rule: hits are prevented, not cured.

Trials first (`pt3-trial-short.mjs`, `pt3-trial-stoploss.mjs`; 12,000 General Shuffle games each, seeds 424200+):

| card in slot 42 | played by those who drew it | paid | those who drew it won |
|---|---|---|---|
| The Whistleblower | 26% | | 48.2% |
| The Short, first draft: pays the sale price, only if rugged, wrecked or sold in a bear round | 29% | 13% | 45.8% |
| The Short, pays unless sold in a bull round, $50M | 22% | 56% | 46.3% |
| The Short, the same, $100M | 46% | 51% | 47.2% |
| Stop-Loss (a Relic), Assets only, pays what the Asset cost, spent on use | | 0.12 a copy | 45.6% |
| Stop-Loss, Assets and half of any cash taken, stays equipped | | 0.55 a copy | 45.7% |

The first draft expired worthless 69% of the time: nine rounds is too short a game for a bet on something rare. Stop-Loss
worked but returned about $38M on a $20M card, a fourth protection beside The Talisman, Sacred Heart and The Catacombs.

**As built**, 12,000 General Shuffle games: 9.3 rounds, going first 58.2% (both unchanged); The Short is played by 45% of the
players who draw it, 58% of Shorts pay, 21% are lost to a bull sale and 21% are still open at the end; the players who draw it
win 50.0%. Starter games are unchanged (it is only in the General Shuffle): Devotion 49.2%.

- The bots do not play around a Short: a shorted Asset is held back outside a bull round, but they do not wait for one on
  purpose. A person will, so the 58% is a ceiling.
- Shorting an Asset and then playing Rug Pull on it happened in fewer than 100 of 12,000 trial games.
- Not built: the Short Squeeze Fate discarding every Short on the table.
- The card has no face or art yet.

## Fire Horse and The Holy Roller move the market (2026-11-26)

Both were handouts with nothing to do with trading (everyone collects $75M; everyone draws a card and collects $10M). They stay
apparitions with Radi8, and now they are market Fates:

- **Fire Horse**: a bull round, every Asset sells for $75M more (`market: 75` on the design; flipFate sets it like any market
  Fate). Between the ordinary bull Fates (+$50M) and The God Candle (+$100M).
- **The Holy Roller**: the die is rolled when she is turned. 5 or higher is a bull round, 4 or lower a bear round, $50M a sale
  either way (`marketRoll: { bull: 5, amount: 50 }`). A plain roll: no Trader's ability touches it. Her subtype is Ambiguity now.

12,000 starter games, seeds 424200+ (the trial, `pt3-trial-market-apparitions.mjs`, left Yield Farms standing through these two
Fates and read a little short; the rows below are the engine as built):

| | rounds | Devotion | games with no winner |
|---|---|---|---|
| both as handouts (before) | 9.5 | 49.2% | 0 |
| Fire Horse +$75M, Holy Roller 5+ / 4- (built) | 9.85 | 47.9% | 4 |
| Fire Horse +$100M, the same Holy Roller | 9.7 | 47.7% | 2 |
| Fire Horse +$75M, Holy Roller also deals everyone a card (`marketRoll.draw: 1`, a knob, off) | 9.6 | 48.5% | 2 |

- A third of a round longer: $170M a cycle of the Fates no longer falls on the table.
- **A dry table is now possible, rarely.** A sold Asset leaves the game, so the supply is finite; Fire Horse's $75M each time
  she came round was what always got someone to the billion. In 2 to 4 bot games in 12,000 every Asset is sold, nobody is at
  $1B, and the two trade frauds until the turn limit. The game wants an ending for that case (most cash when the Assets run
  out, say).
- More bull rounds are more ways out for a shorted Asset.
- The printed faces of both cards carry the old text until they are rendered again.

## A sold Asset goes to the discard pile (2026-11-26)

The fix for the dry table. A sold Asset used to leave the game; now it goes to its seller's discard pile and comes round again
when the deck is reshuffled (`recycle: true` in RULES; `recycle()` in the engine). The Assets never run out, so the game always
ends. Rewind can take a sold Asset back, as its text already said. Trial: `pt3-trial-ending.mjs`, 12,000 games each.

| starters | rounds | 99% of games over by | longest | Devotion | no result |
|---|---|---|---|---|---|
| sold Assets leave | 9.85 | 19 | 247 | 47.9% | 4 |
| sold Assets recycle (built) | 9.79 | 19 | 24 | 48.0% | 0 |
| leave, and a cap of 20 rounds (most cash wins) | 9.79 | 19 | 20 | 48.0% | 2 ties; 72 games ended by the cap |
| leave, and a cap of 30 rounds | 9.81 | 19 | 30 | 48.0% | 0; 11 ended by the cap |

General Shuffle: 9.69 rounds, longest 154 and 2 with no result before; 9.45 rounds, longest 21 and none after. A round cap also
works, but it is one more rule to teach and it decides some games on a count.

## Quantum Hack costs $30M (2026-11-26)

It was $20M, the cheapest of the three frauds and the most efficient (the thief gains $40M and the victim loses $40M). Now all
three cost $30M. 12,000 starter games: 9.8 rounds, Devotion 48.3% (48.0% before). 20,000 General Shuffle games
(`pt3-card-report.mjs`): played by 35% of the players who hold it (39% before); those who land it win 64.5% (64.7%). The price
moved little: the card is still as good as Exit Scam. The printed face shows 20 until it is rendered again.

## Token Unlock is The Sell-Off (2026-11-26)

A rename: a crypto term gave way to a general trading one. The same bear Fate ($50M less a sale for the round); the design key
stays `unlock`, and the face id and art folder keep `token-unlock`. Its line reads "Everyone heads for the exit."

## Seven out, seven in: more Assets, and Garth Gila (2026-11-26)

`pt3-card-report.mjs` (20,000 General Shuffle games, every card one copy) showed what was weak and what the groups were short
of: Assets were one card in six and holding them is what wins; Relics, Locations and Traders mostly sat in the hand.

**Out** (kept on file in designs.js and faces.js): Enigma Machine, Sacred Geom8ry, Diamond Hands, Treasure Map (Relics), The
Mission (Location), Paper Hands (Calamity), The Bell (Remedy; played by 5% of the players who held it).

**In**, on their numbers:

| card | | rule |
|---|---|---|
| Garth Gila (82) | Trader, Logos 4 Ethos 2 Pathos 2 | in a bear market his Assets sell for more instead of less (`bearish`) |
| Gold Bar (17) | Asset $40M, sells $100M | a bear market raises its price instead of lowering it (`haven`) |
| Index Fund (33) | Asset $30M, sells $75M | Rug Pull and Tech Rekt cannot take it (`diversified`; `exposed()`) |
| Junk Bond (60) | Asset $20M, sells $25M | $20M a turn, but first the die: on a 1 it defaults (`junk`) |
| Pork Bellies (69) | Asset $30M | $50M, $150M on the second round held, then $50M less a round (`ripe`, The Avocado's rule) |
| Fine Art (72) | Asset $50M, sells $300M | only in a bull market (`bullOnly`) |
| Racehorse (77) | Asset $30M | sell for $30M, or race her: 7 or 8 wins $350M (`gamble`) |

**Renamed:** Yield Farm is Dividend Stock ($20M a turn, and it no longer withers when a Fate turns: with a Fate every round it
never lasted one; in the report it was never once sold). The Prospector is Brent Crude, an oil man (title The Wildcatter).

The set is 88: Traders 11, Assets 20, Fates 21, played Events 4, Calamities 8, Remedies 3, Relics 8, Graces 7, Locations 6.
Starters: Devotion gets Gold Bar, Index Fund, Junk Bond and Fine Art for Diamond Hands, Paper Hands, The Bell and Sacred
Geom8ry; Degen gets Garth (for the second Gambler), Racehorse and Pork Bellies for Paper Hands and the Enigma Machine.

12,000 starter games, seeds 424200+:

| | rounds | Devotion | openers |
|---|---|---|---|
| before | 9.8 | 48.3% | |
| after | 7.9 | 50.7% | 47% (Garth) to 55% (Saint GR80) |

**The game is two rounds shorter.** More Assets means more sales: the buy and sell slots are used. General Shuffle: 7.3
rounds (9.45 before); The Octobot opens at 66% there (72% before). In the report every new Asset sits inside the old range
(players holding one win 52% to 59%; Blue Chip is 61%, Savings Bond 47%). If nine or ten rounds was the right length, the
goal or the prices want a look.

Not done: faces and art for the seven new cards; Brent Crude's art (he is still drawn as a gold prospector); Dividend Stock's
art (still the farm); the vice named on each Trader.

## Companion cards and sets (2026-11-26)

The idea is Pokémon's: a card that does more when its partner is present, which is also the best reason for two players to
trade. On the designs: `companion` on each Trader, `set` on eight Assets; in the engine `comp()`, `setMate()`, `pairBonus()`.

| Trader | companion | together |
|---|---|---|
| Brent Crude | Oil Field Claim | gushes on one more face |
| Garth Gila | The Short | pays $150M |
| Saint GR80 | Pocket Saint | equipping it lights a candle |
| Eugene | Seed Round | blooms in two rounds |
| The Gambler | Racehorse | wins on one more face |
| The Influencer | Meme Coin | moons on two more faces |
| The Octobot · Connor · Virgil · Marisol · Byzantine General | Tech Stock · Perpetuals · Real Estate · Blue Chip · Savings Bond | sells for $50M more (placeholders) |

Sets, $50M more on each sale while two are held: Metals (Gold Bar, Quicksilver), Collector (Fine Art, Classic Car, Grail
Card), Income (Dividend Stock, Junk Bond, Stablecoin).

As built, 8,000 games: starters 7.7 rounds (7.9), Devotion 48.7% (50.7%), openers 47% to 54%; General Shuffle 7.1 rounds (7.3).
Left to chance the pairs seldom meet: 5% to 8% of sales carry a companion bonus, 4% to 6% a set bonus.

**Trading with the rival** is not built. Trial (`pt3-trial-pairs.mjs --trade 1`): at the start of a turn a player may sell
the rival one Asset from the portfolio or one card from the hand; the bots trade when it is worth $MIN more to the buyer, and
split the difference.

| | rounds | trades a game | driven by a companion or set | Devotion |
|---|---|---|---|---|
| General Shuffle, min $20M | 6.8 | 3.3 | 36% | |
| General Shuffle, min $50M | 6.9 | 0.9 | 76% | |
| starters, min $20M | 7.4 | 3.6 | 41% | 43.6% |
| starters, min $50M | 7.5 | 1.1 | 84% | 47.1% |

Without companions the bots still trade 2.6 times a game: Ethos, The Gambler's odds and three candles for a Grail Card
already make a card worth more to one player. With a $50M bar the trades are nearly all about a pair, and the starters hold.

Not done: the small symbol of the key card on the printed frame (RcanaCard3.jsx); rules of their own for the five placeholder pairs.

## The five other companions, the card medallions, and trading (2026-11-26, later)

**The five placeholder pairs have a rule of their own** (they were a plain $50M on the sale): The Octobot sells its Tech Stock
the turn it buys it (`fast`); Connor's wager pays double while he holds Perpetuals (`wager`); Virgil collects $10M rent a turn
from Real Estate (`rent`); Marisol pays $20M less for a Blue Chip (kind `cost`); Byzantine General's Savings Bond grows twice
as fast (`growth`). 8,000 starter games: 7.8 rounds, Devotion 50.3%, openers 47% to 55%.

**On the printed card** (RcanaCard3.jsx: `pair` and `set` on the model): a small medallion of the partner card on the text box's
top edge, at the right (a Trader shows their companion, the companion shows the Trader; the partner's subject art, or its
initials while it has none), and a set's diamond at the left. Not yet seen rendered; the faces want rendering again.

**Trading with the rival is built** (`trade: { min: 50 }` in RULES; `offerSale()`, `tradeWorth()`, `tradeStep()`; --notrade).
Once on your turn you may offer the rival one card at a price you name: an Asset from your portfolio, or a card from your
hand. They take it or leave it, and it uses none of the three actions. A person uses the Offer a card button; a bot offers at
the start of its turn, the card worth at least $50M more to the buyer, at the price that splits the gap, and buys when its
gain is no smaller than the seller's. A sale to the rival is a way of leaving the portfolio: a Short on that Asset pays.

8,000 games, bots: starters 7.7 rounds, Devotion 48.8% (50.3% without trading), 0.58 trades a game (a trade in 45% of games),
average price $113M; General Shuffle 7.0 rounds, 0.53 trades a game, $129M. About half the bots' offers are turned down.

## The bar: fuel as a temptation (2026-11-26)

Pokémon's energy, turned round: not something a Trader needs, but something they may give in to. No cards (the set is still
88): on your turn you may order one drink, or none, never the same one two turns running. A kick now, a comedown after; a
Trader's own drink (`prefers` on the design) has no comedown. The Octobot takes the same five as power boosts. `bar: true` in
RULES, `DRINKS`, `drink()`, `canDrink()`, `barStep()`; --nobar.

| drink | kick | comedown |
|---|---|---|
| Espresso | everything sold this turn brings $30M more | next turn: one card fewer, no buying |
| Energy Drink | two more actions, and sell what you buy this turn | next turn: one card fewer, no buying, ability off |
| Champagne | the next gamble wins on two more faces | the next sale brings $50M less |
| Whiskey | no Calamity can be played on you until your next turn | next turn: ability off |
| Sugar Rush | draw two cards | discard one at the end of the turn |

Their own: espresso Garth Gila, Marisol · energy drink The Influencer · champagne The Gambler, Eugene · whiskey Brent Crude,
Byzantine General, Connor · sugar rush Virgil, Saint GR80.

Trials (`pt3-trial-fuel.mjs`, 8,000 games each; "drinker" is a bot that drinks against one that never does, General Shuffle):

| | the drinker wins |
|---|---|
| fuel the Trader NEEDS (attached, ability off without it) | ability off on 19% to 23% of turns, a round longer: dropped |
| drinks as five cards, first kicks (an extra action) | 48.6%: an extra action is worth little |
| drinks as five cards, the kicks above, light comedowns | 50.6% |
| the bar, each drink once a game, light comedowns | 54.2% |
| the bar, one a turn, light comedowns, the bot free to repeat | 50.0%: it chained energy drinks and never bought; starter games ran 12 rounds |
| the bar, one a turn, light comedowns, never the same twice running | 60.8% |
| the bar, one a turn, the comedowns above, never the same twice running | 52.6% |

As built, 8,000 games: starters 7.2 rounds (7.7 with no bar), Devotion 48.9%, openers 43% (Byzantine General) to 57% (Brent
Crude), The Octobot 52%; General Shuffle, the drinker wins 54.0% against a player who never drinks, at six drinks a game.

## Two keywords renamed (2026-11-26)

**Epiphany** is the apparition keyword (Radi8 before): the same badge, the same gift, one more action and a Miracle.
**Synergy** is what a companion card or a set is called on the cards and at the table (the engine still says `companion` and
`set`). The printed faces carry the old badge until they are rendered again.

## The Synergy line on the card, and The Usual (2026-11-26)

A card with a Synergy and no keyword of its own prints it in the badge slot at the head of the text box (RcanaCard3.jsx): a
Trader's card says what the pairing does (`short` on the companion entry, 30 letters at most), the partner card names its
Trader, a set Asset its set. Apparitions keep Epiphany there and show their Synergy by the medallion alone.

A Trader's own drink is **The Usual**. Connor's is the Energy Drink now (it was Whiskey, which three Traders shared).

## The track: Racehorse and Prediction Market (2026-11-26)

Two racetrack cards, so they have Synergy: while its holder has Prediction Market open, their Racehorse wins on one more face
(6, 7 or 8; with The Gambler seated as well, 4 or higher). `venue` on the Asset, `synergy` on the Location, `atVenue()`. The
first Synergy between an Asset and a Location.

## Four drinks, and a shorter menu (2026-11-26)

Sugar Rush left the bar: it was the Energy Drink over again, and the menu was too much to read at the table. Its two Traders
have a new usual: Saint GR80 the Espresso, Virgil the Whiskey. The menu prints each drink on one short line (`menu` in DRINKS:
the kick, then what comes after), under a one-line rule.

## Three drinks (2026-11-26)

Coffee, an Energy Drink, or a Stiff Drink. Coffee is the Espresso renamed (the key is still `espresso`). The Stiff Drink is
Champagne and Whiskey in one glass: this turn your gambles win on two more faces, and no Calamity can be played on you until
your next turn; next turn the Trader's ability is off. Champagne's own comedown ($50M off the next sale) went with it.
The usual: Coffee for Garth Gila, Marisol, Saint GR80 · Energy Drink for The Influencer, Connor, Eugene · Stiff Drink for
The Gambler, Brent Crude, Byzantine General, Virgil.

## Synergy marks: portraits and four glyphs (2026-11-26)

Fifteen Synergies on 31 of the 88 cards: eleven Trader pairs, three sets, the track. At the table the words covered the card's
name and "synergy" told a new player nothing, so a card's Synergies are small round marks on its left edge: the Trader's
portrait on that Trader's own card, and a glyph for the rest (`SYNERGY_GLYPHS` in designs.js: an ingot for Metals, a picture
frame for Collector, a stack of coins for Income, a horseshoe for the track). Dim while the partner is missing, lit once it is
working; the words are in the tooltip and under the card when it is opened. The printed card uses the same glyphs in its left
medallion (it was one diamond for every set). A set pays on the NEXT sale while two are held, and the card and the rules now
say so ("hold two, next sale +$50M").

## The bar is a vending machine (2026-11-26)

The same rule (one drink a turn or none, never the same one twice running), behind a machine instead of a list: a button on the
table opens a modal drawn in code (`openVending()` in pt3-table.src.html), three cans behind the glass and a button for each;
press one and its can drops in about half a second. The drink you had last turn is SOLD OUT; your Trader's usual is ringed in
teal. For The Octobot it is a charging station. Art, when it exists, goes in `public/TCG/rcana/vending/`: `machine.webp` (the
cabinet, behind everything), `coffee.webp`, `energy.webp`, `alcohol.webp` (the cans, about 1:2, upright). Each drawn part stays
until its file is there. The idea came from a CodePen of a soft-drink machine; none of its code, pictures or brands is used.

## The vending machine, redrawn around the art (2026-11-26)

The modal no longer draws its own sign, glass, button panel or tray: `public/TCG/rcana/vending/machine.webp` (1448x1086) is the
machine, and the drinks standing on its two shelves are the buttons. Top shelf: `coffee.webp`, `energy.webp`. Bottom shelf:
`beer.webp`, `cocktail.webp`, `wine.webp`, all three the one alcohol drink (Stiff Drink), so the rules stay at three options.
Tap a drink to read its one line under the machine; tap it again and it falls to the tray and is yours. A drink you had last
turn is greyed out; your Trader's usual has a teal light under it. Positions are in `VEND_SHELF` in `pt3-table.src.html`
(`[drink, art file, centre x %, bottom %, width %]`). No rule or engine change. Edited in the source and in both built pages by
hand (the device shell was down); the next `npm run pt3:build` should reproduce them.

## A can on the desk: the vending machine as a hidden shield (2026-11-27)

The drinks' kicks and comedowns, and "the usual", are gone. The machine now sells cans, and a can is a narrow, one-shot shield
tied to the trinity:

- **Coffee** (Logos · insight): a fraud played on you fails (Rug Pull, Quantum Hack, Exit Scam).
- **Stiff Drink** (Pathos · nerve): a condition played on you fails (Bear Market, Tax Collector, Liquidity Trap, Scandal, The Inferno).
- **RL80 Energy** (Ethos · character): a strike does not land, so the Trader keeps their standing; the Calamity itself still lands.

Rules: taking a can is the "Play a card" action of the turn. It stands on your coaster, hidden from your rival (they see a can, not
which), and does nothing until the harm it covers arrives; you are asked before it opens, after the Sacred Heart and the Pathos
roll. One of each for each player in a game (`CAN_STOCK` in `pt3-sim.js`); a can on the coaster cannot be swapped; it never goes
flat. Buy your rival a drink: the same action puts one of your three on their empty coaster if they accept, and earns the halo.
The Octobot holds the same three as charges.

Table: the "Vending machine" button is gone. A round coaster in each Trader seat is where the can stands; yours opens the machine
while it is empty, and your rival's empty coaster is where you buy them a drink. The coaster is drawn in CSS (`.coaster` in
`pt3-table.src.html`) until there is art for it. The machine modal and its art are unchanged.

How it got here (12,000 bot games a setup, starter decks):

- `pt3-trial-lean.mjs`: each drink shifting two points onto its attribute. Safe, but the machine stopped mattering (a drinker beat
  an abstainer in 51.8%, against 58.6% for the drinks as built) and Coffee lost outright (47.7%). Not adopted.
- `pt3-trial-cans.mjs`: the cans. Visible cans deterred more than they blocked (Calamities played fell from 2.15 a game to 1.24
  with both players holding one); a hidden can did not, and its holder won about 54% when the can was free.
- In the engine, with the can costing an action, a bot that uses the machine beats one that never does in about 51 to 52%. If
  that proves too slight at the table, making the can free is the lever (take `can` out of the three in `catOf`).

Both trial scripts ran against the engine as it was on 2026-11-26 and will not run against this one unchanged.
Not built: the RL80 coin special editions and the pop-top collection (they wait for the wallet side of the game).

Later the same day: the desk is seen from above, so a can on a coaster is drawn as its lid (`.lid` and `.lid-<art>` in
`pt3-table.src.html`: yours in its drink's colours, a rival's in plain metal). A tap on the coaster shows the can from the side
(`showCan`), a rival's hidden one as a plain can. The lids are CSS placeholders until there is top-view art.

## A votive candle on the machine's shelf (2026-11-27)

The vending machine also sells one votive candle to each player in a game. Buying it is the "Play a card" action of the turn and
it lights at once, a candle like any other: one more winning face on the Hail Mary, the Trader back in good standing, three candles
at most. It is not a can: it never stands on the coaster, and it cannot be bought for a rival. With a can on your coaster, tap the
can and choose "Visit the vending machine" to reach it. The Octobot may buy one: it acquires the candle by paying, not by an act
of faith, and it is the only candle it can have (`canCandle` / `buyCandle` in `pt3-sim.js`).

Art: `public/TCG/rcana/vending/candle.webp`, cut out from Michelle's `tinyVotive.webp` (the dark background removed). It sits on
the top shelf with the Coffee and RL80 Energy (`VEND_SHELF` in `pt3-table.src.html`).

Sim (`pt3-trial-candle.mjs`, 12,000 games, starter decks): a buyer beats a non-buyer in 50.3%; the bots buy it in about six games
in ten, around round 3, a third of the time to get out of scandal; Hail Marys answered rise from 55% to 60%; Devotion and Degen
stay level; The Octobot gains nothing as an opener. Eugene gains (54% to 59% as an opener): the candle restores the good standing
The Narrative needs. A candle that had to stand unlit on the coaster for a turn was almost never bought, so it lights at once.

## One can and a candle (2026-11-27, evening)

The machine asked for too much reading and thinking: three cans, three lists of Calamities, a guess at what the rival holds, the
stock and no-swap rules, a hidden can and a prompt before it opened. For that, a can opened in about one game in three and a
player who used the machine won 50.5%. Now the machine sells two things, each with one sentence of rules.

- **A can** stops the next Calamity played on you. It opens by itself (after the Sacred Heart and the Pathos roll have had their
  chance), with no prompt, and is spent. **One can for each player in a game**, whatever the flavour (`CAN_STOCK`, `canLeft()`).
- **The votive candle**, as before: one a game, lit at once.
- Coffee, RL80 Energy and the Stiff Drink are the same can in different paint; Logos, Ethos and Pathos on them are flavour only.
  RL80 Energy no longer stops a strike (`canHolds()` is retired). Nothing is hidden: a rival's lid shows its colours.
- Buying your rival a drink is off (`CAN_TREAT = false` in `pt3-sim.js`; the code is still there). The bots did it in 2 to 3% of games.
- Table: one tap on a drink or the candle buys it (the tap-to-read, tap-again step is gone); the line under the machine says
  what the two things do. A toast and the coaster's flash say when a can has opened. The rules entry is five sentences.

Sim, 6,000 games a row, a bot that uses the machine against one that never does:

| | starters: user wins | can opens, a game | shuffle: user wins | can opens, a game |
|---|---|---|---|---|
| three cans (as it was) | 50.5% | 0.38 | 50.3% | 0.17 |
| one can, one a game (built) | 53.6% | 0.53 | 53.1% | 0.38 |
| one can, three a game | 54.0% | 0.79 | 53.2% | 0.45 |

With both players using it: 6.8 rounds (starters), Devotion 48%, going first 51%. **Calamities that land fall by about half**
(starters 1.21 a game to 0.68; General shuffle 0.80 to 0.32): nearly everyone buys the can, and it stops about half the Calamities
tried. If that makes Calamities too weak at the table, the levers are the can costing money, or stopping frauds only.
The earlier trial scripts (`pt3-trial-cans.mjs`, `pt3-trial-lean.mjs`) ran against older engines.

## Pick one: the can or the candle (2026-11-27, late; a trial at the table)

With one can and one candle, every bot bought the can (99% of games), so there was nothing to decide. Tried: the machine sells each
player ONE thing in a game, the can or the candle (`PICK_ONE` in `pt3-sim.js`; `false` goes back to one of each). The machine's
line reads "Pick one this game."

Sim, 6,000 games a row. It is not an even choice: the can is the better pick.

| | starters | General shuffle |
|---|---|---|
| bots free to choose: pick the can / the candle | 95% / 4% | 94% / 4% |
| a can-only bot against a candle-only bot | the can wins 55.8% | the can wins 51.7% |
| a candle-only bot against one that never uses the machine | 48.5% | 50.4% |
| a pick-one bot against one that never uses the machine | 53.4% | 52.0% |
| Calamities landing a game: pick one, both players / no machine at all | 0.86 / 2.20 | 0.38 / 1.27 |
| rounds: pick one / no machine at all | 7.0 / 7.6 | 6.7 / 7.0 |

No machine at all is `bar: false` in RULES (`--nobar`).

## The vending machine is a slot machine (2026-11-27, late)

Michelle's idea, after every "buy the thing you want" machine turned out to be either automatic or too much to read: the machine
malfunctions. You put money in and do not know what will drop. A Skinner box: who resists, who gives in?

- **$20M a go, once a turn, no action** (`SLOT` and `rules.slot` in `pt3-sim.js`; `canPull()`, `pull()`; `slot: null` brings back
  the pick-one machine). Every item on the shelf is the same button. The player is never shown the list.
- The d8 decides (`SLOT.table`):

| roll | what drops |
|---|---|
| 1, 2 | nothing: the machine keeps the money |
| 3 | the coins come back |
| 4 | a coffee: you read the next Fate until it is turned (`p.tip`, read by `foresees()`) |
| 5 | an RL80 Energy: one more action this turn |
| 6 | a beer: it stands on your coaster and stops the next Calamity played on you (a second one: the coins come back) |
| 7 | a votive candle, lit at once (a fourth: the coins come back). The Octobot's burns too: it paid for it |
| 8 | jackpot: $100M |

- The Gambler's Lucky Streak counts on this die (`SLOT.lucky`). A Miracle does not roll it again.
- The bots pull when they are behind (`GreedyBot.pulls()`).
- Table: tap your coaster, press anything on the shelf; the machine shakes, then plays out what dropped (`openSlot()` in
  `pt3-table.src.html`). The cocktail and the wine are on the shelf but never drop.

Sim (`pt3-trial-slot.mjs`, 4,000 to 6,000 games a row, starters unless said):

| | |
|---|---|
| a bot that always pulls against one that never does | 51.4% (General shuffle 49.4%) |
| pulls when behind, against never | 53.0% |
| always against when-behind | 49.8% |
| cash a pull, on average | about $3M lost |
| stake $30M (jackpot $100M): always against never | 46.9% |
| stake $30M, jackpot $150M | 50.7% |
| in a game where both always pull: a player who hit a jackpot wins / one who did not | 54.9% / 42.2% |
| Calamities landing a game: nobody pulls / both pull when behind / both always pull | 2.19 / 1.85 / 1.57 |
| The Gambler as an opener: nobody pulls / everyone always pulls | 48% / 53% |
| Eugene as an opener: nobody pulls / everyone always pulls | 49% / 56% |

So at $20M and $100M the machine is close to a fair coin over a game and a real swing inside one. Pulling every turn for seven
turns hits at least one jackpot in about six games in ten; if that is too often, the lever is the table (one more `eat`) with a
larger jackpot.

## The Black Swan shows its roll (2026-11-27, late)

Turned from The Fates, The Black Swan rolled out of sight: the Fate panel read the card and closed, the engine rolled, and only the
log said what the die showed (six times in eight, "the market shrugs"). Now the engine hands the roll to the table (`swanRoll` →
`eventResult.swan` in `pt3-sim.js`) and `showSwan()` in `pt3-table.src.html` shows the die tumbling, the number, who lost or
collected and how much, and waits for Continue. No rule changed.

## Trial: the vending machine as a card, with one effect (2026-11-28; sim only, nothing built)

Michelle's two ideas: a Vending Machine card of its own type in the deck (so the machine survives in a cards-only game), and one
effect for every drink, differing only in strength. Tried as: the drink stands on your desk and your next Asset sale pays that much
more (Hopium Hops +$20M, Coffee +$40M, Energy drink +$60M; a stronger drink replaces a weaker one). $20M a go, once a turn, no
action. d8: 1-3 nothing · 4-5 Hops · 6 Coffee · 7 Energy · 8 jackpot $100M. `pt3-trial-vmcard.mjs`, 4,000 games a row (about
1.5 points either way), starters unless said; "user" pulls when behind, against a bot that never opens or pulls.

| setup | user wins | machine open (round) | pulls a game | a pull is worth |
|---|---|---|---|---|
| no card, machine always there | 51.4% (shuffle 50.2%) | always | 3.2 | +$7M (-$7M cash, +$14M drinks) |
| card, opening is the Play a card action, 1 a deck | 47.6% | 43% (5.1) | 0.8 | +$6M |
| the same, 2 a deck | 48.4% | 66% (4.6) | 1.3 | +$5M |
| the same, 3 a deck | 47.6% | 77% (4.2) | 1.7 | +$6M |
| 2 a deck, drinks +$30/50/80M | 48.8% | 66% (4.6) | 1.3 | +$10M |
| card, free to open, 2 a deck | 49.5% (shuffle 51.3%) | 70% (4.3) | 1.5 | +$6M |
| card, free to open, 3 a deck | 50.7% | 81% (3.9) | 1.9 | +$7M |
| card, free to open, 2 a deck, +$30/50/80M | 50.4% | 70% (4.3) | 1.5 | +$11M |
| no card, always there, +$30/50/80M, pulls every turn | 54.7% | always | 7.0 | +$11M |

Opening it for an action is a losing play at every count: the action and the draw cost more than one or two pulls return. Only the
owner using it (2 a deck, an action to open) 49.0%, so shared or owner-only makes little difference to the numbers. Calamities land
as often as with no machine (about 2.1 a game). The bots open the drink on their first sale; a person holding it for a bull market
would do a little better.

## The machine's drinks do one thing; the Coach stays out of it (2026-11-28)

After a game with the first slot machine Michelle kept it always on at $20M (a fun, quick diversion; the card can wait for the
cards-only game) and asked to try the single effect for comparison. Built into the engine and /playtest3:

- `SLOT` now has `drinks: { hops: 20, coffee: 40, energy: 60 }` and the table 1-3 nothing · 4-5 Hopium Hops · 6 Coffee · 7 Energy
  drink · 8 jackpot $100M. A drink stands on your desk (`p.drink`, shown on the coaster) and your next Asset sale pays that many
  $M more (paid in `sell()`, like the Ethos bonus). A stronger drink replaces a weaker one; a weaker or equal one is wasted.
- The first machine (coffee reads the Fate, an extra action, a beer shield, a candle) is `SLOT_MIXED`: set `slot: SLOT_MIXED` in
  RULES to go back.
- Table: the shelf shows only the three drinks, weakest to strongest; the bottom shelf is empty. With a drink on your coaster a
  tap still goes straight to the machine on your turn.
- The Coach no longer suggests the machine (it had been recommending it every turn the player was behind). The bots still pull
  when behind.

Sim (`pt3-trial-slot.mjs`, 4,000 games): pulls when behind, against never, 51.9%; always against never 51.3% (General shuffle
49.3%); Calamities landing 2.1 a game, the same as with no machine.

## Trial: the Hail Mary burns the candles, and you can pray again (2026-11-28; sim only, nothing built)

Michelle, after a game: once the Hail Mary was used, mid-game, Graces and candles were noise. The sim agrees: a player lights 1.04
candles a game and only 0.13 of them after their prayer. Tried: the prayer puts your candles out (The Fountain's coin too); light
new ones and the Hail Mary is yours again. `pt3-trial-rekindle.mjs`, 5,000 games a row (about 1.4 points either way), starters.

| rule | candles lit after the first prayer | players who pray again | Devotion | Saint GR80 opens | rounds |
|---|---|---|---|---|---|
| once a game (now) | 0.13 | none | 50.2% | 53% | 7.33 |
| burn · 1 candle to pray again · $200M | 0.80 | 26% | 53.7% | 60% | 7.07 |
| burn · 2 candles · $200M | 0.83 | 17% | 53.4% | 60% | 7.15 |
| burn · 3 candles · $200M | 0.87 | 10% | 51.7% | 57% | 7.23 |
| burn · 1 candle · later prayers pay $100M | 0.83 | 27% | 51.1% | 57% | 7.19 |
| burn · 2 candles · later prayers pay $100M | 0.85 | 17% | 51.0% | 58% | 7.24 |

General shuffle (2 candles, $200M): candles after the first prayer 0.12 to 0.75; rounds 6.68 to 6.52; The Octobot opens 69% to 63%.
Every version brings the candles back (six times as many after the first prayer). A full $200M for later prayers tilts to Devotion;
$100M does not. Saint GR80 gains in all of them (his Vow pays on every candle, and more are lit): the Vow would need a trim.

## The prayer burns the candles (2026-11-28, built)

Adopted from the trial above: `rekindle: { need: 1, later: 100 }` in RULES (`REKINDLE`; `rekindle: null` is once a game again).
Praying the Hail Mary, answered or not, puts all your candles out and The Fountain's coin with them. Light one and you may pray
again. The first prayer pays $200M, any later one $100M (`hailPay()`, `canHail()`, `p.prayers` in `pt3-sim.js`).

Saint GR80's Vow pays **$10M a candle** (it was $15M; `PT3.monje.vow`, and his line in `trinity.js`). With more candles being lit
he opened at 57% on $15M; at $10M 55%, at $5M 53% (5,000 games each).

As built, 5,000 games: starters 7.20 rounds, Devotion 50.7%, going first 52.9%; a player prays 1.18 times a game (53% answered),
lights 1.74 candles (1.04 before), and 27% of players pray twice or more. General shuffle: 6.55 rounds, The Octobot opens 65%
(69% before), Saint GR80 40%.

Table: the desk reads "Light a candle to pray again" once the candles are out, and shows what the next prayer pays; the prompt and
the result both say the candles burn; a rival's line reads "Hail Mary: candles out". Rules entry rewritten.

## Decluttering, and Exit Scam needs an Asset (2026-11-28)

- The Fates panel: its instruction line shows in round 1 only, and goes when the card is turned.
- The RL80 NEWS strip is off the table (`NEWS_STRIP` in `pt3-table.src.html` brings it back).
- The starting-Trader picker shows the card and "View card" only; the name, numbers, pitch and Synergy lines under it are gone.
- The opening prayer: its instruction goes once the dice roll; the headline is "A tie" or whose prayer is answered, not the rolls.
- **Exit Scam can only be played on a rival who holds an Asset** (`needsAsset` on the design, read by `canHit()`; cold storage
  counts). It was a plain $75M cash hit, and the Bot played it on Michelle before her first turn. 5,000 games: Degen 48.8%
  (49.3% before), 7.18 rounds; about the noise.

## The final turn is announced (2026-11-29)

The round is always played out before the win is read (`finishRound`), so a player who reaches $1 billion first in the round saw
nothing happen: they finished their turn, the Bot took its own, and only then was a winner named. The rule stays (6,000 games:
going first wins 52.0% with the round played out, 58.0% if the game ends with the turn; General shuffle 55.9% and 61.4%), and the
table now says so (`finalTurn()` in `pt3-table.src.html`): a notice when anyone reaches the goal ("... gets one last turn to catch
you" / "You get one last turn: finish with more ... to win"), "Final turn" beside the round, the turn line, and the Coach telling
a player who holds their billion to end the turn.

Also on 2026-11-28: Assets are invested in, not played (Coach and card menu); an Asset cannot be given away (`gift` in
`legalActionsAll`), and the give button under a card is small; the rules panel was brought up to date (cut cards out, Special
Offer, Pocket Saint, eleven Traders, selling is its own action, trading, Synergy, the Prediction Market and the Pawn Shop in).

## Trading with the rival is off; the rival's holdings stay in view (2026-11-29)

- **Trading is dropped** (`trade: null` in RULES; `TRADE` is the old setting). Michelle forgot it existed over several games. Two
  bots traded 0.5 times a game (in four games in ten); with it off, 5,000 games: 7.25 rounds (7.18 with), Devotion 52.1% (51.2%),
  going first 52.6% both ways. The "Offer a card" button hides itself and the rules no longer mention it. Giving a card (not an
  Asset) for the halo stays.
- **With your desk out, the rival's panel shows what they hold**: small cards for their portfolio, Relics and Location under their
  cash line (`.rival-mini`), cold storage dimmed, a Short outlined; tap one to see it large.

## The Short joins the starter decks (2026-11-29)

The Short was in neither starter deck (one copy in the General shuffle's 88), so Michelle never saw it, and Garth Gila's own
card was missing from his deck. Now: **Degen two Shorts** where its second Bear Market and second Exit Scam were; **Devotion one**
where its Tax Collector was. 6,000 games a row:

| | Degen | Devotion | Shorts played a game | Calamities landing | rounds |
|---|---|---|---|---|---|
| before | 48.4% | 51.6% | 0 | 1.98 | 7.25 |
| Degen 2 only | 48.0% | 52.0% | 0.62 | 1.65 | 7.06 |
| Degen 1 (for a Bear Market) | 47.1% | 52.8% | 0.34 | 1.78 | 7.17 |
| Degen 2, Devotion 1 for Rug Pull | 49.9% | 50.1% | 0.78 | 1.49 | 6.96 |
| Degen 2, Devotion 1 for Tax Collector (built) | 49.8% | 50.2% | 0.79 | 1.46 | 6.93 |

About half the Shorts played pay. The cost is fewer Calamities (three fewer in the two decks).

## The vending machine in 3D (2026-11-29)

Michelle's model, `public/models/vendingMachine.glb` (Blender, Draco, 6,230 triangles, 790 KB), is the machine in the modal now.

- `public/playtest3/vending3d.html` draws it with three.js (a hand-written static page; `pt3:build` does not touch it) and
  `openSlot()` in `pt3-table.src.html` shows that page in an iframe. They talk by postMessage: the page reports `vm-ready` and
  `vm-press`; the table sends `vm-shake` and `vm-result`. The game still decides what drops.
- three.js 0.185 is served from `public/vendor/three/` (copied from node_modules: the module build, GLTFLoader, DRACOLoader and
  its decoder, RoomEnvironment), so the page needs no network.
- Names the page relies on in the .glb: `Button_*` (pressing any of them puts the money in), `Hopper_HopiumHops`,
  `Hopper_Coffee`, `Hopper_Energy`, `Hopper_Liquidity80` (hidden until that drink drops into the hopper) and `Coin` (it goes into
  the slot on a press; twelve copies pour out on a jackpot). The window glass (`mat24`) is made clearer in code.
- If the page has not reported ready in nine seconds, or WebGL will not start, the drawn machine takes over. `VEND_3D = false`
  in the table source always shows the drawn one. Opened by itself (`/playtest3/vending3d.html`) the buttons cycle through every
  result, for looking at the model.
- Open: the model has a fourth drink, LIQUID80, with its own button and hopper can. The game has three drinks, so nothing drops it yet.

### The 3D machine: size, light, coin (2026-11-29, later)

- **Size:** the view leaves out the bottom fifth of the cabinet (`CROP` in `vending3d.html`), and on a wide window the caption and
  "Walk away" stand beside the machine so it has the window's whole height (`.vend.is3d` in `pt3-table.src.html`).
- **Light:** the .glb carries no lights (its extensions are Draco, emissive strength and WebP only; Blender's "Web Shelf Light"
  objects were not exported). Until it does, `vending3d.html` hangs three warm point lights at each of the model's "Warm Strip"
  bars and one in the hopper, under low neutral-tone-mapped room light. If a re-exported .glb has lights of its own (glTF export >
  Include > Punctual Lights), those are used and the code's shelf and hopper lights are skipped.
- **Coin:** the `Coin` waits hidden at the top of the coin unit (`COIN-DR0P`). When a coin comes back (a jackpot, or a refund in
  the mixed machine) it drops onto the unit's ledge; on a jackpot twelve copies also pour into the hopper.

## The shrine: candles you can see (2026-11-29)

Candles were a number ("2 candles"). Now each player has a shrine of three votives (`shrineHTML()` and `.shrine` / `.votive` in
`pt3-table.src.html`; art `public/TCG/rcana/vending/candle.webp`): under your Hail Mary button, and smaller on the rival's panel.
A lit candle glows with a flickering flame; an unlit one is a dim glass with the painted flame clipped off. A candle flares as it
catches. When the Hail Mary burns them, they stay lit behind the prayer's panel and let go a wisp of smoke once it closes.
The Fountain's extra winning face is not shown on the shrine; the odds line under it still counts it.

### The 3D machine: Blender's lights, and the holes behind the drinks (2026-11-29, 22:15)

Michelle re-exported the .glb with Punctual Lights (nine warm spots, "Web Shelf Light", 36 to 54 cd). Three things in `vending3d.html`:

- **The new file was not being fetched.** The browser kept the earlier .glb. It is now fetched with `cache: 'no-cache'` and handed
  to `GLTFLoader.parse`, so a re-export shows on the next open.
- **Blender's lights are used, scaled** (`LIGHT_SCALE = 0.012`, range 1.2 m, soft cone edge): at their exported candela they would
  burn out a can ten centimetres away. With lights in the file, the code's own shelf lights are skipped; its hopper light stays.
- **Holes behind the drinks.** Most of the model's materials are single-sided, so the cabinet's inside walls, seen from behind
  through the window, were not drawn and the page showed through. Every material is drawn double-sided now, as Blender's viewport
  does. With solid walls behind it, the glass material (`mat24`, exported at 40% grey) is thinned to 10%, the window pane to 5%.

### A simpler cabinet (2026-11-30)

Michelle replaced `vendingMachine.glb` with a simpler machine: a cream cabinet, three drinks (RL80 Energy, Liquid80, RL80 Coffee),
three buttons, no coin unit, and no lights in the file (the emissive tubes and "Warm Strip" bars only). In `vending3d.html`:

- **The view is fixed**: no turning with the pointer (`VIEW_YAW`, `VIEW_PITCH`).
- **Light:** with no lights in the file, each "Warm Strip" gets four warm lights below and in front of its row (so labels are lit
  from the front) and one at the strip; the strip in the hopper lights the hopper. Sized from each strip's own width.
- **Glass** is found by what it is (any see-through sheet the size of a pane, and `mat24`), not by name, and thinned to 6%: the new
  cabinet's glass (33% and 26%) had brought the film back.
- **No Hopium Hops can in this model.** A drink with no `Hopper_` can falls as the nearest one there is: Liquid80 for Hopium Hops.
  The game still calls its weakest drink Hopium Hops. Open: rename it Liquid80?
- No `COIN-DR0P` in this model, so no coin lands in a tray; a jackpot still pours the coins into the hopper.

## Machine: dials, effects, sounds, neon sign, and a file that mends itself (2026-11-30)

- **Tuning page**: `/playtest3/vending3d.html?tune`. Dials (exposure, shelf, room, glass, glow, neon) save in the browser
  (`rl80.vending3d.tune.v2`); the Effects buttons play every outcome (drop per can, eats the coin, jackpot, coin back, shake).
- **Shelf lights**: when the .glb carries no lights, four small spotlights per `Warm Strip` are aimed at the products. They were
  missing for a while because GLTFLoader renames `Warm Strip` to `Warm_Strip`; the match now accepts both.
- **Sounds**: `public/playtest3/vm-{coin,rattle,drop,nothing,jackpot}.mp3`. Coin on the press, rattle during the wait, then
  drop / nothing / jackpot (coin again for a refund). The wait is 1.4s (`VEND_WAIT` in the table, `WAIT` in vending3d.html).
- **Neon signs** (any strong emissive that is not a Warm Strip, e.g. `Sad_Happy_Faces`): three.js has no bloom here, so each tube
  gets soft additive halo shells and a small coloured light, and a glass sleeve around it is thinned so the core shows. The
  `neon` dial is separate from `glow` (the strips), so dimming the strips no longer dims the sign.
- **Mending**: an export whose texture has no image used to stop the whole model loading (the game then fell back to the drawn
  machine). `mendGLB()` borrows the image from a sibling material of the same name, or drops the texture, and lists what it did
  on the tuning page and in the console. Fix at source in Blender: the `VendingMachine_Albedo` material has an image missing.

## The button matters, $5M a go, Liquid80, and the tray lights up (2026-11-30, late)

- **Your pick**: the machine's three buttons are the three drinks. The d8 now reads eat ×3 · other ×2 · pick ×2 · jackpot
  (`SLOT.table`): on `pick` the drink you pressed drops, on `other` one of the other two. `{ t: 'pull', pick }`; a bot presses
  `SLOT.botPick` (Energy). The model's names say which is which (`Button_Coffee/Liquid80/Energy`, `Hopper_*`): nothing to rename.
- **Price**: $5M (`stake: 0.5` coins), to match the tags on the shelves. `SLOT.price` takes a price per drink, in coins.
  `SLOT_BLIND` is the machine before ($20M, button ignored).
- **Hopium Hops is Liquid80** (+$20M). Its lid on the coaster still borrows the old can's picture (`PULL_ART.liquid80`).
- **Tray flare** (vending3d.html, `FLARE`): a lamp in the hopper, dark until a drink or a jackpot lands; it flares, then settles.
- **Sim** (`pt3-trial-pick.mjs`, 3,000 games, B always plays the machine, A never):
  before ($20M) B wins 52.8% · $5M flat: Liquid80 60.5%, Coffee 61.9%, Energy 62.9% · $5/10/15M: 60.5 / 58.6 / 56.7% ·
  $5/15/30M: 60.5 / 55.3 / 47.2%. At $5M the $100M jackpot alone pays for the go ($8M profit in coins a go, before any drink).
  With the jackpot at $50M: Energy 59.7%, Liquid80 57.2%; at $25M: 57.8% / 54.5%. NOT YET DECIDED: jackpot size and prices.

## Trial: a drink for each attribute (2026-11-30, late; not the rule)

Michelle's idea: tie each drink to one of the Trader's three attributes (perhaps renamed Liquidity · Insight · Nerve or Heart).
`SLOT_ATTR` in pt3-sim.js (off; `RULES.slot` is still `SLOT`): Liquid80 lends Ethos, Coffee Logos, Energy Pathos. Trial script
`pt3-trial-attr.mjs`; $5M a go, jackpot $50M, 2,000 to 2,500 games a line (so ±2 points is noise). A never plays the machine.
- Machine with no drink effect at all: B wins about 49%.
- +1 until the end of your next turn: 49.4 to 49.7%. +2: 50.1 to 50.6%. +3: Liquid80 53.1, Coffee 52.3, Energy 50.7.
- Kept until the next drink replaces it: +1 about 51%; +2 Liquid80 52.6, Coffee 52.0, Energy 53.2.
- For good, +1 a drink, up to +3 on an attribute: Liquid80 54.1, Coffee 54.2, Energy 53.7.
- One drink against another: 48.6 to 50.6% in every version. No button is the right one every time.
A go drops a drink half the time, so about 3.4 drinks a game: a boost that lasts one turn is too small to notice.

## Built for play: a drink is a point of an attribute, for good (2026-11-30, late)

`RULES.slot` is `SLOT_ATTR` now (`SLOT` brings the sale-bonus drinks back): Liquid80 Ethos +1, Coffee Logos +1, Energy Pathos +1,
for the rest of the game, at most +3 on one attribute from drinks (`p.sips`; `Game.sip(p, attr)`). The points belong to the
player, not the Trader at the desk; the Ethos point still needs good standing to pay. $5M a go; jackpot $50M (as in the trial).
The coaster's tag lists the points ("Ethos +2 · Logos +1"). The Trader faces still print the base numbers and the old names:
renaming the attributes (Liquidity · Insight · Nerve/Heart) waits on Michelle's playtest.

- **The game waits at the machine** (2026-11-30): `hooks.onPull` holds the engine until the machine window is closed, so a pull made as the last thing in a turn no longer lets the next Fate turn over it.

- **Black Swan roll, again** (2026-11-30): in `showSwan` the two statements that put the die and the outcome line into the notice had ended up inside a comment, so the notice opened empty. Restored.

## Trial: a market that moves every round, and volatility (2026-11-30, late; not the rule)

Michelle's question: should an Asset's sale price be printed and certain? Today 8 of the 20 Fates move every sale price for the
round (bull, moon, squeeze +$50M; Fire Horse +$75M; God Candle +$100M; Sell-Off, Flash Crash -$50M; Holy Roller either way) and
12 say nothing. `pt3-trial-market.mjs` gives the 12 an arrow too (7 down, 3 up, 2 flat) and, with `rules.vol` (new, off: how much
of the market an Asset feels), makes Savings Bond, Stablecoin, Dividend Stock, Real Estate ignore it and Meme Coin, Tech Stock,
Perpetuals, Oil Field Claim feel it twice. 1,500 games a line.
- Today: 6.98 rounds · 1.28 lead changes · behind at round 4 yet wins 38% · first player 53.0% · 60% of sales in a flat market.
- Every round moves (new arrows ±$25M, ±$50M, ±$100M): rounds 6.8 to 6.9, lead changes 1.3, comebacks 37 to 38%: nothing breaks.
  Only 13 to 14% of sales are in a flat market.
- All market Fates at ±$100M with volatility: 6.31 rounds, comebacks 37%.
- A bot that will not sell into a falling market beats the ordinary bot 46 to 51% in every version: WAITING DOES NOT PAY.
  One sale a turn in a seven-round race: a turn spent holding costs more than the swing it avoids.
- **Second run: more than one sale a turn** (`rules.sells`, new, 1 is the rule). The patient bot against the ordinary one:
  today's Fates: 50.1% (1 sale) · 49.9% (2) · 50.4% (any number). Every round moves ±$50M: 48.5% (1) · **53.2% (2)** ·
  54.4% (any) · 54.9% (any, with volatility). Rounds 6.75 (6.98 today); lead changes 1.24 to 1.26; comebacks 35%.
  WAITING PAYS once a held Asset can be sold alongside another next turn. Two sales a turn gets nearly all of it.

## Trial: a die on every sale (2026-11-30, late; not the rule)

Michelle: "When the trader is ready to sell, they roll the d8 to determine profit or loss and by how much." `rules.sellRoll`
(new, off) and `pt3-trial-selldie.mjs`, 2,000 games a line; about 8 sale rolls a game (4 a player). The gamble cards keep their roll.
- mild (-50 -25 0 0 0 0 +25 +50): swing $19M a sale · the luckier player wins 55% · rounds 6.94 · comebacks 40%.
- wide (-100 -50 -25 0 0 +25 +50 +100): $42M · 62% · 6.88 · 37%.
- share (x0.5 x0.75 x1 x1 x1 x1 x1.25 x1.5): $24M · 60% · 6.92 · 39%.
- boom or bust (x0 x0.5 x1 x1 x1 x1 x1.5 x2): $47M · 66% · 6.87 · 36%.
Nothing breaks. The die adds chance, not a decision: there is nothing for the seller to do about it.

## Trial: the sale die as an offer (2026-11-30, late; not the rule)

Michelle: the roll should be an offer, leaving the Trader the option to hold. `rules.sellRoll.offer` (take it, or hold: the Asset
stays), `.shop` (holding does not spend the turn's sale: ask about another Asset; one offer an Asset a turn), `.twice` (Logos that
high rolls two and keeps the better); `policy.takeOffer`. `pt3-trial-offer.mjs [--shop]`, 1,500 games a line. A bot with a holding
habit against one that always takes the offer (two that always take: 48.2 to 48.7%, the seat's own lean):
- mild (±$25/50M): holding never pays (46.1 to 47.7%; with shop 47.4 to 48.5%).
- wide (to ±$100M): hold only the -$100M face 50.5% (shop 50.9%) · hold every offer under the printed price 47.6% (shop 51.2%).
- boom or bust (x0 to x2): 50.7 to 50.9% (shop 51.8 to 52.0%); with Logos 4 rolling two, 52.1% (shop 53.0%).
Rounds 6.5 to 6.9; comebacks 36 to 40%; the luckier roller wins 55% (mild), 62% (wide), 67% (boom or bust).

## Built for play: the market's offer (2026-11-30, late)

`RULES.sellRoll = SELL_OFFER` (`null` brings the printed price back): faces -100 -50 -25 0 0 +25 +50 +100 ($M), `offer`, `shop`.
Selling an Asset rolls the d8 and opens "The market's offer" (`showOffer` in the table; `policy.takeOffer`): Take, or Hold. A held
Asset stays, cannot be offered again that turn (`a.heldTurn`), and the turn's sale is not spent. The bots hold only on the -$100M
face. Ethos, the round's market and a drink still add on top; the gamble cards keep their own roll. Menus read "Get an offer:
about $X". The Asset faces still print the price as before: it is now the price the offer moves around.

## Machine motion dials (2026-12-01)

On `/playtest3/vending3d.html?tune`, with the lighting dials (saved in the browser the same way): `shake` 0.4 (1 was the first
shake) · `energyFrom` 0.085 (the Energy bottle's drop starts lower; 0.12 poked through the hopper's top) · `coinY` -0.05 m (the
jackpot coins rest lower, and no longer pile at random heights) · `door` 90 degrees: the model's `Door` swings inward about its
top edge 0.7s after a drink lands (1.45s after a jackpot) and shuts when the next coin goes in. Defaults are in `TUNE_DEFAULTS`.

- 2026-12-01: defaults now exposure 1.4, coinY -0.075 (Michelle); new dial `shakeRate` 0.5 (the shake is half as fast).
- 2026-12-01: shake 0.25, shakeRate 0.7; the jackpot pours 24 coins (was 12), 40ms apart so it takes about as long.

- **Attributes beside the machine** (2026-12-01): `.vend-attrs` in `openSlot` lists the Trader's three numbers as they stand (own + drinks), what each is worth now, and which drink raises it ("1 of 3 drunk"; red when the machine can give no more). It updates when a drink lands. Played through in the browser: pressed Energy, Liquid80 dropped, Ethos 4 to 5.
- 2026-12-01: the idle caption at the machine is gone; "Walk away" is "Never mind"; the machine frame is 80/100 (was 66/100), so the cabinet draws about 20% larger; the Ethos row says when a scandal stops it paying.
- 2026-12-01: **the attribute rows are buttons** (`li[data-pick]` in `.vend-attrs`): a tap presses that drink, for phones where the cabinet's own buttons are small. They dim once the turn's go is spent. Under a narrow window the machine frame is `100dvh - 21rem` tall (was 10.5rem) so the panel and "Never mind" fit beneath it.
- 2026-12-01: the panel beside the machine is **the triangle from the Trader's face** (Ethos top, Pathos lower left, Logos lower right), each corner the number as it stands (a cyan "+n" badge for drinks) and a button for its drink; what the number is worth is the tooltip. (The list of rows it replaces is in git history / PLAYTEST3 above.)

## The Fates, simplified (2026-12-01)

Michelle asked whether the Fates should go back into the players' decks, for less complexity. Kept as a shared deck (a market that
lasts a round, reading the next Fate, one a round, and no "fires when drawn" all depend on it); the handling was cut down instead:
- **The Fate turns itself** (`showFate`): the window opens, the card flips, Continue. No "Turn the card", no "turned by", no count.
- **Dice Fates roll in the same window**: The Black Swan and The Holy Roller (whose roll was never shown before) tumble the d8
  under the card's text and say what came of it (`S.fateOpen`, `finishFate` from `onEvent`). `showSwan` remains for the case where
  the Enigma Machine could intercept, when the window closes before the engine decides.
- **The Fates band is one line**: the card, its name, a small Bull/Bear/offer tag, its text. The deck, the count and "next round,
  face down" are gone; the next Fate shows only to a player who can read it. The band is hidden until the first Fate.
For the cards-only game: "At the start of each round, flip the top Fate; it applies to everyone."
- (The Enigma Machine is out of the set, so that fallback never happens in play; the check is only there in case the card returns.)

- 2026-12-01: **no giving away Opportunities** either (a played Event: Seed Round, The Short, The Inheritance, The Ponzi). Gifts are Relics, Graces, Remedies, Traders and Locations now.

## Trial: Liquidity as a head start; the roll decides who goes first (2026-12-01; not the rule)

Michelle: "Roll the die - highest number goes first"; rename the attributes Liquidity · Insight · Nerve; Liquidity is the money a
Trader starts with ($50M a point, say), aiming at even odds for every Trader. `prayer.liq` / `.base` / `.candles` in pt3-sim.js
(off), `pt3-trial-liquidity.mjs`, 5,000 games a line; win rate of each opening Trader (about ±3 points each).
- Today (prayer $200M / $100M + 2 candles): Traders 45 to 54% · first player 52.6% · 6.69 rounds.
- $50M a point, sale bonus kept: 36 to 64% (GR80 64, Influencer 61; Connor 37, Octobot 36). Liquidity counted twice.
- $100M each, no head start, sale bonus kept: 40 to 58%; first player 55.1%.
- $50M a point, NO sale bonus: 40 to 59%. $50M + $25M a point, no sale bonus: 41 to 54%, first player 55.7%, 7.78 rounds.
- **$100M + $25M a point, no sale bonus, 2 candles to the player who goes second: 46 to 56%** (Eugene 56, the rest 46 to 52) ·
  first player 51.6% · 7.33 rounds. With $50M + $25M: 47 to 56%, 7.62 rounds. With one candle: first player 54.2%.
Open: with no sale bonus the Liquid80 drink needs a new job (a point of Liquidity as cash, $25M?). Not simulated.

## Built for play: the opening roll, Liquidity · Insight · Nerve, Liquid80 is cash (2026-12-01)

- **The opening roll** (`PRAYER = { liq: 2.5, base: 10, candles: 2 }`, `RULES.liquidity: true`; `PRAYER_WINDFALL` + `liquidity:
  false` is the opening before). "Roll the die. Highest number goes first." The other player starts with two candles lit. Each
  player starts with $100M + $25M a point of their opening Trader's Liquidity ($125M to $200M). The Octobot still goes first.
- **The attributes are Liquidity · Insight · Nerve** at the table and on the cards (keys still `ethos`, `logos`, `pathos`;
  `ATTR_NAME` in the table and in RcanaCard3.jsx). Liquidity no longer adds to a sale. An earned halo still pays $10M a sale.
- **Liquid80 is a cash infusion**: d8 x $10M at once (`lastPull.cash`). Coffee and Energy still give a point (Insight, Nerve), up to 3.
- Sim, 5,000 games: Traders 44 to 55% (Eugene 55, Influencer 53 ... Octobot 47, Connor 44; before: 45 to 54%) · first player 50.7%
  · 7.21 rounds (6.69). Machine, 2,500 games a line, against a rival who never plays it: Liquid80 55.9%, Coffee 54.4%, Energy 54.4%;
  Liquid80 beats Coffee 51.5 / 48.5 and Energy 53.2 / 46.8.
- **Card text changed** (re-render needed): the triangle's labels on every Trader face (LIQUIDITY / NERVE / INSIGHT), Byzantine
  General ("...fails against your Nerve"), Pocket Saint ("One more Nerve").
  `npm run rcana:faces -- --frame 3 el-unicornio el-gato la-investigadora el-monje el-diablito the-celebrity abuela garth-raider brent-crude byzantine-general octobot pocket-saint` then `npm run pt3:build`.

## A good deed lights a candle; the halo is gone (2026-12-01)

Michelle: the earned halo is not shown anywhere on the table, and nobody knows what it means without the rules. `RULES.deedCandle:
true` (`false` brings the halo back): giving your rival a card they accept, or clearing a Calamity from their desk, lights one of
your candles (`earnHalo()` now lights it; `canDeed()`: once a turn, a Trader that prays, fewer than three lit). Nothing adds to a
sale price any more. Button: "Give to BOT · lights a candle if they accept"; the Trader seat prompts it while a deed would count.
`pt3-trial-deed.mjs`, 5,000 games: halo / no reward / candle are the same to a decimal (7.2 rounds, Devotion 51%, Traders 44 to
55%, 1.8 candles a player) because the bots give a gift once in 25 games. THE SIM CANNOT SAY what a person who gives often does to
the Hail Mary: the bot accepts a gift only when the card is worth $25M or more to it, which is the brake.

## Limit Order replaces The Offering (2026-12-01)

Michelle asked which category most needs a card (Opportunities: four of eight became Fates; Remedies next) and picked Limit Order.
`D('limit', 'Limit Order', 'event', 0, { played: true, limit: true })`, number 75, face id `limit-order` (art landed 2026-12-01; the table
draws it in the code frame until a face is rendered). One in each starter deck where The Offering was; La Ofrenda is kept on
file in designs.js. It is not played as an action: when the market's offer is on the table for an Asset you are selling, the
offer window has a third button, "Play Limit Order: roll again, keep the better" (`policy.useLimit`; the bots play it on any
offer under the printed price). You may still hold afterwards. Free. Degen now has no Grace.
Sim, 5,000 games: Devotion 52.1% (51.0%), 7.21 rounds, Traders 44 to 55%, candles 1.55 a player (1.86).
- **Limit Order works as a sell limit** (2026-12-01, later; Michelle: "Isn't a limit order automatically fulfilled at a specified
  price?"). No second roll: when the offer is under the Asset's price, play it and the sale fills at the price (the die is
  ignored; the round's market still applies). The offer window's third button reads "Play Limit Order: sell at $X" and shows only
  for an offer under the price. 0.35 played a player a game, $59M recovered on average; Devotion 52.3%, 7.23 rounds, Traders 43 to 54%.
  Face text: "When the market offers less than the printed price, sell at the printed price." (re-render `limit-order`).

## Survey: which cards pull their weight (2026-12-01)

`pt3-trial-cards.mjs` (3,000 games, starter decks): of the times a card is drawn, how often the bots then use it. Least used:
The Rosary 12% · Miracle Tortilla 24% · Sacred Heart 33% · Exit Scam 33% · Pocket Saint 38% · The Nativity 42% · The Chart
Cathedral 43% · Dashboard Mary 46%. Devotion carries six Relics for two slots. Lowest Asset: Meme Coin 61%. (Limit Order shows
0% only because it is not played as an action.) "Wins when used" is confounded for Calamities: trailing bots play them.

## Trial: stronger effects for the weak cards (2026-12-01; rules.buff, all off)

Michelle would sooner strengthen The Rosary, The Chart Cathedral, The Stimulus (and perhaps The Inferno) than cut them; Pocket
Saint can go (Stop Loss proposed in its place: a Relic, the market's offer is never worse than $25M under the price).
`pt3-trial-buff.mjs`, 3,000 games (starter decks), with the bots taught to value the new effects:
- As it is: 7.19 rounds · Devotion 52.6% · Hail Marys 1.15 a player.
- The Rosary keeps one candle through a prayer: used 48% of the times drawn (12%) · Devotion 52.4% · Hail Marys 1.17.
- The Chart Cathedral rolls two offers: its users win 54% (51%) · Devotion 53.1%; with the candle pay as well, 57% and 53.8%.
- Stop Loss for Pocket Saint: used 55% (37%) · Devotion 52.9%.
- The Inferno as debt ($20M a turn): no change to speak of.
- The Stimulus pays $50M (General shuffle): used 83% (11%).
- All five: 7.24 rounds · Devotion 52.6%. Nothing breaks; nothing becomes a must-have.

## Built: The Rosary, The Chart Cathedral, The Stimulus strengthened; Stop Loss for Pocket Saint (2026-12-01)

`RULES.buff = BUFF = { rosary: 'all', catedral: 'both', stimulus: true }` (`{}` is the cards as they were).
- **The Rosary**: your candles do not burn when you pray the Hail Mary (it still draws a card for each candle lit).
- **The Chart Cathedral**: while open, the market makes you two offers and the better stands (the window says both rolls); it still
  pays $25M on anyone's candle.
- **The Stimulus**: collect $50M (`pays: 5`); clears a Bear Market, Tax Collector or Liquidity Trap if one is on your desk. Always playable.
- **Stop Loss** (`D('stoploss', ..., { stop: 25 })`, number 63, face id `stop-loss`, art landed 2026-12-01): a Relic; the offer is never worse
  than $25M under the price. One in Devotion where Pocket Saint was (Pocket Saint is kept on file).
- **Saint GR80's Synergy moved to The Rosary** (it was Pocket Saint): equipping it lights a candle.
- The Inferno is unchanged (`buff.infierno` debt is there to try: $20M or $50M a turn moved nothing).
- **Balance, 3,000 to 4,000 games: Devotion 55 to 56% (52.6% before today's cards), Traders 41 to 57% (GR80 57, Connor 41).**
  One swap brings it back: The Stimulus for Liquidity Trap in the Degen deck gives Devotion 53.2%, Traders 41 to 54%. NOT APPLIED.
- Re-render: `npm run rcana:faces -- --frame 3 rosario chart-cathedral the-stimulus stop-loss el-monje limit-order` then `npm run pt3:build`.
- **Applied (2026-12-01)**: The Stimulus is in the Degen deck where Liquidity Trap was (the Trap stays in the set and the General shuffle).
- **Saint GR80's Synergy tested** (2026-12-01, 5,000 games a line): with The Rosary (as built) Devotion 53.2- **Saint GR80's Synergy tested** (2026-12-01, 5,000 games a line): with The Rosary (as built) Devotion 53.2%, GR80 54%; moved to
  Stop Loss 53.0%, GR80 53%; no Synergy at all 53.2%, GR80 54%; The Rosary keeping two candles 53.1%. No measurable difference, so
  nothing was changed. His 57% in the earlier run was sampling noise (about 900 games an opener, +-3 points).

## The extra action is announced as one (2026-12-01)

With The Singular80 in effect the bot did its three things, "passed", then acted again. The pass only ends the usual three
(`action.endsThree`, set by the engine when an extra action follows and there is something to do with it). The table no longer
shows "BOT passed" for it: it shows "The Singular80: BOT takes one more action.", and the action that follows is headed "The
Singular80, one more action: ...". Your own End turn at that point gets a toast saying you still have one more action. The same
wording covers an apparition's extra action and The Octobot's Speed.

## What changed hands is shown both ways (2026-12-01)

The Wheel (portfolios swap) and The Whale (the richest portfolio's best Asset moves to the poorest player) said nothing at the
table about which cards moved. The engine now reports them (`eventResult.moves: [{ card, from, to }]`) and the Fate's own window
stays open to list "You gave BOT: ..." and "BOT gave you: ...", each Asset by name with its picture, or "No Asset changed hands."
(The Illumin80 already names the card passed, in its own notice.)
- 2026-12-01: rules panel audited against the engine and brought up to date (opening roll, the Fate turning itself, $5M machine, the market's offer under Assets, good deeds among the ways to light a candle, The Stimulus, Limit Order, Stop Loss, The Singular80).
- 2026-12-01: rules panel audited against the engine and brought up to date (opening roll, the Fate turning itself, the $5M machine,
  the market's offer under Assets, good deeds among the ways to light a candle, The Stimulus, Limit Order, Stop Loss, The Singular80).
- 2026-12-01: **icons for the three attributes**: a drop (Liquidity), a heart (Nerve), an eye (Insight). On the Trader's face they
  stand where the words were (RcanaCard3.jsx, `Trinity`; the words stay in each corner's tooltip). The table uses the same three
  (`ATTR_ICON`) beside the names in the Trader seat and in the machine's triangle. Re-render the eleven Trader faces.
- 2026-12-01 (later): on the Trader's face **the icon holds the number**: a drop (Liquidity), a heart (Nerve), an almond eye with a
  ring (Insight) in the place of the three circles (`SHAPE` in `Trinity`, RcanaCard3.jsx). The small icons beside them are gone.
- 2026-12-01 (later still): **pips in the icons**, for Michelle to look at (`PIPS = true` in `Trinity`, RcanaCard3.jsx; `false` puts
  the numerals back): one to four gold dots, laid out as on a die, inside the drop, the heart and the eye. Not yet decided.
- 2026-12-01: the pips moved OUTSIDE the icons (a row over the drop, under the heart and the eye) because inside the eye they sat
  where the pupil should be. The eye has a gold iris and a dark pupil now; the drop and the heart are plain. Still to be decided.
- 2026-12-01: **rules text that ran under the Synergy line** (Eugene: four lines in a Trader's narrow column). RcanaCard3.jsx now
  checks the room the rules have (less with a keyword line and a flavor line), tightens the leading and then brings the size down
  half a point at a time until they fit. Cards whose text already fitted are unchanged.
- 2026-12-01 (decided, from Michelle's drawing): **the trait triangle keeps its numerals in circles, and each corner wears a small
  coloured icon above it**: a deep blue drop (Liquidity), a ruby heart (Nerve), an emerald eye (Insight). `ICON_INK` in `Trinity`,
  RcanaCard3.jsx. The number-in-icon and pips versions are set aside. The table's inline icons carry the same three colours, lighter.
- 2026-12-01: **the radar shape is off** the Trader's face (`RADAR = false` in `Trinity`): a plain gold triangle joins the three
  circles, as in Michelle's drawing. The anatomy note in the picker that explains "the red shape leans toward..." needs its line removed.

## Trial: the same starting money for everyone (2026-12-01; not the rule)

Michelle, weighing other sets of three traits: with Liquidity out of the traits, every player could start with the same capital.
6,000 games a line, the rest as built: as it is ($100M + $25M a point) Traders 42 to 57%, 7.10 rounds · $150M each 46 to 56%,
7.22 rounds (Connor and The Octobot 46%, from 42%) · $160M each 45 to 55% · $200M each 46 to 55%, 6.89 rounds. First player 50%.
Equal money is at least as even as Liquidity. Open: what the third trait is, and what Liquid80 means without Liquidity.

## Trial: a different third trait, Probability or Influence (2026-12-01; rules.trait3, off)

Everyone starts with $150M; the number that was Liquidity becomes the third trait. `pt3-trial-trait3.mjs`, 5,000 games a line.
- As built (Liquidity): Traders 41 to 57% · Devotion 54.1% · 7.11 rounds. Equal $150M and two traits: 45 to 55% · 52.6% · 7.23.
- **PROBABILITY** (a market's offer die showing less than your Probability is rolled again; the second roll stands):
  with the old numbers 43 to 59%, Devotion 55.0% (the high numbers sit with Devotion's Traders); **re-dealt to fit** (Gambler 4;
  Connor, Octobot, Garth, Brent 3; Eugene, Marisol, General, Virgil 2; Influencer, GR80 1) **47 to 53%, Devotion 49.6%, 7.03
  rounds**; an offer is rolled again 0.57 times a player a game, worth $77M each time.
- **INFLUENCE** (a Calamity that Nerve would turn away lands anyway on a d8 roll of the attacker's Influence or lower):
  old numbers 47 to 53%, Devotion 50.9%, 7.38 rounds; re-dealt (Influencer 4; Connor, Garth, GR80, General, Eugene 3; Marisol,
  Brent, Gambler 2; Octobot, Virgil 1) 48 to 53%, 50.7%, 7.37 rounds. It decides a Calamity 0.19 times a player a game.
Both balance. Probability is felt every other game; Influence once in five.
- **Insight · Influence · Nerve, with Nerve holding out for a second offer** (2026-12-01; `rules.nerveOffer`, off; 5,000 games):
  Michelle likes Insight and Influence and is not convinced by "Timing". Nerve keeps the third place and takes over the second
  quote: an offer die showing less than your Nerve is rolled again. Traders 47 to 55% · Devotion 50.5% · 7.06 rounds · an offer
  rolled again 1.16 times a player a game, worth $56M each; Influence carries a Calamity past Nerve 0.19 times a player a game.
  (Without the second offer: 48 to 53%, 7.37 rounds. Insight · Nerve · Timing re-dealt: 47 to 53%, 7.03 rounds.)

## Built: Insight · Influence · Nerve; $150M each; the drinks follow the traits (2026-12-01, the evening)

Michelle's choice after weighing Liquidity, Probability ("what does it mean as a trait?"), Timing and Influence.
- **Traits** (keys logos · ethos · pathos; `ATTRS` in trinity.js): Insight as before. **Influence** (`trait3: 'infl'`, `Game.third()`):
  a Calamity you play that the rival's Nerve would turn away lands anyway on a d8 roll of your Influence or lower. **Nerve**: a
  Calamity played on you fails on its roll, and (`nerveOffer: true`) a market offer die showing less than your Nerve is rolled
  again, the second roll standing (the offer window says so).
- **Influence numbers, dealt afresh**: The Influencer 4 · Connor, Garth Gila, Saint GR80, Byzantine General, Eugene 3 · Marisol,
  Brent Crude, The Gambler 2 · The Octobot, Virgil 1. A Trader's three no longer add up to eight.
- **Money**: everyone starts with $150M (`PRAYER = { liq: 0, base: 15, candles: 2 }`). Nothing adds to a sale price.
- **Drinks** (Michelle's mapping): Coffee, see clearly (Insight) · Fluid80 Tea, keep your cool (Nerve) · Hopium Hops, create a buzz
  (Influence). Each is +1 for the rest of the game, three at most of any one. No cash drink any more. In the code and on the 3D
  model the tea is still the `liquid80` can and the hops the `energy` bottle, until the model's labels change.
- **Icons**: Influence is a filled megaphone (Lucide's, ISC) in deep blue where the drop was; ruby heart, emerald eye unchanged.
- **Sim**: Traders 47 to 54% (6,000 games), first player 51.6%, 7.4 rounds. The machine alone is worth little now: a player who
  uses it wins 50 to 52% against one who never does (it was 54 to 56% with the cash drink).
- Not built: a second job for Influence (gifts harder to refuse). Re-render the eleven Trader faces.

## The model's new drinks wired; what would make the machine worth a visit again (2026-12-01, night)

- Michelle's new export: `Button_Hops`, `Button_Coffee`, `Button_Fluid80`; `Hopper_Hopium`, `Hopper_Fluid80`, and the coffee can in
  the hopper still named `Hopper_Liquidity80` (espresso label). vending3d.html and the table now read those names (tea = key
  `liquid80`, hops = key `energy`); the lowered drop start (`energyFrom`) follows the bottle, which is the tea now. No Door object
  in this export, so nothing swings.
- Trial (3,000 games a line; a player who plays the machine every turn against one who never does; `SLOT_ATTR` knobs, not applied):
  as built (jackpot $50M) 50.8% · jackpot $80M 52.8% · jackpot $100M 53.7% · one lost coin a refund 51.2% · your pick on 3 faces of
  8 and the coin lost on 2 (jackpot $50M) 50.3 to 51.4% · the same with jackpot $80M 53.5% · every drink also pays $20M 56.5%
  (`drinkCash`) · four points a trait 51.0%. The trait points are worth almost nothing to the bots: the coins decide it.
- **Applied (2026-12-01, night)**: jackpot $80M, and the machine never gives the wrong drink: the d8 reads coin lost ×3, your
  pick ×4, jackpot ×1 (`SLOT_ATTR.table`). A player who plays it every turn wins 52.7% against one who never does (3,000 games).
  Jackpot coin position dials on the tuning page: `coinX` (left/right) and `coinZ` (toward you/back), beside `coinY`.
  The model's hopper cans are `Hopper_Fluid80`, `Hopper_Coffee`, `Hopper_Hopium` now.

### Applied (2026-12-01, late): opening roll says why the candles are lit
The opening-roll window now reads "You each start with $150M. To make up for going second, BOT starts with two candles lit." (or "...you start with two candles lit."). Rule unchanged: highest roll goes first, the other player starts with 2 lit candles.

### Applied (2026-12-01, late): The Fates are now the "Market Report"
Wording only; no rule changed. The round's shared card is "Round N Market Report" (turn-up window title, the band under the scores, notices, log lines, card chips, class labels, rules panel). The shared deck is "the Market deck". Insight 4 / Coffee "read the next Market Report". Code names are unchanged (`rules.fates`, `flipFate`, `fateNow`, `.fates-zone`). Card frame: the tab on these faces reads MARKET instead of FATE (`RcanaCard3.jsx`), so the 20 faces need re-rendering:
`npm run rcana:faces -- --frame 3 flash-crash airdrop el-toro black-swan holy-roller virtual-mary feast short-squeeze god-candle the-whale wheel-of-fortune the-sell-off the-illumin80 mardi-gras full-moon moral-hazard special-offer tech-wreck fall-from-grace fire-horse` then `npm run pt3:build`.

### Applied (2026-12-01, late): the game is "RL80 Trading Card Game" on screen
"R-cana" is dropped from what a player sees: the welcome brand line, the table's top bar, and the page title (table and `src/app/playtest3/page.js`). Folder names, file names, URLs (`/rcana-print`, `/TCG/rcana/`) and the sound setting's storage key keep the old name.

### Applied (2026-12-01, late): the start page shows three Traders
The three fanned cards on the welcome screen are now three different Traders, picked at random on every load from all Traders with a rendered face (`showSampleHand`). Tapping one still opens it. The start button reads "Start Game".

### Applied (2026-12-01, night): trait discs on the Trader card
From Michelle's drawing: the three traits are navy discs with a gilt icon (megaphone, heart, eye) and the number in a coloured badge (blue Influence, red Nerve, green Insight) at each disc's shoulder; thin gold triangle behind. Now the default in `RcanaCard3.jsx` (`Trinity`); `?trait=classic` on `/rcana-print` shows the earlier numerals-in-circles version. Hover box rewritten: trait name with its number badge, a tagline ("See clearly" / "Create a buzz" / "Keep your cool", the drink phrases), then one sentence of rule. Trader faces need re-rendering. Not yet matched on the table (vending-machine triangle, Trader seat rows).
Open: Influence only helps your Calamities land, so it reads as a dark art; a second, brighter job is under discussion.

### Trial (2026-12-01, night): "talk it up", a second job for Influence (sim only, not applied)
`rules.inflOffer` ($M, off in RULES): when the market makes an offer, roll the d8; on your Influence or lower the offer is that much better. `node pt3-trial-talk.mjs --games 6000`:
- as built: Traders 45 to 55%, Devotion 47.5%, first 52.3%, 7.35 rounds; Influence acts 0.24 times a player a game. Influencer 46, GR80 45.
- +$25M: Traders 46 to 54%, Devotion 48.4%, first 52.2%, 7.06 rounds; talked up 1.92 times a player a game. Influencer 50, GR80 46.
- +$50M: Traders 47 to 55%, Devotion 50.6%, first 50.4%, 6.80 rounds; talked up 1.83. Influencer 53, General 55, Garth 47.
About 1,000 games a Trader, so each Trader figure is good to about 3 points.

### Applied (2026-12-01, night): Influence talks the offer up
`RULES.inflOffer = 25`. When the market makes an offer (after any Nerve second roll, before Limit Order and take/hold), the seller rolls the d8: on their Influence or lower (drinks count) the offer is $25M better. The offer window says so ("Influence: you rolled a 2 and talked it up"), and the log records it. Influence still carries a Calamity past Nerve. Updated: card hover text (`attrTip`), Trader picker and seat lines, drink line, rules panel. `pt3-trial-talk.mjs` now compares "without it" against the built rule.

### Applied (2026-12-01, night): a Location is "visited", not "built"
The notice for playing a Location reads "BOT visits The Catacombs for $20M." (and ", leaving <old place>" when one is replaced); it used to fall through to the engine's log line "BOT builds The Catacombs". The log line and the Locations class label follow. The Nativity's own card text still says "Build it", which fits that card.

### Applied (2026-12-01, night): your desk's left column
On a wide screen, on your turn: the three candles lead the column at 3.6rem (they were 2.1rem), the Hail Mary odds under them, then Hail Mary and End turn side by side. Beneath, the deck and the Trader card stand next to each other at the same size (each half the column; the deck was 4.8rem wide). The Trader's lines, coaster and rules note follow. The "Trader seat" box and heading are not drawn in this view. CSS only (one block before the reduced-motion rule); the phone layout and the BOT's-turn layout are unchanged.

### Applied (2026-12-01, night): the vending machine sits beside the Market Report; the coaster is gone
A chip at the right end of the Market Report band (`#vendChip`: thumbnail `/TCG/rcana/vending/machine.webp`, "Vending Machine", and "$5M a go · no action" or your drinks so far, e.g. "Nerve +1"). It glows while you may have a go and opens the machine; otherwise a tap says why (wait for your turn, draw first, already had a go, not enough cash). Under the slot rules both coasters (yours and the rival's seat) are hidden; `renderCoaster` still serves the older can rules. Rules panel and coach line updated.
To do: the thumbnail is the old flat shelf picture, not the 3D machine. Seen while checking: in the machine's trait panel the icons sit on top of the trait names.
Later the same night: the chip's thumbnail is Michelle's `public/TCG/rcana/vending/neonFaces.png` (the machine's neon sign, transparent background). It pulses purple while the machine is available and dims otherwise. The file is 1426x1103 and 1.8 MB for a thumbnail about 60px wide: worth a smaller copy. Done: the chip now uses `neonFaces.webp` (300px wide).

### Applied (2026-12-01, night): the table introduces the vending machine
Once a game, on your second turn or later, the first time you could have a go (drawn, $5M in hand, no pull yet), a window asks "Have you tried the vending machine?" with one paragraph on what it does, and "Try it" (opens the machine) or "Not now". It never asks twice in a game, and not at all if you have already used the machine (`HumanPolicy.main`, `S.vendAskedFor`). Nothing is stored between games.

### Rules panel audit (2026-12-01, night)
Checked against the evening's changes. Fixed: "Take a seat" is "Start Game"; "Tap your deck, twice" is "Tap your deck" (one tap draws both); Locations are visited and left, not opened and closed; "Traders and the trinity" is "Traders and their traits"; the picker says "hover over a trait". Already current: Market Report, opening roll and candles, the market's offer, Influence's two jobs, Nerve, good deeds, Limit Order, Stop Loss, the vending machine ($5M, $80M, drink per trait, where to find it).

### Applied (2026-12-01, night): the machine's trait panel wears the discs
Beside the vending machine, each trait is now a navy disc with its gilt icon and the number in a coloured badge (blue Influence, red Nerve, green Insight), joined by a thin gold triangle, as on the Trader card. The name sits clear of the disc with the drink's pill by it; a drink's bonus shows as "+1" after the name. Still a button for its drink. Cause of the old overlap: `.vend-attrs .tri svg` stretched every svg in the panel, the small icons included; it is now `.tri>svg`.
A line above the discs says "Press a drink on the machine, or tap a trait." (hidden once you have had your go).

### Applied (2026-12-02): the binder and awards
A first pass at collecting, to test whether a binder to fill makes you deal again. All of it is in the table (`pt3-table.src.html`, the section headed THE BINDER AND AWARDS, and its CSS); nothing in the engine, no rule changed, no card changed. It listens to the hooks the table already has (`binderWatch` at the deal), after the table has shown each thing, and anything that goes wrong in it is logged to the console and the game goes on.
**The binder.** A Binder button (welcome screen and the bar, with the count) opens a window with a pocket for each of the 88 cards, in collector-number order. A card goes in the first time you play it: a Trader you play as (the opening one included), an Asset you invest in, any other card you play, a Limit Order when it fills a sale. A Market Report goes in when it turns up in a game you play. A card you only drew, and a card BOT played, do not count. A pocket not yet filled shows the card back, the name and where the card is found (Devotion, Degen, General shuffle, Market Report). Filters: all, played, not yet played, foil. A filled pocket opens the enlarged card. The whole set takes all three ways of playing: six cards are only in the General shuffle, and The Singular80 only turns up there.
**Awards**, 48 of them. Per Trader (22): "Win as Saint GR80" (named for the ability) and their Synergy card in play as them ("Equip The Rosary as Saint GR80", in either order). Feats (19): First Billion, Devout, Full Degen, Luck of the Draw (a win, and one with each way of playing), Clean Hands (win without playing a Calamity), Photo Finish (BOT at $900M or more), Fast Money (four rounds or fewer), Dead Cat Bounce (after trailing by $400M), Answered Prayer, Three Candles, Good Deed, Small Miracle, Jackpot, Called It (collect on The Short), Squeeze Play (escape BOT's Short), To the Moon (a gamble pays in full), Big Ticket ($400M from one sale), Nerves of Steel, Filled (a Limit Order). The collection (7): 8, 40, 80 and all 88 cards; every Trader, every Asset, every Market Report. The two thresholds were set from bot games: a sale of $400M or more happens in 10 to 16 games in 100, a win in four rounds in 1 to 4.
**Foil.** 44 of the awards turn one card to foil: the Trader, their Synergy card, or a card that goes with the feat (Clean Hands: Index Fund; Jackpot: Lottery Ticket; the whole set: The Feast of Perpetual Profit). Foil is a finish and never changes what a card does. In the binder the pocket wears a rainbow rim; enlarged anywhere on the table, your copy is drawn in the frame's rainbow metal (`showFace` passes `&metal=rainbow`; BOT's cards stay as printed). An award earned before its card has been played waits: the card goes in as foil. The metal is one constant, `BINDER_FOIL`.
**Where it shows.** An award is said once, in a small note at the top left for six seconds (a popover, so it shows over the Market Report window); a click opens the binder at the awards. A new card makes the Binder button pulse and says nothing. At the bell, under its two buttons: the awards this game earned, the cards it added (small pictures, each opens), and "Open your binder". The bell now clears the last toast of the game, which sat on those lines. Rules panel: "Your binder and awards".
**Kept** in this browser only (`localStorage`, `rl80.tcg.binder.v1`: cards with a count and a first day, awards with a day, games, wins, best run, fastest win). "Empty the binder" is on the Awards page and asks twice. A second open window of the table is followed, so one does not write over the other.
**Checked.** Headless, the same code with a bot in your seat: every award is earned and every card collected inside 60 games. From an empty binder a game adds about 20 cards, 7 of them Market Reports. One binder, the three ways of playing and the Traders in turn: 48 cards, 14 awards and 8 foils after 3 games; 80, 28 and 23 after 12; 87, 38 and 34 after 30; all 88 by about 45 in most runs (Rewind is the usual straggler). In the browser: two games played through (a loss and a win), the note, the bell, the binder from the bell, foil on the enlarged card, Escape (the card first, then the binder), emptying, a reload, a 530px window.
To decide: rainbow is also the metal the sixteen cards printed with it wear (Our Lady's cards, The Cellar, The Nativity); an earned metal of its own would be a new entry in `RcanaCard3`'s metals. Foil does not show on the small cards on the table. There is no sign-in and no copy anywhere but this browser. The award list and its numbers are a first guess.

### Applied (2026-12-02): your turn on one screen
From the review: a turn stood about 1,130px tall in a 723px window, with the hand cut off and the portfolio below the fold. Three things were asked for (dock the hand, shrink the scoreboard, move the always-on trait text into the tooltip) and they are in. All of it is in the table (`pt3-table.src.html`: the CSS block headed ONE SCREEN, `dockHand()` beside the scoreboard's observer, the chips in `renderTraderSeat`, the seats in the deal and in `render()`); nothing in the engine, no rule changed, no card changed.
**The scoreboard** is two rows, not three: 168px became 102 at 1549×723. A seat shows one money figure, its Cash (Eugene's "+ $100M on paper" follows it in small type). "To $1 billion" was the same figure taken from a billion; it is now a gold bar along the seat's foot, and what is left to go is the bar's tooltip ("You: $715M to go to $1 billion"). Coins fly between the Bank and the Cash figure. The round and the Bank are a pill over the seam between the two seats, as on the opening matchup; each seat keeps clear of half of it (`--pill`). The Market Report row lost a few pixels (smaller card, smaller vending chip).
**The traits** are three chips in every Trader seat, the name and the number: Insight 1, Influence 3, Nerve 3. What the number does is the chip's tooltip, on hover, on keyboard focus, or on a tap (a tap holds it open; a tap elsewhere lets it go). For your own Trader the words are `attrMeaning`'s, the ones the picker's tooltip already used; for BOT's they are in the third person. The number is now the one the engine rolls against (`g.logos`, `g.third`, Nerve with a Relic and the drinks), so a Fluid80 Tea shows as Nerve 4 with "The card says 3"; the old line under the Trader went on saying "Blocks on 3 or lower". Lucky Streak is said in Nerve's tooltip. A disgraced Trader's Influence and Nerve read 0, and a chip is red when the Trader's state cuts it. The line under the chips is kept for a state (Disgraced, Disabled by Quantum Hack, One more strike, Halo earned). "Give your rival a card, or clear their Calamity, to light a candle", which stood there whenever you could, is the candles' tooltip. The rules panel (Traders and their traits) says where the chips are and how to read them.
**The hand is docked** at the foot of the window whenever your desk is out (64rem and wider). The right column now reads, top to bottom: the latest action, the coach on one line, what is in effect (one line to an entry: card, name, what it does cut short with the whole of it as a tooltip, how long), your portfolio and Relics, and the hand. A Calamity on your desk stands beside the Relics as a third tray. `dockHand()` measures the room under the trays and gives it to the CSS as `--hand-room`; the hand's height is that room (10rem to 23.5rem) and a card is as wide as the height allows (height / 1.58, up to the old 15rem). It runs in `render()`, on a resize, and when one of the parts above changes size. The hand's mat is sticky, so it stays at the foot of the window when the left column or the rival's strip is the taller, and while the page is scrolled within the desk. The fan is held flatter there (`--fan-drop`, a smaller arc) so the outer cards of a full hand end above the window's edge. The coach's row keeps its height while the coach is silent, so the cards do not change size between turns.
**The left column.** What a turn may still do is one line (Buy, Sell, Play; the full words are each one's tooltip and stay for screen readers). The Trader's name is left to the card. The discard pile is a small card with its count at the foot of the Trader card's column: it stood under the deck at the deck's own size, so from the first discard the Trader's lines and rules were pushed off the screen. A Calamity at the Trader seat is one line, its name and "Clear · $30M", so the button stays in view; what it does is on its line in the right column. TRADER HACKED beside your name is hidden while the desk is out (no room in the column; the line under the chips says Disgraced or Disabled by Quantum Hack).
**The rival's strip.** What is in effect on BOT's desk is small there too (card, name, two lines): two Shorts at full size had filled the strip and pushed BOT's cash, portfolio and Relics off the screen. The drawer's handle no longer sinks below the window when the strip is tall.
**Sizes**, your turn at 1549×723: the hand is 303 to 307px tall and its cards 192 to 194px wide (193 before, but cut off); a holding is 82×114 (84×116 before, below the fold). With one or two things in effect the cards are 164 to 168 wide; the worst case tried (one thing in effect for everyone and four on your desk) leaves 115. At 1400×811 the cards are 246 wide, at 1280×720 212, at 1366×657 165, at 1728×1000 and above the old 15rem. Under 64rem nothing is docked; the scoreboard and the chips are as above.
**Not changed.** BOT's turn, with the drawer shut: the scoreboard and the chips make it shorter (1,340px became 1,097 in a quiet game) but it is still taller than the window, more so with Calamities and Events out, and the trays are below the fold there. The same treatment would fit it.
**Checked** in the browser, in a frame of 1549×723 and resized from 1100×700 to 1920×1080: four games played through by script (coach's pick each turn), no script error; the sizes above at each of your turns; hover, tap and keyboard focus on the chips; the enlarged card and a play from the docked hand; a sale offer and the coins; a drink raising Nerve; a Calamity at the Trader seat with its Clear button; two Shorts on BOT's desk; the discard pile; a disgraced Trader; the Market Report between rounds; the binder, the rules, the bell and Review the table; the drawer pulled with the page scrolled down. Storage was read-only in the test frame, so the binder kept in this browser was not touched.
To decide: whether the candle hint should come back as a visible line; the toast still appears over the foot of the window, which is now the hand; "Trader rules" drops below the fold only when the Trader is disgraced, has a Calamity at the seat and there is a discard pile; BOT's turn.

### Applied (2026-12-02): BOT's turn, the toast, the candle hint
Michelle's answers to what the entry above left to decide: there is room on the left for the candle hint, a better place for the toast was asked for, and BOT's turn was left to judgement. All three are CSS in the ONE SCREEN block and a few lines in `renderTraderSeat`; nothing in the engine.
**The candle hint is a line again.** "Give your rival a card, or clear their Calamity, to light a candle" stands under your Trader's chips when the Trader is in no other state and you can still light one this turn, which is where and when it stood before (class `how`). With your desk out it is given up when the window is under 704px tall (`max-height:44rem`), where it would push the Trader's rules off the screen. It is not shown on BOT's turn, and it stays the candles' tooltip. At 1549×723 the left column ends at 701 with it, 713 with a discard pile.
**The toast** is a small gold note at the top right of your desk: at the right-hand end of the news line with your desk out, beside your name on BOT's turn. A toast never times out (it stays until its ×, the next toast, or the bell), and at the foot of the window it lay across the docked hand for as long as it stayed. `#toast` is now a child of `#board` and is placed in the board's grid (`.board.duel>.toast`); on the opening table and under 64rem it is at the foot of the window as before. What it says and when it shows are unchanged.
**BOT's turn** takes the order of your own: the portfolios and Relics stand above the hands (rows 5 and 8 of the shared grid change places), so what both players hold is on the screen while BOT plays, and your hand waits at the foot. A Trader seat reads across, the card and beside it the name, the three chips in a column, a Calamity at the seat as one line, and the rules: 292px became 177. What is in effect on either desk is one line to an entry, as with your desk out. Your fan sits a little higher in its mat there, so more of each card shows when the window cuts it.
**Sizes**, BOT's turn in a quiet game: at 1549×723 the page was 1,097px and is about 1,000; the four trays are on the screen (they began at 769, now at 437) and your hand shows its upper half at the foot. At 1400×811 and 1728×1000 all of BOT's turn is on the screen; at 1280×720 all but the last few pixels of your cards.
**Checked** in the browser as before (a frame of 1549×723, resized from 390×800 to 1728×1000): one more game played through by script and the opening rounds of four others, with no script error; the toast on the opening table, with the desk out, on BOT's turn and on a narrow screen; the hint shown, hidden on a short window and on BOT's turn; the seats, trays and hands of BOT's turn, with a Calamity at each seat and things in effect on both desks (their markup put in by hand for the purpose; with your desk out they were seen in play).
To decide: a toast still never goes away by itself ("Speed: you have one more action" was still up during BOT's turn that followed); a time limit, or clearing it when the turn ends, would be a small change. At 1549×723 BOT's turn still cuts your hand halfway.

### Applied (2026-12-02): the start page on one screen
Michelle asked whether the review had looked at the page where the mode and the Trader are chosen. It had not, and that page scrolled the most: one column, with "Deal opening hand" under the Traders. In a 1549×723 window the page was 1,326px tall with Devotion's five Traders, 1,657px with Degen's six and 1,953px with the General shuffle's eleven, so the Deal button stood 386, 699 and 1,013px below the foot of the window. Her aim: everything in the window, so that the player does not have to scroll. CSS under THE START PAGE ON ONE SCREEN (after the ONE SCREEN block), one function (`fitOpening`), one box in the markup; nothing in the engine.
**Two columns from 64rem wide.** Left: the title, the three modes one above another, and the deck with "Deal opening hand". Right: the Traders, one row for up to six and two rows above that (the General shuffle's eleven stand six and five). Along the foot: the coach's line, as one line. The table is 80rem wide there (it was 68rem), which keeps Devotion's five at the size they had (the card picture 184×254). Nothing was taken off the page.
**The Trader cards take the size that fits**: as wide as their row allows, and no taller than the room the window leaves. That room is measured, not computed. `fitOpening()` takes the window's height, takes off everything that has to stay in view with the Traders (the bar, the matchup strip, the heading and note, "How to read a Trader card", the coach's line, the drawers' line under the table) and hands the CSS what is left as `--pick-room`. The same sum down the left column gives the fan of card backs over the Deal button its height (`--fan-room`), and puts the fan away when there are fewer than 44px for it. It runs when the page opens, when the mode or the Trader changes, when the window is resized, and when any of those parts changes height (a ResizeObserver). Under 64rem it sets nothing.
**Also on that page.** "How to read a Trader card" opens as a sheet over the Traders instead of pushing the page down 337px; its own line, or a click anywhere else, shuts it. "Deck lists" and "All cards in this playtest" share one line under the table while they are shut (they were two lines, and "Deck lists" did not line up with the table). The bar and the matchup strip give up some padding on a short window. The right-hand column has a box round it in the markup (`.starter-col`); under 64rem the box is `display:contents` and the page is laid out as it was.
**The welcome panel** before it had the same fault in a small way: at 1549×723 its frame ran 50px past the foot of the window and the page was 886px tall. From 64rem wide it gives up some of its own margin on a short window, and the two drawers share their line there too. The title, the text and the three cards are the size they were.
**Sizes** at 1549×723: both pages are 723px tall, in all three modes. A Trader's tile is 198×287 in Devotion, 163×238 in Degen (one row; it was two rows of 201) and 125×185 in the General shuffle. At 1400×811: 189, 155 and 145 wide; at 1621×824: 203, 167 and 143. With the coach switched off the Traders take its room (General shuffle: 142 wide at 1549×723).
**Checked** in the browser, in a frame of each size, with storage and sound blocked in the frame. The welcome page and all three modes at 1549×723, 1568×743, 1549×779, 1400×811, 1621×824, 1280×720, 1366×650, 1024×700, 1100×640, 1728×1000, 1920×1080 and 2560×1300: each page is exactly as tall as the window. At 1280×600 and 1239×578 the mode page fits and the welcome page is 1px and 10px over; at 1280×560 they are 19px and 39px over. A frame resized while the page was open (down to 900 wide and back) ends where a fresh load does. At 900×800 the one-column page is pixel for pixel what it was (compared with the box taken out). Choosing a Trader, View card, the sheet (opened, and shut three ways), Table settings open, the coach off, the mode changed from Table settings, each drawer open, Deal and the opening roll: no script error.
To decide: (1) The General shuffle's eleven are the small ones: card pictures of 110×153 at 1549×723. Letting the two drawers go back under the fold in that mode would make them about a tenth larger. (2) With Table settings open on the mode page the bar is 129px taller, and the page is then 27px taller than a 723px window. (3) From before: BOT's turn at 1549×723 still cuts your hand halfway, and the discard picker scrolls when it holds eight cards or more.

### Applied (2026-12-02): BOT's turn fits the window; the discard picker
Michelle, on what the entry above left to decide: make BOT's screen fit too. At 1549×723 the two desks stood 671px tall under 161px of bar and scoreboard, the cards of your hand were 81×112 and the window still cut them (the page was 981px). CSS in the BOT'S TURN part of the ONE SCREEN block, a second branch in `dockHand()`, one line in the rival's panel; nothing in the engine.
**Your hand takes the room that is left, and its cards are whole.** With the desks side by side the hand's mat is the last thing on your desk, so `dockHand()` now measures there too: from the mat's top to the foot of the window, less the padding that closes the desk, handed to the CSS as `--hand-room` as with your desk out. The mat is that tall and a card is the mat's height over 1.58, between 4rem and 10rem wide; the fan is the flat one. The CSS asks for it with `--hand-fit` (the side-by-side desks from 64rem wide). It runs in `render()`, on resize, when the parts above change height, and when the desks have finished sliding.
**What stands above gives height back.** The news line stands beside your name (two lines at most) instead of in a row of its own. The "Trader seat" titles are gone, as with your desk out. The decks and the Trader cards take their size from the window's height: 71×99 and 76×106 at 723px, and what they were (99×137, 91×126) from about 885px and 810px up at this width. The trait chips stand two to a line. The candles stand over the Hail Mary and End turn buttons, which stand side by side. The trays are 8.8rem at the least (they were 9.5rem). BOT's last action ("Last turn: …") stands under BOT's cash and candles: `.last-line`, a copy in the rival's stats of the line in `.rival-updates`, which is not shown there; that box keeps its rows for cards shown from BOT's hand and Calamities on BOT. What is in effect for everyone is one line across both desks, as it is with your desk out (it was a 93px box between the seats and the trays). BOT's fan of card backs stands in a box as tall as your hand, and the backs shrink under whatever is in effect on BOT.
**Sizes** at 1549×723: the desks are 556px and end at 717. The cards of your hand are 113×156 in a quiet game, 84 to 96 wide with a Trader in scandal or something in effect on your desk, and 72×100 with both (the least). At 1568×743 they are 121 wide; at 1549×779, 140; 1400×811, 142; 1621×824, 139; 1280×720, 130; 1366×650, 82; 1024×700 and 1100×640, 91; 1728×1000, 190; 1920×1080, 201. Under 64rem nothing is changed.
**The discard picker.** "Discard down to seven" showed the hand three cards to a row in a box 540px wide: nine cards were 728px in a box that can be 614px tall, so the last row was a scroll away. From 64rem wide the box is as wide as two rows of its cards need (four to a row from seven cards, five from nine, six from eleven), and from four cards a card is no taller than two rows of the window allow. Nine cards at 1549×723 stand five and four at 170×235, in a box of 939×559.
**The toast and a notice.** A wide toast lay over the right-hand end of the notice of what a player did (both have been at the top of the table since this morning's move). The toast is now no wider than the room to the right of a notice at its widest, and where a narrow window leaves less than that it stands under the notice.
**Checked** in the browser, in a frame of each size with storage and sound blocked. Two games played through by script at 1549×723, cards played on your turns, with no script error: Devotion, 5 rounds, before the last three changes (the line for everyone, the picker, the toast); Degen, 12 rounds, on the final build. In the second, every state of BOT's turn seen ended inside the window (19 of them, the smallest hand cards 88 wide) and on your own turn the hand ended at the foot of the window as before (15 states). BOT's turn resized through the eleven sizes above: inside the window at each. The busiest desk seen (both Traders in scandal, something in effect on each desk, a toast): inside the window, your cards 72×100. The line for everyone and the toast beside a notice were checked with their markup put in by hand. The picker with nine cards at 1549×723, 1366×650, 1280×600, 1024×700 and 1920×1080, and with eight at 1549×723: no scroll.
To decide: with a lot in play in a 723px window your hand on BOT's turn is small (72 to 96 wide; the cards are 192 on your own turn). The trays could give it more (each 10px of tray is 6px of card width), or "Trader rules" could be left off your seat on BOT's turn (22px).

### Applied (2026-12-02): the award's finish is engraved gold; the binder says a card opens
Michelle: players will not know what "foil" means; the rainbow frame is reserved for Our Lady, so an award needs a finish of its own, a mask over one of the other frames such as the gold mirror; alt-art versions are to come later, from her. And a card in the binder should open large on a click.
**The finish.** An award drew its card in the frame's rainbow metal, which is how Our Lady's fourteen cards, The Cellar and The Nativity are printed, so an awarded Blue Chip looked like one of hers. `RcanaCard3` has a fifth metal, `engraved`: the gold mirror with a mask over it, a fine cross-hatch cut into the gold (two sets of hairlines at right angles, one bright and one dark, blended over the mirror through the frame's own metal mask; the constant `ENGRAVING`). It shifts a little against the lean, so the cuts catch the light in turn. `/rcana-print` takes `metal=engraved`, and the flipped back wears the mirror's foil as before. The binder's `BINDER_FOIL` is `engraved`, and the cards printed in rainbow are still never an award's card, so none of them is redrawn. In the binder a pocket's rim and the dot beside a name are hatched gold where they were rainbow. Awards already earned show the new finish; nothing stored changes.
**The word.** Players no longer read "foil" anywhere: it is "an engraved gold frame" ("Blue Chip now has an engraved gold frame", "gets an engraved gold frame when you play it"), the binder's fourth view is "Engraved", and the rules panel says the same. The code keeps the word for its own names (`binderFoil`, `.pocket.foil`).
**A card opens large.** It already did: a click on a card you have shows it large and live inside the binder, to tilt and to turn over. Nothing said so. The binder's first line now does, each card's tooltip ends "Click to see it large.", and a card lifts a little under the pointer. A card not yet played shows its back and does not open, as before.
**Checked** in the browser with a made-up binder read by the frame (five cards, three awards; storage blocked, so nothing was written): the hatched rim and "Engraved 2"; the awarded card opened from the binder, drawn live in `metal=engraved`; the Awards page lines for an award earned, earned and waiting for its card, and not yet earned; no "foil" in any text, tooltip or label of the binder; no script error. `/rcana-print` with `metal=engraved` and with `metal=mirror` side by side.
Not done: the build script and `scripts/rcana-render-faces.mjs` keep their own lists of four metals, so no still picture is made in the engraved metal (none is needed: the finish shows only on the live card and as the rim). To decide: the pattern and the name are a first version, one constant and one phrase to change.

### Applied (2026-12-02): the table on a phone; tablets get the desktop table scaled
Michelle: "can we make the game mobile-friendly?" Agreed order: phones held upright first; tablets held upright get the desktop table scaled down; phones held sideways later. Measured before, at 390×664 (an iPhone with Safari's bars showing): the mode page 1,708px tall, your turn about 2,900px, a scoreboard that stuck to the top and took more than half the screen, BOT's whole desk before yours, a hand two cards across.
**The table (under 40rem wide)** is one screen on both turns, top to bottom: the scoreboard (round; two seats, a name and its cash; one row with the Market Report's name, market and one line, the Vending Machine, and a menu button); BOT as a strip (Trader, cards in hand; its arrow opens BOT's whole desk and then the page scrolls); your desk (news line, Trader and traits, what is left to do, Hail Mary with its candles and odds and End turn, what is in effect, portfolio and Relics side by side, coach); your hand at the foot with your deck beside it. The hand takes the room left and its cards take their size from that: 149px wide at the start of a game at 390×664, about 80px with a full desk and eight cards. They overlap; a tap shows a card large with its action, as before. A tap on the Market Report's line shows its card.
**How.** One block of CSS (`THE TABLE ON A PHONE`) in a `max-width:40rem` query, so nothing over 640px wide is touched. `phoneFit()` measures where the table starts and hands it to the page as `--above`; the table's least height is the window less that, and the hand is the flexible row. Markup added: a menu button (`#phoneMenu`) in the scoreboard's report row and an arrow (`.rival-more`) in a rival's panel, both hidden off a phone. While a game is on the bar is behind the menu button (a sheet under the scoreboard); on the start page it is one row. `S.rivalOpen` holds BOT's desk open (`#board.rival-open`). BOT's Trader seat stays in the strip at no size while it is shut, so a card played on their Trader still flies there.
**The start page** on a phone: the three modes are three buttons side by side with the chosen one's line under them; the Traders are a row to swipe, as tall as the window leaves (122px wide at 390×664, 189px at 430×800); Deal is a plain button. **The welcome** fits. **The Vending Machine** stood 747px tall, centred, in a 664px window, so its top and its "Never mind" were both out of reach: on a phone the machine takes the room the traits leave and the overlay scrolls from the top if it must. **Calamities on you** are small cards to tap; what each does is its line in what is in effect.
**The frame** (`src/app/playtest3/page.js`): its height is `100dvh` (with `100vh` for a browser that does not know it); `100vh` on a phone is the window with the browser's bars folded away, which would put the hand under the toolbar. A window 640px to 1023px wide and at least 700px tall gets the desktop table scaled: the frame is laid out 1024px wide or a little more and shrunk to fit (six steps, .62 to .935), so the table inside sees a desktop. An iPad's 768px gives a 1031px table at 74.5%.
**The binder's words**: "Tap a card you have to see it large" (was "Click"), as the rules already say "Tap your deck".
**Checked** in the browser, in a frame of the given size with storage blocked (the stored binder was read, 29 cards, and not written): the welcome, the start page in Devotion and the General shuffle, and your turn at 390×664, 360×640, 375×548 and 430×800 (no sideways scroll; the table ends at the window's foot at each, in the states that came up: on the shortest, 548px, a desk with Calamities and a full portfolio would run past it); two scripted games at 390×664, eleven and three turns, one to its end and a second deal, with no script error and the table inside the window on every turn; BOT's desk opened and shut; the menu and Table settings; a card large with its action; the round's Market Report and a notice; the Vending Machine; the binder and a card large inside it. The frame at 390×664 (no scaling), 700×720, 800×800 and 1000×760 (scaled; the table inside 1029 to 1074px wide and one screen tall), and 844×390 (left alone). The desktop table at 1549×723 measures the same with the phone block taken out as with it in.
Not done: phones held sideways (over 640px wide and under 700px tall the table is as it was). Not tested on a real phone or tablet: Safari's bars, the notch and touch scrolling are the things a frame on a desktop cannot show. To decide: on a phone the lists under the table (history, deck lists, all cards) are a line below the fold, so the page can still be pulled up about 20px; on a tablet the text is three quarters of its desktop size.

### Applied (2026-12-02): on a phone the hand fans out, and the page cannot be pulled up
Michelle, on her phone (375 points wide, 623 tall inside the browser): "my hand won't fan out - i just see the sides of each and have to click each one to view them one at a time." Her screenshot showed seven cards 136 points wide with 24 points of each in view, the cost and nothing else; and the page pulled up, the scoreboard's top out of sight and the lists under the table in view.
**The hand.** `fanHand()` lays it out, where a CSS rule made every card as large as the room allowed and let them overlap as they must. It finds the widest card that leaves four fifths of every card's width in view, in one row or in two, and takes two rows only where that makes the cards larger; the back row's feet stand behind the front row (36% of a card's height), so its costs and pictures show. Where the room is too small for that at 4.3rem wide it settles for three fifths in view, then two. At 375×623 seven cards are four over three at 78 to 100 points wide; five are one row; on a short or full desk it is one row with three fifths of each showing. To give the hand the width, your deck stands beside your Trader again (smaller), and what is left to do this turn (Buy, Sell, Play) is a line in the foot of End turn where it was a row of its own.
**Reading through the hand.** A hand card opened large has arrows to the cards on either side of it and says which it is ("3 of 7"), so the hand can be read through without going back to it between cards (`handPager()`; on a phone only). The large card with its buttons was 25 points taller than a 623-point window and centred, which cut its top: on a phone the card leaves room for the buttons, and the view starts at the top and scrolls if it must.
**The page is one screen.** The lists under the table (history, deck lists, all cards) were a line or two below the fold, which left the page something to scroll; the table itself scrolls the deck into view at the start of a turn, and on a phone that could leave the page pulled up. While a game is on the three lists are in the menu: three rows under the bar's sheet, and opened, one fills the screen with "Close" in its heading. Nothing follows the table, so there is nothing to pull. The start page keeps its two lists in view at its foot and is one screen too; under 672 points tall its coach's welcome gives its lines to the Traders, which are 116 points wide at 375×623 where they were 88.
**Checked** in the browser, in a frame of the given size with storage blocked: your turn at 375×623, 390×664, 360×640, 430×800 and 375×548 (the page no taller than the window, nothing scrolled, no card outside the hand's mat); the layout for one to ten cards at three heights of the hand; five scripted turns at 375×623 with no script error and the table inside the window on each; a card large, its arrows, and the next card's own buttons; the menu, each list opened and shut; BOT's turn; the start page at four sizes. The desktop table at 1549×723: the hand, the buttons, the scoreboard and a card measure the same with the phone block taken out, and no arrows appear there.
Not done: a way to lift a card out of the fan by sliding a finger across it (the phone's answer to the pointer on a desktop). To decide: a desk with two Calamities on a phone under 640 points tall can still run past the foot.

### Applied (2026-12-02): on a phone the hand is the desktop's fan, and a finger does what the pointer does
Michelle, of the two-row hand: "certainly better but why can't we do the same dynamic fan as non-mobile uses?" It can: what the desktop's fan leans on is a pointer to hover with, and a phone has a finger.
**The fan.** The hand on a phone is the desktop's arc again, in one row: `fanHand()` writes `--cw`, `--step` and `--arc` on the hand and the CSS places each card from its `--i`, with the desktop's arithmetic. The cards are as large as the hand's room allows, made smaller until three tenths of each shows; the width the arc itself swings through is taken off first, and the arc is 12 degrees end to end at most where the desktop's is 22, because a phone has no width to swing in. At 375×623 seven cards are 107 points wide and 32 points of each shows (on the desktop about three fifths of each shows: this is the one thing a phone cannot match at rest). The two rows of the entry before this are gone; `phone.v2.css` and `phone_edits.v2.py` in the work folder are that version.
**The finger.** Slide a finger along the fan, or rest it there a moment, and the card under it stands up: upright, about half the desk wide (168 points at 375 wide, whatever size the fan's cards are), grown upward from its foot as the desktop's does, and kept inside the desk. It stays up when the finger lifts. A tap, down and up in one place, is left alone and opens the card large with its buttons, as before; a tap anywhere off the hand lets the fan fall back. Which card a finger is on is read from where the cards stand at rest (`handAt()`), not from what is under the finger, since the card that is up covers its neighbours. The lift at the end of a slide is not taken for a tap. The hand takes no scroll or text selection from a finger (`touch-action:none`, no callout), and a finger held on a card does not bring up the picture's menu. With a mouse over a narrow window the pointer does it, as on the desktop.
**Checked** in the browser, in a frame of the given size with storage blocked: the fan at 375×623, 390×664, 360×640, 430×800 and 375×548 (no card past the screen's edge, the page no taller than the window, the first and last cards stood up inside the screen); one to nine cards at two heights of the hand; the pointer over the fan (the card under it stands up); made-up touch events: a slide from the second card to the sixth stands up each in turn and leaves the last one up, the click after it opens nothing, a tap off the hand lets it fall, a finger at rest stands a card up after a third of a second, a quick tap opens the card with its arrows ("5 of 7"); five scripted turns at 375×623 with no script error. The desktop table at 1549×723: the hand is not touched by any of it (no fan numbers written, the same sizes, nothing stands up from this script).
Not tested: a real finger. The events a phone sends were made up by script; how the slide feels, and whether iOS leaves the hand alone as asked, only a phone can say. To decide: how far a card must show at rest (three tenths), how large a card stands (half the desk), and how long a finger rests before a card stands up (280ms) are three numbers in `fanHand()` and the pointer block.

### Applied (2026-12-02): on a phone a card opened large has its words under it, in type that can be read
Michelle, on an iPhone 13 mini (375 points wide): the fan works well with a finger, but "i can't read the text on the cards, even close up." A card opened large there is about 270 points wide, which sets its rules at about 6 points and its flavour line smaller; no size a phone can show the whole card at makes them legible.
**The words.** Under a card opened large, on a phone, stands a panel with what the card prints, as type: the name and class; the rules at 1.04rem (a Trader's ability under its name); the Synergy, Epiphany or Saving Face line; a Trader's Insight, Influence and Nerve; the price and what it sells for or pays; the flavour line. The card gives up height to it (36% of the window, where it had 52% to 60%), and the buttons stay at the foot of the screen while the rest scrolls under them if it must. The same in the binder and for a Market Report.
**Where the words come from.** Not from the table, whose own descriptions of the cards are worded differently in places. `/rcana-print?words=1` (new; `TellWords` in `src/app/rcana-print/page.js`) draws nothing and posts to the page that frames it what every card's frame prints: `rcana3Model`, the frame's own account of itself, so the panel cannot drift from the card. On a phone the table asks for it once, in a hidden frame, a moment after it loads (`askCardWords`), and keeps the answer (`CARD_WORDS`); `showFace()` leaves a box under the card and `cardWordsShow()` fills it. Same origin only.
**Also:** the line under a large card ("No. 26 · Uncommon · trader · tilt it · tap to flip") was half hidden behind the live card's frame on a phone; it stands above it now.
**Checked** in the browser at 375×623 with storage blocked: an Asset with its buttons, a Trader (ability, Synergy, traits, flavour), a Market Report with Epiphany, and a card that cannot be played yet with its reason, each with the words panel filled, nothing cut and nothing to scroll; three scripted turns in which every card opened had its words, with no script error. The desktop table at 1549×723: no panel, no hidden frame asked for, the large card the size it was.
Not done: the printed card itself is unchanged, and so is the card a finger stands up in the fan, whose text is as small as before; that one is for telling cards apart, and a tap opens it. To decide: whether a desktop wants the panel too (its large card is 450 points wide and can be read).

### Applied (2026-12-02): on a phone a card opened large can be enlarged to fill the screen
Michelle: "Could we give the user an option to closely inspect the card by allowing the card to scale up to most of the viewport?" The words panel had taken the card's height (36% of the window); this gives it back on request.
**Enlarge.** Beside a card opened large, on a phone, is a button, Enlarge. It sets the card at 92% of the screen's width, or as tall as the window less 7.5rem where that is less: 345 by 478 points on a 375 by 623 screen, where the card beside its words is 162 by 224. Nothing else is on the screen but the way out, which of the hand it is ("3 of 7"), and a row under the card: the same button, now Smaller, which brings the words and the play buttons back, and for a hand card the arrows to the cards on either side. From an enlarged card the next one opens enlarged; a card opened afresh from the hand opens with its words. The live card fits itself to its frame, so it is drawn at the new size, not stretched, and it still tilts and turns over. The same for a Market Report and in the binder (no arrows there). `cardInspect()` and `.lightbox.inspect`; the button is in `showFace()`'s markup and hidden off a phone.
**A fault this found.** The words panel orders the large view's parts with flex `order`, and that also orders how they are painted: the card's live frame, which is a quarter wider than the card, was painted over the way out wherever the two met. Beside the words they do not meet; enlarged, the frame covered the × and took its taps. The × stands over the frame now (on a phone).
**How large the type is.** Enlarged on a 375-point screen the card's rules are 5 to 8 points (the frame sets them at 17, 14 or 12.5 units of its 744 by their length, a tenth less on a Trader: 8 points for a short line, 6 for a long one, 5 on a Trader) and its flavour line about 5: a quarter larger than the view Michelle could not read (272 points wide), and sharp, but still too small to read in comfort. The words panel is the one to read by; this is for looking at the card.
**Checked** in the browser with storage blocked, at 375×623, 390×664, 360×640, 430×800 and 320×568: the button on the screen and tappable beside the card, the enlarged card inside the screen with its row under it, the × tappable, nothing to scroll; the arrows from an enlarged card (the next opens enlarged, and says "4 of 7"); Smaller, then the card's own button plays it; a Market Report; a card in the binder; where the button stands if the words have not come (inside the screen, at the card's corner). The desktop table at 1549×723: no button, the large card the size it was, the × as it was. No script error.
Not tested: a real phone (the tilt and the turn-over of the live card at this size, by touch). Note for whoever reads the pictures in this log's neighbours: three of the phone pictures sent earlier the same evening (the fan at rest, a card stood up, the words panel) were cut 18 points short at the right and 30 at the foot by the capture, not by the table.
To decide: whether to go closer still (twice this size, moved about with a finger), which is the only way the printed rules themselves get to a comfortable size on a phone this narrow.

### Applied (2026-12-02): the Market Report's card fills its window and opens large; Escape no longer freezes the table
Michelle, of the window a round's Market Report is shown in, on her phone: "the card is too small to see well, and i can't enlarge it. There's a lot of empty space in the modal where we could enlarge the card." The card was sized as a fifth of the screen's height: 125 by 173 points on her phone, 145 by 200px on a desktop 723px tall, in a window that left a third of the screen unused.
**The card takes the room the words leave**, at every size of window. The window is a column and the card's row (`.fate-stage`, new, around `.fate-flip`) is the one that gives: half the screen's height to start with (two thirds on a phone, where the window is now nearly the whole screen), less when the report's words are long or a die or a list of what changed hands joins them, never under 9rem; the card is as large as its row allows (the row is a size container). On a 375 by 623 phone the card is 297 by 411 points, 266 to 285 wide under a long report, and about 200 wide in the fullest case tried (a long report and both lists). On a desktop it is 215 to 239px wide at 1549×723 and 405 at 1920×1080; a tablet's scaled table gets 353 of its 1031. The window never needs scrolling to reach Continue.
**The card opens large.** Turned over, it is a button with a mark at its corner: a tap or a click (or Enter) shows it large over the report, as any card on the table is shown. On a phone it opens enlarged (345 by 478 points, live), since the window already says what the card does, with Smaller for its words; on a desktop it is the usual large view (459 by 636). The large view lives inside the report's window while it is open, as it does in the binder, and goes back to the page when the report is dismissed.
**A fault this found, and it was there before.** The Market Report and the opening roll are modal windows, and a browser closes one on Escape. The game was waiting for the window's own button, so it waited for ever: on the build before this one, Escape on a Market Report left the table with no deck to draw from and no turn to end (tried on the desktop table). `stayOpen()` declines the Escape, and opens the window again if the browser closes it anyway, as it may the second time; a window the game has finished with is taken out of the page first, so it stays shut. Both windows have it. The Hail Mary's window already took Escape for Continue and is untouched.
**Checked** in the browser with storage blocked: the report at 375×623, 320×568, 390×664, 430×800 (phones), 1031×1101 (a tablet's scaled table), 1549×723 and 1920×1080, each inside the screen with nothing to scroll; long reports, The Wheel's and The Whale's lists, and a made-up die and lists on the longest report; the card tapped (enlarged, Smaller, the way out, then Continue: the round goes on and the large view is back on the page); on the desktop the card clicked, Escape (the large view closes, the report stays), Escape again (it stays), Continue (the turn begins); the opening roll with Escape pressed twice (it stays, and the game goes on from its button); eleven reports played through in three scripted games (six of them before the last change to the layout) and the first report of seven more deals, with no script error.
Not tested: a real phone; a phone's Back gesture, which some browsers treat as Escape.

### Applied (2026-12-02): on a phone the vending machine is most of its window; the gold note fades by itself; a full desk gives way
Three things from Michelle's phone, and one found on the way.
**The vending machine.** "The trait diagram dominates the screen, but it should be much smaller than the machine." The triangle of traits stood about 300 points tall under a machine of 190. A first try set the words in a box across the screen over a flattened triangle; of that: "rather than stack the info box over the diagram, let's put them side by side, thereby giving the machine even more room, and avoiding stretching the diagram horizontally." Now, on a phone, the window is a grid as tall as the screen. The machine is the row that takes what is left: 355 by 407 points of a 375 by 623 screen, 448 tall at 390×664. Under it, side by side: on the left the words in a box (empty, it says "Press a drink on the machine, or tap a trait."; then the coin going in; then the drink that dropped and what it did) with the way out under it; on the right the Trader's traits, the same triangle in its own proportions at about a third the size (170 by 191 points with its labels), each trait still a button for its drink. The box of words is as tall as the diagram allows, so the machine does not change size when a result is written (the longest result fits it at 375 wide; at 360 the machine gives 13 points for that one result, at 320 it gives 59). CSS only, in the phone block; the desktop's machine and panel are as they were.
**The gold note is a toast now.** "The yellow pop-up appears and if the player doesn't clear it, it can cause confusion, such as in this case where the vending machine modal's title is covered. Maybe the miracle notice should be a toast instead." It was a toast in name only: it stayed until its × was pressed and lay over whatever opened after it. `toast()` now fades it once it has been in view long enough to read (4 to 9 seconds by its length; the note that a player has reached $1 billion gets 12), a tap anywhere on it sends it away, and it stands under a choice, a notice or a card opened large (z-index 35 at every width; it was 50 or 60), never over one. While one of those is up its clock stops, so it is still there to read afterwards; kept waiting more than 15 seconds it is dropped, not shown late. A new deal and the end of a game clear it. It is `role="status"`. Every gold note goes this way, not the Miracle's alone.
**A full desk on a small phone (found while testing; not asked for).** On a 375 by 623 screen a desk in the middle of a game was taller than the window: 30 points with one Calamity, about 90 with holdings, an effect and BOT's Short, the hand already at its least. Two changes, on a phone only:
- *A Calamity on your desk is one row.* It was two: its line among what is in effect, and under that a tray headed "Calamities on you" with the card. The line gives way to the tray (`.on-desk`, set in `renderPlayerEffects`/`renderEffectList`), whose card now has its name and what it does beside it; the whole row is the card's button; the heading is kept for a screen reader. 41 points where it took 85. The Liquidity Trap keeps its line too, which is where the money it holds is told.
- *The least needed gives way, only when it must.* `phoneFit()` lays the table out in full and measures it; if that is taller than the window it marks the table `.tight`: the news line is one line, the Trader's card is smaller and its traits are their marks and numbers without their names (a tap on one says its name and what it does), the coach is its one line with a smaller portrait, what is in effect on BOT's desk waits for their desk to be opened, the holdings are smaller, and the hand may be 86 points tall where its least was 104. Nothing moves to another place, and with room again all of it is back. Decided afresh from the full layout each time, so it cannot flicker; not while BOT's desk is open. In the games tried the room goes back to the hand: its cards were 95 to 115 points wide through the middle of a game (75 with the fullest desk tried: three holdings, an effect, BOT's Short), where they had been 62.
**The news line** read "You put $5M in the vending machine and presses Coffee": `youSay()` turned the first verb and not the second, some words on. It reads "press" now.
**Checked** in the browser with storage blocked. The vending machine at 375×623, 390×664, 430×800, 360×640 and 320×568: everything on the screen, nothing to scroll, the labels inside the diagram's panel; a go at it (the can drops, the words and the numbers change, the machine keeps its size); the longest result, written in; the drawn machine that stands in when the 3D one cannot start; the desktop's layout unchanged. The note: it fades (5 seconds for 47 letters), it is under a choice and waits for it, it is dropped after 15 seconds of waiting, a tap sends it away; on the desktop it is still on the news line and fades. The desk at 375×623 through three scripted games, fourteen turns, and the fullest desk of a fourth: never taller than the window, tight on and off as the desk fills and empties; a Calamity's row with a made-up Calamity (no real one came up in these games); the desktop not marked tight, its hand, traits and coach the sizes they were. No script error.
Not tested: a real phone. To decide: whether the traits should lose their names when the desk is full, or something else should give first.

### Applied (2026-12-02, night): stale card text and the small bugs from the review; the God Candle burns for its round; three Calamities fit a phone
The review at the head of this work (given in the chat, not kept in this log) ended with a list headed "Stale text and small bugs". Michelle: "i'd like to get the text and small bugs fixed and then the selling change." This is the first half. One of the nine turned out to be a rule that did not work, and testing on a phone found one more thing.
**Fire Horse, The Holy Roller and the God Candle say what they do.** The table's `FX` map still gave their Playtest 2 handouts ("every player banks $75M", "draws a card and collects $10M"), and so did the printed lines in `faces.js`. All three are market cards at this table, so their lines are in `TRINITY_TEXT` (`set/trinity.js`) now, which the code-drawn card and the table both print: Fire Horse "A bull market: this round, every Asset sells for $75M more", The Holy Roller "She rolls the die. 5 or higher: a bull market, every Asset sells for $50M more this round. 4 or lower: a bear market, $50M less", God Candle "A bull market: this round, every Asset sells for $100M more". The three `FX` entries are gone; `faces.js` keeps its Playtest 2 lines, with a note that they are printed over. **The still pictures of these three cards (`face3.webp`) still carry the old lines** and are Michelle's to render: `npm run rcana:faces -- --frame 3 holy-roller fire-horse god-candle`, then `npm run pt3:build`. Until then the small card in the Market Report window says one thing and the words under it another.
**The God Candle did nothing more than half the time (an engine bug, found while putting its text right).** Its rule was "until the drawer's next turn", written for a card a player drew in their own turn. As a Market Report it is turned before anyone has played: turned for the round's first player it went out at the start of that player's turn, before a single sale, and turned for the second player it lasted through the first player's turn only. In 10,000 bot games (Devotion against Degen) 2,115 of 3,550 God Candles paid nothing, and only the first player ever sold with one. Turned as a Market Report it now burns for the round, like every other market card, and goes out when the next one turns (`pt3-sim.js`: `fx.godcandle.fate`, set in `event()`, cleared in `flipFate0()`; drawn from a deck with `--nofates` it is as it was). The same 10,000 seeds after: 5,469 sales at +$100M where there were 1,537 (1.54 a candle, from 0.43); Devotion wins 49.9% (49.1% before), the first player 49.9% (50.0%), a game lasts 6.97 rounds (7.10), 7.0% are over by round 4 (6.4%). The General shuffle: 49.8% to the first player (50.1%), 6.63 rounds (6.76), 9.7% over by round 4 (8.6%). The table says "For this round." beside it, and the rules name it with Fire Horse.
**A Calamity on a desk is in $M.** The three places that show one lying on a desk printed the set's own line: "Pay 1 to the bank at the start of each turn", "Bank at most 75 Prosperity from a single card", "every Liquidity they collect". They go through `moneyText` now (`hazText`): "Pay $10M to the bank…", "Collect at most $75M from a single card", "everything they collect…".
**Small ones.** A second Hail Mary roll is a Miracle's and was labelled "Dashboard reroll": it reads "✦ A Miracle: rolled again. The first roll was 7." The action an apparition gives after the usual three was announced as "Speed" (the pass that ends the three is itself one of the three, so the engine's flag for an apparition's action was not yet set): it says "An apparition" now, and "The Singular80" when that is why. BOT's go at the vending machine said "ethos +1": the engine's log names the traits as the table does (Insight, Influence, Nerve). Every Location wore the Nativity's "Figures 0/3": only the Nativity does. "The drawer's next turn" became "the player who turned it's next turn": no card says it now, and the possessive is put right for any that does.
**The Visitor's choice.** It was every card she could bring back as a gold button, twelve at most, with "She arrives: draw two cards" after the last of them, a plain one. Now "She arrives: draw two cards" comes first, in gold; under it "Or she departs: take one card back from your discard pile." and the cards by name, plain, two to a row (`askMany`'s new `alt`; its other callers are as they were).
**The caption under a card opened large** lay behind the live card's frame on a desktop, which is wider and taller than the card. It stands over it now (it already did on a phone).
**Already right** when looked at again: the review's "the desk shows base traits only". The chips show the traits in play (drinks and Relics counted), and the tip says "The card says…" when that differs.
**A Calamity at the Trader's seat, on a phone (found while testing; not asked for).** Scandal, Rug Pull and Bear Market sit with the Trader, and a phone drew them as a column 7.5rem wide: picture, name, the rule wrapped over four lines, Clear under it, 109 points. With a second Calamity on the desk the page was 44 points taller than a 375 by 623 window. It is one line now, as on the desktop table: a small picture, the name, Clear. Two more steps for a full desk: when the desk is `.tight`, a Calamity at the seat is told by that line alone (its line among what is in effect goes: `.at-seat`); and if the desk is still too tall, `phoneFit()` marks it `.tighter`: the Calamities on the desk are named, not described (two to a row), and the hand may be 67 points tall.
**Checked** in the browser with storage blocked (the stored binder and the sound setting were read before and after: unchanged). On a 1500 by 723 window: The Visitor's choice with twelve, two, one and no cards, each answer given back to the engine; the three lines on the cards opened large, each fitting its box; a Calamity's line at the seat, on the desk and among what is in effect, on both desks; the Chart Cathedral without the badge and the Nativity with it; the Hail Mary's window after a Miracle; the apparition's action, and The Singular80's; BOT's drink ("Hopium Hops drops: Influence +1 for the rest of the game"); the caption under a card; a game in which the God Candle was put on top of the Market deck for round 5, turned for the first player: BOT sold at +$100M, it still burned in my turn ("For this round."), and round 6 began with "God Candle blows over"; two games of four and six rounds, no script error. On 375 by 623: The Visitor's choice with twelve cards, nothing to scroll; the words under The Holy Roller opened large; the desk with none to five Calamities, with and without three holdings, a Relic and a news line. Without holdings every count fits. With them, up to three Calamities fit (the hand 68 points tall at the worst); four are 39 points past the window and five 71. At 360 by 640 the same, 22 and 54 points. At 320 by 568 a full desk with one Calamity is 5 points past the window and with two up to 43. In the engine: 300 bot games, 2,144 goes at the machine, none logged with a raw trait name.
Not tested: a real phone. Not done, from the same list: "Bear Market" is still the name of both a Calamity and a market state (Michelle to say which gives way).
**Still open from the review** (so it is on record here). Play: selling is not yet a timing decision (next: several sales a turn, a wider offer die, the next Market Report shown to both; sim numbers first); Nerve's second offer is automatic; Eugene's paper wins; the vending machine pays more than it costs; Assets dominate; Traders in the draw pile; mechanics that test near 50% (Trader switching, good deeds, take-or-hold, the forecast) to cut or merge; the General shuffle's Traders need a re-tune. Table: today's price on each holding, the sum in the offer window and a warning on an Asset that carries a Short; BOT's turn still needs a press for each notice when "slow" is on; End turn has no guard when plays remain; reaching $1 billion still forces a discard to seven; the win card is a small dialog; the apparition's extra action only shows after End turn is pressed; phones held sideways.

### Applied (2026-12-02, night): Bear Market is a Market Report, not a Calamity
Asked which of the two things called "Bear Market" should give way, Michelle: "let's make bear and bull market cards both market states." Bear Market was a Calamity played on a rival ("bank at most 75 from a single card"); a bear market was also what The Sell-Off, Flash Crash and The Holy Roller made of a round. The card is now the mirror of Bull Run: a Market Report, and the round it turns in is a bear market, every Asset $50M less.
**The engine and the set.** `MARKET.bear = -50` (`set/trinity.js`), and `pt3-sim.js` lays it over the set's design as it does the other market cards (`PT3.bear`: an Event, turned, never played). `designs.js` is untouched, so Playtest 2 keeps its Calamity. Nothing can put a Bear Market on a desk any more; the code that capped payouts at $75M is still there and never runs.
**The cards that spoke of the Calamity speak of the state** (each line read with "Bear Market" as the market, which was the least invention): Real Estate and the Savings Bond ("Bear Market cannot cap it", "cannot touch it") are not lowered by a bear market (`bearProof` in `saleBonusFor`; a Gold Bar still rises, and Garth Gila still turns it round); Perpetuals ("Bear Market liquidates it") are liquidated when a round turns bear, for every player (`bearHits()`: not one in cold storage, and not Garth Gila's while his ability is on); The Stimulus clears a Tax Collector or a Liquidity Trap; the Seed Round's harvest is no longer held by anything. Their lines are in `TRINITY_TEXT`, so the card and the table print the same; the table's own lines for them are gone.
**The decks** each lost a card. In its place: a Liquidity Trap in Devotion (in neither starter deck since 12-01, and something of Devotion's for Degen's Stimulus to clear) and a second Tax Collector in Degen. 6,000 bot games for each pair tried, Devotion's share: Trap/Tax Collector 50.5%, Tax Collector/Tax Collector 50.6%, Rug Pull/Exit Scam 50.5%, Trap/Trap 51.4%, Tax Collector/Trap 51.5%, The Inferno/Trap 51.3%, nothing in either 49.2% (and games of 6.80 rounds, 8.2% over by round 4).
**Before and after**, 10,000 bot games on the same seeds. Devotion against Degen: Devotion 50.7% (50.1% before), the first player 50.0% (49.0%), 7.05 rounds (6.99), 7.1% over by round 4 (7.4%), 2.04 Calamities played a game (2.06), a bear market in 16.4% of rounds (12.1%), Perpetuals liquidated in 0.078 of a game. The General shuffle: the first player 49.3% (49.5%), 6.54 rounds (6.60), 10.3% over by round 4 (9.5%), 1.47 Calamities played a game (1.72: its one deck has a Calamity fewer), bear in 15.4% of rounds (11.5%).
**The table.** The rules name Bear Market among the bear markets, drop it from the conditions and from The Stimulus, and say what a bear market does to Real Estate, the Savings Bond, a Gold Bar and Perpetuals. After a bear Market Report a gold note says whose Perpetuals went ("A bear market. Your Perpetuals are liquidated."); The Holy Roller says it in her window. An Event that cannot be played no longer blames a Bear Market.
**Checked** in the browser with storage blocked, on 1500 by 723: Bear Market in the Market deck and in neither player's cards, forty cards a deck, one Liquidity Trap in Devotion and two Tax Collectors in Degen; Bear Market put on top for round 2: its window ("A bear market: this round, every Asset sells for $50M less."), the tag "Bear −$50M", my Perpetuals gone with the note, Real Estate still $150M, a Gold Bar $150M, a Tech Stock $50M; the five cards opened large, each line fitting its box (Bear Market wears the Market tab and no price); a game of six rounds, no script error. The card lint: no errors, the same five warnings as before.
**For Michelle.** The still pictures (`face3.webp`) of eight cards carry lines that have changed today, so the small card says the old thing until they are rendered: `npm run rcana:faces -- --frame 3 holy-roller fire-horse god-candle el-oso real-estate savings-bond the-perp the-stimulus`, then `npm run pt3:build`. Bear Market's still shows its $20M price and "Until cleared" as well. To confirm or change: the two cards put in the decks; Perpetuals being liquidated by every bear market (it was only when a rival played the Calamity on you); Bear Market's type line still reads "Calamity", as The Sell-Off's and Flash Crash's do.

### Trial (2026-12-02, night; nothing applied): is when you sell a decision?
The review's first complaint about play: selling is not a timing decision. Bots that hold out and bots that never do win alike, and a bot that sees next round's Market Report and waits for the better round loses, because with one sale a turn a sale not made is a sale lost. Michelle asked for "the selling change" after the text and bugs, with numbers before anything is built. These are the numbers, on the engine as it stands tonight (the God Candle burning for its round, Bear Market a Market Report). `pt3-trial-selltiming.mjs`, 4,000 bot games a line, about ±1.5 points, the same seeds on every line.
"Waiting is worth" is the share won by a player who holds a sale when next round's market is $50M or more better (never a sale that wins, a gamble or a fading Asset), against one who sells as usual, less the share the same seat wins when both sell as usual. "Both waiting" is the game when both do it.

| the rule | Devotion against Degen: waiting is worth | both waiting: rounds · over by round 4 | General shuffle: waiting is worth | both waiting: rounds · over by round 4 |
|---|---|---|---|---|
| as built: one sale a turn, the offer die −100..+100 | −3.8 | (as usual: 7.04 · 6.8%) | −1.4 | (as usual: 6.62 · 9.1%) |
| two sales a turn | +1.8 | 6.69 · 9.7% | +2.0 | 6.31 · 13.5% |
| any number of sales a turn | +4.0 | 6.58 · 12.4% | +3.0 | 6.20 · 16.8% |
| two sales, the die −50..+50 | +1.7 | 6.95 · 7.9% | +2.9 | 6.52 · 11.2% |
| any number, the die −50..+50 | +3.4 | 6.82 · 10.3% | +3.5 | 6.41 · 14.0% |

On two other sets of seeds (scratch runs, the same 4,000 a line) waiting was worth −2.8 as built, +1.5 with two sales, +2.9 and +3.1 with any number, +3.3 with two sales and the narrower die, +4.1 with any number and the narrower die: the order holds, and each figure moves a point or two.
**What they say.** More than one sale a turn is what turns waiting from a mistake into the right play; two sales give about +2 points and any number about +3.5. A narrower die adds little to that, but it gives back the length: more sales alone shorten the game by a quarter to half a round and raise the share of games over by round 4 from 7% to 10 to 12% (9% to 13 to 17% in the General shuffle); with the die at −50..+50 two sales leave both about where they are. A wider die (−150..+150, as the review suggested) does make holding out for a better offer worth 4 points, but 16 to 20% of games are then over by round 4, so it is not recommended. Holding an offer under the price is worth nothing at either of the other widths. When both players sell at once and may sell more than one, Degen gains (Devotion 46.5 to 47.6%); when both wait it is level (50.4 to 51.0%).
**Not built, and for Michelle to choose:** (1) two sales a turn, the offer die −50..+50, next round's Market Report face up for both players: the closest to today's game; (2) any number of sales, the same die and report: a stronger pull to time, games a little shorter; (3) any number of sales and the die left alone: the simplest to say, and the shortest games. In each, BOT would wait as the trial's player does, or a player who waits would simply be ahead of it. Still to settle with it: what Insight 4 reads if everyone reads the next Market Report (the one after it, perhaps); and that a narrower die takes something from Stop Loss, Limit Order, the Chart Cathedral and Nerve's second offer, which are all about a bad face.

### Applied (2026-12-03): any number of sales a turn, and next round's Market Report read by both; a phone's menu put back
Michelle, of the selling trial above: "ok we can try 'any number of sales and leave the die alone'."
**The rule** (`pt3-sim.js`: `RULES.sells`, `RULES.forecast`). You may sell as many Assets in a turn as you hold; each still gets one offer a turn, and an Asset bought this turn still waits a turn. Next round's Market Report lies face up, and both players read it; it was Insight 4's alone. The offer die is as it was (−100..+100). Insight 4 gets nothing in its place for now (asked, not yet answered: it could read the report after that one).
**BOT waits too** (`GreedyBot.holdsFor`), or a player who waited would simply be ahead of it. It does not sell an Asset into a round that the next one beats by $50M or more for that Asset (so not a Gold Bar before a bull market that follows a bear, and so on). It sells all the same when the Asset is a gamble or is fading, when a bear market next round would liquidate it (Perpetuals), when someone is already at the goal, so the game ends with this round, or when selling everything it may would win. The coach advises by the same rule, and says what it is holding for ("Hold Tech Stock and The Cellar: Bull Run next round is the better market").
**Before and after**, 10,000 bot games on the same seeds, the bots as the engine has them. Devotion against Degen: Devotion 50.2% (50.7% before), the first player 50.3% (50.0%), 6.52 rounds (7.05), 13.1% over by round 4 (7.1%), 9.0 sales a game (8.9), two or more sales in a turn 2.08 times a game (0.46, from extra actions), three or more 0.58 times (0.01), six the most in one turn. The General shuffle: the first player 50.2% (49.3%), 6.13 rounds (6.54), 17.0% over by round 4 (10.3%), seven the most in one turn. So the game is half a round shorter and nearly twice as many end by round 4, as the trial said it would be; the decks are level.
**The table.** Next round's report stands beside this round's for everyone, with the market it makes as a tag ("Next round · Bull Run · Bull +$50M"; "Bull or bear" for The Holy Roller). On a phone it is words where it was a thumbnail: "Next", the report's name and its tag; a tap opens the card. This round's report keeps its name on one line and its tag at the start of the second, in the same 45 points. The market's offer says what next round would mean for the sale in hand, where take-or-hold is decided: "Next round is Bull Run: the market will be $50M better for this sale", or "…a bear market liquidates Perpetuals". The turn's three steps keep Sell open and count the sales ("◐ Sell ×2"). An offer turned down was reported as "kept Perpetuals after the sale was blocked"; it reads "held Perpetuals: the market's offer was turned down". The rules say all of it (Your turn, Assets, The Market deck), the Insight chip and the Traders' one-line pitches no longer promise a private reading.
**A phone had lost its menu (my bug, found now).** When the Enlarge button was added on 12-02, the edit replaced seventeen lines of the phone's script where it should have followed them: the ☰ menu's opening and closing, BOT's strip opening BOT's desk, the Market Report's line opening its card, and the layout being fitted again when the window changes size. From then until this build none of the three could be opened on a phone, and nothing in my later checks went back to them. The lines are back as they were (`phone_edits.py`), with a note. Michelle's commit `b1ea842` has the broken version.
**Checked** in the browser with storage blocked (the stored binder read before and after: unchanged). On 375 by 623: the menu opens as a sheet with its four buttons and three lists and shuts on a tap elsewhere; BOT's desk opens from its strip and shuts from its head; the report's line opens this round's card and "Next" opens next round's; the report row with a bull, a bear, The Holy Roller, a report that makes no market and the longest name, 45 points tall in each, the page never taller than the window (also at 360 by 640 and 320 by 568); the offer's window with a bear market next and Perpetuals in hand, inside the screen; a sale, and the count in End turn; a game to round 6: BOT turned down an offer on Real Estate early on, and in round 5, a bull market, sold it and a Dividend Stock in one turn; the page was 623 of 623 at each of my turns. On 1500 by 723: three Assets, two sold in one turn ($150M and $50M: Sell ×1, then ×2) and the third held, with no sale left to ask for; the coach holding for a bull market; the Insight chip without the old sentence; a game to round 4. No script error.
Not tested: a real phone. `pt3-trial-selltiming.mjs` now sets each line's own rules, so it still measures the old rule against the new.

### Applied (2026-12-03): the Rules read against the engine; three lines brought up to date
Michelle: "are the 'Rules' up to date?" The whole Rules window (2,861 words) was read against `pt3-sim.js` as it stands. What the last two days changed was already in it: any number of sales, next round's Market Report read by both, Bear Market among the bear markets and out of the Calamities, the God Candle at $100M, what a bear market does to Real Estate, the Savings Bond, a Gold Bar and Perpetuals, The Stimulus. Three lines were behind:
- *The binder.* "Six cards are only in the General shuffle": five now, since Liquidity Trap went into Devotion. They are named (The Inheritance, Rewind, The Rose, Back to the 80s, The Mother Lode), and The Singular80, which only turns up there, is said beside them.
- *Cold storage* kept an Asset from "a Bear's liquidation": it reads "a bear market's liquidation".
- *Perpetuals.* The rules did not say that Garth Gila's are not liquidated by a bear market. They do now.
**Checked against the engine and found right:** $150M to start and two candles for whoever does not go first; five cards dealt, eight to The Octobot, who holds eight where others hold seven; two cards drawn; the offer die's eight faces; the three gambles (Meme Coin, Racehorse, Oil Field Claim); $30M to clear a Calamity and $30M for a Grace sold by The Octobot; Saint's Skull's $30M on every sale; the three Synergy sets; the bull and bear Market Reports and their amounts; Tech Rekt's $10M, The Black Swan's 1 and 8 for $200M, Special Offer's half, Flash Crash's quarter from $80M; Stop Loss's $25M; the Prediction Market's stake and three payouts; the Pawn Shop's $20M; The Short's $100M and its bull-market way out; the vending machine's $5M, its half, its $80M and its three drinks and three points; the fourteen apparitions by name; the Hail Mary's odds by candles, The Fountain's fifth face, $200M then $100M; everything The Gambler's Lucky Streak is said to touch; eleven Traders, forty cards a deck.
Not checked: the window as drawn (the three lines were confirmed in the built page's text, not looked at in a browser), and the sentences that describe a single Trader's or card's own ability beyond the ones above.

### Trial (2026-12-03, morning; nothing applied): which mechanics earn their place?
The review said the table carries about two dozen mechanics in a game of seven rounds. Michelle: "Which ones should i get rid of?" Three measures on the engine as it stands (any number of sales, next round's Market Report read by both), bots only. `pt3-trial-mechanics.mjs`, 4,000 games a line, about ±1.5 points, the same seeds on every line; the count is from 3,000 games.

**How often each thing happens** (a game of 6.5 rounds, both players together): Assets bought 12.8 · sales 9.0 · Influence's roll on an offer 8.0 (3.7 succeed) · the vending machine 6.6 · apparitions 4.2, each with its extra action · Calamities played 2.5 · strikes 2.5 · candles lit 2.5 · Hail Marys 2.1 (1.1 answered) · Miracles spent 2.1 · Relics 2.0 · Graces 1.9 · becoming another Trader 1.6 · Nerve's second offer 1.6 (about $69M each time) · Opportunities 1.5 · Locations visited 1.3 (Pawn Shop 0.39, The Catacombs 0.36, Prediction Market 0.25, Chart Cathedral 0.15, The Nativity 0.15) · Calamities cleared 0.85 · cards pawned 0.82 · market bets 0.81 · The Short 0.75 · Assets sent to cold storage 0.59 · Nerve turns a Calamity away 0.52 · Influence carries one past Nerve 0.39 · Limit Order 0.37 · disgraces 0.30 · uncorks 0.30 · offers held 0.15 · Stop Loss 0.13 · Saving Face 0.08 · good deeds 0.05.

**A player who never uses it**, against the standard bot. The control, both standard, wins 49.7%. Each line was checked to take the thing out of that player's game (0.00 a game) and leave it in the rival's.

| never… | wins | against 49.7% |
|---|---|---|
| prays the Hail Mary | 43.1% | −6.6 |
| plays a Calamity | 44.7% | −5.0 |
| spends a Miracle | 45.6% | −4.1 |
| plays a Grace | 46.9% | −2.8 |
| equips a Relic | 46.9% | −2.8 |
| waits for a better round to sell | 47.5% | −2.2 |
| plays an Opportunity | 48.6% | −1.1 |
| uses the vending machine | 48.8% | −0.9 |
| holds an offer (takes every one) | 49.0% | −0.7 |
| pawns a card | 49.0% | −0.7 |
| uses a Limit Order | 49.1% | −0.6 |
| bets at the Prediction Market | 49.3% | −0.4 |
| plays a Remedy or pays to clear | 49.4% | −0.3 |
| gives a card (a good deed) | 49.5% | −0.2 |
| plays The Short | 49.6% | −0.1 |
| becomes another Trader | 50.3% | +0.6 |
| uses cold storage | 51.1% | +1.4 |
| uncorks The Cellar | 51.1% | +1.4 |
| visits a Location | 51.9% | +2.2 |

By deck (`--deck`: that player holds the deck in every game). Devotion, control 50.6%: never visits The Nativity 50.4% · the Chart Cathedral 50.0% · the Pawn Shop 51.0% · any Location 49.5% · never uncorks 52.6% · never becomes another Trader 51.7%. Degen, control 47.7%: never visits The Catacombs 52.5% · goes there but never uses cold storage 50.8% · never visits the Prediction Market 48.1% · any Location 53.2% · never becomes another Trader 47.4%.

**Taken out for both players.** A line that takes cards out leaves the decks that much thinner: nothing is put in their place.

| | rounds | over by round 4 | first player | Devotion |
|---|---|---|---|---|
| as it stands | 6.58 | 12.3% | 49.9% | 51.3% |
| no good deeds | 6.59 | 12.3% | 49.9% | 51.5% |
| scandal the only state (no disgrace, no Saving Face) | 6.54 | 12.4% | 50.1% | 51.8% |
| a Calamity is no strike at all | 6.41 | 13.4% | 50.1% | 49.8% |
| Influence does not carry a Calamity past Nerve | 6.45 | 12.8% | 50.5% | 52.6% |
| no second offer for Nerve | 6.79 | 11.0% | 50.2% | 53.4% |
| an apparition gives a Miracle only (no extra action) | 7.06 | 6.4% | 50.6% | 51.2% |
| no vending machine | 6.91 | 8.7% | 50.7% | 50.2% |
| no uncorking | 6.46 | 13.2% | 50.3% | 53.3% |
| no Trader cards in the decks | 6.28 | 14.7% | 48.2% | 50.6% |
| no Catacombs | 6.40 | 14.1% | 49.5% | 46.2% |
| no Pawn Shop, no Prediction Market | 6.48 | 13.1% | 49.6% | 51.5% |
| no Locations at all | 6.25 | 15.2% | 49.6% | 45.0% |
| the cut list, less the apparition change | 6.00 | 16.1% | 47.4% | 52.1% |
| **the cut list together** | **6.69** | **7.9%** | **49.1%** | **49.8%** |

General shuffle: as it stands 6.11 rounds, 17.3% over by round 4, first player 49.1%; an apparition gives a Miracle only 6.62, 8.4%, 51.1%; the cut list less the apparition change 5.56, 22.6%, 51.2%; the cut list together 6.23, 10.3%, 49.6%.

**What they say.**
- *Six things decide games,* in this order: the Hail Mary, Calamities, Miracles, Graces, Relics, and when you sell. Nothing from Opportunities down to The Short can be told from zero at this number of games. That is not a reason to cut a thing by itself (the vending machine is the most used thing on the table that is not buying or selling, and without it the game is a third of a round longer); it is a reason to ask what each of the others costs in rules.
- *No Location is worth the visit to the bots,* and The Catacombs cost Degen about five points. Part of that is the bot's habit of sending its best Asset down, written before the selling change; part is the rule: one Asset comes up a turn, and selling is now about several in one good round. Taking the Catacombs out moves the decks' split five points towards Degen, which is Degen no longer hurting itself, not Devotion needing its Locations.
- *Becoming another Trader* happens 1.6 times a game and is worth nothing in either deck. Trader cards are 6 of Devotion's 40 and 7 of Degen's; with the 3 and 2 Locations, nine cards of each deck.
- *Disgrace and Saving Face:* with scandal the only state, nothing moves. *Good deeds:* nothing moves.
- *The second jobs of two traits* move the length a little each way (Nerve's second offer shortens the game by a fifth of a round; Influence's carry lengthens it by an eighth) and the decks' split by a point or two.
- *An apparition's extra action* is the largest lever on length here: without it 7.06 rounds, and half as many games over by round 4.
- *Together* (the cut list: no Trader cards and no Locations in the decks, scandal the only state, no good deeds, no uncorking, no second offer for Nerve, no carry for Influence, a Miracle but no extra action from an apparition) the game is as long as it is now, 6.69 rounds, with 7.9% of games over by round 4 where 12.3% are, and the decks level, playing from 31 cards each with nothing put in the freed places. Without the apparition change the thinner decks run fast: 6.00 rounds and 16.1%.

**What this cannot say.** Bots are not people: a mechanic the bots play badly looks worse than it is, and none of this measures what is fun or what gives the table its character. One line is ±1.5 points. `trait3: ''` is not a way to switch Influence's carry off: with no third trait the engine pays cash for the third drink again (6.14 rounds); the trial uses `'none'`.

**Not built, and for Michelle to choose.** Recommended, in the order of what each saves: (1) Locations out as a type, The Catacombs and cold storage first (the Nativity and the Chart Cathedral could come back as Relics); (2) Traders chosen before the deal and never drawn; (3) an apparition gives a Miracle, not an action as well; (4) one job a trait: no second offer for Nerve, no carry for Influence; (5) scandal the only state; (6) no good deeds; (7) no uncorking. About 500 of the Rules' 2,900 words go with them. Kept: everything in the first six lines of the table, the Market Report, the vending machine, the first job of each trait. On the edge, and left alone for now: The Short, Remedies and paying to clear (clearing is worth nothing to the bots, but a player under a Liquidity Trap wants a way out), the Prediction Market and the Pawn Shop if Locations stay. If the decks are refilled to forty, the eight places a deck are a re-tune of their own.

### Agreed (2026-12-03; nothing built): the cut list, and a brief for whoever builds it
Michelle, of the trial above: "i think this is a solid proposal. I will work on creating replacement cards, and we move The Nativity and Chart Cathedral to relics or events. Could i delegate this to another model, like Opus?" So the seven cuts stand as the plan: Locations out as a type, Traders chosen before the deal and never drawn, a Miracle and no extra action from an apparition, one job a trait, scandal the only state, no good deeds, no uncorking. The Nativity and The Chart Cathedral stay in the game under another type, hers to choose; the replacement cards are hers.
`PT3-CUT-LIST-BRIEF.md`, beside this log, is written for a session that starts with nothing: her rules for work in this repo, the files and the build, each cut with where it lives in the engine and the table and what it touches that is easy to miss (Purgatory returns a discarded Trader and will need a new line; `trait3: ''` is not the switch for Influence's carry; three awards show their gold frame on Locations; the Good Deed award is retired; a stored binder must still load), the decks after the cuts (31 cards each, level in the trial), how to know it worked, and what is still hers to decide.
Nothing in the engine, the table or the rules has changed. Not checked: the brief has not been followed by anyone yet.

### Applied (2026-12-03): the cut list. Seven mechanics out, three Locations under new types
Michelle: "We'll need a new rule for Purgatory. Players will now choose one Trader and stick with it through game. It sounds like you might as well implement the mechanics cut." And, while it was being built: "Back to the 80s could be converted to an event too".

**What a player meets now.**
- *One Trader.* Before the deal you choose one of your deck's own (five in Devotion, six in Degen, any of the eleven in the General shuffle, less the one your rival takes). No deck holds a Trader card and nobody becomes another Trader. The decks are played from 33 cards (Devotion) and 31 (Degen); the General shuffle from 52, with its 22 Market Reports apart as before.
- *No Locations.* Pawn Shop, Prediction Market and The Catacombs are out of the set; cold storage, the pawn and the market bets went with them, and so did the Racehorse's track Synergy. **The Nativity** is an Event: set it out, and three rounds on the Niño arrives, a candle is lit and it pays $75M (the Seed Round's way). **Back to the 80s** is an Event that stays in effect once played: for the rest of the game its player looks at one more card when they draw. **The Chart Cathedral** is a Relic and does what it did.
- *An apparition gives a Miracle,* and no extra action. (The Singular80's extra action for everyone is its own rule and stays.)
- *One job a trait.* Nerve turns a Calamity away and no longer gets a second offer. Influence talks an offer up and no longer carries a Calamity past Nerve.
- *Scandal is the only state.* A strike on a Trader already in scandal does nothing more. No disgrace, no Saving Face.
- *No good deeds:* no card is given to a rival, and clearing a rival's Calamity lights no candle. *No uncorking:* The Cellar is an Asset that grows, and nothing else.
- *Purgatory* returned the last discarded Trader. None is discarded now: it lights its candle and nothing more, until Michelle writes its new line.

**Where it is.** `pt3-sim.js` (THE CUT LIST): `ROSTER` and the Trader seated from it; `RECIPES` without Traders or the three Locations; `RULES` `apparitionGift ''`, `nerveOffer false`, `earnedHalo false`, and two new switches, `inflCarry false` and `oneState true`; `bloom`/`candle` for The Nativity, `p.standing` for Back to the 80s; the Cathedral read from the Relics. The engine's Location code and the code that plays a Trader from a hand are still there and nothing reaches them. `set/trinity.js`: `RETIRED`, `RETYPE`, and the printed lines of The Nativity, Back to the 80s, The Cellar and Purgatory. `set/index.js`: `RCANA_SET3`, the set as Playtest 3 prints it, which `/rcana-print?frame=3` reads; `RCANA_SET` and every other frame are as they were. `RcanaCard3.jsx`: Epiphany's line reads "A Miracle", no card wears Saving Face, the Racehorse has no track. `pt3-build.js` takes whatever names the engine imports from `trinity.js`. The table: the start page, the Rules window (2,861 words to 2,490), the trait chips and pitches, the coach, the effects on a desk, the deck lists and the gallery, the binder (85 cards; the three Locations have no pocket, and what a stored binder holds of them is kept and not shown) and the awards (Good Deed is retired; Photo Finish's gold frame is on Quicksilver; Luck of the Draw's stays on Back to the 80s). `pt3-rig.js` is new: the test rig, saved so the next session need not rebuild it.

**Measured** (`pt3-trial-mechanics.mjs`, the line "as it stands", 4,000 bot games):

| | rounds | over by round 4 | first player | Devotion |
|---|---|---|---|---|
| this morning, before the cuts | 6.58 | 12.3% | 49.9% | 51.3% |
| the cut list as built | 6.61 | 7.0% | 48.4% | 53.3% |
| the same on other seeds | 6.60 | 7.6% | 50.6% | 52.3% |
| built, without The Nativity or the Cathedral in Devotion | 6.66 | 6.8% | 49.6% | 51.1% |
| built, the Cathedral paying on candles only (no two offers) | 6.66 | 6.9% | 48.5% | 50.8% |
| General shuffle, before | 6.11 | 17.3% | 49.1% | |
| General shuffle, built | 6.26 | 10.3% | 51.2% | |

The game is as long as it was and far fewer games end by round 4. **Devotion sits near 53%:** about two of those points are the Cathedral's two offers, now that it holds a Relic slot all game. Left as it is, for Michelle to say; the replacement cards will move the split again in any case.
In 600 bot games on the built engine there was no Trader or Location in any deck or hand, no Trader at both desks, and none of: a disgrace, Saving Face, a good deed, a carried Calamity, an extra action from an apparition, a change of Trader, an uncorking, a visit. The Nativity is set out 0.36 times a game in the starter decks and arrives 0.26; the Cathedral is equipped 0.26 times; Back to the 80s is played 0.09 times a game in the General shuffle.

**Played in the browser** (the rig, storage blocked, the bots' policy choosing for YOU): a Devotion game as Saint GR80 and a Degen game as The Gambler to the end, a General shuffle game as Virgil to the end, most of a Degen game as The Octobot, and the first rounds of two Devotion games at 375×623. No console error in any. The Nativity was set out and arrived (a candle, then $75M); Back to the 80s was played, raised Insight by one and refused a second copy ("already in effect"); the Cathedral was equipped and sat in the Relics. On the phone size nothing scrolled with a planted Nativity, a Relic and a Calamity on the desk, and the menu, BOT's strip and the Market Report still open. The start page, the Rules window, the deck lists, the gallery, the binder and the awards were opened and read. The three retyped cards, The Votive and Coin-Op Confession were looked at in the code-drawn frame.

**Not checked.** A real phone. Every Trader at the table (eight of eleven were played or met; not Connor, Eugene or the Byzantine General). The General shuffle on the phone size. The pictures on the table: they are stills, and 21 of them now differ from what the frame draws.

**For Michelle.**
1. Render the 21 faces, then build: `npm run rcana:faces -- --frame 3 ride-or-die tortilla motherboard el-tatuaje dashboard-figurine the-votive the-visitor la-fuente la-rosa the-mine holy-roller fire-horse virtual-mary mardi-gras nativity-scene back-to-the-80s chart-cathedral la-cava anima-sola confession racehorse` and `npm run pt3:build`. The first fourteen are the apparitions (the Epiphany line), then the three retyped cards, The Cellar, Purgatory, Coin-Op Confession (no Saving Face) and the Racehorse (no track).
2. Purgatory's new line.
3. Devotion's 53%: the Cathedral as it is, or paying on candles only.
4. Still open from before: what Insight 4 reads; whether Nerve, with one job, needs to do it better.
Seen in passing and not changed: when The Black Swan is the first Market Report and the die shows 1, both players are "the richest" at $150M and both lose all of it. Virgil's card still says "When seated", which now only means the opening, and The Tattoo and Coin-Op Confession say "your seated Trader".

### Measured (2026-12-03), after the cut list: who you open as
With Traders chosen for the whole game, an opener's weakness is no longer played around by becoming someone else. `node pt3-sim.js --games 20000`, before the cuts and after, how often each opening Trader won:

| starter decks | before | after | | General shuffle | before | after |
|---|---|---|---|---|---|---|
| Saint GR80 | 50% | 55% | | Eugene | 58% | 61% |
| Virgil | 50% | 55% | | Garth Gila | 56% | 58% |
| Byzantine General | 53% | 55% | | The Octobot | 62% | 56% |
| The Influencer | 50% | 52% | | Connor | 56% | 54% |
| Brent Crude | 50% | 50% | | The Influencer | 49% | 52% |
| The Gambler | 49% | 48% | | Brent Crude | 49% | 51% |
| Garth Gila | 48% | 48% | | Byzantine General | 50% | 48% |
| Eugene | 49% | 47% | | Marisol | 47% | 45% |
| Marisol | 51% | 46% | | Virgil | 42% | 43% |
| Connor | 50% | 46% | | The Gambler | 41% | 42% |
| The Octobot | 50% | 46% | | Saint GR80 | 39% | 39% |

(The starter decks' "before" column is from 8,000 games, the rest from 20,000; a figure is good to about two points.) In the starter decks every opener was within 48% to 53%, and they are 46% to 55% now. Some of that is Devotion's 53% (its Traders are the first four and Marisol); the rest is the Traders themselves, Marisol most of all, whose Insight 4 reads nothing the others do not since the selling change. The General shuffle was already 39% to 62% and is no narrower: that is the Trader re-tune the review asked for, and it is still to do. The trial that led to the cuts did not measure this: it compared a player who never changed Trader with one who did, and they won alike. It is the change of Trader that held the openers together, and not the other six cuts: on the engine as it was, with nobody changing Trader, the openers run from 46% to 54% (12,000 games; Virgil 54%, Saint GR80 and the Byzantine General 53%, Marisol 47%, Garth Gila 46%). **Not changed.** The Traders are better tuned once the replacement cards are in the decks, since those move the split again.

### Measured (2026-12-03), for the replacement cards: what the decks hold, what they use, and what more of a kind is worth
Michelle: "how many cards do i need to replace and in what categories are they needed most?" Bot games on the engine as built this morning (4,000 a line, the same seeds; scratch scripts, nothing in the repo changed).

**How many.** The cuts took 7 cards out of Devotion (six Trader cards and the Pawn Shop) and 9 out of Degen (seven Trader cards, the Prediction Market and The Catacombs): the decks are 33 and 31, and forty again is 7 and 9, sixteen places. Three designs left the set (88 to 85). The General shuffle's shared deck is 52 cards, with the 22 Market Reports apart.
**None is needed for the game to run.** A player goes through about 19 cards in a game: 13.4 are still in Devotion's deck when it ends and 12.4 in Degen's, and a deck is reshuffled once in a hundred games. An Asset is bought on 96% and 98% of turns and a main action taken on 90%: the turn is the limit (one Asset, one main action), not the supply of cards.

| a game, per player | Devotion (33) | Degen (31) |
|---|---|---|
| Assets | 13 · 6.3 bought · 2.0 in hand at the end | 14 · 6.5 bought · 2.4 in hand |
| Opportunities | 4 · 1.1 played | 4 · 1.4 played |
| Calamities | 2 · 0.6 played · 0.4 discarded at the hand limit | 8 · 2.4 played · 2.1 in hand at the end |
| Remedies | 2 · 0.25 played · 0.4 discarded | 2 · 0.5 played |
| Relics | 7 · 1.4 equipped · 2.4 never used (in hand at the end or discarded) | 3 · 1.1 equipped |
| Graces | 5 · 1.65 played | none |
| candles lit | 2.1 | 0.3 |
| Hail Marys · answered | 1.4 · 0.8 | 0.8 · 0.3 |
| strikes taken | 1.3 | 0.5 |

**Three more cards of one kind, added to one deck** (stand-ins chosen at random from the set's cards of that kind; that deck's share of the wins, against 51.6% for Devotion and 48.4% for Degen with nothing added):

| three more… | to Devotion | to Degen |
|---|---|---|
| Opportunities | −0.5 | +0.4 |
| Assets | −0.8 | −0.8 |
| Relics | −1.5 | −1.0 |
| Remedies | −1.1 | −2.9 |
| Graces | −2.7 | −1.8 |
| Calamities | −2.6 | −2.3 |

One line is ±1.5 points, so the order is firmer than any figure: money cards cost a deck nothing, and more Calamities, Remedies or Graces cost it about two points, because they take the place of cards it would rather draw and the one main action a turn is already spoken for.

**Back to forty, by what fills the places:** as built 6.61 rounds, 7.3% over by round 4, Devotion 51.6%; each deck keeping its own mix 6.63, 6.6%, 51.0%; all Assets 6.57, 7.6%, 52.8%; all Opportunities 6.48, 6.9%, 51.0%; Assets and Opportunities half and half 6.46, 7.8%, 49.5%; no new Assets 6.75, 6.3%, 52.6%. About 21 cards are then left in a deck at the end. The size of the deck and what fills it move the game very little.

**What they say for the new cards.** Opportunities first: four in each deck, and the one kind that more of costs nothing. Assets to keep the pace: three of Devotion's seven and four of Degen's nine would hold the share of Assets where it is. Not Relics for Devotion (seven for two slots), not Calamities for Degen (eight, of which two end the game in the hand), not Remedies for either. Degen lights 0.3 candles a game and prays half as often as Devotion: if every player is to be in the prayer, Degen wants a candle of its own, and three ordinary Graces were not it. Five cards are in the General shuffle only (The Inheritance, Rewind, The Rose, The Mother Lode, Back to the 80s): The Inheritance is an Opportunity and The Mother Lode an Asset, and either could fill a place in a starter deck with no new art.
**Not measured:** any card that does not exist yet. A stand-in is an average card of its kind, and a good new card is not average.

### Trial (2026-12-03; nothing applied): loose change for the vending machine
Michelle: "what if we let players have some 'loose change' for the vending machine? That way, it doesn't cost a ridiculous sum for a beverage, and it also creates some strategic scarcity for the feature if, for example, they have 3 coins. The payout could also be adjusted and could pay in millions still - run a sim to find the optimal amount, but probably something like $25M is my hunch."
The rule tried (`pt3-trial-loosechange.mjs`, on the engine with the cut list built in): each player starts with a few coins. A coin is not money: it buys one go at the machine, still once a turn and still no action, and nothing else; there is no way to get more. The machine is as it is: of the die's eight faces three eat the coin, four give the drink pressed, one pays the jackpot. "Worth" is the share of wins of a player who uses the machine against one who never does, less the same seats' share when neither does (49.8%): 12,000 games a line, good to about 1.3 points. The game's own figures are from 4,000 games with both players using it.

| | worth to the player who uses it | from it, a game | rounds | over by round 4 |
|---|---|---|---|---|
| no machine at all | | | 6.69 | 7.0% |
| as it stands: $5M a go, $80M, no limit | +3.1 | 1.6 drinks, 0.43 jackpots, +$18M | 6.55 | 8.0% |
| 3 coins, no jackpot | +1.4 | 1.5 drinks | 6.67 | 7.3% |
| 3 coins, $10M | +1.9 | +$4M | | |
| 3 coins, $25M | +2.6 | +$10M | 6.60 | 7.8% |
| 3 coins, $40M | +3.3 | +$16M | 6.55 | 8.2% |
| 3 coins, $50M | +3.7 | +$20M | 6.52 | 8.6% |
| 3 coins, $80M | +4.6 | +$32M | 6.41 | 10.2% |
| 3 coins, $120M | | | 6.30 | 11.9% |
| 2 coins, $25M · $40M | +1.9 · +2.4 | | | |
| 4 coins, $25M · $40M | +4.1 · +5.0 | | | |
| 3 coins, spent only while behind, $25M · $50M | +1.8 · +2.5 | 2.3 goes | | |

**What they say.** Three coins and a jackpot of about **$40M** is the machine as strong as it is today (+3.3 against +3.1) in a game of the same length (6.55 rounds both ways). The drinks alone are worth +1.4, so the money and the drinks are each half of the machine at about $30M. At $25M the machine is a little more modest and a little more about the drinks than the money; the difference between $25M and $40M is inside what the sim can tell apart. From $50M up it starts to shorten the game and to be mostly about the money. Each coin more or less is worth about a point.
**There is nothing in the timing.** A player who spends a coin a turn from the first turn does a point better than one who waits until they are behind, because a drink lasts the rest of the game: the best play is three goes in the first three turns, and then the machine is done for the game. The scarcity is a cap, and the choice is which drink.
**Not measured.** The bots press Hopium Hops every time, so what the choice between the three drinks is worth is not in these numbers; nor is what a person does with three coins. The Gambler's Lucky Streak counts on the machine's die, so she sees about twice the jackpots.
**Not built, and for Michelle to choose:** how many coins, the jackpot, and whether the coins are all in the purse at the start (the machine is then an opening ritual) or come one at a time through the game (it stays open, and each later drink is worth less). A build would also need the coins shown at the machine, and the coach, the first-game prompt and the Rules brought into line.

### Loose change, built (2026-12-03): three coins each from the start, and a $25M jackpot
Michelle, of the trial above: "let's do $25M. Let's give all the coins up front. It's up to the player to remember to use them all or not." And a minute later: "i should have stipulated: let me know if staying with the original cost of $5M is the better option."
**Staying at $5M is not the better option.** The price was never what made the machine too strong: the $80M jackpot with no limit is. `pt3-trial-loosechange.mjs --only stay` (worth) and `--only staygame` (the game when both players use it that way); 12,000 games a line for "worth", good to about 1.3 points, 4,000 for the game; "neither uses it" is 49.75%.

| the machine | how it is used | worth to the player who uses it | goes a game | money from it, a game | rounds | over by round 4 |
|---|---|---|---|---|---|---|
| $5M a go, $80M, no limit (until today) | a go every turn | +6.6 | 6.48 | +$38M | 6.39 | 9.6% |
| the same | only while behind (the bots' habit) | +3.1 | 3.23 | +$18M | 6.55 | 8.0% |
| $5M a go, $40M, no limit | every turn | +3.2 | 6.59 | +$3M | 6.60 | 7.4% |
| $5M a go, $25M, no limit | every turn | +1.6 | 6.63 | -$11M | 6.70 | 6.8% |
| the same | only while behind | +0.9 | 3.34 | -$6M | 6.68 | 7.2% |
| $5M a go, $25M, three goes a game | a go a turn | +1.2 | 3.00 | -$5M | 6.70 | 7.0% |
| $5M a go, $80M, three goes a game | a go a turn | +3.4 | 3.00 | +$17M | 6.52 | 9.2% |
| **three coins, $25M (built)** | a coin a turn | **+2.6** | 3.00 | +$10M | 6.60 | 7.8% |

**A correction to the trial above.** Its "+3.1 as it stands" was the bots, which only have a go when they are behind. The machine as it stood paid back double ($5M in, $10M out on average, and a drink half the time), so a person who works that out has a go every turn, and that is worth +6.6: about what the Hail Mary was worth in the mechanics trial. Keeping the price means bringing the jackpot down as well. At $5M and $25M the machine loses money on average, like a real slot machine, and is worth very little; that is the one thing the price does better (there is something to resist). But the drinks still make a go every turn the right play, so it becomes a tap every turn all game for almost nothing, with no scarcity, and a drink still costs $5M. Three coins is the two things asked for (no price, three goes and done) at +2.6 and the game's length where it is.
**The rule.** Each player starts the game with three coins, and there are no more. A coin is not money: it buys one go at the vending machine, still once a turn and still no action, and nothing else; one not spent by the end is worth nothing. The machine takes no money. Of the die's eight faces three eat the coin, four give the drink pressed and one pays $25M (it was $80M). Nothing else about the machine changed: the three drinks, a point for the rest of the game, The Gambler's Lucky Streak on its die.
**Engine** (`pt3-sim.js`: LOOSE CHANGE). `RULES.purse: 3` and `RULES.slot: SLOT_COIN` (`SLOT_ATTR` with `stake: 0, jackpot: 2.5`); `p.purse`, `g.coinsLeft(p)`; `canPull` wants a coin and `pull` takes one. The log says "puts a coin in the vending machine" and "JACKPOT: $25M pours out" (not "in coins": a coin is a token now, and the engine's old unit of money has the same name). The bots spend a coin a turn from their first turn, which the trial found is the best play. `{ purse: null, slot: SLOT_ATTR }` is the machine as it was, for trials.
**Table** (`coin_edits.py`). The coins a player has left are a gold disc with the number on the Vending Machine's picture beside the Market Report (a phone has no room for words there), and the line under its name says "Three coins" until there are drinks to list. The machine's window opens with "Three coins left. Press a drink on the machine, or tap a trait.", says how many are left under each result ("That was your last coin."), and "You have no coins left." after that; with none left the picture is dimmed and a tap says why. The opening roll ends "You each have three coins for the vending machine." The question asked once in a first game ("Have you tried the vending machine?") now says there are three coins and no more, and that it may pay $25M. Rules: the opening, "Your turn" and "The vending machine". Nothing reminds a player to spend them: the coach still says nothing about the machine, and BOT's coins are not shown.
**Checked in the sim.** The engine's own purse gives the trial's line to the digit (+2.6 · 3.00 goes · 1.49 drinks · 0.40 jackpots · +$10M), and with the old rules passed in the engine still plays the old game to the digit (4,000 games on the cut list's seeds: 6.61 rounds, 7.0% over by round 4, first player 48.4%, Devotion 53.3%). With the coins, the same seeds: 6.61 rounds, 7.1%, first player 49.9%, Devotion 52.7%; a player has 1.50 drinks and 0.41 jackpots a game and $10M from the machine. General shuffle: 6.31 rounds, 9.4% over by round 4, first player 50.2% (6.26, 10.3%, 51.2% before). In 16,000 player-games the purse was never out of step with the goes taken. By Trader (20,000 games): starter decks 46% to 54% before and after (Devotion 50.7%, from 51.7%); General shuffle 38% to 64% (38% to 62%). Lint: 0 errors.
**Checked in the browser** (the test rig, nothing written to the binder). Desktop (1440×860): the opening roll's line; the disc and the words on the Vending Machine through three goes; the window before, during ("A coin in…") and after a go that drops nothing; a second press in a turn; the last coin; the tap with no coins left; the Rules window. Phone (375×623): the opening roll; the disc; the first-game question on a second turn; the window, with a jackpot and a drink (the die set by hand for those two), the longest result fitting its box. At 1024×768, the Vending Machine with its longest line beside the Market Report. A game played to the end at desktop and at phone size with the bots' policy choosing. No console errors; nothing scrolls at 375×623. Not tested on a real phone.
**Left as it is.** The shelf tags on the 3D model still say 5 (the model is Michelle's). A free go is always worth taking, so nothing is left to resist; what a person's choice of drink and of turn is worth is not something the bots can say. If the temptation is wanted back, `{ purse: null, slot: { ...SLOT_ATTR, jackpot: 2.5 } }` is the $5M machine with the $25M jackpot (+1.6 above). Michelle's own start-page line, "Choose your champion.", which she put in the source after the cut list, is in the edit scripts now, so a rebuild keeps it.

### Live prices (2026-12-03): the price on each holding, how it was built, and The Short said where the sale is decided
Michelle picked it from the list ("Still missing: the price on the holding itself, how that price was built (market, set bonus), and a warning in the offer window when the Asset carries a Short"), and then: "sounds good - go". Table only (`price_edits.py`); no rule changed.
**The Short, where the sale is decided.** Selling a shorted Asset outside a bull market hands the rival $100M, and the only place that was said was a hover tooltip, which a phone does not have. Now the menu a tap on a holding opens says "BOT has a Short on it: sell it now and BOT collects $100M. Sold in a bull market, the Short is lost.", the market's offer says the same before its buttons ("take this offer and…"), and in a bull market both say the Short is lost. The amount is the Short's own: Garth Gila's pay $150M, and the tooltip and the question asked when you play The Short both said $100M whoever held it. The line about next round's Market Report now ends "Sold then, BOT's Short is lost." or "…pays." when that round would change it. The SHORT flag moved to the head of the card (over the cost, which a held Asset no longer needs); it was at the foot, and on a phone's holding it ran off the card ("HORT").
**The price on the holding.** Each of your holdings carries one tag: its price before the die (the engine's `g.saleValue`), green with an arrow up or red with an arrow down when the round's market is moving it. A gamble shows the roll it needs ("5+ $400M"). On a desktop it is a pill at the foot of the card. On a phone a holding is 36 to 43 points wide, so there the tag is a strip across the foot, a gamble shows a die in place of the roll, and two things that covered a card that size are gone: the round enlarge button (27 points across on a 36-point card; "Look at the card" is in the menu a tap opens, on every screen) and the holding's own notes ("peaks in 2 rounds"; the menu says them). BOT's holdings carry no price.
**How the price was built** (`priceParts`): printed; what the card has added itself (grown, three candles lit, leverage, at its peak); its holder's Trader, when it is that Trader's own card; a set; the market ("bear market, in its favour" for a Gold Bar or Garth Gila, "untouched by the bear market" for Real Estate and the Savings Bond); The God Candle. It is said over the buttons of the menu a tap opens ("About $200M, before the die adds or takes up to $100M." and "Its price: printed $100M · set +$50M · bull market +$50M."), under the price in the market's offer, in the note under the enlarged card, and in the holding's tooltip. A holding with nothing but its printed price says only the price.
**Two wrong notes put right.** After an offer was turned down, a tap on that holding said "A Bear Market blocks this sale"; it says the offer was turned down and a new one comes next turn. Off your turn the same note appeared; it says to wait for your turn. Rules: "Assets and your portfolio" and "The Short".
**Checked.** 1,440 holdings (all 20 Assets; 0 to 6 rounds held; bear, flat and bull; The God Candle on and off; none and three candles): every tag is the engine's price, its colour is the sign of what the round adds, and the pieces in the note add up to the price. What the warning promises, both ways, on a real sale: in a bull market "BOT's The Short is lost" and BOT's cash did not move; in a bear market "THE SHORT pays… BOT collects $100M". A game to the end at 1440×860 and at 375×623 with the tags read against the engine every round: no mismatch, no clipped tag, no console error, and nothing scrolls on the phone; the market's offer with everything to say at once (the pieces, a Short, Influence, next round) ran 18 points past a 623-point screen until its window was tightened there. Holdings also looked at 390×760 (43-point holdings). Lint: 0 errors. Not tested on a real phone.
**Found on the way, and left for Michelle: growth is at half the speed the cards say.** The Cellar, the Savings Bond and The Mother Lode read "$25M more each round" (so does the Rules window: "some grow each round"). The engine adds it every second round: `baseProsOf` divides the rounds held by the number of players, from when a turn was one player's. A Cellar bought in round 1 is $50M, $50M, $75M, $75M, $100M. The tag now shows that, so a player will see it stand still for a round. Every balance figure in this log was measured with the slow growth. With growth every round, as printed (12,000 games, same seeds): Devotion 53.0% from 50.6% (only Devotion holds them: two Cellars and a Savings Bond), 6.48 rounds from 6.57, Saint GR80 57 from 54, Virgil 56 from 54, Byzantine General 55 from 52, The Gambler and Connor 44. Either the three cards and the rule say "every second round", or the engine is made to match them and Devotion is trimmed elsewhere.

### Growth, said as the engine does it (2026-12-03): "every second round" on the three Assets that grow
Michelle, of the finding above: "ok change the text for now". Words only: the engine's pace is as it was (a game on the same seeds is the same to the digit: 6.61 rounds, 7.1% over by round 4, first player 49.9%, Devotion 52.7%), and so is every balance figure in this log.
- **The cards** (`TRINITY_TEXT`, trinity.js). The Cellar: "Vintage: it sells for $25M more every second round you hold it." The Savings Bond: "Worth $25M more every second round held. A bear market does not lower its price." The Mother Lode had no line of its own there and now has one: "Every second round held: worth $25M more." designs.js is untouched (Playtest 2 reads it).
- **The table.** The engine's own words for the three (`PT3.cava`, `PT3.bono`, `PT3.mine`), the Rules window ("some grow every second round"), and one line more in the menu a tap on a growing holding opens: "It grows every second round you hold it: next in 1 round.", so a price standing still for a round is explained. A comment at `baseProsOf` says why the division is there and what dropping it does.
- **To do, Michelle's:** the three faces still print the old line until they are rendered again: `npm run rcana:faces -- --frame 3 la-cava savings-bond the-mine`, then `npm run pt3:build`.
- **Still open:** whether growth should be every round after all. That is a change of balance (Devotion 53.0% from 50.6%), to settle with the replacement cards.

### Trial (2026-12-03; nothing applied): interaction
Michelle: "I think the next thing to address is this item from your list: Thin interaction: open. Good deeds are gone. Calamities are up to 3.1 a game from 2.5, but lopsided: Degen plays 2.4 and Devotion 0.6." `pt3-trial-interaction.mjs`: a census of the game as it stands, then one lever at a time on the same seeds. 4,000 bot games a line, starter decks; a share is good to about 1.5 points. "Plays on the rival" are Calamities and Shorts, both players together.
**As it stands it is lopsided more than thin.** 4.2 plays on the rival a game (3.1 Calamities, 1.1 Shorts), 82% of them Degen's. Devotion touches Degen on 11% of its turns; Degen touches Devotion on 53% of its own.
- *The decks.* Devotion holds 3 such cards in 33 (Liquidity Trap, Rug Pull, one Short); Degen 10 in 31 (eight Calamities, two Shorts). Devotion draws 1.2 Calamities a game and plays 0.64; Degen draws 4.7, plays 2.46, and ends the game with 2.07 in the hand.
- *Devotion's one main action is spoken for.* Seven Relics and five Graces want it first. On 31% of its turns it holds a Short it could play and plays something else; it plays 0.10 Shorts a game of 0.56 drawn.
- *Four Calamities in ten do nothing.* Of 3.10 played, Nerve turns away 1.14 and a Sacred Heart stops 0.12; 1.83 land.
- *Little comes back.* A Remedy on a Calamity 0.32 times a game (both players), $30M paid to clear one 0.25. A Short pays 0.41 times a game and is lost to a bull-market sale 0.59.
- *A lasting Calamity is a catch-up card, and the bots are right to hold it.* The bots play one only while behind. A Degen bot that plays every one it can plays 3.25 a game and loses two points for it (Devotion 52.2%). So the player in front has no reason to touch the one behind.
- *The friendly half is gone.* Good deeds went with the cut list; nothing a player does now helps the other.

| the lever | plays on the rival a game | turns that touch the rival, Devotion / Degen | Devotion wins | rounds |
|---|---|---|---|---|
| as it stands | 4.2 | 11% / 53% | 50.2% | 6.59 |
| **The Short takes no action (one a turn)** | 5.4 | 20% / 54% | 49.5% | 6.51 |
| The Short takes the Buy action | 3.7 | 10% / 44% | 50.7% | 6.72 |
| Devotion +1 Short | 4.3 | 12% / 53% | 50.8% | 6.59 |
| Devotion +2 Calamities, on top (35 cards) | 4.9 | 21% / 51% | 48.2% | 6.75 |
| Devotion +4 Calamities, on top (37 cards) | 4.9 | 22% / 50% | 44.8% | 6.83 |
| Devotion: two Relics out, two Calamities in | 4.8 | 22% / 50% | 51.0% | 6.70 |
| Degen: two Calamities out | 3.8 | 12% / 49% | 50.8% | 6.36 |
| **both: Devotion 4 Calamities, Degen 6** | 4.5 | 22% / 47% | 50.3% | 6.48 |
| **both decks even, and The Short takes no action** | 5.7 | 31% / 49% | 48.9% | 6.45 |
| a Calamity takes no action (one a turn) | 6.3 | 18% / 64% | 49.7% | 6.88 |
| the same, with bots that play every one | 7.3 | 19% / 73% | 50.7% | 7.04 |
| a Remedy takes no action | 4.5 | 12% / 57% | 50.9% | 6.59 |
| a Remedy in the hand answers a Calamity as it is played | 4.2, and 0.73 answers | 12% / 54% | 54.4% | 6.46 |
| both decks even, The Short free, a Remedy answers | 5.7, and 0.89 answers | 31% / 49% | 51.0% | 6.37 |

The stand-ins: Tax Collector and Scandal into Devotion; Dashboard Mary and The Tattoo out of it; one Tax Collector and one Rug Pull out of Degen. With Quantum Hack and Exit Scam as the two in Devotion the bots hardly played them (0.70 Calamities a game): to the bots a fraud is worth less than a Grace or a Relic.
**What the levers say.**
- **The Short without an action is the cleanest gain.** A quarter more plays on the rival, Devotion's reach doubled, and neither the decks' split nor the length moved. It is also the one play that hands the other player a decision (sell now and pay, or hold for a bull market), which the offer's window now spells out. On the Buy action it dies: the bots always have an Asset to buy.
- **The lopsidedness is in the deck lists.** Two Relics out of Devotion for two cards that reach the rival doubles its Calamities at no cost to its win rate; two Calamities out of Degen, which leaves 44% of them unplayed anyway, brings the two decks to 1.4 and 1.9 played a game. Added on top of the deck instead, Calamities cost Devotion a point each.
- **A Calamity without an action is more of the wrong thing**: more plays, still mostly Degen's, a longer game (6.88 rounds; 7.04 if they are all played), more Assets taken and twice the cash lost.
- **A Remedy that answers from the hand** is the best tension of the lot (0.7 answers a game; a quarter fewer Calamities land), and it hands Devotion four points as the decks stand, because Devotion is the one played on. It was tried as stopping the Calamity before Nerve is rolled, so it spends Remedies that Nerve would have saved. Worth another look once the decks are even.
**Not measured.** Whether more interaction makes the game more fun; what a person does (a person may throw Calamities the bots hold back); the new cards themselves, for which the set's own Calamities stood in.
**Not built; for Michelle to choose.** (1) The Short takes no action. (2) The deck lists, now with stand-ins or with her own cards. A note for those cards: on the bots a plain Calamity is a weak card for Devotion, so a Devotion card that reaches the rival should either not take the main action or pay its own player something.

### The Short takes no action, and the starter decks evened with stand-ins (2026-12-03): built
Michelle, of the trial above: "yes, sounds good - stand-in cards are fine for now." Both changes are that trial's line "both decks even, and The Short takes no action".
**The rule.** The Short takes no action: one a turn, before or after the main action, and still $20M. In the engine it is a kind of play of its own (`catOf`: `'short'`), the turn's loop does not count it, and `p.shortTurn` holds it to one a turn; `rules.shortFree: false` makes it the turn's main action again. On the card (`TRINITY_TEXT.short`): "No action: pin to a rival's Asset. When it goes, collect $100M; a bull market voids it." A coin in the vending machine is the other thing that takes no action, and the Rules now say the two in one sentence.
**The decks, with stand-ins until Michelle's cards.** Devotion: Dashboard Mary and The Tattoo out, Tax Collector and Scandal in. Still 33 cards: four Calamities (Liquidity Trap, Rug Pull, Tax Collector, Scandal), five Relics (seven before), one Short. Degen: one Tax Collector and one Rug Pull out. 29 cards: six Calamities, two Shorts. Cards that are played on the rival: Devotion 5 in 33 (3 before), Degen 8 in 29 (10 in 31).
**Measured.** The trial's seeds (4,000 bot games; a share is good to about 1.5 points). The built engine gives the trial's line to the digit, and `pt3-trial-interaction.mjs` still gives its old lines (it now carries the old deck lists itself; `--now` reads the game as it is).

| Devotion / Degen, a player a game | before | built |
|---|---|---|
| plays on the rival, both players | 4.2 | 5.7 |
| Degen's share of them | 82% | 63% |
| turns that touch the rival | 11% / 53% | 31% / 49% |
| Calamities played | 0.64 / 2.46 | 1.38 / 2.31 |
| Calamities that landed | 0.29 / 1.54 | 0.62 / 1.47 |
| Shorts played | 0.10 / 1.02 | 0.69 / 1.29 |
| Shorts that paid | 0.04 / 0.37 | 0.34 / 0.54 |
| Devotion wins | 50.2% | 48.9% |
| rounds | 6.59 | 6.45 |
| over by round 4 | 7.9% | 8.4% |

On other seeds. The standard set (4,000 games): 6.39 rounds from 6.61, 8.8% over by round 4 from 7.1%, first player 50.0% (49.9%), Devotion 50.4% from 52.7%. By Trader (20,000 games): Devotion 50.7%, where it was; 6.45 rounds from 6.58; the starter decks' Traders 46% to 53% (46% to 54%): Saint GR80 53, Virgil 52, Brent Crude 52, Byzantine General 51, The Influencer 51, Garth Gila 51, The Gambler 50, The Octobot 49, Eugene 48, Connor 47, Marisol 46. The General shuffle gets the rule alone (its deck is every card once): 6.26 rounds from 6.31, 9.6% over by round 4 (9.4%), first player 48.9% (50.2%), Traders 39% to 64% (38% to 64%), Eugene still 64. In sum: Devotion at 49% to 51% on three sets of seeds (50% to 53% before), and a game about a sixth of a round shorter.
**What the census says now.**
- *The Short gets played.* Devotion's bot held a Short it could play on 31% of its turns and played 0.10 a game; it plays 0.69 (0.61 drawn; The Visitor brings one back). A Short pays about half the time: 0.88 a game paid, 0.92 lost to a sale in a bull market.
- *A Calamity is still a weak card in Devotion's hands.* Of 2.33 drawn it plays 1.38 and 0.62 land: Nerve turns away 0.54 and Degen's Sacred Heart stops 0.22. Degen plays 2.31 of 3.70 drawn and lands 1.47. The note for the new cards stands: a Devotion card that reaches the rival should not take the main action, or should pay its own player something.
- *The two that left Devotion were apparition cards.* It has five where it had seven (Degen three), and spends 1.03 Miracles a game where it spent 1.33.
**The table** (`short_edits.py`). A Short in the hand is not stopped by a main action already taken; a second one in the same turn is dimmed and says "One Short a turn. This one can be played next turn." Its button and the Coach's lines say "no action". Rules: the turn ("Two things cost no action, each once a turn: a coin in the vending machine, and The Short.") and The Short's own paragraph. The deck lists on the start page are read from the engine.
**Found in the check, and fixed: the Shorts' line on the desk.** With the rule, two Shorts were running by the second round, each on a line of its own that read "The Short · Against B… · Lost if it is sold in a bull market." (on a phone one Short alone was cut the same way: the note at the end kept its room and the sentence gave way). Two such lines told the two apart no better than one, and cost a phone a row, so the hand shrank (cards 104 points wide). Now a player's Shorts are one line, the Assets named first and the rule last, where the cut falls: "Against BOT's Blue Chip and Tech Stock: each pays $100M when it leaves their portfolio, unless they sell it in a bull market." (cards 133 points wide in the same spot). BOT's Shorts against you read the same way round, and each of your holdings still carries its own SHORT flag.
**Checked in the browser**, at 1440×860 and 375×623, storage writes blocked (the stored binder and sound setting were the same afterwards). With two Shorts in the hand and BOT holding Assets: a Short played first left Buy, Sell and Play unspent, and a Liquidity Trap was then played as the main action; the second Short was refused with its reason; next turn it was playable again and was played after the main action (The Fountain). The engine's own record was read at each step (`g.slots`, `p.shortTurn`, cash $150M, $130M, $100M). The Rules and the start page's lists (Devotion · 33 cards, Degen · 29 cards) read as above. Bot-driven games to the end: Degen and Devotion on the desktop, Degen on the phone; no console error, and the phone's page was never taller than its screen. Lint: 0 errors. Not tested on a real phone.
**Seen, and not changed.** (1) On the phone the page is wider than the screen for an instant, by 4 to 39 points, while a drawn card flies into the hand (the hand fan's own animation, from before this build); at rest nothing overflows. (2) BOT "sold Tech Stock for nothing": a $100M card in a bear market with the die at $50M under. The bots hold only against the worst face of the die, which is the selling change's rule and not this build's.
**To do, Michelle's.** One face prints the old line until it is rendered again: `npm run rcana:faces -- --frame 3 the-short`, then `npm run pt3:build`. (The enlarged card is drawn live and already reads "No action"; the card in the hand is the picture. The Cellar, the Savings Bond and The Mother Lode were rendered after the growth words and are current.)
**Not measured.** People. A person may throw Calamities the bots hold back, and a free Short that costs $20M and pays $100M about half the time may be worth more to a person than to the bots.
**Still open, with the replacement cards.** Devotion 33 and Degen 29, for forty; which Relics leave Devotion for good (the two that left are stand-in choices, and both were apparition cards); a Remedy that answers from the hand, worth another look now the decks are even (51.0% in the trial with both of these in).

### Trial (2026-12-03; nothing applied): five new lines for cards
Michelle, of what the interaction change left to make (two Devotion cards of its own that reach the rival, where Tax Collector and Scandal are standing in, and a Degen card that lights a candle): "any suggestions?", then "what about a card called 'lost soul'?", "or 'day of the dead'?", and of putting them through the sim: "ok, go". `pt3-trial-newcards.mjs`: the five cards exist in that file only. Each line is the game as built with one thing changed, on the same seeds; its first line gives the built engine's own figures to the digit. 12,000 bot games a line (a share is good to about 0.9 points); starter decks.

| the card | its deck | the line tried |
|---|---|---|
| **Lost Soul** | Degen · Opportunity · $10M | No action: light a candle. If your rival has more cash than you, light two. |
| **Day of the Dead** | Degen · Opportunity · $10M | No action: light a candle for each Calamity in your discard pile. |
| **The Offering** (painted, out of the set) | Devotion · Grace · $10M | Light a candle. Pass the box: your rival pays you $30M or takes a strike. |
| **The Audit** (painted, out of the set) | Devotion · Opportunity · $20M | Look at your rival's hand and discard one Calamity from it. |
| **Purgatory** (in Devotion, with no line since the cut list) | Grace · $10M | Light a candle. One of your rival's Assets waits: it cannot be sold until the end of their next turn. |

**Degen's candle.** Added to Degen as a thirtieth card. Devotion, for scale: 1.88 candles lit a game, 1.19 prayers, 0.65 answered.

| Degen | candles lit | prayers | answered | Devotion wins | rounds |
|---|---|---|---|---|---|
| as it is | 0.27 | 0.94 | 0.34 | 50.2% | 6.44 |
| + Lost Soul, one candle | 0.77 | 1.08 | 0.42 | 50.7% | 6.43 |
| + Lost Soul, two if behind | 0.98 | 1.11 | 0.45 | 50.1% | 6.41 |
| + Day of the Dead | 0.92 | 1.14 | 0.44 | 50.4% | 6.41 |
| + a plain Grace (a candle for the main action) | 0.70 | 0.97 | 0.37 | 51.2% | 6.43 |
| + two Lost Souls (two if behind) | 1.62 | 1.30 | 0.57 | 50.1% | 6.38 |
| + two Days of the Dead | 1.48 | 1.32 | 0.56 | 50.0% | 6.38 |
| **+ one of each** | 1.56 | 1.31 | 0.57 | 49.9% | 6.38 |

- *The two names are the same card to the bots.* Each is played in about four games in five where it is drawn (Lost Soul 0.50 of 0.61, Day of the Dead 0.45 of 0.59) and lights 1.4 candles when it is.
- *No action is what makes it work.* The plain Grace lights its candle and Degen prays no more often (0.97), because the candle took the main action the prayer needs; it also costs Degen a point.
- *One copy is a nudge; two bring Degen into the prayer.* One copy is drawn in six games in ten. With two (two of one, or one of each) Degen prays as often as Devotion and the split does not move (49.9% to 50.1%; on the standard seeds 50.7% against 51.0%).
- *Day of the Dead counts less than it sounds.* A lasting Calamity sitting on the rival is not in the discard pile: the frauds count, and whatever was turned away or cleared. Degen touched Devotion no more often with it (47% of turns with either card), so on the bots it is not a reason to play Calamities.
- The Octobot can use neither (no religious observances).

**Devotion's reach.** The Offering in Scandal's place in the list and The Audit in Tax Collector's, so the shuffle deals the rest alike.

| Devotion | Devotion wins | turns that touch the rival, Devotion / Degen | rounds |
|---|---|---|---|
| as it is | 50.2% | 31% / 49% | 6.44 |
| **Purgatory holds an Asset** | 51.5% | 36% / 49% | 6.48 |
| The Offering, $30M or a strike, the rival choosing well | 51.2% | 31% / 49% | 6.40 |
| the same, the rival never pays | 51.1% | | |
| the same, the rival always pays | 53.1% | | |
| no box at all: a plain Grace in Scandal's place | 51.0% | 25% / 49% | 6.38 |
| the box is $10M · $20M · $30M, no choice | 51.1% · 52.0% · 53.0% | 32% / 50% | 6.40 |
| the box is $10M for each of your candles | 51.9% | 32% / 50% | 6.41 |
| The Audit as the main action | 51.2% | 26% / 49% | 6.39 |
| **The Audit, no action**, at $20M | 50.4% | 33% / 47% | 6.39 |
| the same at $10M · free to play | 51.2% · 51.6% | 33% / 47% | 6.37 · 6.36 |
| the same, discarding any one card, at $20M · $10M | 50.6% · 51.3% | 33% / 49% | 6.45 · 6.43 |
| The Offering ($30M or a strike) and The Audit ($20M) | 51.4% | 33% / 48% | 6.34 |
| and Purgatory holding an Asset | 53.0% | 38% / 48% | 6.37 |

- *The stand-ins are costing Devotion two points.* A plain Grace in Scandal's place is worth 0.8, and a card that is never played in Tax Collector's place is worth 1.0 (The Audit as a main action: played once in twenty games, in the hand at the end of half of them). Whatever replaces the two starts a point up for each.
- *A strike is no threat.* A rival who never pays does better than one who always does (51.1% against 53.1%), and no worse than if the card had no box (51.0%). A strike costs a Trader their Insight until a candle is lit, and Eugene his story; to the bots that is worth a tenth of a point. So "$30M or a strike" is a Grace with a line of text on it, and the rival's choice is not one.
- *Money in the box is worth about a point for each $10M past the first.* At $20M the card moves $9M a game (it is played 0.48 times). $10M for each candle its player has lit comes to $19M a play: the same thing, with a reason to pass the box before praying.
- *The Audit must take no action, and must be cheap.* With no action it is played 0.59 times a game and discards a Calamity 0.44 times (three plays in four). The discard is worth about half a point, since Degen ends most games with a Calamity to spare: free to play 51.6%, at $10M 51.2% (the price eats it), at $20M 50.4% (the play costs more than it takes). Discarding any card in place of a Calamity is worth no more. What it gives a person, the sight of the rival's hand, the bots do not use. (The standard bot's Visitor fetches any Opportunity back from the discard pile, and spent her on The Audit; here she does not.)
- *Purgatory's hold is the strongest of the three* (+1.3; +1.6 on the standard seeds). It holds an Asset 0.43 times a game; in two plays of three that is a sale the rival would have made on their next turn (0.27); and in one game in twenty it keeps the rival from selling their way to $1B on that turn.

**Everything together**, Degen with one Lost Soul and one Day of the Dead, on two sets of seeds:

| | Devotion wins | touch, Devotion / Degen | rounds | over by round 4 |
|---|---|---|---|---|
| as it is | 50.2% · 51.0% | 31% / 49% | 6.44 · 6.41 | 8.4% · 8.5% |
| all five, the box at $20M | 53.4% · 53.3% | 39% / 45% | 6.31 · 6.31 | 9.6% · 9.8% |
| the same without Purgatory's hold | 52.0% · 52.1% | 34% / 45% | 6.27 · 6.26 | 9.7% · 10.0% |
| the same with the hold and no box | 52.1% · 52.6% | 33% / 45% | 6.30 · 6.28 | 9.6% · 9.8% |
| all five, The Audit at $10M | 53.9% · 53.9% | 39% / 45% | 6.30 · 6.30 | 9.6% · 9.8% |

With all five the two decks reach each other almost alike (39% and 45% of turns), both pray (1.42 and 1.38 times a game, 0.79 and 0.60 answered; 1.19 and 0.94, 0.65 and 0.34 as it is), the game is a tenth of a round shorter, and Devotion is about three points up: two of them are the stand-ins leaving, and the hold and the box add about one each while The Audit at $20M takes most of one back. Leaving out the hold or the box brings Devotion to 52%.
**Not measured.** People. What a person does with the rival's hand open (The Audit), or with a reason to time a card (Day of the Dead, the box by the candle). Whether a strike matters more to a person than to the bots. The pictures. The cards Degen's eleven open places will hold, which will move the split again.
**Not built; for Michelle to choose.** (1) Degen's candle: one name or both; to the bots they are one card, and two copies in the deck are what bring Degen into the prayer. (2) The Offering's line: a box of money in place of the strike. (3) The Audit, with "No action" on it and a price of $10M or less. (4) Purgatory's line. (5) Whether Devotion at 53% is acceptable until Degen's cards arrive, or the hold or the box waits.

### Lost Soul, built (2026-12-03): Degen's candle, and the second card that takes no action
Michelle, of the trial above: "ok, i have art for 'Lost Soul' ready to plug in." Her name for it and her card.
**The card.** Lost Soul · Opportunity · $10M · No. 89. "No action: light a candle. If your rival has more cash than you, light two." Flavor, a draft for her to change: "There are no atheists in a bear market." Her art (a ghost putting a match to a green candlestick) was placed and its face rendered while the rule was being built. It is not an apparition: Our Lady is not in the picture.
**The rule.** It takes no action: one Lost Soul a turn, before or after the main action. One candle, or two while a rival holds more cash than you (as you stand when you play it, before its $10M is paid), and never past the shrine's three. It cannot be played with three candles lit, nor by The Octobot (no religious observances). The Inferno does not stop it: it is not a Grace.
**Where.** Two copies in Degen (31 cards) and one in the General shuffle (75 cards), as every card is. Two, because one copy is drawn in six games in ten and only nudges Degen: the second holds the place of a second card with a candle (Day of the Dead, if it is made).
**In the code.** The set: `designs.js` (`free`, `lights`, `behind`), `numbers.js` (89), `faces.js`. The engine: `noAction(c)` is true of The Short and of any `free` card; each such card is a kind of its own in the turn (`catOf`: `'free:<key>'`), one a turn (`p.freeTurn`), and not counted by the turn's loop; `candlesFrom(p, c, paid)`; the bots play it first in the turn, or hold it while it would light one and could light two. The table (`soul_edits.py`): its button ("Spend $10M → light two candles (no action)"), why it cannot be played, the Coach's lines, and three sentences of the Rules.
**Measured.** The built engine gives the trial's line "Degen + two Lost Souls" to the digit, on both sets of seeds. 12,000 bot games each (before in brackets): Devotion wins 50.1% · 50.7% (50.2% · 51.0%); 6.38 · 6.37 rounds (6.44 · 6.41); over by round 4 9.4% · 9.1% (8.4% · 8.5%). Degen lights 1.62 candles a game (0.27), prays 1.30 times (0.94) to Devotion's 1.18, and is answered 0.57 times (0.34). By Trader (20,000 games): Devotion 49.9% (50.7%), the starter decks' Traders 46% to 54% (46% to 53%): Eugene 54 (48: a candle puts him back in good standing, and his unsold Assets count again), Brent Crude 53, Saint GR80 52, Virgil 51, Garth Gila 50, The Influencer 50, Byzantine General 50, The Gambler 50, The Octobot 47 (49: two cards it cannot play), Connor 47, Marisol 46. General shuffle: 6.26 rounds, first player 50.5%, Traders 41% to 62%. The 4,000-game check on the standard seeds read Devotion 52.4% (50.4%); the three larger runs say the split has not moved.
**Checked in the browser** at 1440×860 and 375×623, storage writes blocked (the stored binder and sound setting were the same afterwards). The button says one candle or two as the cash stands. Played while behind: two candles, $10M paid, and Buy, Sell and Play all unspent. The second copy was refused ("One Lost Soul a turn. This one can be played next turn.") and could be played the turn after; three lit candles and The Octobot each give their own reason. The Coach's list, the Rules, the deck lists (Degen · 31 cards, General shuffle · 75 cards), the gallery and the binder (86 cards) all have it, and BOT's Lost Soul is shown with its picture. Bot-driven games to the end at both sizes: no console error, and the phone's page was never taller than its screen. Lint: 0 errors. Not tested on a real phone.
**Side effects.** The set is 89 designs, so a face's collector line reads "/ 89" when it is next rendered; the pictures on file say "/ 88" (Lost Soul's says 89 / 89). `pt3-trial-newcards.mjs` now carries the decks as they stood at the trial and plays its own stand-in for Lost Soul; `--now` plays the game as it is.
**Open.** Whether the second copy stays once another candle card exists. The Octobot holds a card it cannot play (it sells a Grace; this is an Opportunity). The other four lines of the trial are not built.

### Day of the Dead, built (2026-12-03): Degen's second candle card
Michelle, of the trial above: "ok, "Day of the Dead" is ready - I'll put in the 'day-of-the-dead' folder", then "ok, art is in." Her name for it and her card.
**The card.** Day of the Dead · Opportunity · $10M · No. 90. "No action: light a candle for each Calamity in your discard pile." Flavor, a draft for her to change: "A candle for every scheme laid to rest." Her art (a calavera in a purple suit lighting candles at an altar of red cards) was placed and its face rendered while the rule was being built. It is not an apparition: Our Lady is not in the picture.
**The rule.** It takes no action: one Day of the Dead a turn, before or after the main action, and it may share a turn with Lost Soul (each card that takes no action is a kind of its own). One candle for each Calamity in its player's own discard pile, never past the shrine's three. A Calamity is in that pile once it is done with: a one-time hit that landed, one that was turned away, one that has since been cleared, or one discarded from the hand. One still lying on the rival's desk is not there. With none in the pile it cannot be played, nor with three candles lit, nor by The Octobot (no religious observances); The Inferno does not stop it. The pile is not spent: a Day of the Dead brought back (The Visitor, in the General shuffle) counts the same Calamities again.
**Where.** One in Degen, in the second Lost Soul's place (one of each; Degen is still 31 cards), and one in the General shuffle (76 cards), as every card is. That answers what the entry above left open about the second copy.
**In the code.** The set: `designs.js` (`lights: 'dead'`), `numbers.js` (90), `faces.js`. The engine: `deadCount(p)`; `candlesFrom` counts the pile for `lights: 'dead'`; its plays are counted in `stats.deadDays`; the bots hold it while it would light one candle, there is room for two and the game is not near its end, as they hold Lost Soul for its second. The table (`dead_edits.py`): why it cannot be played ("Day of the Dead lights a candle for each Calamity in your discard pile, and none is there yet."), and the Rules: "Four things cost no action, each once a turn…", what counts as in the pile, and the list of what lights a candle. Its button, the Coach's lines and "One Day of the Dead a turn" are Lost Soul's code, which was written for any card of the kind.
**Measured.** With two Days of the Dead in the trial's decks the built engine gives the trial's line to the digit, on both sets of seeds (`--native`). "One of each" comes out 0.1 point from the trial's line (Devotion 50.6% for 50.5%, 51.8% for 51.7%): the engine lets both be played in one turn, and the trial's stand-ins shared one kind. 12,000 bot games on each set of seeds (two Lost Souls in brackets): Devotion wins 50.0% · 50.8% (50.1% · 50.7%); 6.38 · 6.37 rounds (the same); over by round 4 9.1% · 8.7% (9.4% · 9.1%). Degen lights 1.57 · 1.55 candles a game (1.62), prays 1.31 · 1.30 times (1.30) to Devotion's 1.18 · 1.19, and is answered 0.57 · 0.56 times (0.57). The two cards, per game for Degen: Lost Soul is drawn in 60% of games and played in 49%, about round 3.4, for 1.41 candles a play (two, 41% of the time). Day of the Dead is drawn in 58% and played in 43%, about round 4.7, for 1.42 candles a play (one 64%, two 30%, three 6%) with 1.5 Calamities in the pile; it is still in the hand at the end of 14% of games, in 4% with nothing in the pile. Both in one turn: 3% to 4% of games. One or the other is played in two games in three. By Trader (20,000 games): Devotion 49.8% (49.9%), the starter decks' Traders 46% to 55% (46% to 54%): Eugene 55, Brent Crude 52, Saint GR80 52, Virgil 51, Garth Gila 51, Byzantine General 50, The Influencer 50, The Gambler 49, The Octobot 47, Connor 46, Marisol 46. General shuffle: 6.22 rounds, Traders 38% to 64% (41% to 62%): Eugene 64, Garth Gila 57, The Octobot 55, Connor 55, The Influencer 52, Brent Crude 51, Byzantine General 47, Marisol 45, Virgil 43, The Gambler 42, Saint GR80 38.
**Checked in the browser** at 1440×860 and 375×623, storage writes blocked (the stored binder and sound setting were the same afterwards). With no Calamity in the pile the card is dim and says why. With two it reads "Spend $10M → light two candles (no action)", with three "light three candles", and the button fits the phone's width. Played: the candles lit, $10M paid, and Buy, Sell and Play all unspent; Lost Soul was played after it in the same turn; a second Day of the Dead was refused ("One Day of the Dead a turn. This one can be played next turn."). Three lit candles and The Octobot each give their own reason. The Coach's list ("Play Day of the Dead (no action): light two candles"), the Rules, the deck lists (Degen · 31 cards, General shuffle · 76 cards), the gallery and the binder (87 cards) all have it. Bot-driven games to the end, one from each side: on the phone the Degen side played both cards through the table (10 rounds); on the desktop BOT played both, Lost Soul in round 1 and Day of the Dead in round 4 for two candles, and the feed and "Last turn" name the card ("🕯 BOT lights a candle (Day of the Dead) → 2 of 3"). No console error. The phone's page was never taller than its screen (1,399 samples); in four rounds it was up to 6 points wider for a moment, which is the drawn card's flight, already on the list. Lint: 0 errors. Not tested on a real phone.
**Side effects.** The set is 90 designs, so a face's collector line reads "/ 90" when it is next rendered; on file Day of the Dead says 90 / 90, Lost Soul 89 / 89 and the rest "/ 88". `pt3-trial-newcards.mjs`: `--native` plays the trial's lines with the engine's own two cards in the stand-ins' place. A comment added there with `--now` had cut two tallies off the end of its line (The Audit's and The Offering's "in the hand at the end"); no figure in this log was run with it, and it is mended (The Audit as a main action reads 0.49 again).
**Open.** Day of the Dead pays for Calamities already spent, so it does not make Degen attack more or sooner; whether it should also count the ones still on the rival's desk is for play to say. The Octobot holds two cards it cannot play (47%). Eugene is the top Trader in both formats (55% with his starter deck, 64% in the General shuffle). The other three lines of the trial (The Audit, The Offering's box, Purgatory's hold) are not built, and Devotion's two stand-ins remain.

### The Audit, The Offering and Purgatory, built (2026-12-03): Devotion's own three lines, and the stand-ins go home
Michelle, of the three lines the trial left: "ok, yes, i meant for you to add 'The Audit', and 'The Purgatory', etc. - whatever is needed to achieve the balance and optimal gameplay." All three are her cards and her pictures, which were on file.

| the card | what it is | its line |
|---|---|---|
| **The Audit** | Devotion · Opportunity · $10M · No. 91 (a Relic until 2026-11-21) | No action: look at your rival's hand and discard one Calamity from it. |
| **The Offering** | Devotion · Grace · $10M · No. 92 (out of the set since 2026-12-01) | Light a candle. Pass the box: your rival pays you $10M for each candle you have lit. |
| **Purgatory** | Devotion · Grace · $10M · No. 79 | Light a candle. One of your rival's Assets waits: it cannot be sold on their next turn. |

Flavor: The Offering's and Purgatory's are hers, as they were. The Audit's is a draft for her to change, "She read the fine print. Then she read yours." (as a Relic it read "She read the fine print. There was no rug."). None is an apparition.
**The rules.**
- *The Audit* takes no action: one a turn, before or after the main action. The rival must hold a card. Their hand is laid open to its player, who picks the Calamity that goes if there are several; it goes to its owner's own discard pile, so it counts for their Day of the Dead. With no Calamity in the hand nothing is discarded, and the hand has still been seen.
- *The Offering* is a Grace: the main action, not with three candles lit, stopped by The Inferno, sold by The Octobot. It lights its candle, and then the rival pays its player $10M for each candle that player has lit, the new one counted: $10M at an empty shrine, $30M as the third candle. A rival short of it pays what they have. It is a payment from one player to the other, so a Liquidity Trap does not hold it.
- *Purgatory* lights its candle, and then one of the rival's Assets waits: one that is out of cold storage and not waiting already, the player's choice. Its owner cannot sell it until the end of their next turn. It is not protected: a Rug Pull, a crash or a default still takes it, a Short on it still pays, and The Cellar can still be uncorked. With no Asset to hold, the card is its candle.

**The decks: every stand-in goes home.** The trial's finding was that the stand-ins were costing Devotion two points and the three lines add more: built into the decks as they stood, Devotion wins 53%. The answer taken is the plain one. Tax Collector and Scandal leave Devotion (The Audit and The Offering have their places); Dashboard Mary and The Tattoo, which had left Devotion to make room for the stand-ins, are back; and Degen has again the second Tax Collector and Rug Pull it gave up when Devotion borrowed those cards. **Devotion 35 cards, Degen 33**, and no card in either deck is standing in for another. Cards that reach the rival: Devotion six of its own (The Audit, The Offering, Purgatory, The Short, Liquidity Trap, Rug Pull), Degen ten (eight Calamities, two Shorts).
**Choosing the numbers.** 12,000 bot games a line on each of two sets of seeds (a share is good to about 0.9 points); `pt3-trial-newcards.mjs` and its stand-ins, before the engine had the cards.

| the line | Devotion wins |
|---|---|
| the three lines in the decks as they stood (33 and 31; The Audit and the box at $20M) | 53.4% · 53.3% |
| and Degen's two Calamities back (33 and 33) | 52.4% |
| and Devotion's two Relics back, without Degen's two (35 and 31) | 51.0% |
| both (35 and 33) | 49.9% · 48.9% |
| the same, The Audit at $10M and the box a flat $10M | 49.5% · 48.9% |
| **the same, The Audit at $10M and the box $10M a candle** | **50.2% · 49.6%** |
| that, without Purgatory's hold | 49.1% · 48.5% |
| that, and Day of the Dead also counting Calamities still on the rival's desk | 50.3% · 49.7% |

- *The two Relics are worth 2.5 points against their own deck, and Degen's two Calamities 1.1.* Seven Relics for two slots take main actions that Graces and the prayer want; that is what evens the decks, not the new cards' prices.
- *The Audit at $10M*, where the trial found the price and the play even. *The box at $10M a candle* moves the same money as a flat $20M ($9M a game) and gives its player a reason to pass it before praying.
- *The hold stays*: it is the difference between 49% and 50%, and the line that hands the rival a problem.
- *Day of the Dead is left as it is*: counting the Calamities still on a desk changes nothing on the bots.

**Measured, as built.** With the decks listed in their own order the trial's line is Devotion 50.0% · 50.6%, and the built engine gives that line to the digit on both sets of seeds (12,000 games each). Before is the game with Day of the Dead, the entry above.

| Devotion / Degen, a player a game | before | built |
|---|---|---|
| Devotion wins | 50.0% · 50.8% | 50.0% · 50.6% |
| rounds | 6.38 · 6.37 | 6.58 · 6.55 |
| over by round 4 | 9.1% · 8.7% | 8.4% · 8.6% |
| turns that touch the rival | 31% / 45% | 37% / 49% |
| candles lit | 1.88 / 1.57 | 2.40 / 1.67 |
| prayers | 1.18 / 1.31 | 1.42 / 1.35 |
| prayers answered | 0.65 / 0.57 | 0.80 / 0.58 |

The Offering is played 0.46 times a game and moves $9M a game. The Audit is played 0.56 times and discards a Calamity 0.45 times. Purgatory holds an Asset 0.41 times; in 0.26 that is a sale the rival would have made on their next turn, and in one game in twenty-two it keeps them from selling their way to $1B on that turn. Calamities that land: Devotion 0.25, Degen 1.59; Shorts played 0.66 and 1.13. The game is a fifth of a round longer, which is Degen's two Calamities.
By Trader (20,000 games): 6.55 rounds, Devotion 49.9%, the starter decks' Traders 45% to 55%: Eugene 55, Virgil 53, Brent Crude 53, Saint GR80 52, Garth Gila 51, Byzantine General 51, The Influencer 48, Connor 48, The Gambler 48, The Octobot 47, Marisol 45. General shuffle (78 cards): 6.36 rounds (6.22), first player 49.5%, Traders 40% to 63% (38% to 64%): Eugene 63, Garth Gila 56, The Octobot 55, Connor 55, The Influencer 54, Brent Crude 51, Byzantine General 49, Marisol 45, Saint GR80 41, The Gambler 40, Virgil 40; there a player plays The Audit 0.30 times a game, The Offering 0.25, and holds an Asset 0.22 times.
**In the code.** The set: `designs.js` (`audit` with `free`; `ofrenda` with `box`), `numbers.js` (91, 92), `faces.js` (two faces, and Purgatory's line), `trinity.js` (the line frame 3 prints for Purgatory). The engine: `PT3.anima.holds`; `holdable(p)`, `boxFor(p, c, t)`; a waiting Asset (`a.waits`) is not offered for sale, and is let go at the end of its owner's turn; The Audit in the Event's play, the box and the hold in the Grace's; `p.cal0`, the Calamities a deck starts with; a card's draw is stamped (`c.drawn`). The bots: The Audit while the rival's hand more likely than not holds a Calamity, counted from what the table shows (`auditOdds`); the Asset worth most at next round's market (`holdPick`); The Visitor does not go back for The Audit. The table (`three_edits.py`), below.
**At the table.**
- *The Audit.* The button reads "Spend $10M → open BOT's hand (no action)". The hand is laid out with its Calamities lit and the rest dimmed, the names under the row, and the Coach's pick ringed when there are several: "The Audit · BOT's hand, 7 cards. Tap one Calamity to discard it." On a phone the whole hand is on one screen: four small cards to a row, five from the ninth card on. Afterwards the cards seen are face up in the fan of BOT's hand for as long as BOT holds them; a tap on the fan lays them out again (on a phone there is also a note in BOT's opened desk). A seen card that goes back into the deck and is drawn again is a new card: the engine's stamp tells them apart. (This is the old X-Ray Glasses' list, `S.known`, which nothing had fed since that Relic left.)
- *Purgatory.* "Spend $10M → a candle, and an Asset waits". With more than one Asset to choose from the table asks which, each with its price today and the Coach's pick named. The Asset wears a band, WAITS, on your desk and an amber edge in BOT's portfolio; yours is not offered a sale, and says why ("It waits in Purgatory: you cannot sell it until your next turn is over.").
- *The Offering.* "Spend $10M → a candle, and BOT pays $20M", the sum as it would be now.
- *What happened*, in the feed, on BOT's turn and in "Last turn": "BOT played The Audit and looked through your hand: Rug Pull is discarded." · "You played The Offering and lit a candle. BOT put $20M in the box." · "BOT played Purgatory and lit a candle. Your Blue Chip waits, and cannot be sold on your next turn."
- *The Coach*, the Rules ("A coin in the vending machine costs no action, and neither do four cards, each once a turn: The Short, The Audit, Lost Soul and Day of the Dead."; a sentence each for The Audit, the box and the hold) and the deck lists (Devotion · 35 cards, Degen · 33 cards, General shuffle · 78 cards; the binder has 89 pockets).

**Checked in the browser** at 1440×860 and 375×623, storage writes blocked (the stored binder and sound setting were the same afterwards). Each card was played by hand at both sizes and the engine read at each step: The Offering with one candle lit took $20M from BOT; The Audit left Buy, Sell and Play unspent and put the Rug Pull in BOT's discard pile; with Purgatory on BOT's Blue Chip, BOT's legal sales went from two to one, BOT sold the other, and the Blue Chip was BOT's to sell again a turn later. BOT played The Audit and Purgatory on me from a hand I had set (the lines above, the band on my holding, one sale offered where there were two), and The Offering in the bot-driven games. Those games, to the end: on the phone Devotion twice and Degen once, on the desktop Devotion and Degen; in one Devotion game at each size the three cards were put in my hand at the start and played through the table's own windows. No console error. The phone's page was never taller than its screen (about 3,200 samples over the three games); it was up to 26 points wider for a moment while a drawn card flew in, which is on the list. Lint: 0 errors. Michelle rendered all 92 faces during the build, and the three read as above ("91 / 92", "92 / 92", "79 / 92"). Not tested on a real phone.
**Found in the check, and fixed: three lines on a phone's desk.** A Seed Round, The Nativity and a Short in effect together (all three Devotion's; The Nativity has had a line of its own since the cut list) were 25 points past a 375×623 window, with the hand squeezed to cards 37 points wide. On the fullest desk (`.tighter`) what is in effect now stands two to a row, a planted Event named with its rounds ("Seed Round · 4 rounds", "The Nativity · 3 rounds") and The Short keeping its words: the page fits and the hand's cards are 55 points wide.
**Seen, and not changed.** (1) That desk with a Calamity, a Trader in scandal and a news line as well is still 13 points too tall on the phone (it was 47). (2) On a 1440×860 desktop the foot of your panel is 2 to 10 points below the window on your own turn once the news line shows; an ordinary play does it, the cards themselves are inside the window, and the lists under the table are below it there in any case. (3) BOT's opened desk on a phone makes the page longer, as it is meant to; the note for The Audit adds a line to it.
**Side effects.** The set is 92 designs and every face says "/ 92". `pt3-trial-newcards.mjs`: its old lines still give their logged figures (Purgatory's hold, now the engine's, is switched off there unless a line asks for it), and its last line is this game on the file's stand-ins (Devotion 49.9% · 50.6%: the candle cards share a kind there). `pt3-trial-interaction.mjs` is as it was.
**Not measured.** People. What a person does with the rival's hand open is the point of The Audit and the bots do nothing with it. Whether a held Asset feels like a problem set or like a turn taken away. Whether "$10M for each candle you have lit" is read as counting the new candle.
**Open.** Devotion 35 and Degen 33, for forty. Eugene (55% with his deck, 63% in the General shuffle) and Marisol (45%). The Octobot, which can play neither Grace nor either candle card. A Remedy that answers from the hand, the interaction trial's best tension, which was waiting for even decks.

### Endings (2026-12-03): End turn asks when a play is left, the last turn discards nothing, and the result is a screen with a closing bell
The last of the review's "fix first" list for the table: "End turn has no guard when plays remain, reaching $1 billion still forces a discard to seven, and the win card is a small dialog." All three were still so. Michelle: "yes, please."
**End turn, with a play left.** One tap still ends a turn the Coach would end itself. While the Coach has a play for you (the play a bot in your seat would make before passing; the vending machine and a sale it would hold for next round do not count), the first tap asks: the button reads "End turn?" in gold and a note says what is left, "You can still invest in Grail Card. Tap End turn again to end your turn anyway." A second tap within six seconds ends the turn; otherwise the button goes back, and playing anything puts it back at once. No window to dismiss. On the final turn with your billion in hand ("End your turn to win.") it does not ask.
**The last turn of the game discards nothing.** `endsGame(p)` in the engine: when the win will be read as this turn ends and someone is at the goal, the hand is not trimmed to its limit (nor is the sugar's card dropped). A player who gets there first in the round still discards, since their rival has a turn to come. The bots' games are the same games: the built engine gives the line of the entry above to the digit on both sets of seeds (12,000 games each).
**The result.** It was a heading, a line a player ("YOU · Connor — $905M, 1 candle") and two buttons, with the binder's list under them. Now:
- *The call*, larger, gold for a win and plain for a loss, over one or two sentences: how it was won and how far the other desk finished from it. "You sold Real Estate for $325M. That took you past $1 billion in round 5. BOT finished $545M short." The first sentence is the one the table gave the play at the time (`S.crossed`: kept when a play takes a player past the goal, forgotten if they fall back under it). A Market Report or a payout at the start of a turn has no sentence, and reads "BOT passed $1 billion in round 2." If both are past it the second sentence says so ("BOT was past it too, $45M behind: the richer desk takes it."; written, and not met in the check).
- *Both desks*, the winner's first and lit: the Trader's card, what the desk is worth (and how much of it is on paper, for Eugene), and three counts from the game: "6 Assets sold · 1 of 2 prayers answered · 1 Calamity landed".
- *Deal again* and *Review the table* side by side, then what the binder gained, kept to what the screen holds: on a phone one award and six new cards, on a desktop three and fourteen, with "+7" and "and 2 more awards, in your binder" for the rest, which is a tap away.
**In the code.** The engine: `endsGame(p)` and its two uses at the end of `takeTurn`. The table (`ending_edits.py`): `playLeft()`, `endAsking()` and the button; `S.crossed` (set in `onAction`, kept true in `render`); `bell()` rewritten, `.endbox` and its phone rules.
**Checked in the browser** at 1440×860 and 375×623, storage writes blocked (the stored binder and sound setting were the same afterwards). The guard: asked with a play left, went back after six seconds, ended the turn on the second tap; the note stands clear of the button on a phone. A sale that took me from $940M past $1 billion as the last player of the round, with ten cards in hand: no discard was asked, the hand was still ten, and the result came up with that sale as its sentence. A loss, with BOT set past the goal by hand: "BOT passed $1 billion in round 2. You finished $85M short." Bot-driven games to the end, Degen on the phone (8 rounds, lost) and on the desktop (5, won): the sentences and counts quoted above are from those two. On the phone the result fits the screen without scrolling in each case seen (the tallest, a win with three awards and three new cards, 557 points of 623), and the page was never taller than its screen during the game (1,176 samples). No console error. Lint: 0 errors. Not tested on a real phone.
**The closing bell** (the same night; Michelle, asked what sound the ending should have: "the bell followed by choir1.mp3 should be just right"). The deal opens on the church bell and the result now closes on it. A win is the bell and then the choir coming in under its ring, 0.6 seconds later (`/audio/choir1.mp3`, on file: 11 seconds, a swell that peaks at five and fades by itself; it is about 7 dB louder than the bell, so it plays at 0.6 of its level). A loss is the bell once, about a major third lower in pitch and quieter (played at 0.8 of its speed), and nothing after. `endSound(won)` and `END_SOUND`, whose four numbers are there to be tuned by ear; "Deal again" stops the choir; both follow the Sound button. Checked through a muted output, since the check cannot hear: a win started the bell and, 0.6 seconds on, the 11.42-second choir; a loss started the bell alone at 0.8; a new deal stopped them. How it sounds is Michelle's to judge.
**Not done, and why.** The guard has no setting to turn it off. A player who reaches $1 billion first in the round is still asked to discard to seven before the rival's last turn: the game is not over, and they may yet need the hand.
**Still on the review's list for the table.** BOT's turn (the Continue presses), The Singular80's action appearing only after End turn, and phones held sideways.

### BOT's turn at reading pace (2026-12-03): a notice stays as long as its sentence takes, a hold keeps it and a tap sends it on, and the whole turn is kept
From the review's list for the table: "Each round needs four or five Continue presses on a button that moves, including one for 'BOT passed.' Auto-advance with a speed toggle." Michelle, on why the presses were there: "i had added that because the info was often going by too fast to read. Do you have a suggestion for a better approach?" And on the one open choice, whether what BOT does to you should wait for a tap: "i supposed make things done by bot to me flow like the rest, but i don't know until i see it. Apply your judgment and then we'll evaluate it."
**Counted first** (4,000 bot games on the game as built, seeds from 61000; a scratch script, not in the repo). A turn, as the other player is shown it, is 3.63 notices: plays and visits 2.42, sales 0.72, prayers 0.21, "passed" 0.28. That is 23.7 a game for one player's turns, each of them a Continue. Of the 23.7, 3.19 are done to the other player (2.70 when BOT plays Devotion, 3.67 when it plays Degen), in 2.82 turns. A turn ends on "passed" 27.8% of the time, and is nothing but a pass 0.4% of the time. With the pause off every play had the same 2.6 seconds (a pass 1.1) whatever its length: "BOT sold Blue Chip for $30M." is 28 characters, and Purgatory's sentence is 99 (20 words). So the fault was the fixed time, and Continue mended it by handing all the timing to the player.
**The setting.** Where "Pause for events and bot actions" was there is one choice, kept in this browser (`rl80.tcg.pace`): *BOT's turn: read along* (the default), *step by step* (Continue after each notice, as the pause did) or *quick*.
**A notice, read along.** It stays 1.2 seconds and 55 thousandths for each character of its words (the rate the gold note already used), never under 2.2 seconds nor over 9: a sale about 2.7, "BOT added Classic Car to their portfolio for $30M." 3.95, the vending machine's longest sentence 7.9. A thin line along its foot drains as the time goes. Held, it stays: a finger or the mouse button down on it; the pointer moved over it and resting there (a notice that comes up under a pointer at rest is not held, since nobody asked); its card opened large; the page out of sight. A tap or a click sends it on at once (not within a third of a second of its coming up, so a tap meant for the last notice does not take this one; and not on its card, which opens large instead). Escape sends it on too. The first three notices say the two gestures in small type, until one of them has been used. Quick is all of it at 0.55 of the time, never under 1.3 seconds.
**What is done to you.** A notice is about you when its sentence says "you" or "your", or when your money moved. Its heading is "BOT → you" and its edge is rose (teal when it paid you), and it stays 1.2 seconds longer: The Offering 6.0, The Audit about 6.4, Purgatory about 8. It flows like the rest, as Michelle leaned; `PACE.youWait: true` makes it wait for Continue instead, for the evaluation. When your money moved and their sentence did not say so, it is now said: "BOT sold Blue Chip for $350M. Your Short pays you $100M." and "BOT played The Ponzi and collected $55M. You collected $10M." A rival's Calamity stopped at your desk is teal as well.
**"BOT passed."** is no longer a notice after a turn of plays. It is still shown when passing is all BOT did.
**A rival's Hail Mary.** Its window stays for the time its words take (6.7 seconds for "Rolled 6 · Unanswered. Nothing collected. BOT's candles burn out. Light one to pray again, for $100M."; it was 3.4, or Continue), with the same line, held and sent on as a notice is. Step by step it waits, as before.
**As they were.** The Market Report and The Black Swan (their own windows, with Continue), and a Calamity of yours that is blocked (it waits for you). The other event notices (the parade, The Illumin80's handoffs) are timed by their words and, read along, never shorter than they were.
**The whole turn, kept.** "Last turn:" under BOT's cash held one sentence, the last, and after a turn that ended in a pass that sentence was "BOT passed." Each thing a rival does in a turn is now kept until their next turn begins: its sentence, its card, whether it was about you, and a few words for it. The line under BOT's cash is the turn in those few words ("This turn ▸" while they play, "Last turn ▸" after; in BOT's opened desk on a phone), and so is the news line when your turn begins: "BOT's turn ▸ The Short on your Cellar · Exit Scam on you · sold Real Estate +$175M · added Dividend Stock · vending machine: nothing". What was done to you comes first and is marked, since the line is cut where its room ends (one line on a full phone desk). Either line opens the whole turn as a list, in order: each card, small, beside its sentence, with a rose edge on what was done to you; a card there opens large. The line costs no new row anywhere.
**Found on the way, and mended (none of it BOT's turn).** (1) The Coach's "hold" line with nothing else to play was three lines of plain text on a phone and put the page 13 points past a 623-point window (General shuffle, seed 61003, round 4). It is now the Coach's usual two parts, "Hold, and end your turn." and under it why; a full desk drops the second, as for any advice, and the page fits. (2) Table settings, opened from a phone's menu during a game, stood behind the menu's three lists, which covered the deck, the Trader, the seed and half of the row under them; and the open settings pushed the title, Rules, the Binder and the sound button out of the bar. Both mended, so the new setting can be reached there. (3) "BOT plays The Short on your The Cellar" is "on your Cellar". (4) With your desk out on a desktop, "Last turn" in BOT's narrow column is two lines at most (the whole turn ran to seven there, and took the board's foot down with it).
**In the code.** The table only (`pace_edits.py`, run last by `apply.py`): `PACE` (every time in one place), `paceMode()`, `readMs()`, `paced()`, `presentNotice()` and `showPlay()`; `noteTurn()`, `briefOf()`, `lastTurnHTML()`, `feedTurn()`, `showTurn()`; `onAction` and the `render` hook; the Hail Mary's window. The engine is untouched, so the bots' games are the same games. `pt3-rig.js`: `__start` takes how BOT's turn is shown as a third argument (quick unless told), `__fast()` makes the timed notices go by in a blink, The Audit's hand is stepped through, and the page is never "out of sight" there unless a test says so.
**Checked in the browser** at 1440×860 and 375×623, storage writes blocked. One notice at a time: 2,740 thousandths asked and 2,743 taken; about you 3,940; held for two seconds 4,740; tapped at 0.6 seconds, gone at 0.70; a tap 0.1 seconds after it came up, not counted; a pointer at rest under it, not held; a pointer moved over it, held until it left; the mouse button pressed on it and let go elsewhere, freed; its card opened large, held until the card was closed; the page out of sight, held until it was back (also for a notice that came up while it was away); Escape; quick 1,507; step by step waited for Continue. The setting was read from the browser and written to it under its own key and no other. BOT's Hail Mary window: 6,700 asked; held with 82% of its line left, for two seconds in one run and eleven in another, it closed 5.5 seconds after it was let go each time. Games to the end, the bots' policy choosing for me, on six seeds: 61001 Devotion and Saint GR80, 61005 Devotion and Marisol, 61006 Degen and The Influencer on the desktop; 61002 Degen and Garth Gila, 61003 General shuffle and Eugene, 61004 Devotion and The Gambler on the phone. No error in any, no notice left behind and no "BOT passed." notice in any; the result screen came up in the five where it was looked for. On the phone the page was never taller than the window at any of my actions once the Coach's line was mended (it was one point wider than the window at one moment of 61002). Read along at its real pace on the phone, nothing touched: BOT's first turn in 61002 was 3.8, 7.9 and 6.0 seconds of notices. Step by step for five rounds: fifteen notices, each with its Continue.
**How long BOT's turn runs now.** From two of those games (12 of BOT's turns, 38 play notices, so a small sample): a notice averages 4.3 seconds (2.4 to 7.9) and a turn's notices 13.7 seconds if nothing is touched (the middle one 14.3, the longest 23.8), against 8.2 at 2.6 seconds each. Twenty of the 38 sentences are over 44 characters.
**Not seen, because it cannot be here.** A finger. The long press is kept from selecting text or raising a menu by the style sheet, and that is unproven until it is tried on the phone; the small type there reads "Hold to keep it up. Tap to move on." (the check, with a mouse, shows the pointer's wording).
**Not done.** Whether what is done to you should wait is Michelle's to say after seeing it; the times are a first guess, to be tuned by eye. `npm run lint` does not run in this repo (Next 16 has no lint command and there is no ESLint config), so the new code was read by a scratch ESLint pass for undefined and unused names over the built table: nothing in it.
**Seen, and not changed.** With your desk out on a 1440×860 desktop the board's foot is 9 points below the window before BOT has played and about 57 after (the two lines of "Last turn" in their narrow column; before this the one sentence there, at 64 characters, took it 82 points down, and a short one less). The lists under the table are below it there in any case.
**Still on the review's list for the table.** The Singular80's action appearing only after End turn, and phones held sideways.

### The Black Swan, with the players level (2026-12-04): no richest, no poorest, no roll
From the open list, and first noted in passing on 2026-12-03: "when The Black Swan is the first Market Report and the die shows 1, both players are 'the richest' at $150M and both lose all of it." Michelle: "Is this just a rewrite for the card's effect?" It was not the card's words, which are right whenever one player is ahead; it was the rule for a tie, "each, if tied", kept from the card's first form. Michelle: "ok, let's fix it as you proposed".
**Counted first** (12,000 bot games, seeds from 61000; a scratch script, not in the repo). The Market deck is 21 cards. The Black Swan is turned 0.31 times a game and is the first report in 5.0% of games, and there the players are always level: the opening gives every Trader $150M (`PRAYER`: base 15, nothing for a trait), and all 600 first-round Swans in the count found them so. Later in a game they were level 54 times. Level, and the die said 1: 77 times (0.64% of games), each player losing $148M on average, which is all they had. In round 1 that was 71 games (0.59%, about 1 in 170), and those games ran 10.2 rounds against 6.6. Level, and an 8: 75 times (0.63%), both collecting $200M; in round 1, 70 games, which ran 5.4 rounds.
**The rule now.** With every player on the same cash there is no richest and no poorest: no die is rolled, and nothing happens. The Whale and Moral Hazard already did nothing between level players, so The Black Swan was the only one of the three that hit both. With three or more players, those level at the top or at the bottom while another is not are each still hit, as before. In the engine the die is still thrown, unseen and uncounted, so that every game the rule does not touch is the game it was.
**What it does to the game.** Next to nothing, which was the point. The built engine gives the trial's lines to the digit. Seeds from 61000: 6.56 rounds (6.58), over by round 4 8.3% (8.4%), Devotion 50.0% (50.0%), first player 49.9%. Seeds from 14000: 6.53 rounds (6.55), over by round 4 8.6% (8.6%), Devotion 50.7% (50.6%), first player 49.4%. General shuffle: 6.34 rounds (6.36), first player 49.5%. All 654 level Swans now end in nothing; the 3,092 others fell as they did (382 losses, 414 gains, 2,296 shrugs).
**At the table.** The Market Report's window shows no die and says why: "You are level at $150M. Nobody is the richest and nobody the poorest: no roll, and nothing happens." Then Continue, as for any report. The Table history has the engine's line for it. The Rules say it in one sentence after the Swan's own. The card's printed words are true as they stand, so there is no face to render.
**In the code.** The engine (section 20 of the engine's edits): `level`, and `SW.level` and `SW.cash` for the table; `rules.swanLevel: false` is the rule as it was. The table (`swan_edits.py`, run last by `apply.py`): `swanLevelHTML()`, `finishFate()` and the older `showSwan()`, the Rules, and one line of style.
**Side effects.** The two trial files that are kept giving their logged lines, `pt3-trial-newcards.mjs` and `pt3-trial-interaction.mjs`, set `swanLevel: false` for their old lines (the first leaves it alone under `--now` and `--native`). Each gives the same output on the engine before this change and on the engine after it: lines 0 and 35 of the first at 4,000 games, and the whole of the second at 3,000.
**Checked in the browser** at 1440×860 and 375×623, storage writes blocked. Seed 61002 (Degen, Garth Gila), where round 1's report is The Black Swan with both on $150M: the window as quoted, no die, and on the phone it is 607 points of 623 with nothing to scroll inside it; after Continue both were still on $150M, no roll was counted for either, and the game went on. Seed 61004 (Devotion, The Gambler), round 3, $135M against $390M: the die is rolled as it was ("BOT rolls 2. Nothing happens. The market shrugs."). No error in either.
**Not done.** In the 5% of games where it is the first report, round 1's Market Report now always does nothing (it did nothing three times in four before). Keeping the Swan from being turned first was offered and not asked for. The engine's branch for the card's first rule (no `tails`: the richest loses, each if tied), which no card uses now, is as it was, for the old trial lines.
**Seen, and not changed.** The Table history's line for a Market Report gives the design's own words in the old unit ("the richest player loses 20 Liquidity", for $200M); the window and the line over the table say $200M.
**Open.** Growth every round or every second. Decks toward forty cards (Devotion 35, Degen 33). Eugene (55% with his deck, 63% in the General shuffle) and Marisol (45%); The Octobot, which can play neither Grace nor either candle card. Nerve and Insight re-measured. A Remedy that answers from the hand. For the table: The Singular80's action appearing only after End turn, and phones held sideways.

### The traits and the Traders, measured again (2026-12-04): Nerve is Devotion's trait, and Insight is the General shuffle's
Michelle: "i think the remaining issues are matters of balance between decks, traders, etc? And you mentioned a balnce issue with the 'Nerve' trait?" Nothing is changed here; these are the figures on the game as built tonight (bot games; scratch scripts, not in the repo). A share from 10,000 games is good to about a point.
**The decks** are even: Devotion 49.9%, the first player 49.9% (General shuffle, first player 49.5%).
**The Traders** (20,000 games each way). With their own decks: Eugene 55 · Virgil 53 · Saint GR80 52 · Brent Crude 52 · Garth Gila 51 · Byzantine General 51 · The Influencer 48 · Connor 48 · The Gambler 47 · The Octobot 47 · Marisol 45. In the General shuffle: Eugene 63 · Garth Gila 56 · The Octobot 55 · Connor 55 · The Influencer 54 · Brent Crude 51 · Byzantine General 49 · Marisol 45 · Saint GR80 41 · Virgil 40 · The Gambler 40.
**A trait at 4 against the same trait at 1** (the other two at 2 for both; 10,000 games a line). With the two decks, each player holding each deck in turn: Insight 51.6%, Influence 52.9%, Nerve 57.4% (2 against 1: 53.0%; 3 against 1: 55.5%); all three at 4 against all three at 1, 61.9%. In the General shuffle: Insight 64.3%, Influence 52.8%, Nerve 54.3%.
**Nerve is worth most to whoever plays Devotion.** Degen aims about 2.5 Calamities a game at Devotion and has about half of one aimed back. Devotion against a Degen with Nerve 2: Nerve 1, 43.6%; Nerve 2, 48.9%; Nerve 3, 52.7%; Nerve 4, 55.9% (at 4, Nerve turns away 1.36 of the 2.19 aimed at it; at 1, 0.50 of 2.91). Degen against a Devotion with Nerve 2: Nerve 1, 49.1%; Nerve 4, 52.7%. Devotion's five Traders stand in the order of their Nerve: Virgil (4) 53, Saint GR80 (3) 52, Byzantine General (3) 51, The Influencer (1) 48, Marisol (1) 45. Degen's six do not (Connor and The Gambler, both 4, are at 48 and 47).
**Insight is worth most in the General shuffle**, and little with a deck of one's own. A player looks at as many cards as their Insight and takes one; the cards passed over stay on top. From one's own deck they are one's own next draws. From the shared deck they are the rival's. Marisol alone sends hers to the bottom (Due Diligence), and with Insight 4 she is at 45% there, where Garth Gila and The Octobot, also 4, are at 56 and 55; the three at the foot of that table have Insight 1, 2 and 1.
**Open, in the order these figures suggest.** Nerve for Devotion's Traders (a spread of twelve points from 1 to 4), by their numbers or by what the roll does. What a passed-over card does in the shared deck. Then the Traders one by one: Eugene at both tables, The Octobot (which can play neither Grace nor either candle card), Marisol. As before: growth every round or every second, decks toward forty cards, a Remedy that answers from the hand.

### Trials for Nerve and Insight (2026-12-04): a number on Marisol's card does what no rule did, and the General shuffle's spread is not Insight's
Michelle: "ok, let's trial some options". Nothing is changed in the game. A scratch copy of the engine with switches (not in the repo; with every switch off it gives the built game's table to the digit), 20,000 bot games a table and 10,000 a duel, the bots told the rule on trial. A Trader's share is good to about a point and a half, so the lines worth choosing between were run on a second set of seeds.
**As built** (first seeds · second): Devotion 50.5% · 49.8%. Devotion's five: Saint GR80 53 · 53, Virgil 53 · 52, Byzantine General 51 · 50, The Influencer 50 · 50, Marisol 45 · 44. All eleven run from Eugene at 55 to Marisol.
**Nerve, by rule** (first seeds). None of these closes the gap, and several move the decks:
| | Devotion | Devotion's five, best to worst | |
|---|---|---|---|
| Nerve is rolled against frauds only | 49.5% | 52 to 46 (Marisol) | Devotion at Nerve 1 against 4 is still 43.7% to 54.4% (as built 43.6% to 55.9%) |
| against conditions only | 45.7% | 50 to 42 | the decks come apart |
| a Calamity turned away goes back to its owner's hand | 49.6% | 53 to 44 (Marisol) | with its cost returned as well: 47.7%, Marisol 42 |
| a Remedy in the hand answers what Nerve lets by | 53.5% | 56 to 49 (Marisol) | 0.43 answers a game for Devotion |
| Nerve never turns away on more than a 3 | 50.2% | 53 to 46 (Marisol) | |
**Nerve, by the numbers on the cards.**
| | Devotion | Devotion's five |
|---|---|---|
| Marisol 2, The Influencer 2, Virgil 3 | 52.0% | The Influencer 55, Saint GR80 53, Byzantine General 51, Marisol 51, Virgil 50 |
| Marisol 2 | 51.6% · 50.9% | Saint GR80 53 · 53, Virgil 53 · 52, Byzantine General 51 · 50, Marisol 51 · 50, The Influencer 50 · 50 |
| Marisol 2, Virgil 3 | 51.1% · 50.4% | Saint GR80 53 · 53, Byzantine General 51 · 50, Marisol 51 · 50, The Influencer 50 · 50, Virgil 50 · 50 |
The Influencer holds 50% at Nerve 1 and would be the best of the eleven at 2. It is Marisol the 1 sinks: at 2 she is level with the others, and Devotion's five stand within three points. The decks move a point Devotion's way.
**Insight in the General shuffle.** A trait at 4 against 1 was 64.3%. Half of that is the cards passed over staying on top for the rival: with them sent to the bottom it is 57.8% (and the game is 6.08 rounds for 6.34, 12.9% over by round 4 for 9.6%); shuffled back in, 59.0% (6.12 rounds); looking at two cards at most, 57.0% (6.32 rounds). The Traders hardly close up, which the measuring of the entry above did not see: as built Eugene 63 · 65 down to Saint GR80 41 · 38; to the bottom, Eugene 66 · 67 and the rest from 54 to 43 · 42; two at most, Eugene 63 · 64 and the rest from 56 · 55 to 43 · 41. The order there is Eugene first whatever the draw, and Devotion's Traders last away from their own deck (Saint GR80, Virgil, Marisol, Byzantine General), with The Gambler.
**The same rule with a deck of one's own** (passed-over cards to the bottom, for everyone): Insight at 4 against 1 goes from 51.6% to 54.6%, the game from 6.53 rounds to 6.25, and Marisol, whose ability it is, to 44.
**Eugene**, since he heads both tables. The Spectacle counts each unsold Asset at its price and $50M more. At $25M more: 51 with his deck (from 55; Devotion 51.1%) and 61 in the General shuffle (from 63). With nothing more: 48 and 59. With Marisol at 2 as well: Devotion 52.1% · 51.3%, and the three at the foot are Degen's (The Gambler 47 · 48, The Octobot 46 · 46, Connor 45 · 47).
**For Michelle to choose.** Recommended: Marisol's Nerve to 2 (one face). Then Eugene's premium to $25M, with Degen's three weakest Traders looked at next, which is also what would bring the decks back to even. For the General shuffle, passed-over cards to the bottom is the plainest rule and makes the trait fairer, but it does not change who wins there: that is the Traders, one by one.

### The vending machine in the trials (2026-12-04): the bots only ever pressed Hopium Hops, and Fluid80 Tea is worth two and a half points to Devotion
Michelle: "are we taking into account that the player can potentially modify the Trader's traits through the vending machine?" Partly, and the part left out moves the figures of the two entries above. Nothing is changed in the game. The same scratch engine and seeds as the trials above (not in the repo; 20,000 bot games a line, a share good to about a point and a Trader's to a point and a half).
**What every trial so far had.** A bot spends its three coins in its first three turns and presses Hopium Hops every time: `GreedyBot` has no way to choose, so `pull()` falls back on Hops, and BOT at the table is the same bot. A coin gives nothing three times in eight, the drink pressed four times and $25M once, so both players had 1.5 more Influence a game on average and nobody had more Nerve or Insight.
**What each button is worth** to the player named, with the rival on the button in brackets (first seeds · second where run):
| | never goes to the machine | Coffee | Hopium Hops | Fluid80 Tea |
|---|---|---|---|---|
| Devotion (Degen on Hops) | 47.5% | 49.6% | 49.9% | 52.4% |
| Degen (Devotion on Tea) | 44.8% | 46.1% | 47.2% | 46.5% |
| General shuffle (rival on Hops) | 50.5% · 49.5% | 54.1% · 53.8% | | 50.4% |
With a deck of one's own the three coins are worth about two points whatever is pressed, most of it the drink and not the $25M (a player who stays away from a rival on Hops wins 47.4%, and 48.1% with no jackpot in the machine). Tea is worth two and a half more to Devotion, which has 2.5 Calamities a game aimed at it: with the Tea 1.18 land and Nerve turns away 1.30, without it 1.58 and 0.91. No button is worth more than another to Degen. In the General shuffle only Coffee is worth anything, and it is worth four points.
**The Trader tables again, Devotion on Tea and Degen on Hops** (first seeds · second). Devotion 52.9% · 52.7%, where on Hops it was 50.5% · 49.8%. Devotion's five: Saint GR80 54 · 54, Virgil 54 · 54, Byzantine General 54 · 53, The Influencer 53 · 54, Marisol 49 · 49. Degen's six: Eugene 53 · 52, Brent Crude 48 · 48, Garth Gila 48 · 49, The Gambler 45 · 47, The Octobot 45 · 43, Connor 44 · 45. The Tea narrows Marisol's gap and does not close it, since the other four drink it too: on Hops she was five to nine behind them, on Tea four or five. (Every player pressing for their Trader's lowest trait: Devotion 52.0%.)
**What the entry above recommended, on these terms.** Marisol's Nerve at 2: Devotion 53.7% · 53.4%, Marisol 53 · 52. Eugene's premium at $25M: 53.4%, Eugene 49. Both: 54.3% · 53.8%, with Devotion's five at 53 to 55 and Degen's six at 42 to 49. Marisol's number still does what it did. What it no longer does is leave the decks level.
**A limit on the machine does little.** No drink lifts a trait above 4: Devotion 52.4%. Above 3: 51.8%. In the General shuffle neither moves the Traders (both players on Coffee: Eugene 63 with either, the last at 41 and 42).
**Nerve's rules again, with the Tea** (the rules of the entry above, first seeds):
| | Devotion | all eleven, best to worst |
|---|---|---|
| a Calamity turned away goes back to its owner's hand | 52.7% | 55 to 45 |
| and its cost is returned | 49.6% · 49.6% | Eugene 54 · 55 to Marisol 45 · 45 |
| Nerve is rolled against frauds only | 51.2% | 53 to 46 |
| Nerve never turns away on more than a 3 | 51.4% | 54 to 45 |
**Cost returned, with Marisol at 2**: Devotion 50.6% · 50.3%, and the eleven run from Eugene 54 · 54 to Connor 46 · 47. With Eugene's premium at $25M as well: 51.0% · 50.6%, the eleven from 52 to 46 · 52 to 47, the nearest they have stood (Eugene 51 · 52, Marisol 50 · 49, The Gambler 48 · 49, The Octobot 47 · 47, Connor 46 · 47). The bots in those lines weigh a Calamity as the built ones do, by the Nerve printed on the card and as if one turned away were lost. Told of the Tea and of the rule they give much the same: 53.0% as built, 49.8% with the cost returned, 50.6% with Marisol at 2, 51.1% with all three.
**What the rule does.** A Calamity costs $20M or $30M; Degen holds eight and Devotion two. As built, one that Nerve turns away is lost with its price. Under the rule its owner has the card and the money back and has spent the action. With Marisol at 2, 1.18 land on Devotion a game (1.06 without the rule) and Nerve turns away 1.55 (1.35). It takes about three points off Devotion at every Nerve and does not make a point of Nerve worth less: Devotion on Tea with all five Traders at Nerve 1, 2, 3 and 4, against Degen at 2, is 48.2%, 52.2%, 55.6%, 58.7% as built and 45.5%, 49.5%, 52.7%, 55.1% under it (16,000 games a line). The game is no longer or shorter (6.4 to 6.5 rounds either way).
**It makes the Tea part of playing Devotion.** With all three in, a Devotion player who never goes to the machine wins 46.4%, on Hops 48.8%, on Tea 50.8% (as built 47.5%, 49.9%, 52.4%).
**The General shuffle.** Both players on Coffee, as built: Eugene 64 and the rest from 56 to 41. With all three: Eugene 60 and the rest from 56 to 42. With passed-over cards sent to the bottom, Coffee is worth under a point (50.8% against a rival on Hops), and the Traders stand in the same order whichever is pressed.
**For Michelle to choose.** BOT to press Tea with Devotion and Coffee in the General shuffle: as built it gives away two and a half points with the one and four in the other. A Calamity that Nerve turns away back to its owner's hand, with its cost. Marisol's Nerve to 2 (one face). Eugene's premium to $25M last, and optional (his card's words, one face).

### The vending machine and Nerve, built (2026-12-04): BOT chooses its drink, a Calamity turned away goes back to its owner's hand, Marisol's Nerve is 2 and Eugene's premium is $25M
Michelle, of the four things the entry above ended on: "If you are recommending all four, implement them in any order you prefer." All four are in, the last of them too: it was marked optional, and it is what brings the eleven Traders within six points of each other and takes Eugene from 64 to 60 in the General shuffle. While it was being built she asked "would it matter if i changed 'nerve' to 'energy'?" It would change no rule, only words (the Trader faces print the trait as a heart and a number); but the trait is composure (the Tea's "keep your cool", the award Nerves of Steel), and the machine has had an "energy" of its own. "ok, leave as is".
**The rule** (pt3-sim.js, `rules.nerveBack: 'refund'`). A Calamity that Nerve turns away goes back to its owner's hand, and what it cost goes back with it: the action is all it costs, and it can be played again on a later turn. Until now it went to their discard pile and the money was gone. A refund, not income, so a Liquidity Trap does not catch it. The Byzantine General still collects his $10M. A Sacred Heart that stops a Calamity still sends it to the discard pile. Day of the Dead counts the discard pile, so a Calamity turned away is no longer a candle for it (as in the trial's figures).
**BOT's drink** (`GreedyBot.picks`, `rules.botDrink`). Coffee from a shared deck. Fluid80 Tea when the rivals' decks were dealt five Calamities or more between them (`cal0`: Degen has eight, Devotion two). Hopium Hops otherwise. A trait the machine can raise no further gives way to the next. So BOT presses Tea with Devotion, Hops with Degen and Coffee in the General shuffle; until now it pressed Hops every time.
**What a Calamity is worth to a bot** (`GreedyBot.score`, `rules.botNerve`). It is weighed against the Nerve it will really meet (`Game.nerveOf`: the Trader's number with the Tea, a Relic and the Lucky Streak, as the roll counts them), not the number printed on the card; and the share of its price that Nerve would send back is not counted as spent. The Coach is this bot.
**The two numbers.** Marisol's Nerve is 2 (trinity.js: `ATTRS`). Eugene's Spectacle counts $25M on each unsold Asset (`PT3.unicornio.premium`; his line is `TRINITY_TEXT.unicornio`, "…at its sale price plus $25M."). designs.js keeps $50M for Playtest 2. Two faces for Michelle to render: `npm run rcana:faces -- --frame 3 la-investigadora el-unicornio`. Until then Marisol's picture says Nerve 1 and Eugene's says $50M, while the table's own chips and lines say 2 and $25M.
**The game as built**, plain bots, 20,000 games on each of three sets of seeds: Devotion 51.1% · 50.6% · 50.9%, 6.44 rounds on each, the first player 49.4% · 49.8% · 49.5%, over by round 4 in 8.4% · 8.2% · 8.1%. The first two are the trial's lines to the digit (the bots told of the Tea and of the rule, in the entry above). The Traders:
| | |
|---|---|
| first seeds | The Influencer 52 · Brent Crude 52 · Eugene 51 · Saint GR80 51 · Virgil 51 · Marisol 50 · Byzantine General 50 · Garth Gila 49 · The Gambler 48 · The Octobot 47 · Connor 46 |
| second | The Influencer 53 · Eugene 52 · Brent Crude 51 · Saint GR80 51 · Garth Gila 51 · Marisol 50 · Virgil 50 · Byzantine General 50 · The Gambler 49 · Connor 48 · The Octobot 46 |
| third | The Influencer 52 · Eugene 52 · Brent Crude 52 · Byzantine General 51 · Saint GR80 51 · Marisol 50 · Virgil 50 · Garth Gila 49 · The Gambler 48 · The Octobot 47 · Connor 46 |
On Devotion 1.15 Calamities land a game and Nerve sends 1.51 back; on Degen 0.33 and 0.30. In the General shuffle, where the bots now press Coffee by themselves (also the trial's line to the digit): 6.43 rounds, Eugene 60 · Garth Gila 55 · The Octobot 55 · Connor 53 · The Influencer 52 · Brent Crude 52 · Byzantine General 47 · Marisol 47 · The Gambler 44 · Virgil 43 · Saint GR80 42. (The trials' first seeds run from 5000, the second from 300000 and the third here from 0: the scratch harness takes a seed of 0 as none given.)
**The old lines still read as they did.** `rules.nerveBack: false`, `botDrink: false` and `botNerve: false` are the game as it was, and pt3-trial-newcards.mjs and pt3-trial-interaction.mjs set them for their old lines and put the two numbers back on the seated Traders (`asItWas`). Against the engine as it stood before: rows 0 and 35 of the first and all 78 lines of the second, byte for byte.
**At the table.** The notice is the engine's own sentences: "BOT blocked Tax Collector. Saint GR80 rolled 4 on a d8. Nerve 8 blocks on 8 or lower. Tax Collector is back in your hand, and its $20M with it."; and the other way, "You blocked The Inferno. … The Inferno is back in BOT’s hand, and its $30M with it. FAULT TOLERANCE — You collect $10M". A Calamity that went back to BOT's hand went back in front of you, so it is face up in the fan of its hand as a card The Audit showed is (`S.known`, `back`), and the window that lays those cards out says "turned away by your Nerve" (on a phone the note in BOT's desk reads "1 seen in their hand"). At the machine, with the Coach on, the trait whose drink it would press is ringed in its teal and named: "The Coach would press Fluid80 Tea." The Coach's bar still does not send you to the machine (2026-11-28: "a temptation, not advice"). The Rules: Nerve's sentence, Day of the Dead's, and which drink is worth most in which game.
**Found on the way.** The turn log names the drinks and what each raised ("vending machine: Fluid80 Tea, Nerve +1"; Hopium Hops was still "an RL80 Energy" there and the Tea "a can"). An exact tie at the end is said as one ("BOT was past it too, and level with you: a tie goes to the desk that played last in the round"; it said "$0M behind: the richer desk takes it"). The Short's line on a desk says "Against your Cellar" (it said "your The Cellar"). And on a phone the table is measured again when the news line is written: render() measured it first and the line came after, so on a desk that only just fitted (BOT's Short pinned above it, say) a two-line note left the page 9 to 11 points taller than the window for as long as your own play was being shown. Seeds 61011, 61012 and 61043 showed it (632, 627 and 634 points for 623); all three are 623 now.
**Checked in the browser** (the rig; storage writes blocked), at 1440×860 and 375×623. Your Calamity turned away: the card back in your hand, your cash as it was, the action spent. BOT's turned away: back in its hand, BOT's cash as it was, the card face up in its fan. BOT's presses: Tea with Devotion, Hops with Degen, Coffee in the General shuffle. Eugene with one Asset: its price and $25M on paper. Marisol's chip: Nerve 2. The machine's window on the phone: the Coach's sentence fits its box, and the window ends 10 points above the foot. With the Coach off: no ring and no sentence. Eight games to the end between the two sizes and the three modes: no errors, and the phone never taller than its window after the fix above. Not checked: a person's own play of a whole game, and a real phone.
**Open.** As the entries above have it, with one line changed: Degen's three weakest Traders now stand at 46 to 49 (The Gambler, The Octobot, Connor), and Devotion's Traders away from their own deck are still the foot of the General shuffle (Saint GR80 42, Virgil 43). The desktop's desk-out board still ends below a 1440×860 window (36 points on the first turn seen here).

### The Coach mentions the vending machine (2026-12-04): on its own line only when it has no other play for you, and not for long
Michelle, of the Coach reminding you of a coin you could spend and which drink to press: "yes, good idea, let the coach mention it without nagging too much." Until now the Coach's bar left the machine out altogether (2026-11-28, when a go cost money: "a temptation, not advice"). A go is free now, a coin not spent by the end is worth nothing, and the right drink is worth points (the two entries above).
**Where it says it.** While you could have a go (a coin left, and none spent this turn), the machine is the last of "Other plays", with the drink: "Also: spend a coin on Fluid80 Tea at the vending machine". When the Coach has no other play for you this turn, its own line is the machine: "Spend a coin on Fluid80 Tea", and under it "At the vending machine: Nerve +1 if it drops". A tap on the line opens the machine, as a tap on a card the Coach names opens the card. The drink is in the line itself because on a phone's full desk the second line gives way.
**When it stops.** End two turns with the machine on the Coach's line and no coin spent, and it is not put there again that game (`S.coachVend.passed`). "Not now" to the table's own question ("Have you tried the vending machine?", once a game, from your second turn) is that answer at once. "Other plays" still lists it either way. When the Coach would have you hold a sale, its line is the hold, as before, and the machine is under "Other plays". End turn still does not ask about an unspent coin.
**Checked** in the browser (the rig), at 375×623 and 1440×860: the line once the first turn's plays are made; the tap opening the machine; both lines on the desktop ("Spend a coin on Hopium Hops", and under it the vending machine and Influence +1); two turns passed by, and on the next the old line with the machine under "Other plays"; "Not now", and no line for the three turns after it; the phone at 623 points throughout. Three more games to the end (a phone's Devotion and General shuffle, the desktop's Degen): no errors.
**The words, later the same morning.** Michelle: "the term 'No action' will probably not be understood. We should either clarify or omit that part." When they were checked the Coach's two lines for the machine said "No action ·" and "(no action)". The first is left out, and the second begins "Also:" (built, and read in the built file; not played again). The same two words stand in 24 other places at the table: five sentences of the Rules, the machine's chip, its tooltip and its first question, and the Coach's lines, the card notes and the hand's menus for The Short, Lost Soul, Day of the Dead and The Audit. They are also the first words printed on those four cards. Open, for Michelle to say what replaces them.

### "Bonus play" (2026-12-04): the words for a card that does not take the turn's main action
Michelle, of the Coach's line for the vending machine: "the term 'No action' will probably not be understood. We should either clarify or omit that part." Told that the same two words stood in 24 other places at the table and at the head of four cards, and offered "Bonus play" or "Extra play" for them: "'Bonus play' is a good replacement". Words only: no rule is changed, and the engine plays the same games (8,000 on the trial's seeds, to the digit).
**The four cards.** The Short: "Bonus play: pin to a rival's Asset. When it goes, collect $100M; a bull market voids it." (trinity.js; the engine's own line for it begins the same way). Lost Soul: "Bonus play: light a candle. If your rival has more cash than you, light two." Day of the Dead: "Bonus play: light a candle for each Calamity in your discard pile." The Audit: "Bonus play: look at your rival's hand and discard one Calamity from it." (designs.js for the table's lines, faces.js for the frame's). Four faces for Michelle to render: `npm run rcana:faces -- --frame 3 the-short lost-soul day-of-the-dead the-audit`. A card opened large at the table is drawn from these lines and says "Bonus play" already; the small pictures in the hand say "No action" until they are rendered.
**The Rules** say once what it is: "Four cards are bonus plays: The Short, The Audit, Lost Soul and Day of the Dead. A bonus play does not use up your main action, so you may make it as well; each of the four may be played once a turn. A coin in the vending machine does not use it up either." The other four sentences follow it: Lost Soul "is a bonus play", Day of the Dead "is one too", The Audit "is a bonus play as well", The Short "costs $20M and is a bonus play", and the machine "does not use up your main action".
**The table.** The Coach's lines ("Play Lost Soul (bonus play): light a candle"; "Bonus play: one Short a turn"), why it would draw a card ("It lights a candle, and is a bonus play."), and the hand's menus ("Spend $10M → light a candle (bonus play)"). The vending machine's chip says "Three coins" and nothing after it, its tooltips say "once a turn", and its first question ends "Once a turn, on top of your other plays."
**Checked.** No "no action" is left outside comments in the built table. In the browser (the rig) at 375×623: the Rules' five sentences, the chip and its tooltip, the Coach's labels for Lost Soul and The Short, the four cards' lines, Lost Soul opened large with its menu on one line, and a game to the end (nine rounds, 623 points throughout, no errors).
**Left as they were:** the trial files' row labels ("The Short takes no action"), and the entries above.

### A phone held sideways, The Singular80's action and the history's line (2026-12-04): one screen at 712 by 325, and End turn ends the turn
Michelle, offered the two small table fixes left over from the review: "ok, let's do that. And the sideways phone layout."
**1. The Singular80's action, without pressing End turn.** The one more action it gives each turn came after the usual three, so a second card could only be played by pressing End turn, which then did not end the turn. The rule is the engine's (`pt3-sim.js`, section 23, `rules.extraAnytime`): the free action may be taken at any point of the turn (`g.freeNow` counts the ones unspent, `legalActions` opens a used kind again while one is left), and a pass ends the turn. At the table a card or an Asset is no longer refused for "already played this turn" while the free action is unspent; the three marks under End turn have a fourth, "+1 more, of any kind", lit until it is spent; and what is in effect reads "Every player takes one more action of any kind each turn, on top of their usual three: buy, sell or play once more." The Rules say the same.
- *Measured* (plain bots, 20,000 games, seeds 5000 · 300000). The two starter decks never meet The Singular80, and their games are the trial's to the digit. General shuffle: 6.32 rounds (6.43 before) · 6.34 (6.44), over by round 4 in 9.8% of games (8.4%). Traders, first seeds: Eugene 59 · Garth Gila 56 · The Octobot 55 · Connor 54 · Brent Crude 52 · The Influencer 52 · Byzantine General 47 · Marisol 47 · Virgil 43 · The Gambler 43 · Saint GR80 43. The spread is as it was; it is still not re-tuned.
- *Checked in the browser* (1440×860, with The Singular80 put in effect by hand): Lottery Ticket and then Quantum Hack played in one turn with no End turn between them, the fourth mark going out; a third card refused in the usual words; BOT took its second action too. At 375×623 the four marks fit under End turn and the page stayed 623 points.
**2. The Table history says a Market Report as the table does.** The engine's line for one carries the design's own words: "every player with at least one Asset collects 2 Liquidity". The history now gives the card's line as the table prints it everywhere else (`histLine`): "every player holding at least one Asset collects $20M". Nothing is changed in the engine's log.
**3. A phone held sideways.** Until now a window over 640 points wide and too short for the desktop table was "as it was": the desk-width table, 2,158 points tall in an 812 by 375 window. It is now the phone's table, laid out for a wide, short screen (`land_edits.py` and `land.css` in the work folder; the block "A PHONE HELD SIDEWAYS" in the table's source).
- *Which windows.* Wider than 640 points and narrower than 1,024, and under 700 tall, which is where the framing page stops scaling the desktop table down (a comment in `src/app/playtest3/page.js` now says so; nothing else there is changed). Also a window no wider than 640 that is half again as wide as it is tall (a small phone on its side, 568 by 320). An iPhone 13 mini on its side is about 712 by 325 inside the browser. A desktop window of that size gets the same table.
- *The scoreboard is one row*: the round, the two seats, the Market Report, next round's, the Vending Machine, the menu. About 45 points, where the upright phone's takes 125.
- *The table is two columns.* Left: BOT's strip, your Trader and deck, Hail Mary and End turn, your portfolio and Relics. Right: the news line, any Calamity on your desk, what is in effect, the Coach, and your hand, which takes all the height that is left. Seven cards in hand are 133 by 174 points at 712 by 325; the same hand upright is 105 by 136. When a Calamity or an effect takes a row it is the hand that gives way (`phoneFit()` measures the Calamities' room, `--desk-fx`), and a window too short for the left column marks the desk `.tight` and `.tighter`, as upright. A card that stands up in the fan is no taller than the table. BOT's desk, opened, lies over the left column and scrolls in itself.
- *The start page is two columns*: the mode and Deal on the left, the Traders on the right as tall as the screen allows (95 by 132 points at 712 by 325, 171 by 237 at 932 by 430). The matchup row gives its room to the Traders, and Deck lists and All cards stand in the bar's row. The welcome is two columns as well.
- *The windows put the picture on the left and the words on the right*: a card opened large (195 by 271 points, its words in type beside it, the buttons under them), the Market Report, the die, the vending machine (the machine, the words with Never mind under them, the Trader's traits). The market's offer with everything it can have to say was 440 points tall; it is 292, the answers in one row. A question's answers stand side by side. "Discard down to seven" is one row of nine cards. BOT's whole turn is two columns. The ending has the result on the left with the two desks side by side and Deal again under them, and the binder's part on the right.
- *Words that gave way to fit*: the scoreboard's seat says "YOU" without the deck's name, BOT's strip says "BOT" and its Trader's name without "Seated Trader", and under 704 points wide the chip says "Vending" and the tray "Portfolio".
- *Checked in the browser* (the rig: a frame of the phone's size). Seven games played to the end by a bot, at 568×320 (two), 667×300, 712×325, 800×280, 812×375 and 932×430: no errors, and the page never more than one point taller than the window. A watcher written for this noted every window (dialog, question, notice, card opened large) that stood off the screen or scrolled inside itself; six did on the way (the offer, the ending, The Visitor's pile, the Mardi Gras dice, the three cards Insight looks at, the Hail Mary's result) and none does in the last games. Looked at by eye at 712×325: the welcome, the start page (each mode measured at five sizes), your turn, BOT's turn step by step and at reading pace (the games ran it quick), BOT's whole turn kept, the opening roll, the Market Report, a card from the hand, from the portfolio and from the binder, the vending machine, the Hail Mary, the offer, The Audit, the menu, Table settings, BOT's desk, the Rules, the binder and the ending. The frame turned upright and back in the middle of a game (375×623, 712×325, 812×375) lays the table out again each time.
- *Upright phone and desktop are as they were.* 375×623: two games to the end, 623 points throughout, no errors. 1440×860: two games to the end (7 and 14 rounds), no errors, no window off the screen; your hand still ends at the window's foot and BOT's column still runs past it when BOT holds things (the open item from the review, untouched).
**4. Found on the upright phone on the way** (`fit_edits.py`). The watcher met three things in its first upright games that were there before today. A full desk with Eugene at the table was 5 points taller than a 623-point window (a seat with Assets "on paper" has a third line on the scoreboard): the fullest desk's rows stand 2 points apart, not 4. "Discard down to seven" showed nine cards two to a row, 995 points of cards in a box 574 tall: from five cards a picker is three to a row, from ten four. And the three cards Insight looks at, with the Coach's line over them, were 6 points taller than their box: a picker's box may be as tall as the screen less its margin.
**Not done, and to know.** No real phone has been held sideways with this: the rig has no finger, no browser bars that come and go, and no notch, and the 13 mini's 712 by 325 is my reckoning of its window, not a measurement. A window under 280 points tall does not fit (279 points in one of 270). At the large end (1,000 by 690) the hand's cards stop at 177 by 234 points and the right column has room to spare. The Rules scroll, as everywhere; "How to read a Trader card", opened on the start page, makes that page scroll to it.
**Files.** `pt3-sim.js` (section 23), `pt3-table.src.html` and the two built tables (5,113 lines), `src/app/playtest3/page.js` (one comment). Nothing for Michelle to render.

### The vending machine, sideways (2026-12-04): its rules had been cut away, and the phone showed the upright arrangement in a sideways window
Michelle, on the phone: "sideways looks good except for the vending machine, where the machine is too small and the rest of the page has to be scrolled to see."
**What was wrong.** A mistake of mine in the work folder, not the phone's browser. In `land.css` the rules for the machine's window stood after the ending's, and when the ending's were rewritten (the two desks side by side) everything from the ending's heading to the end of that part was replaced: the machine's rules went with it. From then on a sideways window had the upright phone's arrangement: the machine's frame the screen's width and 192 points tall, the machine small in the middle of it, and the words, the traits and Never mind a scroll below. The entry above says the machine's window was looked at by eye. It was, before that rewrite, and not after; and the games a bot played to the end never open it (the bot presses its drink through the engine), so the watcher had nothing to note.
**Put right.** The block is back, every size written out from the screen's. The machine's frame is the screen's height less a margin and four fifths as wide: 250 by 312 points at 712 by 325, where it had been 684 by 192 and mostly empty. The words stand in the middle with Never mind under them, the Trader's traits at the right, and nothing scrolls. Two things the first version did not have:
- *The drawn machine*, which stands in when the model cannot be shown, has its own width (it is wider than it is tall): 379 by 284 points at 712 by 325. The first version would have drawn it 242 by 181.
- *A window 832 points wide or more* (a larger phone on its side). The desk-width table has its own rules for the machine from that width, stronger than the first version's, and they would have put the words and Never mind in rows the sideways grid does not have. The first version was only ever opened at 712.
**So that it cannot go out like that again.** `land_edits.py` refuses to build unless each window's block is in `land.css` exactly once: seventeen lines to look for. It stopped the very next build, when the machine's rule changed its first words.
**Checked in the browser.** The machine's window open at ten sizes from 568×320 to 1,000×690, with the model and with the drawn machine: nothing off the screen, the words inside their box, nothing to scroll. A coin spent each way at 712×325 (Fluid80 Tea dropped, Nerve 3 to 4; "Nothing. It rattles, hums, and keeps your coin."), with OK on the screen. Upright (375×623) and at the desk (1440×860) the window is as it was. The opening roll, the Market Report and a card opened large were looked at again on this build.
**Not done.** Still no real phone: Michelle's is the check.

### The first Market Report (2026-12-04, a trial): six of the twenty-one do nothing in round 1, and turning the first one in round 2 costs nothing
Told that The Black Swan was fixed, and that it could also be kept from being turned first, Michelle: "i feel like we need a better fix that would translate to a physical card game, where we couldn't program what comes up and what doesn't." Nothing is built; this is the count and one trial.
**It is not the Swan.** The Market Report is turned at the start of the round, and in round 1 that is before anyone has done anything: nobody holds an Asset and everyone is on $150M, in every game. Each report was forced to the top of the deck in turn (300 games each): six change nothing at all, every time. The Black Swan (no richest, no poorest), Moral Hazard (the same), The Whale and The Wheel (no portfolios), Tech Rekt (no Asset to wreck), The Airdrop (no holders). As built, the first report changes nothing in 28.6% · 28.1% of games with the starter decks and 26.4% · 27.1% in the General shuffle (20,000 games each, seeds from 5000 · 300000). Six more only move what a sale brings (Bull Run, Full Moon, Bear Market, The Sell-Off, Short Squeeze, God Candle), and an Asset is sold in round 1 in 1.6% · 1.4% of games (0.5% · 0.4%). So more than half of the deck is an empty first report, and a rule about which card may come first would need to name twelve of them.
**The trial: the market opens in round 2.** No report is turned in round 1. The top card lies face up as next round's, as it does all game, and takes effect at the start of round 2. A rule of sequence, the same for any shuffle; on a table it is one sentence in the rulebook. The engine's own bots, plain, with only that changed (a scratch script, `market.mjs`, wrapping `flipFate`; its as-built lines are the built engine's to the digit):
- *Starter decks*: 6.47 · 6.46 rounds (6.44 · 6.44), over by round 4 7.9% · 8.0% (8.4% · 8.2%), Devotion 51.3% · 50.8% (51.1% · 50.6%), first player 49.5% · 50.3% (49.4% · 49.8%), Traders' spread 6 points (6).
- *General shuffle*: 6.41 · 6.42 rounds (6.32 · 6.34), over by round 4 8.3% · 8.0% (9.8% · 9.5%), first player 49.7% · 49.7% (50.3% · 50.2%), spread 19 · 18 (16 · 21); Eugene 59 · 58, Saint GR80 41 · 40, as before.
- *The first report*, now met with 1.9 Assets on the table (none in 0.1% of games) and the players level in 8% of games, cannot act in about 2% of games (1.5% in the General shuffle): The Whale 0.7%, Moral Hazard 0.4%, The Wheel 0.4%, The Feast 0.2%, and The Black Swan with the players level 0.4%. It was 28%. (The Swan rolling and shrugging, three times in four, is the card as designed and is not counted.)
- *The Black Swan* finds the players level in 2% of the times it is turned (17.6% as built): when it is the first report, in 8% of those games, where it was every one. The rule for level players (no roll, nothing happens) stays for that 2%, and on a table it is a line of the rulebook: "level on cash, nobody is the richest or the poorest".
**Also thought of, and not tried.** A rule on the Swan alone (it waits face up until someone is ahead): a seventh mechanic for one card, and the other five still do nothing. Burying the cards that need a round at setup, as some board games do: the players' hands doing what was to be avoided. Rewriting the six to act on level players: six cards for a fault that is the round's, not theirs.
**Waiting for Michelle.** If she wants it: `rules.fates.from: 2` in the engine, the opening of the table showing only "Next", the Rules, and the turn of who turns the report (in the trial the second player turns the first one).

### The market opens in round 2, built (2026-12-04): round 1 has no Market Report, and the first one finds a table to act on
Michelle, of the trial above: "yes, i think your proposed fix makes sense".
**The rule.** No Market Report is turned in round 1. The top card of the Market deck lies face up as next round's, as it does all game; at the start of round 2 it becomes that round's report and the next is turned up in its place. In the engine (`pt3-sim.js`, section 24): `rules.marketFrom: 2`, and `1` is a report every round from the first, as before. Who turns each report still goes by the round's number, so the player who went second turns the first one, in round 2. Nothing is chosen, buried or reshuffled: it is a rule of sequence, and on a table it is the Rules' own sentences, below.
**Measured** (the built engine, plain bots, 20,000 games, seeds 5000 · 300000). It gives the trial's lines to the digit, and with `marketFrom: 1` the engine's lines as they were, to the digit.
- *Starter decks*: 6.47 · 6.46 rounds (6.44 · 6.44), over by round 4 7.9% · 8.0% (8.4% · 8.2%), Devotion 51.3% · 50.8% (51.1% · 50.6%), first player 49.5% · 50.3% (49.4% · 49.8%). Traders, first seeds: Saint GR80 52 · Virgil 52 · Brent Crude 51 · Marisol 51 · Eugene 51 · Byzantine General 51 · The Influencer 50 · Garth Gila 50 · The Gambler 47 · Connor 47 · The Octobot 46.
- *General shuffle*: 6.41 · 6.42 rounds (6.32 · 6.34), over by round 4 8.3% · 8.0% (9.8% · 9.5%), first player 49.7% · 49.7%. Eugene 59 · Garth Gila 57 · The Octobot 54 · Connor 53 · The Influencer 53 · Brent Crude 53 · Byzantine General 47 · Marisol 45 · Virgil 43 · The Gambler 43 · Saint GR80 41: the spread is as it was, and still not re-tuned.
- *The first report* cannot act in about 2% of games (28% before), and The Black Swan finds the players level in 2% of the times it is turned (17.6%). Seed 61002, where the Swan was round 1's report with both players on $150M, now has it in round 2 with one of them ahead: the die is rolled (a 2, and the market shrugs).
**At the table.** Round 1 opens with no window for a report. Where this round's report stands on the scoreboard, round 1 says: "Market closed · Opens in round 2, with the report shown as next." On a phone: "Market closed" over "Opens in round 2."; on a phone under 600 points wide held sideways, where it has 73 points, "Closed" over "Opens round 2." Next round's report is beside it as always, with its market tag, and is the first that will happen. The Table history has the engine's line: "THE MARKET opens in round 2: Mardi Gras is next". From round 2 everything is as it was.
**The Rules.** "Its top card lies face up for both of you to read. The market opens in round 2: round 1 has no Market Report, because nobody holds anything yet for one to act on. From round 2, at the start of every round, the face-up card becomes that round's Market Report and happens to both of you: a windfall, a shake-up, or Our Lady herself. The next card is then turned face up in its place." The player a report singles out: "the rounds take turns for that, beginning in round 2 with whoever went second". And The Black Swan's sentence for level players loses "(as you do when it is the first Market Report of the game)", which is no longer so; the rule itself stays, for the 2%.
**Side effects.** The two trial files whose logged lines are kept, `pt3-trial-newcards.mjs` and `pt3-trial-interaction.mjs`, set `marketFrom: 1` for their old lines: rows 0 and 35 of the first at 4,000 games and the whole of the second at 3,000 are the same bytes before and after. The other trial files are not pinned and will give other lines, as after any change of rule.
**Michelle's own edit, kept.** The table's build stopped once on the way ("the repo's source changed under us"): she had reworded the machine's refusal in the source herself, in its two places, from "You have had your go at the machine this turn." to "You have already visited the vending machine this turn." Her file was my last output with exactly those two replacements; they are in the pipeline now (`hers_edits.py`), so a build keeps them.
**Checked in the browser** (the rig, storage writes blocked). Step by step at 1440×860, seed 61087: the opening roll, Begin, no window for a report, the scoreboard as quoted with "Next round · Mardi Gras", and my first turn; then at the start of round 2 the window "Round 2 Market Report · Mardi Gras", turned by BOT, who went second and witnesses the apparition. The Rules read back from the page. Round 1's scoreboard at 375×623, 568×320, 599×330, 601×330, 640×360, 667×300, 712×325, 932×430 and 1440×860: nothing cut. Seven games to the end by a bot (375×623 twice, 568×320 twice, 712×325, 1440×860 twice): in each, round 1 closed and round 2's report turned by the second player; no errors; the phone's page one screen throughout.
**To know.** The first player no longer has a report of their own in round 1 (the Miracle of an apparition, The Illumin80's cards): the second player has the first one, in round 2, and the first player's share of wins is 49.5% · 50.3%. The General shuffle is a tenth of a round longer. A game has one report fewer (5.5 a game, from 6.4).
**Files.** `pt3-sim.js`, the two trial files, `pt3-table.src.html` and the two built tables. No card's words change: nothing to render.

### The calm phone (2026-12-04): less on the screen, fewer boxes, the Coach as a ring, and the room given to the hand
Michelle, stepping back: "you've organized mobile as well as possible, but it looks very busy and cramped and i'm not sure what to do about that." Offered a layout that shows less, as a switch: "the calmer phone, please."
**What was busy.** Not the arranging. An upright phone showed everything at once: ten zones, each in its own outlined, tinted box, under a scoreboard 125 points tall on a 623-point screen. The hand had what was left. In one position of a real game (seed 61140, round 5: three holdings, two Relics, two effects, eight cards in hand) a hand card was 77 by 100 points and the desk was marked `.tight` and `.tighter`.
**The calm layout** (`calm.css` and `calm_edits.py` in the work folder; the block "THE CALM PHONE" in the table's source). Upright phones only.
1. *The scoreboard is two slim rows*, 84 points: the two seats (name, cash, any Miracles as stars), and under them the round, this round's Market Report, next round's, the Vending Machine and the menu. "The Bank · First to $1 billion" and the word "Miracles" are gone; the chip says "Vending".
2. *BOT is one quiet line*, no box: its portrait, name, Trader and the backs of its cards. Its desk opens from the arrow as before, and is boxed while open.
3. *Your desk is one surface with no frame.* The Trader's card (small; a tap opens it large), its three traits as marks and numbers (a tap on one says its name and what it does), the deck with its count, Hail Mary and End turn are one row of 52 points, where the Trader's seat and the buttons took two rows and 133. A state the Trader is in ("In scandal · draws blind until a candle is lit") is a line under the row, only when there is one.
4. *The portfolio and the Relics are there only when they hold something*, with no boxes, a small heading each, and larger cards (53 by 73 points; they were 36 by 50 on a full desk).
5. *The Coach points.* A teal ring, with its tag, on what it would do: a card in the hand (as before), a holding to sell, Hail Mary, the deck when it is time to draw, the Vending Machine, End turn. Its portrait stands at the end of the news line, and a tap on it opens its sentence and "Other plays"; it stays open until tapped again. When there is nothing on the table to ring, the sentence shows by itself. (`coachPoint()`, which reads what `markCoachPick()` was last told, and `#board[data-coach]`.)
6. *The hand takes everything that is left.* In the position above a hand card is 115 by 149 points (77 by 100), and the desk is not marked tight.
**The switch.** "Calm phone layout" in Table settings (behind ☰ during a game), shown on an upright phone only. On unless it has been switched off; remembered under its own key (`rl80.tcg.calm`), like the pace of BOT's turn. The layout as it was is whole and untouched behind it. It was built with the switch off, so that Michelle's reloads kept the table she knew until it had been checked.
**Checked in the browser** (the rig, storage writes blocked). By eye at 375×623: round 1 and a full desk in round 5; a Scandal, a Rug Pull and a Tax Collector put on the desk by hand (the page stayed 623 points, the desk marked `.tight`, the hand's cards 126 by 163); the Coach's ring on a hand card, a holding, the deck, and (set by hand) Hail Mary, End turn and the Vending Machine; the Coach's sentence opened and shut; the Coach switched off; a trait tapped; BOT's desk opened and shut; the menu and Table settings; the layout switched to and fro in the middle of a game. Sizes 320×460, 320×568, 360×640, 375×548, 375×623, 390×664, 412×700 and 430×740: one screen each. Games played to the end by a bot with the calm layout at 375×623, 360×640, 390×664, 320×568 and 375×548: no errors, the page one screen throughout, and a hand card never under 138 points tall at 360 points wide or more (116 at 320). The same with the layout as it was (375×623: a hand card at its least 87 points tall), with a phone held sideways (712×325) and at the desk (1440×860): each lays out exactly as it does with the switch off.
**Found on the way** (`fit_edits.py`, 4 and 5; both there before today, in both layouts). On a shorter phone (375×548) the three cards Insight 3 looks at stood two to a row in a box 10 points taller than the screen, and the ending scrolled 36 points inside itself: a picker is three to a row from three cards, its box counts its own padding, and under 576 points tall the ending leaves its row of new cards to the binder. And while the hand's fan settles after a draw its end card swings up to 11 points past the screen's edge (30 on a phone held sideways), which for that moment made the page wider than the screen: on a phone the page is no longer scrolled sideways.
**What is a tap away, or gone, in the calm layout.** The Trader's name (on its card). The traits' names (a tap on one). The Coach's sentence, when it has something to ring. The count of your discard pile is not shown at all. On a phone under 350 points wide the traits' numbers are not in the row either (they are on the Trader's card).
**Not done.** No real phone: Michelle's is the check, and what "calm" looks like is hers to judge. At 320 points wide the market's offer scrolled 11 points inside itself and the ending 77; the ending's fix above should cover part of that, and neither was run again at that width. The windows (a card opened large, the Market Report, the vending machine, the ending) are as they were: this is the table only.
**Files.** `pt3-table.src.html` and the two built tables (5,282 lines). No rule is changed.

### The calm phone, second pass (2026-12-04, evening): a larger row, a larger Coach, and a desk measured without its hand
Michelle, of the first calm build on her phone (an iPhone 13 mini, about 375 by 631 points of page): "i think it's a nice improvement - it feels like there is more breathing room, but the section near the top with the Trader's card, deck, candles, etc. seems pretty small, I can't really distinguish what is on it, albeit i have a very small phone." Of the next: "that's much better. I think only the tiny coach icon is still too tiny before it is expanded."
**The desk's row is 77 points tall, not 52** (entry 46, item 3). The Trader is a portrait, 66 by 77 points: the card's art alone, cropped to the figure, its name on a strip at the foot; a whole card that small showed nothing, and a tap still opens the card. The traits' marks and numbers are larger (the numbers 18 points). The deck is 55 by 77, with "Deck · 26" on a strip at its foot. Hail Mary is its title, three candles 24 points tall and the odds, one under the other. End turn has its marks under it in two lines. On a desk too full for that the row is the compact one, as before (Hail Mary and End turn 44 points tall).
**The Coach's portrait is 37 points across, not 22**, at the end of the news line as before. The news line's row is as tall as the portrait whenever the Coach is switched on, on your turn and on BOT's, so nothing moves when the turn changes hands (sampled every 40 ms through three rounds: the row 37 points, the desk's row at the same place). A tap opens its sentence as a row under the news line and the portrait stays where it is. Before a game's first news line (your first turn, going first) the portrait has that row to itself and the sentence opens beside it. At draw time the deck's gold edge is drawn 1 point out, not 3: in Michelle's screenshot it lay over the traits' numbers.
**A fuller desk gives the news line's row back first** (`.snug`, a step in `phoneFit()` before `.tight`; the calm phone only). The larger portrait made its row 14 points taller, and a desk that had only just fitted would have gone to the compact row for it. So where the full layout is taller than the window the news line's row is 22 points again and the portrait 30, standing over the gaps above and below it (26 on the fullest desk, whose rows are 2 points apart); only if that is not enough does the desk's row go compact. The row Michelle asked for is compact no sooner than before the portrait grew.
**The desk is measured without its hand** (`.fitting`; the calm phone only). `phoneFit()` lays the desk out in full and asks whether the page is taller than the window. The hand's cards were part of that page at the size the last layout had given them (`fanHand()` sizes them afterwards), and they hang down from the top of the hand's mat: cards sized for a compact desk's roomy mat stood below the foot of the full desk's smaller mat, the page measured too tall, and the desk stayed compact until the hand changed and a later render measured again. Seen in a bot-played game (375×623, General shuffle, seed 61172, round 6): the desk went compact on BOT's turn; at the start of your turn it had room again (262 points of mat for cards 153 tall) and stayed compact through the draw, then grew at your first action. While it measures, the mat now clips its cards, so the answer is the one the comment above `phoneFit()` describes: the desk's rows and the hand's mat at its least. The same game after: what BOT puts on the desk in round 5 makes it 13 points too tall, the news line's row gives 14 back, and the desk's row is never compact. The layout as it was is measured as it was (entry 46: whole and untouched behind the switch); that game played in it both ways differed on one turn of seven, the last, where the old measure left the desk compact with 199 points of mat. A phone held sideways is measured as it was too.
**Found on the way.** With the portrait placed from its own row it moved 2 points as its sentence opened on the fullest desk, and the shut row's margin took back more than that desk's gap: shut, the Coach is no row at all (`display:contents`) and the portrait is placed from the desk's corner. And with The Singular80 in force End turn has a fourth mark ("+1"); on the compact row the four were 3 points wider than the button, and are now set smaller when there are four.
**Michelle's own edits to the table's source, kept.** While this was being built she added a link back to the fountain (the welcome's row of buttons and the game bar) and took "They earn no salary." out of the gallery's line about Traders. The build starts from its own copy of the source and would have undone both, and refuses to run when the repo's source is neither that copy nor its own last output. `merge_hers.py` (the work folder) now does by rule what was done by hand for the first: it takes the difference between the last output and the repo's source, writes it as anchored edits (`hers2.json`, `hers3.json`: her text itself, not retyped), checks that the last output plus those edits is her file to the character, and adds them to the end of the pipeline. The Rules still say "Traders earn no salary: you start with $150M, like your rival, and make money only by trading" (Traders and their traits); that sentence was not hers to lose and is as it was.
**Checked in the browser** (the rig, storage writes blocked). By eye at 375×631: draw time in round 1 with no news line, shut and open; a turn with a news line, shut and open, and shut again (every box back where it was); the same by its boxes at 320×568, 360×640, 375×548 and 390×664; the three levels in one position (round 3, seed 61170) by making the window shorter (585 points and taller: full; 570 to 580: the news line's row given back, the portrait 3 points clear of BOT's line and 1 of the desk's row; 565 and under: the compact row as well; 480 and under: the fullest desk's sizes, the portrait 26 points); the welcome with the Fountain link (four buttons in two rows, the page one screen). Eleven games played to the end by a bot in the calm layout, each of your turns recorded once it had settled: 375×631 (five games), 375×623, 375×548, 360×640, 320×568, 390×664, 430×739. No errors; the page one screen at every turn; the desk's row full on 65 of your 66 turns and compact on one (390×664, round 6: The Singular80, The Short, a Liquidity Trap, a Trader in scandal and a Relic on the desk); a hand card never under 119 points tall at 360 points wide or more (108 at 320). On the last build, three of them again and one in the layout as it was (375×623): the same, and one screen. A phone held sideways (712×325), one game: one screen, no errors.
**Not done.** No real phone: Michelle's is the check. A notice (a Miracle, say) lies over the news line while it shows, as it did, and so over the Coach's portrait. Two windows scrolled inside themselves on phones smaller than hers: the market's offer by 57 points at 320×568, and The Visitor's pile by 33 at 375×548. The layout as it was still has the stale measure described above. In a window 375 by 460, shorter than a phone's page, that round-3 desk is 14 points taller than the window at its most compact, in either measure.
**Files.** `pt3-table.src.html` and the two built tables (5,353 lines). No rule is changed.

### The Rules no longer mention a salary (2026-12-04, late)
Michelle had taken "They earn no salary." out of the gallery's line about Traders herself (entry 47). Told that the Rules still said it: "yeah, salary isn't necessary - this is about acquiring and growing capital".
**Traders and their traits**, in the Rules, read "A Trader is who you play as. Traders earn no salary: you start with $150M, like your rival, and make money only by trading." It reads "A Trader is who you play as. You start with $150M, like your rival, and make money only by trading." The salary went from the game on 2026-11-24 (trade only); the sentence was a note for players of the older game, and there are none. Nothing a player reads says "salary" now; the word is still in the code's own comments, where it explains what was removed.
**Files.** `pt3-table.src.html` and the two built tables (`words_edits.py` in the work folder, run last). No rule is changed.

### The Rules read against the engine again (2026-12-04, late): up to date, and three sentences made harder to misread
Michelle: "are the rules up to date?" The last full reading was entry 45 (2026-12-03), before the cut list, the loose change, the bonus plays, the new cards, Nerve's refund and the market's opening in round 2.
**How it was read.** Every statement in the Rules panel against the engine's rules as the table runs them (`RULES`, the table passes none of its own), against the code where a rule is a behaviour (the opening roll, the two draws and Insight, the bonus plays and their once a turn, Nerve's refund, the two states of Credibility, the Hail Mary, the bear market and Perpetuals, the Whale and the Wheel, the hand's limit), and against the line each card shows at the table (`fxText`, run outside the table over every card in play: `rulescheck/fx.mjs` in the work folder).
**They are up to date.** Every number and rule matched: $150M, three coins, two candles for whoever goes second and 3 in 8; the market from round 2 and who turns each report; the offer die's eight faces; $30M to clear; the four bonus plays; seven cards (eight); the three traits from 1 to 4 and what each does; the three sets and $50M; the bull and bear reports by name and amount; the Black Swan with the players level; The Short; the machine's four, three and one faces of eight and its $25M; fourteen apparitions by name; three Miracles and the three dice they re-roll; the Hail Mary's $200M and $100M and its odds; the five cards only in the General shuffle.
**Three sentences were true and easy to misread**, and were reworded at her "fix them" (`words_edits.py`, run last):
1. *Special Offer* "halves the price of every Asset": everywhere else in the Rules "price" is what an Asset sells for, and the card halves what it costs to buy. Now "halves what every Asset costs to buy for the round."
2. *Insight*, "you look at that many cards from the top of the deck and draw one of them", beside "Draw two cards": it is true of each of the two draws. Now "each time you draw for your turn, you look at that many cards from the top of the deck and take one of them".
3. *Graces*, "each lights a candle": The Fountain does not (it raises the Hail Mary's odds a step), and The Rose only if it is accepted. Now "most light a candle; The Fountain raises your Hail Mary odds a step instead."
**Told to her, not changed.** The Rules say the Motherboard takes no Relic slot; Dashboard Mary takes none either, and only her card says so. The Influencer's card still reads in the old game's words ("pay $10M when banking from a card, +$25M"). And seen while a guided first game was being planned: when BOT is Eugene, its notice for an investment reads "BOT played Blue Chip and collected $215M" (the sum is what the Asset added on paper).
**Files.** `pt3-table.src.html` and the two built tables. No rule is changed.

### The guided first game (2026-12-04, night): three rounds with the Coach, on one fixed deal
Michelle: "any ideas for designing a brief orientation / tutorial for the game?" Five were offered (a ten-second screen before the deal; a guided first game; each new thing explained the first time it happens; five firsts as a checklist; her own preference not asked). Her answer: "Great ideas. I would love to have you build the guided first game. I can dub vocals if needed, or are you going to use text bubbles?" Text bubbles, the Coach's, with a place for her voice.
**What it is.** "🎓 First game" on the welcome page deals one fixed game: you as Saint GR80 with Devotion, seed 506709. The engine has no chance of its own (a seed and the players' choices decide everything), so while you do what the Coach rings, the first three rounds are the same every time. You win the opening roll (after two ties). Round 1: you buy Blue Chip. Round 2: Bull Run; you sell Blue Chip for $350M (the die a 6, and talked up), buy Gold Bar, and light a candle with The Offering. Round 3: The Feast lights a second, and your Hail Mary is answered at 3 in 8; you buy The Cellar. BOT is Garth Gila; its one Calamity in those rounds, a Tax Collector, is turned away by Nerve. Round 4 opens on Fire Horse with you at $590M and BOT at $465M, and the Coach says goodbye.
**How the seed was found** (`analysis/guided/search.mjs` to `search4.mjs`, scratch; the engine read, never written). A scripted player in your seat, as the table seats you, against the table's own bot, over seeds 1 to 900,000. Wanted: you go first; Blue Chip among your first seven cards; round 2's report a plain bull market; the offer at the price or over; The Offering or The Votive to play; nothing landing on you and no Short on your Asset through round 3; a harmless report in round 3; the Hail Mary answered; no discard. It is rare: in the first 230,000 seeds, 83 pairings of a seed with one of the script's eight orders passed. Three seeds were looked at closely. Seed 12179 was the cleanest but BOT is Eugene there: its unsold Assets count "on paper" under its cash, and its notice for buying one reads "BOT played Blue Chip and collected $215M" (told to Michelle; not changed). Seed 276076 has Mardi Gras and a Miracle in round 3, one thing more to explain. Seed 506709 has The Feast in round 3, which is the lesson itself. Then the table: the same seed played through the real table by tapping, and its log is the search's, all 60 lines to the draw of round 4.
**The Coach's lines**, numbered 1 to 20 as Michelle read them (`GUIDE_LINES` in the table's source): the opening roll (1); round 1's draw, Blue Chip and End turn (2 to 4); BOT's turn (5); round 2's Market Report, draw, sale, offer, Gold Bar, The Offering and End turn (6 to 12); round 3's report, draw, Hail Mary, its answer, The Cellar and End turn (13 to 18); the Calamity turned away (19); the goodbye in round 4 (20).
**How it behaves** (`guide_edits.py` in the work folder, run last; the block "THE GUIDED FIRST GAME" in the table's source).
1. *Her line is a bubble*: on the table under your desk's row, with her ring pulsing on the one thing to tap (the ring is now drawn in every layout while the guide is on; it was the calm phone's only); inside each window it belongs to (the opening roll, the Market Report, the market's offer, the Hail Mary's die, a card opened from the hand); and on BOT's turn a notice of her own, which waits for Continue.
2. *Only the ringed thing can be played* for those three rounds. Every play goes through one door (`resolveMain`), and the guide stands at it; the Hail Mary's button and the vending machine ask it before they open. Anything else gets "Not yet. First, buy Blue Chip from your hand." A card opened from the hand that is not the one says so and its button is off. The market's offer has no Hold, and the Hail Mary's question none either. Reading a card, the Rules, BOT's desk and the menus are open as ever.
3. *What comes next is read from the game, not counted*: each step has a test for "this is behind you" (Blue Chip is in your portfolio; you have prayed). So nothing is lost when a window is closed or the table is drawn again.
4. *End turn ends the turn at one tap* while the guide is on (it would otherwise ask "You can still…"), and "Have you tried the vending machine?" waits until the guide has gone: it comes after your first play of round 4.
5. *It can be left, and it leaves by itself.* "Skip the guide" under every bubble; the goodbye is gone at your first play of round 4; and if the game is ever not where the plan expects (an engine change since the seed was chosen), it says "The lesson ends here" and the ordinary Coach carries on. "Deal again" afterwards is an ordinary game with a seed of its own.
**Her voice.** Line NN plays `/audio/coach/first-NN.mp3` (the file goes in `public/audio/coach/`) when table sounds are on, through the table's own sound. The recordings are not in the table's list of sounds, where one missing file switches every sound off: with no recording of line 1 none are looked for, and any other line without one is a line without a voice. A new line stops the one before it.
**The welcome's row has a fifth button.** On an upright phone the five stood in three rows and the page was a point taller than a 375 by 631 window. The four that are not Start Game are a little narrower, so there are two rows from 375 points wide; under 350 the fountain's link is its mark alone, as it is in the game's bar, and the page is one screen at 320 by 568 again.
**Checked in the browser** (the rig, storage writes blocked). A run that taps only what the Coach rings, and each window's gold button: from the opening roll to the goodbye in round 4, with the game's log the planned one line for line, at 375×631 in the calm layout, in the layout as it was, sideways (712×325) and at the desk (1440×860); the page one screen on the phones throughout. By hand at 375×631: each bubble and window read; a card not asked for (its button off, her line in its place); End turn, the vending machine and a direct pass out of turn (each "Not yet…", nothing played); "Skip the guide" in round 2 at the desk (the ordinary Coach back, an out-of-order purchase accepted). The guided game carried on by a bot to its end (you win in round 6) and "Deal again" after it: an ordinary game, a seed of its own, nothing of the guide left. Ordinary games from Start Game, bot-played: a calm phone to the end and the desk for five rounds, no errors. The voice with stand-in clips and a stand-in sound device: lines 1 to 20 each fetched once and started in order, each stopping the one before, a missing one skipped. The welcome at nine sizes from 320×568 to 1440×860: one screen each.
**Not done.** No real phone and no real recording: her voice has only been run against stand-ins. In the layout as it was the bubble takes its room from the hand (a hand card about 70 points tall at the goodbye). At the desk the page is 11 points taller while a bubble shows. The lesson rests on the engine as it is today: any change to a rule, a card or the bot can move the dice, and then the guide bows out early (item 5) until a new seed is found with the search.
**Files.** `pt3-table.src.html` and the two built tables (5,505 lines). The engine is not touched, and no rule is changed.

### The spotlight on the guide's first sentence (2026-12-04, late night): a darkened table, a bright bubble, a lit deck
Michelle, after her first guided game on the phone: "the first game sequence looks great, but it gets a little lost in the busy table scene. Maybe we could make the coach's text box bright on the first sentence on the game table, after the initial d8 roll, and darken the rest of the board, to help the user get oriented? Same with the card deck: when the coach directs the user to tap it, maybe highlight it in the scene?"
**What it does.** At the Coach's first sentence on the table (line 2: "First to hold $1 billion in cash wins. Every turn starts here: tap your deck to draw two cards.") the whole table goes dark, her bubble turns light with dark words, and the deck stays lit. Each of the two has a teal edge with a glow, and the deck's edge sends out a ring every 1.4 seconds. Tap the deck and the dark fades in 0.4 seconds; her bubble is its usual dark teal again for line 3.
**The deck at every draw of the lesson.** At lines 2, 7 and 14 (the three draws) the deck itself sends out the same ring, in place of the soft pulse it had. Only the first is darkened: by the second draw the player knows where she speaks and where the deck is, and line 7 talks about the scoreboard, which a dark table would hide.
**How.** `#guideDim` is one fixed sheet over the page (`#06030f` at 72%), above the table and the scoreboard (10, 11, 20) and under the toast (35), the windows (40), the phone's menus (44 to 46), the notices (55), an opened card (60), the title card (65) and cards in flight (68 to 72). It takes no taps. The holes are cut with `clip-path: path()` from where her bubble and whatever she rings stand, read every frame while it is on (`guideSpotFrame()`), so they are right in each layout, while the desk settles and when the page is scrolled. The hole at the thing to tap is as large as that thing with her ring around it. Three cautions in the cutting: the sheet is drawn with the clock and each hole against it, so a hole is a hole by either rule of filling; two holes that would overlap are trimmed to touch (an overlap would be dark again); and nothing is lit through the scoreboard when a scrolled page has carried the bubble under it. A browser that cannot cut such a path gets no sheet at all (`CSS.supports`): her bubble and her ring as they were.
**When it ends.** At the frame after the deck is tapped (nothing is waiting on you any more); when her line changes; when the guide goes (skipped, lost, the game over); and at a tap or a key anywhere but on what is lit. That last one is for good (`GUIDE.lifted`), and the tap still does what it would have done: a hand card tapped in the dark opens as ever, with the lights up behind it.
**Built to be asked for at other lines, and asked for at one.** `GUIDE_SPOT = new Set([2])`. A line number added there gets the same: her bubble and whatever she rings for that step (a hand card, a holding, the Hail Mary's button, End turn). None is added: Michelle asked for the first sentence and the deck, and the rest is offered to her.
**Her own edit, kept.** At 21:42 she took the fountain's link off the table's own bar (the link and its one line of style). It is merged as `hers4`, so a build does not put it back; the welcome keeps its link. (The entry before this one says the welcome's link under 350 points wide is its mark alone "as it is in the game's bar": there is none in the bar now.) `merge_hers.py` refused this edit at first: a line taken out was written as an empty line left behind, which is not what the repo's source had. Fixed, and the dry run gives the repo's source to the character.
**Checked in the browser** (the rig, storage writes blocked). At line 2 in four layouts, by eye and by measure: 375×631 calm (bubble 352 by 97 points, the deck's hole 63 by 85), 375×631 in the layout as it was, sideways (712×325) and the desk (1440×860); the page one screen on the three phones. With a real click at 375×631: on a hand card (the dark lifts, the card opens, and the dark does not come back when the table is drawn again) and then on the deck (two cards drawn, line 3). A key lifts it. "Skip the guide" in the dark: the sheet is gone with the guide. The desk scrolled by 150 points: the holes follow, and the bubble's stops at the scoreboard's lower edge. A run that taps only what the Coach rings, from the opening roll to the goodbye in round 4, with the game's log the planned one line for line (60 of 60): calm phone and desk; in the layout as it was and sideways, as far as line 3. An ordinary game from Start Game: no sheet, no ring of the guide's, the deck's own glow. No errors of the table's (the layout as it was reports one "ResizeObserver loop" notice with or without the sheet).
**Not done.** No real phone: her phone's browser is WebKit, and I have seen the sheet only in Chrome on the Mac. In the layout as it was, sideways and at the desk the words "Deck · 30" stand under the deck and outside its hole, so they are dark. Only line 2 is darkened.
**Files.** `pt3-table.src.html` and the two built tables (5,563 lines). The engine is not touched, and no rule is changed.
