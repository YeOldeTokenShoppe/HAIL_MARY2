"use client";
import React, { useEffect, useState } from "react";
import { pitchesHeard } from "@/game/terminal-traders/press/fund";
import { prefersReducedMotion } from "./engagement";

/** A number that counts from one value to the next, so a change is seen happening. */
export function Count({ from, to, delay = 700, ms = 1200 }) {
  const [shown, setShown] = useState(from);
  useEffect(() => {
    if (from === to || prefersReducedMotion()) { setShown(to); return; }
    let frame;
    let start = null;
    const step = (now) => {
      start ??= now;
      const t = Math.min(1, Math.max(0, (now - start - delay) / ms));
      setShown(Math.round(from + (to - from) * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [from, to, delay, ms]);
  return <>{shown}</>;
}

/** The fund after a call: what it was, what it is, and the record so far. Both layouts use this one. */
export default function FundResult({ result }) {
  if (!result) return null;
  const { before, after, right, wrong, passed, best, newBest, closed } = result;
  const n = pitchesHeard(result);
  const tone = after > before ? "up" : after < before ? "down" : "flat";
  return (
    <div className={`fund ${tone}`}>
      <span className="fund-label">Your fund</span>
      <span className="fund-sum" aria-label={`${before}, now ${after}`}>
        <i>{before}</i>
        <svg viewBox="0 0 24 12" width="26" height="13" aria-hidden="true"><path d="M1 6h20M16 1l6 5-6 5" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
        <b><Count from={before} to={after} /></b>
      </span>
      <span className="fund-record">
        {n} {n === 1 ? "pitch" : "pitches"}: {right} right, {wrong} wrong, {passed} passed
      </span>
      <span className="fund-best">
        {closed ? `It's empty, so it closes. A new one opens with 100. Your best was ${best}.`
          : newBest ? "That's your best yet" : `Your best: ${best}`}
      </span>
    </div>
  );
}

export const FUND_CSS = `
.fund { flex:none; display:flex; flex-direction:column; gap:3px; max-width:290px; padding:4px 22px;
  border-left:1px solid rgba(255,210,58,.35); border-right:1px solid rgba(255,210,58,.35); text-align:center; }
.fund-label { font-size:15px; color:#ffd23a; }
.fund-sum { display:flex; align-items:center; justify-content:center; gap:11px; font-family:'Orbitron','IoskeleyMono',monospace; }
.fund-sum i { font-style:normal; font-size:24px; color:rgba(234,255,249,.6); }
.fund-sum svg { color:rgba(234,255,249,.6); }
.fund-sum b { font-size:50px; line-height:1.1; font-weight:800; color:#ffd23a; font-variant-numeric:tabular-nums; }
.fund.up .fund-sum b { color:#4dffaa; text-shadow:0 0 26px rgba(77,255,170,.5); }
.fund.down .fund-sum b { color:#ff7a88; text-shadow:0 0 26px rgba(255,95,111,.5); }
.fund-record { text-wrap:balance; font-size:14px; line-height:1.4; color:#eafff9; }
.fund-best { text-wrap:balance; font-size:13px; line-height:1.4; color:rgba(234,255,249,.7); }
.au-decider { display:inline-block; margin-bottom:6px; padding:2px 8px; background:#ffd23a; color:#1a1300; font-size:13px; font-weight:bold; }
`;
