"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Josefin_Sans } from "next/font/google";
import { SignInButton, useUser } from "@clerk/nextjs";
import { PLOTS } from "./plots";
import { ART_TYPES, flagPixels, readPicture, testPicture } from "./flagArt";
import { GRADES, gradeOf, valueOf } from "./geology.mjs";
import { useCrew } from "./useCrew";
import { useWalk } from "./useWalk";
import { useFlagArt, usePictures } from "./usePictures";
import { usePlanet } from "./usePlanet";
import CommsPanel from "./CommsPanel";
import PictureEditor from "./PictureEditor";
import PictureStatus from "./PictureStatus";
import PotDisplay, { usd } from "./PotDisplay";
import ReportButton from "./ReportButton";
import SuitPanel from "./SuitPanel";
import SurveyPanel from "./SurveyPanel";
import WalkPad from "./WalkPad";
import styles from "./space-scene.module.css";

const josefin = Josefin_Sans({ subsets: ["latin"], weight: ["400", "700"] });

const CLAIM_PROBLEMS = {
  taken: "Someone just claimed this plot. Pick another.",
  "one-each": "You already have a plot. It's one per person.",
  "sign-in-required": "Sign in to claim a plot.",
};

const PICTURE_NOTES = {
  flag: "Everyone will see this on your flag straight away. Use a picture you have the right to share.",
  face: "Use a photo of yourself, not someone else. We check each one before others see it.",
  // Before a planet is open, claims and flags aren't saved.
  flagPreview: "This is a preview, so your flag isn't saved. Flags are public once the planet opens.",
  faceSignedOut: "Only you will see this. Sign in to share it with everyone.",
};

const EMOTES = [["wave", "Wave"], ["dance", "Dance"], ["flip", "Flip"], ["twirl", "Twirl"], ["boost", "Boost"]];

const AsteroidScene = dynamic(() => import("./AsteroidScene"), { ssr: false });

export default function SpaceScene({ modelUrl, astronautUrl, gemsUrl }) {
  const [surveying, setSurveying] = useState(false);
  const [selected, setSelected] = useState(null);
  const { isSignedIn } = useUser();
  const planet = usePlanet();
  const { claimed, draws, disclosed, finds } = planet;
  const [claiming, setClaiming] = useState(false);
  const [commsOpen, setCommsOpen] = useState(false);
  const pictures = usePictures();
  const { flag: myFlag, face: myFace } = pictures.mine;
  const [editing, setEditing] = useState(null); // { kind, picture, plot }
  const [surveyOpen, setSurveyOpen] = useState(false);
  const [suitOpen, setSuitOpen] = useState(false); // Only ever opened by its own button.
  const [watching, setWatching] = useState(null); // Close up on: "me", or another's id.
  const [astronautOut, setAstronautOut] = useState(false);
  const walk = useWalk({
    ready: astronautOut && !commsOpen && !editing && !surveyOpen,
    onStart: () => {
      setWatching(null);
      setSuitOpen(false);
      setSurveying(true);
    },
  });
  const crew = useCrew(selected, myFace?.url ?? null, walk);
  useEffect(() => setAstronautOut(crew.out), [crew.out]);
  const [perf, setPerf] = useState(false);
  // Pictures on flags while no planet is open: plot index -> pixels. Kept in this tab.
  const [previewArt, setPreviewArt] = useState(() => new Map());
  const [problem, setProblem] = useState(null);

  const grades = useMemo(
    () => new Map([...disclosed].map(([plot, kg]) => [plot, gradeOf(kg)])),
    [disclosed],
  );

  // Test links, to remove before launch. The first, third and fourth show the preview:
  //   ?claimed=all  every plot taken
  //   ?perf         the performance readout
  //   ?disclosed    every plot taken, surveyed and made public
  //   ?stress       claimed and perf together, with a different picture on all the flags
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const stress = query.has("stress");
    const everything = query.has("disclosed");
    if (stress || everything || query.get("claimed") === "all") {
      planet.usePreviewOnly();
      planet.fill(everything);
    }
    if (stress) {
      setPreviewArt(new Map(PLOTS.map((_, i) => [i, flagPixels(testPicture(i))])));
    }
    setPerf(stress || query.has("perf"));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Approved flags, and your own as you last chose it.
  const flagUrls = useMemo(() => {
    const urls = new Map([...planet.flags].map(([plot, id]) => [plot, `/api/space-picture/${id}`]));
    if (planet.live && planet.onePlot !== null && myFlag?.url) urls.set(planet.onePlot, myFlag.url);
    return urls;
  }, [planet.flags, planet.live, planet.onePlot, myFlag?.url]);
  const liveArt = useFlagArt(flagUrls);
  const art = planet.live ? liveArt : previewArt;
  const setPreviewFlag = (plot, pixels) =>
    setPreviewArt((current) => {
      const next = new Map(current);
      if (pixels) next.set(plot, pixels);
      else next.delete(plot);
      return next;
    });
  const choosePicture = async (kind, event) => {
    const input = event.target;
    const file = input.files[0];
    const plot = selected;
    if (!file) return;
    setProblem(null);
    try {
      setEditing({ kind, plot, picture: await readPicture(file) });
    } catch (error) {
      setProblem(error.message);
    }
    input.value = ""; // So the same file can be picked again.
  };

  // Waving at whoever you're looking at. You can't see your own arm from there, so say so.
  const [waved, setWaved] = useState(null);
  useEffect(() => {
    if (!waved) return undefined;
    const timer = setTimeout(() => setWaved(null), 3000);
    return () => clearTimeout(timer);
  }, [waved]);
  const waveAt = (person) => {
    crew.doEmote("wave", person.id);
    setWaved({ id: person.id });
  };
  const closeUpOnMe = () => {
    walk.stop();
    setSuitOpen(false);
    setWatching("me");
  };
  const usePicture = (canvas) => {
    const { kind, plot } = editing;
    if (kind === "face" || planet.live) pictures.put(kind, canvas);
    else setPreviewFlag(plot, flagPixels(canvas));
    if (kind === "face") closeUpOnMe(); // Too small to see from the plot view.
    setEditing(null);
  };

  const selectPlot = (index) => {
    walk.stop();
    setProblem(null);
    setEditing(null);
    setWatching(null);
    setSuitOpen(false);
    setSurveyOpen(false);
    setSelected(index);
    setSurveying(true);
  };
  const others = crew.crew.filter((person) => person.key !== "me");
  const watched = others.find((person) => person.id === watching);
  const closeOn = watched || (watching === "me" && crew.out) ? watching : null;
  // A closer look at somebody, at their plot. Suited up, you go there too.
  const lookAt = (person) => {
    selectPlot(person.plot);
    setWatching(person.key ?? person.id);
  };
  // Follow them if they move on. Step back if they go inside.
  useEffect(() => {
    if (watched) setSelected(watched.plot);
    else if (watching && !closeOn) setWatching(null);
  }, [watched?.plot, watching, closeOn]); // eslint-disable-line react-hooks/exhaustive-deps
  // One step back: plot, then the whole planet, then the opening view.
  const stepBack = () => {
    if (walk.walking) {
      walk.stop();
      return;
    }
    if (closeOn) {
      setWatching(null);
      return;
    }
    setEditing(null);
    setSurveyOpen(false);
    if (selected !== null) setSelected(null);
    else setSurveying(false);
  };
  const claimPlot = async () => {
    setProblem(null);
    setClaiming(true);
    try {
      await planet.claim(selected);
    } catch (error) {
      setProblem(CLAIM_PROBLEMS[error.message] ?? "That didn't go through. Try again.");
    } finally {
      setClaiming(false);
    }
  };
  const spacewalk = () => {
    if (crew.out) {
      setSuitOpen((open) => watched ? true : !open);
      // Your own close-up stays, so you can see the colours you pick.
      if (watched) setWatching(null);
      setEditing(null);
      return;
    }
    crew.suitUp();
    // Step out at the plot in view, or your own, or beside the rocket.
    selectPlot(selected ?? planet.onePlot ?? 0);
  };
  const goInside = () => {
    walk.stop();
    setWatching(null);
    crew.comeIn();
  };
  // Runs a survey action. Resolves to false if it didn't save.
  const attempt = async (action) => {
    try {
      await action(selected);
      return true;
    } catch {
      return false;
    }
  };
  const ownFlag = planet.live ? myFlag?.url : previewArt.has(selected);
  const mine = planet.mine.has(selected);
  const surveyed = planet.drilled.has(selected);
  const publicKg = disclosed.get(selected);
  const status = mine
    ? publicKg
      ? "Yours, survey public"
      : surveyed
        ? "Yours, survey private"
        : "Yours, not surveyed"
    : publicKg
      ? `Claimed. ${GRADES[gradeOf(publicKg)].name}, ${usd(valueOf(publicKg))}`
      : claimed.has(selected)
        ? "Claimed"
        : "Unclaimed";
  const panelOpen = surveyOpen && draws.has(selected);

  // <main>, not <div>: globals.css repositions the first nested div in <body>.
  return (
    <main className={`${styles.page} ${josefin.className}`}>
      <h1 className={`${styles.title} ${surveying ? styles.titleAway : ""}`}>
        HAIL
        <br />
        MARY
      </h1>
      <AsteroidScene
        modelUrl={modelUrl}
        astronautUrl={astronautUrl}
        gemsUrl={gemsUrl}
        crew={crew.crew}
        claimed={claimed}
        grades={grades}
        art={art}
        selected={selected}
        surveying={surveying}
        closeOn={closeOn}
        onPerson={lookAt}
        walk={walk.walking && crew.out ? walk.control : null}
        onPlot={setSelected}
        onSelect={walk.walking ? undefined : selectPlot}
        perf={perf}
      />
      <Link href="/" className={`${styles.link} ${styles.topLeft}`}>
        Our Lady
      </Link>
      <Link href="/hailmary" className={`${styles.link} ${styles.topRight}`}>
        Prospecting
      </Link>
      <PotDisplay
        finds={finds}
        claimed={claimed.size}
        plots={PLOTS.length}
        note={planet.live ? "Test planet. No real prizes yet." : "Preview. Nothing here is saved."}
        showNote={planet.test}
        font={josefin.className}
      />
      {panelOpen && (
        <SurveyPanel
          key={selected}
          plot={selected}
          draw={draws.get(selected)}
          seal={planet.seal}
          drilled={surveyed}
          finds={finds}
          isPublic={Boolean(publicKg)}
          collected={planet.collected.has(selected)}
          onRetry={() => planet.retry(selected)}
          onDrilled={() => attempt(planet.survey)}
          onDisclose={() => attempt(planet.disclose)}
          onCollect={() => attempt(planet.collect)}
          onClose={() => setSurveyOpen(false)}
        />
      )}
      <div className={`${styles.dock} ${panelOpen ? styles.dockAway : ""}`}>
        {editing && (
          <PictureEditor
            kind={editing.kind}
            picture={editing.picture}
            note={PICTURE_NOTES[editing.kind === "face" ? (isSignedIn ? "face" : "faceSignedOut") : planet.live ? "flag" : "flagPreview"]}
            onUse={usePicture}
            onCancel={() => setEditing(null)}
          />
        )}
        {crew.waver && !editing && !panelOpen && (
          <div className={styles.waver} role="status">
            <span>{crew.waver.id === watched?.id ? "They waved at you!" : "An astronaut waved at you!"}</span>
            <button
              type="button"
              className={styles.tool}
              onClick={() => {
                if (crew.waver.id !== watched?.id) lookAt(crew.waver);
                waveAt(crew.waver);
                crew.clearWaver();
              }}
            >
              Wave back
            </button>
          </div>
        )}
        {watched && !editing && (
          <section className={styles.card} aria-live="polite">
            <h2 className={styles.plotName}>{crew.out ? "Fellow astronaut" : "Astronaut"}</h2>
            <p className={styles.plotStatus}>{waved?.id === watched.id ? "You waved!" : `At plot ${watched.plot + 1}`}</p>
            {watched.face && (
              <ReportButton key={watched.face} id={watched.face.split("/").pop()} label="Report photo" signedIn={isSignedIn} />
            )}
            {others.length > 1 && (
              <button type="button" className={styles.primary} onClick={() => lookAt(others[(others.indexOf(watched) + 1) % others.length])}>
                Next
              </button>
            )}
          </section>
        )}
        {crew.out && suitOpen && !editing && !watched && (
          <SuitPanel
            crew={{ ...crew, comeIn: goInside }}
            face={myFace}
            signedIn={isSignedIn}
            problem={problem}
            closeUp={closeOn === "me"}
            onCloseUp={() => (closeOn ? setWatching(null) : closeUpOnMe())}
            onChooseFace={(event) => choosePicture("face", event)}
            onRemoveFace={() => pictures.remove("face")}
            onVisit={() => lookAt(others[0])}
            onShareFace={() => pictures.share("face")}
          />
        )}
        {selected !== null && !panelOpen && !editing && !closeOn && !(crew.out && suitOpen) && (
          <section className={styles.card} aria-live="polite">
            <h2 className={styles.plotName}>Plot {selected + 1}</h2>
            <p className={styles.plotStatus}>{status}</p>
            {mine ? (
              <button type="button" className={styles.primary} onClick={() => setSurveyOpen(true)}>
                {surveyed ? "View survey" : "Survey plot"}
              </button>
            ) : claimed.has(selected) ? null : planet.onePlot !== null ? (
              <button type="button" className={styles.primary} onClick={() => selectPlot(planet.onePlot)}>
                Go to my plot
              </button>
            ) : planet.signedIn ? (
              <button type="button" className={styles.primary} onClick={claimPlot} disabled={claiming}>
                {claiming ? "Claiming…" : "Claim plot"}
              </button>
            ) : (
              <SignInButton mode="modal">
                <button type="button" className={styles.primary}>Sign in to claim</button>
              </SignInButton>
            )}
            {problem && (
              <p className={styles.problem} role="alert">
                {problem}
              </p>
            )}
            {!mine && planet.flags.has(selected) && (
              <ReportButton key={planet.flags.get(selected)} id={planet.flags.get(selected)} label="Report flag image" signedIn={isSignedIn} />
            )}
            {mine && (
              <div className={styles.flagTools}>
                <label className={styles.tool}>
                  {ownFlag ? "Change image" : "Add flag image"}
                  <input
                    type="file"
                    accept={ART_TYPES.join(",")}
                    className={styles.fileInput}
                    onChange={(event) => choosePicture("flag", event)}
                  />
                </label>
                {ownFlag && (
                  <button
                    type="button"
                    className={styles.tool}
                    onClick={() => (planet.live ? pictures.remove("flag") : setPreviewFlag(selected, null))}
                  >
                    Remove
                  </button>
                )}
                {planet.live && (
                  <PictureStatus picture={myFlag} signedIn={isSignedIn} onShare={() => pictures.share("flag")} />
                )}
              </div>
            )}
          </section>
        )}
        {crew.out && !suitOpen && !editing && !panelOpen && (
          <div className={`${styles.emotes} ${walk.walking ? styles.onFoot : ""}`}>
            {!watched ? (
              <>
                {!walk.walking && (
                  <button type="button" className={styles.secondary} onClick={walk.start}>Walk</button>
                )}
                {EMOTES.map(([name, label]) => (
                  <button key={name} type="button" className={styles.secondary} onClick={() => crew.doEmote(name)}>{label}</button>
                ))}
              </>
            ) : crew.visible ? (
              <button type="button" className={styles.secondary} onClick={() => waveAt(watched)}>Wave</button>
            ) : (
              <SignInButton mode="modal">
                <button type="button" className={styles.secondary}>Sign in to wave</button>
              </SignInButton>
            )}
          </div>
        )}
        {walk.walking && !panelOpen && !editing && !suitOpen && (
          <>
            <WalkPad press={walk.press} />
            {!walk.moved && <p className={styles.keys}>Walk with W A S D or the arrow keys.</p>}
          </>
        )}
        <div className={styles.dockRow}>
          <button
            type="button"
            className={styles.secondary}
            onClick={surveying ? stepBack : () => setSurveying(true)}
          >
            {walk.walking
              ? "Stop walking"
              : closeOn
              ? "Step back"
              : selected !== null
                ? "Back to planet"
                : surveying
                  ? "Back to orbit"
                  : `Survey ${PLOTS.length} plots`}
          </button>
          <button type="button" className={styles.secondary} aria-pressed={crew.out} onClick={spacewalk}>
            {crew.out && suitOpen && !watched ? "Hide suit" : crew.out ? "My suit" : "Spacewalk"}
          </button>
          <button type="button" className={styles.secondary} onClick={() => setCommsOpen(true)}>
            Comms
          </button>
        </div>
      </div>
      {commsOpen && <CommsPanel onClose={() => setCommsOpen(false)} />}
      {/* Credit for the original asteroid and rocket model. */}
      <a
        href="https://sketchfab.com/3d-models/space-exploration-wlp-series-8-91964c1ce1a34c3985b6257441efa500"
        className={`${styles.link} ${styles.bottomLeft}`}
        target="_blank"
        rel="noreferrer"
      >
        3D by Andrey Lukashov
      </a>
    </main>
  );
}
