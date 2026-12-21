// NOTE (2026-12-20, evening): run against the engine as it stood BEFORE trends and the five pattern cards were built into pt3-sim.js and
// designs.js. Its figures are from then; run today it starts from a game that already has both (and its own trial cards clash with the built ones).
// Head-to-heads and bot tuning for pt3-trial-chart.mjs. A is seat-swapped every game; "A wins" is the share for the first bot listed.
import { series } from './pt3-trial-chart.mjs';
const G = +(process.argv[2] || 6000); const NODIE = { sellRoll: null }; const C = (o) => ({ chart: { step: 25, timing: 'start', hand: 2, reports: 'events', ...o } });
const row = async (label, rules, bots) => { const R = await series({ rules, bots, games: G }); console.log(`${label.padEnd(74)} A wins ${(100 * R.botA / R.botAn).toFixed(1)}% · ${(R.rounds / R.n).toFixed(2)} rounds · lead changes ${(R.flips / R.n).toFixed(2)} · green ${(100 * R.green / R.played).toFixed(0)}% · end level ${(R.fin / R.n).toFixed(1)}`); };
console.log(`${G} games a line (a share is good to about ±${(196 * Math.sqrt(0.25 / G)).toFixed(1)})`);
for (const [nm, rules] of [['before turn, no die', { ...C({}), ...NODIE }], ['before turn, die kept', C({})], ['after turn, no die', { ...C({ timing: 'end' }), ...NODIE }]]) {
  console.log('\n' + nm.toUpperCase());
  await row('  chooses its candle (smart) v plays whatever it drew', rules, [{ mode: 'smart' }, { mode: 'first' }]);
  await row('  smart v always the greenest', rules, [{ mode: 'smart' }, { mode: 'green' }]);
  await row('  smart v always the reddest', rules, [{ mode: 'smart' }, { mode: 'red' }]);
  await row('  smart, weighs the rival less (0.3) v smart (0.6)', rules, [{ lam: 0.3 }, { lam: 0.6 }]);
  await row('  smart, weighs the rival more (1.0) v smart (0.6)', rules, [{ lam: 1.0 }, { lam: 0.6 }]);
  await row('  holds under $0M, up to 2 rounds v sells as ever', rules, [{ theta: 0, patience: 2 }, {}]);
  await row('  holds under $0M, up to 4 rounds v sells as ever', rules, [{ theta: 0, patience: 4 }, {}]);
  await row('  holds under +$50M, up to 2 rounds v sells as ever', rules, [{ theta: 50, patience: 2 }, {}]);
  await row('  holds under -$50M, up to 3 rounds v sells as ever', rules, [{ theta: -50, patience: 3 }, {}]); }
