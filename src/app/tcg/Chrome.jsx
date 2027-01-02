"use client";

// The page chrome around the Playtest 3 table: the music player and the
// X / Telegram / Farcaster stack that float over the fountain scene on /fountain
// (src/app/fountain/page.js), in the same gold page-control style. On the
// fountain they float over the corners because the scene has no UI at its
// edges; the table uses every edge of its window (its own header buttons sit
// top-right, the hand along the bottom), so here they get a rail of their own
// at the right, and the table's window is the rest. Desktop only (≥1024px),
// like the fountain's — on tablets and phones the table keeps the whole window
// and its own ⛲ Fountain button is the way back.
//
// The sizes come from the fountain's controls.module.css so the two pages
// match at every viewport; the rail is as wide as one control plus its edges.

import React, { useEffect, useRef, useState } from "react";
import overlayStyles from "./overlay.module.css";
import Link from "next/link";
import controls from "../fountain/controls.module.css";
import ModernMusicPlayer, { GOLD_CONTROL, goldHover } from "@/components/ModernMusicPlayer";

const SOCIALS = [
  { href: "https://x.com/rl80token", label: "X (Twitter)", icon: "/x_logo_white.webp" },
  { href: "https://t.me/rl80token", label: "Telegram", icon: "/telegram_logo_white.webp" },
  { href: "https://farcaster.xyz/rl80", label: "Farcaster", icon: "/farcaster_logo.webp" },
];

// `stacked` makes the overlay one column at the top: the social icons fold into a share
// button under the music one. For pages that need the rest of the edge clear.
export default function Playtest3Chrome({ overlay = false, stacked = false, hidden = false, fountainHref = "/fountain" }) {
  const [open, setOpen] = useState(false);
  const social = useRef(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e) => { if (!social.current?.contains(e.target)) setOpen(false); };
    const escape = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <aside className={`${controls.page} ${overlay ? overlayStyles.overlay : "pt3-rail"} ${stacked ? overlayStyles.stacked : ""}`} aria-label="Page controls" style={hidden ? { display: "none" } : undefined}>
      {/* Top: the way back to the fountain, then the music player, which opens
          downward (disc · skip · close) so it stays inside the rail — a row
          would run out over the table's own header buttons beside the rail. */}
      <div className={overlay ? overlayStyles.top : "pt3-rail-top"}>
        {/* Back to the fountain: the page's exit, first in the rail, above the
            music. The table has its own ⛲ Fountain button in its button rows
            too, which is the one phones and tablets see. */}
        <Link
          href={fountainHref}
          title="Back to the fountain"
          aria-label="Back to the fountain"
          style={{
            ...GOLD_CONTROL,
            width: "var(--fountain-control)",
            height: "var(--fountain-control)",
            borderRadius: "10px",
            textDecoration: "none",
            transition: "transform 0.3s ease, box-shadow 0.3s ease, background-color 0.3s ease",
          }}
          {...goldHover}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="var(--fountain-icon)"
            height="var(--fountain-icon)"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            {/* lucide "church": the mission the fountain stands before */}
            <path d="M10 9h4" />
            <path d="M12 7v5" />
            <path d="M14 21v-3a2 2 0 0 0-4 0v3" />
            <path d="m18 9 3.52 2.147a1 1 0 0 1 .48.854V19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6.999a1 1 0 0 1 .48-.854L6 9" />
            <path d="M6 21V7a1 1 0 0 1 .376-.782l5-3.999a1 1 0 0 1 1.249.001l5 4A1 1 0 0 1 18 7v14" />
          </svg>
        </Link>
        <ModernMusicPlayer visible vertical />
      </div>

      {/* Bottom: the social stack — the fountain's, gold-ringed round buttons. */}
      <div ref={social} className={overlay ? overlayStyles.social : "social-stack pt3-rail-social"}>
        {stacked && (
          <button
            type="button"
            title="Our social links"
            aria-label="Our social links"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
            style={{
              ...GOLD_CONTROL,
              width: "var(--fountain-control)",
              height: "var(--fountain-control)",
              borderRadius: "10px",
              cursor: "pointer",
              transition: "transform 0.3s ease, box-shadow 0.3s ease, background-color 0.3s ease",
            }}
            {...goldHover}
          >
            {/* lucide "share-2", or "x" while open */}
            <svg xmlns="http://www.w3.org/2000/svg" width="var(--fountain-icon)" height="var(--fountain-icon)" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {open ? <path d="M18 6 6 18M6 6l12 12" /> : (
                <>
                  <circle cx="18" cy="5" r="3" />
                  <circle cx="6" cy="12" r="3" />
                  <circle cx="18" cy="19" r="3" />
                  <line x1="8.59" x2="15.42" y1="13.51" y2="17.49" />
                  <line x1="15.41" x2="8.59" y1="6.51" y2="10.49" />
                </>
              )}
            </svg>
          </button>
        )}
        {(!stacked || open) && SOCIALS.map((s) => (
          <a
            key={s.href}
            href={s.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={s.label}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: "var(--fountain-social)",
              height: "var(--fountain-social)",
              borderRadius: "50%",
              border: "2px solid rgba(212, 175, 55, 0.65)",
              background: "rgba(0, 0, 0, 0.5)",
              transition: "all 0.3s ease",
              cursor: "pointer",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = "rgba(212, 175, 55, 0.15)";
              e.currentTarget.style.boxShadow = "0 0 15px rgba(212, 175, 55, 0.5)";
              e.currentTarget.style.transform = "scale(1.1)";
              e.currentTarget.style.filter = "brightness(1.2)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = "rgba(0, 0, 0, 0.5)";
              e.currentTarget.style.boxShadow = "none";
              e.currentTarget.style.transform = "scale(1)";
              e.currentTarget.style.filter = "none";
            }}
          >
            <span
              aria-hidden="true"
              style={{
                display: "block",
                width: "var(--fountain-social-icon)",
                height: "var(--fountain-social-icon)",
                backgroundColor: "#d4a854",
                WebkitMaskImage: `url(${s.icon})`,
                maskImage: `url(${s.icon})`,
                WebkitMaskRepeat: "no-repeat",
                maskRepeat: "no-repeat",
                WebkitMaskPosition: "center",
                maskPosition: "center",
                WebkitMaskSize: "contain",
                maskSize: "contain",
              }}
            />
          </a>
        ))}
      </div>
    </aside>
  );
}
