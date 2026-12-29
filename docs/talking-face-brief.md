# In-House Talking Face: Build Brief

Written Nov 26, 2026. Updated Dec 26, 2026 after reading the HAIL_MARY2 code. This file is the current copy; the [original online brief](https://claude.ai/artifact/QN2QryqFcSr9tJeYAM2XbU) does not have the update.

## Where things stand (Dec 26, 2026): read this first

Every vendor on `/hailmary`, and the rig crew, has a talking face and recorded voice of its own. SitePal is not used there any more; its account is inactive and its code is still in place. **Now: `/trade`, one character at a time.**

### /trade

**Connor, Saint GR80 and Marisol are connected** in the lobby and Pitch Bot. All three are recorded, and Marisol is as loud as Connor. GR80's voice is `rilaNxFRrFFjS6Fasb0h` everywhere (Michelle, Dec 27).

- `src/lib/tradeLines.js` has each desk character's voice and lines. His Pitch Bot answers are read from `ADVISER_LINES` in `press/desk.js`.
- `src/lib/talkingFace/deskFace.js` speaks them. An unrecorded Pitch Bot answer uses the live voice, with lips following loudness. An unrecorded lobby greeting is silent. Lobby greetings get echo as they play (`LOBBY_ECHO`; the room is `echo.js`, shared with Eugene); Pitch Bot answers have none. The recordings are dry.
- `characters/connor.js`: `mesh` is his head at the desk (`paintOwnFace` in `CyborgTempleScene.jsx`); `portrait` is the phone picture, `public/thumbnail_connor.png` (`press/DeskFaceTile.jsx`).
- Fields first used here: `mouth.widen` stretches a painted mouth; `mesh.litEyes` makes painted eyes glow; `keepDark` stops a strong tint fading black eyes; `volume` evens out a quiet voice; `brow.until` keeps brow movement off something beside it. Marisol's eyepiece is a 3D piece, so her picture has the plain face under it.
- **LT TV has its own player now** (`src/lib/ltTv/ownShow.js`, used by `TalkShowScene.jsx`). An episode is one sound file with everyone in it plus the timing of every letter, in `public/voice/lt-tv/<episode>/`; lips, cameras and gestures all read their time from the sound. Kip (`characters/kip.js`) and Holly (the same picture and settings as `promos`) have faces. Script expressions are matched to ours in `EXPRESSION_OF`.
- `npm run lt:record -- news-02` records an episode, evens out the voices, and puts it on the guide: nothing to split or upload. Episodes recorded for SitePal show as "Not recorded yet" until they are recorded this way. `?face=sitepal` still uses the old player.
- Connor and GR80 have faces on the LT TV set too (`characters/onSet.js`), and GR80's voice there is `rilaNxFRrFFjS6Fasb0h`. Next, and last: the Live Desk, whose lines are written live and which is silent until then.
- **Virgil** is a flat picture only (`characters/virgil.js`, `public/cameo_kitty.webp`): `cutout` keeps a see-through background, `almondEyes` curves the eyelids, `mouth.jawEnd` keeps his chest still. His 39 lines are read from `press/virgil.js`; record with `--vendor virgil`.
- **The pitch bot's** fixed lines (184, about 26,000 letters for each of its three bodies) can be saved with `--vendor pitchbot1`, `pitchbot2` and `pitchbot3`. Lines with a deal's name or numbers stay live. The files are named by their words, so the browser's network tab can't show whether a deal is a scam.
- Eugene and the pitch bot have mouths of their own and never used SitePal. Eugene's written lines are saved too (`--vendor eugene`, played by `savedVoice` in `recordings.js`), so he only calls ElevenLabs for a line that isn't recorded.

#### The pitch bot's mouths (Dec 27)

She wants all three bodies' mouths animated on `/trade`. **All three are built.** She has seen Body 1 with letter timing and said it looks good; Body 3 is hers to look at, and needs its timing fetched.

- Bodies in the game: `pitch-bot.glb` (v1), `pitchbot4-site.glb` (v2), `pitchbot3.glb` (v3), set up in `src/lib/trade/pitchBotScene.js`. `?pitchbot=v1` picks one. They show in the lobby scene (`CyborgTempleScene.jsx`) and in the game on a phone (`press/PressBotStage.jsx`).
- Every new case has one bot of its own (`PITCHER` in its file), and only that bot is recorded for it. Marlowe & Finch has none, because it is recorded for all three. It wins over `?pitchbot=`. The crypto cases are recorded for all three.
- **Every deal gets a different bot**, never the same one twice in a row, even after a reload. `nextPitcher` in `press/pitchers.js` picks him when a deal ends, and the room swaps the model (`unmountPitchBot`) while the player is at the desk. `?pitchbot=` still pins one.
- **Lip timing** comes from the recordings she already has, so nothing is recorded again: `node scripts/talking-face-record.mjs --timing --vendor pitchbot1` (add `--dry-run` to see how much sound that is). ElevenLabs listens and says when each letter is spoken. It is saved beside each sound as `<name>.json`, so file names still say nothing about a deal. New recordings save it too (`timingFile` in `tradeLines.js`). Michelle runs it.
- **How a mouth gets its shape:** `counselSpeech.js` writes `{ open, wide }` to `mouthShape` in `adviserMouth.js`: from the letters if the line has timing, otherwise from how loud and bright it sounds. `followMouth` in `pitchBotFaceState.js` eases a mouth toward it.
- **The ElevenLabs key** needs Forced Alignment set to Access: API keys, ⋯, Edit, near the bottom of the list.
- **Body 1** (`pitchBotFaceScreen.js`): his face is one picture on his visor, so a copy of it is redrawn with a new mouth. At rest it is her picture, untouched. `MOUTH` has the numbers to adjust. He is live 3D on phones now too, in place of a bar pasted over a still.
- **Body 2 is a monitor-headed robot** (a slim ScifiRobots_11 from Synty's Sidekick tool, Mixamo clips), in the game since Dec 27. Its files are called pitchbot4. The LED-faced robot it replaced is retired: its model, picture and face code (`pitchBotFacePanel`, `FaceArt`, `FaceShapes`) are in git up to commit e9aa75b. It uses the old one's voice and recordings (`--timing --vendor pitchbot2`).
    - `pitchBotMonitor.js` makes the screen dark, lights and blinks the eyes, and draws the mouth. The smile and eyes also follow pressure(). `MOUTH`, `EYES` (her proportions) and `MOODS` have the numbers.
    - `public/models/pitchbot4.glb` is her export. The site loads `pitchbot4-site.glb`, made from it: shoulder pad off, feet planted, left eye put back, talk1 and talk2 joined into `talking`, `Face_Screen` split out. 
    - He bows as every pitch begins, then speaks (`pitchBotBow.js`; how long the first line waits is `bowMs` in `press/pitchers.js`).
- **Body 3** (`pitchBotLips.js`): one white mouth with a dark inside that changes shape, hung where `Viseme_Closed` is, on the curve of her face. Her three mouth plates stay in the model, hidden; take `lips` out of v3 in `pitchBotScene.js` to have them back. `MOUTH` has the numbers to adjust. Her eyes, brows and blink are unchanged.
- Lines with a deal's name or numbers are live and follow the sound. `api/counsel-voice` could ask ElevenLabs for timing with the voice; not tried yet.

To add a character: a straight-on picture of its face (about 1000 px wide, mouth easy to see) in `public/images/`; a file in `src/lib/talkingFace/characters/` (copy the closest one: `carny.js` explains every field, `rugs.js` and `crew.js` have tusks, `tattoos.js` covers one face on two models); an entry in `CHARACTERS` in `vendorFace.js`; and a look at `/dev/talking-face`. Then Michelle records it with `node scripts/talking-face-record.mjs --vendor <id>`; the key is in `.env`, and is never printed. `node --test scripts/talking-face-cues.test.mjs` checks the lines, expressions, captions and Spanish.

Working rules: only this repo (HAIL_MARY2); don't change her models or pictures; she approves lines before recording; R-Lady in a script is spoken "our lady" and shown as RL80.

## Status, Dec 26: the carny goes first

**Michelle chose to start with something scripted: the carny (rides attendant) on `/hailmary`.** This section wins over everything below. COMMS, next section, comes later because its lines are live.

**Built**

- `src/lib/talkingFace/`: `renderer.js` draws the face, `performer.js` decides what it is doing, `cues.mjs` turns ElevenLabs timing into mouth shapes, `characters/carny.js` holds his positions.
- Test page at `/dev/talking-face`, on a local computer only. It shows the flat picture and his real 3D head.
- His art is `public/images/carny_face.webp`, one flat picture. The beard, cap, eyepatch and mic are 3D pieces, so no layers are needed.
- The "mesh" view already fits his `Face2` mesh corner to corner, so on `/hailmary` it needs no crop.

- His 14 greetings are recorded in `public/voice/carny/` by `scripts/talking-face-record.mjs`.
- On for everyone on `/hailmary`, through `src/lib/talkingFace/vendorFace.js`. SitePal now answers that the account is inactive (seen Dec 26), so its faces and voices are gone from the rig crew and `/trade`. `?face=sitepal` shows his old one if the account returns.
- Each greeting has its own expressions, timed to the words, under `acting` in `characters/carny.js`.
- Speaking vendors play recordings from `public/voice/<vendor>/`, the chaplain's sermons included. Talking faces so far: the carny, the chaplain (`characters/chapel.js`, `public/images/preacher_face.webp`), the hologram girl (`characters/promos.js`, `public/images/holoGirl.webp`), the fortune teller (`characters/fortunes.js`, `public/images/fortune_face.webp`), the hot dog seller (`characters/hotdogs.js`, `public/images/hotdogman_face.webp`, on `Vendor_HotDog_Character2.glb`), the troll at Trader Bros (`characters/rugs.js`, `public/images/troll_face.webp`, on `Vendor_Troll.glb`), the snake oil salesman (`characters/tonics.js`, `public/images/snakeoil_salesman_face.webp`) and the tattoo artist (`characters/tattoos.js`, `public/images/tattooArtist_face.webp`; one face for both of her models); the others' lip timing is saved for when theirs are made. The rig foreman (`characters/crew.js`, `public/images/crew_goblin_face.webp`, on `crew_goblin.glb`) says general lines from `src/lib/crewLines.js` while his speech bubble shows the exact report; `say(bubble, tone, kind)` in `hailmary/page.js` picks the kind. His bubbles are English only.
- The chaplain stands still unless he is speaking. His GLB has one merged animation, so `src/lib/vendorClips.js` cuts it into idle, preaching and yelling. A new export with separate clips by those names is used instead automatically.

**Next**

1. Michelle records the other vendors and tests on `/hailmary`, on a computer and a phone.
2. Pick the next vendor. Each needs a bare face picture like `carny_face.webp` and a file in `characters/`.

## Captions on /hailmary

On by default for every vendor with a recording, desktop and phone; the CC button turns them off and the browser remembers.
`src/lib/talkingFace/captions.mjs` splits a line into phrases of 72 letters or fewer and times each from the recording's letter timings, so new recordings need no extra work. "R-Lady" in a script shows as "RL80". `src/components/VendorCaptions.jsx` draws them and holds the button.

Lines play in order and none repeats until all have been heard (`nextUnheard` in `vendorSitePal.js`); the browser remembers, under `hm_vendor_heard_<vendor>`. From the sixth visit the `frequent` lines are spread among the `returning` ones. The chaplain's sermons work the same way.

The hologram girl comments when her prize wheel stops: `PrizeWheelController.jsx` reads the number under the ticker (`numberAt`) and `reactToWheel` in `vendorSitePal.js` picks her line (`promos.lines`). The wheel awards nothing yet, so her lines promise nothing.

Captions follow the site's language (`LanguageProvider`). Spanish is in `src/lib/talkingFace/captions/es.js`, keyed by the English line; every other language, and any line whose English has changed since, shows English. Each Spanish sentence takes the time of the spoken one, so sentence counts must match; the tests check that and list anything untranslated. The voices stay English. To add a language, copy that file and add it to `TRANSLATIONS` in `vendorFace.js`. The Spanish hasn't been read by a native speaker yet.

The phone boardwalk needs all nine `public/models/stalls/stall_*.glb` files; a missing one crashes the page. `scripts/extract-stalls.mjs`, which made them, is not in this copy.

## Later: COMMS on /space-scene

A good second build. Where this section and the original brief below differ, this section wins.

**Why it is easier**

- It has no SitePal today. `src/app/space-scene/CommsPanel.jsx` shows a still picture of whoever is on the channel, so nothing has to be removed and nothing can break.
- The face is a flat picture in a flat panel. There is no 3D head, crop or skin matching.
- Both portraits face forward with a clear, closed mouth line and no beard or mic over it.
- Only one face is on screen at a time.
- Both characters already have ElevenLabs voices in `src/app/api/counsel-voice/route.js`: `GR` for Saint GR80, `JB` for Connor.

**What is different from the original plan**

- Replies are written live by the AI, so COMMS needs the live voice path (milestone 4) and cannot use pre-generated lines. The two hello lines can be pre-generated.
- It does not reduce SitePal use. It proves the face, the voice and the phone behaviour before anything on `/hailmary` changes.

**Starting positions**, read by eye from the pictures, in pixels from the top left. Correct them on screen.

| | Saint GR80 | Connor |
| --- | --- | --- |
| Picture | `public/thumbnail_gr80.png`, 574 x 570 | `public/thumbnail_connor.png`, 580 x 612 |
| Mouth center | 290, 368 | 293, 392 |
| Mouth half width | 46 | 53 |
| Left eye, x and y range | 231-272, 240-270 | 226-258, 248-271 |
| Right eye, x and y range | 325-376, 246-277 | 337-369, 252-276 |

The green grid is painted into both pictures, so keep head movement small or the grid will bend with it.

**COMMS build steps**

1. **Moving face, no voice.** Port the prototype shader into `TalkingFace` and put it in the COMMS screen for both characters, with blinking and a test clip.
    - Check: both faces look right with the mouth held open, and the still picture still shows if WebGL is unavailable.
2. **Voice.** After the reply is written, `src/app/api/space-comms/route.js` asks ElevenLabs for the audio and timing.
    - Check: the lips close on m, b and p, and the text reply still appears if the voice fails.
3. **Controls and phone.** Add a sound on/off button. Stop speech on closing the panel or switching character.
    - Check: sound works on an iPhone after tapping Send.

**Rules for the voice step**

- Make the audio only from the reply the server just wrote. Never accept text to speak from the browser, or anyone could spend the ElevenLabs credits.
- Unlock audio inside the Send tap. The reply arrives seconds later, which is too late for iPhone Safari.
- Say "R-Lady" for RL80 and "Grady" for GR80, as `counsel-voice` does, but leave the on-screen text alone.
- Existing limits already cap use: sign-in required and 10 messages per person per day.
- `ELEVENLABS_API_KEY` is set for the live site in `apphosting.yaml` and locally in `.env` and `.env.local`.

## What the code check found

| Where | How SitePal is used | Notes |
| --- | --- | --- |
| `/hailmary` vendors and rig crew | Ten characters, set up in `src/lib/vendorSitePal.js` | SitePal's picture is cropped onto each 3D head. |
| `/trade` | Embed in `src/app/trade/page.js`, plus `SitePalFeed` and the press floor | The most tangled. Do it last. |
| Liminal Terminal talk show, inside `/trade` | `TalkShowScene.jsx`, through `public/sitepal-portal.html` | Missing from the original brief. Uses facial expressions. |

- **One place feeds the `/hailmary` faces.** `getVendorSitePalSource()` hands the live picture to the 3D heads. Returning the new face's canvas there should let the head models, skin matching and fades stay as they are.
- **Vendor lines are mostly scripted.** Greetings and the chapel sermons are written out with audio names and voice IDs, so they suit milestone 5. Only the chapel's greetings are set to use recordings now. Crew briefings go through live speech.
- **The rides attendant is `carny` in the code.** His 3D head needs face-only art, without the beard, cap or mic.

This is a first survey. It does not replace the full table in step zero before SitePal is removed.

## Goal and scope

Build one reusable talking-face component in the HAIL_MARY2 repo. Start with the rides attendant. SitePal stays live on every other page until that swap works.

This brief is written to be handed to a coding agent working in the repo. Michelle makes the product decisions listed at the end.

**In scope for version 1**

- A 2D layered portrait animated by one fragment shader: mouth, blink, brow, head sway.
- ElevenLabs voices, with mouth shapes driven by ElevenLabs timing data.
- Named expressions (smile, frown, surprised, scowl) set by one call.
- A small API shaped like the SitePal calls the site already uses.

**Out of scope for version 1**

- 3D heads, and SitePal-style head turns in depth.
- The Our Lady character. She is not using SitePal today.
- Live microphone input.

**Done when** the rides attendant speaks an ElevenLabs line on one production page with the SitePal script not loaded, on desktop and on a phone.

## What exists today

A working single-file prototype already does the hard part: [Talking Trader Lip-Sync Test](https://claude.ai/artifact/QVd8FQiQquoxSPJubgjDnX). Its source file, `docs/talking-face-prototype.html`, sits beside this brief and is the starting point for the shader.

**What it does**

- Animates one flat 1176 x 1338 image of the rides attendant in a WebGL fragment shader. No libraries.
- Opens the mouth along the mouth line in the artwork. The lips do most of the moving; the chin and beard follow at about a third of the travel.
- Changes mouth width with the sound: wider on bright sounds, rounder on dark ones.
- Blinks, sways and nods, and holds five expressions: neutral, smile, frown, surprised, scowl.
- Drives the mouth from an audio file (loudness plus spectral brightness) or from the browser's built-in voice (timing estimated from the words).

**Michelle's verdict after testing:** timing is good, and it is a good rough version, not yet as good as SitePal. An early build looked like a marionette because the whole jaw moved; separating lip travel from jaw travel fixed most of that.

**What it does not do yet**

- Feature positions were hand-placed by reading pixel coordinates off the image.
- Mouth shapes come from loudness, so lips do not close on m, b and p.
- The mic is masked out of the warp because the image is flat. Layers remove the need for that.

## Step zero: inventory the SitePal usage

Before writing any new code, list every place the repo uses SitePal. Michelle uses it on the `/trade` page and the `/hailmary` pages. The Dec 26 survey above is the starting point.

Search the repo for these terms. They are search hints recalled from SitePal's API, not a verified list, so trust what the code shows over this list.

- Embed and loader: `sitepal`, `oddcast`, `vhost`, `AC_VHost_Embed`
- Speech: `sayText`, `sayAudio`, `stopSpeech`
- Expressions: `setFacialExpression`
- Callbacks: `vh_sceneLoaded`, `vh_talkStarted`, `vh_talkEnded`, `vh_audioProgress`

Record the result as a table in the first pull request: page, character, calls used, voice or engine IDs, expressions used, and where each line of dialogue comes from (hard-coded, a data file, or generated at runtime).

That table decides the API in the section below and tells Michelle how much dialogue is scripted. Remove nothing at this step.

## Architecture

Seven small pieces, each replaceable on its own. Everything character-specific lives in a config file, so a new trader needs no new code.

| Piece | What it does | Notes |
| --- | --- | --- |
| `TalkingFace` component | Client-only React component. Owns a canvas, the WebGL program and the frame loop. Takes a character ID. | Plain WebGL on its own canvas is enough. Inside an existing R3F scene, use the same shader as a material on a plane. |
| Character config | Layer image paths and the positions of the mouth, eye, brow and head pivot. | One file per character. Format in the next section. |
| Layer compositing | Draws face, then beard, then props, from separate transparent PNGs. | The face layer gets the mouth warp and the mouth interior. The beard layer shifts down by the jaw amount. Props are drawn last with no warp. Head sway applies to all three. |
| Mouth drivers | Each frame, produce two numbers: `open` (0 to 1) and `wide` (-1 round to +1 wide). | Two drivers: a cue timeline built from ElevenLabs timing, and the prototype's loudness driver as a fallback for any other audio. |
| Expression mixer | Blends named presets into mouth curve, brow, squint, and a resting mouth shape. | Ease toward the target at about 9 per second, as in the prototype. |
| Voice route | Server-only route that calls ElevenLabs and returns audio plus timing. | Keeps the API key off the client. |
| Line cache | Pre-generated audio and cue files for scripted lines, served as static files. | Scripted lines then cost nothing per play. |

**Rules for the component**

- Pause the frame loop when the canvas is off screen, and release the WebGL context on unmount. Several faces on one page must not each run flat out.
- Cap device pixel ratio at 2.
- Honour `prefers-reduced-motion`: keep the mouth, drop the idle sway.
- Take all timing from the audio clock, never from wall-clock time, so the mouth cannot drift from the voice.

## Character config

One file per character holds everything the shader needs. The values below are the rides attendant's real numbers from the prototype, in pixels of the 1176 x 1338 source image with the origin at the top left.

```json
{
  "id": "rides-attendant",
  "size": [1176, 1338],
  "layers": { "face": "face.png", "beard": "beard.png", "props": "props.png" },
  "mouth": {
    "center": [552, 833],
    "halfWidth": 100,
    "lipDrop": 40,
    "lipLift": 10,
    "jawDrop": 12,
    "jawBlend": 115,
    "lateralFalloff": [130, 260]
  },
  "eye": { "x": [636, 724], "top": 510, "height": 54, "skinSampleY": 594 },
  "brow": { "centerX": 690, "falloffX": [110, 170], "y": [400, 548], "travel": 14 },
  "smile": { "travel": 16, "bandY": [25, 75], "falloffX": [120, 175] },
  "head": { "center": [590, 680], "radius": [540, 740], "pivot": [590, 1400] },
  "masks": [
    { "shape": "ellipse", "center": [835, 945], "radius": [105, 85], "note": "mic; delete once props are their own layer" }
  ],
  "voice": { "elevenLabsVoiceId": "TODO" }
}
```

**How to read it**

- `mouth.center` is the middle of the mouth line in the art. `lipDrop` and `lipLift` are how far the lower and upper lip travel at full open. `jawDrop` is how far the chin and beard travel; keep it well under `lipDrop` or the marionette look returns.
- `eye` describes the one visible eye. The blink slides skin sampled at `skinSampleY` down over it.
- `brow` is the band that slides up or down. Down covers the top of the eye for a scowl.
- `head.pivot` sits below the image so the head tilts from the neck.

**Expression presets** (shared defaults; a character may override any of them)

| Expression | Mouth curve | Brow | Squint | Resting open | Mouth width |
| --- | --- | --- | --- | --- | --- |
| neutral | 0 | 0 | 0 | 0 | 0 |
| smile | 1 | 0.25 | 0.3 | 0.12 | 0.9 |
| frown | -1 | -0.5 | 0.1 | 0 | -0.2 |
| surprised | 0 | 1 | 0 | 0.45 | -0.9 |
| scowl | -0.45 | -1 | 0.25 | 0 | 0 |

A character with two visible eyes needs a second `eye` entry, so make `eye` and `brow` arrays from the start.

## Voice pipeline

ElevenLabs returns timing for every character of the text along with the audio, and that timing is what turns loudness-driven flapping into real mouth shapes.

**Server route**

- Add a server-only route, for example `POST /api/voice`, taking a character ID and the text.
- It calls ElevenLabs' [speech-with-timing endpoint](https://elevenlabs.io/docs/api-reference/text-to-speech/convert-with-timestamps): `POST /v1/text-to-speech/{voice_id}/with-timestamps`. The response carries the audio plus an `alignment` object with `characters`, `character_start_times_seconds` and `character_end_times_seconds`. Check the current docs for the exact response fields before coding against them.
- The API key stays in a server environment variable. It must never reach the browser.
- Every call spends money, so cap text length, rate-limit the route, and cache results by a hash of voice, settings and text.

**Timing to mouth cues**

Convert the character timings to a list of cues, each `{ t, open, wide }`, then interpolate between cues every frame.

| Letters | Mouth | open | wide |
| --- | --- | --- | --- |
| m, b, p | Lips closed | 0 | 0 |
| f, v | Nearly closed | 0.15 | 0.3 |
| a | Open | 1.0 | 0.2 |
| e, i, y | Wide | 0.6 | 0.9 |
| o, u, w | Round | 0.5 | -0.9 |
| Other consonants | Slightly open | 0.3 | 0 |
| Space, punctuation | Rest | 0 | 0 |

- Smooth between cues over roughly 60 ms, and show each cue about 40 ms before its sound. Mouths lead the voice slightly.
- Letters are an approximation because English spelling is not phonetic. That is fine for stylized faces. If it ever is not, the upgrade is a text-to-phoneme library feeding the same cue list.

**Scripted lines are pre-generated**

- Add a script that reads a manifest of lines per character and writes `public/voice/<character>/<lineId>.mp3` and a matching `.json` of cues.
- Skip any line whose text and voice settings have not changed.
- At runtime, a scripted line loads those two files. No ElevenLabs call happens while a visitor plays.

**Browser audio**

- Browsers block audio until the visitor taps or clicks. Create or resume the audio context on the first interaction, and queue any line requested before that.

## Public API

The component exposes four things, shaped so each existing SitePal call has a one-line replacement.

```ts
type Cue = { t: number; open: number; wide: number };

type SayInput =
  | { lineId: string }                    // pre-generated, scripted line
  | { text: string }                      // live line through the voice route
  | { audioUrl: string; cues?: Cue[] };   // any audio; loudness driver if no cues

type TalkingFaceHandle = {
  say(input: SayInput, opts?: { queue?: boolean }): Promise<void>; // resolves when the line ends
  stop(): void;
  setExpression(
    name: "neutral" | "smile" | "frown" | "surprised" | "scowl",
    opts?: { seconds?: number; amount?: number }
  ): void;
  on(event: "ready" | "speechstart" | "speechend", fn: () => void): () => void; // returns unsubscribe
};
```

- A new `say` interrupts the current line unless `queue` is true.
- `setExpression` with `seconds` returns to neutral afterwards. Expressions hold while the character talks.

**Replacing SitePal calls**

The left column uses the SitePal names as recalled; correct it from the step-zero inventory.

| SitePal today | In-house replacement |
| --- | --- |
| `sayText(...)` | `say({ text })`, or `say({ lineId })` if the line is scripted |
| `sayAudio(...)` | `say({ lineId })` or `say({ audioUrl })` |
| `stopSpeech()` | `stop()` |
| `setFacialExpression(...)` | `setExpression(name, { seconds, amount })` |
| `vh_sceneLoaded` | `on("ready", ...)` |
| `vh_talkStarted`, `vh_talkEnded` | `on("speechstart", ...)`, `on("speechend", ...)` |

If the inventory shows an expression or call that has no row here, add it to this table before building it.

## Rigging page

A development-only page lets Michelle place a new character's features by clicking, so no trader is ever rigged by typing pixel numbers.

- Lives at a dev route such as `/dev/rig`, and is excluded from production builds.
- Loads a character's layers and shows the live face beside the controls.
- Drag handles set the two ends of the mouth line, the eye box, the brow band, and the head pivot.
- Sliders hold the mouth open and preview each expression while placing.
- A copy button outputs the finished config in the format above.

**Done when** Michelle can rig a second trader in under five minutes without editing code.

## Build order

Milestone 2 is done, and 3 is not needed for the carny. Nine milestones, each a small pull request with a check Michelle can see for herself. SitePal code stays in place until the last one.

1. **Inventory.** Complete step zero.
   - Check: the usage table exists and covers `/trade` and `/hailmary`.
2. **Port the prototype.** Build `TalkingFace` with the flat image, the loudness driver and the rides attendant config.
   - Check: side by side with the prototype, the same audio clip looks the same.
3. **Layers.** Switch to separate face, beard and props images.
   - Check: the mic mask is deleted and nothing smears at full mouth open.
4. **Voice route and cue driver.** Add the server route and drive the mouth from ElevenLabs timing.
   - Check: on "Step right up, buy my map", the lips visibly close on the b, m and p sounds.
5. **Pre-generated lines.** Add the generation script and the line cache.
   - Check: a scripted line plays with no request to ElevenLabs in the network tab.
6. **API and first swap.** Finish the public API and replace SitePal for the rides attendant on one page, behind an environment flag.
   - Check: with the flag on and the SitePal script blocked, the page still works.
7. **Rigging page.** Build it and rig a second trader with it.
   - Check: the five-minute test in the rigging section.
8. **Phone pass.** Test iOS Safari and Android Chrome.
   - Check: audio starts after the first tap and the face holds 30 frames per second on a mid-range phone.
9. **Migrate and remove.** Move the remaining characters on `/trade` and `/hailmary`, then delete the SitePal embed.
   - Check: no SitePal request on any page. Michelle cancels the subscription.

**Ground rules for the coding agent**

- Do not modify, re-export or rename art files.
- Do not remove or change SitePal code before milestone 9.
- Keep the shader values in the config, not hard-coded, from milestone 2 onward.
- Work only in HAIL_MARY2.
- Stop and ask when the inventory contradicts this brief.

## Known limits and open decisions

Version 1 will be good for stylized traders and will still trail SitePal in three ways.

- **No head turn in depth.** The head tilts and nods as a flat image. Matching SitePal's turn means projecting the art onto a simple 3D face mesh, a later upgrade per character.
- **Approximate mouth shapes.** Letter-based cues are close, not exact.
- **Subtle expressions on some faces.** An eyepatch and a mustache hide most of what a smile moves. Presets can be pushed further per character.

**Decisions for Michelle**

- [x] Where to start? The carny on `/hailmary`, scripted (Michelle, Dec 26).
- [x] Scripted or live? COMMS is live. `/hailmary` vendors are mostly scripted.
- [x] Where is the rides attendant's face-only art? `public/images/carny_face.webp`.
- [ ] Should the open mouth show teeth in this art style? The prototype does.
- [x] Which ElevenLabs voice belongs to each character? Already in the code for COMMS and the `/hailmary` vendors.
- [ ] Does any page need the SitePal-style head turn? If yes, plan the 3D-mesh upgrade for that character.

## Sources

- [ElevenLabs: Create speech with timing](https://elevenlabs.io/docs/api-reference/text-to-speech/convert-with-timestamps)
- [SitePal: third-party voices require the Platinum plan](https://www.sitepal.com/documentation/voices)
