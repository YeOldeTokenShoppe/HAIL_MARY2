"use client";

// Your own spacewalk, and everyone else's.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useUser } from "@clerk/nextjs";

const REFRESH_MS = 4000;
const WALK_NOTE_MS = 2000;
const STILL_HERE_MS = 15_000;
const WAVE_NOTE_MS = 12_000;
const STYLE_KEY = "space-suit";

// face: a picture address for your own helmet, or null. walk: from useWalk.
export function useCrew(plot, face, { walking, control }) {
  const { isSignedIn } = useUser();
  const [out, setOut] = useState(false);
  const [style, setStyle] = useState({ suit: 0, trim: 0 });
  const [myPlot, setMyPlot] = useState(0);
  const [emote, setEmote] = useState(null);
  const [others, setOthers] = useState([]);
  const [waver, setWaver] = useState(null); // Whoever last waved at you: { id, at }.
  const waves = useRef(null); // The last wave noticed from each person.
  const [myId, setMyId] = useState(null);
  const myIdRef = useRef(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STYLE_KEY));
      if (Number.isInteger(saved?.suit) && Number.isInteger(saved?.trim)) setStyle(saved);
    } catch {
      // Private browsing, or nothing saved.
    }
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(STYLE_KEY, JSON.stringify(style));
    } catch {
      // Fine without.
    }
  }, [style]);

  // You go wherever you're looking.
  useEffect(() => {
    if (out && plot !== null) setMyPlot(plot);
  }, [out, plot]);

  const send = useCallback(async (body, options) => {
    try {
      const response = await fetch("/api/space-crew", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        ...options,
      });
      if (response.ok) {
        myIdRef.current = (await response.json()).id;
        setMyId(myIdRef.current);
      }
    } catch {
      // The next note will do.
    }
  }, []);

  const place = useCallback(() => (walking ? control.place : null), [walking, control]);

  // Tell the others: soon after a change, then every so often.
  const visible = out && Boolean(isSignedIn);
  useEffect(() => {
    if (!visible) return undefined;
    const note = () => {
      if (!document.hidden) send({ plot: myPlot, ...style, place: place() });
    };
    const soon = setTimeout(note, 500);
    const timer = setInterval(note, STILL_HERE_MS);
    return () => {
      clearTimeout(soon);
      clearInterval(timer);
    };
  }, [visible, myPlot, style, place, send]);
  // While walking, more often, but only when they've moved.
  const latest = useRef(null);
  latest.current = { plot: myPlot, ...style };
  useEffect(() => {
    if (!visible || !walking) return undefined;
    let sent = null;
    const timer = setInterval(() => {
      const here = control.place;
      if (document.hidden || !here || String(here) === String(sent)) return;
      sent = here;
      send({ ...latest.current, place: here });
    }, WALK_NOTE_MS);
    return () => clearInterval(timer);
  }, [visible, walking, control, send]);
  useEffect(() => {
    if (!visible) return undefined;
    const goodbye = () => send({ leave: true }, { keepalive: true });
    window.addEventListener("pagehide", goodbye);
    return () => {
      window.removeEventListener("pagehide", goodbye);
      goodbye();
    };
  }, [visible, send]);

  useEffect(() => {
    let stopped = false;
    const load = async () => {
      if (document.hidden) return;
      try {
        const response = await fetch("/api/space-crew");
        if (!response.ok) return;
        const { crew } = await response.json();
        const { current: known } = waves;
        const heard = crew.filter(({ emote: e }) => e?.name === "wave" && e.to && e.to === myIdRef.current);
        const fresh = heard.find((person) => known && known.get(person.id) !== person.emote.at);
        // Whatever was going on when the page opened isn't news.
        waves.current = new Map([...(known ?? []), ...heard.map((person) => [person.id, person.emote.at])]);
        if (fresh && !stopped) setWaver({ id: fresh.id, at: fresh.emote.at });
        const next = crew
          .filter((person) => person.id !== myIdRef.current)
          .map((person) => ({ ...person, face: person.face && `/api/space-picture/${person.face}` }));
        if (!stopped) {
          setOthers((now) => (JSON.stringify(now) === JSON.stringify(next) ? now : next));
        }
      } catch {
        // Keep whoever we have.
      }
    };
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!waver) return undefined;
    const timer = setTimeout(() => setWaver(null), WAVE_NOTE_MS);
    return () => clearTimeout(timer);
  }, [waver]);

  const crew = useMemo(
    () => (out ? [
      // Your public id once there is one, so you're placed where others see you.
      { key: "me", id: myId ?? "me", plot: myPlot, ...style, emote, face },
      ...others.filter((person) => person.id !== myId),
    ] : others),
    [out, myId, myPlot, style, emote, face, others],
  );
  return {
    crew, out, style, setStyle, visible,
    others: others.length,
    waver: out ? others.find((person) => person.id === waver?.id) : undefined,
    clearWaver: () => setWaver(null),
    suitUp: () => setOut(true),
    comeIn: () => {
      setOut(false);
      setEmote(null);
    },
    // to: who a wave is meant for, if anyone.
    doEmote: (name, to = null) => {
      setEmote({ name, at: Date.now() });
      if (visible) send({ plot: myPlot, ...style, emote: name, to, place: place() });
    },
  };
}
