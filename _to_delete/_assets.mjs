import * as m from './pt3-sim.js';
{ const RECIPES=m.RECIPES, byKey=m.byKey; const set = (r, k, n) => { const L = RECIPES[r]; const i = L.findIndex(([x]) => x === k); if (i >= 0) { if (n) L[i] = [k, n]; else L.splice(i, 1); } else if (n) L.push([k, n]); };
if (process.env.V) { set('devotion','tech',1); set('devotion','cava',1); set('degen','tech',1); set('degen','bluechip',1); for (const k of ['jardin','realestate']) set('devotion',k,1); for (const k of ['cava','rideordie',process.env.V==='v4'?'index':'plata']) set('degen',k,1); }
if (process.env.T==='1') { byKey.index.income = 1; byKey.realestate.cost = 5; byKey.goldbar.cost = 3; } }
const N=+process.env.N||1500, MODE=process.env.MODE||'shuffle';
const S={}; const st=(k)=>S[k]||(S[k]={offered:0,picked:0,bought:0,cost:0,sold:0,got:0,held:0});
class Spy extends m.GreedyBot { async main(g,p){ const L=g.legalActions(p); const buys=[...new Set(L.filter(a=>a.t==='play'&&a.c.type==='asset').map(a=>a.c.key))]; const a=await super.main(g,p); if(buys.length){ for(const k of buys) st(k).offered++; if(a&&a.t==='play'&&a.c.type==='asset') st(a.c.key).picked++; } return a; } }
for (let i=0;i<N;i++){
  const players = MODE==='shuffle' ? [{name:'A',recipe:'shuffle',starter:m.ROSTER.shuffle[i%8],policy:new Spy()},{name:'B',recipe:'shuffle',starter:m.ROSTER.house,policy:new Spy()}]
   : [{name:'A',recipe:'devotion',policy:new Spy()},{name:'B',recipe:'degen',policy:new Spy()}];
  const g=new m.Game({players,seed:5000+i}); const act=g.act.bind(g);
  g.act=async(p,a)=>{ const c0=p.cash; const k=a&&(a.c||a.a)&&(a.c||a.a).key; const r=await act(p,a); if(a&&a.t==='play'&&a.c.type==='asset'&&r!==false){ st(k).bought++; st(k).cost+=c0-p.cash; } if(a&&a.t==='sell'&&r){ st(k).sold++; st(k).got+=p.cash-c0; } return r; };
  await g.run();
}
const rows=Object.entries(S).map(([k,v])=>({k,name:m.byKey[k]?.name||k,risk:m.byKey[k]?.risk||'',pickRate:v.offered?v.picked/v.offered:0,buysPerGame:v.bought/N,avgCost:v.bought?v.cost/v.bought:0,avgSale:v.sold?v.got/v.sold:0,sellRate:v.bought?v.sold/v.bought:0}));
rows.sort((a,b)=>b.buysPerGame-a.buysPerGame);
console.log(`MODE ${MODE}, ${N} games (both seats bots)`);
console.log('asset'.padEnd(18),'risk'.padEnd(12),'pick% when buyable','buys/game','avg cost','avg sale','sold%');
for (const r of rows) console.log(r.name.padEnd(18), r.risk.padEnd(12), (100*r.pickRate).toFixed(0).padStart(6)+'%', r.buysPerGame.toFixed(2).padStart(12), ('$'+r.avgCost.toFixed(0)+'M').padStart(10), ('$'+r.avgSale.toFixed(0)+'M').padStart(9), (100*r.sellRate).toFixed(0).padStart(6)+'%');
