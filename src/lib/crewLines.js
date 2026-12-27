// What the rig foreman says on /hailmary (RigCrew.jsx). The speech bubble shows the exact report,
// numbers included; these are the general lines his voice says over it, so they can be recorded.
// Each kind plays in order. Record with: node scripts/talking-face-record.mjs --vendor crew
// The page picks the kinds: `say(bubble, tone, kind)` in src/app/hailmary/page.js.

const SCRIPT = {
  // [what he says, his expression]
  opener: [
    ["Hey, boss.", "smile"],
    ["Boss! Didn't see you there.", "surprised"],
    ["There you are, boss.", "smile"],
    ["Boss. Got the numbers right here.", "neutral"],
    ["Boss, good timing.", "smile"],
    ["Morning, boss. Well, whatever it is out here.", "smile"],
  ],
  closer: [
    ["That's the lot, boss.", "smile"],
    ["That's all I've got. Back to it.", "neutral"],
    ["Nothing else to report, boss.", "neutral"],
    ["Rig's yours, boss.", "smile"],
  ],

  // Someone else's rig, or signed out.
  rudeOpener: [
    ["Who're you?", "scowl"],
    ["You lost, pal?", "scowl"],
    ["This ain't your rig.", "scowl"],
    ["Boss ain't here. And you ain't the boss.", "scowl"],
  ],
  rude: [
    ["Company business. Move along.", "scowl"],
    ["Nothing to see here. Go on.", "scowl"],
    ["Tour's over, friend.", "scowl"],
    ["We don't take questions from tourists.", "scowl"],
    ["Sign the book at the office if you want numbers.", "scowl"],
  ],
  rudeCloser: [
    ["Get off my platform.", "scowl"],
    ["Don't touch nothin'.", "scowl"],
    ["Go on, git.", "scowl"],
    ["Mind the pump on your way out.", "smile"],
  ],

  // The report.
  away: [
    ["You've been gone a while, boss. We kept the lights on.", "neutral"],
    ["Boss is back. Everybody look busy.", "surprised"],
  ],
  cores: [
    ["Brought up some core while you were out.", "smile"],
    ["Drill's been busy, boss. Fresh core on the rack.", "smile"],
  ],
  kept: [
    ["We kept the good stuff. It's in the tank.", "smile"],
    ["Kept what was worth keepin', boss. You're welcome.", "smile"],
  ],
  cased: [
    ["Had to case through a bad patch. Nobody got cooked.", "neutral"],
    ["Put some steel down the hole. Better safe than crispy.", "smile"],
  ],
  open: [
    ["Passed on some wet rock. It's still sittin' there, boss.", "neutral"],
    ["We let some oil go by. Nobody's grabbed it yet.", "frown"],
  ],
  taken: [
    ["Somebody grabbed what we passed on. Vultures.", "scowl"],
    ["The neighbours helped themselves to our leftovers.", "scowl"],
  ],
  dry: [
    ["Came up dry in spots. It happens.", "frown"],
    ["Got some dust, too. Real nice dust.", "neutral"],
  ],
  hell: [
    ["We hit hell, boss. Sealed it. Don't ask what was talkin' down there.", "surprised"],
    ["Went a little too deep. Hell says hello.", "scowl"],
  ],
  raided: [
    ["Neighbours have been in our old pockets again.", "scowl"],
    ["Somebody's been drinkin' out of our old holes, boss.", "scowl"],
  ],
  visited: [
    ["Helped ourselves to a little oil next door. Your orders, boss.", "smile"],
    ["We went visitin' next door. Came back heavier.", "smile"],
  ],
  tableWet: [
    ["There's a core on the table, and it's wet. Your call, boss.", "surprised"],
    ["Got one on the table, boss. She's got oil in her.", "smile"],
  ],
  tableDry: [
    ["There's one on the table. Dry as a sermon.", "frown"],
    ["Core's on the table. Nothin' in it but rock.", "frown"],
  ],
  keepIt: [
    ["Your orders say keep it. So we keep it, unless you holler.", "neutral"],
    ["We're keepin' that one, unless you say different.", "smile"],
  ],
  passIt: [
    ["Your orders say pass. Last chance to argue.", "neutral"],
    ["We're passin' on that one, unless you holler.", "neutral"],
  ],
  tableClear: [
    ["Nothin' on the table right now.", "neutral"],
    ["Table's clear, boss.", "neutral"],
  ],
  hot: [["Hot zone right under the bit, boss. Hell, or the big one.", "surprised"]],
  warm: [["Somethin's hot down there, boss. Could be hell. Could be the big one. Could be next door.", "surprised"]],
  casingArmed: [["Casing's armed. We drill through it sealed, whatever it is.", "neutral"]],
  casingAsk: [["Say the word and we case it. Lose the layer, whatever it is. Or we ride it.", "scowl"]],
  charges: [
    ["We ain't out of charges yet.", "smile"],
    ["Still somethin' in the charge box, boss.", "smile"],
  ],
  noCharges: [
    ["We're out of charges, boss.", "frown"],
    ["Charge box is empty.", "frown"],
  ],
  news: [
    ["There's been some news round the field.", "neutral"],
    ["Somebody's been makin' noise out there, boss.", "neutral"],
  ],
  mail: [
    ["You've got mail, boss.", "smile"],
    ["Somebody left you a message. I didn't read it. Much.", "smile"],
  ],
  quiet: [
    ["Nothin' new since your last visit.", "neutral"],
    ["All quiet out here, boss. I don't trust it.", "scowl"],
  ],

  // Only while the older drilling rules are on.
  running: [["Rig's holdin' steady.", "smile"]],
  idle: [["Rig's sittin' idle, boss.", "frown"]],
  trouble: [["Rig's got trouble, boss.", "surprised"]],
  strike: [["We struck oil while you were out, boss!", "surprised"]],
  tankHigh: [["Tank's fillin' up nice.", "smile"]],
  tankLow: [["Tank's got plenty of room in it.", "neutral"]],
  tankEmpty: [["Tank's bone dry.", "frown"]],
};

const nameOf = (kind, i) => `crew_${kind.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)}_${String(i + 1).padStart(2, "0")}`;

// kind → [{ audio, text }]
export const CREW_LINES = Object.fromEntries(
  Object.entries(SCRIPT).map(([kind, lines]) => [kind, lines.map(([text], i) => ({ audio: nameOf(kind, i), text }))]),
);
export const CREW_ACTING = Object.fromEntries(
  Object.entries(SCRIPT).flatMap(([kind, lines]) => lines.map(([, mood], i) => [nameOf(kind, i), [["", mood]]])),
);
