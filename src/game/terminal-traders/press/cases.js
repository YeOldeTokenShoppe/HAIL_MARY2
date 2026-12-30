// WHICH CASES THIS PLAYER HAS HEARD AND SOLVED (Michelle, Dec 29, 2026: "i have no idea how many cases are
// available, or which ones i've completed"). Saved in the browser beside the fund.
//
// Solved means they called it right, once. A pass or a wrong call is "heard": it is still there to be solved.
// A case is known by its id: a Main Street business, or the pattern a crypto deal is built on.

const KEY = "rl80_pitch_cases";

/** @returns {Record<string, "heard" | "solved">} */
export function loadCases() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(KEY));
    return Object.fromEntries(Object.entries(saved ?? {}).filter(([, state]) => state === "heard" || state === "solved"));
  } catch { return {}; }
}

export const caseOf = (deal) => deal.caseId ?? deal.archetype;

export function noteCase(deal, right) {
  const cases = loadCases(), id = caseOf(deal);
  if (cases[id] !== "solved") cases[id] = right ? "solved" : "heard";
  try { window.localStorage.setItem(KEY, JSON.stringify(cases)); } catch { /* it lasts until they leave */ }
  return cases;
}

export function clearCases() {
  try { window.localStorage.removeItem(KEY); } catch { /* nothing was saved */ }
}

/** The ones to deal from: new cases first, then the ones they haven't solved, then all of them. */
export function nextUp(ids, cases, last = null) {
  const pool = [ids.filter((id) => !cases[id]), ids.filter((id) => cases[id] !== "solved"), ids]
    .map((some) => some.filter((id) => id !== last)).find((some) => some.length);
  return pool ?? ids;
}
