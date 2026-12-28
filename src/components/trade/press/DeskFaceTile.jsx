"use client";

// A desk character's picture, talking. Sits over their still, which shows until this is ready.
// `still` is for a see-through picture: it is hidden once this is ready, or it would show behind.
// While not `active` it stays loaded, but hidden and at rest.

import { useEffect, useRef, useState } from "react";
import { deskPerformer } from "@/lib/talkingFace/deskFace";
import { createFaceRenderer } from "@/lib/talkingFace/renderer";
import { CHARACTERS } from "@/lib/talkingFace/vendorFace";

export default function DeskFaceTile({ seat, className, style, still, active = true }) {
  const canvas = useRef(null);
  const [ready, setReady] = useState(false);
  const onScreen = useRef(active);
  useEffect(() => { onScreen.current = active; }, [active]);
  const character = { ...CHARACTERS[seat], ...CHARACTERS[seat].portrait };
  const [width, height] = character.size;

  useEffect(() => {
    const performer = deskPerformer(seat);
    let frame;
    let gone = false;
    const surface = canvas.current;
    let renderer;
    try {
      renderer = createFaceRenderer(canvas.current, character);
    } catch (error) {
      console.warn("[desk face]", error); // The still stays up, and the voice still plays.
      return undefined;
    }
    const loop = () => {
      if (onScreen.current) renderer.draw(performer.update());
      frame = requestAnimationFrame(loop);
    };
    renderer.ready.then(() => {
      if (gone) return;
      loop();
      setReady(true);
    }, (error) => console.warn("[desk face]", error));
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      // A browser allows only so many of these at once.
      surface.getContext("webgl")?.getExtension("WEBGL_lose_context")?.loseContext();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seat]);

  const shown = (yes) => ({ ...style, opacity: yes && active ? 1 : 0 });
  return (
    <>
      {still && <img src={still} alt="" className={className} style={shown(!ready)} />}
      <canvas ref={canvas} width={width} height={height} className={className} style={shown(ready)} />
    </>
  );
}
