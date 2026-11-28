# Clean copy of HAIL_MARY — 2026-11-26

Built from HAIL_MARY at commit 9d1f6a02 by tracing what the kept pages import,
which API routes they call, and which public/ files they reference.
`next build` passes and every kept page returns 200 under `next start`.

## Pages kept
/ · /fountain · /trade · /playtest3 · /hailmary (all ?mode= variants) · /exlibris ·
/about · /gachapon · /lt-tv · /hub · BuyModal (src/components/BuyModal.jsx)

Added because kept pages need them:
- /hailmary/feed (linked from /hailmary)
- /sign-in, /sign-up (Clerk auth, linked from kept pages)
- API routes called from outside the browser: oil-strike-tick and cron/run-scoring
  (called by Firebase functions), oil-telegram-webhook, health

## Also kept
- src/game/playtest3, src/game/rcana, src/game/terminal-traders (whole folders)
- scripts/lt-* (the /lt-tv API routes import and spawn these), scripts/rcana-*
- content/lt-tv without audio/ (441 MB, git-ignored, regenerated)
- docs/, functions/ (no node_modules), Firebase + App Hosting config
- .env and .env.local (git-ignored)

## Left behind in the original
- App routes: sub-pages /hailmary/studio, /hailmary/fixture, /trade/spike-sayaudio,
  /trade/comms-preview, and every other top-level page
- src/game/playtest1, playtest2, loteria, ascension, _to_delete_before
- contracts/, services/, hail_mary/, eliza/, models-src/, output/,
  elevenlabs-dialogue-test/, non-LT/rcana scripts, root test/debug files,
  serviceAccountKey.json
- public/: anything no kept file references (incl. the Godot build in public/game)

## Edits made (everything else is byte-identical)
- package.json: removed 11 unused dependencies (@farcaster/miniapp-sdk, clsx,
  tailwind-merge, dotenv, emoji-picker-react, ethers, node-fetch, react-chartjs-2,
  soundfont-player, three-good-godrays, tone); removed the pt2:build script; lt:test
  no longer runs the elevenlabs-dialogue-test Python test. package-lock.json
  regenerated to match.
- next.config.mjs: removed the /game rewrites and the /race and /game headers.

## Known dead links (targets were not on the keep list)
- /tokenomics — src/components/carousel/Carousel.js (5 buttons)
- /binder — src/components/tcg/PackReveal.jsx, src/components/trade/case-table/Standings.jsx
- /ride — src/components/Footer.jsx
- /shrine — src/app/about/page.js

## Caveat on public/ assets
Assets were matched by literal path, template string, folder prefix, or unique file
name. A file whose name is assembled at runtime from data may have been missed; if
something 404s, copy it over from the original's public/.
