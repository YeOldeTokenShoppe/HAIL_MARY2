#!/usr/bin/env node
// rcana-render-faces — screenshot every printed face to
// public/TCG/rcana/<id>/face.webp, for the Playtest 2 table and anything
// else that shows a card as a picture.
//
//   npm run dev                      # in another terminal
//   npm run rcana:faces              # all faces
//   npm run rcana:faces -- el-diablito other-id
//   npm run rcana:faces -- --base http://localhost:3001 --width 1024
//   npm run rcana:faces -- --frame 3            # the code-drawn frame, mirror gold → face3.webp
//   npm run rcana:faces -- --frame 3 --metal rainbow el-gato
//
// Then `npm run pt2:build` so the table picks the new images up.
//
// Needs Playwright (not a project dependency — a 150MB browser download is
// not something to force on every install):
//   npm i -D playwright && npx playwright install chromium
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defaultCardMetal } from "../src/game/rcana/cardMetal.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const BASE = opt("base", "http://localhost:3000");
const WIDTH = +opt("width", 1024); // output width in px; the face is 1027 wide at source
const FRAME = opt("frame", "");   // "3" = the code-drawn frame (RcanaCard3), written beside the old face as face3.webp
const METAL = opt("metal", "");   // with --frame 3: flat | gold | mirror | rainbow; unset = each card's own metalFrame, mirror where it names none
const VALUE_FLAGS = ["--base", "--width", "--frame", "--metal"];
const ids = args.filter((a, i) => !a.startsWith("--") && !VALUE_FLAGS.includes(args[i - 1]));
const OUT = FRAME ? `face${FRAME}` : "face";
const RCANA3_METALS = ["flat", "gold", "mirror", "rainbow"];
const queryFor = (art, id) => {
  const metal = FRAME === "3" ? (METAL || defaultCardMetal({ id, metalFrame: art?.metalFrame }, "mirror")) : METAL;   // only rainbow crosses frames (RCANA3_CARD_METALS)
  return (FRAME ? `&frame=${encodeURIComponent(FRAME)}` : "") + (metal ? `&metal=${encodeURIComponent(metal)}` : "");
};

let chromium;
try { ({ chromium } = await import("playwright")); } catch {
  console.error("playwright is not installed. Run:\n  npm i -D playwright && npx playwright install chromium");
  process.exit(1);
}
let sharp = null;
try { sharp = (await import("sharp")).default; } catch { /* fall back to png */ }

const { RCANA_SET, RCANA_ART } = await import(path.join(root, "src/game/rcana/cardFace.js"));
const targets = ids.length ? RCANA_SET.filter((c) => ids.includes(c.id)) : RCANA_SET;
if (!targets.length) { console.error("no matching faces:", ids.join(", ")); process.exit(1); }

// Render at 744 CSS px and scale the device so the capture lands at WIDTH.
const dpr = WIDTH / 744;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 800, height: 1200 }, deviceScaleFactor: dpr });
await page.addInitScript(() => { window.__RCANA_AUTOFIT = true; }); // the renderer always fits afresh, and records what it settled on (fits3.js)
const FITS_FILE = path.join(root, "src/game/rcana/set/fits3.js");
const fits = (() => { try { const t = fs.readFileSync(FITS_FILE, "utf8"); const m = t.match(/export const FIT3 = (\{[\s\S]*\});/); return m ? JSON.parse(m[1]) : {}; } catch { return {}; } })();

// On failure, say what the page actually was rather than just "timed out".
const explain = async (url) => {
  const title = await page.title().catch(() => "?");
  const text = (await page.locator("body").innerText().catch(() => "")).replace(/\s+/g, " ").slice(0, 400);
  const shot = path.join(root, "public/TCG/rcana/_last-failure.png");
  await page.screenshot({ path: shot, fullPage: true }).catch(() => {});
  console.error(`\nCould not find the card at ${url}\n  title: ${title}\n  body:  ${text || "(empty)"}\n  screenshot: ${path.relative(root, shot)}\n` +
    `  Is \`npm run dev\` running on ${BASE}? (pass --base for another port)`);
};

try {
  // Warm-up: next dev compiles a route's client bundle on its first request,
  // which in this app can take a minute. Pay that once, with a long timeout,
  // before the per-card loop runs on a short one.
  const first = `${BASE}/rcana-print?id=${encodeURIComponent(targets[0].id)}${queryFor(RCANA_ART[targets[0].id], targets[0].id)}`;
  await page.goto(first, { waitUntil: "domcontentloaded", timeout: 180000 });
  try {
    await page.locator(".rc-stage").first().waitFor({ state: "visible", timeout: 180000 });
  } catch (e) {
    await explain(first);
    throw e;
  }

  for (const c of targets) {
    const url = `${BASE}/rcana-print?id=${encodeURIComponent(c.id)}${queryFor(RCANA_ART[c.id], c.id)}`;
    await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
    const stage = page.locator(".rc-stage").first();
    try {
      await stage.waitFor({ state: "visible", timeout: 30000 });
    } catch (e) {
      await explain(url);
      throw e;
    }
    // The card hides behind a blank plate until every image has decoded
    // (RcanaCard's readiness gate), then flags itself ready. Wait for that.
    await page.locator(".rc-card[data-ready]").first().waitFor({ state: "attached", timeout: 30000 }).catch(() => {});
    // Fonts settle after networkidle; give them a beat.
    await page.evaluate(() => document.fonts?.ready);
    await page.waitForTimeout(400);
    // THE FIT SETTLED (2026-12-17): the rules box fits its words step by step, and again when a late font changes their size. Wait until
    // its fit has read the same for a moment, so the face is never shot mid-fit (The Octobot's synergy line under its banner).
    await page.evaluate(async () => { const read = () => [...document.querySelectorAll("[data-text-fit]")].map((e) => e.dataset.textFit).join();
      let last = read(), same = 0; for (let i = 0; i < 40 && same < 4; i++) { await new Promise((r) => setTimeout(r, 60)); const now = read(); same = now === last ? same + 1 : 0; last = now; } });
    if (FRAME === "3") { const f = await page.evaluate(() => { const e = document.querySelector("[data-card-rules][data-fit-id]"); return e ? { id: e.dataset.fitId, fit: +e.dataset.textFit, sig: e.dataset.fitSig } : null; });
      if (f && f.id) fits[f.id] = { fit: f.fit, sig: f.sig }; }
    const dir = path.join(root, "public/TCG/rcana", c.id);
    fs.mkdirSync(dir, { recursive: true });
    const png = await stage.screenshot({ omitBackground: true, type: "png" });
    if (sharp) {
      await sharp(png).webp({ quality: 88, alphaQuality: 90 }).toFile(path.join(dir, `${OUT}.webp`));
      console.log(`✓ ${c.id} → public/TCG/rcana/${c.id}/${OUT}.webp`);
    } else {
      fs.writeFileSync(path.join(dir, `${OUT}.png`), png);
      console.log(`✓ ${c.id} → ${OUT}.png (sharp unavailable; pt2-build looks for ${OUT}.webp)`);
    }
  }
} finally {
  await browser.close();
  if (FRAME === "3" && Object.keys(fits).length) { // what each rules box settled on, for the live cards (RcanaCard3, fits3.js)
    const head = fs.readFileSync(FITS_FILE, "utf8").split("export const FIT3")[0];
    const sorted = Object.fromEntries(Object.keys(fits).sort().map((k) => [k, fits[k]]));
    fs.writeFileSync(FITS_FILE, head + "export const FIT3 = " + JSON.stringify(sorted, null, 1) + ";\n");
    console.log(`fits recorded for ${Object.keys(fits).length} faces → src/game/rcana/set/fits3.js`);
  }
}
console.log(`\n${targets.length} face(s) rendered. Now: npm run pt2:build`);
