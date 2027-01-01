// Connor's tour of the /hub ride: what he says, where, and what his face does.
// Recorded by scripts/talking-face-record.mjs (speaker "tour"), in his /trade voice.
//
// Each stop is one take, recorded in a single go so that his tone carries from
// line to line; tourGuide.js then plays one line of it at a time. Changing any
// line records its whole stop again.
//
// `where` is a station's year, or "after:<year>" for the dark stretch that
// follows it, or "board" for the welcome. `at` is seconds after that station's
// lights come up (or go out). `say` may hold [directions] for the voice: they
// never reach the captions. Go easy: one at the start of a stop sets the mood
// for all of it, and several in a line make him lurch from one tone to another.
// His television stays down between lines; `early` brings it up that many seconds
// before he speaks, grinning, to watch.
// `acting` is [the words it starts on, expression]: see EXPRESSIONS in
// talkingFace/performer.js.
import { withoutTags } from "./talkingFace/cues.mjs";

const STOPS = {
  tour_board_01: [
    {
      where: "board", at: 0,
      say: "[warmly] Welcome aboard. I'm Connor. I'll be your guide to five hundred years of [slyly] other people's money. [pause] Keep your hands inside the cart, and on your wallet. [long pause] [wryly] I know I would.",
      acting: [["", "smile"], ["I'll be", "neutral"], ["other people", "grin"], ["Keep your", "neutral"], ["and on your", "surprised"], ["I know", "grin"]],
    },
  ],
  tour_alchemy: [
    {
      where: "ALCHEMY", at: 3,
      say: "[warm and wry] Our first visionary. He says he can turn lead into gold. He can't. [pause] What he can turn is a duke into a monthly retainer.",
      acting: [["", "smile"], ["He can't", "neutral"], ["What he can", "thinking"], ["a monthly", "grin"]],
    },
    {
      where: "ALCHEMY", at: 15.5,
      say: "I told him it was a brilliant idea. I tell everyone that. [pause] Notice the gold never quite arrives. Notice nobody's asked.",
      acting: [["", "smile"], ["Notice the", "neutral"], ["Notice nobody", "grin"]],
    },
    {
      where: "after:ALCHEMY", at: 1.5,
      say: "Next, flowers. Don't laugh. You'd have bought one.",
      acting: [["", "neutral"], ["Don't laugh", "scowl"], ["You'd have", "smile"]],
    },
  ],
  tour_tulip: [
    {
      where: "TULIPMANIA", at: 3,
      say: "[warm and wry] Holland, sixteen thirty-seven. One rare bulb could cost as much as a house on the canal. Not the flower. The bulb. In the ground. Sight unseen.",
      acting: [["", "neutral"], ["One rare", "surprised"], ["Not the", "thinking"], ["Sight", "grin"]],
    },
    {
      where: "TULIPMANIA", at: 18,
      say: "It's beautiful, it's scarce, and your neighbor just doubled his money. I only introduced them.",
      acting: [["", "smile"], ["I only", "surprised"]],
    },
    {
      where: "TULIPMANIA", at: 31,
      say: "Then one morning there was an auction, and nobody bid. That's all a crash is. [pause] Silence, where the bidding used to be.",
      acting: [["", "neutral"], ["nobody bid", "surprised"], ["That's all", "neutral"], ["Silence", "smile"]],
    },
    {
      where: "after:TULIPMANIA", at: 2.5,
      say: "Now, a gold rush. Everyone thinks the gold is in the ground.",
      acting: [["", "neutral"], ["Everyone", "smile"]],
    },
  ],
  tour_gold: [
    {
      where: "GOLD RUSH", at: 2,
      say: "[warm and wry] These two crossed an entire continent to get here. Every morning, they're certain it's today. Nobody works harder than a man who's nearly rich.",
      acting: [["", "neutral"], ["Every morning", "smile"], ["Nobody", "neutral"], ["nearly rich", "smile"]],
    },
    {
      where: "GOLD RUSH", at: 13.5,
      say: "The man who got rich never dug at all. He bought every pan he could find, for twenty cents. Then he ran through San Francisco shouting, 'Gold!' [pause] After that, they were fifteen dollars.",
      acting: [["", "neutral"], ["He bought", "thinking"], ["shouting", "surprised"], ["After that", "grin"]],
    },
    {
      where: "after:GOLD RUSH", at: 1.5,
      say: "Today, he'd have a podcast.",
      acting: [["", "smile"]],
    },
  ],
  tour_oil: [
    {
      where: "OIL FIELD", at: 3,
      say: "[softly, conspiratorial] Hush. This is my favorite part. He's mortgaged the house, the horse, and a cousin.",
      acting: [["", "surprised"], ["This is", "smile"], ["a cousin", "grin"]],
    },
    {
      where: "OIL FIELD", at: 10,
      say: "Everyone told him to stop. Everyone but me.",
      acting: [["", "neutral"], ["Everyone but", "grin"]],
    },
    {
      where: "OIL FIELD", at: 28,
      say: "[warm and wry] There. You see? Sometimes it works. People never forgive me for that. If it never worked, you'd all have gone home.",
      acting: [["", "grin"], ["People never", "neutral"], ["you'd all", "smile"]],
    },
    {
      where: "OIL FIELD", at: 44,
      say: "One man strikes oil, and ten thousand buy drills. He isn't the exception. [pause] He's the advertisement.",
      acting: [["", "neutral"], ["He's the", "grin"]],
    },
    {
      where: "after:OIL FIELD", at: 1.5,
      say: "Now, a building full of sensible men in very good suits.",
      acting: [["", "neutral"], ["in very", "smile"]],
    },
  ],
  tour_1929: [
    {
      where: "CRASH OF 1929", at: 3,
      say: "[warm and wry] October, nineteen twenty-nine. A famous professor has just announced that stock prices will stay up here for good.",
      acting: [["", "neutral"], ["for good", "surprised"]],
    },
    {
      where: "CRASH OF 1929", at: 31.5, early: 6, // up in time to enjoy the end of the crash
      say: "Top to bottom, the market lost nearly ninety percent. It took twenty-five years to climb back. [pause] I sent tulips.",
      acting: [["", "neutral"], ["I sent", "grin"]],
    },
    {
      where: "CRASH OF 1929", at: 41.5,
      say: "Do you know what I whispered to them? Everyone else is in. Four words. It's never once failed.",
      acting: [["", "neutral"], ["Everyone else", "smile"], ["Four words", "grin"]],
    },
  ],
  tour_housing: [
    {
      where: "HOUSING CRISIS", at: 1.5,
      say: "[warm and wry] Ah, the suburbs. No income? No job? No assets? Congratulations. Pick a color for the shutters.",
      acting: [["", "smile"], ["No income", "surprised"], ["Congratulations", "grin"]],
    },
    {
      where: "HOUSING CRISIS", at: 11,
      say: "Look at that handshake. Everyone in it believes every word. That's what makes it art.",
      acting: [["", "smile"], ["Everyone", "neutral"], ["That's what", "smile"]],
    },
    {
      where: "HOUSING CRISIS", at: 30,
      say: "They sold the house to a man who couldn't afford it, the loan to a bank that didn't read it, and the bill to you. [pause] You were very generous.",
      acting: [["", "neutral"], ["and the bill", "surprised"], ["You were", "grin"]],
    },
    {
      where: "after:HOUSING CRISIS", at: 2,
      say: "Last stop. They tell me this one is different.",
      acting: [["", "neutral"], ["They tell", "thinking"]],
    },
  ],
  tour_crypto: [
    {
      where: "CRYPTO", at: 3,
      say: "[warm and wry] No bankers. No suits. Nobody in charge at all. [pause] I wept.",
      acting: [["", "surprised"], ["I wept", "smile"]],
    },
    {
      where: "CRYPTO", at: 12.5,
      say: "The money is magic, the experts are cartoons, and everybody's early.",
      acting: [["", "grin"]],
    },
    {
      where: "CRYPTO", at: 24.3,
      say: "There goes the founder. Lovely car.",
      acting: [["", "neutral"], ["Lovely", "smile"]],
    },
    {
      where: "CRYPTO", at: 28.8,
      say: "Wait for it. One coin. That's all it ever takes.",
      acting: [["", "surprised"], ["One coin", "smile"]],
    },
    {
      where: "CRYPTO", at: 36.5,
      say: "You'll have noticed the dog. His owner's inside. He said he'd be out at the top.",
      acting: [["", "neutral"], ["He said", "thinking"], ["at the top", "smile"]],
    },
  ],
  tour_goodbye: [
    {
      where: "after:CRYPTO", at: 2.5,
      say: "[warm and wry] And that's the tour. Five hundred years, and only the costumes change. [pause] Everyone asks me how to spot the next one. You won't. It will feel like common sense, and all your friends will be in it. [pause] Mind the step. I'll be seeing you.",
      acting: [["", "smile"], ["Five hundred", "neutral"], ["Everyone asks", "thinking"], ["You won't", "grin"], ["It will feel", "neutral"], ["and all your", "smile"], ["Mind the", "neutral"], ["I'll be", "grin"]],
    },
  ],
};

// The tour is over once this station has gone dark and he has said goodbye.
export const LAST_STOP = "CRYPTO";

export const TOUR_LINES = Object.entries(STOPS).flatMap(([take, lines]) =>
  lines.map((line, i) => ({ ...line, id: `${take}:${i}`, take, text: withoutTags(line.say) })));

// What the recording script records.
export const TOUR_TAKES = Object.entries(STOPS).map(([audio, lines]) => {
  const say = lines.map((line) => line.say).join("\n\n");
  return { audio, say, text: withoutTags(say) };
});
