'use client';

// The choir sounds from /illumin80: single notes as things happen, and a swell
// when a candle joins the chart.
import { useEffect, useMemo, useRef } from 'react';

export default function useChoir() {
  const audio = useRef({ context: null, buffer: null });

  const choir = useMemo(() => {
    const voice = (rate, start, stop, curve) => {
      const { context, buffer } = audio.current;
      if (!context || !buffer) return;
      const now = context.currentTime;
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = rate;
      const gain = context.createGain();
      gain.gain.setValueAtTime(0, now);
      curve.forEach(([level, at]) => gain.gain.linearRampToValueAtTime(level, now + at));
      source.connect(gain);
      gain.connect(context.destination);
      source.start(now + start);
      source.stop(now + stop);
    };
    return {
      // Call from a tap or key press: browsers only allow sound after one
      async wake() {
        const state = audio.current;
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        if (state.context) { state.context.resume(); return; }
        state.context = new AudioCtx();
        try {
          const response = await fetch('/choir.mp3');
          state.buffer = await state.context.decodeAudioData(await response.arrayBuffer());
        } catch (error) {
          console.warn('[choir] could not load:', error);
        }
      },
      note: (rate) => voice(rate, 0, 2, [[0.09, 0.15], [0.06, 0.5], [0, 1.5]]),
      // D, F and A, each coming in a little later
      swell: () => [1, 1.189, 1.498].forEach((rate, i) => voice(rate, i * 0.4, 8, [[0.15, 1.5 + i * 0.3], [0, 7]])),
    };
  }, []);

  useEffect(() => {
    const state = audio.current;
    return () => { state.context?.close().catch(() => {}); state.context = null; };
  }, []);
  return choir;
}
