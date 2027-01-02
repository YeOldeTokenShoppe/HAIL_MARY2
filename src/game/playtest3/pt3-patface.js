// pt3-patface.js — the pattern cards' drawn faces. Not a module: pt3-build.js sets this file into the table's script at /*__PATFACE__*/ (the end of
// the script, so everything it names is defined), as it does the engine. It uses the table's own byKey, FACES, DEFINE, COL_WORD, usd, cardImg, render and S.
// THE PATTERN CARDS' FACES, DRAWN (2026-12-21; Michelle, of the text cards with their diagram: "i want to make them look more artful so that they
// blend in with the other cards… let's try the in-code restyle first"). The five (and the seven of 2027-01-01) have no painted art and no printed face. Until they do, the table
// draws each a face in the set's own frame (RcanaCard3's: the gold border, the art window, the cost coin, the ON PLAY pill, the parchment rules,
// the enamel plate with the name in RL80 Blackletter and the set's seal) with a scene in the window: the pattern as faceted candles standing in a
// night sky over a far skyline of candles, the one that pays under a halo with its wick alight, as God Candle's is. It is a picture like any
// other face (FACES[key].face), so the hand, the binder, the bell and the enlarged card all show it; `drawn` marks it as the table's own, with
// no live card behind it. A stand-in: the day the five are painted and printed, their face3.webp is found by the build and these are not drawn.
const PAT_FACE = {
  bullflag: { flavor: 'The pole, the pause, the breakout.', sky: ['#1d1450', '#5a3596', '#e8975a'], hill: '#2b1c56', seed: 11 },
  bearflag: { flavor: 'A breather on the way down.', sky: ['#0c1428', '#2c2452', '#7c2c48'], hill: '#1a1638', seed: 23 },
  morningstar: { flavor: 'Darkest just before the open.', sky: ['#080f30', '#232c6a', '#f0b068'], hill: '#161a44', seed: 37, star: [491, 150] },
  eveningstar: { flavor: 'The last light is the brightest.', sky: ['#33154c', '#9a3858', '#f58c3e'], hill: '#2a1440', seed: 41, star: [491, 120] },
  doji: { flavor: 'Nobody blinked. Somebody will.', sky: ['#17153a', '#3a3870', '#9088be'], hill: '#1e1c44', seed: 53, moon: [800, 150] },
  // seven more (2027-01-01); their candles are PAT_SHAPE, in the table. lean: which way the far market goes
  soldiers: { flavor: 'Left, right, up. Left, right, up.', sky: ['#0d2440', '#1f5a6a', '#f2c879'], hill: '#123248', seed: 67, lean: -1 },
  crows: { flavor: 'They only land when something is dying.', sky: ['#120a1c', '#43203a', '#b5483a'], hill: '#1c0f26', seed: 71, lean: 1 },
  spinningtop: { flavor: 'Round and round. Nobody wins.', sky: ['#221046', '#6a3a8c', '#e7a0b8'], hill: '#2c1650', seed: 83, moon: [815, 140] },
  bullengulf: { flavor: 'Swallowed whole, horns first.', sky: ['#0b2430', '#206050', '#e8d07a'], hill: '#0f3034', seed: 97, lean: -1 },
  bearengulf: { flavor: 'Lunch was green.', sky: ['#1a0c20', '#5c2038', '#d86a4a'], hill: '#260f28', seed: 101, lean: 1 },
  hammer: { flavor: 'It hit the floor. The floor lost.', sky: ['#101c3c', '#3c4a86', '#f0a860'], hill: '#18224c', seed: 113, lean: 0 },
  shootingstar: { flavor: 'Make a wish. Make it quick.', sky: ['#0a0e2c', '#3a2468', '#d8689a'], hill: '#161440', seed: 127, lean: 0, star: [800, 105] },
}; // the flavor lines are DRAFTS: Michelle's to change
const PAT_HUE = { G: ['#35c56e', '#8dffb4', '#1b7a43'], R: ['#e0445c', '#ff97a4', '#8a1f37'], D: ['#d9cdf2', '#ffffff', '#8f84b4'] };
function patSceneSVG(c) { const P = c.pattern, F = PAT_FACE[c.key], W = 982, H = 854; let s = F.seed; const rnd = () => (s = (s * 16807) % 2147483647, (s & 0xffff) / 0xffff);
  const out = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${F.sky[0]}"/><stop offset=".55" stop-color="${F.sky[1]}"/><stop offset="1" stop-color="${F.sky[2]}"/></linearGradient><radialGradient id="glow"><stop offset="0" stop-color="#fff3b0" stop-opacity=".95"/><stop offset=".35" stop-color="#ffd84a" stop-opacity=".45"/><stop offset="1" stop-color="#ffd84a" stop-opacity="0"/></radialGradient><radialGradient id="soft"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#sky)"/>`];
  for (let i = 0; i < 70; i++) { const x = rnd() * W, y = rnd() * H * 0.55, r = 0.8 + rnd() * 1.8; out.push(`<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(1)}" fill="#fff" opacity="${(0.25 + rnd() * 0.6).toFixed(2)}"/>`); }
  if (F.moon) out.push(`<circle cx="${F.moon[0]}" cy="${F.moon[1]}" r="150" fill="url(#soft)"/><circle cx="${F.moon[0]}" cy="${F.moon[1]}" r="58" fill="#f1ecff"/><circle cx="${F.moon[0] - 22}" cy="${F.moon[1] - 10}" r="52" fill="${F.sky[0]}" opacity=".55"/>`);
  // faceted clouds, in bands: each a fan of triangles about a low centre, lit from the horizon
  for (let b = 0; b < 5; b++) { const cx = rnd() * W, cy = 110 + rnd() * 380, w = 170 + rnd() * 200, h = 22 + rnd() * 26, n = 7; const pts = []; for (let i = 0; i <= n; i++) pts.push([cx - w + (2 * w * i) / n, cy - (i % 2 ? h * (0.5 + rnd() * 0.6) : h * 0.1 * rnd()) * Math.sin((Math.PI * (i + 0.4)) / (n + 0.8))]);
    for (let i = 0; i < n; i++) out.push(`<polygon points="${pts[i][0].toFixed(0)},${pts[i][1].toFixed(0)} ${pts[i + 1][0].toFixed(0)},${pts[i + 1][1].toFixed(0)} ${(cx + (rnd() - 0.5) * w).toFixed(0)},${(cy + h * 0.55).toFixed(0)}" fill="${i % 2 ? F.sky[2] : '#ffffff'}" opacity="${(0.05 + rnd() * 0.08).toFixed(2)}"/>`); }
  // the far skyline: a ridge, and a market of small candles along it, rising for a bullish card and falling for a bearish one
  const lean = F.lean != null ? F.lean : P.want === 'G' ? -1 : P.want === 'R' ? 1 : 0, ridge = (x) => 640 + lean * (x - W / 2) * 0.09 + Math.sin(x / 70 + F.seed) * 14 + Math.sin(x / 23) * 5;
  let d = `M0 ${H}`; for (let x = 0; x <= W; x += 20) d += ` L${x} ${ridge(x).toFixed(0)}`; out.push(`<path d="${d} L${W} ${H} Z" fill="${F.hill}" opacity=".78"/>`);
  for (let x = 14; x < W; x += 26) { const up = lean ? rnd() < (lean < 0 ? 0.72 : 0.28) : rnd() < 0.5, h = 10 + rnd() * 30, y = ridge(x) - 6 - rnd() * 22, col = PAT_HUE[up ? 'G' : 'R'][2]; out.push(`<line x1="${x}" y1="${(y - h - 8).toFixed(0)}" x2="${x}" y2="${(y + 8).toFixed(0)}" stroke="${col}" stroke-width="2"/><rect x="${x - 6}" y="${(y - h).toFixed(0)}" width="12" height="${h.toFixed(0)}" fill="${col}"/>`); }
  let g = `M0 ${H}`; for (let x = 0; x <= W; x += 40) g += ` L${x} ${(736 + Math.sin(x / 110 + F.seed * 2) * 16 + ((x / 40) % 2 ? 9 : 0)).toFixed(0)}`; out.push(`<path d="${g} L${W} ${H} Z" fill="#0d0a1e" opacity=".9"/>`);
  if (F.star) out.push(`<circle cx="${F.star[0]}" cy="${F.star[1]}" r="90" fill="url(#soft)"/><path d="M${F.star[0]} ${F.star[1] - 46} L${F.star[0] + 9} ${F.star[1] - 9} L${F.star[0] + 46} ${F.star[1]} L${F.star[0] + 9} ${F.star[1] + 9} L${F.star[0]} ${F.star[1] + 46} L${F.star[0] - 9} ${F.star[1] + 9} L${F.star[0] - 46} ${F.star[1]} L${F.star[0] - 9} ${F.star[1] - 9} Z" fill="#fff8d8"/>`);
  // a candle as a faceted block: a lit face, a side in shade, a top that catches the light, and its wick through it
  const Y = (v) => 150 + v * 8.2, BW = 104;
  const prism = (x, top, bot, hi, lo, k, o = {}) => { const [mid, lit, dark] = PAT_HUE[k], w = o.w || BW, l = x - w / 2, dx = w * 0.3, dy = w * 0.17, t = Y(top), b = Math.max(Y(bot), Y(top) + 16); let q = '';
    if (o.pays) { const cy = (t + b) / 2 - 20, ry = (b - t) / 2 + (o.halo || 105); q += `<ellipse cx="${x + dx / 2}" cy="${cy}" rx="${ry * 1.5}" ry="${ry * 1.5}" fill="url(#glow)"/>`; for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2 + 0.2, r1 = ry * 0.9, r2 = ry * (1.25 + (i % 2) * 0.28); q += `<polygon points="${(x + dx / 2 + Math.cos(a - 0.045) * r1).toFixed(0)},${(cy + Math.sin(a - 0.045) * r1).toFixed(0)} ${(x + dx / 2 + Math.cos(a + 0.045) * r1).toFixed(0)},${(cy + Math.sin(a + 0.045) * r1).toFixed(0)} ${(x + dx / 2 + Math.cos(a) * r2).toFixed(0)},${(cy + Math.sin(a) * r2).toFixed(0)}" fill="#ffe27a" opacity=".5"/>`; }
      q += `<ellipse cx="${x + dx / 2}" cy="${cy}" rx="${ry * 0.86}" ry="${ry * 0.86}" fill="none" stroke="#ffd84a" stroke-width="9"/><ellipse cx="${x + dx / 2}" cy="${cy}" rx="${ry * 0.86}" ry="${ry * 0.86}" fill="none" stroke="#fff6c4" stroke-width="3"/>`; }
    q += `<line x1="${x + dx / 2}" y1="${Y(hi)}" x2="${x + dx / 2}" y2="${Y(lo)}" stroke="${o.pays ? '#ffe9a6' : k === 'D' ? lit : mid}" stroke-width="7" stroke-linecap="round"/>`;
    q += `<polygon points="${l},${t} ${l + w},${t} ${l + w},${b} ${l},${b}" fill="${mid}"/><polygon points="${l},${t} ${l + w},${t} ${l},${t + (b - t) * 0.62}" fill="${lit}" opacity=".3"/><polygon points="${l + w},${b} ${l},${b} ${l + w},${b - (b - t) * 0.5}" fill="${dark}" opacity=".32"/>`;
    q += `<polygon points="${l + w},${t} ${l + w + dx},${t - dy} ${l + w + dx},${b - dy} ${l + w},${b}" fill="${dark}"/><polygon points="${l},${t} ${l + dx},${t - dy} ${l + w + dx},${t - dy} ${l + w},${t}" fill="${lit}"/>`;
    if (o.pays) { const fx = x + dx / 2, fy = Y(hi); q += `<path d="M${fx} ${fy - 78} C${fx + 34} ${fy - 40} ${fx + 26} ${fy - 4} ${fx} ${fy + 2} C${fx - 26} ${fy - 4} ${fx - 30} ${fy - 34} ${fx - 8} ${fy - 50} C${fx - 6} ${fy - 60} ${fx - 2} ${fy - 70} ${fx} ${fy - 78} Z" fill="#ff9a2e"/><path d="M${fx} ${fy - 46} C${fx + 15} ${fy - 26} ${fx + 12} ${fy - 6} ${fx} ${fy - 2} C${fx - 12} ${fy - 6} ${fx - 12} ${fy - 24} ${fx} ${fy - 46} Z" fill="#fff2a8"/>`; }
    return `<g${o.faint ? ' opacity=".78"' : ''}>${q}</g>`; };
  const doji = (x, v, o = {}) => prism(x, v - 1, v + 1.2, v - 9, v + 9, 'D', o);
  const shape = PAT_SHAPE[c.key], SX = (v) => 45 + v * 8.4; // the small drawing's places, on the window
  if (shape) { const many = shape.sticks.filter((s) => s[6]).length > 1, two = shape.sticks.length < 3; if (shape.or) out.push(`<text x="${SX(shape.or[0])}" y="${Y(shape.or[1])}" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="40" fill="#f6e7b8">or</text>`);
    for (const [x, t, b, h, l, k, pays] of shape.sticks) out.push(prism(SX(x), t, b, h, l, k, { pays: !!pays, w: two ? 120 : 92, halo: many ? 40 : c.pattern.does && b - t > 20 ? 70 : 105 })); }
  else if (P.want === 'move') out.push(doji(215, 31), prism(560, 8, 25, 5, 29, 'G', { pays: true, w: 92, halo: 62 }), prism(800, 40, 57, 37, 61, 'R', { pays: true, w: 92, halo: 62 }));
  else { const up = P.want === 'G', flag = P.when === P.want, a = P.when, b = P.want;
    if (flag) out.push(...(up ? [prism(215, 34, 56, 30, 60, a), doji(491, 30, { faint: true }), prism(752, 12, 30, 8, 34, b, { pays: true })] : [prism(215, 8, 30, 4, 34, a), doji(491, 34, { faint: true }), prism(752, 32, 52, 28, 56, b, { pays: true })]));
    else out.push(...(up ? [prism(215, 8, 42, 4, 46, a), doji(491, 52, { faint: true }), prism(752, 16, 44, 12, 48, b, { pays: true })] : [prism(215, 22, 56, 18, 60, a), doji(491, 14, { faint: true }), prism(752, 22, 50, 18, 54, b, { pays: true })])); }
  out.push('</svg>'); return out.join(''); }
const patRule = (c) => { const P = c.pattern, w = COL_WORD, by = P.within === 1 ? 'the next Market Report' : 'two Market Reports';
  if (PAT_SHAPE[c.key]) return ['Bonus play', c.text.replace(/^Bonus play/, '').replace(/^,/, '') + '.']; // the seven of 2027-01-01 print their own line (designs.js)
  return P.want === 'move' ? ['Bonus play', ` on a doji: collect ${usd(c.pays)} if the next Market Report’s candle is green or red.`]
    : ['Bonus play', ` on a ${w[P.when]} candle: collect ${usd(c.pays)} if ${P.when === P.want ? 'another' : 'a'} ${w[P.want]} one turns within ${by}, before ${P.when === P.want ? 'a' : 'another'} ${w[P.stop]} one.`]; };
async function patFaceDraw(c, seal) { const K = 0.75, W = 1024, H = 1420, cv = document.createElement('canvas'); cv.width = W * K; cv.height = H * K; const x = cv.getContext('2d'); x.scale(K, K);
  const INK = '#1b1430', GILT = '#ffd84a', PARCH = '#f6e7b8', NAME = "'RL80 Blackletter','UnifrakturCook',Georgia,serif", CAPS = "'Bebas Neue',Anton,Impact,sans-serif", NUM = "Anton,'Bebas Neue',Impact,sans-serif", BODY = "Spectral,'Crimson Pro',Georgia,serif";
  const rr = (l, t, w, h, r) => { x.beginPath(); x.roundRect(l, t, w, h, r); };
  const metal = x.createLinearGradient(0, 0, W * 0.6, H); for (const [o, col] of [[0, '#9a6400'], [0.16, '#f2b705'], [0.32, '#fff4b8'], [0.5, '#ffd84a'], [0.66, '#b97a00'], [0.84, '#ffe58a'], [1, '#9a6400']]) metal.addColorStop(o, col);
  rr(0, 0, W, H, 46); x.fillStyle = metal; x.fill(); rr(9, 9, W - 18, H - 18, 38); x.fillStyle = INK; x.fill(); rr(17, 17, W - 34, H - 34, 31); x.strokeStyle = '#f2b705'; x.lineWidth = 3; x.stroke();
  // the window, and the scene in it
  const scene = await cardImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(patSceneSVG(c)));
  x.save(); rr(21, 21, 982, 856, [28, 28, 0, 0]); x.clip(); if (scene) x.drawImage(scene, 21, 21, 982, 854); else { x.fillStyle = PAT_FACE[c.key].sky[1]; x.fillRect(21, 21, 982, 856); } x.restore();
  // the small words under the candles: when it is played, the pause, what pays
  const plaque = (cx, t, gold) => { x.font = `400 30px ${CAPS}`; x.letterSpacing = '4px'; const w = x.measureText(t).width + 40; rr(cx - w / 2, 778, w, 46, 23); x.fillStyle = gold ? GILT : '#1b1430e6'; x.fill(); x.strokeStyle = gold ? '#fff4b8' : '#f2b70599'; x.lineWidth = 2; x.stroke(); x.fillStyle = gold ? INK : '#f6e7b8'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, cx + 2, 803); x.letterSpacing = '0px'; };
  const shape = PAT_SHAPE[c.key]; if (shape) for (const [px, t, gold] of shape.words) plaque(21 + 45 + px * 8.4, t, gold);
  else if (c.pattern.want === 'move') { plaque(252, 'NOW'); plaque(716, 'PAYS', true); x.beginPath(); x.arc(716, 432, 30, 0, 7); x.fillStyle = '#1b1430d9'; x.fill(); x.strokeStyle = '#f2b70599'; x.lineWidth = 2; x.stroke(); x.font = `italic 400 34px ${BODY}`; x.fillStyle = '#f6e7b8'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('or', 716, 428); }
  else { plaque(252, 'NOW'); plaque(528, 'MAY PAUSE'); plaque(789, 'PAYS', true); }
  // parchment, plate
  const pg = x.createLinearGradient(0, 877, 0, 1178); pg.addColorStop(0, '#f9edc6'); pg.addColorStop(1, '#efdca4'); x.fillStyle = pg; x.fillRect(21, 877, 982, 301);
  x.fillStyle = '#f2b705'; x.fillRect(21, 874, 982, 4); x.fillRect(21, 1176, 982, 4);
  // the cost, on its coin
  { const cx = 100, cy = 100, r = 88; const cg = x.createRadialGradient(cx - 28, cy - 30, 8, cx, cy, r); cg.addColorStop(0, '#fff4b8'); cg.addColorStop(0.55, '#ffd84a'); cg.addColorStop(1, '#b97a00'); x.beginPath(); x.arc(cx, cy, r + 8, 0, 7); x.fillStyle = INK; x.fill(); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = cg; x.fill(); x.beginPath(); x.arc(cx, cy, r - 13, 0, 7); x.strokeStyle = '#9a640099'; x.lineWidth = 3; x.stroke();
    x.font = `400 104px ${NUM}`; x.fillStyle = INK; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String((c.cost || 0) * 10), cx, cy + 6); }
  // ON PLAY
  { x.font = `400 40px ${CAPS}`; x.letterSpacing = '7px'; const w = 236; rr(512 - w / 2, 845, w, 62, 12); x.fillStyle = '#38477e'; x.fill(); x.strokeStyle = '#f2b705'; x.lineWidth = 4; x.stroke(); x.fillStyle = '#ffe9a6'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ON PLAY', 512 + 3, 878); x.letterSpacing = '0px'; }
  // the rule: its lead in bold, wrapped and centred, the size stepped down until it sits in three lines
  const [lead, rest] = patRule(c), words = [...lead.split(' ').map((w) => [w, true]), ...rest.trim().split(' ').map((w) => [w, false])]; let size = 44, lines;
  const fontOf = (b) => `${b ? 600 : 400} ${size}px ${BODY}`, wOf = (w, b) => { x.font = fontOf(b); return x.measureText(w).width; };
  for (; size > 30; size -= 2) { lines = [[]]; let run = 0; const sp = size * 0.27; for (const [w, b] of words) { const ww = wOf(w, b); if (run && run + sp + ww > 860) { lines.push([]); run = 0; } lines[lines.length - 1].push([w, b, ww]); run += (run ? sp : 0) + ww; } if (lines.length <= 3) break; }
  { const lh = size * 1.3, top = 1000 - ((lines.length - 1) * lh) / 2, sp = size * 0.27; x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillStyle = '#2a1c12';
    lines.forEach((ln, i) => { const tw = ln.reduce((s, w) => s + w[2], 0) + sp * (ln.length - 1); let px = 512 - tw / 2; for (const [w, b, ww] of ln) { x.font = fontOf(b); x.fillText(w, px, top + i * lh); px += ww + sp; } });
    const dy = top + (lines.length - 1) * lh + lh * 0.78; x.strokeStyle = '#b9892f'; x.lineWidth = 2; x.beginPath(); x.moveTo(382, dy); x.lineTo(492, dy); x.moveTo(532, dy); x.lineTo(642, dy); x.stroke(); x.save(); x.translate(512, dy); x.rotate(Math.PI / 4); x.fillStyle = '#38477e'; x.fillRect(-6, -6, 12, 12); x.restore();
    x.font = `italic 400 31px ${BODY}`; x.fillStyle = '#3a2a1c'; x.textAlign = 'center'; x.fillText(PAT_FACE[c.key].flavor, 512, dy + 40); }
  // the plate: the class, the name, what the name means, the seal and the collector line
  x.font = `400 27px ${CAPS}`; x.letterSpacing = '9px'; x.fillStyle = '#d9a52c'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('OPPORTUNITY', 512 - 60 + 4, 1222); x.letterSpacing = '0px';
  { let ns = 104; x.font = `700 ${ns}px ${NAME}`; while (x.measureText(c.name).width > 640 && ns > 60) { ns -= 4; x.font = `700 ${ns}px ${NAME}`; } const ny = 1296;
    x.fillStyle = '#5a3a00'; x.fillText(c.name, 512 - 60 + 4, ny + 5); const ng = x.createLinearGradient(0, ny - ns / 2, 0, ny + ns / 2); ng.addColorStop(0, '#fff4b8'); ng.addColorStop(0.45, '#ffd84a'); ng.addColorStop(1, '#f2b705'); x.fillStyle = ng; x.fillText(c.name, 512 - 60, ny); }
  { const gloss = DEFINE[c.key] || ''; let gs = 25; x.font = `italic 400 ${gs}px ${BODY}`; while (x.measureText(gloss).width > 690 && gs > 15) { gs -= 1; x.font = `italic 400 ${gs}px ${BODY}`; } x.fillStyle = '#e9d9a0'; x.fillText(gloss, 512 - 60, 1362); }
  if (seal) x.drawImage(seal, 868, 1196, 112, 112 * (seal.height / seal.width)); else { x.beginPath(); x.arc(924, 1254, 50, 0, 7); x.fillStyle = metal; x.fill(); }
  x.font = `400 22px ${CAPS}`; x.letterSpacing = '2px'; x.fillStyle = '#d9a52c'; x.fillText(`MXM: ${FACES[c.key] && FACES[c.key].number != null ? FACES[c.key].number : ''}`, 926, 1338); x.font = `400 15px ${CAPS}`; x.fillText('© 2027 RL80', 926, 1364); x.letterSpacing = '0px';
  return new Promise((res) => { try { cv.toBlob((b) => res(b ? URL.createObjectURL(b) : null), 'image/webp', 0.92); } catch { res(null); } }); }
async function patFaces() { try { const keys = Object.keys(PAT_FACE).filter((k) => byKey[k] && byKey[k].pattern && !(FACES[k] && FACES[k].face)); if (!keys.length || !document.createElement('canvas').getContext('2d').roundRect) return;
    const font = (fam, url, w) => { const f = new FontFace(fam, `url(${url})`, { weight: String(w) }); return f.load().then((g) => document.fonts.add(g)).catch(() => {}); };
    await Promise.all([font('RL80 Blackletter', '/fonts/RL80Blackletter-Bold.ttf', 700), font('Bebas Neue', '/fonts/BebasNeue-Regular.ttf', 400), font('Anton', '/fonts/Anton-Regular.ttf', 400), ...[`400 40px Spectral`, `600 40px Spectral`, `italic 400 30px Spectral`].map((f) => document.fonts.load(f).catch(() => {}))]);
    const seal = await cardImg('/TCG/frames/rcana-frame3-seal.webp');
    for (const k of keys) { const c = byKey[k], n = (typeof PAT_NUMBER !== 'undefined' && PAT_NUMBER[k]) || null; FACES[k] = { id: k, name: c.name, gloss: null, number: n, face: null, frame: 3, metal: null, art: null, drawn: true }; const url = await patFaceDraw(c, seal); if (url) FACES[k].face = url; else delete FACES[k]; }
    try { const gal = $('gallery'); if (gal) { gal.replaceChildren(); buildGallery(); } } catch {} // "All cards in Mater ex Machina" was built before these were drawn (2026-12-21)
    if (typeof S !== 'undefined' && S && S.g) render();
  } catch (e) { console.warn('pattern faces not drawn', e); } }
const PAT_NUMBER = { bullflag: 93, bearflag: 94, morningstar: 95, eveningstar: 96, doji: 97, soldiers: 98, crows: 99, spinningtop: 100, bullengulf: 101, bearengulf: 102, hammer: 103, shootingstar: 104 }; // set/numbers.js
patFaces();
