import { RECIPES } from './pt3-sim.js';
const V = process.env.V || 'base';
const set = (r, k, n) => { const L = RECIPES[r]; const i = L.findIndex(([x]) => x === k); if (i >= 0) { if (n) L[i] = [k, n]; else L.splice(i, 1); } else if (n) L.push([k, n]); };
set('devotion','tech',1); set('devotion','cava',1); set('degen','tech',1); set('degen','bluechip',1);
const adds = { v2: [['devotion',['jardin','realestate']],['degen',['cava','rideordie','plata']]],
               v3: [['devotion',['jardin','fineart']],['degen',['cava','rideordie','grail']]],
               v4: [['devotion',['jardin','realestate']],['degen',['cava','rideordie','index']]] }[V];
for (const [r, ks] of adds) for (const k of ks) set(r, k, 1);
await import('./pt3-trial-assets.mjs');
