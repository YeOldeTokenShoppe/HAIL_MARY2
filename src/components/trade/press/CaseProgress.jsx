"use client";
// How far they've got, on the opening screen: a bar with the count, the list of cases, and a way to start over.
import React, { useState } from "react";
import { ALL_CASES, TOPICS } from "@/game/terminal-traders/press/instanceDeal";
import { loadCases } from "@/game/terminal-traders/press/cases";
import { loadFund, pitchesHeard } from "@/game/terminal-traders/press/fund";

const solved = (cases, some = ALL_CASES) => some.filter(({ id }) => cases[id] === "solved").length;
/** "3 of 9", for the lobby and the debrief. */
export const casesSolved = (cases) => `${solved(cases)} of ${ALL_CASES.length}`;

export function CaseBar({ open, onToggle, onStartOver }) {
  const [asking, setAsking] = useState(false);
  const cases = loadCases(), fund = loadFund();
  const begun = pitchesHeard(fund) > 0 || Object.keys(cases).length > 0 || fund.fund !== 100;
  const all = solved(cases) === ALL_CASES.length;
  if (asking) {
    return (
      <div className="cases-bar asking" role="group" aria-label="Start over">
        <p>Start over? Your fund goes back to 100 and every case is new again. Your best, {fund.best}, stays.</p>
        <button type="button" className="yes" onClick={() => { setAsking(false); onStartOver(); }}>Start over</button>
        <button type="button" autoFocus onClick={() => setAsking(false)}>Keep playing</button>
      </div>
    );
  }
  return (
    <div className="cases-bar">
      <p><b>{casesSolved(cases)}</b> cases solved{all ? ". That's all of them." : ""}</p>
      <button type="button" aria-expanded={open} onClick={onToggle}>{open ? "Hide cases" : "See cases"}</button>
      {begun && <button type="button" onClick={() => setAsking(true)}>Start over</button>}
    </div>
  );
}

const STATE = { solved: "Solved", heard: "Unsolved" };

/** The cases in the category they've chosen, or all of them for "Surprise me".
 *  @param onPlay  opens one case. */
export function CaseList({ topic: chosen, onPlay }) {
  const cases = loadCases();
  return (
    <div className="cases">
      {TOPICS.filter(({ id }) => id !== "surprise" && (id === chosen || !TOPICS.some((t) => t.id === chosen) || chosen === "surprise")).map(({ id: topic, name: title }) => {
        const some = ALL_CASES.filter((each) => each.topic === topic);
        return (
          <section key={topic}>
            <h2>{title} <span>{solved(cases, some)} of {some.length}</span></h2>
            <ul>
              {some.map(({ id, name, what }) => {
                const state = cases[id];
                return (
                  <li key={id} className={state ?? "new"}>
                    <span><b>{name}</b><small>{what}</small></span>
                    <em>{state === "solved" && <svg viewBox="0 0 12 10" aria-hidden="true"><path d="M1.5 5l3 3.2L10.5 1.5" fill="none" stroke="currentColor" strokeWidth="2.2" /></svg>}{STATE[state] ?? "New"}</em>
                    <button type="button" aria-label={`Play ${name}`} onClick={() => onPlay(id)}>Play</button>
                  </li>
                );
              })}
            </ul>
            <p>{topic !== "crypto" ? "Play any of them, as often as you like. Each time, it could be honest or crooked."
              : "The company is different every time. So is the ending: honest or crooked."}</p>
          </section>
        );
      })}
    </div>
  );
}

export const CASES_CSS = `
.cases-bar { display:flex; flex-wrap:wrap; align-items:center; gap:8px 10px; margin:12px 0 0; }
.cases-bar p { flex:1 1 200px; margin:0; font-size:15px; line-height:1.4; color:#eafff9; text-align:left; }
.cases-bar p b { color:#ffd23a; font-size:18px; }
.cases-bar button { min-height:38px; padding:0 14px; cursor:pointer; font:inherit; font-size:14px;
  border:1px solid rgba(47,214,214,.55); background:rgba(47,214,214,.07); color:#dffcf6; }
.cases-bar button:hover { border-color:#2fd6d6; background:rgba(47,214,214,.18); }
.cases-bar button.yes { border-color:#ffd23a; background:rgba(255,210,58,.14); color:#ffd23a; }
.cases-bar button:focus-visible { outline:2px solid #2fd6d6; outline-offset:2px; }
/* On the desktop panel it sits beside the headline, where there is room, so the panel gets no taller. */
@media (min-width:761px) {
  .ps-open .cases-bar:not(.asking) { position:absolute; top:46px; right:22px; width:min(330px,42%); margin:0; justify-content:flex-end; }
  .ps-open .cases-bar:not(.asking) p { text-align:right; }
}
.cases-bar:not(.asking) p { flex-basis:100%; }
.cases { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr)); gap:14px 26px; margin:14px 0 0; text-align:left; }
.cases h2 { display:flex; justify-content:space-between; margin:0 0 4px; padding-bottom:6px; border-bottom:1px solid rgba(255,210,58,.35);
  font:700 16px/1.3 'Orbitron','IoskeleyMono',monospace; color:#ffd23a; }
.cases h2 span { font-weight:500; color:#bfeede; }
.cases ul { margin:0; padding:0; list-style:none; }
.cases li { display:flex; align-items:center; gap:11px; min-height:46px; padding:5px 0; border-bottom:1px solid rgba(47,214,214,.14); }
.cases li button { flex:none; min-width:58px; min-height:34px; cursor:pointer; font:inherit; font-size:14px;
  border:1px solid rgba(47,214,214,.55); background:rgba(47,214,214,.07); color:#dffcf6; }
.cases li button:hover { border-color:#2fd6d6; background:rgba(47,214,214,.18); }
.cases li button:focus-visible { outline:2px solid #2fd6d6; outline-offset:2px; }
.cases li em svg { width:13px; margin-right:6px; }
.cases li span { flex:1; min-width:0; }
.cases li b { display:block; font-size:14.5px; line-height:1.35; font-weight:600; color:#eafff9; }
.cases li small { display:block; font-size:13px; line-height:1.35; color:#a9cfc8; }
.cases li.new b { font-weight:400; color:#bfd9d4; }
.cases li em { flex:none; font-style:normal; font-size:13px; color:#a9cfc8; }
.cases li.solved em { color:#ffd23a; }
.cases section > p { margin:8px 0 0; font-size:13px; line-height:1.45; color:#a9cfc8; }
`;
