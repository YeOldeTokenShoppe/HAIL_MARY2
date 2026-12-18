"use client";

// /rcana-print?id=<face id>[&scale=1][&live=1][&cred=angel-lateral|angel|angel-plain|angel-jaunty|angel-soft-rays|heart|oval|ribbon]
// /rcana-print?id=<face id>&frame=3[&metal=flat|gold|mirror|rainbow|engraved][&live=1]   the code-drawn frame (RcanaCard3)
// /rcana-print?words=1   no card: tells the page that frames this one what every card prints (see TellWords)
// /rcana-print?template=artifact[&subtype=remedy|grace|relic]
// The template has an empty art window, number, name, rules and cost, ready
// for export; its Artifact header and usage badge are the real components.
// ?template=event&subtype=calamity|opportunity|ambiguity uses the same system.
//
// One card, flat, on a transparent page: the print target for
// scripts/rcana-render-faces.mjs, which screenshots `.rc-stage` here into
// public/TCG/rcana/<id>/face.webp for the Playtest 2 table, the binder and
// anywhere else a card is shown as a picture rather than as the live stack.
// depth 0 flattens the planes into a print; FX sheets stay (they are painted
// on the card) but nothing moves. Not linked from anywhere.
import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import RcanaCard from "@/components/RcanaCard";
import RcanaCard3, { rcana3MetalFor, rcana3Model } from "@/components/RcanaCard3";
import RcanaFlipCard from "@/components/RcanaFlipCard";
import { RCANA_SET, RCANA_SET3, RCANA_ASPECT, toRcanaCard } from "@/game/rcana/cardFace";

// Live mode fits the card to the window it is embedded in. The embedding
// lightbox makes its iframe 124% of the card box (12% of slack on every side
// for the tilt to swing into), so the card is sized to the window / 1.24,
// whichever of width or height binds.
const LIVE_SLACK = 1.24;
function useFitScale(on) {
  const [scale, setScale] = useState(1);
  useEffect(() => {
    if (!on) return undefined;
    const fit = () => {
      const w = window.innerWidth / LIVE_SLACK;
      const h = window.innerHeight / LIVE_SLACK;
      setScale(Math.max(0.1, Math.min(w / 744, h / (744 / RCANA_ASPECT))));
    };
    fit();
    window.addEventListener("resize", fit);
    // The page shell paints black; inside a lightbox that would be a slab
    // around the card, so the frame's document goes clear.
    document.documentElement.style.background = "transparent";
    document.body.style.backgroundColor = "transparent";
    // EVERY LAYER CLEAR (2026-12-18; Michelle: a dark box behind the live card once Our Lady's rays shone behind it). The site's wrappers
    // between <body> and this page paint backgrounds of their own; each one from the card up to the window goes clear, and the page takes
    // the plain colour scheme, which the table's frame now asks for too (a scheme that differs makes a browser paint the frame opaque).
    document.documentElement.style.colorScheme = "normal";
    const clear = () => { for (let el = document.querySelector("main"); el; el = el.parentElement) { el.style.background = "transparent"; el.style.backgroundColor = "transparent"; } };
    clear(); const later = [setTimeout(clear, 50), setTimeout(clear, 400), setTimeout(clear, 1500)];
    // and a rule, for any wrapper that arrives later still: every element that holds the card stays clear
    const rule = document.createElement("style"); rule.textContent = "html,body,:has(> main),:has(main){background:transparent!important;background-color:transparent!important}"; document.head.appendChild(rule);
    return () => { window.removeEventListener("resize", fit); later.forEach(clearTimeout); rule.remove(); };
  }, [on]);
  return scale;
}

// THE WORDS ON THE CARDS, FOR A PAGE THAT FRAMES THIS ONE (2026-12-02). On a phone a card opened large is about 270
// points wide and its rules are set at about 6 points: Michelle could not read them, "even close up". The Playtest 3
// table sets the same words beside the card in type large enough to read, and asks for them here: /rcana-print?words=1 in
// a hidden frame draws nothing and posts what every card prints (rcana3Model, the frame's own account of itself, so the
// words cannot drift from the card) to the page that frames it, on the same origin only.
function TellWords() {
  useEffect(() => {
    if (window.parent === window) return;
    const words = {};
    for (const face of RCANA_SET3) { try { words[face.id] = JSON.parse(JSON.stringify(rcana3Model(toRcanaCard(face, { templateOnly: false })))); } catch {} }
    window.parent.postMessage({ rcana: "words", words }, window.location.origin);
  }, []);
  return <main data-print-ready style={{ margin: 0 }} />;
}

function PrintCard() {
  const params = useSearchParams();
  const artifactTemplate = params.get("template") === "artifact";
  const eventTemplate = params.get("template") === "event";
  const templateOnly = artifactTemplate || eventTemplate;
  // Keep the original Artifact and Hazard template URLs working as aliases.
  const subtypeAliases = { artifact: "relic", hazard: "calamity" };
  const requestedSubtype = subtypeAliases[params.get("subtype")] ?? params.get("subtype");
  const subtypes = eventTemplate ? ["calamity", "opportunity", "ambiguity"] : ["remedy", "grace", "relic"];
  const subtype = subtypes.includes(requestedSubtype) ? requestedSubtype : subtypes[0];
  const id = params.get("id") || RCANA_SET[0]?.id;
  const scale = Number(params.get("scale") || 1);
  const requestedCred = params.get("cred");
  const credBadge = ["angel-lateral", "angel", "angel-plain", "angel-jaunty", "angel-soft-rays", "heart", "oval", "ribbon"].includes(requestedCred) ? requestedCred : "angel-plain";
  // ?live=1: the card as it is on the bench — depth, tilt, sway, touch, and
  // the lotería back on a click — for embedding (the Playtest 2 lightbox)
  // rather than screenshotting.
  const live = params.get("live") === "1";
  const fitScale = useFitScale(live);
  if (params.get("words") === "1") return <TellWords />;
  const source = templateOnly ? {
    id: `${eventTemplate ? "event" : "artifact"}-template-${subtype}`,
    type: eventTemplate ? (subtype === "calamity" ? "hazard" : "event") : subtype === "relic" ? "artifact" : subtype,
    played: subtype === "opportunity",
    cardClass: eventTemplate ? "Event" : "Artifact",
    subClass: subtype[0].toUpperCase() + subtype.slice(1),
    plate: subtype === "opportunity" ? "valued" : "sealed",
    number: null,
    name: "",
    printed: { rarity: true },
  } : (params.get("frame") === "3" ? RCANA_SET3 : RCANA_SET).find((c) => c.id === id); // the code-drawn frame prints the set as Playtest 3 has it (2026-12-03: three Locations under new types)
  if (!source) {
    return <pre style={{ color: "#f66", padding: 16 }}>no face "{id}" — ids: {RCANA_SET.map((c) => c.id).join(", ")}</pre>;
  }
  const card = toRcanaCard(source, { templateOnly });
  // ?frame=3: the code-drawn frame. One plane, so no depth, but in a live embed
  // it leans under the pointer and the mirror metal shimmers.
  if (params.get("frame") === "3" && !templateOnly) {
    // ?metal= pins a metal; otherwise the card's own (an art file's metalFrame), flat where it names none.
    const metal = rcana3MetalFor(card, params.get("metal"), "mirror");
    const s3 = live ? fitScale : scale; // the same size as the still picture it replaces in a lightbox
    return (
      <main
        data-print-ready
        style={live
          ? { margin: 0, padding: 0, background: "transparent", width: "100vw", height: "100dvh", display: "grid", placeItems: "center", overflow: "hidden" }
          : { margin: 0, padding: 0, background: "transparent", display: "inline-block", width: 744 * scale }}
      >
        {live
          ? <RcanaFlipCard Front={RcanaCard3} backRadius="4.7%" backFoil={metal === "mirror" || metal === "engraved"} perspective={2000} data={card} scale={s3} metal={metal} interactive />
          : <RcanaCard3 data={card} scale={s3} metal={metal} />}
      </main>
    );
  }
  if (live) {
    return (
      <main
        data-print-ready
        style={{
          margin: 0, padding: 0, background: "transparent",
          width: "100vw", height: "100dvh", display: "grid", placeItems: "center", overflow: "hidden",
        }}
      >
        {/* A wider flip perspective than the bench's: the turning card's near
            edge swells under perspective, and the lightbox iframe only has 12%
            of slack around the card box for it to swing into. */}
        <RcanaFlipCard perspective={2000} data={card} scale={fitScale} depth={1} interactive showFx sway captureTouch credBadge={credBadge} />
      </main>
    );
  }
  return (
    <main
      data-print-ready
      style={{ margin: 0, padding: 0, background: "transparent", display: "inline-block", width: 744 * scale }}
    >
      <RcanaCard data={card} scale={scale} depth={0} interactive={false} showFx sway={false} credBadge={credBadge} />
    </main>
  );
}

// useSearchParams needs a Suspense boundary above it or `next build` refuses
// to prerender the route.
export default function RcanaPrintPage() {
  return (
    <Suspense fallback={null}>
      <PrintCard />
    </Suspense>
  );
}
