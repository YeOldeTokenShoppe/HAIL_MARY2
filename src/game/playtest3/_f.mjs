import { Game, GreedyBot, RULES } from './pt3-sim.js'; import fs from 'fs';
const g = new Game({ players: [0,1].map(j => ({ name: 'AB'[j], recipe: ['degen','devotion'][j], starter: null, policy: new GreedyBot() })), seed: 1, rules: RULES });
const keys = g.fates.map(c => c.key); const h = fs.readFileSync('./pt3-table.html','utf8');
console.log(keys.length, keys.map(k => { const m = h.match(new RegExp('[\\s{,"]' + k + '"?:\\s*\\{[^}]*?/TCG/rcana/([^/]+)/')); return m ? m[1] : k + '?'; }).join(' '));
