"use client";

// Steering your own astronaut around the planet: W A S D, the arrow keys, or the pad on
// touch screens. Astronauts.jsx reads `control` every frame and moves them.

import { useEffect, useRef, useState } from "react";

const KEYS = {
  KeyW: "forward", ArrowUp: "forward",
  KeyS: "back", ArrowDown: "back",
  KeyA: "left", ArrowLeft: "left",
  KeyD: "right", ArrowRight: "right",
};
const typing = (element) => element?.closest?.("input, textarea, select, [contenteditable], [role=dialog]");

// ready: whether pressing a key may move them. onStart: called when a key sets them off.
export function useWalk({ ready, onStart }) {
  const [walking, setWalking] = useState(false);
  const [moved, setMoved] = useState(false); // Whether they've got the hang of it.
  // held: what's pressed. place: where they are, as [x, y, z] from the planet's centre in
  // its own space, or null while floating. Refs, because these change every frame.
  const control = useRef({ held: new Set(), place: null }).current;

  const press = (way, down) => {
    if (down) {
      control.held.add(way);
      setMoved(true);
    } else control.held.delete(way);
  };
  const start = () => {
    setWalking(true);
    onStart();
  };
  const stop = () => {
    control.held.clear();
    setWalking(false);
  };

  const latest = useRef(null);
  latest.current = { ready, walking, start };
  useEffect(() => {
    const down = (event) => {
      const way = KEYS[event.code];
      const { ready: can, walking: already, start: begin } = latest.current;
      if (!way || !can || event.metaKey || event.ctrlKey || event.altKey || typing(event.target)) return;
      event.preventDefault();
      document.activeElement?.blur(); // Or the last button pressed shows its outline.
      press(way, true);
      if (!already) begin();
    };
    const up = (event) => press(KEYS[event.code], false);
    // Leaving the window hides the key coming up, so let everything go.
    const letGo = () => control.held.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", letGo);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", letGo);
    };
  }, [control]);
  useEffect(() => {
    if (!ready) control.held.clear();
  }, [ready, control]);

  return { walking, moved, control, press, start, stop };
}
