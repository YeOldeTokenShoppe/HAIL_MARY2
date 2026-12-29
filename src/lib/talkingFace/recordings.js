// The lines saved by scripts/talking-face-record.mjs.

export async function loadRecordings(character) {
  const response = await fetch(`/voice/${character}/index.json`, { cache: "no-cache" });
  return response.ok ? response.json() : {};
}

// Null if the line isn't recorded, or its words have changed since.
export function recordingOf(recordings, character, { audio, text }) {
  const saved = recordings[audio];
  if (saved?.text !== text) return null;
  const said = saved.characters.join(""); // "Grady" where the line has "GR80"
  return {
    url: `/voice/${character.id}/${audio}.mp3?v=${saved.take}`,
    alignment: {
      characters: saved.characters,
      character_start_times_seconds: saved.starts,
      character_end_times_seconds: saved.ends,
    },
    expressions: (character.acting?.[audio] ?? []).map(([words, name]) => ({
      name,
      t: saved.starts[said.indexOf(words)] ?? Infinity,
    })),
  };
}

// A saved line for a character whose mouth is not drawn by this folder, or null.
// `alignment` is null if its timing isn't saved. The timing has a file of its own beside the sound,
// because the pitch bots have so many lines that keeping it in index.json would slow the first one.
const indexes = {};
export async function savedLine(character, text) {
  try {
    const saved = await (indexes[character] ??= loadRecordings(character));
    const found = Object.entries(saved).find(([, line]) => line.text === text);
    if (!found) return null;
    const [name, { take, timed }] = found;
    const file = `/voice/${character}/${name}`;
    const timing = timed === take ? fetch(`${file}.json?v=${take}`).then((r) => (r.ok ? r.json() : null)).catch(() => null) : null;
    const response = await fetch(`${file}.mp3?v=${take}`);
    if (!response.ok) return null;
    const bytes = await response.arrayBuffer();
    const letters = await timing;
    return {
      bytes,
      alignment: letters && {
        characters: letters.characters,
        character_start_times_seconds: letters.starts,
        character_end_times_seconds: letters.ends,
      },
    };
  } catch {
    delete indexes[character]; // Try again next time.
    return null;
  }
}

// Is this line saved, with these exact words?
export async function isRecorded(character, text) {
  const saved = await (indexes[character] ??= loadRecordings(character)).catch(() => ({}));
  return Object.values(saved).some((line) => line.text === text);
}

// Just the sound.
export const savedVoice = async (character, text) => (await savedLine(character, text))?.bytes ?? null;
