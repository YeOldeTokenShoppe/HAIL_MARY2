"use client";

// RcanaCard3 — the R-cana card with its frame DRAWN IN CODE (2026-11-16).
//
// RcanaCard lays a painted frame image over the art and sets ink into boxes
// printed on that image. This card has no frame image at all: the border, the
// stat badges, the plate, the text box and the name band are shapes and type,
// so one component serves every card type, stays sharp at any size, and can
// change its metal (flat gold, polished gold, rainbow foil) by swapping a fill.
// The only pictures are the card's own art layers and the RL80 seal.
//
// Layout, in a 512 x 710 box (the 1027:1424 card aspect), scaled to fit:
//   top left      what the card costs — a COIN on every card (on a Trader it is their
//                 Money: the cost is also what they make each turn);
//                 no badge at all on a card that is free or fires when drawn
//   top right     the plate, the card's headline number — Credibility under a
//                 halo on a Trader, the payout on a called Event, the round's
//                 move on a Market Report (bull green, bear red). On an Asset it
//                 is the price the market's offer starts from, under the word
//                 VALUATION, and a badge on the plate's corner marks a number that
//                 is something else (a die: what a roll pays, and no valuation; an
//                 hourglass: a valuation that moves while the card is held)
//   top left      nothing on a Trader (its circled d8 was here until 2026-12-17)
//   foot, left    a Trader's circled d8, left of the name, opposite the RL80 seal;
//   bottom left   a small drop for what an Asset pays each turn
//   bottom right  the RL80 seal over the collector number
//
// Trader numbers come from src/game/rcana/set/trinity.js (the Playtest 3
// trinity). All money is printed in $M: an old cost of 3 is 30, and a Trader's
// Liquidity 2 is 20. Equanimity is a d8 target and stays a single digit.
//
// It keeps RcanaCard's outer class names (.rc-stage, .rc-card[data-ready]) so
// scripts/rcana-render-faces.mjs can screenshot it unchanged.
import React, { useEffect, useId, useRef, useState } from "react";
import { designByKey, titleOf, SYNERGY_GLYPHS, MEDAL_INITIALS, FACE_FOCUS, FACE_TALL, SET } from "@/game/rcana/set/designs.js";
import { TRINITY, TRINITY_TEXT, MONEY_UNIT, ATTRS, TRAITS, VULNERABILITY, TRADER_DIE, ETHOS_UNIT, TRADER_INCOME, MARKET, GOD_CANDLE, RETYPE, RETIRED } from "@/game/rcana/set/trinity.js";
import { oneMoney } from "@/game/rcana/set/oneMoney.js";
import { APPARITIONS } from "@/game/rcana/set/apparitions.js";
import { RCANA_SET } from "@/game/rcana/cardFace";
import RcanaLive3D from "./RcanaLive3D";
import HoloFoilFrame from "./HoloFoilFrame";
import { defaultCardMetal } from "@/game/rcana/cardMetal.js";
import { FIT3 } from "@/game/rcana/set/fits3.js";

// "engraved" (2026-12-02) is the mirror with a mask over it: a fine cross-hatch cut into the gold, like the milled
// edge of a coin. It is the finish an award gives a card in the Playtest 3 binder (BINDER_FOIL there). Rainbow is
// reserved for Our Lady's cards, so no award wears it.
export const RCANA3_METALS = ["flat", "gold", "mirror", "rainbow", "engraved", "pearl"];
// The metals an art file's `metalFrame` carries into this frame. Only rainbow:
// the painted frame's "gold" is a border laid over a lotería frame, and this
// frame is gold already, so it means nothing here.
export const RCANA3_CARD_METALS = ["rainbow", "pearl"];
// The metal a card is drawn in: the caller's choice if it made one, else the
// card's own (the Lowrider and the Fire Horse ship rainbow), else the fallback.
// So a binder or print route can pass null to mean "whatever the card says".
export const rcana3MetalFor = (data, chosen, fallback = "mirror") =>
  (RCANA3_METALS.includes(chosen) ? chosen : null)
  ?? defaultCardMetal(data, fallback);

// THE THREE TRAITS ARE OUT (2026-12-08, Michelle: "strip out the traits and just have 'special ability' and 'vulnerability' for each
// trader"). Nothing below is drawn while TRAITS (trinity.js) is false: a Trader's card prints their special ability across the whole
// text box and their vulnerability at its foot (rcana3Model: `vul`). The triangle is kept for the day the traits come back.
// THE TRINITY TRIANGLE (2026-11-20). A Trader's three attributes as one figure: Ethos at the top, Pathos
// bottom left, Logos bottom right, the numerals on the corners. The filled shape reaches toward each
// corner by that attribute (1-4), so a Trader's lean shows before a number is read. Drawn for parchment.
// What each attribute means, in plain words, for the corner's tooltip. ONE GLOSSARY everywhere (card, table,
// rules). LIQUIDITY · INSIGHT · NERVE since 2026-12-01 (the keys are still ethos, logos, pathos): Liquidity is the money you
// open with ($100M and $25M a point), Insight the cards you see when you draw, Nerve the roll that makes a Calamity fail.
// INSIGHT · INFLUENCE · NERVE since the evening of 2026-12-01: Influence (key ethos) carries a Calamity past a rival's Nerve.
export const ATTR_NAME = { ethos: "Influence", logos: "Insight", pathos: "Nerve" };
export const attrTip = (k, n) => ({
  logos: ["See clearly", (n > 1 ? `Each turn, look at the top ${n} cards of your deck and keep one.` : "Each turn you draw the top card of your deck, unseen.") + (n >= 4 ? " You also read the next Market Report before it turns." : "")],
  ethos: ["Create a buzz", `When the market makes you an offer, roll the die: on ${n} or lower you talk it up $25M. A Calamity you play gets past a rival’s Nerve on the same roll.`],
  pathos: ["Keep your cool", `When a Calamity is played on you, roll the die: on ${n} or lower it fails. A market offer that rolls under ${n} is rolled again.`],
}[k]);
// Hover, focus or tap a corner: its circle inverts (gold with an ink numeral) and `tipBox`, a rectangle in
// card units beside the triangle, shows what that attribute is and does. A still render shows neither.
function Trinity({ at, color, style, tipBox }) {
  const [tip, setTip] = useState(null);
  const V = { ethos: [65, 34], pathos: [24, 104], logos: [106, 104] }; const C = [65, 80.7];
  const reach = (k) => { const t = Math.min(1, at[k] / 4); return [C[0] + (V[k][0] - C[0]) * t, C[1] + (V[k][1] - C[1]) * t]; };
  const P = (list) => list.map((p) => p.join(",")).join(" ");
  const name = { fontFamily: CAPS, fontSize: 10.5, letterSpacing: "0.16em", fill: "#4a3520", textAnchor: "middle" };
  const keys = ["ethos", "pathos", "logos"];
  const label = (k) => ATTR_NAME[k];
  // THE THREE ICONS (2026-12-01, Michelle's drawing): the numerals stay in their circles, and each corner wears its sign just
  // above it, in its own colour: a deep blue megaphone for Influence (a drop for Liquidity until that evening), a ruby heart for Nerve, an emerald eye for Insight. (Tried the
  // same afternoon and set aside: the number inside the icon, and pips in or beside it.)
  const ICON_INK = { ethos: "#1c3f9e", pathos: "#b0123c", logos: "#0c7f58" };
  const RADAR = false;
  // TRIAL (2026-12-01, Michelle's second drawing): ?trait=discs on the preview page draws the traits as three enamel discs, the
  // icon in gilt inside each, and the number in a coloured badge at its shoulder. Without it, the card is as it was.
  const [discs, setDiscs] = useState(true);
  useEffect(() => { try { setDiscs(!/[?&]trait=classic/.test(window.location.search)); } catch {} }, []);
  if (discs) {
    const D = { ethos: [64, 32], pathos: [26, 98], logos: [100, 98] }, R = 21, BADGE = { ethos: "#1f55d6", pathos: "#dc2a3c", logos: "#0e8f4f" };
    return (
      <>
        <svg role="group" aria-label={`Influence ${at.ethos}, Nerve ${at.pathos}, Insight ${at.logos}`} viewBox="0 0 130 130" style={style}>
          <polygon points={P(keys.map((k) => D[k]))} fill="none" stroke="#b9892f" strokeWidth="1.5" strokeLinejoin="round" />
          {keys.map((k) => { const on = tip === k, [x, y] = D[k], ink = on ? INK : GILT; return (
            <g key={k} role="button" tabIndex={0} aria-label={`${label(k)} ${at[k]}: ${attrTip(k, at[k]).join(". ")}`} style={{ cursor: "help", outline: "none" }}
              onMouseEnter={() => setTip(k)} onMouseLeave={() => setTip(null)} onFocus={() => setTip(k)} onBlur={() => setTip(null)}
              onClick={(e) => { e.stopPropagation(); setTip(on ? null : k); }} onPointerDown={(e) => e.stopPropagation()}>
              <circle cx={x} cy={y} r={R} fill={on ? GILT : INK} stroke="#b9892f" strokeWidth="2" style={{ transition: "fill 120ms" }} />
              {k === "ethos" && <g transform={`translate(${x - 11.6} ${y - 11.9}) scale(0.98)`} fill={ink} stroke={ink} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z" />
                <path d="M6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14" /></g>}
              {k === "pathos" && <path transform={`translate(${x} ${y + 0.5}) scale(2.15)`} fill={ink} d="M0,5.6 C-6.2,1.2 -6.7,-2.3 -4.7,-4.3 C-3.1,-5.9 -0.8,-5.3 0,-3.4 C0.8,-5.3 3.1,-5.9 4.7,-4.3 C6.7,-2.3 6.2,1.2 0,5.6 Z" />}
              {k === "logos" && <g transform={`translate(${x} ${y}) scale(1.65)`} fill="none" stroke={ink} strokeWidth="1.5" strokeLinejoin="round">
                <path d="M-8,0 C-4.8,-5.2 4.8,-5.2 8,0 C4.8,5.2 -4.8,5.2 -8,0 Z" /><circle r="2.7" /><circle r="0.9" fill={ink} stroke="none" /></g>}
              <circle cx={x + 16} cy={y - 16} r="10.5" fill={BADGE[k]} stroke={INK} strokeWidth="1.8" />
              <text x={x + 16} y={y - 10.6} style={{ fontFamily: NUM, fontSize: 15.5, fill: "#fff", textAnchor: "middle", pointerEvents: "none" }}>{at[k]}</text>
            </g>
          ); })}
        </svg>
        {tip && tipBox && (
          <div role="tooltip" style={{ position: "absolute", margin: 0, ...tipBox, boxSizing: "border-box", padding: "10px 14px", borderRadius: 8, background: INK, border: `1.5px solid ${GOLD}`, display: "flex", flexDirection: "column", justifyContent: "center", gap: 6, textAlign: "center", pointerEvents: "none" }}>
            <p style={{ margin: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, fontFamily: CAPS, fontSize: 23, letterSpacing: "0.16em", lineHeight: 1, color: GILT, textTransform: "uppercase" }}>{label(tip)}<span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 24, height: 24, borderRadius: "50%", background: BADGE[tip], color: "#fff", fontFamily: NUM, fontSize: 16, letterSpacing: 0 }}>{at[tip]}</span></p>
            <p style={{ margin: 0, fontFamily: BODY, fontStyle: "italic", fontSize: 14, lineHeight: 1, color: GILT, opacity: 0.85 }}>{attrTip(tip, at[tip])[0]}</p>
            <p style={{ margin: 0, fontFamily: BODY, fontSize: 14.5, lineHeight: 1.3, color: "#f6e7b8" }}>{attrTip(tip, at[tip])[1]}</p>
          </div>
        )}
      </>
    );
  }
  return (
    <>
      <svg role="group" aria-label={`Influence ${at.ethos}, Nerve ${at.pathos}, Insight ${at.logos}`} viewBox="0 0 130 130" style={style}>
        {/* THE RADAR IS OFF (2026-12-01, Michelle): the shaded shape that reached toward each corner is not drawn, and the triangle
            is a plain gold outline, as in her drawing. The numerals say it, and a player's Insight and Nerve move in play (the
            vending machine). RADAR true brings the shape and its spokes back. */}
        <polygon points={P(keys.map((k) => V[k]))} fill={RADAR ? "#ecdba6" : "none"} stroke="#b9892f" strokeWidth="2" strokeLinejoin="round" />
        {RADAR && keys.map((k) => <line key={k} x1={C[0]} y1={C[1]} x2={V[k][0]} y2={V[k][1]} stroke="#b9892f" strokeWidth="1" strokeOpacity=".55" />)}
        {RADAR && <polygon points={P(keys.map(reach))} fill={color} fillOpacity=".8" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />}
        {keys.map((k) => { const on = tip === k; return (
          <g key={k} role="button" tabIndex={0} aria-label={`${label(k)} ${at[k]}: ${attrTip(k, at[k]).join(". ")}`} style={{ cursor: "help", outline: "none" }}
            onMouseEnter={() => setTip(k)} onMouseLeave={() => setTip(null)} onFocus={() => setTip(k)} onBlur={() => setTip(null)}
            onClick={(e) => { e.stopPropagation(); setTip(on ? null : k); }} onPointerDown={(e) => e.stopPropagation()}>
            <circle cx={V[k][0]} cy={V[k][1]} r="18" fill="transparent" />
            <circle cx={V[k][0]} cy={V[k][1]} r="13" fill={on ? GILT : INK} stroke={on ? INK : "#b9892f"} strokeWidth="2" style={{ transition: "fill 120ms, stroke 120ms" }} />
            <text x={V[k][0]} y={V[k][1] + 6.5} style={{ fontFamily: NUM, fontSize: 18, fill: on ? INK : GILT, textAnchor: "middle", transition: "fill 120ms", pointerEvents: "none" }}>{at[k]}</text>
          </g>
        ); })}
        <g aria-hidden="true" style={{ pointerEvents: "none" }}>
          {/* Influence: the megaphone (Lucide's, ISC licence, filled in to sit with the heart and the eye) */}
          <g transform={`translate(${V.ethos[0] - 8.4} 1.2) scale(0.7)`} fill={ICON_INK.ethos} stroke={ICON_INK.ethos} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z" />
            <path d="M6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14" />
          </g>
          <path transform={`translate(${V.pathos[0] - 3} ${V.pathos[1] - 22}) scale(1.2)`} fill={ICON_INK.pathos} d="M0,5.6 C-6.2,1.2 -6.7,-2.3 -4.7,-4.3 C-3.1,-5.9 -0.8,-5.3 0,-3.4 C0.8,-5.3 3.1,-5.9 4.7,-4.3 C6.7,-2.3 6.2,1.2 0,5.6 Z" />
          <g transform={`translate(${V.logos[0] + 3} ${V.logos[1] - 21.5}) scale(1.2)`}>
            <path fill={ICON_INK.logos} d="M-8,0 C-4.8,-5.2 4.8,-5.2 8,0 C4.8,5.2 -4.8,5.2 -8,0 Z" />
            <circle r="3" fill="#f3e2ae" /><circle r="1.45" fill={ICON_INK.logos} />
          </g>
        </g>
      </svg>
      {tip && tipBox && (
        <div role="tooltip" style={{ position: "absolute", margin: 0, ...tipBox, boxSizing: "border-box", padding: "10px 14px", borderRadius: 8, background: INK, border: `1.5px solid ${GOLD}`, display: "flex", flexDirection: "column", justifyContent: "center", gap: 6, textAlign: "center", pointerEvents: "none" }}>
          <p style={{ margin: 0, fontFamily: CAPS, fontSize: 19, letterSpacing: "0.14em", lineHeight: 1, color: GILT, textTransform: "uppercase" }}>{label(tip)} {at[tip]} · {attrTip(tip, at[tip])[0]}</p>
          <p style={{ margin: 0, fontFamily: BODY, fontSize: 14.5, lineHeight: 1.35, color: "#f6e7b8" }}>{attrTip(tip, at[tip])[1]}</p>
        </div>
      )}
    </>
  );
}

const W = 512;
const H = 710;
const INK = "#1b1430";       // the dark enamel, and every outline
const GOLD = "#f2b705";
const GOLD_HI = "#ffc928";
const GOLD_LO = "#b97a00";
const GILT = "#ffd84a";      // lettering
const PARCHMENT = "#f6e7b8";
const SEAL = "/TCG/frames/rcana-frame3-seal.webp";
const SEAL_RIM_MASK = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 144 156"><ellipse cx="70" cy="87" rx="58" ry="59" fill="none" stroke="white" stroke-width="13"/><path d="M56 24 L71 5 L88 24 L77 33 L71 55 L65 33 Z" fill="white"/></svg>')}")`;

const CLASS_COLOR = { Trader: "#9c1c1c", Asset: "#315c3c", Artifact: "#155b60", Event: "#38477e" };
const NUM = "Anton, 'Bebas Neue', Impact, sans-serif";
const CAPS = "'Bebas Neue', Anton, Impact, sans-serif";
const BODY = "Spectral, 'Crimson Pro', Georgia, serif";
const NAME = "'RL80 Blackletter', 'UnifrakturCook', 'Grenze Gotisch', Georgia, serif";

const DROP_OUTER = "M50 6 C50 6 16 46 16 72 A34 34 0 0 0 84 72 C84 46 50 6 50 6 Z";
const DROP_INNER = "M50 17 C50 17 22 51 22 72 A28 28 0 0 0 78 72 C78 51 50 17 50 17 Z";
const D8_HULL = "50,5 89,30 91,75 50,96 9,75 11,30";

// Where each badge sits in the card box, and the size of its own drawing box.
const TL = { x: 2, y: 2, s: 1 };                    // coin: 100 x 100
const TL_DROP = { x: 4, y: 0, sx: 0.96, sy: 0.957 }; // drop: 100 x 116
const BL_DIE = { x: 8, y: 598, s: 0.9 };            // d8: 100 x 100
const BL_DROP = { x: 12, y: 596, sx: 0.78, sy: 0.784 };

const FOILS = {
  gold: { x2: 170, y2: 250, sheen: 0.7, stops: [[0, "#9a6400"], [0.16, "#f2b705"], [0.32, "#fff4b8"], [0.5, "#ffd84a"], [0.66, "#b97a00"], [0.84, "#ffe58a"], [1, "#9a6400"]] },
  rainbow: { x2: 230, y2: 310, sheen: 0.55, stops: [[0, "#ff7ac8"], [0.17, "#ffc46b"], [0.33, "#f6ff8a"], [0.5, "#7dffb0"], [0.67, "#6fd8ff"], [0.83, "#b596ff"], [1, "#ff7ac8"]] },
};
const RAINBOW_TEXT = "linear-gradient(105deg, #ff7ac8 0%, #ffc46b 17%, #f6ff8a 33%, #7dffb0 50%, #6fd8ff 67%, #b596ff 83%, #ff7ac8 100%)";

// Mirrored apparition foil: bright reflections and restrained jewel tones follow the card tilt.
const PEARL_GRADIENT = "linear-gradient(110deg, #819aa8 0%, #fffdf1 10%, #c9f2e7 18%, #548b95 24%, #e6f8ff 31%, #fffdf3 38%, #78839e 44%, #baddea 48%, #ffffff 51%, #fff0be 55%, #aa8b67 61%, #f3dafa 68%, #a1c7d2 77%, #ffffff 88%, #749b9f 100%)";
const PEARL_POSITION = "calc(50% + (50% - var(--mx, 50%)) * 1.8) calc(50% + (50% - var(--my, 50%)) * 1.2)";
const PEARL_SURFACE = { backgroundImage: PEARL_GRADIENT, backgroundSize: "220% 160%", backgroundPosition: PEARL_POSITION, transition: "background-position var(--ease, 500ms) ease-out" };

// Everything the frame prints, worked out from the card data.
export function rcana3Model(data) {
  const face = RCANA_SET.find((c) => c.id === data.id);
  const key = face?.designKey;
  const design = { ...(designByKey[key] || {}), ...(RETYPE[key] || {}) }; // THE CUT LIST (2026-12-03): three Locations are Events or a Relic in Playtest 3
  const cls = data.cardClass || "Artifact";
  const trinity = cls === "Trader" ? TRINITY[key] : null;
  // A FATE (2026-11-24): an Event that happens to the whole table. It is turned from the shared deck, never played from a hand,
  // so it has no price and no payout plate, and its tab reads FATE. The market cards (MARKET) are Fates too.
  const firesOnDraw = (design.type === "event" && !design.played) || MARKET[key] != null;
  const model = {
    id: data.id,
    cls,
    color: cls === "Trader" ? CLASS_COLOR.Trader : data.keywordColor || CLASS_COLOR[cls] || CLASS_COLOR.Artifact,
    name: data.name || "",
    typeLabel: cls === "Trader" || cls === "Asset" ? cls : data.subClass || cls,
    tab: cls === "Trader" ? data.abilityName || "Trader" : firesOnDraw ? "Market" : data.keyword || data.subClass || cls,
    text: TRINITY_TEXT[key] || oneMoney(data.ability, cls),
    flavor: data.flavor ? (data.flavorQuoted ? `“${data.flavor}”` : data.flavor) : null,
    define: data.define || null, // what the name means (DEFINE, set/designs.js), printed under it
    collector: data.collector ? `${data.collector.number} / ${data.collector.of}` : null,
    apparition: !!design.apparition, // one of the cards with Our Lady's image: an eight-pointed star by the type line
    // The keyword badge at the head of the text box. An apparition wears Epiphany (Radi8 until 2026-11-26); a card with Saving Face (it may be given up
    // from the hand to keep a Trader from disgrace) wears that. No card has both.
    keyword: design.apparition ? { ...APPARITION_KEYWORD, ...(design.type === "event" && !design.played ? { gift: "One more action" } : null), star: true } : null, // a Market Report's Epiphany gives everyone one more action, not a Miracle (2026-12-18) // Saving Face left the game with disgrace (2026-12-03): no card wears it
    topLeft: null, plate: null, corner: null, attrs: null, vul: null,
    pair: null, set: null,
  };
  // COMPANIONS AND SETS (2026-11-26; `companion` on a Trader's design, `set` on an Asset's). A card that has a partner wears a
  // small medallion of it on the text box's top edge, at the right: a Trader shows their companion card, and that card shows
  // the Trader. An Asset of a set wears the set's diamond at the left. The medallion is the partner's own art (its subject
  // layer), with its initials underneath for a card that has no art yet. The art sits on the medallion's own ink, so the initials
  // never show through it, and a card whose subject layer does not reach the medallion shows its initials alone (2026-12-07:
  // MEDAL_INITIALS, designs.js).
  const medal = (d) => { const f = RCANA_SET.find((c) => c.designKey === d.key); const name = titleOf(d); return { name, initials: name.replace(/^The /, "").split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase(), art: f && FACE_FOCUS[f.id] ? `/TCG/rcana/${f.id}/face3.webp` : f && !MEDAL_INITIALS.includes(f.id) ? `/TCG/rcana/${f.id}/subject.webp` : null, focus: (f && FACE_FOCUS[f.id]) || null /* framed from the card art (2026-12-13; FACE_FOCUS, designs.js) */ }; };
  const partner = design.companion && designByKey[design.companion.card];
  // A card's Trader is looked up through RETYPE too (2026-12-08): Virgil is a card now and has no companion there, so Real Estate wears none of his.
  const owner = Object.values(designByKey).map((d) => (RETYPE[d.key] ? { ...d, ...RETYPE[d.key] } : d)).find((d) => d.companion && d.companion.card === key && !RETIRED.includes(d.key)); // a Trader who has left the set (the Byzantine General, 2026-12-07) leaves no Synergy on what was his card: the Savings Bond
  if (partner) model.pair = { ...medal(partner), label: `Synergy with ${titleOf(partner)}: in ${titleOf(design)}’s hands it ${design.companion.text}.` };
  else if (owner) model.pair = { ...medal(owner), label: `Synergy with ${titleOf(owner)}: in their hands it ${owner.companion.text}.` };
  // THE TRACK: Racehorse and Prediction Market wear the horseshoe where a set Asset wears its set's glyph.
  if (!model.set && !RETIRED.includes(design.venue ? design.venue.location : key) /* the Prediction Market is out of the set (2026-12-03), and the track with it */ && (design.venue || (design.synergy && designByKey[design.synergy.card] && designByKey[design.synergy.card].venue))) { const loc = design.venue ? designByKey[design.venue.location] : design; const horse = design.venue ? design : designByKey[design.synergy.card]; model.set = { name: "track", glyph: "track", label: `Synergy, the track: while ${titleOf(loc)} is open, ${titleOf(horse)} wins on one more face.` }; }
  // THE SYNERGY LINE (2026-11-26): where a card has no keyword of its own (Epiphany, Saving Face), the badge slot at the head of the
  // text box names its Synergy and what it does: a Trader's card the short form of the effect, the partner card the Trader it is for
  // (with the effect when it fits the line), a set Asset its set.
  if (!model.keyword) {
    if (partner) model.keyword = { name: "Synergy", syn: true, gift: design.companion.short || titleOf(partner) };
    else if (owner) { model.keyword = { name: "Synergy", syn: true, gift: `With ${titleOf(owner)}`, effect: `In ${titleOf(owner)}’s hands, it ${owner.companion.text}.` }; } // the partner, then what the pair does, on a line of its own (2026-12-16; Michelle: "both option 1 and the explanatory text")
    else if (design.synergy) { model.keyword = { name: "Synergy", syn: true, gift: design.synergy.short }; const d2 = designByKey[design.synergy.card]; if (d2) model.pair = { ...medal(d2), label: `Synergy with ${titleOf(d2)}: it ${design.synergy.text}.` }; } // THE TRACK: Prediction Market and Racehorse
    else if (design.set) model.keyword = { name: "Synergy", syn: true, gift: `${design.set[0].toUpperCase()}${design.set.slice(1)} set: hold two, next sale +$50M` };
  }
  if (design.set) { const mates = Object.values(designByKey).filter((d) => d.set === design.set && d.key !== key).map(titleOf); model.set = { name: design.set, glyph: design.set, label: `Synergy, the ${design.set[0].toUpperCase()}${design.set.slice(1)} set, with ${mates.join(" and ")}: while you hold two, each sells for $50M more.` }; }
  if (trinity) {
    // MONEY in the coin, like every other card's price: what the Trader costs to play and makes each turn.
    // Their character is the trinity triangle in the text box (ATTRS in trinity.js), not badges in the corners.
    const liqM = trinity.liq * MONEY_UNIT;
    // Trade only (2026-11-24): a Trader is free and earns no salary, so there is no coin on a Trader card.
    if (TRADER_INCOME) model.topLeft = { shape: "coin", value: liqM, label: `Money: makes $${liqM}M a turn` };
    model.attrs = TRAITS ? ATTRS[key] || null : null; // no discs with the traits out (2026-12-08)
    // THE VULNERABILITY (2026-12-08): the one thing that costs this Trader more than it costs anyone else, in the card's own words
    // (trinity.js: VULNERABILITY). The Octobot has none.
    model.vul = (VULNERABILITY[key] && VULNERABILITY[key].text) || null;
    // THE DIE'S NUMBER (2026-12-08, later). Michelle: "the trader cards don't have numbers corresponding to the d8 roll, except for the
    // tiny number at the bottom right". In the General shuffle a player rolls a d8 for their Trader, and each of the eight carries its
    // face of the die in the d8 at the foot of the card, where a Trader's Equanimity was until 2026-11-20. The order is the set's
    // (trinity.js TRADER_DIE), which the engine seats by. The Octobot, BOT's, is not rolled and has none.
    const die = TRADER_DIE.indexOf(key) + 1;
    if (die) model.corner = { shape: "die", value: die, label: `On the die: ${die}. Roll it in the General shuffle to play as ${titleOf(design)}` };
  } else {
    const cost = Number(data.cost) || 0;
    // No coin means nothing to pay: a card that fires when drawn, or one that is free to play.
    // "Cost", not "Price" (2026-12-07): the price is what an Asset fetches in a round (its valuation, moved by the market), and the Rules say "costs" for this number.
    if (!firesOnDraw && cost > 0) model.topLeft = { shape: "coin", value: cost * MONEY_UNIT, label: `Cost: $${cost * MONEY_UNIT}M to play` };
    // A card with a choice of now or later (The Inheritance: cash at once, or more in trust) shows the SURE amount, the one paid at once.
    const sure = design.type === "event" && design.choice && design.trust ? design.cash * MONEY_UNIT : null;
    // THE SHORT pays a fixed amount too (`short`, in coins), so it prints it where a Seed Round prints its own (2026-12-07).
    const value = sure ?? (cls === "Asset" ? (design.perp ? design.pros * 2 : design.pros) : design.type === "event" && design.played && !firesOnDraw ? design.pros || (design.short ? design.short * MONEY_UNIT : null) : null);
    // WHAT AN ASSET'S NUMBER IS (2026-12-07). It is the price the market's offer starts from, not what the card sells for:
    // the die and the round's market decide that. Two kinds of Asset print a number that is something else, and a badge on
    // the plate's corner says so: `die`, a gamble, where the number is what a roll of `need` or higher pays (the d8 target,
    // one above the design's: pt3-sim.js gambleNeed); and `time`, where it is only where the card starts (it grows, or it
    // ripens and then fades, or its rate swings as Forex's does, while it is held).
    const mark = cls !== "Asset" ? null : design.gamble ? { kind: "die", need: (design.gambleOn || 5) + 1 } : design.grow || design.ripe || design.swing ? { kind: "time" } : null;
    // THE WORD ON THE PLATE (2026-12-07, later; Michelle chose it over a "~", which "could be seen as a minus sign"): VALUATION, set
    // small over the number of every Asset but a gamble, whose number is what a roll pays. A price on the left and a bare, larger
    // number on the right read as buy and sell; the word says the right-hand one is what the market values the card at.
    // TARGET (2026-12-14): "Valuation" until then. Michelle: "It doesn't really make sense that 'Blue Chip' costs 60M if its valuation is 250M." A valuation is
    // what a thing is worth now, and you pay about that; the number is what it might fetch: a price target. The offer die lands over or under it.
    const caption = cls === "Asset" && mark?.kind !== "die" ? "Target" : null;
    if (value) model.plate = { value, halo: false, ...(mark ? { mark } : null), ...(caption ? { caption } : null), label: sure ? `Pays $${value}M at once, or more in trust` : cls !== "Asset" ? `Pays $${value}M`
      : mark?.kind === "die" ? `A roll of ${mark.need} or higher pays $${value}M` : mark?.kind === "time" ? `Target $${value}M to begin with: it changes while you hold it` : `Target $${value}M: where the market’s offer starts` };
    // A MARKET REPORT'S NUMBER (2026-12-07): what the round adds to or takes from every sale, in the plate, where an Asset
    // prints its price, so the two add up at a glance. Bull green, bear red; The Holy Roller rolls for which.
    const move = !firesOnDraw ? null : key === "godcandle" ? GOD_CANDLE : MARKET[key] ?? (typeof design.market === "number" ? design.market : null);
    if (move) model.plate = { value: `${move > 0 ? "+" : "−" /* a minus sign, U+2212 */}${Math.abs(move)}`, tone: move > 0 ? "bull" : "bear", halo: false, label: `${move > 0 ? "Bull market: +" : "Bear market: −"}$${Math.abs(move)}M on every sale this round` };
    else if (firesOnDraw && design.marketRoll) model.plate = { value: `±${design.marketRoll.amount}`, tone: "either", halo: false, label: `Bull or bear, on a roll: $${design.marketRoll.amount}M more or less on every sale this round` };
    // An Asset with no rule of its own prints no rules line (it said "Sell it for $100M." until 2026-12-07, which the market's
    // offer had made untrue): its flavor line has the box. A called Event with only a payout still says what it pays.
    if (!model.text && value && cls !== "Asset") model.text = `Collect $${value}M.`;
    if (design.income) model.corner = { shape: "drop", value: design.income * MONEY_UNIT, label: `Pays $${design.income * MONEY_UNIT}M each turn while held` };
  }
  return model;
}

// The numeral in the top-left drop: two digits ($M) sit smaller and a touch higher than one.
const dropNum = (value) => (String(value).length > 1 ? { size: 40, y: 91 } : { size: 50, y: 94 });
// Compact banners share the rounded top/right frame; longer values get room to breathe.
const plateBox = (value, id, caption) => {
  const w = String(value).length > 3 ? 146 : caption || String(value).length > 2 ? 122 : 102;
  return { w, x: 505 - w, cx: w / 2, banner: true, shoulder: caption ? 94 : 84, height: caption ? 122 : 112 };
};
// The field of a Market Report's plate: the Asset plate's green for a bull market, the Calamity red for a bear.
const PLATE_TONE = { bull: CLASS_COLOR.Asset, bear: CLASS_COLOR.Trader };
const pts = (list) => list.map((p) => p.join(",")).join(" ");
const plateShapes = (w) => ({
  hull: pts([[8, 16], [w - 4, 16], [w - 4, 96], [40, 96], [8, 66]]),
  rim: pts([[12, 20], [w - 8, 20], [w - 8, 92], [42, 92], [12, 64]]),
  field: pts([[16, 24], [w - 12, 24], [w - 12, 88], [44, 88], [16, 62]]),
});

// Value panels share the inner frame instead of adding top/right rails.
const integratedPlate = (model) => Boolean(model.plate);
const cornerPlatePaths = (plate) => {
  if (plate.banner) return {
    field: `M8 15 H${plate.w - 19} Q${plate.w - 8} 15 ${plate.w - 8} 26 V${plate.shoulder} L${plate.cx} ${plate.shoulder + 20} L8 ${plate.shoulder} Z`,
    divider: `M8 15 V${plate.shoulder} L${plate.cx} ${plate.shoulder + 20} L${plate.w - 8} ${plate.shoulder}`,
    frame: `M8 15 H${plate.w - 19} Q${plate.w - 8} 15 ${plate.w - 8} 26 V${plate.shoulder}`,
  };
  const right = 497 - plate.x;
  return {
    field: `M12 15 H${right - 11} Q${right} 15 ${right} 26 V92 H42 L12 64 Z`,
    divider: `M12 15 V64 L42 92 H${right}`,
    frame: `M12 15 H${right - 11} Q${right} 15 ${right} 26 V92`,
  };
};
const cornerPlateMask = (plate) => {
  const p = cornerPlatePaths(plate);
  return `<g transform="translate(${plate.x},0)"><path d="${p.divider}" fill="none" stroke="black" stroke-width="12" stroke-linejoin="round"/><path d="${p.field}" fill="black"/><path d="${p.divider}" fill="none" stroke="white" stroke-width="4" stroke-linejoin="round"/><path d="${p.frame}" fill="none" stroke="white" stroke-width="2"/></g>`;
};

// Dice targets ("5+") and Calamities read as chips, so the game terms stand out of the sentence.
function RulesText({ text }) {
  const parts = String(text).split(/(\b\d\+|Calamit(?:y|ies))/g);
  return parts.map((part, i) => {
    if (/^\d\+$/.test(part)) {
      return (
        <span key={i} style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "0 8px 0 5px", borderRadius: 6, background: INK, color: GILT, fontFamily: CAPS, fontSize: "0.94em", lineHeight: "1.3em", letterSpacing: "0.04em", verticalAlign: "0.06em" }}>
          <svg aria-hidden="true" viewBox="0 0 100 100" style={{ width: "0.8em", height: "0.8em" }}><polygon points={D8_HULL} fill={GOLD_LO} /><polygon points="50,5 9,75 91,75" fill={GOLD_HI} /></svg>
          {part}
        </span>
      );
    }
    if (/^Calamit/.test(part)) {
      return <span key={i} style={{ padding: "1px 10px", borderRadius: 999, background: "#9c1c1c", color: "#ffe9a6", fontFamily: CAPS, fontSize: "0.9em", letterSpacing: "0.1em", textTransform: "uppercase", verticalAlign: "0.06em" }}>{part}</span>;
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

// The Virtual Mary has circuit traces; the rest of the set uses flowing scrolls.
// LIQUID METAL (layer.liquid): quicksilver standing in a vessel, drawn live over the layer's own painted liquid.
//   mask   an image the size of the layer, opaque wherever liquid could be (the inside of the vessel)
//   box    { x, y, w, h } the part of the layer the mask's shape occupies, in %: only that much is drawn
//   level  where the surface rests, in % of the layer's height; cx, rx its middle and half-width there, in %
// It is a small simulation, not a loop: the surface is a spring that leans the way the card is tipped (the liquid
// keeps to its own level, as in a spirit level), overshoots and settles, and ripples while it is moving. The metal is
// painted each frame: a steel gradient, bright and dark bands that drift like reflections on chrome, the room's red
// on one side and a cold blue on the other, and the bright ellipse of the surface seen from just above.
function LiquidMetal({ spec, slide, scale }) {
  const ref = useRef(null);
  const bx = (spec.box.x / 100) * W, by = (spec.box.y / 100) * H, bw = (spec.box.w / 100) * W, bh = (spec.box.h / 100) * H;
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const stage = cv.closest(".rc-stage"), ctx = cv.getContext("2d");
    const dpr = Math.min(2, (typeof window !== "undefined" && window.devicePixelRatio) || 1);
    cv.width = Math.round(bw * dpr); cv.height = Math.round(bh * dpr);
    const y0 = ((spec.level - spec.box.y) / 100) * H, cx = ((spec.cx - spec.box.x) / 100) * W, rx = (spec.rx / 100) * W, LIMIT = spec.lean ?? 0.14;
    let a = 0, v = 0, last = performance.now(), raf = 0;
    // A band is laid down in four coats, a little wider than its core to narrow: a crisp, bright middle (what
    // makes it read as polished metal) with one soft step at the edge. Seven wide coats blended better and went milky.
    const band = (yc, amp, freq, phase, thick, rgb, alpha) => {
      const color = `rgba(${rgb},${(alpha * 0.8).toFixed(3)})`;
      for (let pass = 0; pass < 4; pass++) { const th = thick * (1.22 - pass * 0.27); ctx.beginPath();
        for (let x = -4; x <= bw + 4; x += 6) { const y = yc + amp * Math.sin(x * freq + phase) + amp * 0.45 * Math.sin(x * freq * 2.3 - phase * 1.7); if (x < 0) ctx.moveTo(x, y - th / 2); else ctx.lineTo(x, y - th / 2); }
        for (let x = bw + 4; x >= -4; x -= 6) { const y = yc + amp * Math.sin(x * freq + phase) + amp * 0.45 * Math.sin(x * freq * 2.3 - phase * 1.7); ctx.lineTo(x, y + th / 2 + th * 0.35 * Math.sin(x * 0.03 + phase)); }
        ctx.closePath(); ctx.fillStyle = color; ctx.fill(); }
    };
    const draw = (now) => {
      const dt = Math.min(0.033, (now - last) / 1000); last = now; const t = now / 1000;
      const tx = stage ? parseFloat(stage.style.getPropertyValue("--tx")) || 0 : 0;
      v += (-(a - -tx * LIMIT * 0.8) * 46 - v * 2.6) * dt; a += v * dt; a = Math.max(-LIMIT, Math.min(LIMIT, a)); // a slow, heavy slosh
      const amp = Math.min(3.2, Math.abs(v) * 16 + 0.35), slope = Math.tan(a);
      const surf = (x) => y0 + slope * (x - cx) + amp * Math.sin(x * 0.05 + t * 5.1) + amp * 0.55 * Math.sin(x * 0.11 - t * 7.3);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, bw, bh);
      ctx.save(); ctx.beginPath(); ctx.moveTo(-2, surf(-2)); for (let x = 4; x <= bw + 6; x += 6) ctx.lineTo(x, surf(x)); ctx.lineTo(bw + 2, bh + 2); ctx.lineTo(-2, bh + 2); ctx.closePath(); ctx.clip();
      const g = ctx.createLinearGradient(0, y0 - 14, 0, bh);
      g.addColorStop(0, "#f2f6fa"); g.addColorStop(0.1, "#98a2b0"); g.addColorStop(0.32, "#2b313c"); g.addColorStop(0.6, "#0e1117"); g.addColorStop(0.85, "#566170"); g.addColorStop(1, "#aab4c0");
      ctx.fillStyle = g; ctx.fillRect(-2, -2, bw + 4, bh + 4);
      const span = bh - y0, drift = t * 0.55 + tx * 1.6;
      ctx.globalCompositeOperation = "screen";
      band(y0 + span * 0.22, 9, 0.021, drift, span * 0.13, "235,242,250", 0.30);
      band(y0 + span * 0.52, 12, 0.017, -drift * 0.8 + 2, span * 0.09, "200,214,230", 0.22);
      band(y0 + span * 0.83, 7, 0.026, drift * 1.3 + 4, span * 0.10, "245,248,252", 0.30);
      const red = ctx.createRadialGradient(cx + rx * (0.62 - tx * 0.2), y0 + span * 0.45, 2, cx + rx * (0.62 - tx * 0.2), y0 + span * 0.45, rx * 0.75);
      red.addColorStop(0, "rgba(255,40,66,.55)"); red.addColorStop(1, "rgba(255,40,66,0)"); ctx.fillStyle = red; ctx.fillRect(0, 0, bw, bh);
      const blue = ctx.createRadialGradient(cx - rx * (0.66 + tx * 0.2), y0 + span * 0.5, 2, cx - rx * (0.66 + tx * 0.2), y0 + span * 0.5, rx * 0.6);
      blue.addColorStop(0, "rgba(110,185,255,.40)"); blue.addColorStop(1, "rgba(110,185,255,0)"); ctx.fillStyle = blue; ctx.fillRect(0, 0, bw, bh);
      ctx.globalCompositeOperation = "multiply";
      band(y0 + span * 0.36, 10, 0.019, drift * 0.9 + 1, span * 0.10, "40,46,60", 0.55);
      band(y0 + span * 0.69, 8, 0.023, -drift * 1.1 + 3, span * 0.08, "40,46,60", 0.50);
      ctx.globalCompositeOperation = "source-over"; ctx.restore();
      // the surface, seen from just above: a bright ellipse that leans with the liquid
      ctx.save(); ctx.translate(cx, y0 + amp * 0.3 * Math.sin(t * 5.1)); ctx.rotate(a);
      const top = ctx.createLinearGradient(0, -7, 0, 7); top.addColorStop(0, "#8e99a8"); top.addColorStop(0.45, "#eef3f8"); top.addColorStop(1, "#c3ccd7");
      ctx.beginPath(); ctx.ellipse(0, 0, rx * 1.04, 6.5, 0, 0, Math.PI * 2); ctx.fillStyle = top; ctx.fill();
      ctx.lineWidth = 1.2; ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(-rx * 0.2 + tx * rx * 0.25, -0.5, rx * 0.42, 2.2, 0, 0, Math.PI * 2); ctx.fillStyle = "rgba(255,255,255,.75)"; ctx.fill();
      ctx.restore();
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [spec, bw, bh]);
  const mask = { WebkitMaskImage: `url("${spec.mask}")`, maskImage: `url("${spec.mask}")`, WebkitMaskSize: `${W}px ${H}px`, maskSize: `${W}px ${H}px`, WebkitMaskPosition: `${-bx}px ${-by}px`, maskPosition: `${-bx}px ${-by}px`, WebkitMaskRepeat: "no-repeat", maskRepeat: "no-repeat" };
  return (
    <div aria-hidden="true" style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "none", transform: `${slide} scale(${scale})`, transition: "transform var(--ease, 500ms) ease-out" }}>
      <canvas ref={ref} style={{ position: "absolute", left: bx, top: by, width: bw, height: bh, ...mask }} />
    </div>
  );
}
// Fit real title glyphs after the local blackletter font loads; long names keep clear of the seal.
function CardTitle({ name, width, style }) {
  const ref = useRef(null);
  const [size, setSize] = useState(46);
  useEffect(() => {
    let live = true;
    document.fonts.ready.then(() => {
      if (!live || !ref.current) return;
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      ctx.font = `700 46px ${NAME}`;
      const lines = name.split("\n");
      const measured = Math.max(...lines.map(line => ctx.measureText(line).width));
      setSize(Math.min(lines.length > 1 ? 34 : 46, 46 * (width - 8) / Math.max(1, measured)));
    });
    return () => { live = false; };
  }, [name, width]);
  return <p ref={ref} data-card-title style={{ margin: 0, whiteSpace: "pre", textAlign: "center", fontFamily: NAME, fontWeight: 700, fontSize: size, lineHeight: name.includes("\n") ? 1.04 : 1.15, ...style }}>{name}</p>;
}

// Gold reflections follow the same pointer position as the mirrored title.
function MirrorValue({ uid, stageRef, x, y, value, textStyle }) {
  const gradientRef = useRef(null);
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const mx = parseFloat(stage.style.getPropertyValue("--mx") || "50");
      gradientRef.current?.setAttribute("gradientTransform", `translate(${(50 - mx) * 1.4} 0)`);
    };
    const observer = new MutationObserver(() => { if (!frame) frame = requestAnimationFrame(update); });
    observer.observe(stage, { attributes: true, attributeFilter: ["style"] });
    update();
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [stageRef]);
  return <>
    <defs><linearGradient ref={gradientRef} id={`${uid}-mirror-value`} gradientUnits="userSpaceOnUse" x1={x - 105} y1="0" x2={x + 105} y2="100" spreadMethod="reflect">
      <stop stopColor="#b97a00"/><stop offset=".20" stopColor="#ffd84a"/><stop offset=".37" stopColor="#fff6c4"/><stop offset=".48" stopColor="#e9b737"/><stop offset=".63" stopColor="#b97a00"/><stop offset=".82" stopColor="#ffe58a"/><stop offset="1" stopColor="#ffd84a"/>
    </linearGradient></defs>
    <text data-mirror-value x={x} y={y} style={{ ...textStyle, fill: `url(#${uid}-mirror-value)` }}>{value}</text>
  </>;
}

// Shared integrated parchment panel. Rules remain live text, with the same keyword
// and partner data for traders and assets; the original art and seal stay separate.
const sigOf = (t) => { let h = 5381; for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }; // the words a fit was made for
function IntegratedRules({ model: m, pearl = false, fullArt = false, left = 34, width = 444 }) {
  const panelRef = useRef(null);
  // THE RENDERED FIT, PINNED (2026-12-17; Michelle: "still getting some shifting of elements", Brent Crude). The live card fitted its words
  // in the viewer's browser, the picture in the renderer's, and a step apart (4%) the vulnerability ran to one line instead of two. Where
  // the renderer recorded this face's fit (fits3.js) for these same words, it is used as it is; the renderer itself always fits afresh.
  const fitSig = sigOf(`${m.text}|${m.flavor || ""}|${m.vul || ""}|${m.keyword?.effect || ""}`);
  const autofit = typeof window !== "undefined" && window.__RCANA_AUTOFIT;
  const pinned = !autofit && FIT3[m.id] && FIT3[m.id].sig === fitSig ? FIT3[m.id].fit : null;
  const [fit, setFit] = useState(pinned ?? 1);
  useEffect(() => { setFit(pinned ?? 1); }, [m.id, m.text, m.flavor, m.vul, pinned]);
  useEffect(() => {
    if (pinned != null) return;
    let live = true;
    document.fonts.ready.then(() => {
      const panel = panelRef.current;
      if (live && panel && panel.scrollHeight > panel.clientHeight + 1 && fit > 0.62) {
        setFit((value) => Math.max(0.62, value * 0.96)); // 0.72 until 2026-12-17: the Racehorse's flavor still ran out of the box at that floor
      }
    });
    return () => { live = false; };
  }, [fit, m.id, m.text, m.flavor, m.vul, pinned]);
  const total = m.text.length + (m.vul?.length || 0);
  const dense = !!m.vul && (total > 95 || m.text.length > 60);
  // A SYNERGY'S OWN LINE (2026-12-17; Michelle: "i have a flavor line that is going below its div", the Racehorse): the partner's sentence under the
  // Synergy pill takes a line of its own, so a card with one starts its rule smaller, sets the gaps closer, and lets the gaps and the medal
  // come down with the rest when the box still overflows (fit).
  const withEffect = !!(m.keyword && m.keyword.effect);
  const spacing = (dense || m.vul ? 3 : withEffect ? 4 : 7) * Math.max(fit, 0.75);
  const size = (fullArt ? (m.text.length > 150 ? 17 : 20) : m.vul ? (total > 230 ? 14 : total > 150 ? 16 : total > 95 ? 18 : 20) : (m.text.length > 150 ? 18 : m.text.length > 90 ? (withEffect ? 18 : 21) : (withEffect ? 20 : 24))) * fit;
  const keywordEnd = m.text.indexOf(":");
  const emphasizedLead = keywordEnd > 0 && keywordEnd < 24;
  const rule = { margin: 0, flexShrink: 0, textAlign: "center", fontFamily: BODY, letterSpacing: 0, lineHeight: 1.25, textWrap: "balance" };
  const pill = { display: "inline-flex", alignItems: "center", gap: 5, padding: "2px 9px", border: `1px solid ${GOLD}`, borderRadius: 20, background: INK, color: "#ffe9a6", fontFamily: CAPS, fontSize: 12, letterSpacing: ".1em", lineHeight: 1, whiteSpace: "nowrap" };
  return <div ref={panelRef} data-card-rules data-text-fit={fit} data-fit-sig={fitSig} data-fit-id={m.id} style={{ position: "absolute", left, top: 460, width, height: 124, display: "flex", flexDirection: "column", justifyContent: "center", gap: spacing, color: fullArt ? "#fff2d4" : "#24160a", ...(fullArt ? { textShadow: "0 2px 4px rgba(0,0,0,.85)" } : {}) }}>
    {m.keyword && <div data-card-keyword style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 9, flexShrink: 0 }}>
      <span style={{ ...pill, ...(m.keyword.star && pearl ? { borderColor: "transparent", background: `linear-gradient(${INK}, ${INK}) padding-box, ${PEARL_GRADIENT} border-box`, backgroundSize: "100% 100%, 220% 160%", backgroundPosition: `0 0, ${PEARL_POSITION}`, transition: "background-position var(--ease, 500ms) ease-out" } : m.keyword.star ? { borderColor: "transparent", background: `linear-gradient(${INK}, ${INK}) padding-box, linear-gradient(90deg, #ff5f6d, #ffc371, #f9f871, #5ee7a0, #4facfe, #b98cff, #ff5f6d) border-box` } : {}) }}>
        {m.keyword.syn ? <svg aria-hidden="true" viewBox="-10 -10 20 20" style={{ width: 14, height: 12, flex: "none" }}><circle cx="-3.4" cy="0" r="5" fill="none" stroke="currentColor" strokeWidth="2"/><circle cx="3.4" cy="0" r="5" fill="none" stroke="currentColor" strokeWidth="2"/></svg> : <svg aria-hidden="true" viewBox="-10 -10 20 20" style={{ width: 12, height: 12, flex: "none", ...(pearl ? { color: "#fff8df", filter: "drop-shadow(0 0 2px #d9eaff) drop-shadow(0 0 4px rgba(249,229,255,.55))", opacity: "calc(.82 + var(--lit, 0) * .18)" } : {}) }}>{m.keyword.star ? <polygon fill="currentColor" points={Array.from({ length: 16 }, (_, k) => { const r = k % 2 ? 4 : 9.6; const a = k * Math.PI / 8 - Math.PI / 2; return `${r * Math.cos(a)},${r * Math.sin(a)}`; }).join(" ")} /> : <ellipse cx="0" cy="-1" rx="8" ry="3.4" fill="none" stroke="currentColor" strokeWidth="2.4" />}</svg>}
        {m.keyword.name}
      </span>
      {m.keyword.syn && m.pair && <PairMedal pair={m.pair} size={Math.round((withEffect ? 32 : 36) * Math.max(fit, 0.8))} /* 22 until 2026-12-16: "too small to see" */ />}
      <span style={{ fontFamily: CAPS, fontSize: 11, lineHeight: 1.1, letterSpacing: ".08em", color: fullArt ? "#ffe08a" : "#7a4f00", textTransform: "uppercase", textAlign: "center" }}>{m.keyword.gift}</span>
    </div>}
    {m.keyword && m.keyword.effect && <p data-card-synergy-effect style={{ ...rule, marginTop: -2, fontSize: 12.5 * fit, color: fullArt ? "#ffe08a" : "#5a3e1a" }}>{m.keyword.effect}</p>}
    {m.text && <p data-card-main-rule style={{ ...rule, fontSize: size }}>{fullArt ? m.text.split(/(?<=[.!?])\s+(?=[A-Z])/).map((sentence, index) => <span key={index} style={{ display: "block", marginTop: index ? 5 : 0 }}><RulesText text={sentence} /></span>) : emphasizedLead ? <><strong style={{ color: "inherit", fontWeight: 700 }}><RulesText text={m.text.slice(0, keywordEnd + 1)} /></strong><RulesText text={m.text.slice(keywordEnd + 1)} /></> : <RulesText text={m.text} />}</p>}
    {m.vul && <p data-card-vulnerability style={{ ...rule, fontSize: 12.5 * fit, color: "#7a1414", borderTop: "1px solid #b9892f", paddingTop: spacing }}><span style={{ ...pill, fontSize: 10.5, background: "#9c1c1c", marginRight: 6 }}>VULNERABILITY</span>{m.vul}</p>}
    {/* Every category shares 16px italic flavor; only flavor-only cards use 20px.
        The panel fit factor reduces crowded layouts only when measured overflow requires it. */}
    {m.flavor && <>
      {m.text && <svg aria-hidden="true" data-card-divider viewBox="0 0 180 12" style={{ width: 180, height: 10, alignSelf: "center", flexShrink: 0 }}>
        <path d="M0 6 H75 M105 6 H180" fill="none" stroke={fullArt ? GILT : "#b9892f"} strokeWidth="1.6" />
        <path d="M90 0 L96 6 L90 12 L84 6 Z" fill={fullArt ? GILT : pearl ? "#196b70" : m.color} />
      </svg>}
      <p data-card-flavor style={{ ...rule, fontStyle: "italic", fontSize: (!m.text ? 20 : 16) * fit }}>{m.flavor}</p>
    </>}
  </div>;
}

// THE APPARITION KEYWORD: the name on the badge every apparition card wears, and the reminder beside it.
// One place to rename it.
// THE WHEEL (layer.spin, layer.tick). A throw turns the wheel from one angle to another along one eased curve; the
// pegs sit on the wedge lines, 45 degrees apart, so the moments a peg passes the flapper follow from the same numbers:
// at each one the flapper is pushed aside and drops back, fast at the throw and slower as the wheel runs down.
const SPIN_EASE = [0.16, 0.55, 0.12, 1];
function tickFrames(from, to) {
  const bez = (t, a, b) => 3 * (1 - t) * (1 - t) * t * a + 3 * (1 - t) * t * t * b + t * t * t;
  const when = (y) => { let lo = 0, hi = 1; for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (bez(mid, SPIN_EASE[1], SPIN_EASE[3]) < y) lo = mid; else hi = mid; } return bez((lo + hi) / 2, SPIN_EASE[0], SPIN_EASE[2]); };
  const at = [];
  for (let deg = Math.ceil((from - 22.5) / 45) * 45 + 22.5; deg < to; deg += 45) if (deg > from) at.push(when((deg - from) / (to - from)));
  const out = [{ offset: 0, rotate: "0deg" }];
  at.forEach((p, i) => { const before = i ? p - at[i - 1] : p, after = i < at.length - 1 ? at[i + 1] - p : 1 - p;
    const pre = Math.min(before * 0.45, 0.06), post = Math.min(after * 0.3, 0.0125), push = Math.min(19, 9 + before * 240);
    out.push({ offset: p - pre, rotate: "0deg" }, { offset: p, rotate: `${(-push).toFixed(1)}deg` }, { offset: p + post, rotate: "0deg" }); });
  out.push({ offset: 1, rotate: "0deg" });
  return out;
}

// The flapper's sound: one short wooden click for each peg, made here (no sound file), each set for the moment its peg
// passes (`times`, in seconds from now). Only a throw the player makes is heard: a browser plays nothing until the page
// has been clicked, and a card that clicked away by itself would be a nuisance. Returns how to silence what is left.
let wheelAudio = null, wheelNoise = null;
function wheelClicks(times) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    const ctx = wheelAudio || (wheelAudio = new AC()); if (ctx.state === "suspended") ctx.resume();
    if (!wheelNoise) { wheelNoise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.03), ctx.sampleRate); const d = wheelNoise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); }
    const out = ctx.createGain(); out.gain.value = 0.45; out.connect(ctx.destination);
    const t0 = ctx.currentTime + 0.03;
    times.forEach((s, i) => { const t = t0 + s, f = 1250 + ((i * 7) % 5) * 60;
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "triangle"; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.5, t + 0.03);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.06);
      const n = ctx.createBufferSource(), band = ctx.createBiquadFilter(), ng = ctx.createGain(); n.buffer = wheelNoise; band.type = "bandpass"; band.frequency.value = 2600; band.Q.value = 1.2; ng.gain.value = 0.7;
      n.connect(band); band.connect(ng); ng.connect(out); n.start(t); });
    return () => { try { out.gain.value = 0; out.disconnect(); } catch { /* already gone */ } };
  } catch { return null; }
}

export const APPARITION_KEYWORD = { name: "Epiphany", gift: "A Miracle" }; // it was "One more action, and a Miracle" until 2026-12-03 (THE CUT LIST)
export const SAVING_FACE_KEYWORD = { name: "Saving Face", gift: "Discard it to stop a disgrace" };
// FULL ART (data.fullArt, from the card's art file): the picture fills the frame from top to bottom. There
// is no text box: the rules, the flavor line and the name are set straight on the art, in white (the name in
// gold) with a dark outline, over a shade that deepens toward the foot of the card so they always read.
const FULL_ART_H = 678; // the window's height on a full-art card (470 on the others)
// The gold lettering (the name, the type) may be a clipped gradient, which an outline would cover: it gets a dark edge as a shadow.
const ON_ART_GILT = "drop-shadow(0 0 1.5px #0a0613) drop-shadow(0 0 1.5px #0a0613) drop-shadow(0 2px 4px rgba(5,3,12,.9))";
const ON_ART = { WebkitTextStroke: "3.2px #0a0613", paintOrder: "stroke fill", textShadow: "0 1px 5px rgba(5,3,12,.9)" };
function filigreeMarkup(model, metalColor) {
  const corner = model.id === "virtual-mary" ? `
    <g fill="none" stroke="${metalColor}" stroke-linejoin="round" stroke-linecap="round">
      <path stroke-width="1.45" d="M2 40 V18 L17 3 H28 L32 7 H38
        C45 7 47 2 43 1 C39 0 37 4 40 7 C47 14 54 5 61 4 Q65 3 69 4
        M2 30 L7 25 C12 20 19 23 17 28 C15 32 10 31 11 27
        M7 25 C1 36 11 42 6 51 L3 55 V59"/>
      <path stroke-width=".9" d="M2 11 V7 L7 2 H12 M21 12 H27 L31 16 H36"/>
      <circle cx="37.5" cy="16" r="1.5" stroke-width="1"/>
    </g>
    <path fill="${metalColor}" d="M15 9 Q15.5 14.5 20 15 Q15.5 16 15 21 Q14 16 10 15 Q14 14 15 9Z
      M62 4 Q67 0 74 2 Q70 6 62 4Z M3 57 L5 60 L3 63 L1 60Z"/>` : `
    <path d="M72 1 C54 1 46 10 35 8 C26 6 27 0 32 1 C37 2 35 6 32 5 M48 4 C30 15 16 4 8 18 C1 30 12 38 16 30 C18 24 10 22 10 27 M8 18 C0 29 6 46 1 58" fill="none" stroke="${metalColor}" stroke-width="1.35" stroke-linecap="round"/>
    <path d="M4 14 Q4 6 17 3 Q13 11 4 14 Z M22 18 L24 22 L22 26 L20 22 Z" fill="${metalColor}"/>`;
  const at = (transform) => `<g transform="${transform}">${corner}</g>`;
  // Small diamond links sit on the side rails, clear of every badge.
  const link = '<path d="M0 -16 Q0 -7 -3 0 Q0 7 0 16 Q0 7 3 0 Q0 -7 0 -16 Z"/>';
  return [
    model.topLeft ? "" : at("translate(19 19)"),
    model.plate ? "" : at("translate(493 19) scale(-1 1)"),
    model.corner ? "" : at("translate(13 697) scale(.85 -.85)"),
    `<g fill="${metalColor}"><g transform="translate(10 241)">${link}</g><g transform="translate(502 241)">${link}</g></g>`,
  ].join("");
}

// The metal, as one mask: every gold part of the frame, white on black. A foil
// shows through it. Written as markup so the same shapes serve the inline SVG
// <mask> (the still foils) and a CSS mask image (the mirror, which is a div so
// its gradients can follow the tilt).
function metalMaskMarkup(model, fullArt = false) {
  const plate = model.plate ? plateBox(model.plate.value, model.id, model.plate.caption) : null;
  const shapes = plate ? plateShapes(plate.w) : null;
  const drop = (at) => `<g transform="translate(${at.x},${at.y}) scale(${at.sx},${at.sy})"><path d="${DROP_OUTER}" fill="#000" stroke="#000" stroke-width="9" stroke-linejoin="round"/><path d="${DROP_OUTER}" fill="#fff"/></g>`;
  return [
    `<rect x="0" y="0" width="${W}" height="${H}" fill="#000"/>`,
    `<rect x="0" y="0" width="${W}" height="${H}" rx="24" fill="#fff"/>`,
    `<rect x="5" y="5" width="502" height="700" rx="19" fill="#000"/>`,
    // A full-art card has one window, the height of the card, and no text box.
    ...(fullArt ? [`<rect x="15" y="15" width="482" height="${FULL_ART_H + 2}" rx="11" fill="none" stroke="#fff" stroke-width="2"/>`] : [
    `<rect x="15" y="15" width="482" height="680" rx="11" fill="none" stroke="#fff" stroke-width="2"/>`,
    `<path d="M16 440 H496 M16 594 Q22 594 28 586 H484 Q490 594 496 594" fill="none" stroke="#fff" stroke-width="2"/>`]),

    model.topLeft?.shape === "drop" ? drop(TL_DROP) : "",
    model.topLeft?.shape === "coin" ? `<g transform="translate(${TL.x},${TL.y})"><circle cx="50" cy="50" r="49" fill="#000"/><circle cx="50" cy="50" r="45" fill="#fff"/></g>` : "",
    plate && integratedPlate(model) ? cornerPlateMask(plate) : plate ? `<g transform="translate(${plate.x},0)"><polygon points="${shapes.hull}" fill="#000"/><polygon points="${shapes.rim}" fill="#fff"/><polygon points="${shapes.field}" fill="#000"/>${model.plate.halo ? `<ellipse cx="${plate.cx}" cy="20" rx="30" ry="8" fill="none" stroke="#000" stroke-width="10"/><ellipse cx="${plate.cx}" cy="20" rx="30" ry="8" fill="none" stroke="#fff" stroke-width="5"/>` : ""}</g>` : "",
    model.corner?.shape === "drop" ? drop(BL_DROP) : "",
  ].join("");
}
// The same mask as a CSS image: opaque where the metal is, clear elsewhere.
function metalMaskUrl(model, fullArt = false) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><defs><mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}">${metalMaskMarkup(model, fullArt)}</mask></defs><rect width="${W}" height="${H}" fill="#fff" mask="url(#m)"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

// Holographic outer and inner rails plus section edges; keep stat badges in gold.
function pearlMaskUrl(model, fullArt) {
  const plate = model.plate ? plateBox(model.plate.value, model.id, model.plate.caption) : null;
  const content = `<rect x="2.5" y="2.5" width="507" height="705" rx="21.5" fill="none" stroke="white" stroke-width="5"/><rect x="15" y="15" width="482" height="${fullArt ? FULL_ART_H + 2 : 680}" rx="11" fill="none" stroke="white" stroke-width="2"/>`
    + (fullArt ? "" : '<path d="M16 440 H496 M16 594 Q22 594 28 586 H484 Q490 594 496 594" fill="none" stroke="white" stroke-width="2"/>')
    + (model.topLeft ? `<rect x="0" y="0" width="103" height="${model.topLeft.shape === "drop" ? 114 : 103}" fill="black"/>` : "")
    + (plate && integratedPlate(model) ? cornerPlateMask(plate) : plate ? `<g transform="translate(${plate.x},0)"><polygon points="${plateShapes(plate.w).hull}" fill="black"/><polygon points="${plateShapes(plate.w).rim}" fill="white"/><polygon points="${plateShapes(plate.w).field}" fill="black"/></g>` : "");
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><defs><mask id="p">${content}</mask></defs><rect width="${W}" height="${H}" fill="white" mask="url(#p)"/></svg>`)}")`;
}

// Parallax: how far a layer slides against the lean, as a % of the card, from
// the depth its art file gives it (z, negative = further back; the scene sits
// at about -68, the subject at about -22, props up to +118). The window is a box the
// art sits behind, so the deepest layer travels furthest. Kept inside the
// slack the art has past the window's edge (3%, plus the scene's overscale).
// Props in front of the window (positive z) slide the other way.
// LIGHTNING (layer.bolts: { cx, cy, rx, ry } an ellipse in % of the layer, with optional count and color): forks
// that leap outward from the ellipse's edge, each on its own clock. Drawn from a seeded sequence, so every
// render of the card draws the same forks. In px of the card (the layer covers it).
function boltPaths(spec) {
  let seed = 88; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const cx = (spec.cx / 100) * W, cy = (spec.cy / 100) * H, rx = (spec.rx / 100) * W, ry = (spec.ry / 100) * H, n = spec.count || 14;
  return Array.from({ length: n }, (_, i) => {
    const a = ((i + rnd() * 0.7) / n) * Math.PI * 2, ux = Math.cos(a), uy = Math.sin(a), px = -uy, py = ux;
    let x = cx + rx * ux * (0.94 + rnd() * 0.1), y = cy + ry * uy * (0.94 + rnd() * 0.1);
    const len = 58 + rnd() * 72, steps = 5; let d = `M${x.toFixed(1)} ${y.toFixed(1)}`, fork = "";
    for (let k = 1; k <= steps; k++) {
      const j = (rnd() - 0.5) * 22; x += (ux * len) / steps + px * j; y += (uy * len) / steps + py * j; d += ` L${x.toFixed(1)} ${y.toFixed(1)}`;
      if (k === 2) { const t = rnd() < 0.5 ? 0.6 : -0.6, fx = ux * Math.cos(t) - uy * Math.sin(t), fy = ux * Math.sin(t) + uy * Math.cos(t), fl = len * 0.42;
        fork = `M${x.toFixed(1)} ${y.toFixed(1)} L${(x + fx * fl * 0.5 + (rnd() - 0.5) * 9).toFixed(1)} ${(y + fy * fl * 0.5 + (rnd() - 0.5) * 9).toFixed(1)} L${(x + fx * fl).toFixed(1)} ${(y + fy * fl).toFixed(1)}`; }
    }
    const period = 1.7 + rnd() * 2.3;
    return { d: `${d} ${fork}`, period, delay: -rnd() * period };
  });
}
// A layer may name its own travel instead (layer.drift, in % of the card at full lean, positive for a layer in
// front of the window): the clamp above tops out at about z 75, so past that depth sets only the stacking order,
// and a layer meant to float clear of the figure (Connor's fire) needs more reach than the clamp allows. Give it
// only to a layer with that much slack past the window's edge.
const parallax = (layer) => layer.drift != null ? +(-layer.drift).toFixed(2) : +(Math.min(1.1, Math.max(-1.1, -(layer.z ?? 0) / 68)) * 2.6).toFixed(2);

// An apparition's lit halo (src/game/rcana/set/apparitions.js): a glow with
// turning rays behind her layer, and a glint that travels the ring over it.
// Both ride the layer's own parallax (`slide`). Faint at rest; --lit (0 at
// rest, 1 at full lean) brings them up.
function haloLight(app, slide, live) {
  const cx = (app.cx / 100) * W, cy = (app.cy / 100) * H, r = (app.r / 100) * W;
  const tall = app.ry ? ((app.ry / 100) * H) / r : 1; // an oval light (a mandorla) when ry is given
  const rest = app.rest ?? 0.3, peak = app.strength ?? 1;
  const ease = live ? "opacity var(--ease, 500ms) ease-out, transform var(--ease, 500ms) ease-out" : undefined;
  const disc = (R) => ({ position: "absolute", margin: 0, left: cx - R, top: cy - R * tall, width: R * 2, height: R * 2 * tall, borderRadius: "50%", pointerEvents: "none", mixBlendMode: "screen", transform: slide, transition: ease });
  // `hollow`: light only the aureole around her, leaving her figure as painted.
  const fade = app.hollow
    ? "radial-gradient(closest-side, transparent 38%, #000 62%, rgba(0,0,0,.6) 82%, transparent 100%)"
    : "radial-gradient(closest-side, #000 26%, rgba(0,0,0,.55) 60%, transparent 100%)";
  const ring = "radial-gradient(circle, transparent 50%, #000 62%, #000 86%, transparent 97%)";
  const rays = app.rays === false ? "" : `repeating-conic-gradient(from calc(var(--ry, 0deg) * 5 - var(--rx, 0deg) * 5), transparent 0deg, ${app.color} 2.5deg, transparent 5deg, transparent 15deg), `;
  const glow = app.glow === false ? null : (
    <div aria-hidden="true" style={{ ...disc(r * (app.spread ?? 3.4) * 0.7), opacity: `calc(${rest * peak} + var(--lit, 0) * ${(1 - rest) * peak})`, WebkitMaskImage: fade, maskImage: fade,
      backgroundImage: `${rays}radial-gradient(closest-side, ${app.color} 0%, ${app.color}${app.hollow ? "" : "99"} ${app.hollow ? 80 : 37}%, transparent ${app.hollow ? 100 : 88}%)` }} />
  );
  // `open`: the glint's ring is left open at the foot, over that many degrees, so it runs round her head and down to
  // her shoulders but does not cross her throat and chest, where there is no ring painted for it to ride.
  const half = (app.open || 0) / 2, gap = half ? `, conic-gradient(from 180deg, transparent ${Math.max(0, half - 12)}deg, #000 ${half + 12}deg, #000 ${360 - half - 12}deg, transparent ${Math.min(360, 360 - half + 12)}deg)` : "";
  const glint = app.glint === false ? null : (
    <div aria-hidden="true" style={{ ...disc(r * 1.35), opacity: "calc(.1 + var(--lit, 0) * .9)", WebkitMaskImage: ring + gap, maskImage: ring + gap, ...(gap ? { WebkitMaskComposite: "source-in", maskComposite: "intersect" } : null),
      backgroundImage: "conic-gradient(from calc(var(--ry, 0deg) * 11 + var(--rx, 0deg) * 11), transparent 0deg, rgba(255,255,255,.95) 26deg, transparent 62deg, transparent 180deg, rgba(255,255,255,.8) 206deg, transparent 242deg, transparent 360deg)" }} />
  );
  // `over`: she is painted INTO the layer (a silhouette in the scene, a scorch on a tortilla), so the light goes on top of it.
  return app.over ? { glow: null, glint: <>{glow}{glint}</> } : { glow, glint };
}

// How far the card leans, in degrees: under a mouse it follows the pointer's place on the card; under a
// finger or a pen it is DRAGGED, and turns much further, because a finger covers the card it is turning
// and there is no hover to explore with. A phone or tablet that reports its own tilt turns the card too.
const MAX_TILT = 18;        // mouse: the pointer at the card's edge
const MAX_TILT_TOUCH = 34;  // finger or pen: a full drag
const MAX_TILT_GYRO = 26;   // the device itself, tipped about 25 degrees
// Steering the card by tipping the phone or tablet is OFF (2026-11-23): it never came alive on a real iPad or
// iPhone, and the finger drag does the job. The code is kept; set this true to try it again (iOS will ask the
// person for motion access on their first tap of a live card).
const DEVICE_TILT = false;
const clamp1 = (v) => Math.max(-1, Math.min(1, v));
const MIRROR_TEXT = "repeating-linear-gradient(115deg, #b97a00 0%, #ffd84a 14%, #fff6c4 22%, #ffd84a 30%, #b97a00 46%, #ffe58a 60%, #b97a00 76%)";
// The engraving: two sets of hairlines crossing at right angles, one cut bright and one cut dark, laid over the mirror
// through the same metal mask (blend: overlay). In card units, so it scales with the card. One constant: change the
// pattern here and every engraved card changes.
const ENGRAVING = "repeating-linear-gradient(45deg, rgba(255,255,255,.85) 0 1.2px, rgba(255,255,255,0) 1.2px 6px), repeating-linear-gradient(-45deg, rgba(70,35,0,.7) 0 1.2px, rgba(0,0,0,0) 1.2px 6px)";

// THE TELEVISION (layer.screen): an advertisement, drawn live on a layer that is only a set's screen glass. The layer's own
// shape is the mask, so the picture keeps to the curved tube. `box` is the glass in % of the layer; `ad` is the copy:
// { kicker, kicker2, price, sub, burst, phone, name, lines: [..], fine }. The picture is laid out at 400 x 300 and scaled
// to the box. On the live card it runs a 15 second spot (the offer; "but wait"; the order screen; a blink of snow) under
// tape grain, scan lines, a tracking bar and a colour fringe. On a still it shows the offer, and nothing moves.
// After "But Wait!" by Gymnase (CodePen): the phases and the VHS overlays are that pen's idea; the code and copy are ours.
const AD_NOISE = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";
const AD_BURST = "polygon(50% 0%, 58% 15%, 72% 5%, 72% 22%, 89% 19%, 82% 34%, 99% 39%, 86% 50%, 99% 61%, 82% 66%, 89% 81%, 72% 78%, 72% 95%, 58% 85%, 50% 100%, 42% 85%, 28% 95%, 28% 78%, 11% 81%, 18% 66%, 1% 61%, 14% 50%, 1% 39%, 18% 34%, 11% 19%, 28% 22%, 28% 5%, 42% 15%)";
function AdScreen({ spec, src, live, uid, w, h }) {
  const ad = spec.ad || {}, box = spec.box || { x: 0, y: 0, w: 100, h: 100 }, T = spec.period || 15;
  const ink = "#f3e39a", shade = "#0b0820", fill = { position: "absolute", inset: 0 };
  const on = (name, shown) => ({ opacity: shown ? 1 : 0, ...(live ? { animation: `${name} ${T}s steps(1, end) infinite` } : null) });
  const txt = { position: "absolute", margin: 0, width: "100%", textAlign: "center", textTransform: "uppercase", textShadow: `.06em .07em 0 ${shade}`, whiteSpace: "nowrap" };
  return (
    <div aria-hidden="true" style={{ ...fill, WebkitMaskImage: `url(${src})`, maskImage: `url(${src})`, WebkitMaskSize: "100% 100%", maskSize: "100% 100%" }}>
      <style>{`@keyframes rc3-ad-a { 0% { opacity: 1; } 58% { opacity: 0; } }
        @keyframes rc3-ad-k1 { 0% { opacity: 1; } 33% { opacity: 0; } }
        @keyframes rc3-ad-k2 { 0% { opacity: 0; } 33% { opacity: 1; } 58% { opacity: 0; } }
        @keyframes rc3-ad-burst { 0% { opacity: 0; } 25% { opacity: 1; } 33% { opacity: 0; } }
        @keyframes rc3-ad-b { 0% { opacity: 0; } 58% { opacity: 1; } 94% { opacity: 0; } }
        @keyframes rc3-ad-snow { 0% { opacity: 0; } 94% { opacity: 1; } }
        @keyframes rc3-ad-throb { from { scale: .94; } to { scale: 1.08; } }
        @keyframes rc3-ad-grain { to { background-position: 560px 360px; } }
        @keyframes rc3-ad-track { 0%, 84% { translate: 0 304px; opacity: 0; } 85%, 97% { opacity: .9; } 100% { translate: 0 -16px; opacity: 0; } }
        @keyframes rc3-ad-jitter { 12% { translate: 0 1px; } 13%, 30% { translate: 0 0; } 31% { translate: .6px 0; } 33%, 71% { translate: 0 0; } 72% { translate: -.5px .3px; } 73% { translate: 0 0; } }
        @keyframes rc3-ad-glow { 0%, 100% { opacity: .55; } 8% { opacity: .9; } 21% { opacity: .5; } 37% { opacity: .85; } 52% { opacity: .6; } 68% { opacity: 1; } 81% { opacity: .5; } }`}</style>
      <svg width="0" height="0" style={{ position: "absolute" }}>
        <filter id={`${uid}tape`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feGaussianBlur stdDeviation=".7 .12" result="soft" />
          <feColorMatrix in="soft" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" /><feGaussianBlur stdDeviation="1.4 0" /><feOffset dx="1.4" result="red" />
          <feColorMatrix in="soft" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" /><feGaussianBlur stdDeviation="1.1 0" /><feOffset dx="-.8" result="blue" />
          <feColorMatrix in="soft" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="green" />
          <feBlend in="red" in2="green" mode="screen" /><feBlend in2="blue" mode="screen" />
        </filter>
      </svg>
      <div style={{ position: "absolute", left: `${box.x}%`, top: `${box.y}%`, width: `${box.w}%`, height: `${box.h}%`, overflow: "hidden", background: "#01035e" }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: 400, height: 300, transformOrigin: "0 0", transform: `scale(${((box.w / 100) * w / 400).toFixed(4)}, ${((box.h / 100) * h / 300).toFixed(4)})`, overflow: "hidden",
          fontFamily: '"Anton", "Arial Narrow", Arial, sans-serif', color: ink, letterSpacing: ".02em" }}>
          <div style={{ ...fill, filter: `url(#${uid}tape) saturate(1.4) contrast(.92) brightness(1.06)`, ...(live ? { animation: "rc3-ad-jitter 3.3s steps(1) infinite" } : null) }}>
            {/* The offer. */}
            <div style={{ ...fill, background: "radial-gradient(ellipse 70% 62% at 50% 42%, #3243f4, #1020d8 42%, #040ba8 72%, #01035e)", ...on("rc3-ad-a", true) }}>
              <p style={{ ...txt, top: 20, fontSize: 21, ...on("rc3-ad-k1", true) }}>{ad.kicker}</p>
              <p style={{ ...txt, top: 20, fontSize: 21, ...on("rc3-ad-k2", false) }}>{ad.kicker2}</p>
              <p style={{ ...txt, top: 62, fontSize: 104, lineHeight: 1, letterSpacing: 0 }}>{ad.price}</p>
              <p style={{ ...txt, top: 186, fontSize: 30 }}>{ad.sub}</p>
              <p style={{ ...txt, bottom: 16, padding: "5px 0 6px", fontSize: 17, fontFamily: '"Bebas Neue", "Anton", sans-serif', letterSpacing: ".06em", background: "linear-gradient(90deg, transparent, rgba(0,0,0,.55) 18% 82%, transparent)" }}>Call now <b style={{ fontSize: "1.45em", marginLeft: ".3em" }}>{ad.phone}</b></p>
              <div style={{ position: "absolute", top: 34, left: 262, width: 126, height: 126, rotate: "-12deg", ...on("rc3-ad-burst", false) }}>
                <div style={{ ...fill, display: "grid", placeItems: "center", ...(live ? { animation: "rc3-ad-throb .5s ease-in-out infinite alternate" } : null) }}>
                  <div style={{ ...fill, background: "radial-gradient(#ff3b22, #d8150f 70%)", clipPath: AD_BURST }} />
                  <p style={{ position: "relative", margin: 0, fontSize: 30, lineHeight: .95, textAlign: "center", textTransform: "uppercase", fontStyle: "italic", textShadow: `.06em .07em 0 ${shade}` }}>{(ad.burst || "But wait!").split(" ").map((wd, i) => <React.Fragment key={i}>{i ? <br /> : null}{wd}</React.Fragment>)}</p>
                </div>
              </div>
            </div>
            {/* The order screen. */}
            <div style={{ ...fill, background: "linear-gradient(#0b16dc, #0610d6 60%, #0208c4)", ...on("rc3-ad-b", false) }}>
              <p style={{ ...txt, top: 18, fontSize: 30 }}>{ad.name}</p>
              {(ad.lines || []).map((ln, i) => <p key={i} style={{ ...txt, top: 62 + i * 26, fontSize: 19, fontFamily: '"Bebas Neue", "Anton", sans-serif', letterSpacing: ".07em" }}>{ln}</p>)}
              <p style={{ ...txt, top: 142, fontSize: 60, lineHeight: 1, letterSpacing: 0 }}>{ad.phone}</p>
              <p style={{ ...txt, top: 216, fontSize: 20, fontFamily: '"Bebas Neue", "Anton", sans-serif', letterSpacing: ".07em" }}>Not available in stores</p>
              <p style={{ ...txt, top: 242, fontSize: 10, lineHeight: 1.35, whiteSpace: "normal", padding: "0 52px", boxSizing: "border-box", fontFamily: "Arial, sans-serif", fontWeight: 700, letterSpacing: 0 }}>{ad.fine}</p>
            </div>
          </div>
          {/* Between spots: snow. */}
          <div style={{ ...fill, background: "#6f737c", filter: "contrast(5) brightness(.85)", ...on("rc3-ad-snow", false) }}>
            <div style={{ ...fill, background: `${AD_NOISE} 0 0 / 96px`, ...(live ? { animation: "rc3-ad-grain .2s steps(4) infinite" } : null) }} />
          </div>
          {/* Tape: grain, a tracking bar that climbs the picture now and then, the head-switch noise along the bottom. */}
          {live && <div style={{ ...fill, background: `${AD_NOISE} 0 0 / 220px`, opacity: .24, mixBlendMode: "hard-light", animation: "rc3-ad-grain .48s steps(6) infinite" }} />}
          {live && <div style={{ ...fill, bottom: "auto", height: 12, background: `linear-gradient(transparent, rgba(255,255,255,.55) 35%, rgba(255,40,210,.45) 55%, transparent), ${AD_NOISE} 0 0 / 56px`, mixBlendMode: "screen", opacity: 0, animation: "rc3-ad-track 8.4s linear infinite" }} />}
          {live && <div style={{ ...fill, top: "auto", height: 6, background: `linear-gradient(transparent, rgba(255,255,255,.2) 40%, rgba(0,0,0,.5)), ${AD_NOISE} 0 0 / 48px`, mixBlendMode: "screen" }} />}
          {/* The tube: scan lines, a soft reflection, and the dark of the corners. */}
          <div style={{ ...fill, background: "repeating-linear-gradient(rgba(0,0,0,.24) 0 1.2px, transparent 1.2px 2.6px)" }} />
          <div style={{ ...fill, background: "radial-gradient(ellipse 50% 32% at 30% 16%, rgba(255,255,255,.1), transparent), radial-gradient(ellipse at center, transparent 52%, rgba(0,0,0,.7))" }} />
        </div>
      </div>
    </div>
  );
}


// Reuse the original diffraction foil inside the current frame's exact mask.
// Only this small child updates with tilt; artwork and typography stay out of the render loop.
function ApparitionFoil({ stageRef, scale, interactive, gold = false }) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !interactive) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const rx = parseFloat(stage.style.getPropertyValue("--rx")) || 0;
      const ry = parseFloat(stage.style.getPropertyValue("--ry")) || 0;
      setTilt(previous => previous.rx === rx && previous.ry === ry ? previous : { rx, ry });
    };
    const observer = new MutationObserver(() => { if (!frame) frame = requestAnimationFrame(update); });
    observer.observe(stage, { attributes: true, attributeFilter: ["style"] });
    update();
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [stageRef, interactive]);
  const flash = Math.min(1, Math.hypot(tilt.rx, tilt.ry) / 15);
  return <HoloFoilFrame tilt={tilt} scale={scale * 744 / W}
    options={{ windows: [
      { x0: 0.04, y0: 0.15, x1: 0.96, y1: 0.61, r: 0 },
      { x0: 0.04, y0: 0.63, x1: 0.96, y1: 0.81, r: 0 },
      { x0: 0.04, y0: 0.845, x1: 0.96, y1: 0.97, r: 0 },
    ], cornerRadius: 0, outerBand: false, chrome: 0,
      cell: 0.006, tiltGain: 1.35, exposure: 1.45, spectral: 1.2,
      mirror: 1.15, roughness: 1.35, base: 0.16, maxPixels: 600000,
      ...(gold ? { tint: [1, 0.72, 0.30], spectralTint: [1, 0.72 + flash * 0.18, 0.30 + flash * 0.50], spectral: 0.4 + flash * 1.5, mirror: 1.6, roughness: 2.5, base: 0.16, exposure: 1.1 } : {}) }}
    style={{ position: "absolute", inset: 0, width: W, height: H, opacity: gold ? 0.88 - flash * 0.24 : 0.88 }} />;
}

// `interactive` lets the card lean under the pointer (or a finger). The lean is
// written straight to CSS variables on the stage, never through React state, so
// following the pointer costs no re-render. Every metal tilts; the "mirror"
// metal also moves — its bands slide and a glare follows the pointer.
// THE SYNERGY LINE'S PORTRAIT (2026-12-16; Michelle: "the 'Synergy' text and pill are separated from the small icon positioned on the text box
// border"): the partner's medallion, small, inside the Synergy line, between the pill and the partner's name. It was on the text box's top edge, at
// the right, far from the words it belongs to.
function PairMedal({ pair, size = 22 }) {
  if (!pair) return null;
  return <span role="img" aria-label={pair.label} title={pair.label} style={{ position: "relative", flex: "none", display: "inline-grid", placeItems: "center", width: size, height: size, boxSizing: "border-box", borderRadius: "50%", border: `2px solid ${GOLD}`, background: INK, overflow: "hidden", verticalAlign: "middle", boxShadow: "0 1px 3px rgba(0,0,0,.35)" }}>
    <span style={{ gridArea: "1 / 1", fontFamily: CAPS, fontSize: size * 0.42, lineHeight: 1, letterSpacing: "0.04em", color: "#ffe9a6" }}>{pair.initials}</span>
    {pair.art && <img src={pair.art} alt="" onError={(e) => { e.currentTarget.style.display = "none"; }} style={pair.focus ? { position: "absolute", maxWidth: "none", width: `${pair.focus[2] * 100}%`, height: "auto", left: `calc(50% - ${pair.focus[0] * pair.focus[2] * 100}%)`, top: `calc(50% - ${pair.focus[1] * pair.focus[2] * FACE_TALL * 100}%)`, background: INK } : { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", background: INK }} />}
  </span>;
}

export default function RcanaCard3({ data, scale = 1, metal: metalProp = null, interactive = false, className = "", style }) {
  const metal = rcana3MetalFor(data, metalProp, "mirror");
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [ready, setReady] = useState(false);
  // LIVE 3D ART (data.live3d): mounted the first time the card is interactive, the one live card; paused
  // (not torn down) while it is turned over. A still card never opens a 3D canvas: it shows the poster layer.
  const [wasLive, setWasLive] = useState(false);
  useEffect(() => { if (interactive && data?.live3d) setWasLive(true); }, [interactive, data?.live3d]);
  const stageRef = useRef(null);
  // One place sets the pose: nx, ny run -1..1 (left..right, top..bottom) and `max` is the lean at 1.
  const pose = (nx, ny, max, ease) => {
    const el = stageRef.current;
    if (!el) return;
    el.style.setProperty("--mx", `${(50 + nx * 50).toFixed(1)}%`);
    el.style.setProperty("--my", `${(50 + ny * 50).toFixed(1)}%`);
    el.style.setProperty("--rx", `${(-ny * max).toFixed(2)}deg`);
    el.style.setProperty("--ry", `${(nx * max).toFixed(2)}deg`);
    el.style.setProperty("--tx", nx.toFixed(3));
    el.style.setProperty("--ty", ny.toFixed(3));
    el.style.setProperty("--lit", Math.min(1, Math.hypot(nx, ny) * 1.2).toFixed(3));
    el.style.setProperty("--ease", ease);
    at.current = { ax: nx * max, ay: ny * max };
  };
  const at = useRef({ ax: 0, ay: 0 }); // the lean now showing, in degrees: a drag picks up from it
  const drag = useRef(null);   // a finger or pen turning the card: { id, x, y, nx, ny, moved }
  const resting = useRef({ nx: 0, ny: 0 }); // where a drag leaves off, so the next one picks up from there
  const gyro = useRef(false);  // the device's own tilt is steering
  const released = useRef(false); // a drag has just ended with the device steering: its next pose glides in
  const lean = (e) => {
    const el = stageRef.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    if (e.pointerType === "mouse") { // the pointer's place on the card
      pose(clamp1(((e.clientX - box.left) / box.width - 0.5) * 2), clamp1(((e.clientY - box.top) / box.height - 0.5) * 2), MAX_TILT, "60ms");
      return;
    }
    if (e.type === "pointerdown") { // a finger or pen: start a drag, and keep it even when it leaves the card
      // It starts from the lean now showing (the device's own tilt may have set it), so the card does not jump under the finger.
      drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, nx: clamp1(at.current.ax / MAX_TILT_TOUCH), ny: clamp1(at.current.ay / MAX_TILT_TOUCH), moved: false };
      try { el.setPointerCapture(e.pointerId); } catch {}
      return;
    }
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (Math.hypot(dx, dy) > 8) d.moved = true;
    resting.current = { nx: clamp1(d.nx + dx / (box.width * 0.5)), ny: clamp1(d.ny + dy / (box.height * 0.5)) }; // half the card's width is a full turn
    // The pose is written once a frame, with NO easing: the finger already moves the card a frame at a time, and an
    // eased transition restarted on every touch event keeps WebKit (every iPad browser) animating without pause,
    // which it draws at reduced quality and stalls on as the tilted card's size on screen changes.
    if (!frame.current) frame.current = requestAnimationFrame(() => { frame.current = 0; if (drag.current && drag.current.id != null) pose(resting.current.nx, resting.current.ny, MAX_TILT_TOUCH, "0ms"); });
  };
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  const settle = (e) => {
    const el = stageRef.current;
    if (!el) return;
    if (e && e.pointerType !== "mouse" && e.type === "pointerleave" && drag.current) return; // a captured drag is still going
    drag.current = drag.current && e && e.type === "pointerup" ? { ...drag.current, id: null } : null;
    cancelAnimationFrame(frame.current); frame.current = 0;
    resting.current = { nx: 0, ny: 0 };
    if (gyro.current) { released.current = true; return; } // the device's tilt takes it from here, gently
    at.current = { ax: 0, ay: 0 };
    el.style.setProperty("--ease", "700ms");
    for (const v of ["--mx", "--my", "--rx", "--ry", "--tx", "--ty", "--lit"]) el.style.removeProperty(v);
  };
  // A drag that turned the card is not a tap: it must not also flip the card over.
  // THE WHEEL (layer.spin on the disc, layer.tick on its flapper). It is thrown, runs down and rests on a wedge; left
  // alone it throws itself again after a few seconds, and a click or tap on the wheel throws it at once, from wherever
  // it is, with the flapper's clicks heard (spin.sound: false for a silent wheel). Each throw is its own animation (the browser's animate()), so a new one can start mid-spin.
  const wheels = interactive && (data?.artLayers || []).some((l) => l.spin);
  const throwWheel = useRef(null);
  useEffect(() => {
    const root = stageRef.current, disc = root?.querySelector("[data-spin]"), flap = root?.querySelector("[data-tick]");
    if (!wheels || !disc || !disc.animate) return;
    let angle = 0, run = null, ticking = null, hush = null, timer = 0, alive = true;
    const sound = (data?.artLayers || []).find((l) => l.spin)?.spin.sound !== false;
    const showing = () => { const m = /(-?[\d.]+)deg/.exec(getComputedStyle(disc).rotate || ""); return m ? parseFloat(m[1]) : angle; };
    const toss = (hard) => {
      clearTimeout(timer);
      const from = (((run ? showing() : angle) % 360) + 360) % 360;
      run?.cancel(); ticking?.cancel(); hush?.(); hush = null;
      const to = Math.round((from + ((hard ? 2.6 : 1.9) + Math.random() * 1.2) * 360) / 45) * 45; // rests on a wedge
      const ms = 2600 + (to - from) * 2.6;
      disc.style.rotate = `${to % 360}deg`; // where it rests once the throw is over
      const mine = run = disc.animate([{ rotate: `${from}deg` }, { rotate: `${to}deg` }], { duration: ms, easing: `cubic-bezier(${SPIN_EASE.join(",")})` });
      const ticks = tickFrames(from, to);
      if (flap) ticking = flap.animate(ticks, { duration: ms, easing: "linear" });
      if (hard && sound) hush = wheelClicks(ticks.filter((k) => k.rotate !== "0deg").map((k) => (k.offset * ms) / 1000));
      angle = to % 360;
      mine.onfinish = () => { if (!alive || run !== mine) return; run = null; timer = setTimeout(() => toss(false), 3200 + Math.random() * 2600); };
    };
    throwWheel.current = () => toss(true);
    timer = setTimeout(() => toss(false), 900);
    return () => { alive = false; clearTimeout(timer); run?.cancel(); ticking?.cancel(); hush?.(); throwWheel.current = null; disc.style.rotate = ""; };
  }, [wheels, data?.id]);
  // A click that ends a drag is not a click. A click on the wheel throws the wheel, and goes no further (so it does
  // not turn the card over, RcanaFlipCard); a click anywhere else on the card passes on as before.
  const swallowDragClick = (e) => { const d = drag.current; drag.current = null; if (d && d.moved) { e.stopPropagation(); e.preventDefault(); return; }
    const hit = throwWheel.current && stageRef.current?.querySelector("[data-spin-hit]");
    if (hit) { const b = hit.getBoundingClientRect(); if (Math.hypot(e.clientX - (b.left + b.width / 2), e.clientY - (b.top + b.height / 2)) <= b.width / 2) { e.stopPropagation(); throwWheel.current(); } } };
  // A BOBBLE (layer.bobble: { x, y } the foot of the spring, in % of the layer): a head on a spring. It is a real
  // spring, stepped each frame and written to --bob on the stage: the head leans the way the card is tipped,
  // overshoots, and wobbles to rest; left alone, it takes a small nod every few seconds. Live card only.
  const bobbles = interactive && (data?.artLayers || []).some((l) => l.bobble);
  useEffect(() => {
    const el = stageRef.current;
    if (!bobbles || !el) return;
    const calm = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let a = 0, v = 0, last = performance.now(), nextNod = last + 1200, raf = 0;
    const step = (now) => {
      const dt = Math.min(0.033, (now - last) / 1000); last = now;
      const tx = parseFloat(el.style.getPropertyValue("--tx")) || 0;
      if (!calm && now > nextNod) { v += (Math.random() < 0.5 ? -1 : 1) * (26 + Math.random() * 22); nextNod = now + 2600 + Math.random() * 3200; }
      v += (-(a - tx * 9) * 120 - v * 3.4) * dt; a += v * dt; // stiffness 120, damping 3.4: about 1.7 swings a second, at rest in two
      el.style.setProperty("--bob", `${a.toFixed(2)}deg`);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(raf); el.style.removeProperty("--bob"); };
  }, [bobbles]);
  // THE VISIT'S PIXELS (layer.visit.pixels: { min, max, rest }): her block size follows the tilt in whole steps, from min
  // (tipped fully forward: sharp) through rest to max (tipped fully back). One filter, re-cut here whenever the step
  // changes; the tilt is eased first so the steps are walked through, never jumped.
  const visits = interactive ? (data?.artLayers || []).filter((l) => l.visit && l.visit.pixels) : [];
  const visitKey = visits.map((l) => l.id).join(",");
  useEffect(() => {
    const el = stageRef.current;
    if (!visitKey || !el) return;
    let ty = 0, raf = 0; const shown = {};
    const step = () => {
      const want = parseFloat(el.style.getPropertyValue("--ty")) || 0;
      ty += (want - ty) * 0.12;
      for (const l of visits) {
        const q = l.visit.pixels, min = q.min ?? 1, max = q.max ?? 20, rest = q.rest ?? 4, reach = q.reach ?? 0.5;
        const size = Math.round(ty < 0 ? rest + (max - rest) * Math.min(1, -ty / (q.back ?? 0.8)) : rest + (min - rest) * Math.min(1, ty / reach));
        if (shown[l.id] === size) continue;
        shown[l.id] = size;
        const f = el.querySelector(`[data-visit-pix="${l.id}"]`), img = el.querySelector(`[data-visit-img="${l.id}"]`);
        if (!f || !img) { shown[l.id] = null; continue; }
        const [flood, tile, , , grow] = f.children;
        flood.setAttribute("x", size / 2 - 0.5); flood.setAttribute("y", size / 2 - 0.5);
        tile.setAttribute("width", size); tile.setAttribute("height", size); grow.setAttribute("radius", size / 2);
        img.style.filter = size <= 1 ? "none" : `url(#${f.id})`; // one-pixel blocks are the picture itself
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [visitKey]);
  // FACETS (layer.facets): light that rolls round a layer, after the first frame's flame on Connor's card. Each facet is a
  // patch of the layer that faces its own way (its place round the layer's middle). A light circles slowly on its own, and the
  // tilt pushes it; a facet flares as the light comes round to face it and dies as it passes, so the glow travels from
  // tongue to tongue instead of the whole layer brightening at once.
  const faceted = interactive ? (data?.artLayers || []).filter((l) => l.facets) : [];
  const facetKey = faceted.map((l) => l.id).join(",");
  useEffect(() => {
    const el = stageRef.current;
    if (!facetKey || !el) return;
    const calm = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, tx = 0, ty = 0; const t0 = performance.now();
    const step = (now) => {
      tx += ((parseFloat(el.style.getPropertyValue("--tx")) || 0) - tx) * 0.15; ty += ((parseFloat(el.style.getPropertyValue("--ty")) || 0) - ty) * 0.15;
      for (const l of faceted) { const F = l.facets, turn = calm ? 0 : ((now - t0) / 1000 / (F.period || 4.5)) * Math.PI * 2, idle = F.idle ?? 0.62;
        const lx = Math.cos(turn) * idle + tx * (F.tilt ?? 1), ly = Math.sin(turn) * idle + ty * (F.tilt ?? 1);
        el.querySelectorAll(`[data-facet="${l.id}"]`).forEach((n) => { const d = (lx * +n.dataset.ax + ly * +n.dataset.ay - (F.peak ?? 0.62)) / (F.rough ?? 0.3);
          n.style.opacity = ((F.rest ?? 0.06) + Math.exp(-0.5 * d * d) * (F.strength ?? 1)).toFixed(3); }); }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [facetKey]);
  // A finger on the live card turns the card; it must not scroll the page under it. touch-action: none on
  // the stage says so, but WebKit loses that inside the flip card's 3D-transformed faces, so the touch
  // moves are also refused outright (a non-passive listener; React's own touch handlers are passive).
  useEffect(() => {
    const el = stageRef.current;
    if (!interactive || !el) return;
    const hold = (ev) => { if (ev.cancelable) ev.preventDefault(); };
    el.addEventListener("touchmove", hold, { passive: false });
    return () => el.removeEventListener("touchmove", hold);
  }, [interactive]);
  // THE DEVICE'S OWN TILT (phones and tablets): tipping the device leans the card, about its resting hold,
  // which drifts slowly to wherever the device is being held. A drag overrides it while it lasts. Browsers
  // that ask permission for motion (iOS Safari) are asked on the first touch of a live card; a refusal, or
  // a device with no sensor, simply leaves the drag.
  useEffect(() => {
    if (!DEVICE_TILT || !interactive || typeof window === "undefined" || !("DeviceOrientationEvent" in window)) return;
    if (!window.matchMedia || !window.matchMedia("(pointer: coarse)").matches) return;
    // Three things keep the card calm in the hand. The readings are smoothed, because a sensor at rest still
    // jitters by a fraction of a degree and every jitter would redraw the card. Near the resting hold there is a
    // dead zone (about a degree and a half) where the card sits exactly flat: flat is the one pose the browser
    // draws pin-sharp, and a card forever a hair off flat looks soft. And the resting hold itself drifts only
    // very slowly while the card is tipped (over half a minute), so a tilt that is held stays held instead of
    // creeping back to the middle; close to flat it follows faster, which keeps flat where the hands are.
    let base = null, smooth = null, shown = { nx: 0, ny: 0 }, live = true;
    const DEAD = 0.06, DRIFT = 0.0005, DRIFT_FLAT = 0.004, SMOOTH = 0.22;
    const onTilt = (ev) => {
      if (ev.gamma == null || ev.beta == null) return;
      const turned = ((window.screen?.orientation?.angle ?? window.orientation ?? 0) + 360) % 360; // landscape swaps the axes
      const lr = turned === 90 ? ev.beta : turned === 270 ? -ev.beta : ev.gamma, fb = turned === 90 ? -ev.gamma : turned === 270 ? ev.gamma : ev.beta;
      if (!base) { base = { lr, fb }; smooth = { lr, fb }; }
      smooth.lr += (lr - smooth.lr) * SMOOTH; smooth.fb += (fb - smooth.fb) * SMOOTH;
      const drift = Math.hypot(smooth.lr - base.lr, smooth.fb - base.fb) / 25 < DEAD * 2 ? DRIFT_FLAT : DRIFT; // within about three degrees of flat, settle to flat in a few seconds
      base.lr += (smooth.lr - base.lr) * drift; base.fb += (smooth.fb - base.fb) * drift;
      gyro.current = true;
      if (drag.current && drag.current.id != null) return;
      let nx = (smooth.lr - base.lr) / 25, ny = (smooth.fb - base.fb) / 25;
      const m = Math.hypot(nx, ny);
      if (m < DEAD) { nx = 0; ny = 0; } else { const k = Math.min(1, (m - DEAD) / (1 - DEAD)) / m; nx *= k; ny *= k; } // the dead zone, eased out of so there is no step at its edge
      nx = clamp1(nx); ny = clamp1(ny);
      if (!released.current && Math.abs(nx - shown.nx) < 0.004 && Math.abs(ny - shown.ny) < 0.004) return; // nothing worth a redraw
      shown = { nx, ny };
      pose(nx, ny, MAX_TILT_GYRO, released.current ? "450ms" : "0ms"); released.current = false; // already smoothed above: no easing to restart every reading
    };
    const listen = () => { if (live) window.addEventListener("deviceorientation", onTilt); };
    const DOE = window.DeviceOrientationEvent;
    // Browsers that ask permission for motion (every iPhone and iPad browser) only let a page ask from inside a
    // finished tap: the END of a touch or a click. A touch that has only just begun does not count, and asking
    // then is refused without the person ever seeing the question. So the card asks when a touch on it ends, and
    // keeps asking on later taps until the browser has put the question (granted or denied); a refusal for want
    // of a gesture is not an answer.
    let ask = null; const el = stageRef.current; const ASK_ON = ["touchend", "pointerup", "click"];
    const stopAsking = () => { if (ask) for (const t of ASK_ON) el?.removeEventListener(t, ask); };
    if (typeof DOE.requestPermission === "function") {
      let asking = false;
      ask = () => {
        if (asking) return; asking = true;
        let answer; try { answer = DOE.requestPermission(); } catch { asking = false; return; }
        Promise.resolve(answer).then((state) => { stopAsking(); if (state === "granted") listen(); }).catch(() => { asking = false; });
      };
      for (const t of ASK_ON) el?.addEventListener(t, ask);
    } else listen();
    return () => { live = false; gyro.current = false; window.removeEventListener("deviceorientation", onTilt); stopAsking(); };
  }, [interactive]);
  const layers = data?.artLayers || [];
  const sources = layers.map((l) => l.src).filter(Boolean).join("|");

  // Flag the card ready once its pictures have decoded (the face renderer waits for this).
  useEffect(() => {
    let live = true;
    setReady(false);
    const load = (src) => new Promise((resolve) => { const im = new window.Image(); im.onload = im.onerror = resolve; im.src = src; });
    const timer = setTimeout(() => live && setReady(true), 6000);
    Promise.all([...sources.split("|").filter(Boolean), SEAL].map(load)).then(() => { if (live) { clearTimeout(timer); setReady(true); } });
    return () => { live = false; clearTimeout(timer); };
  }, [sources]);

  if (!data) return null;
  const m = rcana3Model(data);
  // With a triangle in the text box, the rules sit in a narrower column to its right.
  // data.textBox (a full-art card's art file): { dx, w } slides the words sideways and narrows the rules line, to clear something in the picture.
  const tri = !!m.attrs; const tx = (tri ? 162 : 50) + (data.fullArt && data.textBox ? data.textBox.dx || 0 : 0), tw = tri ? 304 : 412, rw = data.fullArt && data.textBox && data.textBox.w ? data.textBox.w : tw;
  const cw = 744 * scale;
  const foil = FOILS[metal] || null;
  const engraved = metal === "engraved"; // the mirror, with the engraving over it
  const pearl = metal === "pearl";
  // The apparition finish keeps a gold substrate with rainbow flashes on tilt.
  const goldApparition = pearl;
  const mirror = metal === "mirror" || engraved || pearl;
  const apparition = APPARITIONS[data.id] || null;
  const fullArt = !!data.fullArt, artH = fullArt ? FULL_ART_H : 470;
  const plate = m.plate ? plateBox(m.plate.value, m.id, m.plate.caption) : null;
  const shapes = plate ? plateShapes(plate.w) : null;
  const plateColor = PLATE_TONE[m.plate?.tone] || m.color;
  const plateShades = {
    "#315c3c": ["#24654d", "#104733", "#092d23"],
    "#9c1c1c": ["#8d2934", "#641923", "#390f19"],
    "#155b60": ["#23666a", "#10494e", "#082d33"],
    "#38477e": ["#43558b", "#29365f", "#171f3b"],
  }[plateColor] || [plateColor, plateColor, INK];
  // Equal side reserves keep the type and title centered, clear of both corner badges.
  const hasLeftBadge = m.corner?.shape === "drop" || (m.corner?.shape === "die" && m.topLeft);
  const nameLeft = Math.max(fullArt ? 110 : 94, hasLeftBadge ? 96 : 0, m.corner?.shape === "die" && !m.topLeft ? 120 : 0); // a Trader's d8 at the foot (2026-12-17): the name keeps clear of it, both sides alike
  const nameWidth = W - nameLeft * 2;
  // Rules and flavor are set in spaced capitals, so they run wide: size by length to hold three or four lines.
  const textSize0 = (m.text.length <= 60 ? 17 : m.text.length <= 100 ? 14 : 12.5) * (tri ? 0.9 : 1);
  // ROOM FOR THE RULES (2026-12-01): a Trader's text column is narrow, and a keyword line (Synergy, Epiphany) and a flavor line
  // each take some of its height. Where the rules would not fit (Eugene's four lines ran up under his Synergy line), the leading
  // is tightened first and then the size comes down, half a point at a time. A card whose text already fits is unchanged.
  // A TRADER'S VULNERABILITY (2026-12-08). With the three traits out there are no discs, so a Trader's rule has the whole width of the
  // box, like every other card's. At the foot of the box the vulnerability is one labelled line (two where it is long): a red pill
  // that says what it is, and the words in the same red. The Trader's own line of flavor sits under it on a single line, a size
  // smaller where it is long, with no divider over it: the pill is the break. A Trader with no vulnerability (The Octobot) keeps
  // the plain layout. VUL_FOOT is where the foot ends, just inside the box's inner rule.
  const vul = !fullArt && m.vul ? m.vul : null;
  const VUL_FOOT = 583, VUL_LINE = 15.5, VUL_SIZE = vul && vul.length > 62 ? 11 : 11.5;
  const vulLines = vul && vul.length * VUL_SIZE * 0.8 + 136 > tw ? 2 : 1;
  const vulFoot = vul ? vulLines * VUL_LINE + (m.flavor ? 19 : 0) : 0;
  const textRoom = vul ? VUL_FOOT - (m.keyword ? 476 : 462) - vulFoot - 4 : (m.flavor ? 74 : 118) - (m.keyword ? 13 : 0);
  const linesAt = (size) => Math.ceil((m.text.length * size * 0.82) / (rw * 0.94));
  let textSize = textSize0, textLead = 1.45;
  if (!fullArt && linesAt(textSize) * textSize * textLead > textRoom) { textLead = 1.3; while (textSize > 10 && linesAt(textSize) * textSize * textLead > textRoom) textSize -= 0.5; }
  const giltText = pearl && !goldApparition ? { color: "transparent", ...PEARL_SURFACE, WebkitBackgroundClip: "text", backgroundClip: "text" } : metal === "rainbow" ? { color: "transparent", backgroundImage: RAINBOW_TEXT, WebkitBackgroundClip: "text", backgroundClip: "text" }
    : mirror ? { color: "transparent", backgroundImage: MIRROR_TEXT, backgroundSize: "260% 100%", backgroundPosition: "calc(50% + (50% - var(--mx, 50%)) * 1.6) 50%", WebkitBackgroundClip: "text", backgroundClip: "text" }
    : { color: GILT };
  // FLAVOR ONLY (2026-12-07): an Asset with no rule of its own (Tech Stock, Blue Chip) has no rules line, so its flavor line is set in
  // the middle of the box, a size larger, with no divider over it.
  const flavorOnly = !fullArt && !tri && !m.text && !!m.flavor;
  const abs = { position: "absolute", margin: 0 };
  const num = (size, fill = INK, extra = {}) => ({ fontFamily: NUM, fontSize: size, fill, textAnchor: "middle", ...extra });

  return (
    <div
      ref={stageRef}
      className={`rc-stage rc3-stage ${className}`}
      style={{ position: "relative", width: cw, height: (cw * H) / W, perspective: interactive ? cw * 2.6 : undefined, touchAction: interactive ? "none" : undefined,
        // A finger resting on the card must not start a text selection, the image callout or the tap highlight: on iOS each one stalls the drag.
        ...(interactive ? { userSelect: "none", WebkitUserSelect: "none", WebkitTouchCallout: "none", WebkitTapHighlightColor: "transparent" } : null), ...style }}
      onPointerMove={interactive ? lean : undefined}
      onPointerDown={interactive ? lean : undefined}
      onPointerLeave={interactive ? settle : undefined}
      onPointerUp={interactive ? (e) => { if (e.pointerType !== "mouse") settle(e); } : undefined}
      onPointerCancel={interactive ? settle : undefined}
      onClickCapture={interactive ? swallowDragClick : undefined}
    >
      <div style={{ position: "absolute", inset: 0, transform: interactive ? "rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg))" : undefined, transition: "transform var(--ease, 500ms) ease-out", willChange: interactive ? "transform" : undefined }}>
      <style>{`@import url("https://fonts.googleapis.com/css2?family=Anton&family=Bebas+Neue&family=Grenze+Gotisch:wght@800&family=Spectral:ital,wght@0,400;0,700;1,400&display=swap");
        @font-face { font-family: 'RL80 Blackletter'; src: url('/fonts/RL80Blackletter-Bold.ttf') format('truetype'); font-weight: 700; font-style: normal; font-display: swap; }
        @keyframes rc3-flicker { 0%, 100% { scale: 1 1; rotate: 0deg; opacity: .93; filter: brightness(1); } 13% { scale: 1.03 1.07; rotate: -1.5deg; opacity: 1; filter: brightness(1.12); } 27% { scale: .98 .95; rotate: 1deg; opacity: .86; filter: brightness(.95); } 41% { scale: 1.02 1.05; rotate: 2deg; opacity: 1; filter: brightness(1.08); } 58% { scale: .99 .97; rotate: -1deg; opacity: .9; filter: brightness(1); } 74% { scale: 1.04 1.09; rotate: .5deg; opacity: 1; filter: brightness(1.15); } 88% { scale: .98 .96; rotate: -2deg; opacity: .88; filter: brightness(.97); } }
        @keyframes rc3-glint { 0%, 100% { scale: 0; rotate: -20deg; opacity: 0; } 5% { opacity: 1; } 12% { scale: 1; rotate: 12deg; opacity: 1; } 26% { scale: 0; rotate: 40deg; opacity: 0; } }
        @keyframes rc3-bolt { 0%, 100% { opacity: 0; } 2% { opacity: 1; } 4% { opacity: .35; } 6% { opacity: 1; } 11% { opacity: .85; } 16% { opacity: 0; } }
        @keyframes rc3-crackle { 0%, 100% { filter: brightness(1); } 6% { filter: brightness(1.22); } 8% { filter: brightness(1); } 31% { filter: brightness(1); } 33% { filter: brightness(1.16); } 36% { filter: brightness(1.02); } 60% { filter: brightness(1); } 62% { filter: brightness(1.28); } 64% { filter: brightness(1.04); } 66% { filter: brightness(1.2); } 70% { filter: brightness(1); } }
        @keyframes rc3-blaze { 0%, 100% { scale: 1 1; filter: brightness(1) saturate(1); } 11% { scale: 1.012 1.03; filter: brightness(1.14) saturate(1.1); } 24% { scale: .995 .985; filter: brightness(.93) saturate(1); } 39% { scale: 1.02 1.045; filter: brightness(1.2) saturate(1.15); } 53% { scale: 1 1.01; filter: brightness(.98) saturate(1); } 68% { scale: 1.015 1.035; filter: brightness(1.16) saturate(1.1); } 84% { scale: .99 .98; filter: brightness(.9) saturate(.97); } }
        @keyframes rc3-flare { 0%, 100% { opacity: .08; } 9% { opacity: .95; } 15% { opacity: .3; } 21% { opacity: .8; } 34% { opacity: .1; } 55% { opacity: .15; } 63% { opacity: 1; } 70% { opacity: .2; } 86% { opacity: .55; } }
        @keyframes rc3-ripple { 0% { scale: .12; opacity: 0; } 10% { opacity: .75; } 60% { opacity: .3; } 100% { scale: 1.55; opacity: 0; } }
        @keyframes rc3-sway { 0%, 100% { scale: 1 1; translate: 0 0; } 30% { scale: 1.004 1.012; translate: .25% 0; } 65% { scale: 1 1.02; translate: -.3% 0; } }
        @keyframes rc3-glitch { 0%, 100% { translate: 0 0; opacity: var(--go); filter: var(--gp); clip-path: none; } 11% { translate: calc(var(--gs) * -1) 0; opacity: calc(var(--go) * .6); filter: var(--gp) brightness(1.5) saturate(.4); clip-path: none; } 12.5% { translate: var(--gs) 0; opacity: var(--go); filter: var(--gp) hue-rotate(40deg); clip-path: inset(calc(var(--gt) + var(--gh) * 0.22) 0 calc(100% - var(--gt) - var(--gh) * 0.71) 0); } 14% { translate: 0 0; opacity: var(--go); filter: var(--gp); clip-path: none; } 47% { translate: 0 0; opacity: calc(var(--go) * .35); filter: var(--gp) brightness(1.8) blur(1px); clip-path: none; } 48.5% { translate: calc(var(--gs) * .6) 0; opacity: calc(var(--go) * .8); filter: var(--gp); clip-path: inset(calc(var(--gt) + var(--gh) * 0) 0 calc(100% - var(--gt) - var(--gh) * 0.58) 0); } 50% { translate: 0 0; opacity: var(--go); filter: var(--gp); clip-path: none; } 78% { translate: calc(var(--gs) * -.5) 0; opacity: calc(var(--go) * .7); filter: var(--gp) saturate(.3) brightness(1.3); clip-path: none; } 79.5% { translate: 0 0; opacity: var(--go); filter: var(--gp); clip-path: none; } }
        @keyframes rc3-glitch-ghost { 0%, 100% { opacity: 0; translate: 0 0; clip-path: none; } 11% { opacity: .85; translate: calc(var(--gs) * 2) 0; clip-path: inset(calc(var(--gt) + var(--gh) * 0.08) 0 calc(100% - var(--gt) - var(--gh) * 0.3) 0); } 12.5% { opacity: .7; translate: calc(var(--gs) * -2.4) 0; clip-path: inset(calc(var(--gt) + var(--gh) * 0.55) 0 calc(100% - var(--gt) - var(--gh) * 0.8) 0); } 14% { opacity: 0; translate: 0 0; clip-path: none; } 47% { opacity: .8; translate: calc(var(--gs) * -1.6) 0; clip-path: inset(calc(var(--gt) + var(--gh) * 0.34) 0 calc(100% - var(--gt) - var(--gh) * 0.5) 0); } 48.5% { opacity: .75; translate: calc(var(--gs) * 3) 0; clip-path: inset(calc(var(--gt) + var(--gh) * 0.7) 0 calc(100% - var(--gt) - var(--gh) * 0.96) 0); } 50% { opacity: 0; translate: 0 0; clip-path: none; } 78% { opacity: .6; translate: calc(var(--gs) * 1.2) 0; clip-path: inset(calc(var(--gt) + var(--gh) * 0.02) 0 calc(100% - var(--gt) - var(--gh) * 0.2) 0); } 79.5% { opacity: 0; translate: 0 0; clip-path: none; } }
        @keyframes rc3-scan { from { background-position: 0 0; } to { background-position: 0 12px; } }
        @keyframes rc3-mote { 0% { translate: 0 0; opacity: 0; } 18% { opacity: 1; } 80% { opacity: 1; } 100% { translate: var(--mdx, 0px) calc(var(--mdy, 100px) * -1); opacity: 0; } }
        @keyframes rc3-lamp { 0%, 100% { opacity: .12; scale: .8; } 12% { opacity: 1; scale: 1.25; } 34% { opacity: .12; scale: .8; } }
        @keyframes rc3-breathe { 0%, 100% { opacity: var(--b0, .78); } 50% { opacity: 1; } }
        @keyframes rc3-rings { from { background-position: 0 0; } to { background-position: 0 var(--rp, -48px); } }
        @keyframes rc3-tear-on { 0%, 44%, 54%, 100% { opacity: 0; } 45%, 53% { opacity: 1; } }
        @keyframes rc3-tear-off { 0%, 44%, 54%, 100% { opacity: 1; } 45%, 53% { opacity: .12; } }
        @keyframes rc3-neon-buzz { 0%, 100% { opacity: 1; } 7% { opacity: .93; } 9% { opacity: 1; } 31% { opacity: .96; } 33% { opacity: 1; } 58% { opacity: .9; } 59% { opacity: 1; } 84% { opacity: .95; } }
        @keyframes rc3-neon-drop { 0%, 100% { opacity: 0; } 61% { opacity: 1; } 62.5% { opacity: 0; } 63.5% { opacity: 1; } 64% { opacity: .15; } 65% { opacity: 1; } 78% { opacity: 0; } 79% { opacity: 1; } 80% { opacity: 0; } }
        @keyframes rc3-neon-sway { from { rotate: calc(var(--sw, .8deg) * -1); } to { rotate: var(--sw, .8deg); } }
        @keyframes rc3-beat { 0%, 100% { filter: brightness(1) saturate(1); } 6% { filter: brightness(1.22) saturate(1.15); } 14% { filter: brightness(1.02) saturate(1); } 22% { filter: brightness(1.14) saturate(1.1); } 36% { filter: brightness(1) saturate(1); } }
        @keyframes rc3-roll { from { background-position: 0 0; } to { background-position: var(--nx, 0px) var(--ny, -160px); } }
        @keyframes rc3-ember { 0%, 100% { opacity: .62; scale: 1; } 9% { opacity: .9; scale: 1.04; } 17% { opacity: .55; scale: .97; } 31% { opacity: .82; scale: 1.02; } 44% { opacity: .6; scale: .98; } 58% { opacity: 1; scale: 1.06; } 66% { opacity: .7; scale: 1; } 83% { opacity: .88; scale: 1.03; } }
        @keyframes rc3-mist { from { background-position: 0 0; } to { background-position: var(--nx, 300px) 0; } }
        @keyframes rc3-vhs-fill { 0% { scale: var(--lo); } 68% { scale: 1; animation-timing-function: cubic-bezier(.5,0,.4,1); } 71% { scale: 1; animation-timing-function: cubic-bezier(.45,0,.3,1); } 92% { scale: var(--lo); } 100% { scale: var(--lo); } }
        @keyframes rc3-vhs-empty { 0% { scale: 1; } 68% { scale: var(--lo); } 71% { scale: var(--lo); animation-timing-function: cubic-bezier(.45,0,.3,1); } 92% { scale: 1; } 100% { scale: 1; } }
        @keyframes rc3-vhs-spin { 0% { rotate: 0deg; animation-timing-function: linear; } 68% { rotate: 1440deg; } 71% { rotate: 1440deg; animation-timing-function: cubic-bezier(.45,0,.3,1); } 92% { rotate: -2880deg; } 100% { rotate: -2880deg; } }
        @keyframes rc3-thump { 0%, 100% { opacity: .1; scale: 1; } 6% { opacity: 1; scale: 1.12; } 14% { opacity: .3; scale: 1; } 22% { opacity: .8; scale: 1.07; } 36% { opacity: .1; scale: 1; } }
        @keyframes rc3-current { from { -webkit-mask-size: 0% 0%; mask-size: 0% 0%; opacity: 1; } 75% { opacity: .85; } to { -webkit-mask-size: 100% 100%; mask-size: 100% 100%; opacity: 0; } }
        @keyframes rc3-twinkle { 0%, 100% { opacity: var(--t0, .35); scale: .8; } 50% { opacity: 1; scale: 1.15; } }
        @keyframes rc3-breath { 0%, 100% { scale: 1 1; } 50% { scale: var(--bx, 1.006) var(--by, 1.014); } }
        @keyframes rc3-hover { 0%, 100% { translate: 0 0; } 50% { translate: 0 var(--hv, -4px); } }
        @keyframes rc3-led { 0%, 100% { opacity: .55; } 40% { opacity: .9; } 62% { opacity: .5; } 63% { opacity: 0; } 65% { opacity: 0; } 66% { opacity: 1; } 80% { opacity: .7; } }
        @keyframes rc3-rock { from { rotate: calc(var(--rb, 0deg) - var(--rk, 1deg)); } to { rotate: calc(var(--rb, 0deg) + var(--rk, 1deg)); } }
        @keyframes rc3-flash { 0% { background-size: 0% 0%; opacity: 0; } 10% { opacity: 1; } 55% { opacity: .85; } 100% { background-size: 280% 280%; opacity: 0; } }`}</style>
      <div
        className="rc-card rc3-card"
        data-ready={ready ? "" : undefined}
        data-frame="3"
        data-metal={metal}
        style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transform: `scale(${cw / W})`, transformOrigin: "0 0", borderRadius: 24, overflow: "hidden", background: GOLD, boxSizing: "border-box", aspectRatio: "auto", transition: "none" }}
      >
        <div style={{ ...abs, left: 5, top: 5, width: 502, height: 700, borderRadius: 19, background: INK }} />

        {/* The art: the card's own layers, placed as they were authored against the whole card, seen through the window. */}
        <div style={{ ...abs, left: 16, top: 16, width: 480, height: artH, borderRadius: 10, overflow: "hidden", background: data.backdrop && /^(url|linear|radial|conic|#|rgb|hsl)/.test(data.backdrop) ? data.backdrop : INK }}>
          <div style={{ ...abs, left: -16, top: -16, width: W, height: H }}>
            {layers.map((layer) => {
              if (!layer.src) return null;
              const slide = `translate(calc(${layer.offset?.x || 0}% - var(--tx, 0) * ${parallax(layer)}%), calc(${layer.offset?.y || 0}% - var(--ty, 0) * ${parallax(layer)}%))`;
              // The light is a small box, so its slide is in px of the card (a % would be of the box itself).
              const slidePx = `translate(calc(${((layer.offset?.x || 0) / 100) * W}px - var(--tx, 0) * ${((parallax(layer) / 100) * W).toFixed(2)}px), calc(${((layer.offset?.y || 0) / 100) * H}px - var(--ty, 0) * ${((parallax(layer) / 100) * H).toFixed(2)}px))`;
              const light = apparition && apparition.layer === layer.id ? haloLight(apparition, slidePx, interactive) : null;
              // layer.rock, as one style: the turn (about `bias`, plus `wind` degrees for a card tipped fully sideways), and the layer's hover
              // with it when it has one, since both are animations. Shared by the layer, its lamplight and its sparks, so they move as one.
              const rockFx = layer.rock && interactive ? { transformOrigin: `${layer.rock.x}% ${layer.rock.y}%`, "--rk": `${layer.rock.deg ?? 1}deg`, "--rb": layer.rock.wind ? `calc(${layer.rock.bias ?? 0}deg + var(--tx, 0) * ${layer.rock.wind}deg)` : `${layer.rock.bias ?? 0}deg`,
                ...(layer.hover ? { "--hv": `${-(layer.hover.rise ?? 4)}px` } : null),
                animation: `rc3-rock ${layer.rock.period || 2}s ease-in-out infinite alternate${layer.hover ? `, rc3-hover ${layer.hover.period || 3.2}s ease-in-out infinite` : ""}` } : null;
              return (
                <React.Fragment key={layer.id}>
                  {light?.glow}
                  {/* A video tape (layer.reels: { left: { x, y }, right: { x, y } } the two hubs in % of the layer; hub, min, max the hub's and
                      the tape pack's radii in px of the card; windows [{ x0, y0, x1, y1 }] in % of the layer; period seconds). Drawn
                      BEHIND a layer whose windows are cut clear: a dark inside, two packs of tape and their hubs. The tape plays,
                      slowly (the right pack fills, the left empties, the hubs turn), stops, then REWINDS fast, the packs swapping
                      back and the hubs whipping the other way, and rests a moment. On a still: mid-tape, and nothing moves. */}
                  {layer.reels && (() => { const R = layer.reels, hub = R.hub || 22, max = R.max || 74, lo = ((R.min || 30) / max).toFixed(3), T = R.period || 13;
                    const pack = (c, anim, still) => <div style={{ position: "absolute", left: `${c.x}%`, top: `${c.y}%`, width: max * 2, height: max * 2, marginLeft: -max, marginTop: -max, borderRadius: "50%", "--lo": lo, scale: still,
                      background: "repeating-radial-gradient(circle, #2a1710 0 1.5px, #1b0e09 1.5px 3px)", boxShadow: "inset 0 0 0 1px rgba(255,200,150,.18), 0 0 6px rgba(0,0,0,.7)", ...(interactive ? { animation: `${anim} ${T}s linear infinite` } : null) }} />;
                    const wheel = (c) => <div style={{ position: "absolute", left: `${c.x}%`, top: `${c.y}%`, width: hub * 2, height: hub * 2, marginLeft: -hub, marginTop: -hub, borderRadius: "50%",
                      background: `radial-gradient(circle, #15101a 0 22%, transparent 23%), repeating-conic-gradient(#f3ede0 0 38deg, #8d8794 38deg 60deg)`, boxShadow: "0 0 0 2px #d8d2c6, 0 0 0 3px #3a3340, inset 0 0 5px rgba(0,0,0,.45)", ...(interactive ? { animation: `rc3-vhs-spin ${T}s linear infinite` } : null) }} />;
                    return (
                      <div key="reels" aria-hidden="true" style={{ ...abs, left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "none", transform: `${slide} scale(${layer.scale ?? 1})`, transition: interactive ? "transform var(--ease, 500ms) ease-out" : undefined }}>
                        {(R.windows || []).map((w, wi) => <div key={wi} style={{ position: "absolute", left: `${w.x0}%`, top: `${w.y0}%`, width: `${w.x1 - w.x0}%`, height: `${w.y1 - w.y0}%`, overflow: "hidden", background: "linear-gradient(180deg, #0c0a12, #17131d)" }}>
                          <div style={{ position: "absolute", left: `${(-w.x0 / (w.x1 - w.x0)) * 100}%`, top: `${(-w.y0 / (w.y1 - w.y0)) * 100}%`, width: `${10000 / (w.x1 - w.x0)}%`, height: `${10000 / (w.y1 - w.y0)}%` }}>
                            {pack(R.left, "rc3-vhs-empty", 0.8)}{pack(R.right, "rc3-vhs-fill", 0.62)}{wheel(R.left)}{wheel(R.right)}
                          </div>
                          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(115deg, rgba(255,255,255,.16) 0, rgba(255,255,255,0) 32%, rgba(255,255,255,0) 68%, rgba(255,255,255,.07) 100%)" }} />
                        </div>)}
                      </div>
                    ); })()}
                  {layer.blend === "negation" && (
                    <div aria-hidden="true" style={{ ...abs, left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "none", WebkitBackdropFilter: "invert(1)", backdropFilter: "invert(1)" }} />
                  )}
                  <img src={layer.src} alt="" draggable={false} decoding="async" data-spin={layer.spin && interactive ? "" : undefined} data-tick={layer.tick && interactive ? "" : undefined}
                style={{ ...abs, left: 0, top: 0, width: "100%", height: "100%", transform: `translate(calc(${layer.offset?.x || 0}% - var(--tx, 0) * ${parallax(layer)}%), calc(${layer.offset?.y || 0}% - var(--ty, 0) * ${parallax(layer)}%)) scale(${layer.scale ?? 1})`, transition: interactive ? "transform var(--ease, 500ms) ease-out" : undefined, filter: layer.filter || undefined,
                  // A flame that flickers (layer.flicker: where its base is, in % of the layer): it stretches, leans and
                  // dims a little about that point, on the live card only. `scale` and `rotate` are their own
                  // properties, so the animation leaves the tilt's transform alone.
                  ...(layer.flicker && interactive ? { transformOrigin: `${layer.flicker.x}% ${layer.flicker.y}%`, animation: `rc3-flicker ${layer.flicker.period || 1.9}s ease-in-out infinite` } : null),
                  // A blaze (layer.blaze: where the fire starts, in % of the layer): a big fire that surges and gutters
                  // from that point. And a crackle (layer.crackle): the layer flares, the way lightning lights a scene.
                  // A gaze (layer.gaze: { x, y } how far it may travel, in px of the card): the layer slides a little toward
                  // wherever the card is tipped. On a layer that is only a portrait's irises, the eyes follow the viewer.
                  ...(layer.gaze && interactive ? { translate: `calc(var(--tx, 0) * ${layer.gaze.x ?? 3}px) calc(var(--ty, 0) * ${layer.gaze.y ?? 2}px)`, transition: "transform var(--ease, 500ms) ease-out, translate 260ms ease-out" } : null),
                  // Water (layer.ripple): the layer breathes, a slow stretch from its top edge, so a reflection in it wavers.
                  // A wheel (layer.spin: { x, y } its axle in % of the layer; squash, the height to give it so a disc painted
                  // a touch out of round is a true circle before it turns; r, its radius in % of the layer's width, for the
                  // click). The tilt's slide moves to `translate`, which is applied after `rotate`: left in `transform` it
                  // would be turned with the wheel, and the wheel would swing off its axle whenever the card is tipped.
                  ...((layer.spin || layer.tick) && interactive ? { transform: "none", translate: `calc(${layer.offset?.x || 0}% - var(--tx, 0) * ${parallax(layer)}%) calc(${layer.offset?.y || 0}% - var(--ty, 0) * ${parallax(layer)}%)`, transition: "translate var(--ease, 500ms) ease-out",
                    transformOrigin: `${(layer.spin || layer.tick).x}% ${(layer.spin || layer.tick).y}%`, ...(layer.spin ? { scale: `1 ${layer.spin.squash || 1}` } : null) } : null),
                  ...(layer.ripple && interactive ? { transformOrigin: "50% 0%", animation: `rc3-sway ${(layer.ripple.period || 5) * 1.3}s ease-in-out infinite` } : null),
                  // Several flames on one layer (layer.flames): the layer itself is not shown on the live card; each flame is
                  // drawn from it below, in its own small window, so each can flicker about its own wick.
                  ...(layer.flames && interactive ? { visibility: "hidden" } : null),
                  ...(layer.bobble && interactive ? { transformOrigin: `${layer.bobble.x}% ${layer.bobble.y}%`, rotate: layer.bobble.gain != null ? `calc(var(--bob, 0deg) * ${layer.bobble.gain})` : "var(--bob, 0deg)" } : null), // gain: a stiffer or looser spring than the one shared swing
                  // A glitch (layer.glitch: { top, height } the figure's band in % of the layer; optional period in seconds,
                  // fade its steady opacity, shift the jump in % of the card): a bad signal. The layer holds a little faint, then
                  // jumps sideways, drops to a band of itself and blows out, in short bursts. Ghost copies and scan lines are below.
                  // Pixelate (layer.pixelate: the block size in px of the card): the layer is redrawn in square blocks. On the live card
                  // only; the filter itself is drawn below. With a glitch, the glitch carries it (--gp), since both animate `filter`.
                  ...(layer.pixelate && interactive ? { "--gp": `url(#${uid}pix${layer.id})`, filter: `url(#${uid}pix${layer.id})` } : { "--gp": "opacity(1)" }),
                  // A blend (layer.blend: any CSS mix-blend-mode, or "negation"): how the layer mixes with what is under it.
                  // Negation is 1 - |1 - a - b|; CSS has no such mode, so it is built in three steps: a pane that inverts everything
                  // under the layer, the layer laid on by difference (here), and a second pane that inverts the result. Where the
                  // layer is clear the two inversions cancel, so a soft edge stays soft.
                  ...(layer.blend ? { mixBlendMode: layer.blend === "negation" ? "difference" : layer.blend } : null),
                  ...(layer.glitch && interactive ? { "--gt": `${layer.glitch.top ?? 0}%`, "--gh": `${layer.glitch.height ?? 100}%`, "--go": layer.glitch.fade ?? 0.88, "--gs": `${layer.glitch.shift ?? 1.4}%`,
                    opacity: layer.glitch.fade ?? 0.88, animation: `rc3-glitch ${layer.glitch.period || 4.6}s steps(1, end) infinite` } : null),
                  // A tractor beam (layer.tractor: { x, y } its source in % of the layer): the beam answers the tilt. Tipped back it
                  // pinches toward a thin column and loses its colour; tipped forward it opens and brightens. The cold copy and the
                  // rings are drawn below.
                  ...(layer.tractor && interactive ? { transformOrigin: `${layer.tractor.x ?? 50}% ${layer.tractor.y ?? 0}%`, transition: "transform var(--ease, 500ms) ease-out, scale 600ms ease-out, filter 600ms ease-out",
                    scale: `calc(1 + min(var(--ty, 0), 0) * ${layer.tractor.pinch ?? 0.55} + max(var(--ty, 0), 0) * ${layer.tractor.widen ?? 0.14}) 1`,
                    filter: `saturate(calc(1 + min(var(--ty, 0), 0) * 0.85)) brightness(calc(1 + max(var(--ty, 0), 0) * ${layer.tractor.flood ?? 0.3}))` } : null),
                  // A neon sign (layer.neon): on the live card the layer itself is not shown; the lit sign is drawn below.
                  ...(layer.neon && interactive ? { visibility: "hidden" } : null),
                  // A visit (layer.visit): on the live card the layer itself is not shown; she is drawn below, rising or descending with the tilt.
                  ...(layer.visit && interactive ? { visibility: "hidden" } : null),
                  // Breathing (layer.breathe: true, or { low, period }): the layer's light swells and sinks, slowly.
                  ...(layer.breathe && interactive ? { "--b0": layer.breathe.low ?? 0.78, animation: `rc3-breathe ${layer.breathe.period || 4.2}s ease-in-out infinite` } : null),
                  // A heartbeat (layer.beat: true, or { period } seconds): the layer's light thumps twice and rests. Nothing moves.
                  ...(layer.beat && interactive ? { animation: `rc3-beat ${layer.beat.period || 1.6}s ease-in-out infinite` } : null),
                  // Breath (layer.breath: { x, y } where the creature stands, in % of the layer; period seconds; rise): the layer swells a
                  // hair from that point and settles, slowly. A big animal breathing.
                  ...(layer.breath && interactive ? { transformOrigin: `${layer.breath.x}% ${layer.breath.y}%`, "--by": 1 + (layer.breath.rise ?? 0.014), "--bx": 1 + (layer.breath.rise ?? 0.014) * 0.4, animation: `rc3-breath ${layer.breath.period || 3.6}s ease-in-out infinite` } : null),
                  // Tarnish (layer.tarnish: 0-1): the more the card is tipped, the more the layer loses its colour and shine. Gold going dull.
                  ...(layer.tarnish && interactive ? { filter: `saturate(calc(1 - var(--lit, 0) * ${layer.tarnish})) brightness(calc(1 - var(--lit, 0) * ${(layer.tarnish * 0.45).toFixed(3)}))`, transition: "transform var(--ease, 500ms) ease-out, filter 500ms ease-out" } : null),
                  // Hover (layer.hover: { rise } px of the card, period seconds; hum: true for a neon's waver of light): the layer floats, up a little
                  // and back, on its own clock. A halo that hangs in the air.
                  ...(layer.hover && interactive ? { "--hv": `${-(layer.hover.rise ?? 4)}px`, animation: `rc3-hover ${layer.hover.period || 3.2}s ease-in-out infinite${layer.hover.hum ? ", rc3-neon-buzz 1.7s steps(1, end) infinite" : ""}` } : null),
                  // Rock (layer.rock: { x, y } the pivot in % of the layer; deg either way, about `bias` degrees; period seconds for one swing): the layer turns a
                  // little about that point, back and forth. A man balancing on one foot; things juggled along an arc.
                  ...rockFx,
                  ...(layer.blaze && interactive ? { transformOrigin: `${layer.blaze.x}% ${layer.blaze.y}%`, animation: `rc3-blaze ${layer.blaze.period || 1.5}s ease-in-out infinite` } : null),
                  ...(layer.crackle && interactive ? { animation: `rc3-crackle ${layer.crackle === true ? 2.6 : layer.crackle}s linear infinite` } : null) }} />
                  {/* A flare (layer.flare): the layer's own highlights flash, and nothing moves. Two hot, high-contrast
                      copies of the picture are screened over it, each showing through its own slanted bands and flashing on
                      its own clock, so the light runs along the fire and never lifts the whole sheet at once. A turn of
                      the card brightens it. */}
                  {layer.flare && interactive && [0, 1].map((k) => (
                    <div key={`flare${k}`} aria-hidden="true" style={{ ...abs, left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "none", mixBlendMode: "screen",
                      transform: `${slide} scale(${layer.scale ?? 1})`, transition: "transform var(--ease, 500ms) ease-out", opacity: `calc((.7 + var(--lit, 0) * .3) * ${layer.flare.strength ?? 1})` /* flare.strength: 1 is a fire's flash; well under 1 is a glimmer */,
                      WebkitMaskImage: `repeating-linear-gradient(${k ? 62 : 118}deg, #000 0%, #000 ${k ? 5 : 7}%, transparent ${k ? 11 : 14}%, transparent ${k ? 23 : 29}%)`, maskImage: `repeating-linear-gradient(${k ? 62 : 118}deg, #000 0%, #000 ${k ? 5 : 7}%, transparent ${k ? 11 : 14}%, transparent ${k ? 23 : 29}%)` }}>
                      <img src={layer.src} alt="" draggable={false} decoding="async" style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%", filter: "brightness(1.55) contrast(1.9) saturate(1.25)",
                        animation: `rc3-flare ${((layer.flare.period || 2.3) * (k ? 0.73 : 1)).toFixed(2)}s linear ${k ? -0.9 : 0}s infinite` }} />
                    </div>
                  ))}
                  {/* Liquid metal (layer.liquid): drawn over the layer inside its mask, then the layer once more, faintly, so
                      the glass keeps its shine over the metal. */}
                  {layer.liquid && interactive && <LiquidMetal spec={layer.liquid} slide={slide} scale={layer.scale ?? 1} />}
                  {layer.liquid && interactive && (
                    <img src={layer.src} alt="" aria-hidden="true" draggable={false} decoding="async" style={{ ...abs, left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "none", mixBlendMode: "screen", opacity: layer.liquid.shine ?? 0.32,
                      transform: `${slide} scale(${layer.scale ?? 1})`, transition: "transform var(--ease, 500ms) ease-out", WebkitMaskImage: `url("${layer.liquid.mask}")`, maskImage: `url("${layer.liquid.mask}")`, WebkitMaskSize: "100% 100%", maskSize: "100% 100%" }} />
                  )}
                  {/* Eyes that follow (layer.eyes). The layer's own picture is the WHITES of the eyes, the shape of each
                      opening; the irises are drawn here, inside that shape, so they slide under the lids, and they drift
                      toward wherever the card is tipped, a moment late. irises: [{ x, y, r }] their place at rest in %
                      of the layer and their radius in px of the card; travel: { x, y } how far they may go, in px. Drawn
                      on every card, live or not (at rest when it is not), since they are the portrait's eyes. */}
                  {layer.eyes && (
                    <div aria-hidden="true" style={{ ...abs, left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "none", transform: `${slide} scale(${layer.scale ?? 1})`, transition: interactive ? "transform var(--ease, 500ms) ease-out" : undefined,
                      WebkitMaskImage: `url("${layer.src}")`, maskImage: `url("${layer.src}")`, WebkitMaskSize: "100% 100%", maskSize: "100% 100%" }}>
                      <div style={{ position: "absolute", inset: 0, translate: interactive ? `calc(var(--tx, 0) * ${layer.eyes.travel?.x ?? 1.6}px) calc(var(--ty, 0) * ${layer.eyes.travel?.y ?? 0.9}px)` : undefined, transition: "translate 320ms ease-out" }}>
                        {layer.eyes.irises.map((e, ei) => (
                          <div key={ei} style={{ position: "absolute", left: `${e.x}%`, top: `${e.y}%`, width: e.r * 2, height: e.r * 2, marginLeft: -e.r, marginTop: -e.r, borderRadius: "50%",
                            background: `radial-gradient(circle at 34% 30%, rgba(255,255,255,.95) 0, rgba(255,255,255,.95) 9%, transparent 12%), radial-gradient(circle, #0d0705 0, #0d0705 36%, ${layer.eyes.color || "#6b3f1c"} 40%, ${layer.eyes.color || "#6b3f1c"} 74%, #2a160a 82%, #2a160a 100%)` }} />
                        ))}
                      </div>
                      {/* the lid's shadow across the top of each eye */}
                      <div style={{ position: "absolute", inset: 0, background: layer.eyes.irises.map((e) => `radial-gradient(ellipse ${e.r * 3.2}px ${e.r * 1.5}px at ${e.x}% calc(${e.y}% - ${e.r * 1.25}px), rgba(45,24,12,.6) 0, rgba(45,24,12,0) 100%)`).join(", ") }} />
                    </div>
                  )}
                  {/* Ripples (layer.ripple: { x, y } where they start, in % of the layer; rx their widest half-width in %;
                      period, seconds): rings that open across the water one after another and fade, seen at a low angle
                      so they are flat ellipses. Kept inside the layer's own shape, so they stop at the waterline. */}
                  {layer.ripple && interactive && (
                    <div aria-hidden="true" style={{ ...abs, left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "none", mixBlendMode: "screen", transform: `${slide} scale(${layer.scale ?? 1})`, transition: "transform var(--ease, 500ms) ease-out",
                      WebkitMaskImage: `url("${layer.src}")`, maskImage: `url("${layer.src}")`, WebkitMaskSize: "100% 100%", maskSize: "100% 100%" }}>
                      {[0, 1, 2, 3].map((k) => { const w = ((layer.ripple.rx || 46) / 100) * W * 2, h = w * (layer.ripple.flat || 0.24), period = layer.ripple.period || 5;
                        return <div key={k} style={{ position: "absolute", left: `${layer.ripple.x}%`, top: `${layer.ripple.y}%`, width: w, height: h, marginLeft: -w / 2, marginTop: -h / 2, borderRadius: "50%", boxSizing: "border-box",
                          border: `2px solid ${layer.ripple.color || "rgba(200,255,238,.6)"}`, boxShadow: `0 0 10px ${layer.ripple.color || "rgba(170,255,230,.35)"}, inset 0 0 8px ${layer.ripple.color || "rgba(170,255,230,.2)"}`,
                          opacity: 0, animation: `rc3-ripple ${period}s cubic-bezier(.2,.6,.4,1) ${(-(k * period) / 4).toFixed(2)}s infinite` }} />; })}
                    </div>
                  )}
                  {layer.pixelate && interactive && (
                    <svg aria-hidden="true" width="0" height="0" style={{ position: "absolute" }}>
                      <filter id={`${uid}pix${layer.id}`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
                        <feFlood x={layer.pixelate / 2 - 0.5} y={layer.pixelate / 2 - 0.5} width="1" height="1" />
                        <feComposite width={layer.pixelate} height={layer.pixelate} />
                        <feTile result="grid" />
                        <feComposite in="SourceGraphic" in2="grid" operator="in" />
                        <feMorphology operator="dilate" radius={layer.pixelate / 2} />
                      </filter>
                    </svg>
                  )}
                  {layer.blend === "negation" && (
                    <div aria-hidden="true" style={{ ...abs, left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "none", WebkitBackdropFilter: "invert(1)", backdropFilter: "invert(1)" }} />
                  )}
                  {/* layer.glitch, the rest of it: two tinted copies of the layer that show only in the bursts, each a thin band thrown
                      sideways (the colours of a signal coming apart), and scan lines that crawl down the figure, cut to its own shape. */}
                  {layer.glitch && interactive && !layer.visit && (() => { const g = layer.glitch, period = g.period || 4.6;
                    const vars = { "--gt": `${g.top ?? 0}%`, "--gh": `${g.height ?? 100}%`, "--gs": `${g.shift ?? 1.4}%` };
                    const lay = { ...abs, left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "none", transform: `${slide} scale(${layer.scale ?? 1})`, transition: "transform var(--ease, 500ms) ease-out" };
                    return (
                      <React.Fragment key="glitch">
                        {[["hue-rotate(150deg) saturate(2.2) brightness(1.25)", 0], ["hue-rotate(-70deg) saturate(2.2) brightness(1.25)", -0.37]].map(([tint, lag], gi) => (
                          <img key={gi} src={layer.src} alt="" aria-hidden="true" draggable={false} decoding="async" style={{ ...lay, ...vars, opacity: 0, mixBlendMode: "screen", filter: layer.pixelate ? `url(#${uid}pix${layer.id}) ${tint}` : tint,
                            animation: `rc3-glitch-ghost ${period}s steps(1, end) ${(lag * period).toFixed(2)}s infinite` }} />
                        ))}
                        {g.scan !== false && <div aria-hidden="true" style={{ ...lay, opacity: g.scan ?? 0.45, WebkitMaskImage: `url(${layer.src})`, maskImage: `url(${layer.src})`, WebkitMaskSize: "100% 100%", maskSize: "100% 100%",
                          background: "repeating-linear-gradient(0deg, rgba(20,0,60,.7) 0 1px, rgba(20,0,60,0) 1px 3px)", animation: "rc3-scan 1.4s linear infinite" }} />}
                      </React.Fragment>
                    ); })()}
                  {/* A visit (layer.visit: { x, y } the point she is drawn up toward, in % of the layer; rise and fall, how far she travels
                      in % of the layer; shrink, how much smaller she is at the top; fine and coarse, two pixel sizes in px of the card).
                      The tilt decides whether she is arriving or leaving. Tip the card back (--ty < 0) and she rises toward that
                      point, smaller, fainter, breaking into coarse blocks. Tip it forward and she comes down, whole and sharp. At
                      rest she hangs between, in fine blocks. Three copies of the layer (sharp, fine, coarse) cross-fade to do it.
                      A glitch on the same layer becomes a stutter of the whole figure. */}
                  {layer.visit && interactive && (() => { const v = layer.visit, fine = v.fine ?? 3, coarse = v.coarse ?? 8, g = layer.glitch;
                    const up = "min(var(--ty, 0), 0)", down = "max(var(--ty, 0), 0)", full = { ...abs, left: 0, top: 0, width: "100%", height: "100%" };
                    const pix = (id, size) => (
                      <filter id={id} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
                        <feFlood x={size / 2 - 0.5} y={size / 2 - 0.5} width="1" height="1" /><feComposite width={size} height={size} /><feTile result="grid" />
                        <feComposite in="SourceGraphic" in2="grid" operator="in" /><feMorphology operator="dilate" radius={size / 2} />
                      </filter>);
                    // A tear (visit.tear: { amp } px of the card, bands the noise's vertical frequency): her red, green and blue come apart
                    // sideways in bands, each channel pushed its own way by the same slow noise, which is re-dealt a few times a
                    // second. Transparency is kept (each channel carries the layer's alpha). It shows mid-departure, between the
                    // fine blocks and the coarse, and, as visit.stutter (seconds), for a blink every so often.
                    const tear = v.tear === false ? null : (v.tear || {}), stutter = tear && v.stutter !== false ? (v.stutter || 7) : 0;
                    const tearFilter = (id, amp, dur) => (
                      <filter id={id} x="-15%" y="0" width="130%" height="100%" colorInterpolationFilters="sRGB">
                        <feTurbulence type="fractalNoise" baseFrequency={`0.0015 ${tear.bands ?? 0.055}`} numOctaves="1" seed="2">
                          <animate attributeName="seed" values="2;11;5;17;8;3" dur={`${dur}s`} calcMode="discrete" repeatCount="indefinite" />
                        </feTurbulence>
                        <feColorMatrix values="1 0 0 0 0  0 0 0 0 .5  0 0 1 0 0  0 0 0 1 0" result="n" />
                        <feColorMatrix in="SourceGraphic" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" /><feDisplacementMap in2="n" scale={amp} xChannelSelector="R" yChannelSelector="G" result="r" />
                        <feColorMatrix in="SourceGraphic" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" /><feDisplacementMap in2="n" scale={-amp * 0.6} xChannelSelector="B" yChannelSelector="G" result="g" />
                        <feColorMatrix in="SourceGraphic" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" /><feDisplacementMap in2="n" scale={-amp * 1.3} xChannelSelector="R" yChannelSelector="G" result="b" />
                        <feBlend in="r" in2="g" mode="screen" result="rg" /><feBlend in="rg" in2="b" mode="screen" />
                      </filter>);
                    const ease = "translate 600ms ease-out, scale 600ms ease-out, opacity 600ms ease-out";
                    return (
                      <div key="visit" aria-hidden="true" style={{ ...full, pointerEvents: "none", transform: `${slide} scale(${layer.scale ?? 1})`, transition: "transform var(--ease, 500ms) ease-out" }}>
                        <svg width="0" height="0" style={{ position: "absolute" }}>{pix(`${uid}vf${layer.id}`, fine)}{pix(`${uid}vc${layer.id}`, coarse)}{tear && tearFilter(`${uid}vt${layer.id}`, tear.amp ?? 16, 0.9)}{tear && stutter && tearFilter(`${uid}vs${layer.id}`, (tear.amp ?? 16) * 1.8, 0.35)}</svg>
                        <div style={{ ...full, transformOrigin: `${v.x ?? 50}% ${v.y ?? 0}%`, transition: ease,
                          translate: `0 calc(${up} * ${v.rise ?? 4}% + ${down} * ${v.fall ?? 3}%)`, scale: `calc(1 + ${up} * ${v.shrink ?? 0.45} + ${down} * ${v.grow ?? 0.06})`,
                          opacity: `clamp(${v.faint ?? 0.12}, calc(${v.rest ?? 0.8} + var(--ty, 0) * 0.75), 1)` }}>
                          {stutter > 0 && <img src={layer.src} alt="" draggable={false} decoding="async" style={{ ...full, opacity: 0, filter: `url(#${uid}vs${layer.id})`, animation: `rc3-tear-on ${stutter}s steps(1, end) infinite` }} />}
                          <div style={{ ...full, ...(stutter > 0 ? { animation: `rc3-tear-off ${stutter}s steps(1, end) infinite` } : null), ...(g ? { "--gt": `${g.top ?? 0}%`, "--gh": `${g.height ?? 100}%`, "--go": 1, "--gp": "opacity(1)", "--gs": `${g.shift ?? 0.8}%`, animation: `rc3-glitch ${g.period || 7}s steps(1, end) infinite` } : null) }}>
                            {v.pixels ? (
                              <>
                                <svg width="0" height="0" style={{ position: "absolute" }}><filter id={`${uid}vq${layer.id}`} data-visit-pix={layer.id} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
                                  <feFlood x="1.5" y="1.5" width="1" height="1" /><feComposite width="4" height="4" /><feTile result="grid" />
                                  <feComposite in="SourceGraphic" in2="grid" operator="in" /><feMorphology operator="dilate" radius="2" />
                                </filter></svg>
                                <img data-visit-img={layer.id} src={layer.src} alt="" draggable={false} decoding="async" style={{ ...full, transition: "opacity 600ms ease-out",
                                  opacity: tear ? `clamp(0.3, max((var(--ty, 0) + 0.4) * 3.2, (var(--ty, 0) + 0.4) * -3.2), 1)` : 1 }} />
                              </>
                            ) : (<>
                            <img src={layer.src} alt="" draggable={false} decoding="async" style={{ ...full, transition: "opacity 600ms ease-out", opacity: `clamp(0, calc(var(--ty, 0) * 2.4 + 0.15), 1)` }} />
                            <img src={layer.src} alt="" draggable={false} decoding="async" style={{ ...full, transition: "opacity 600ms ease-out", filter: `url(#${uid}vf${layer.id})`, opacity: `clamp(0, calc(1 - max(var(--ty, 0) * 2.6, var(--ty, 0) * -1.7)), 1)` }} />
                            <img src={layer.src} alt="" draggable={false} decoding="async" style={{ ...full, transition: "opacity 600ms ease-out", filter: `url(#${uid}vc${layer.id})`, opacity: tear ? `clamp(0, calc(var(--ty, 0) * -2.6 - 0.75), 1)` : `clamp(0, calc(var(--ty, 0) * -1.9 - 0.12), 1)` }} />
                            </>)}
                            {tear && <img src={layer.src} alt="" draggable={false} decoding="async" style={{ ...full, transition: "opacity 600ms ease-out", filter: `url(#${uid}vt${layer.id})`, opacity: `clamp(0, calc(1 - max((var(--ty, 0) + 0.4) * 3.2, (var(--ty, 0) + 0.4) * -3.2)), 1)` }} />}
                          </div>
                        </div>
                      </div>
                    ); })()}
                  {/* layer.tractor, the rest of it. A cold copy of the beam (blue-white) fades in as she leaves, so the light turns from
                      gold to cold. And rings: bands of light, cut to the beam's own shape, running up the cone when the card is tipped
                      back and down it when tipped forward; faint, both ways, at rest. Both pinch and open with the beam. */}
                  {layer.tractor && interactive && (() => { const t = layer.tractor, gap = t.gap || 48, speed = t.speed || 1.5;
                    const lay = { ...abs, left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "none", transform: `${slide} scale(${layer.scale ?? 1})`, transformOrigin: `${t.x ?? 50}% ${t.y ?? 0}%`,
                      scale: `calc(1 + min(var(--ty, 0), 0) * ${t.pinch ?? 0.55} + max(var(--ty, 0), 0) * ${t.widen ?? 0.14}) 1`, transition: "transform var(--ease, 500ms) ease-out, scale 600ms ease-out, opacity 600ms ease-out" };
                    const mask = { WebkitMaskImage: `url(${layer.src})`, maskImage: `url(${layer.src})`, WebkitMaskSize: "100% 100%", maskSize: "100% 100%" };
                    const band = `repeating-linear-gradient(180deg, rgba(255,246,214,0) 0, rgba(255,246,214,0) ${gap * 0.55}px, rgba(255,248,224,${t.ring ?? 0.6}) ${gap * 0.8}px, rgba(255,246,214,0) ${gap}px)`;
                    return (
                      <React.Fragment key="tractor">
                        {t.cold !== false && <img src={layer.src} alt="" aria-hidden="true" draggable={false} decoding="async" style={{ ...lay, filter: "hue-rotate(175deg) saturate(1.3) brightness(1.25)", opacity: `clamp(0, calc(var(--ty, 0) * ${-(t.cold ?? 0.9)}), 1)` }} />}
                        {[["up", -gap, `clamp(0, calc(${t.idle ?? 0.1} - var(--ty, 0) * 1.2), 1)`], ["down", gap, `clamp(0, calc(${t.idle ?? 0.1} + var(--ty, 0) * 1.2), 1)`]].map(([k, to, op]) => (
                          <div key={k} aria-hidden="true" style={{ ...lay, ...mask, mixBlendMode: "screen", opacity: op, background: band, "--rp": `${to}px`, animation: `rc3-rings ${speed}s linear infinite` }} />
                        ))}
                      </React.Fragment>
                    ); })()}
                  {/* Motes (layer.motes: { n, top: { x, y, w }, bottom: { x, y, w } } a cone in % of the layer, w its half-width; travel in
                      px of the card): dust in a beam. Two sets, one rising and one falling; the tilt fades one up and the other
                      down, so at rest they drift both ways. */}
                  {layer.motes && interactive && (() => { const m = layer.motes, n = m.n || 16, travel = m.travel || 90, rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
                    const set = (rising) => (
                      <div key={rising ? "up" : "down"} style={{ position: "absolute", inset: 0, transition: "opacity 700ms ease-out", opacity: rising ? "clamp(0, calc(0.55 - var(--ty, 0) * 1.6), 1)" : "clamp(0, calc(0.55 + var(--ty, 0) * 1.6), 1)" }}>
                        {Array.from({ length: n }, (_, i) => { const r2 = (v) => Math.round(v * 100) / 100; /* two decimals: the same on the server and in the browser (2026-12-18) */ const k = rising ? 1 : 2, t = 0.2 + rnd(i, k) * 0.75, w = m.top.w + (m.bottom.w - m.top.w) * t, period = 5 + rnd(i, k + 2) * 5, size = r2(1.6 + rnd(i, k + 4) * 2.2);
                          return <div key={i} style={{ position: "absolute", left: `${r2(m.top.x + (m.bottom.x - m.top.x) * t + (rnd(i, k + 6) - 0.5) * 1.7 * w)}%`, top: `${r2(m.top.y + (m.bottom.y - m.top.y) * t)}%`, width: size, height: size, marginLeft: r2(-size / 2), borderRadius: "50%",
                            background: "radial-gradient(circle, rgba(255,250,225,1) 0, rgba(255,225,150,.7) 45%, rgba(255,210,120,0) 75%)", boxShadow: "0 0 4px 1px rgba(255,225,150,.55)", opacity: 0,
                            "--mdx": `${((rnd(i, k + 8) - 0.5) * 14).toFixed(1)}px`, "--mdy": `${(travel * (0.6 + rnd(i, k + 10) * 0.6)).toFixed(0)}px`,
                            animation: `rc3-mote ${period.toFixed(2)}s linear ${(-rnd(i, k + 12) * period).toFixed(2)}s infinite ${rising ? "normal" : "reverse"}` }} />; })}
                      </div>);
                    return (
                      <div key="motes" aria-hidden="true" style={{ ...abs, left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "none", mixBlendMode: "screen", transform: `${slide} scale(${layer.scale ?? 1})`, transition: "transform var(--ease, 500ms) ease-out, scale 600ms ease-out",
                        ...(layer.tractor ? { transformOrigin: `${layer.tractor.x ?? 50}% ${layer.tractor.y ?? 0}%`, scale: `calc(1 + min(var(--ty, 0), 0) * ${layer.tractor.pinch ?? 0.55} + max(var(--ty, 0), 0) * ${layer.tractor.widen ?? 0.14}) 1` } : null) }}>
                        {set(true)}{set(false)}
                      </div>
                    ); })()}
                  {/* Lamps (layer.lamps: [{ x, y, r }] in % of the layer, r in px of the card; lampPeriod seconds): running lights. Each
                      swells in its turn, so the light chases from the first to the last. */}
                  {layer.lamps && interactive && (
                    <div aria-hidden="true" style={{ ...abs, left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "none", mixBlendMode: "screen", transform: `${slide} scale(${layer.scale ?? 1})`, transition: "transform var(--ease, 500ms) ease-out" }}>
                      {layer.lamps.map((l, li) => { const period = layer.lampPeriod || 2.4, r = l.r || 9;
                        const ry = l.ry || r * 0.65, t = l.tint || "255,175,55"; // ry: a taller light; tint "r,g,b": its colour away from the core
                        return <div key={li} style={{ position: "absolute", left: `${l.x}%`, top: `${l.y}%`, width: r * 2, height: ry * 2, marginLeft: -r, marginTop: -ry, borderRadius: "50%", opacity: 0.12,
                          background: `radial-gradient(ellipse, ${l.color || "rgba(255,244,200,.95)"} 0, rgba(${t},.55) 40%, rgba(${t},0) 72%)`, animation: `rc3-lamp ${period}s ease-in-out ${(-period + (li * period) / layer.lamps.length).toFixed(2)}s infinite` }} />; })}
                    </div>
                  )}
                  {/* layer.screen: a television's picture, drawn on the layer (AdScreen, above), and layer.screen.glow: { x, y, w, h } in % of
                      the layer, the light the screen throws on what is under it, flickering with the picture. Drawn on stills too. */}
                  {layer.screen && (
                    <div aria-hidden="true" style={{ ...abs, left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "none", transform: `${slide} scale(${layer.scale ?? 1})`, transition: interactive ? "transform var(--ease, 500ms) ease-out" : undefined }}>
                      <AdScreen spec={layer.screen} src={layer.src} live={interactive} uid={uid} w={W} h={H} />
                      {layer.screen.glow && interactive && <div style={{ position: "absolute", left: `${layer.screen.glow.x}%`, top: `${layer.screen.glow.y}%`, width: `${layer.screen.glow.w}%`, height: `${layer.screen.glow.h}%`, borderRadius: "50%", mixBlendMode: "screen",
                        background: "radial-gradient(ellipse, rgba(120,150,255,.75) 0, rgba(60,90,255,.35) 45%, rgba(40,60,255,0) 72%)", animation: "rc3-ad-glow 2.7s steps(1) infinite" }} />}
                    </div>
                  )}
                  {/* A neon sign (layer.neon: { hang: { x, y } where it hangs from, in % of the layer; sway degrees; tube: { top } the % of
                      the layer above which nothing is lit (chains); drop: { x0, y0, x1, y1, feather } one letter's box in % of the
                      layer; period seconds between that letter's failures). The sign hums: its light wavers a hair, a soft halo of
                      its own colours breathes round it, it turns a little on its chains, and one letter keeps failing and catching
                      again. The failure is an unlit copy of the layer laid over that letter, its edges feathered (two gradients,
                      intersected), so no box shows against the glow the letters share. */}
                  {layer.neon && interactive && (() => { const n = layer.neon, d = n.drop, full = { ...abs, left: 0, top: 0, width: "100%", height: "100%" };
                    const f = d ? (d.feather ?? 0.6) : 0, fy = f * (W / H);
                    const fade = d ? `linear-gradient(90deg, transparent ${d.x0 - f}%, #000 ${d.x0 + f}%, #000 ${d.x1 - f}%, transparent ${d.x1 + f}%), linear-gradient(180deg, transparent ${d.y0 - fy}%, #000 ${d.y0 + fy}%, #000 ${d.y1 - fy}%, transparent ${d.y1 + fy}%)` : undefined;
                    return (
                      <div key="neon" aria-hidden="true" style={{ ...full, pointerEvents: "none", transform: `${slide} scale(${layer.scale ?? 1})`, transition: "transform var(--ease, 500ms) ease-out" }}>
                        <div style={{ ...full, transformOrigin: `${n.hang?.x ?? 50}% ${n.hang?.y ?? 0}%`, "--sw": `${n.sway ?? 0.8}deg`, animation: n.sway === 0 ? undefined : `rc3-neon-sway ${n.swing || 3.4}s ease-in-out infinite alternate` }}>
                          <img src={layer.src} alt="" draggable={false} decoding="async" style={{ ...full, mixBlendMode: "screen", filter: `blur(${n.halo ?? 7}px) brightness(1.5) saturate(1.4)`, clipPath: `inset(${n.tube?.top ?? 0}% 0 0 0)`, opacity: .8, animation: "rc3-breathe 2.9s ease-in-out infinite", "--b0": .55 }} />
                          <img src={layer.src} alt="" draggable={false} decoding="async" style={{ ...full, animation: "rc3-neon-buzz 1.7s steps(1, end) infinite" }} />
                          {d && <img src={layer.src} alt="" draggable={false} decoding="async" style={{ ...full, opacity: 0, filter: `grayscale(1) brightness(${d.dim ?? 0.38})`, WebkitMaskImage: fade, maskImage: fade, WebkitMaskComposite: "source-in", maskComposite: "intersect",
                            animation: `rc3-neon-drop ${n.period || 9}s steps(1, end) infinite` }} />}
                        </div>
                      </div>
                    ); })()}
                  {/* A tumbling glow (layer.roll: { top, bottom } the band of the layer it fills, in %; period seconds; strength 0-1; size, the
                      patches' scale in px of the card; color "r,g,b"). Soft patches of light, cut to the layer's own shape, drift up
                      through it: two sheets of the same slow noise, one climbing to the left and one to the right at different
                      speeds, so the bright patches form, cross and break up. Heat turning over in a flame. Nothing moves. */}
                  {layer.roll && interactive && (() => { const r = layer.roll, top = r.top ?? 0, bottom = r.bottom ?? 100, size = r.size || 150, c = (r.color || "255,205,96").split(","), period = r.period || 3.2;
                    const noise = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='.016 .024' numOctaves='2' seed='7' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 ${(c[0] / 255).toFixed(2)}  0 0 0 0 ${(c[1] / 255).toFixed(2)}  0 0 0 0 ${(c[2] / 255).toFixed(2)}  4.2 0 0 0 -2.2'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`)}")`;
                    const sheet = (k, sz, dx, dur) => <div key={k} style={{ position: "absolute", left: 0, right: 0, top: `${top}%`, height: `${bottom - top}%`, opacity: r.strength ?? 0.8, mixBlendMode: "screen",
                      background: `${noise} 0 0 / ${sz}px ${sz}px`, "--nx": `${dx * sz}px`, "--ny": `${-sz}px`, animation: `rc3-roll ${dur.toFixed(2)}s linear infinite` }} />;
                    return (
                      <div key="roll" aria-hidden="true" style={{ ...abs, left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "none", mixBlendMode: "screen", transform: `${slide} scale(${layer.scale ?? 1})`, transition: "transform var(--ease, 500ms) ease-out",
                        WebkitMaskImage: `url(${layer.src})`, maskImage: `url(${layer.src})`, WebkitMaskSize: "100% 100%", maskSize: "100% 100%" }}>
                        {sheet("a", size, 1, period)}{sheet("b", size * 0.62, -1, period * 0.71)}
                      </div>
                    ); })()}
                  {/* layer.facets: { at: [{ x, y, r }] the patches, in % of the layer, r in px of the card; cx, cy the layer's middle, which
                      each patch faces away from; period seconds per circuit; idle, the circling light's reach; strength }. The light
                      itself is worked out each frame (above); here are the patches, white-hot at the core, cut to the layer's shape. */}
                  {layer.facets && interactive && (
                    <div aria-hidden="true" style={{ ...abs, left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "none", mixBlendMode: "screen", transform: `${slide} scale(${layer.scale ?? 1})`, transition: "transform var(--ease, 500ms) ease-out",
                      WebkitMaskImage: `url(${layer.src})`, maskImage: `url(${layer.src})`, WebkitMaskSize: "100% 100%", maskSize: "100% 100%" }}>
                      {layer.facets.at.map((f, fi) => { const dx = (f.x - (layer.facets.cx ?? 50)) * W, dy = (f.y - (layer.facets.cy ?? 50)) * H, n = Math.hypot(dx, dy) || 1, r = f.r || 26;
                        return <div key={fi} data-facet={layer.id} data-ax={(dx / n).toFixed(3)} data-ay={(dy / n).toFixed(3)} style={{ position: "absolute", left: `${f.x}%`, top: `${f.y}%`, width: r * 2, height: r * 2.6, marginLeft: -r, marginTop: -r * 1.3, borderRadius: "50%", opacity: 0,
                          background: "radial-gradient(ellipse, rgba(255,255,236,.95) 0, rgba(255,232,140,.8) 30%, rgba(255,170,50,.4) 60%, rgba(255,140,30,0) 78%)" }} />; })}
                    </div>
                  )}
                  {/* Lamplight (layer.glows: [{ x, y, r, color? "r,g,b", period? }] in % of the layer, r in px of the card): a flame behind
                      glass that is painted into a bigger layer. A warm pool of light sits on it and gutters, unevenly; the paint under
                      it does not move. */}
                  {layer.glows && interactive && (
                    <div aria-hidden="true" style={{ ...abs, left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "none", mixBlendMode: "screen", transform: `${slide} scale(${layer.scale ?? 1})`, transition: "transform var(--ease, 500ms) ease-out", ...rockFx /* the light rocks with a rocking layer */ }}>
                      {layer.glows.map((g, gi) => { const r = g.r || 40, ry = g.ry || r, c = g.color || "255,196,96", period = g.period || 2.3; // ry: an oval pool. mode: "thump" a heartbeat, "breathe" a slow swell, "led" a steady light that blinks off now and then; else it gutters
                        const anim = g.mode === "led" ? `rc3-led ${period}s steps(1, end) infinite` : g.mode === "thump" ? `rc3-thump ${period}s ease-in-out infinite` : g.mode === "breathe" ? `rc3-breathe ${period}s ease-in-out infinite` : `rc3-ember ${period}s ease-in-out ${(-gi * 0.7).toFixed(1)}s infinite`;
                        return <div key={gi} style={{ position: "absolute", left: `${g.x}%`, top: `${g.y}%`, width: r * 2, height: ry * 2, marginLeft: -r, marginTop: -ry, borderRadius: "50%", "--b0": g.low ?? 0.35,
                          background: `radial-gradient(ellipse, rgba(255,246,214,.85) 0, rgba(${c},.6) 16%, rgba(${c},.22) 42%, rgba(${c},0) 70%)`, animation: anim }} />; })}
                    </div>
                  )}
                  {/* Mist (layer.mist: { x0, x1, y0, y1 } a band of the layer in %; period seconds; strength 0-1; color "r,g,b"): low fog.
                      Two sheets of slow noise slide across the band, one each way, and fade out at its edges. */}
                  {layer.mist && interactive && (() => { const m = layer.mist, c = (m.color || "170,235,240").split(","), period = m.period || 26;
                    const noise = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='300' height='120'><filter id='n' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='.012 .035' numOctaves='2' seed='4' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 ${(c[0] / 255).toFixed(2)}  0 0 0 0 ${(c[1] / 255).toFixed(2)}  0 0 0 0 ${(c[2] / 255).toFixed(2)}  3 0 0 0 -1.15'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`)}")`;
                    const fade = "linear-gradient(90deg, transparent, #000 22%, #000 78%, transparent), linear-gradient(180deg, transparent, #000 45%, #000 70%, transparent)";
                    return (
                      <div key="mist" aria-hidden="true" style={{ ...abs, left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "none", transform: `${slide} scale(${layer.scale ?? 1})`, transition: "transform var(--ease, 500ms) ease-out" }}>
                        <div style={{ position: "absolute", left: `${m.x0}%`, width: `${m.x1 - m.x0}%`, top: `${m.y0}%`, height: `${m.y1 - m.y0}%`, opacity: m.strength ?? 0.5, filter: "blur(2px)",
                          WebkitMaskImage: fade, maskImage: fade, WebkitMaskComposite: "source-in", maskComposite: "intersect" }}>
                          <div style={{ position: "absolute", inset: 0, background: `${noise} 0 0 / 300px 100%`, "--nx": "300px", animation: `rc3-mist ${period}s linear infinite` }} />
                          <div style={{ position: "absolute", inset: 0, background: `${noise} 90px 0 / 210px 100%`, "--nx": "-210px", opacity: .7, animation: `rc3-mist ${(period * 0.63).toFixed(1)}s linear infinite` }} />
                        </div>
                      </div>
                    ); })()}
                  {/* Current (layer.current: { x, y } its source in % of the layer; reach, how far it runs, in px of the card; period seconds;
                      pulses, how many are on the board at once; strength). Light runs out along a layer's GOLD from one point, ring
                      after ring: a copy of the layer reduced to its gold (bright, warm, not blue: traces, pads, gilt) shows only
                      inside a ring that opens from the source, so each pulse is seen travelling down every trace it crosses. */}
                  {layer.current && interactive && (() => { const C = layer.current, D = (C.reach || 320) * 2, period = C.period || 3.2, n = C.pulses || 2, cx = (C.x / 100) * W, cy = (C.y / 100) * H;
                    const ring = "radial-gradient(circle closest-side, transparent 60%, #000 80%, transparent 99%)";
                    return (
                      <div key="current" aria-hidden="true" style={{ ...abs, left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "none", mixBlendMode: "screen", opacity: C.strength ?? 0.9, transform: `${slide} scale(${layer.scale ?? 1})`, transition: "transform var(--ease, 500ms) ease-out" }}>
                        <svg width="0" height="0" style={{ position: "absolute" }}><filter id={`${uid}cur${layer.id}`} colorInterpolationFilters="sRGB"><feColorMatrix values="0 0 0 0 1  0 0 0 0 .95  0 0 0 0 .7  1.6 1.6 -3.2 0 -1.3" /></filter></svg>
                        {Array.from({ length: n }, (_, k) => (
                          <div key={k} style={{ position: "absolute", left: cx - D / 2, top: cy - D / 2, width: D, height: D, WebkitMaskImage: ring, maskImage: ring, WebkitMaskRepeat: "no-repeat", maskRepeat: "no-repeat", WebkitMaskPosition: "center", maskPosition: "center", WebkitMaskSize: "0% 0%", maskSize: "0% 0%",
                            animation: `rc3-current ${period}s linear ${(-(k * period) / n).toFixed(2)}s infinite` }}>
                            <img src={layer.src} alt="" draggable={false} decoding="async" style={{ position: "absolute", left: D / 2 - cx, top: D / 2 - cy, width: W, height: H, maxWidth: "none", filter: `url(#${uid}cur${layer.id}) drop-shadow(0 0 2px rgba(255,246,200,.95)) drop-shadow(0 0 6px rgba(255,214,110,.8))` }} /> {/* the bloom is what shows: gold lit on gold barely reads, its spill on the dark board does */}
                          </div>
                        ))}
                      </div>
                    ); })()}
                  {/* A night sky (layer.sky: { top, bottom, glow } colours; stars, how many; gold, the share of them that are gold; seed).
                      Drawn in code OVER the layer, so the layer's own picture is not seen: a deep gradient, a soft light behind the
                      middle, and small stars scattered by a fixed seed. On the live card each star twinkles on its own clock. It
                      rides the layer's parallax, so the sky slides behind whatever stands in front. Drawn on stills too. */}
                  {layer.sky && (() => { const K = layer.sky, n = K.stars ?? 70, seed = K.seed ?? 3, rnd = (i, k) => { const x = Math.sin((i + 1) * 127.1 + k * 311.7 + seed * 74.7) * 43758.5453; return x - Math.floor(x); };
                    return (
                      <div key="sky" aria-hidden="true" style={{ ...abs, left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "none", overflow: "hidden", transform: `${slide} scale(${layer.scale ?? 1})`, transition: interactive ? "transform var(--ease, 500ms) ease-out" : undefined,
                        background: `radial-gradient(ellipse 62% 46% at 50% 36%, ${K.glow || "rgba(70,110,220,.5)"} 0, rgba(40,60,160,0) 100%), linear-gradient(180deg, ${K.top || "#070b2c"} 0%, ${K.mid || "#101a52"} 55%, ${K.bottom || "#1c1450"} 100%)` }}>
                        {Array.from({ length: n }, (_, i) => { const r2 = (v) => Math.round(v * 100) / 100; /* TWO DECIMALS (2026-12-18): the server and the browser could differ in a long number's last digit, and the page failed to hydrate */ const big = rnd(i, 3) > 0.86, size = r2(big ? 2.4 + rnd(i, 4) * 1.4 : 0.9 + rnd(i, 4) * 1.1), gold = rnd(i, 5) < (K.gold ?? 0.3), c = gold ? "255,224,138" : "236,242,255", period = 2.2 + rnd(i, 6) * 3.6;
                          return <div key={i} style={{ position: "absolute", left: `${(rnd(i, 1) * 100).toFixed(2)}%`, top: `${(rnd(i, 2) * 100).toFixed(2)}%`, width: size, height: size, marginLeft: r2(-size / 2), marginTop: r2(-size / 2), borderRadius: "50%",
                            background: `rgba(${c},1)`, boxShadow: big ? `0 0 4px 1px rgba(${c},.7)` : `0 0 2px rgba(${c},.6)`, opacity: r2(0.45 + rnd(i, 7) * 0.5), "--t0": (0.25 + rnd(i, 7) * 0.3).toFixed(2),
                            ...(interactive ? { animation: `rc3-twinkle ${period.toFixed(2)}s ease-in-out ${(-rnd(i, 8) * period).toFixed(2)}s infinite` } : null) }} />; })}
                      </div>
                    ); })()}
                  {/* layer.flames: [{ x, y, r }] the foot of each flame (its wick) in % of the layer, and r, the reach of
                      the window cut around it, in px of the card. Each is the layer again, clipped to that one flame,
                      flickering on its own clock about its own wick, with a soft glow that breathes behind it. */}
                  {layer.flames && interactive && layer.flames.map((f, fi) => { const period = 1.5 + ((fi * 5) % 4) * 0.23, delay = -((fi * 0.618) % 1) * period, r = f.r || 14;
                    return (
                      <React.Fragment key={`flame${fi}`}>
                        <div aria-hidden="true" style={{ ...abs, left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "none", mixBlendMode: "screen", transform: `${slide} scale(${layer.scale ?? 1})`, transition: "transform var(--ease, 500ms) ease-out" }}>
                          <div style={{ position: "absolute", left: `${f.x}%`, top: `${f.y}%`, width: r * 5, height: r * 5, marginLeft: -r * 2.5, marginTop: -r * 3.1, borderRadius: "50%",
                            background: "radial-gradient(circle, rgba(255,214,120,.5) 0, rgba(255,170,60,.2) 35%, rgba(255,150,40,0) 70%)", animation: `rc3-flicker ${(period * 1.7).toFixed(2)}s ease-in-out ${delay.toFixed(2)}s infinite` }} />
                        </div>
                        <img src={layer.src} alt="" aria-hidden="true" draggable={false} decoding="async" style={{ ...abs, left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "none",
                          transform: `${slide} scale(${layer.scale ?? 1})`, transition: "transform var(--ease, 500ms) ease-out", clipPath: `circle(${r}px at ${f.x}% calc(${f.y}% - ${r * 0.62}px))`,
                          transformOrigin: `${f.x}% ${f.y}%`, animation: `rc3-flicker ${period.toFixed(2)}s ease-in-out ${delay.toFixed(2)}s infinite` }} />
                      </React.Fragment>
                    ); })}
                  {/* Where a click counts as a click on the wheel: its disc, sliding with it. Nothing is drawn. */}
                  {layer.spin && interactive && <div data-spin-hit="" aria-hidden="true" style={{ position: "absolute", left: `${layer.spin.x}%`, top: `${layer.spin.y}%`, width: ((layer.spin.r || 30) / 100) * W * 2, height: ((layer.spin.r || 30) / 100) * W * 2, marginLeft: -((layer.spin.r || 30) / 100) * W, marginTop: -((layer.spin.r || 30) / 100) * W, borderRadius: "50%", pointerEvents: "none", transform: slidePx }} />}
                  {layer.bolts && interactive && (
                    <svg aria-hidden="true" viewBox={`0 0 ${W} ${H}`} style={{ ...abs, left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "none", mixBlendMode: "screen", overflow: "visible",
                      transform: `${slide} scale(${layer.scale ?? 1})`, transition: "transform var(--ease, 500ms) ease-out", filter: `drop-shadow(0 0 2px #fff) drop-shadow(0 0 5px ${layer.bolts.color || "#59c2ff"}) drop-shadow(0 0 12px ${layer.bolts.color || "#59c2ff"})` }}>
                      {boltPaths(layer.bolts).map((b, bi) => <path key={bi} d={b.d} fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round"
                        style={{ opacity: 0, animation: `rc3-bolt ${b.period.toFixed(2)}s linear ${b.delay.toFixed(2)}s infinite` }} />)}
                    </svg>
                  )}
                  {light?.glint}
                  {/* Glints (layer.glints: points in % of the layer, each { x, y, size? }): four-pointed sparks that
                      flare and die one after another, each on its own clock, riding the layer as it slides. On the
                      live card only; a turn of the card brightens them. */}
                  {layer.glints && interactive && (
                    <div aria-hidden="true" style={{ ...abs, left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "none", mixBlendMode: "screen",
                      transform: `${slide} scale(${layer.scale ?? 1})`, transition: "transform var(--ease, 500ms) ease-out", opacity: "calc(.75 + var(--lit, 0) * .25)", ...rockFx }}>
                      {layer.glints.map((g, gi) => {
                        const size = (g.size || 1) * 66, period = 2.1 + ((gi * 7) % 5) * 0.45;
                        return <div key={gi} style={{ position: "absolute", left: `${g.x}%`, top: `${g.y}%`, width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2,
                          animation: `rc3-glint ${period}s ease-in-out ${(-((gi * 0.618) % 1) * period).toFixed(2)}s infinite`, scale: "0",
                          background: `radial-gradient(circle, #fff 0, rgba(255,255,255,.95) 7%, ${g.color || "rgba(190,220,255,.55)"} 18%, transparent 38%), linear-gradient(90deg, transparent 4%, rgba(255,255,255,.95) 50%, transparent 96%) center / 100% 7% no-repeat, linear-gradient(0deg, transparent 4%, rgba(255,255,255,.95) 50%, transparent 96%) center / 7% 100% no-repeat` }} />;
                      })}
                    </div>
                  )}
                  {light && apparition.mask && (
                    <div aria-hidden="true" style={{ ...abs, left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "none",
                      transform: `${slide} scale(${layer.scale ?? 1})`, transition: interactive ? "transform var(--ease, 500ms) ease-out, opacity var(--ease, 500ms) ease-out" : undefined,
                      WebkitMaskImage: `url("${apparition.mask}")`, maskImage: `url("${apparition.mask}")`, WebkitMaskSize: "100% 100%", maskSize: "100% 100%",
                      opacity: apparition.maskLight
                        ? `calc(${(apparition.rest ?? 0.05) * (apparition.strength ?? 1)} + var(--lit, 0) * ${(1 - (apparition.rest ?? 0.05)) * (apparition.strength ?? 1)})`
                        : "calc(.12 + var(--lit, 0) * .88)",
                      ...(apparition.maskLight
                        // Light: the masked shape brightens in its own colour, with rays turning inside it.
                        ? { mixBlendMode: "screen", filter: `drop-shadow(0 0 5px ${apparition.color})`,
                            backgroundImage: `repeating-conic-gradient(from calc(var(--ry, 0deg) * 5 - var(--rx, 0deg) * 5) at ${apparition.cx}% ${apparition.cy}%, transparent 0deg, rgba(255,244,190,.5) 3deg, transparent 6deg, transparent 15deg), radial-gradient(circle at ${apparition.cx}% ${apparition.cy}%, #ffe9a0 0px, ${apparition.color} 45px, ${apparition.color} 200px)` }
                        // Embers: the masked shape burns from hot yellow at her out to deep red.
                        : { filter: "drop-shadow(0 0 2px #ff7a1a) drop-shadow(0 0 7px rgba(255, 80, 0, .85))",
                            backgroundImage: `radial-gradient(circle at ${apparition.cx}% ${apparition.cy}%, #ffe45c 0px, #ff8a1a calc(60px + var(--lit, 0) * 40px), #ff4400 calc(95px + var(--lit, 0) * 50px), #d92a00 190px)` }) }} />
                  )}
                  {/* A flash along the masked lines (apparition.flash, its period in seconds): a ring of light that runs
                      out from her through the mask, over and over, on the live card only. Brighter as the card tilts. */}
                  {light && apparition.mask && apparition.flash && interactive && (
                    <div aria-hidden="true" style={{ ...abs, left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "none", mixBlendMode: "screen",
                      transform: `${slide} scale(${layer.scale ?? 1})`, transition: "transform var(--ease, 500ms) ease-out, opacity var(--ease, 500ms) ease-out",
                      WebkitMaskImage: `url("${apparition.mask}")`, maskImage: `url("${apparition.mask}")`, WebkitMaskSize: "100% 100%", maskSize: "100% 100%",
                      opacity: "calc(.45 + var(--lit, 0) * .55)", filter: `drop-shadow(0 0 4px ${apparition.color})` }}>
                      <div style={{ position: "absolute", inset: 0, backgroundRepeat: "no-repeat", backgroundPosition: `${apparition.cx}% ${apparition.cy}%`,
                        backgroundImage: `radial-gradient(circle at ${apparition.cx}% ${apparition.cy}%, transparent 0%, transparent 7%, rgba(255,253,235,1) 10%, rgba(255,238,170,.75) 12%, transparent 16%)`,
                        animation: `rc3-flash ${apparition.flash}s ease-out infinite` }} />
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>
          {wasLive && data.live3d && <RcanaLive3D key={data.id} kind={data.live3d} paused={!interactive} style={{ position: "absolute", left: 0, top: 0, width: 480, height: 470 }} />}
          {/* Full art: the shade the words stand on. A soft pool behind the rules, widest in the middle and thinning
              to almost nothing at the sides so the picture's corners stay bright, over a band at the foot for the name. */}
          {fullArt && <div aria-hidden="true" style={{ ...abs, left: 0, top: 380, width: 480, height: artH - 380, pointerEvents: "none",
            background: "radial-gradient(ellipse 76% 44% at 50% 42%, rgba(10,6,19,.86) 0%, rgba(10,6,19,.68) 52%, rgba(10,6,19,0) 100%), linear-gradient(180deg, rgba(10,6,19,0) 0%, rgba(10,6,19,0) 50%, rgba(10,6,19,.65) 80%, rgba(10,6,19,.90) 100%)" }} />}
        </div>
        {/* The base outline uses the exact SVG geometry of the foil mask, avoiding a second inset rail. */}
        <svg aria-hidden="true" viewBox={`0 0 ${W} ${H}`} style={{ ...abs, inset: 0, width: W, height: H, pointerEvents: "none" }}><rect x="15" y="15" width="482" height={fullArt ? FULL_ART_H + 2 : 680} rx="11" fill="none" stroke={GOLD} strokeWidth="2" /></svg>

        <svg aria-hidden="true" viewBox={`0 0 ${W} ${H}`} style={{ ...abs, inset: 0, width: W, height: H, pointerEvents: "none" }}
          dangerouslySetInnerHTML={{ __html: "" }} />

        {/* Top left: what it costs. */}
        {m.topLeft?.shape === "drop" && (
          <svg role="img" aria-label={m.topLeft.label} viewBox="0 0 100 116" style={{ ...abs, left: TL_DROP.x, top: TL_DROP.y, width: 96, height: 111 }}>
            <path d={DROP_OUTER} fill={INK} stroke={INK} strokeWidth="9" strokeLinejoin="round" />
            <path d={DROP_OUTER} fill={GOLD_LO} /><path d={DROP_INNER} fill={GOLD_HI} />
            <text x="50" y={dropNum(m.topLeft.value).y} style={num(dropNum(m.topLeft.value).size)}>{m.topLeft.value}</text>
          </svg>
        )}
        {m.topLeft?.shape === "coin" && (
          <svg role="img" aria-label={m.topLeft.label} viewBox="0 0 100 100" style={{ ...abs, left: TL.x, top: TL.y, width: 100, height: 100 }}>
            <circle cx="50" cy="50" r="49" fill={INK} /><circle cx="50" cy="50" r="45" fill={GOLD_LO} /><circle cx="50" cy="50" r="39" fill={GOLD_HI} />
            <circle cx="50" cy="50" r="33" fill="none" stroke={GOLD_LO} strokeWidth="2" />
            <text x="50" y={String(m.topLeft.value).length > 1 ? 69 : 75} style={num(String(m.topLeft.value).length > 2 ? 40 : String(m.topLeft.value).length > 1 ? 50 : 66)}>{m.topLeft.value}</text>
          </svg>
        )}

        {/* Top right: the plate. */}
        {plate && (
          <svg role="img" aria-label={m.plate.label} viewBox={`0 0 ${plate.w} ${plate.height || 104}`} style={{ ...abs, left: plate.x, top: 0, width: plate.w, height: plate.height || 104 }}>
            <defs><radialGradient id={`${uid}-plate-depth`} cx="48%" cy="38%" r="75%"><stop stopColor={plateShades[0]}/><stop offset=".6" stopColor={plateShades[1]}/><stop offset="1" stopColor={plateShades[2]}/></radialGradient></defs>
            {integratedPlate(m) ? <g data-integrated-value-panel="">
              <path d={cornerPlatePaths(plate).divider} fill="none" stroke={INK} strokeWidth="12" strokeLinejoin="round" />
              <path d={cornerPlatePaths(plate).field} fill={`url(#${uid}-plate-depth)`} />
              <path d={cornerPlatePaths(plate).divider} fill="none" stroke={GOLD} strokeWidth="4" strokeLinejoin="round" />
              <path d={cornerPlatePaths(plate).frame} fill="none" stroke={GOLD} strokeWidth="2" />
            </g> : <><polygon points={shapes.hull} fill={INK} /><polygon points={shapes.rim} fill={GOLD} /><polygon points={shapes.field} fill={`url(#${uid}-plate-depth)`} /></>}
            {m.plate.caption && <text x={plate.cx} y="38" style={{ fontFamily: CAPS, fontSize: 13.5, letterSpacing: "0.18em", fill: PARCHMENT, textAnchor: "middle" }}>{m.plate.caption.toUpperCase()}</text>}
            <MirrorValue uid={uid} stageRef={stageRef} x={plate.cx} y={plate.banner && !m.plate.caption ? 78 : m.plate.caption ? 87 : String(m.plate.value).length > 3 ? 82 : 84} value={m.plate.value} textStyle={num(m.plate.caption ? 50 : String(m.plate.value).length > 3 ? 55 : 62, GILT, { stroke: INK, strokeWidth: 6, paintOrder: "stroke", strokeLinejoin: "round" })} />
            {m.plate.halo && <><ellipse cx={plate.cx} cy="20" rx="30" ry="8" fill="none" stroke={INK} strokeWidth="10" /><ellipse cx={plate.cx} cy="20" rx="30" ry="8" fill="none" stroke="#ffe066" strokeWidth="5" /></>}
          </svg>
        )}

        {/* Integrated parchment shares the inner frame with the illustration and title. */}
        {!fullArt && <svg aria-hidden="true" viewBox="0 0 512 710" style={{ ...abs, inset: 0, width: W, height: H, pointerEvents: "none" }}><path d="M16 440 H496 V594 Q490 594 484 586 H28 Q22 594 16 594 Z" fill={PARCHMENT} /><path d="M16 440 H496 M16 594 Q22 594 28 586 H484 Q490 594 496 594" fill="none" stroke={GOLD} strokeWidth="2" /></svg>}
        {!fullArt && !tri && <IntegratedRules model={m} pearl={pearl} />}
        {fullArt && <IntegratedRules model={m} pearl={pearl} fullArt left={tx + (tw - rw) / 2} width={rw} />}
        {tri && <>
        {/* THE APPARITION KEYWORD (APPARITION_KEYWORD, below the imports): every card that carries Our Lady's image wears
            the badge at the head of its text box, a dark pill in a rainbow rim with her eight-pointed star, and beside
            it what witnessing her gives. The rules sit a little lower to make room. */}
        {m.keyword && (
          <div style={{ ...abs, left: tx, top: 459, width: tw, height: 18, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, whiteSpace: "nowrap" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4, height: 18, boxSizing: "border-box", padding: "0 8px 0 6px", borderRadius: 9, border: "1.5px solid transparent",
              background: `linear-gradient(${INK}, ${INK}) padding-box, ${m.keyword.star ? 'linear-gradient(90deg, #ff5f6d, #ffc371, #f9f871, #5ee7a0, #4facfe, #b98cff, #ff5f6d)' : `linear-gradient(90deg, ${GOLD_LO}, ${GOLD_HI}, ${GOLD_LO})`} border-box`,
              fontFamily: CAPS, fontSize: 12, lineHeight: 1, letterSpacing: "0.14em", textTransform: "uppercase", color: "#ffe9a6" }}>
              {m.keyword.syn && <svg aria-hidden="true" viewBox="-10 -10 20 20" style={{ width: 12, height: 10, flex: "none" }}><circle cx="-3.4" cy="0" r="5" fill="none" stroke="#ffd95a" strokeWidth="2.2" /><circle cx="3.4" cy="0" r="5" fill="none" stroke="#ffd95a" strokeWidth="2.2" /></svg>}
              {!m.keyword.star && !m.keyword.syn && <svg aria-hidden="true" viewBox="-10 -10 20 20" style={{ width: 10, height: 10, flex: "none" }}><ellipse cx="0" cy="-1" rx="8" ry="3.4" fill="none" stroke="#ffd95a" strokeWidth="2.4" /></svg>}
              {m.keyword.star && <svg aria-hidden="true" viewBox="-10 -10 20 20" style={{ width: 10, height: 10, flex: "none" }}>
                <polygon fill="#ffd95a" points={Array.from({ length: 16 }, (_, k) => { const r = k % 2 ? 4 : 9.6; const a = (k * Math.PI) / 8 - Math.PI / 2; return `${(r * Math.cos(a)).toFixed(2)},${(r * Math.sin(a)).toFixed(2)}`; }).join(" ")} />
              </svg>}
              {m.keyword.name}
            </span>
            {m.keyword.syn && m.pair && <PairMedal pair={m.pair} size={24} /* the Trader line is 18 high, with the rules close under it */ />}
            <span style={{ fontFamily: CAPS, fontSize: 11, lineHeight: 1, letterSpacing: "0.14em", textTransform: "uppercase", color: "#7a4f00", ...(fullArt ? { color: "#ffe08a", ...ON_ART, WebkitTextStroke: "2.4px #0a0613" } : null) }}>{m.keyword.gift}</span>
          </div>
        )}
        <div style={{ ...abs, left: tx + (tw - rw) / 2, top: m.keyword ? 476 : 462, width: rw, height: vul ? textRoom : (m.flavor && !flavorOnly ? 74 : 118) - (m.keyword ? 13 : 0), display: "flex", alignItems: "center", justifyContent: "center" }}>
          <p style={{ margin: 0, textAlign: "center", fontFamily: BODY, fontSize: textSize, lineHeight: textLead, letterSpacing: "0.14em", textTransform: "uppercase", color: "#24160a", textWrap: "balance" /* lines of even length: no word left alone at a line's end */, ...(fullArt ? { color: "#fff", fontWeight: 700, ...ON_ART } : null) }}><RulesText text={m.text} /></p>
          {flavorOnly && <p style={{ margin: 0, textAlign: "center", fontFamily: BODY, fontSize: m.flavor.length > 48 ? 13 : 14.5, fontStyle: "italic", lineHeight: 1.5, letterSpacing: "0.14em", textTransform: "uppercase", color: "#4a3520", textWrap: "balance" }}>{m.flavor}</p>}
        </div>
        {/* A Trader's foot (2026-12-08): the vulnerability, then their line of flavor. */}
        {vul && (
          <div style={{ ...abs, left: tx, top: VUL_FOOT - vulFoot, width: tw, height: vulFoot, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", gap: 4 }}>
            <p style={{ margin: 0, textAlign: "center", fontFamily: BODY, fontSize: VUL_SIZE, lineHeight: `${VUL_LINE}px`, letterSpacing: "0.12em", textTransform: "uppercase", color: "#7a1414", textWrap: "balance" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 4, height: 14, boxSizing: "border-box", padding: "0 8px 0 6px", marginRight: 7, borderRadius: 7, background: "#9c1c1c", color: "#ffe9a6", fontFamily: CAPS, fontSize: 10.5, lineHeight: 1, letterSpacing: "0.14em", verticalAlign: "0.09em" }}>
                <svg aria-hidden="true" viewBox="-10 -10 20 20" style={{ width: 10, height: 10, flex: "none" }}><path d="M0,-7.5 L8.6,7 L-8.6,7 Z" fill="#ffd95a" stroke="#ffd95a" strokeWidth="2.4" strokeLinejoin="round" /><path d="M0,-2.6 V1.9 M0,4.9 V5" fill="none" stroke="#9c1c1c" strokeWidth="2.5" strokeLinecap="round" /></svg>
                Vulnerability
              </span>
              {vul}
            </p>
            {m.flavor && <p style={{ margin: 0, textAlign: "center", whiteSpace: "nowrap", fontFamily: BODY, fontSize: m.flavor.length > 56 ? 9 : m.flavor.length > 46 ? 10 : 11.5, fontStyle: "italic", lineHeight: "15px", letterSpacing: m.flavor.length > 56 ? "0.08em" : "0.14em", textTransform: "uppercase", color: "#4a3520" }}>{m.flavor}</p>}
          </div>
        )}
        {m.flavor && !flavorOnly && !vul && (
          <>
            <svg aria-hidden="true" viewBox="0 0 160 12" style={{ ...abs, left: tx + tw / 2 - 80, top: 538, width: 160, height: 12 }}>
              <line x1="0" y1="6" x2="62" y2="6" stroke={fullArt ? GILT : "#b9892f"} strokeWidth="1.5" /><line x1="98" y1="6" x2="160" y2="6" stroke={fullArt ? GILT : "#b9892f"} strokeWidth="1.5" />
              <polygon points="80,1 86,6 80,11 74,6" fill={m.color} /><polygon points="68,3.5 71,6 68,8.5 65,6" fill="#b9892f" /><polygon points="92,3.5 95,6 92,8.5 89,6" fill="#b9892f" />
            </svg>
            <p style={{ ...abs, left: tx, top: 554, width: tw, textAlign: "center", fontFamily: BODY, fontSize: m.flavor.length > (tri ? 40 : 48) ? 10 : 11.5, fontStyle: "italic", lineHeight: 1.3, letterSpacing: "0.14em", textTransform: "uppercase", color: "#4a3520", ...(fullArt ? { color: "#f4ecd8", ...ON_ART, WebkitTextStroke: "2.4px #0a0613" } : null) }}>{m.flavor}</p>
          </>
        )}

        </>}
        {tri && <><Trinity at={m.attrs} color={m.color} style={{ ...abs, left: 36, top: 449, width: 124, height: 124 }} tipBox={{ left: 162, top: 452, width: 308, height: 130 }} /><div style={{ ...abs, left: 156, top: 458, width: 1, height: 118, background: "#b9892f", opacity: 0.6 }} /></>}
        {/* THE TRADER'S d8, AT THE FOOT (2026-12-17; Michelle: "Should we move the Trader number down to the left of the Trader name"): left of the
            name, mirroring the RL80 seal on the right (left 426, top 608, 60 wide), so the top left is a price on every card and the art is clear. */}
        {m.corner?.shape === "die" && (
          <svg role="img" aria-label={m.corner.label} viewBox="0 0 100 100" style={{ ...abs, left: 38, top: 612, width: 78, height: 78 }}> {/* 62 wide at left 24 for an hour: "smaller and too far left" (Michelle); now as large as it was at the top, centred on the name */}
            <circle cx="50" cy="50" r="48" fill={INK} stroke={GOLD} strokeWidth="2" />
            <g transform="translate(10 7) scale(.8)">
            <polygon points={D8_HULL} fill={INK} stroke={INK} strokeWidth="8" strokeLinejoin="round" />
            <polygon points="50,5 11,30 9,75" fill="#c98a00" /><polygon points="50,5 89,30 91,75" fill="#a56c00" /><polygon points="9,75 91,75 50,96" fill="#5c3b00" /><polygon points="50,5 9,75 91,75" fill={GOLD_HI} />
            <text x="50" y="70" style={num(40)}>{m.corner.value}</text>
            </g>
          </svg>
        )}
        {m.corner?.shape === "drop" && (
          <svg role="img" aria-label={m.corner.label} viewBox="0 0 100 116" style={{ ...abs, left: BL_DROP.x, top: BL_DROP.y, width: 78, height: 91 }}>
            <path d={DROP_OUTER} fill={INK} stroke={INK} strokeWidth="9" strokeLinejoin="round" />
            <path d={DROP_OUTER} fill={GOLD_LO} /><path d={DROP_INNER} fill={GOLD_HI} />
            <text x="50" y="90" style={num(38)}>{m.corner.value}</text>
          </svg>
        )}

        {/* The metal: polished gold or rainbow foil through the mask, over the flat gold beneath. */}
        {foil && (
          <svg aria-hidden="true" viewBox={`0 0 ${W} ${H}`} style={{ ...abs, left: 0, top: 0, width: W, height: H, pointerEvents: "none" }}>
            <defs>
              <linearGradient id={`${uid}-foil`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={foil.x2} y2={foil.y2} spreadMethod="repeat">
                {foil.stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
              </linearGradient>
              <linearGradient id={`${uid}-sheen`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="430" y2="190" spreadMethod="repeat">
                <stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="0.42" stopColor="#fff" stopOpacity="0" /><stop offset="0.5" stopColor="#fff" stopOpacity={foil.sheen} /><stop offset="0.58" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#fff" stopOpacity="0" />
              </linearGradient>
              <mask id={`${uid}-metal`} maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H} dangerouslySetInnerHTML={{ __html: metalMaskMarkup(m, fullArt) }} />
            </defs>
            <rect x="0" y="0" width={W} height={H} fill={`url(#${uid}-foil)`} mask={`url(#${uid}-metal)`} />
            <rect x="0" y="0" width={W} height={H} fill={`url(#${uid}-sheen)`} mask={`url(#${uid}-metal)`} />
          </svg>
        )}
        {/* The mirror: polished gold whose bands slide against the lean, under a glare that follows the pointer. */}
        {mirror && (
          <div aria-hidden="true" style={{ ...abs, left: 0, top: 0, width: W, height: H, pointerEvents: "none", WebkitMaskImage: metalMaskUrl(m, fullArt), maskImage: metalMaskUrl(m, fullArt), WebkitMaskSize: "100% 100%", maskSize: "100% 100%", WebkitMaskRepeat: "no-repeat", maskRepeat: "no-repeat" }}>
            <div data-gold-foil style={{ ...abs, inset: 0, backgroundImage: "linear-gradient(calc(118deg + var(--ry, 0deg) * 1.2), #916020 0%, #d4a343 10%, #fff1bf 19%, #b8822d 26%, #f2cd76 33%, #fff9df 40%, #9a6825 46%, #e4b953 50%, #fffde9 53%, #f6da91 57%, #a87329 64%, #dcb15a 73%, #fff3cc 84%, #b4883d 93%, #f4d584 100%)", backgroundSize: "220% 180%", backgroundPosition: "calc(50% + (50% - var(--mx, 50%)) * 1.8) calc(50% + (50% - var(--my, 50%)) * 1.2)", transition: "background-position var(--ease, 500ms) ease-out" }} />
            <div style={{ ...abs, inset: 0, mixBlendMode: "screen", backgroundImage: "radial-gradient(circle at var(--mx, 50%) var(--my, 50%), rgba(255,255,255,.95) 0%, rgba(255,246,196,.5) 16%, rgba(255,255,255,0) 42%)" }} />
            {/* Engraved: the cross-hatch, which shifts a little against the lean so the cuts catch the light in turn. */}
            {engraved && <div style={{ ...abs, inset: 0, mixBlendMode: "overlay", backgroundImage: ENGRAVING, backgroundPosition: "calc((50% - var(--mx, 50%)) * .4) calc((50% - var(--my, 50%)) * .4)" }} />}
          </div>
        )}
        {pearl && <div aria-hidden="true" data-pearl-frame style={{ ...abs, inset: 0, width: W, height: H, pointerEvents: "none", ...PEARL_SURFACE, ...(goldApparition ? { backgroundImage: MIRROR_TEXT } : {}), WebkitMaskImage: pearlMaskUrl(m, fullArt), maskImage: pearlMaskUrl(m, fullArt), WebkitMaskSize: "100% 100%", maskSize: "100% 100%" }}><ApparitionFoil stageRef={stageRef} scale={scale} interactive={interactive} gold={goldApparition} /></div>}
        {(foil || mirror) && (
          <svg aria-hidden="true" viewBox={`0 0 ${W} ${H}`} style={{ ...abs, left: 0, top: 0, width: W, height: H, pointerEvents: "none" }}>
            {/* The numerals the foil covered go back on top, in ink. */}
            {m.topLeft?.shape === "drop" && (
              <g transform={`translate(${TL_DROP.x},${TL_DROP.y}) scale(${TL_DROP.sx},${TL_DROP.sy})`}>
                <path d={DROP_INNER} fill="none" stroke="#3a1c00" strokeOpacity="0.45" strokeWidth="1.6" /><text x="50" y={dropNum(m.topLeft.value).y} style={num(dropNum(m.topLeft.value).size)}>{m.topLeft.value}</text>
              </g>
            )}
            {m.topLeft?.shape === "coin" && (
              <g transform={`translate(${TL.x},${TL.y})`}>
                <circle cx="50" cy="50" r="39" fill="none" stroke="#3a1c00" strokeOpacity="0.45" strokeWidth="1.6" />
                <text x="50" y={String(m.topLeft.value).length > 1 ? 69 : 75} style={num(String(m.topLeft.value).length > 2 ? 40 : String(m.topLeft.value).length > 1 ? 50 : 66)}>{m.topLeft.value}</text>
              </g>
            )}
            {m.corner?.shape === "drop" && (
              <g transform={`translate(${BL_DROP.x},${BL_DROP.y}) scale(${BL_DROP.sx},${BL_DROP.sy})`}>
                <path d={DROP_INNER} fill="none" stroke="#3a1c00" strokeOpacity="0.45" strokeWidth="1.6" /><text x="50" y="90" style={num(38)}>{m.corner.value}</text>
              </g>
            )}
          </svg>
        )}

        {/* THE PLATE'S MARK (m.plate.mark; rcana3Model, 2026-12-07): a badge on the plate's cut corner where an Asset's number is not
            the price the market's offer starts from. A d8 with its target: the number is what that roll pays. An hourglass: the number
            is only where the card starts, and it moves while the card is held. Drawn over the metal, in flat gold. */}
        {plate && m.plate.mark && (
          <svg role="img" aria-label={m.plate.mark.kind === "die" ? `Roll ${m.plate.mark.need} or higher` : "It changes while you hold it"} viewBox="0 0 100 100" style={{ ...abs, left: plate.x - 35, top: plate.shoulder - 25, width: 58, height: 58 }}>
            <title>{m.plate.label}</title>
            {m.plate.mark.kind === "die" ? (
              <>
                <polygon points={D8_HULL} fill={INK} stroke={INK} strokeWidth="8" strokeLinejoin="round" />
                <polygon points="50,5 11,30 9,75" fill="#c98a00" /><polygon points="50,5 89,30 91,75" fill="#a56c00" /><polygon points="9,75 91,75 50,96" fill="#5c3b00" /><polygon points="50,5 9,75 91,75" fill={GOLD_HI} />
                <text x="50" y="69" style={num(34)}>{m.plate.mark.need}+</text>
              </>
            ) : (
              <>
                <circle cx="50" cy="50" r="46" fill={INK} /><circle cx="50" cy="50" r="40" fill={GOLD_LO} /><circle cx="50" cy="50" r="34" fill={GOLD_HI} />
                <path d="M34 27 H66 M34 73 H66" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
                <path d="M38 29 H62 C62 43 54 46 54 50 C54 54 62 57 62 71 H38 C38 57 46 54 46 50 C46 46 38 43 38 29 Z" fill="none" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
                <path d="M43 36 H57 Q55 43 50 46 Q45 43 43 36 Z M41 69 Q50 55 59 69 Z" fill={INK} />
              </>
            )}
          </svg>
        )}
        {/* COMPANION AND SET (m.pair, m.set; rcana3Model): two small medallions on the text box's top edge, either side of the tab. */}
        {!fullArt && m.pair && !(m.keyword && m.keyword.syn) /* in the Synergy line instead (PairMedal), since 2026-12-16 */ && (
          <div role="img" aria-label={m.pair.label} title={m.pair.label} style={{ ...abs, left: 436, top: 422, width: 36, height: 36, boxSizing: "border-box", borderRadius: "50%", border: `2px solid ${GOLD}`, background: INK, overflow: "hidden", display: "grid", placeItems: "center" }}>
            <span style={{ gridArea: "1 / 1", fontFamily: CAPS, fontSize: 15, lineHeight: 1, letterSpacing: "0.04em", color: "#ffe9a6" }}>{m.pair.initials}</span>
            {m.pair.art && <img src={m.pair.art} alt="" onError={(e) => { e.currentTarget.style.display = "none"; }} style={m.pair.focus ? { position: "absolute", maxWidth: "none", width: `${m.pair.focus[2] * 100}%`, height: "auto", left: `calc(50% - ${m.pair.focus[0] * m.pair.focus[2] * 100}%)`, top: `calc(50% - ${m.pair.focus[1] * m.pair.focus[2] * FACE_TALL * 100}%)`, background: INK /* framed on the face or the subject (FACE_FOCUS) */ } : { gridArea: "1 / 1", width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 24%" /* the face, not the feet */, background: INK /* over the initials: they are for a card with no art */ }} />}
          </div>
        )}
        {!fullArt && m.set && (
          <div role="img" aria-label={m.set.label} title={m.set.label} style={{ ...abs, left: 40, top: 422, width: 36, height: 36, boxSizing: "border-box", borderRadius: "50%", border: `2px solid ${GOLD}`, background: INK, display: "grid", placeItems: "center" }}>
            <svg aria-hidden="true" viewBox="-10 -10 20 20" style={{ width: 22, height: 22, color: GOLD_HI }} dangerouslySetInnerHTML={{ __html: SYNERGY_GLYPHS[m.set.glyph] || '<polygon points="0,-9 7,0 0,9 -7,0" fill="currentColor"/>' }} />
          </div>
        )}
        {/* THE SET'S NAME under its badge (2026-12-16; Michelle asked what the badge meant: on a card whose Synergy line is taken, by its Epiphany,
            nothing said). Small capitals on the cream, clear of the keyword line, which is centred. */}
        {!fullArt && m.set && <p aria-hidden="true" style={{ ...abs, left: 22, top: 461, width: 72, margin: 0, textAlign: "center", fontFamily: CAPS, fontSize: 9.5, lineHeight: 1, letterSpacing: "0.12em", textTransform: "uppercase", color: "#7a4f00" }}>{m.set.name} set</p>}
        {/* The tab sits over the foil, so its lettering is never glazed. */}
        <div style={{ ...abs, left: 0, top: 423, width: W, display: "flex", justifyContent: "center", pointerEvents: "none" }}>
          <p style={{ margin: 0, height: 34, boxSizing: "border-box", padding: "0 22px", border: `2px solid ${GOLD}`, borderRadius: 8, background: m.color, color: "#ffe9a6", fontFamily: CAPS, fontSize: 21, lineHeight: "30px", letterSpacing: "0.14em", textTransform: "uppercase", whiteSpace: "nowrap" }}>{m.tab}</p>
        </div>

        {/* The name band. */}
        <p style={{ ...abs, left: nameLeft, top: data.id === "feast" ? 583 : 602, width: nameWidth, textAlign: "center", fontFamily: CAPS, fontSize: 15, letterSpacing: "0.34em", lineHeight: 1, textTransform: "uppercase", ...giltText, ...(fullArt ? { filter: ON_ART_GILT } : null) }}>{m.typeLabel}</p>
        {m.apparition && (
          <svg role="img" aria-label="Apparition (Epiphany): revealing this card grants one more action and a Miracle" viewBox="-10 -10 20 20" style={{ ...abs, left: nameLeft + nameWidth / 2 - String(m.typeLabel).length * 5.6 - 20, top: 600, width: 15, height: 15 }}>
            <polygon fill={GILT} stroke={INK} strokeWidth="0.8" points={Array.from({ length: 16 }, (_, k) => { const r = k % 2 ? 4 : 9.4; const a = (k * Math.PI) / 8 - Math.PI / 2; return `${(r * Math.cos(a)).toFixed(2)},${(r * Math.sin(a)).toFixed(2)}`; }).join(" ")} />
          </svg>
        )}
        <div style={{ ...abs, left: nameLeft, top: data.id === "feast" ? 604 : (m.define || m.handle) ? 617 : 624, width: nameWidth, height: data.id === "feast" ? 72 : (m.define || m.handle) ? 56 : 58, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <CardTitle name={data.id === "feast" ? "The Feast of\nPerpetual Profit" : m.name} width={nameWidth} style={{ ...(metal === "rainbow" || pearl ? giltText : { color: GILT }), WebkitTextStroke: metal === "rainbow" || pearl ? "0px" : "2px #fff8e8", paintOrder: "stroke fill", textShadow: metal === "rainbow" || pearl ? "none" : "0 2px 4px rgba(0,0,0,.7)" }} />
        </div>

        {/* WHAT IT MEANS (2026-12-15): a dictionary line under the name, for a player who has never traded (DEFINE in set/designs.js). */}
        {m.define && <p data-card-define style={{ ...abs, left: nameLeft, top: 676, width: nameWidth, margin: 0, textAlign: "center", whiteSpace: "nowrap", fontFamily: BODY, fontStyle: "italic", fontSize: m.define.length > 50 ? 10 : m.define.length > 42 ? 11 : 12, lineHeight: 1, letterSpacing: "0.02em", color: "#e8cd8c", ...(fullArt ? ON_ART : null) }}>{m.define}</p>}

        {/* A TRADER'S HANDLE (2026-12-17): where an Asset's definition goes, upright and spaced (Katy: @k80trades). */}
        {!m.define && m.handle && <p data-card-handle style={{ ...abs, left: nameLeft, top: 676, width: nameWidth, margin: 0, textAlign: "center", whiteSpace: "nowrap", fontFamily: BODY, fontSize: 13, lineHeight: 1, letterSpacing: "0.06em", color: "#e8cd8c", ...(fullArt ? ON_ART : null) }}>{m.handle}</p>}

        {/* Bottom right: THE SET'S MARK (2026-12-17; Michelle: one circular emblem, not two). The set's medallion (the Madonna and child in a
            gear, Mater ex Machina) where the RL80 seal was, then the set code and collector number ("MXM: 45/92"), then the copyright line
            ("© 2027 RL80"), which keeps the brand on the face and dates the set. Without a SET symbol the card keeps the seal of before. */}
        {SET?.symbol ? <img src={SET.symbol} alt={`${SET.name}, set ${SET.number}`} draggable={false} style={{ ...abs, left: 429, top: 606, width: 54, height: 54, display: "block", filter: "drop-shadow(0 1px 2px #0009)" }} />
          : <img src={SEAL} alt="The RL80 seal" draggable={false} style={{ ...abs, left: 426, top: 608, width: 60, height: "auto", display: "block" }} />}
        {pearl && !goldApparition && !SET?.symbol && <div aria-hidden="true" data-holo-seal-rim style={{ ...abs, left: 426, top: 608, width: 60, height: 65, isolation: "isolate", pointerEvents: "none", WebkitMaskImage: SEAL_RIM_MASK, maskImage: SEAL_RIM_MASK, WebkitMaskSize: "100% 100%", maskSize: "100% 100%" }}>
          <img src={SEAL} alt="" style={{ width: "100%", height: "100%", filter: "grayscale(1) brightness(1.18)", display: "block" }} />
          <div style={{ ...abs, inset: 0, ...PEARL_SURFACE, mixBlendMode: "color", opacity: .85 }} />
          <div style={{ ...abs, inset: 0, ...PEARL_SURFACE, mixBlendMode: "soft-light", opacity: .5 }} />
        </div>}
        {m.collector && <p data-card-number style={{ ...abs, left: SET?.symbol ? 416 : 426, top: SET?.symbol ? 664 : 678, width: SET?.symbol ? 80 : 60, margin: 0, textAlign: "center", whiteSpace: "nowrap", fontFamily: CAPS, fontSize: 13, letterSpacing: SET?.symbol ? "0.08em" : "0.12em", lineHeight: 1, color: "#e6d3a0", ...(fullArt ? { ...ON_ART, WebkitTextStroke: "2px #0a0613" } : null) }}>{SET?.code ? `${SET.code}: ${m.collector.replace(/\s/g, "")}` : m.collector}</p>}
        {SET?.year && <p data-card-copyright style={{ ...abs, left: 406, top: 680, width: 100, margin: 0, textAlign: "center", whiteSpace: "nowrap", fontFamily: CAPS, fontSize: 9, letterSpacing: "0.07em", lineHeight: 1, color: "#c4b080", ...(fullArt ? { ...ON_ART, WebkitTextStroke: "1.5px #0a0613" } : null) }}>© {SET.year} {SET.owner}</p>}
      </div>
      </div>
    </div>
  );
}
