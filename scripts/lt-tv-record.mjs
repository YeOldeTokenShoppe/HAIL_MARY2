#!/usr/bin/env node
// Records an episode and puts it on the guide, in one go:
//   npm run lt:record -- news-02
//   npm run lt:record -- news-02 --dry-run     what it would send to ElevenLabs; costs nothing

import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";

// Settings such as LT_TV_LINE_GAP. The first file to name one wins, as on the site.
for (const file of [".env.local", ".env"]) if (existsSync(file)) process.loadEnvFile(file);

const [id, ...options] = process.argv.slice(2);
const record = `content/lt-tv/episodes/${id}.json`;
if (!id || !existsSync(record)) {
  console.error(id ? `There is no ${record}. Write the script first.` : "Usage: npm run lt:record -- <episode id>");
  process.exit(2);
}
const run = (...args) => {
  const { status } = spawnSync(process.execPath, args, { stdio: "inherit" });
  if (status !== 0) process.exit(status ?? 1);
};
run("scripts/lt-tv-audio.mjs", record, ...options);
if (!options.includes("--dry-run")) {
  run("scripts/lt-tv-slate-record.mjs", id);
  run("scripts/lt-tv-check.mjs", id);
}
