export const SCREEN_ART = [
  { title: 'The Mission', background: '#10101f', accent: '#d4b575' },
  { title: 'After hours', background: '#190d28', accent: '#d1a0ff' },
  { title: 'Signals in orbit', background: '#17221f', accent: '#e3c182' },
  { title: 'Stay on frequency', background: '#08242b', accent: '#85e0df' },
  { title: 'The collection', background: '#27203d', accent: '#d7c8f0' },
  { title: 'Make yourself at home', background: '#e2d5b9', accent: '#342b43' },
];

export function paintScreen(canvas, index) {
  canvas.width = 768;
  canvas.height = 432;
  const ctx = canvas.getContext('2d');
  const art = SCREEN_ART[index];
  const W = canvas.width, H = canvas.height;
  ctx.fillStyle = art.background; ctx.fillRect(0, 0, W, H);
  const text = (content, x, y, size, color = art.accent, family = 'Georgia, serif', weight = 'normal') => {
    ctx.fillStyle = color; ctx.font = `${weight} ${size}px ${family}`; ctx.fillText(content, x, y);
  };
  const line = (x1, y1, x2, y2, color, width = 1) => {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  };
  const ring = (x,y,r,color,width=1) => {ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke();};
  const glow = (x,y,r,color) => {const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);};
  const caption = (content,x=38,y=392,color=art.accent) => text(content,x,y,17,color,'Arial, sans-serif');

  if (index === 0) {
    glow(570,180,260,'#6752a059');
    for(let i=0;i<65;i++) {const x=(i*137.508)%W,y=(i*i*17.71)%H;ctx.fillStyle=i%3?'#d6c5ed66':'#f2e2b1';ctx.fillRect(x,y,i%3?1:2,i%3?1:2);}
    ring(570,198,117,'#d4b575',2);ring(570,198,128,'#d4b57544');
    ctx.save();ctx.translate(570,198);ctx.rotate(-0.4);ctx.scale(1,0.4);ring(0,0,161,'#d4b57599',2);ctx.restore();
    line(570,100,570,296,'#f1d9a9',2);line(526,162,614,162,'#f1d9a9',2);
    text('RL80',38,61,24);text('The',38,168,51,'#f4ebd7');text('Mission',34,245,76,'#f4ebd7');
    caption('Sound · art · connection');
  } else if (index === 1) {
    glow(562,204,240,'#7c24bf66');
    ctx.fillStyle='#090713';ctx.beginPath();ctx.arc(560,207,160,0,Math.PI*2);ctx.fill();
    for(let r=60;r<160;r+=8)ring(560,207,r,`rgba(189,133,255,${r%3?'.18':'.38'})`);
    const gradient=ctx.createLinearGradient(510,160,615,255);gradient.addColorStop(0,'#d6b5ff');gradient.addColorStop(1,'#7118b4');ctx.fillStyle=gradient;ctx.beginPath();ctx.arc(560,207,53,0,Math.PI*2);ctx.fill();
    ring(560,207,6,'#0c0818',7);line(725,71,665,219,'#d0c7de',8);line(665,219,640,231,'#f4e6ff',10);
    text('DJ sessions',38,62,22);text('After',36,177,70,'#f2e5ff');text('hours',36,254,70,'#f2e5ff');
    caption('A place to lose track of time.');
  } else if (index === 2) {
    glow(390,204,260,'#a58b3e28');
    ctx.save();ctx.translate(395,202);
    for(let i=0;i<5;i++){ctx.save();ctx.rotate(i*Math.PI/5);ctx.scale(1,.35);ring(0,0,145,'#e3c18288',1.5);ctx.restore();}
    ctx.fillStyle='#f2ddb0';ctx.beginPath();ctx.arc(0,0,18,0,Math.PI*2);ctx.fill();
    [[130,-51],[-110,82],[64,121]].forEach(([x,y])=>{glow(x,y,18,'#e2c99366');ctx.fillStyle='#ead09b';ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.fill();});ctx.restore();
    text('Signals in orbit',38,62,34,'#f0e6cc');caption('Different paths. Shared gravity.');
    text('RL80',645,392,21);
  } else if (index === 3) {
    glow(450,215,280,'#0a9ba133');
    for(let i=0;i<68;i++){const x=39+i*10.3;const amp=12+83*Math.pow(Math.sin(i*.19),2)*(.45+.55*Math.pow(Math.cos(i*.47),2));const gradient=ctx.createLinearGradient(0,210-amp,0,210+amp);gradient.addColorStop(0,'#f0dbad');gradient.addColorStop(.45,'#8de2dd');gradient.addColorStop(1,'#30948e');line(x,210-amp,x,210+amp,gradient,4);}
    text('Stay on frequency',38,66,40,'#e0f4e8');caption('Find your rhythm in the room.');
  } else if (index === 4) {
    glow(560,200,230,'#927ebd55');
    ctx.fillStyle='#1b1730';ctx.beginPath();ctx.roundRect(430,66,249,285,[120,120,0,0]);ctx.fill();
    // An abstract sculptural profile, built from planes like the room's statues.
    const polygon=(points,color)=>{ctx.fillStyle=color;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();};
    polygon([[507,113],[564,91],[603,117],[604,155],[622,170],[600,183],[591,218],[557,229],[553,259],[606,277],[622,316],[464,316],[480,275],[528,257],[531,224],[502,193],[493,150]],'#d8d3de');
    polygon([[564,91],[603,117],[604,155],[622,170],[600,183],[591,218],[557,229],[542,190],[564,159]],'#ada4bf');
    polygon([[480,275],[528,257],[553,259],[542,289],[580,316],[464,316]],'#bcb2cc');
    line(577,148,595,150,'#70617f',3);line(597,189,582,192,'#867594',2);
    ctx.fillStyle='#897b9d';ctx.fillRect(460,317,165,14);ctx.fillStyle='#b5a5c4';ctx.fillRect(478,331,130,22);
    text('The',38,160,52,'#f0e7f6');text('collection',35,220,52,'#f0e7f6');caption('Take a closer look.');
  } else {
    for(let i=0;i<8;i++)ring(649,208,58+i*23,`rgba(89,66,103,${.2-i*.018})`,1.5);
    text('RL80 / Welcome',38,63,23);text('Make yourself',35,167,58);text('at home.',35,238,70);
    line(39,284,397,284,'#6e5b7d66');caption('Explore the gallery. Meet the DJ.');
  }
  // A barely visible display texture, painted once rather than per frame.
  ctx.fillStyle=index===5?'#21172d06':'#00000013';
  for(let y=0;y<H;y+=4)ctx.fillRect(0,y,W,1);
  return canvas;
}
