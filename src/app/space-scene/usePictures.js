"use client";

// Your own flag and face pictures. They show for you straight away; signed in, they are
// also sent to be checked, and everyone else sees them once approved.
//
//   mine.flag, mine.face    null, or { url, status, problem }
//   status                  local, sending, waiting, approved, refused or failed

import { useCallback, useEffect, useRef, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { flagPixelsFrom } from "./flagArt";

const NONE = { flag: null, face: null };
const CHECK_MS = 20_000;

const ask = async (path, options) => {
  const response = await fetch(`/api/space-picture${path}`, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? "failed");
  return data.mine;
};

export function usePictures() {
  const { user } = useUser();
  const userId = user?.id;
  const [mine, setMine] = useState(NONE);
  const canvases = useRef({});
  const changes = useRef(0);

  // What the server says, except for anything it hasn't been given.
  const load = useCallback(async () => {
    const before = changes.current;
    try {
      const saved = await ask("");
      if (changes.current !== before) return;
      setMine((now) => {
        const next = Object.fromEntries(
          Object.entries(saved).map(([kind, picture]) => [
            kind, ["local", "sending", "failed"].includes(now[kind]?.status) ? now[kind] : picture,
          ]),
        );
        return JSON.stringify(next) === JSON.stringify(now) ? now : next;
      });
    } catch {
      // Ask again next time.
    }
  }, []);

  useEffect(() => {
    if (!userId) return undefined;
    load();
    return () => {
      // Signed out, or someone else signed in.
      changes.current += 1;
      setMine(NONE);
    };
  }, [userId, load]);
  const waiting = Object.values(mine).some((picture) => picture?.status === "waiting");
  useEffect(() => {
    if (!waiting) return undefined;
    const timer = setInterval(() => {
      if (!document.hidden) load();
    }, CHECK_MS);
    return () => clearInterval(timer);
  }, [waiting, load]);

  const set = (kind, picture) => setMine((now) => ({ ...now, [kind]: picture }));

  // Sends the picture last chosen for this kind.
  const share = async (kind) => {
    const canvas = canvases.current[kind];
    const url = canvas.toDataURL("image/jpeg", 0.92);
    const change = ++changes.current;
    set(kind, { url, status: "sending" });
    try {
      const body = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
      const saved = await ask(`?kind=${kind}`, { method: "POST", body, headers: { "Content-Type": "image/jpeg" } });
      if (changes.current === change) set(kind, saved[kind]);
    } catch (error) {
      if (changes.current === change) set(kind, { url, status: "failed", problem: error.message });
    }
  };
  const put = (kind, canvas) => {
    canvases.current[kind] = canvas;
    if (userId) return share(kind);
    changes.current += 1;
    return set(kind, { url: canvas.toDataURL("image/jpeg", 0.92), status: "local" });
  };
  const remove = async (kind) => {
    const before = mine[kind];
    const change = ++changes.current;
    set(kind, null);
    if (!userId || before?.status === "local") return;
    try {
      await ask(`?kind=${kind}`, { method: "DELETE" });
    } catch {
      if (changes.current === change) set(kind, { ...before, status: "failed", problem: "not-removed" });
    }
  };
  return { mine, put, share, remove };
}

// Loads flag pictures as pixels. urls: Map of plot -> address.
export function useFlagArt(urls) {
  const cache = useRef(new Map());
  const [art, setArt] = useState(() => new Map());
  useEffect(() => {
    let stopped = false;
    (async () => {
      const wanted = [...urls];
      const loaded = await Promise.all(
        wanted.map(async ([plot, url]) => {
          if (!cache.current.has(url)) {
            const pixels = await flagPixelsFrom(url).catch(() => null);
            if (!pixels) return null; // Taken down or offline: the plain flag.
            cache.current.set(url, pixels);
          }
          return [plot, cache.current.get(url)];
        }),
      );
      const inUse = new Set(urls.values());
      for (const url of cache.current.keys()) if (!inUse.has(url)) cache.current.delete(url);
      if (!stopped) setArt(new Map(loaded.filter(Boolean)));
    })();
    return () => {
      stopped = true;
    };
  }, [urls]);
  return art;
}
