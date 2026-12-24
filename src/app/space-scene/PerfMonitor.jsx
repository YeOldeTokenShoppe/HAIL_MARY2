"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";

const WINDOW_MS = 1000;
const WARM_UP_MS = 4000; // Loading and first-draw hitches don't count as "lowest".

// Rough graphics memory held by textures: 4 bytes a pixel, plus a third for mipmaps.
function textureMegabytes(scene) {
  const seen = new Set();
  let bytes = 0;
  const count = (texture) => {
    if (!texture?.isTexture || seen.has(texture.source)) return;
    seen.add(texture.source);
    const { width = 0, height = 0, depth = 1 } = texture.image ?? {};
    bytes += width * height * depth * 4 * (texture.generateMipmaps ? 4 / 3 : 1);
  };
  scene.traverseVisible((o) => {
    for (const material of [o.material].flat()) {
      if (!material) continue;
      Object.values(material).forEach(count);
      Object.values(material.userData.uniforms ?? {}).forEach((u) => count(u.value));
    }
    if (o.isLight && o.shadow?.map) count(o.shadow.map.texture);
  });
  return bytes / 1024 / 1024;
}

// Lives inside <Canvas> and writes straight into the panel, so measuring doesn't
// make React re-render.
export default function PerfMonitor({ panel }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const stats = useRef(null);

  useEffect(() => {
    // Count a whole frame, shadow pass included. three normally resets in between.
    gl.info.autoReset = false;
    const started = performance.now();
    stats.current = { started, since: started, last: started, frames: 0, slowest: 0, lowest: Infinity };
    return () => {
      gl.info.autoReset = true;
    };
  }, [gl]);

  // Runs before the frame is drawn, so the counters hold the previous frame.
  useFrame(() => {
    const s = stats.current;
    if (!s || !panel.current) return;
    const now = performance.now();
    const gap = now - s.last;
    s.last = now;
    const { calls, triangles } = gl.info.render;
    gl.info.reset();
    // Coming back from another tab or a locked screen isn't a slow frame.
    if (gap > 1000) {
      Object.assign(s, { since: now, frames: 0, slowest: 0 });
      return;
    }
    s.frames += 1;
    s.slowest = Math.max(s.slowest, gap);
    const span = now - s.since;
    if (span < WINDOW_MS) return;

    const fps = (s.frames * 1000) / span;
    if (now - s.started > WARM_UP_MS) s.lowest = Math.min(s.lowest, fps);
    const { width, height } = gl.domElement;
    const minutes = (now - s.started) / 60000;
    panel.current.textContent = [
      `${fps.toFixed(0)} fps   lowest ${s.lowest === Infinity ? "-" : s.lowest.toFixed(0)}`,
      `slowest frame ${s.slowest.toFixed(0)} ms`,
      `draws ${calls}   triangles ${(triangles / 1000).toFixed(0)}k`,
      `textures about ${textureMegabytes(scene).toFixed(0)} MB`,
      `canvas ${width} x ${height}`,
      `running ${minutes.toFixed(1)} min`,
    ].join("\n");
    Object.assign(s, { since: now, frames: 0, slowest: 0 });
  });

  return null;
}
