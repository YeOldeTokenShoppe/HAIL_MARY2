import * as m from './pt3-sim.js';
const cats = (g,p)=>[...new Set(g.legalActions(p).map(a=>g.catOf(a)))].join(',');
for (const plan of [['pull','main','buy'],['main','pull','buy'],['main','buy','pull'],['buy','main','pull']]) {
  let report=[];
  class Scripted extends m.GreedyBot { constructor(){super(); this.step=0;} async main(g,p){ if (p.idx!==0) return super.main(g,p); if (g.turnNo!==3) return super.main(g,p);
      const want=plan[this.step]; const L=g.legalActions(p);
      report.push(`step${this.step} n-left? legal=[${cats(g,p)}] extra=${p.extraActions||0} free=${g.freeNow}`);
      let a = want==='pull' ? L.find(x=>x.t==='pull') : L.find(x=>g.catOf(x)===want);
      if (!a) a = L.find(x=>x.t!=='pass' && x.t!=='pull') || {t:'pass'};
      if (want==='pull' && a.t==='pull') { const R=g.roll.bind(g); const k=g.rules.slot.table.indexOf('pick')+1; g.roll=()=>{g.roll=R; return k}; a={...a, pick:'energy'}; }
      this.step++; report.push(`  -> ${a.t} ${g.catOf(a)}`); return a; } }
  const players=[{name:'A',recipe:'shuffle',starter:m.ROSTER.shuffle[3],policy:new Scripted()},{name:'B',recipe:'shuffle',starter:m.ROSTER.house,policy:new m.GreedyBot()}];
  const g=new m.Game({players,seed:5}); await g.run();
  console.log(plan.join('>')); console.log(report.slice(0,12).join('\n'));
}
