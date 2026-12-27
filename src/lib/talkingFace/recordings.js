// The lines saved by scripts/talking-face-record.mjs.

export async function loadRecordings(character) {
  const response = await fetch(`/voice/${character}/index.json`, { cache: "no-cache" });
  return response.ok ? response.json() : {};
}

// Null if the line isn't recorded, or its words have changed since.
export function recordingOf(recordings, character, { audio, text }) {
  const saved = recordings[audio];
  if (saved?.text !== text) return null;
  return {
    url: `/voice/${character.id}/${audio}.mp3?v=${saved.take}`,
    alignment: {
      characters: saved.characters,
      character_start_times_seconds: saved.starts,
      character_end_times_seconds: saved.ends,
    },
    expressions: (character.acting?.[audio] ?? []).map(([words, name]) => ({
      name,
      t: saved.starts[text.indexOf(words)] ?? Infinity,
    })),
  };
}
