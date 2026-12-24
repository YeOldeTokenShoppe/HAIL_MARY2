"use client";

// Two sources for the planet, with the same shape, so the page doesn't care which:
//   live     claims saved on the server, once a planet is open (/space-scene/admin)
//   preview  everything kept in this tab, while none is open or a test link is used
//
//   claimed    Set of claimed plots
//   mine       Set of this person's plots
//   draws      Map of plot -> { block, report, failed } for this person's plots
//   drilled    Set of plots whose result this person has seen
//   disclosed  Map of plot -> kg, for public surveys
//   finds      every deposit found so far, in kg
//   flags      Map of plot -> picture id, for approved flag pictures (live only)

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { PLOTS } from "./plots";
import { drawPretend, publishedSeal, requestDraw } from "./demoField";

const REFRESH_MS = 4000;
const DRAW_CHECK_MS = 1000;

const NO_FLAGS = new Map();

function usePreviewPlanet() {
  const [draws, setDraws] = useState(() => new Map());
  const [drilled, setDrilled] = useState(() => new Set());
  const [disclosed, setDisclosed] = useState(() => new Map());
  const [collected, setCollected] = useState(() => new Set());
  const put = (plot, value) => setDraws((current) => new Map(current).set(plot, value));
  const add = (set, plot) => set((current) => new Set(current).add(plot));

  const claim = async (plot) => {
    put(plot, {});
    try {
      put(plot, { report: await requestDraw(plot, (block) => put(plot, { block })) });
    } catch {
      put(plot, { failed: true });
    }
  };
  const claimed = useMemo(() => new Set(draws.keys()), [draws]);
  const finds = useMemo(() => [...drilled].map((plot) => draws.get(plot).report.kg), [drilled, draws]);

  return {
    live: false, test: true, signedIn: true, onePlot: null, seal: publishedSeal(),
    claimed, mine: claimed, draws, drilled, disclosed, collected, finds, flags: NO_FLAGS,
    claim,
    retry: claim,
    survey: (plot) => add(setDrilled, plot),
    disclose: (plot) =>
      setDisclosed((current) => new Map(current).set(plot, draws.get(plot).report.kg)),
    collect: (plot) => add(setCollected, plot),
    // For the test links.
    fill: (everything) => {
      const reports = drawPretend([...PLOTS.keys()]);
      setDraws(new Map([...reports].map(([plot, report]) => [plot, { report }])));
      if (!everything) return;
      setDrilled(new Set(PLOTS.keys()));
      setDisclosed(new Map([...reports].map(([plot, report]) => [plot, report.kg])));
    },
  };
}

const getJson = async (url, options) => {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(data.error ?? "failed"), data);
  return data;
};

function useLivePlanet(view, refresh) {
  const { isSignedIn, isLoaded, user } = useUser();
  const [mine, setMine] = useState(null);
  const userId = user?.id;

  // This person's claim. Checked every second while it waits for its Base block,
  // and with the rest of the planet otherwise.
  const waiting = Boolean(mine && !mine.report);
  useEffect(() => {
    if (!view || !userId) {
      setMine(null);
      return undefined;
    }
    let stopped = false;
    let timer;
    const check = async () => {
      try {
        const data = await getJson("/api/space-claim");
        if (!stopped) setMine(data.mine);
      } catch {
        // Try again next time round.
      }
      if (!stopped && waiting) timer = setTimeout(check, DRAW_CHECK_MS);
    };
    check();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [Boolean(view), userId, waiting]); // eslint-disable-line react-hooks/exhaustive-deps

  const post = async (body) => {
    const data = await getJson("/api/space-claim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setMine(data.mine);
    refresh();
  };

  // In case saving the survey itself failed the first time.
  const afterSurvey = async (action) => {
    if (!mine.surveyed) await post({ action: "survey" });
    await post({ action });
  };

  const plots = view?.plots;
  const claimed = useMemo(() => {
    const set = new Set(Object.keys(plots ?? {}).map(Number));
    if (mine) set.add(mine.plot);
    return set;
  }, [plots, mine]);
  const disclosed = useMemo(
    () => new Map(Object.entries(plots ?? {}).filter(([, p]) => p.kg).map(([plot, p]) => [Number(plot), p.kg])),
    [plots],
  );
  const flags = useMemo(
    () => new Map(Object.entries(plots ?? {}).filter(([, p]) => p.flag).map(([plot, p]) => [Number(plot), p.flag])),
    [plots],
  );
  const own = (yes) => new Set(mine && yes ? [mine.plot] : []);
  const draws = useMemo(
    () => new Map(mine ? [[mine.plot, { block: mine.block, report: mine.report }]] : []),
    [mine],
  );

  return {
    live: true, test: view?.test, signedIn: Boolean(isSignedIn), loading: !isLoaded,
    onePlot: mine?.plot ?? null, seal: view?.seal,
    claimed, mine: own(true), draws, drilled: own(mine?.surveyed), disclosed,
    collected: own(mine?.collectRequested), finds: view?.finds ?? [], flags,
    claim: (plot) => post({ action: "claim", plot }),
    retry: () => {},
    survey: () => post({ action: "survey" }),
    disclose: () => afterSurvey("disclose"),
    collect: () => afterSurvey("collect"),
  };
}

export function usePlanet() {
  const [view, setView] = useState(null);
  const [previewOnly, setPreviewOnly] = useState(false);
  const refreshRef = useRef(() => {});
  const refresh = useCallback(() => refreshRef.current(), []);

  useEffect(() => {
    if (previewOnly) {
      setView(null);
      return undefined;
    }
    let stopped = false;
    const load = async () => {
      try {
        const data = await getJson("/api/space-planet");
        const next = data.open ? data : null;
        // Same answer, same object: otherwise the scene would redo its flags each time.
        if (!stopped) {
          setView((current) => (JSON.stringify(current) === JSON.stringify(next) ? current : next));
        }
      } catch {
        // Keep showing what we have.
      }
    };
    refreshRef.current = load;
    load();
    const timer = setInterval(() => {
      if (!document.hidden) load();
    }, REFRESH_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [previewOnly]);

  const preview = usePreviewPlanet();
  const live = useLivePlanet(view, refresh);
  return { ...(view ? live : preview), fill: preview.fill, usePreviewOnly: () => setPreviewOnly(true) };
}
