import Playtest3Chrome from "./Chrome";

const title = "RL80 Trading Card Game · Mater ex Machina";
const description = "Mater ex Machina, the first set of the RL80 Trading Card Game: build a deck, trade against BOT or a friend, and be first to $1 billion in cash.";

// The share preview (iMessage, Slack, X, Farcaster): the card back as the thumbnail.
// `metadataBase` in app/layout.js resolves the path to https://rl80.com/TCG/rcana/cardBack.webp.
// A portrait image, so the Twitter card is `summary` (a square thumbnail beside the
// title) rather than `summary_large_image`, which would crop it to a banner.
export const metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    url: "/playtest3",
    siteName: "Our Lady of Perpetual Profit",
    type: "website",
    images: [{ url: "/TCG/rcana/cardBack.webp", width: 1064, height: 1478, alt: "RL80 Trading Card Game — card back" }],
  },
  twitter: {
    card: "summary",
    title,
    description,
    images: ["/TCG/rcana/cardBack.webp"],
  },
};

// Playtest 3 — One Money: a single currency in $M, cash only, first to $1 billion, two players,
// two-state Credibility, one d8, the earned halo. The cards wear the code-drawn frame.
// Built from src/game/playtest3 (npm run pt3:build → src/game/playtest3/pt3-build.js), copied to public/playtest3/table.html.
// THE FRAME (2026-12-02). It is as tall as the part of the window that can be seen: 100dvh, with 100vh for a browser that
// does not know it. On a phone 100vh is the window with the browser's bars folded away, so the foot of the table, where
// the hand is, sat under the toolbar.
// A window 640px to 1023px wide and at least 700px tall (a tablet held upright, a narrow window on a desktop) gets the
// desktop table, scaled down: the frame is laid out 1024px wide or a little more and shrunk to fit, so the table inside
// sees a desktop window and lays out both desks on one screen. Each step keeps the frame at least 1024px wide inside
// (640 / .62 = 1032). A phone held upright (under 640px) gets the table's own phone layout, and a phone held sideways
// (under 700px tall) gets the table's own sideways layout (2026-12-04; pt3-table.src.html, "A PHONE HELD SIDEWAYS").
// This frame leaves both as they are.
// THE RAIL (2026-12-04). On a desktop window (1024px and wider) the page chrome the fountain floats over its scene —
// the music player and the social stack (Chrome.jsx) — stands in a rail at the right, and the table gets the rest
// of the window. It is a rail and not an overlay because the table's own buttons (Table settings, Rules, Binder, Sound)
// already hold the top-right corner. Its width is one fountain control plus its two edges (controls.module.css), so the
// buttons line up with the fountain's at every viewport. Under 1024px the rail is gone and the table keeps the window,
// exactly as before; the table's own ⛲ Fountain button is the way back at every size.
const frameCss = `
.pt3-main{height:100vh;height:100dvh;margin:0;background:#1b1430;overflow:hidden;display:flex}
.pt3-stage{flex:1 1 auto;min-width:0;height:100%}
.pt3-frame{width:100%;height:100%;border:0;display:block}
.pt3-rail{position:relative;z-index:2;flex:0 0 auto;box-sizing:border-box;width:calc(var(--fountain-control) + 2 * var(--fountain-edge));height:100%;display:flex;flex-direction:column;justify-content:space-between;align-items:center;padding:calc(var(--fountain-edge) + env(safe-area-inset-top,0px)) 0 5rem;background:#120d22;border-left:1px solid rgba(212,175,55,.18)}
.pt3-rail-top{display:flex;flex-direction:column;align-items:center;gap:var(--fountain-gap);width:100%}
.pt3-rail-social{display:flex;flex-direction:column;align-items:center;gap:var(--fountain-social-gap)}
@media (max-width:1023.98px){.pt3-rail{display:none}}
@media (min-width:640px) and (max-width:1023.98px) and (min-height:700px){
  .pt3-frame{--s:.62;width:calc(100vw / var(--s));height:calc(100vh / var(--s));height:calc(100dvh / var(--s));transform:scale(var(--s));transform-origin:0 0}
}
@media (min-width:700px) and (max-width:1023.98px) and (min-height:700px){.pt3-frame{--s:.68}}
@media (min-width:768px) and (max-width:1023.98px) and (min-height:700px){.pt3-frame{--s:.745}}
@media (min-width:834px) and (max-width:1023.98px) and (min-height:700px){.pt3-frame{--s:.81}}
@media (min-width:900px) and (max-width:1023.98px) and (min-height:700px){.pt3-frame{--s:.875}}
@media (min-width:960px) and (max-width:1023.98px) and (min-height:700px){.pt3-frame{--s:.935}}
`;

export default function Playtest3Page() {
  return (
    <main className="pt3-main">
      <style>{frameCss}</style>
      <div className="pt3-stage">
        <iframe
          className="pt3-frame"
          src="/playtest3/table.html"
          title="RL80 Trading Card Game · Mater ex Machina"
          allow="clipboard-read; clipboard-write"
        />
      </div>
      <Playtest3Chrome />
    </main>
  );
}
