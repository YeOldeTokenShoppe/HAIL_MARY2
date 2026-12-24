"use client";

// Drag and zoom a chosen picture until it sits right on a flag or behind the visor.

import { useEffect, useRef, useState } from "react";
import { FRAMES, MOST_ZOOM, drawFramed, leastZoom } from "./flagArt";
import styles from "./space-scene.module.css";

const WORDS = {
  flag: { title: "Your flag", how: "Drag to move it. Slide to zoom." },
  face: { title: "Your face", how: "Fit your face to the oval: drag and zoom." },
};
const NUDGE = 8;
const NUDGES = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

export default function PictureEditor({ kind, picture, note, onUse, onCancel }) {
  const canvas = useRef(null);
  const drag = useRef(null);
  const [view, setView] = useState({ zoom: 1, x: 0, y: 0 });
  const { width, height } = FRAMES[kind];
  const least = leastZoom(kind, picture);

  useEffect(() => {
    drawFramed(canvas.current, kind, picture, view);
  }, [kind, picture, view]);
  useEffect(() => canvas.current.focus({ preventScroll: true }), []);

  // Moves and zooms go through drawFramed, so the picture can't be dragged away.
  const change = (next) => setView(drawFramed(canvas.current, kind, picture, next));
  const move = (event) => {
    if (!drag.current) return;
    const scale = width / canvas.current.clientWidth;
    const { x, y, from } = drag.current;
    change({ ...view, x: from.x + (event.clientX - x) * scale, y: from.y + (event.clientY - y) * scale });
  };
  const letGo = () => {
    drag.current = null;
  };

  return (
    <section className={styles.editor} aria-label={WORDS[kind].title}>
      <div className={styles.frame} data-kind={kind}>
        <canvas
          ref={canvas}
          width={width}
          height={height}
          tabIndex={0}
          role="img"
          aria-label="Your picture. Arrow keys move it."
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            drag.current = { x: event.clientX, y: event.clientY, from: view };
          }}
          onPointerMove={move}
          onPointerUp={letGo}
          onPointerCancel={letGo}
          onKeyDown={(event) => {
            const nudge = NUDGES[event.key];
            if (!nudge) return;
            event.preventDefault();
            change({ ...view, x: view.x + nudge[0] * NUDGE, y: view.y + nudge[1] * NUDGE });
          }}
        />
      </div>
      <p>{WORDS[kind].how}</p>
      <input
        type="range"
        aria-label="Zoom"
        min={Math.log(least)}
        max={Math.log(MOST_ZOOM)}
        step="0.01"
        value={Math.log(view.zoom)}
        aria-valuetext={`${Math.round(view.zoom * 100)}%`}
        onChange={(event) => {
          // Even steps: each bit of slider changes the size by the same proportion.
          const zoom = Math.exp(Number(event.target.value));
          // Zooms about the middle of the frame.
          change({ zoom, x: (view.x * zoom) / view.zoom, y: (view.y * zoom) / view.zoom });
        }}
      />
      <p className={styles.small}>{note}</p>
      <div className={styles.emotes}>
        <button type="button" className={styles.secondary} onClick={onCancel}>Cancel</button>
        <button type="button" className={styles.use} onClick={() => onUse(canvas.current)}>Use picture</button>
      </div>
    </section>
  );
}
