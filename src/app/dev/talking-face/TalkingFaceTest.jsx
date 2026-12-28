"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { EXPRESSIONS, createPerformer } from "@/lib/talkingFace/performer";
import { loadRecordings, recordingOf } from "@/lib/talkingFace/recordings";
import { CHARACTERS } from "@/lib/talkingFace/vendorFace";
import { createFaceRenderer, materialTint, meshCanvas } from "@/lib/talkingFace/renderer";
import { TRADE_SPEAKERS } from "@/lib/tradeLines";
import { VENDOR_SITEPAL_CONFIG } from "@/lib/vendorSitePal";
import { CHAPEL_CUTS } from "@/lib/vendorClips";
import HeadView from "./HeadView";
import styles from "./talking-face.module.css";

const BODIES = {
  carny: { model: "/models/Vendor_Carny.glb", clips: { idle: "carny_idle", talk: "yelling" } },
  chapel: { model: "/models/Vendor_Chaplain_Character.glb", clips: { idle: "idle", talk: "preaching" }, cuts: CHAPEL_CUTS },
  promos: { model: "/models/Vendor_HoloGirl.glb", clips: { idle: "idle", talk: "talking" } },
  fortunes: { model: "/models/Vendor_FortuneTeller_Character.glb", clips: { idle: "sit_idle", talk: "sit_idle" }, from: [0, 0, 1] },
  hotdogs: { model: "/models/Vendor_HotDog_Character2.glb", clips: { idle: "idle", talk: "talking" } },
  rugs: { model: "/models/Vendor_Troll.glb", clips: { idle: "idle_goblin", talk: "sit_talk" } },
  tonics: { model: "/models/Vendor_SnakeOilSalesman_Character.glb", clips: { idle: "idle", talk: "hard_sell" } },
  tattoos: { model: "/models/Vendor_TattooArtist_idle.glb", clips: { idle: "idle", talk: "idle" } },
  crew: { model: "/models/crew_goblin.glb?v=18", clips: { idle: "crew_neutralIdle", talk: "crew_talking" }, from: [1, 0, 0], without: ["Ballcap", "CowboyHat", "Prop_Tablet", "Tablet_Screen"] },
  connor: { model: "/models/RL80_4anims_v00_lite.glb?v=4", only: "Demon_Empty", clips: { idle: "demon_idle", talk: "demon_idle" }, from: [1, 0, 0] },
  gr80: { model: "/models/RL80_4anims_v00_lite.glb?v=4", only: "Monk_empty", clips: { idle: "idle_monk", talk: "idle_monk" }, from: [0, 0, 1] },
  marisol: { model: "/models/RL80_4anims_v00_lite.glb?v=4", only: "Detective_Empty", clips: { idle: "detective_idle", talk: "detective_idle" }, from: [-1, 0, 0] },
};
const linesOf = ({ greetings, sermons, lines }) => [...Object.values(greetings ?? {}).flat(), ...(sermons ?? []), ...(lines ?? [])];
const SLIDERS = [
  ["mouth", "Mouth size", 0, 1.6, 1],
  ["sway", "Head movement (flat picture)", 0, 2, 1],
  ["hold", "Hold mouth open", 0, 1, 0],
  ["echo", "Echo, from the next line (the /trade lobby uses 0.3)", 0, 1, 0],
];

export default function TalkingFaceTest() {
  const [who, setWho] = useState("carny");
  return <Character key={who} character={CHARACTERS[who]} onPick={setWho} />;
}

function Character({ character: whole, onPick }) {
  // Someone with no 3D head is only their flat picture.
  const character = useMemo(() => (whole.mesh ? whole : { ...whole, ...whole.portrait }), [whole]);
  const tint = useMemo(() => materialTint(character), [character]);
  const LINES = linesOf(VENDOR_SITEPAL_CONFIG[character.id] ?? TRADE_SPEAKERS[character.id]);
  const flat = useRef(null);
  const performer = useRef(null);
  const [faceCanvas, setFaceCanvas] = useState(null);
  const [chosen, setChosen] = useState(0);
  const [text, setText] = useState(LINES[0].text);
  const [recordings, setRecordings] = useState({});
  const [talking, setTalking] = useState(false);
  const [expression, setExpression] = useState("neutral");
  const [mustache, setMustache] = useState(true);
  const [values, setValues] = useState(() => ({
    ...Object.fromEntries(SLIDERS.map(([key, , , , start]) => [key, start])),
    mouth: character.mouthSize ?? 1,
  }));
  const [problem, setProblem] = useState(null);

  useEffect(() => {
    const actor = createPerformer();
    actor.settings.mouth = character.mouthSize ?? 1;
    actor.settings.volume = character.volume ?? 1;
    performer.current = actor;
    const headCanvas = character.mesh && meshCanvas(character);
    let frame;
    try {
      const faces = [
        createFaceRenderer(flat.current, character),
        headCanvas && createFaceRenderer(headCanvas, character, { view: "mesh" }),
      ].filter(Boolean);
      Promise.all(faces.map((face) => face.ready)).then(() => setFaceCanvas(headCanvas), (e) => setProblem(e.message));
      const loop = () => {
        const pose = actor.update();
        faces.forEach((face) => face.draw(pose));
        frame = requestAnimationFrame(loop);
      };
      loop();
    } catch (error) {
      setProblem(error.message);
    }
    const off = actor.on((event) => setTalking(event === "speechstart"));
    window.actor = actor; // For trying things in the console.
    return () => {
      cancelAnimationFrame(frame);
      off();
      actor.dispose();
      setFaceCanvas(null);
    };
  }, [character]);

  useEffect(() => {
    loadRecordings(character.id).then(setRecordings, () => {});
  }, [character]);
  const recording = recordingOf(recordings, character, { ...LINES[chosen], text });

  const play = (source, options) => {
    setProblem(null);
    performer.current.sayAudio(source, options).catch(() => setProblem("That clip couldn't be played. Try an MP3 or WAV."));
  };

  return (
    <main className={styles.page}>
      <h1>Talking face test</h1>
      <div className={`${styles.row} ${styles.who}`}>
        {Object.keys(CHARACTERS).map((id) => (
          <button key={id} type="button" aria-pressed={id === character.id} onClick={() => onPick(id)}>{id}</button>
        ))}
      </div>
      <div className={styles.views}>
        {character.mesh && <figure>
          <div className={styles.view}>{faceCanvas && <HeadView faceCanvas={faceCanvas} {...BODIES[character.id]} mesh={character.mesh} tint={tint} mustache={mustache} talking={talking} />}</div>
          <figcaption>On the 3D head. Drag to turn.</figcaption>
        </figure>}
        <figure>
          <div className={styles.view}><canvas ref={flat} width={800} height={Math.round((800 * character.size[1]) / character.size[0])} aria-label="The face" /></div>
          <figcaption>The picture alone</figcaption>
        </figure>
      </div>
      {problem && <p className={styles.problem} role="alert">{problem}</p>}

      <div className={styles.controls}>
        <section>
          <h2>Say a line</h2>
          <select aria-label="Written lines" value={chosen} onChange={(e) => { setChosen(Number(e.target.value)); setText(LINES[e.target.value].text); }}>
            {LINES.map((line, i) => <option key={line.audio} value={i}>{line.text}</option>)}
          </select>
          <textarea aria-label="Line to say" value={text} onChange={(e) => setText(e.target.value)} rows={4} />
          <div className={styles.row}>
            <button type="button" className={styles.main} disabled={!text.trim()} onClick={() => (recording ? play(recording.url, recording) : performer.current.sayBrowserVoice(text))}>Say it</button>
            <button type="button" onClick={() => performer.current.stop()}>Stop</button>
          </div>
          <p>{recording ? "The real voice, with exact lip timing and an expression for each part." : "Not recorded, so this uses your computer\u2019s voice and the lip timing is a guess."}</p>
        </section>

        <section>
          <h2>Play a recording</h2>
          <div className={styles.row}>
            <button type="button" onClick={() => play("/audio/coach/first-01.mp3")}>Play the card coach&rsquo;s clip</button>
            <label className={styles.file}>
              Choose a file
              <input type="file" accept="audio/*" onChange={(e) => { if (e.target.files[0]) play(e.target.files[0]); e.target.value = ""; }} />
            </label>
          </div>
          <p>The mouth follows the real sound. An ElevenLabs clip in his voice is the best test.</p>
        </section>

        <section>
          <h2>Expression</h2>
          <div className={styles.row}>
            {Object.keys(EXPRESSIONS).map((name) => (
              <button key={name} type="button" aria-pressed={name === expression} onClick={() => { performer.current.setExpression(name); setExpression(name); }}>
                {name}
              </button>
            ))}
          </div>
        </section>

        <section>
          <h2>Adjust</h2>
          {SLIDERS.map(([key, label, min, max]) => (
            <label key={key} className={styles.slider}>
              {label}
              <input type="range" min={min} max={max} step="0.02" value={values[key]} onChange={(e) => {
                const value = Number(e.target.value);
                performer.current.settings[key] = value;
                setValues((all) => ({ ...all, [key]: value }));
              }} />
            </label>
          ))}
          {character.mesh?.mustache && (
            <label className={styles.check}>
              <input type="checkbox" checked={mustache} onChange={(e) => setMustache(e.target.checked)} />
              Show his mustache
            </label>
          )}
        </section>
      </div>
    </main>
  );
}
