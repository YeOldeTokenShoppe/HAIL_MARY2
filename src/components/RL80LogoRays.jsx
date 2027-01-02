"use client";

import { useEffect, useRef } from 'react';

const COPIES = 100;
const PAD = 12;

// The logo's light rays: 100 blurred, fading copies of the lettering, drawn once
// into a single canvas. As 100 live DOM elements with filter: blur(), they were all
// painted together when the logo faded in, which stalled the drive on iPhones.
// Must sit inside the positioned element that holds the logo text.
export default function RL80LogoRays({ text = 'RL80', is80sMode = false, fontReady = true }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    if (!host) return;

    const draw = () => {
      const ctx = canvas.getContext('2d');
      const style = getComputedStyle(host);
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const width = host.offsetWidth;
      const height = host.offsetHeight;
      if (!ctx || !width || !height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      // The last copy is moved 10rem and doubled in size around its centre.
      const cssWidth = Math.ceil(PAD * 2 + width * 1.5 + COPIES * 0.1 * rem);
      const cssHeight = Math.ceil(PAD * 2 + height * 1.5 + COPIES * 0.1 * rem);
      canvas.width = cssWidth * dpr;
      canvas.height = cssHeight * dpr;
      canvas.style.width = `${cssWidth}px`;
      canvas.style.height = `${cssHeight}px`;

      ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      ctx.textBaseline = 'alphabetic';
      const metrics = ctx.measureText(text);
      const baseline = (height + metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent) / 2;
      // Safari has no canvas filter, so draw the text off-canvas and keep only its blurred shadow.
      const offscreen = cssWidth * 3;
      ctx.fillStyle = '#000';
      ctx.shadowOffsetX = offscreen * dpr;
      const channel = value => Math.max(0, value);
      for (let i = 1; i <= COPIES; i++) {
        const scale = 1 + i * 0.01;
        const shift = i * 0.1 * rem;
        const [r, g, b] = is80sMode
          ? [201 - i * 2, 55 - i * 3, 256 - i * 2]
          : [255 - i * 2, 255 - i * 3, 255 - i * 2];
        ctx.shadowColor = `rgba(${channel(r)}, ${channel(g)}, ${Math.min(255, channel(b))}, ${Math.min(1, 1.5 / i)})`;
        ctx.shadowBlur = 2 * 0.1 * rem * scale * dpr; // canvas blur is twice the CSS blur radius
        ctx.setTransform(
          scale * dpr, 0, 0, scale * dpr,
          (PAD + shift + (width / 2) * (1 - scale) - offscreen) * dpr,
          (PAD + shift + (height / 2) * (1 - scale)) * dpr
        );
        ctx.fillText(text, 0, baseline);
      }
    };

    draw();
    const observer = new ResizeObserver(draw); // the logo changes size between phone and desktop
    observer.observe(host);
    return () => observer.disconnect();
  }, [text, is80sMode, fontReady]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{ position: 'absolute', top: -PAD, left: -PAD, zIndex: -1, pointerEvents: 'none', maxWidth: 'none' }}
    />
  );
}
