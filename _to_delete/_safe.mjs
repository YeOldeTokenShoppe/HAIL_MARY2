import { RULES, byKey } from './pt3-sim.js'; if (process.env.SF) RULES.safeFloor = +process.env.SF; if (process.env.INC) for (const k of Object.keys(byKey)) if (byKey[k].risk === 'safe' && !byKey[k].income) byKey[k].income = +process.env.INC;
const part = process.argv.includes('styles') ? 'styles' : null; await import(part ? './pt3-trial-replay.mjs' : './pt3-trial-assets.mjs');
