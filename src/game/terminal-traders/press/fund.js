// THE PLAYER'S FUND: the running score of the pitch game (Michelle, Dec 28, 2026). It starts at 100 and every
// call adds to it or takes from it. At zero it closes, and a new one opens with 100; the best is remembered.
// Saved in the browser, so it belongs to this browser. One case can't tell you if you are any good. Ten can.
import { START_BOOK } from "./pressRun.js";
import { clearCases, noteCase } from "./cases.js";

const KEY = "rl80_pitch_fund";
const FRESH = { fund: START_BOOK, best: START_BOOK, right: 0, wrong: 0, passed: 0 };

export function loadFund() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(KEY));
    const good = saved && Object.keys(FRESH).every((k) => Number.isFinite(saved[k]) && saved[k] >= 0) && saved.fund > 0;
    if (good) return Object.fromEntries(Object.keys(FRESH).map((k) => [k, Math.round(saved[k])]));
  } catch { /* private browsing, or not ours */ }
  return { ...FRESH };
}

export const pitchesHeard = ({ right, wrong, passed }) => right + wrong + passed;

/** What a call does to the fund. Pure. `truth` is 1 for crooked, 0 for honest. */
export function applyCall(was, call, truth) {
  const kind = call.v === 0 ? "passed" : Math.abs(call.p - truth) < 0.5 ? "right" : "wrong";
  const after = Math.max(0, was.fund + Math.round(call.pnl));
  const now = { ...was, fund: after, best: Math.max(was.best, after), [kind]: was[kind] + 1 };
  const closed = after === 0;
  return {
    ...now, kind, before: was.fund, after, closed, newBest: after > was.best,
    next: closed ? { ...FRESH, best: now.best } : now,
  };
}

/** A fresh start: 100 in the fund, no record, and every case new again. Only the best is kept. */
export function startOver() {
  const next = { ...FRESH, best: loadFund().best };
  try { window.localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* nothing was saved */ }
  clearCases();
  return next;
}

/** Applies the call to the saved fund and the case list, and saves both. Call once per deal. */
export function settleFund(call, deal) {
  const result = applyCall(loadFund(), call, deal.truth);
  result.cases = noteCase(deal, result.kind === "right");
  try { window.localStorage.setItem(KEY, JSON.stringify(result.next)); } catch { /* it lasts until they leave */ }
  return result;
}
