// What the /trade desk says in its own recorded voices. scripts/talking-face-record.mjs reads this.
// A line plays from its recording only while the words still match; change one and record again.

import { ADVISER_LINES, countWord, DESK, PITCHER_ASIDE, PITCH_OPENING } from "../game/terminal-traders/press/desk.js";
import { ARCHETYPES, CLAIMS_PLAYED, TEST_CASES } from "../game/terminal-traders/press/instanceDeal.js";
import { SEATS } from "../game/terminal-traders/press/questions.js";
import {
  AFTER_ANSWER, AFTER_ANSWER_LAST, briefing, BRIEFING, NEXT_MOVE, NEXT_MOVE_SPENT, SHAPE_TIP, VIRGIL,
} from "../game/terminal-traders/press/virgil.js";
import { speechify } from "./trade/speechify.js";

// Eugene's opening greeting — a literal "hello" that fires his waving
// animation, so the wave stays tied to the words. One is picked at random the
// FIRST time he's clicked outside the game; after that he moves on to the
// reflective follow-up lines below. ADD MORE WAVE LINES HERE.
export const EUGENE_WAVE_GREETINGS = [
  'Hello!',
  'Hiiiiii!',
];

// Eugene's follow-up lobby/discovery greetings — one is picked at random on
// every greeting AFTER his opening wave, and spoken via his ElevenLabs voice.
// ADD MORE LINES HERE — keep them in his voice (mythic, a little wry). They're
// run through speechify() before TTS, so emoji/shorthand are fine. An entry may
// be a plain string, OR { text, spoken } when the voice needs a pronunciation
// override on a word speechify() can't disambiguate.
export const EUGENE_LOBBY_GREETINGS = [
  'Every story wants to be a myth. The rare ones earn it.',
  // "read" here is present tense (/riːd/); the voice defaults to past-tense
  // "red", so respell it in the spoken form only — the same trick as hi→high.
  {
    text: 'I read the story a token tells about itself — and the ones it tries not to.',
    spoken: 'I reed the story a token tells about itself — and the ones it tries not to.',
  },
  'Narrative is a kind of collateral. I check whether it is backed by anything.',
  'Every rug wears a story. I look for the seams.',
];

// Cases with a client of their own, whose name never changes, so every line of theirs can be recorded.
// A draft isn't listed: its words may still change, and recording costs money.
const CASES = Object.entries(TEST_CASES).filter(([, kase]) => !kase.DRAFT);

// The Pitch Bot answers live in desk.js, so there is one copy of them.
const pitchLines = (seat) => [
  ...["found", "partial", "nothing", "shallow"].map((kind) => ({
    audio: `${seat}_pitch_${kind}`, text: ADVISER_LINES[seat][kind],
  })),
  ...CASES.flatMap(([id, { SLOTS }]) => SLOTS.filter((slot) => slot.desk && slot.lane === DESK[seat].lane)
    .map((slot) => ({ audio: `${seat}_${id}_${slot.id}`, text: slot.desk }))),
];

// Eugene has a mouth of his own (playUnicornBeat.js), so only his voice is saved, to spare a call to
// ElevenLabs each time. It is saved as he says it, not as it is written: see speechify.js.
// A line added or changed later uses his live voice until it is recorded.
const eugeneSays = (name, line, i) => ({
  audio: `eugene_${name}_0${i + 1}`, text: speechify(typeof line === "string" ? line : line.spoken ?? line.text),
});

const numbered = (name, lines) => lines.map((text, i) => ({ audio: `${name}_${String(i + 1).padStart(2, "0")}`, text }));

// Everything the pitch bot says that is the same in every deal. A line with a deal's name or numbers
// in it is a function there, and stays with the live voice.
// The files are named by their words alone, so nobody can tell a good deal from a bad one by
// watching which file loads, and changing one line never disturbs the others.
const fileName = (text) => {
  let hash = 5381;
  for (const letter of text) hash = (Math.imul(hash, 33) ^ letter.codePointAt(0)) >>> 0;
  return `bot_${hash.toString(36)}`;
};
const pitchBotLines = (id) => {
  // A case with a bot of its own is recorded for that bot only. One without is recorded for all three.
  const cases = CASES.map(([, kase]) => kase).filter(({ PITCHER }) => !PITCHER || PITCHER === id);
  const said = [...PITCH_OPENING.map((parts) => parts[1]()), ...Object.values(PITCHER_ASIDE).flat()];
  for (const { OPENING, CLIENT } of cases) said.push(...OPENING({ ...CLIENT, count: countWord(CLAIMS_PLAYED) }));
  for (const { SLOTS, CLIENT } of [...Object.values(ARCHETYPES), ...cases]) {
    const say = (line) => (CLIENT && typeof line === "function" ? line(CLIENT) : line);
    for (const { lead, fact, spin, ...answers } of SLOTS) {
      said.push(...[lead, fact, spin].map(say));
      for (const { generic, sharp } of [answers, answers.rug ?? {}, answers.legit ?? {}]) said.push(generic?.line, sharp?.line);
    }
  }
  return [...new Set(said)].filter((text) => typeof text === "string").map((text) => ({ audio: fileName(text), text }));
};
// One of its three bodies: `id` is its name in press/pitchers, `code` is its name in api/counsel-voice, and these are its settings there.
const pitchBot = (id, code, voice, style) => ({
  code, timingFile: true, voice: { voice }, lines: pitchBotLines(id), greetings: { lobby: [] },
  settings: { stability: 0.6, similarity_boost: 0.75, style, use_speaker_boost: true },
});

export const TRADE_SPEAKERS = {
  connor: {
    voice: DESK[SEATS.CONNOR].sitepal.voice,
    // The same as his live voice in api/counsel-voice, so both sound like him.
    settings: { stability: 0.4, similarity_boost: 0.75, style: 0.55, use_speaker_boost: true },
    lines: pitchLines(SEATS.CONNOR),
    // Said when he is clicked in the lobby. He says nothing there until they are recorded.
    greetings: {
      lobby: [
        { audio: "connor_lobby_01", text: "Welcome to the Liminal Terminal. The others will tell you what is true. I will tell you what it costs." },
        { audio: "connor_lobby_02", text: "New wallet. No history. Of course you found me first." },
        { audio: "connor_lobby_03", text: "Let me guess. You want a number. Everybody wants a number." },
        { audio: "connor_lobby_04", text: "Burner. Fine. Sit down. I've been wrong once." },
      ],
    },
  },
  gr80: {
    voice: DESK[SEATS.GR80].sitepal.voice,
    // Recorded the way LT TV records him, so he is the same man in both places. Without the
    // direction he loses his accent. See CAST in scripts/lt-tv-format.mjs.
    model: "eleven_v3",
    accent: "[soft Irish accent]",
    lines: pitchLines(SEATS.GR80),
    greetings: {
      lobby: [
        { audio: "gr80_lobby_01", text: "Peace, traveler. Before you trust a name, ask who keeps its record." },
        { audio: "gr80_lobby_02", text: "Log. Visitor at station one. Welcome, seeker." },
        { audio: "gr80_lobby_03", text: "You may look. Everything here is recorded. Nothing here is judged." },
        { audio: "gr80_lobby_04", text: "I keep the logs. The candles, the prayers, the losses. Especially the losses." },
      ],
    },
  },
  marisol: {
    voice: DESK[SEATS.MARISOL].sitepal.voice,
    settings: { stability: 0.7, similarity_boost: 0.7, style: 0.25, use_speaker_boost: true },
    lines: pitchLines(SEATS.MARISOL),
    greetings: {
      lobby: [
        { audio: "marisol_lobby_01", text: "The chain doesn't lie. Read the receipts." },
        { audio: "marisol_lobby_02", text: "I already ran your wallet. For what it's worth, it's clean. Mostly." },
        { audio: "marisol_lobby_03", text: "Indexer's behind again. Last sync, fourteen twenty-one. Don't quote me on anything after that." },
        { audio: "marisol_lobby_04", text: "Everyone here has a theory. I have receipts. Sit down." },
        { audio: "marisol_lobby_05", text: "I trace, I timestamp, I screenshot. That's the whole job." },
      ],
    },
  },
  eugene: {
    noTiming: true, // his mouth follows the loudness
    voice: { voice: "D11AWvkESE7DJwqIVi7L" }, // also in apphosting.yaml and api/counsel-voice
    settings: { stability: 0.35, similarity_boost: 0.75, style: 0.5, use_speaker_boost: true }, // as in api/trade/unicorn-voice
    lines: pitchLines(SEATS.EUGENE).map((line) => ({ ...line, text: speechify(line.text) })),
    greetings: {
      lobby: [
        ...EUGENE_WAVE_GREETINGS.map((line, i) => eugeneSays("wave", line, i)),
        ...EUGENE_LOBBY_GREETINGS.map((line, i) => eugeneSays("lobby", line, i)),
      ],
    },
  },
  virgil: {
    code: VIRGIL.voice,
    voice: VIRGIL.sitepal.voice,
    settings: { stability: 0.7, similarity_boost: 0.75, style: 0.3, use_speaker_boost: true },
    lines: [
      // Number 06 was a rule that is gone. The others keep their numbers, so their recordings still fit.
      ...BRIEFING.map((text, i) => ({ audio: `virgil_rules_0${i < 5 ? i + 1 : i + 2}`, text })),
      ...Object.entries(SHAPE_TIP).flatMap(([shape, tips]) => numbered(`virgil_tip_${shape.toLowerCase()}`, tips)),
      ...numbered("virgil_next", [...NEXT_MOVE, ...NEXT_MOVE_SPENT]),
      ...numbered("virgil_after", [...AFTER_ANSWER, ...AFTER_ANSWER_LAST]),
      ...CASES.flatMap(([id, { SLOTS, CLIENT }]) => [
        ...numbered(`virgil_rules_${id}`, briefing(CLIENT.pitching).filter((line) => !BRIEFING.includes(line))),
        ...SLOTS.map((slot) => ({ audio: `virgil_tip_${id}_${slot.id}`, text: slot.tip })),
      ]),
    ],
    greetings: { lobby: [] },
  },
  pitchbot1: pitchBot("v1", "PB", "iCVkdoGNYLTCRiLXC3Iu", 0.45),
  pitchbot2: pitchBot("v2", "PB2", "eNTStk21PJptqo0CKZTG", 0.6),
  pitchbot3: pitchBot("v3", "PB3", "VYtAZPRhkK9OruILpVBz", 0.45),
};
