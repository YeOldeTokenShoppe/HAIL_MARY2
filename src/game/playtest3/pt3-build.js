#!/usr/bin/env node
// Builds the Playtest 3 table (single file) — one money in $M, first to $1 billion — from:
//   pt3-sim.js                      the engine; its DESIGNS import is replaced by the set
//   src/game/rcana/set/designs.js   the one source of truth for what every card does
//   src/game/rcana/set/faces.js     + the art registry (via cardFace.js): the printed faces
//   src/game/rcana/set/trinity.js   the Traders' three numbers (inlined beside the designs)
//   pt3-net.js                      online play: what the server and the table share (inlined after the engine, as PT3NET)
// and writes pt3-table.html beside this file plus public/playtest3/table.html.
//
//   npm run pt3:build
//   npm run pt3:build -- --old-frame   keep the painted frame even where a face3.webp exists
//   npm run pt3:build -- --metal gold     the enlarged card's metal (default mirror, which shimmers on tilt)
//
// A card whose code-drawn face has been rendered (npm run rcana:faces -- --frame 3
// writes face3.webp beside face.webp) is shown in that frame; the rest keep the old one.
//
// Re-run after editing the engine, the table source, designs.js, faces.js, an art
// file, or after rendering faces (npm run rcana:faces). rcana-lint warns when stale.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defaultCardMetal } from '../rcana/cardMetal.js';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..', '..');

// Designs: the module source with its `export`s stripped, so the table's inline
// script gets the exact same literal the Node engine imports.
const designs = readFileSync(join(root, 'src/game/rcana/set/designs.js'), 'utf8').replace(/^export /gm, '').trim();

// Engine: drop the shebang and the CLI tail, un-export, and inline the designs where
// the engine imports them.
let engine = readFileSync(join(here, 'pt3-sim.js'), 'utf8');
engine = engine.slice(0, engine.indexOf('// ── CLI ──'));
engine = engine.replace(/^#!.*\n/, '').replace(/^export /gm, '');
const importLine = /^import \{ DESIGNS, titleOf(?:, ASSET_RISK)? \} from '\.\.\/rcana\/set\/designs\.js';\n/m; // ASSET_RISK too since 2026-12-18 (Eugene's Spectacle): the whole file is inlined, so it is there
if (!importLine.test(engine)) throw new Error('pt3-sim.js no longer imports DESIGNS from the set; update pt3-build.js');
engine = engine.replace(importLine, () => designs + '\n');
// The trinity is a second import; inline it the same way.
const trinity = readFileSync(join(root, 'src/game/rcana/set/trinity.js'), 'utf8').replace(/^export /gm, '').trim();
const trinityLine = /^import \{[^}]*\} from '\.\.\/rcana\/set\/trinity\.js';\n/m; // whatever names the engine takes from it
if (!trinityLine.test(engine)) throw new Error('pt3-sim.js no longer imports TRINITY from the set; update pt3-build.js');
engine = engine.replace(trinityLine, () => trinity + '\n');

// Faces: resolved through the real modules so the mapping cannot drift.
const { RCANA_SET, RCANA_ART, TYPE_CLASS } = await import(join(root, 'src/game/rcana/cardFace.js'));
const { DESIGNS: cardDesigns } = await import(join(root, 'src/game/rcana/set/designs.js'));
const { getEventSubtype } = await import(join(root, 'src/game/rcana/eventTemplate.js'));
const { RETYPE } = await import(join(root, 'src/game/rcana/set/trinity.js')); // Playtest 3's own types for three former Locations (2026-12-03)
const eventSubtypes = Object.fromEntries(cardDesigns.map((c) => [c.key, getEventSubtype({ ...c, ...(RETYPE[c.key] || {}) })]).filter(([, subtype]) => subtype));
const oldFrame = process.argv.includes('--old-frame');
// --metal gold|mirror|rainbow: the metal the enlarged, live card wears (match what the faces were rendered with).
const metalAt = process.argv.indexOf('--metal');
const RCANA3_METALS = ['flat', 'gold', 'mirror', 'rainbow', 'pearl'];
// --metal pins every card; otherwise each card's own metalFrame (rainbow on the Lowrider, the Fire Horse…), mirror where it names none.
const pinnedMetal = metalAt >= 0 && RCANA3_METALS.includes(process.argv[metalAt + 1]) ? process.argv[metalAt + 1] : null;
const faces = {};
for (const c of RCANA_SET) {
  const art = RCANA_ART[c.id] || {};
  const face3Path = `/TCG/rcana/${c.id}/face3.webp`;
  const frame3 = !oldFrame && existsSync(join(root, 'public', face3Path));
  const facePath = frame3 ? face3Path : `/TCG/rcana/${c.id}/face.webp`;
  const subject = (art.layers || []).find((l) => l.id === 'subject')?.src || null;
  faces[c.designKey] = {
    id: c.id,
    name: c.name,
    gloss: c.gloss ?? null,
    number: c.number,
    rarity: c.rarity,
    face: existsSync(join(root, 'public', facePath)) ? facePath : null,
    frame: frame3 ? 3 : 1,
    metal: frame3 ? pinnedMetal || defaultCardMetal({ id: c.id, metalFrame: art.metalFrame }, 'mirror') : null,   // only rainbow crosses frames (RCANA3_CARD_METALS)
    art: subject,
  };
}
// The printed class per engine type, so the table groups and labels cards the
// way the cards themselves do; the engine keeps playing by type.
const facesSrc = `const FACES = ${JSON.stringify(faces, null, 2)};\nconst TYPE_CLASS = ${JSON.stringify(TYPE_CLASS)};\nconst EVENT_SUBTYPES = ${JSON.stringify(eventSubtypes)};`;

// ONLINE PLAY (2026-12-17): pt3-net.js, the part the server and the table share, goes in after the engine as one object, PT3NET,
// so none of its names can meet the table's. Its one import (byKey, from the engine) is already in scope here.
let net = readFileSync(join(here, 'pt3-net.js'), 'utf8');
const netImport = /^import \{ byKey \} from '\.\/pt3-sim\.js';\n/m;
if (!netImport.test(net)) throw new Error('pt3-net.js no longer imports byKey from the engine; update pt3-build.js');
const netNames = [...net.matchAll(/^export (?:async )?(?:function|const|class) ([A-Za-z0-9_]+)/gm)].map((m) => m[1]);
net = 'const PT3NET = (() => {\n' + net.replace(netImport, '').replace(/^export /gm, '') + `\nreturn { ${netNames.join(', ')} };\n})();`;
// What the server needs to know of this build (src/lib/pt3Server.js reads it): a fingerprint of the rules, so a table from an older
// build is told to reload, and the questions a person's seat answers (HumanPolicy's methods, read off the table's source), since
// the engine asks some questions only of a policy that has the method.
const { createHash } = await import('node:crypto');
const buildId = createHash('sha1').update(engine).update(net).digest('hex').slice(0, 10);
const tableSrc = readFileSync(join(here, 'pt3-table.src.html'), 'utf8');
const hp = tableSrc.match(/\nclass HumanPolicy \{\n([\s\S]*?)\n\}\n/);
if (!hp) throw new Error('pt3-table.src.html: class HumanPolicy not found; update pt3-build.js');
const humanAsks = [...hp[1].matchAll(/^  (?:async )?([A-Za-z]+)\(/gm)].map((m) => m[1]).sort();
if (!humanAsks.includes('main') || !humanAsks.includes('discardOne')) throw new Error('pt3-build.js could not read HumanPolicy\'s methods');
writeFileSync(join(here, 'pt3-online.gen.json'), JSON.stringify({ build: buildId, human: { asks: humanAsks, flags: { human: true } } }, null, 2) + '\n');
engine = engine + '\n' + `const PT3_BUILD = ${JSON.stringify(buildId)};\n` + net;

const confetti = readFileSync(join(root, 'node_modules/canvas-confetti/dist/confetti.browser.js'), 'utf8');
let page = readFileSync(join(here, 'pt3-table.src.html'), 'utf8');
const patface = readFileSync(join(here, 'pt3-patface.js'), 'utf8'); // the pattern cards' drawn faces (2026-12-21): the table's own, until the five are printed
for (const [slot, src] of [['/*__CONFETTI__*/', confetti], ['/*__ENGINE__*/', engine], ['/*__FACES__*/', facesSrc], ['/*__PATFACE__*/', patface]]) {
  if (!page.includes(slot)) throw new Error(`pt3-table.src.html is missing its ${slot} slot`);
  page = page.replace(slot, () => src);
}
writeFileSync(join(here, 'pt3-table.html'), page);
const pub = join(root, 'public', 'playtest3'); mkdirSync(pub, { recursive: true });
writeFileSync(join(pub, 'table.html'), '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n</head>\n<body style="margin:0">\n' + page + '\n</body>\n</html>\n');
const printed = Object.values(faces).filter((f) => f.face).length;
const inFrame3 = Object.values(faces).filter((f) => f.frame === 3).length;
console.log(`pt3-table.html and public/playtest3/table.html written — ${Object.keys(faces).length} faces mapped, ${printed} with a rendered image, ${inFrame3} in the code-drawn frame`);
