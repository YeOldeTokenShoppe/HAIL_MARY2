"use client";

// The core-sample panel, after GooOverlay in src/components/SpaceScene.jsx.

import { useEffect, useMemo, useRef, useState } from "react";
import { Share_Tech_Mono } from "next/font/google";
import {
  CORE_DEPTH_KM, DECK, FIELD_TOTAL, GRADES, POT_USD, checkReport, drawCore, gradeOf, valueOf,
} from "./geology.mjs";
import { usd } from "./PotDisplay";
import styles from "./survey.module.css";

const mono = Share_Tech_Mono({ subsets: ["latin"], weight: "400" });

const DRILL_SECONDS = 6;
const TABS = ["Core sample", "The field", "Proof"];
const NOTES = [
  "Faint residue. Smells faintly of incense.",
  "A tidy little pocket. Keep the lid on.",
  "Steady seam. Exhibits autonomous motion.",
  "Rich vein. Remote extraction only.",
  "Do NOT attempt containment. Our Lady smiles upon this rock.",
];
const kgText = (kg) => `${kg.toLocaleString("en-US")} kg`;
const short = (hash) => `${hash.slice(0, 10)}…${hash.slice(-8)}`;

const TUBE = { x: 52, y: 8, w: 64, h: 228 };
const LABEL_GAP = 14;

function Core({ core, depth }) {
  const at = (f) => TUBE.y + TUBE.h * f;
  // Labels sit beside their layer, nudged apart where layers are thin.
  const labels = useMemo(() => {
    const placed = core.layers.map((layer) => ({
      layer,
      y: at((layer.from + layer.to) / 2),
      anchor: at((layer.from + layer.to) / 2),
    }));
    placed.forEach((p, i) => {
      if (i) p.y = Math.max(p.y, placed[i - 1].y + LABEL_GAP);
    });
    let limit = at(1);
    for (const p of [...placed].reverse()) {
      p.y = Math.min(p.y, limit);
      limit = p.y - LABEL_GAP;
    }
    return placed;
  }, [core]);
  const color = GRADES[core.grade].color;
  const drilling = depth > 0 && depth < 1;

  return (
    <svg viewBox="0 0 300 244" className={styles.core} role="img"
      aria-label={depth >= 1 ? `Core sample, ${GRADES[core.grade].name} grade` : "Core sample, not finished"}>
      <defs>
        <clipPath id="core-tube">
          <rect x={TUBE.x} y={TUBE.y} width={TUBE.w} height={TUBE.h} rx="10" />
        </clipPath>
        <clipPath id="core-drilled">
          <rect x={TUBE.x} y={TUBE.y} width={TUBE.w} height={TUBE.h * depth} />
        </clipPath>
      </defs>
      <rect x={TUBE.x} y={TUBE.y} width={TUBE.w} height={TUBE.h} rx="10" fill="rgba(10, 6, 14, 0.7)" />
      <g clipPath="url(#core-tube)">
        <g clipPath="url(#core-drilled)">
          {core.layers.map((layer, i) => {
            const y = at(layer.from);
            const h = TUBE.h * (layer.to - layer.from);
            if (!layer.goo) {
              return <rect key={i} x={TUBE.x} y={y} width={TUBE.w} height={h + 0.5} fill={layer.color} />;
            }
            const band = h / layer.colors.length;
            return (
              <g key={i} className={styles.goo}>
                {layer.colors.map((c, k) => (
                  <rect key={c} x={TUBE.x} y={y + band * k} width={TUBE.w} height={band + 0.5} fill={c} />
                ))}
              </g>
            );
          })}
        </g>
      </g>
      <rect x={TUBE.x} y={TUBE.y} width={TUBE.w} height={TUBE.h} rx="10" fill="none" stroke="#d4a854" opacity="0.7" />
      {drilling && (
        <line x1={TUBE.x - 6} x2={TUBE.x + TUBE.w + 6} y1={at(depth)} y2={at(depth)} stroke="#ffd9a0" strokeWidth="2" />
      )}
      {[0, 0.25, 0.5, 0.75, 1].map((f) => (
        <g key={f}>
          <line x1={TUBE.x - 5} x2={TUBE.x} y1={at(f)} y2={at(f)} stroke="#d4a854" opacity="0.6" />
          <text x={TUBE.x - 9} y={at(f) + 3.5} textAnchor="end" className={styles.tick}>
            {(f * CORE_DEPTH_KM).toFixed(1)}
          </text>
        </g>
      ))}
      {labels.map(({ layer, y, anchor }, i) =>
        depth > layer.from ? (
          <g key={i}>
            <polyline
              points={`${TUBE.x + TUBE.w},${anchor} ${TUBE.x + TUBE.w + 8},${anchor} ${TUBE.x + TUBE.w + 18},${y}`}
              fill="none" stroke={layer.goo ? color : "#d4a854"} opacity={layer.goo ? 1 : 0.4}
            />
            <text x={TUBE.x + TUBE.w + 23} y={y + 3.5} className={layer.goo ? styles.gooLabel : styles.layerLabel}
              fill={layer.goo ? color : undefined}>
              {layer.goo ? (depth >= layer.to ? `GOO  ${kgText(layer.kg)}` : "GOO  ···") : layer.name}
            </text>
          </g>
        ) : null,
      )}
    </svg>
  );
}

function FieldTab({ finds }) {
  const found = finds.map(gradeOf);
  return (
    <>
      <p className={styles.text}>
        {FIELD_TOTAL.toLocaleString("en-US")} kg of goo, worth {usd(POT_USD)}, is spread across{" "}
        {DECK.length} plots. The deposits are fixed. Each claim draws one of those left.
      </p>
      <table className={styles.table}>
        <thead>
          <tr><th>Grade</th><th>Worth</th><th>Plots</th><th>Still out</th></tr>
        </thead>
        <tbody>
          {GRADES.map((grade, g) => {
            const sizes = DECK.filter((kg) => gradeOf(kg) === g);
            const low = Math.min(...sizes);
            const high = Math.max(...sizes);
            return (
              <tr key={grade.name}>
                <td style={{ color: grade.color }}>{grade.name}</td>
                <td>{low === high ? usd(valueOf(low)) : `${usd(valueOf(low))}–${usd(valueOf(high))}`}</td>
                <td>{sizes.length}</td>
                <td>{sizes.length - found.filter((f) => f === g).length}</td>
              </tr>
            );
          }).reverse()}
        </tbody>
      </table>
    </>
  );
}

function ProofTab({ report, seal }) {
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);
  if (!report) {
    return (
      <p className={styles.text}>
        Your deposit is drawn after you claim, using a Base block that didn&rsquo;t exist yet. Nobody could
        know it beforehand, us included. Finish drilling to check it yourself.
      </p>
    );
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify({ seal, report }, null, 2));
      setCopied("Copied");
    } catch {
      setCopied("Can't copy here");
    }
  };
  return (
    <>
      <p className={styles.text}>
        Drawn after you claimed, by a Base block nobody could predict and a secret we had already sealed.
      </p>
      <dl className={styles.facts}>
        <dt>Claim</dt><dd>{report.claimNumber} of {DECK.length}</dd>
        <dt>Base block</dt>
        <dd>
          {report.blockNumber ? (
            <a href={`https://basescan.org/block/${report.blockNumber}`} target="_blank" rel="noreferrer">
              {report.blockNumber}
            </a>
          ) : (
            "made up for testing"
          )}
        </dd>
        <dt>Sealed secrets</dt><dd>{short(seal)}</dd>
        <dt>Your secret</dt><dd>{short(report.secret)}</dd>
      </dl>
      <div className={styles.row}>
        <button type="button" className={styles.quiet} onClick={() => setResult(checkReport(report, seal))}>
          Redo the draw
        </button>
        <button type="button" className={styles.quiet} onClick={copy}>{copied || "Copy proof"}</button>
      </div>
      {result !== null && (
        <p className={result ? styles.pass : styles.fail} role="status">
          {result ? `Same result: ${kgText(report.kg)}.` : "The result does not match."}
        </p>
      )}
      <p className={styles.text}>Sharing your proof shows your deposit.</p>
    </>
  );
}

// draw: { block, report, failed } for this plot; report is missing until the block
// lands. drilled: whether the result has already been seen.
export default function SurveyPanel(props) {
  const { plot, draw, onRetry, onClose } = props;
  if (draw.report) return <Survey {...props} report={draw.report} />;
  return (
    <Frame plot={plot} status="Waiting" onClose={onClose}>
      <div className={styles.body}>
        <p className={styles.readout}>
          {draw.failed
            ? "Couldn't reach Base to settle this plot."
            : draw.block
              ? `Base block ${draw.block} will settle this plot.\nIt hasn't been mined yet…`
              : "Asking Base for the next block…"}
        </p>
        {draw.failed && (
          <button type="button" className={styles.quiet} onClick={onRetry}>Try again</button>
        )}
      </div>
    </Frame>
  );
}

function Frame({ plot, status, live, onClose, children }) {
  return (
    <section className={`${styles.panel} ${mono.className}`} aria-label={`Survey of plot ${plot + 1}`}>
      {["tl", "tr", "bl", "br"].map((corner) => (
        <span key={corner} className={`${styles.corner} ${styles[corner]}`} />
      ))}
      <header className={styles.head}>
        <div className={styles.meta}>
          <span><b>{String(plot + 1).padStart(2, "0")}/{DECK.length}</b> {"// Specimen analysis"}</span>
          <span className={live ? styles.live : ""}>{status}</span>
        </div>
        <button type="button" className={styles.close} onClick={onClose} aria-label="Close survey">×</button>
        <h2 className={styles.title}>Hail Mary <br />Prospecting Co.</h2>
      </header>
      {children}
    </section>
  );
}

function Survey({
  report, seal, drilled, finds, isPublic, collected, onDrilled, onDisclose, onCollect, onClose,
}) {
  const [tab, setTab] = useState(0);
  const [depth, setDepth] = useState(drilled ? 1 : 0);
  const [holding, setHolding] = useState(false);
  const [asking, setAsking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notSaved, setNotSaved] = useState(false);
  const save = async (action) => {
    setAsking(false);
    setSaving(true);
    setNotSaved(!(await action()));
    setSaving(false);
  };
  const core = useMemo(() => drawCore(report), [report]);
  const depthRef = useRef(depth);
  const finished = depth >= 1;
  const grade = GRADES[core.grade];

  const drillTo = (value) => {
    depthRef.current = Math.min(1, value);
    setDepth(depthRef.current);
    if (depthRef.current >= 1) {
      setHolding(false);
      onDrilled();
    }
  };

  useEffect(() => {
    if (!holding) return undefined;
    let frame;
    let last = performance.now();
    const step = (now) => {
      drillTo(depthRef.current + Math.min(Math.max(now - last, 0), 100) / 1000 / DRILL_SECONDS);
      last = now;
      if (depthRef.current < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    const stop = () => setHolding(false);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    window.addEventListener("blur", stop);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
      window.removeEventListener("blur", stop);
    };
    // drillTo only touches refs and setters.
  }, [holding]); // eslint-disable-line react-hooks/exhaustive-deps

  const layer = core.layers.find((l) => depth < l.to) ?? core.layers.at(-1);
  const status = finished ? (isPublic ? "Public" : "Private") : holding ? "Drilling" : "Ready";

  return (
    <Frame plot={report.plot} status={status} live={holding} onClose={onClose}>
      <div className={styles.tabs} role="tablist">
        {TABS.map((name, i) => (
          <button key={name} type="button" role="tab" aria-selected={tab === i} onClick={() => setTab(i)}>
            {name}
          </button>
        ))}
      </div>

      <div className={styles.body}>
        {tab === 0 && (
          <>
            {finished && (
              <div className={styles.result} style={{ "--grade": grade.color }}>
                <div><strong>{usd(valueOf(report.kg))}</strong><span>{kgText(report.kg)} of goo</span></div>
                <div><strong>{grade.name}</strong><span>Grade</span></div>
              </div>
            )}
            <Core core={core} depth={depth} />
            {finished ? (
              <>
                <dl className={styles.facts}>
                  <dt>Sample</dt><dd>{core.sampleId}</dd>
                  <dt>Purity</dt><dd>{core.purity}%</dd>
                  <dt>Temp</dt><dd>{core.temperature}°C</dd>
                </dl>
                <p className={styles.text}>{NOTES[core.grade]}</p>
              </>
            ) : (
              <p className={styles.readout}>
                {depth === 0
                  ? "Rig in position."
                  : `${(depth * CORE_DEPTH_KM).toFixed(2)} km   ${layer.goo ? "!! ANOMALOUS SIGNATURE !!" : layer.name}`}
              </p>
            )}
          </>
        )}
        {tab === 1 && <FieldTab finds={finds} />}
        {tab === 2 && <ProofTab report={finished ? report : null} seal={seal} />}
      </div>

      {tab === 0 && !finished && (
        <footer className={styles.foot}>
          <button
            type="button"
            className={styles.drill}
            onPointerDown={(e) => {
              if (e.button === 0) setHolding(true);
            }}
            onKeyDown={(e) => {
              if ((e.key === " " || e.key === "Enter") && !e.repeat) {
                e.preventDefault();
                setHolding(true);
              }
            }}
            onKeyUp={() => setHolding(false)}
            onBlur={() => setHolding(false)}
            onContextMenu={(e) => e.preventDefault()}
          >
            {holding ? "Drilling…" : depth ? "Hold to keep drilling" : "Hold to drill"}
          </button>
          <button type="button" className={styles.skip} onClick={() => drillTo(1)}>Skip to result</button>
        </footer>
      )}
      {tab === 0 && finished && (
        <footer className={styles.foot}>
          {notSaved && <p className={styles.fail} role="alert">That didn&rsquo;t save. Try again.</p>}
          {asking ? (
            <>
              <p className={styles.text}>Everyone will see this plot&rsquo;s deposit, and you can&rsquo;t undo it.</p>
              <div className={styles.row}>
                <button type="button" className={styles.drill} onClick={() => save(onDisclose)}>
                  Make public
                </button>
                <button type="button" className={styles.quiet} onClick={() => setAsking(false)}>Keep private</button>
              </div>
            </>
          ) : (
            <>
              <button type="button" className={styles.drill} onClick={() => save(onCollect)} disabled={collected || saving}>
                {collected ? "Requested (test, no money sent)" : `Collect ${usd(valueOf(report.kg))}`}
              </button>
              {!isPublic && (
                <button type="button" className={styles.skip} onClick={() => setAsking(true)}>
                  Private for now. Make it public…
                </button>
              )}
            </>
          )}
        </footer>
      )}
    </Frame>
  );
}
