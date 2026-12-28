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

// The saved sound of a line, for a character whose mouth is not drawn by this folder, or null.
const indexes = {};
export async function savedVoice(character, text) {
  try {
    const saved = await (indexes[character] ??= loadRecordings(character));
    const found = Object.entries(saved).find(([, line]) => line.text === text);
    if (!found) return null;
    const response = await fetch(`/voice/${character}/${found[0]}.mp3?v=${found[1].take}`);
    return response.ok ? await response.arrayBuffer() : null;
  } catch {
    delete indexes[character]; // Try again next time.
    return null;
  }
}
