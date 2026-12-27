"use client";

// Captions for whoever is talking on the /hailmary boardwalk, and the button that turns them off.

import { useEffect, useState, useSyncExternalStore } from "react";
import { useLanguage } from "@/components/LanguageProvider";
import { captionNow, loadCaptions } from "@/lib/talkingFace/vendorFace";

const KEY = "hm_captions";
const NOTHING = { text: "", language: "en" };
const listeners = new Set();
let shown;
const isShown = () => {
  try { shown ??= localStorage.getItem(KEY) !== "off"; } catch { shown ??= true; }
  return shown;
};
const setShown = (next) => {
  shown = next;
  try { localStorage.setItem(KEY, next ? "on" : "off"); } catch {}
  listeners.forEach((listener) => listener());
};
const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const useShown = () => useSyncExternalStore(subscribe, isShown, () => true);

export function CaptionsButton({ style }) {
  const on = useShown();
  return (
    <button
      type="button"
      aria-label="Captions"
      aria-pressed={on}
      title={on ? "Captions: on" : "Captions: off"}
      onClick={() => setShown(!on)}
      style={{ ...style, opacity: on ? 1 : 0.6, textDecoration: on ? "none" : "line-through" }}
    >
      CC
    </button>
  );
}

// Fills the scene's box; `bottom` is how far up from its lower edge the words sit.
export default function VendorCaptions({ bottom }) {
  const on = useShown();
  const { locale } = useLanguage();
  const [{ text, language }, setCaption] = useState(NOTHING);
  useEffect(() => { loadCaptions(locale); }, [locale]);
  useEffect(() => {
    if (!on) return;
    const timer = setInterval(() => {
      const next = captionNow(locale);
      setCaption((now) => (now.text === next.text && now.language === next.language ? now : next));
    }, 80);
    return () => {
      clearInterval(timer);
      setCaption(NOTHING);
    };
  }, [on, locale]);
  if (!on || !text) return null;
  return (
    <div style={{ position: "absolute", left: 12, right: 12, bottom, zIndex: 11, display: "flex", justifyContent: "center", pointerEvents: "none" }}>
      <p lang={language} style={{
        margin: 0, padding: "8px 16px", maxWidth: 620, borderRadius: 8, background: "rgba(8,8,14,0.82)", color: "#fff",
        font: "500 clamp(17px, 1.35vw, 24px)/1.35 system-ui, sans-serif", letterSpacing: 0, textAlign: "center", textWrap: "balance",
      }}>
        {text}
      </p>
    </div>
  );
}
