// THE PICTURES ON THE EVIDENCE SCREENS (Michelle, Dec 28, 2026: "wherever we can use infographics, let's add them").
//
// Every row of a finding is a label and a value. This reads the value and draws the picture that fits it:
//
//   22 OF 60, 2 IN 10      that many icons, some of them filled in
//   18 / 15, 6 A DAY       that many icons, the same size in every row
//   $4 MILLION / $600,000  bars on one scale
//   47%, 70% OF ...        part of a whole
//   UP 22%, DOWN 6%        an arrow either side of a line, on one scale
//   11 DAYS, 14 MONTHS     so much of a year
//   ENDS IN MARCH          the year, with that month filled in
//   YES, NO                a box, ticked or empty
//   NOT STATED             an empty, hatched space
//   anything else          the words, picked out with a marker
//
// TWO RULES. Nothing is drawn that the row doesn't say. And nothing is graded: a good number and a bad one get the
// same color, because what a finding means is the player's to decide.

const GOLD = "#ffd23a", MARKER = "#c4921a", // Darker: the monitors glow, and it washes out dark words on bright gold.
   DIM = "rgba(47,214,214,0.42)", FAINT = "rgba(47,214,214,0.12)", WHITE = "#eafff9";
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const FULL = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"];
const num = (text) => parseFloat(text.replace(/,/g, ""));

/** What one value is, before looking at the others. */
export function readValue(value) {
  const v = String(value).toUpperCase().trim();
  let m;
  if (/^NOT (STATED|RECORDED)$/.test(v)) return { kind: "missing" };
  if (v === "YES" || v === "NO") return { kind: "box", on: v === "YES" };
  if ((m = /^([\d.]+) (?:OF|IN) (\d+)$/.exec(v)) && num(m[2]) <= 100) return { kind: "part", n: num(m[1]), of: num(m[2]) };
  if ((m = /^(UP|DOWN) ([\d.]+)%$/.exec(v))) return { kind: "change", n: num(m[2]) * (m[1] === "UP" ? 1 : -1) };
  if ((m = /^([\d.]+)%(?: OF .+)?$/.exec(v)) && num(m[1]) <= 100) return { kind: "share", n: num(m[1]) / 100 };
  if ((m = /^\$([\d.,]+)( MILLION|M|K)?$/.exec(v))) return { kind: "amount", unit: "$", n: num(m[1]) * ({ " MILLION": 1e6, M: 1e6, K: 1e3 }[m[2]] ?? 1) };
  if ((m = /^([\d.]+) (DAY|MONTH)S?(?:, (?:PAID|UNPAID))?$/.exec(v))) return { kind: "time", months: num(m[1]) / (m[2] === "DAY" ? 30.4 : 1) };
  if ((m = /^([\d,]+)( A DAY)?$/.exec(v))) return { kind: "amount", unit: m[2] ?? "count", n: num(m[1]) };
  const month = FULL.findIndex((name) => v === name || new RegExp(`^(ENDS IN|SINCE|DUE IN) ${name}$`).test(v));
  if (month >= 0) return { kind: "month", month };
  return { kind: "words" };
}

/** The whole finding: amounts only become bars or icons when there is something to compare them with. */
export function readRows(rows) {
  // "Clause 4" is a name, not four of something.
  const read = rows.map(([label, value]) => (/^(clause|page|section)$/i.test(label) ? { kind: "words" } : readValue(value)));
  for (const row of read) {
    if (row.kind === "amount") {
      const peers = read.filter((r) => r.unit === row.unit);
      row.max = Math.max(...peers.map((r) => r.n));
      const countable = row.unit !== "$" && row.max <= 150 && Number.isInteger(row.n);
      row.as = row.n === 0 ? "words" : countable ? "icons" : peers.length > 1 ? "bar" : "words";
    }
    if (row.kind === "change") row.max = Math.max(...read.filter((r) => r.kind === "change").map((r) => Math.abs(r.n)));
  }
  return read.map((row) => (row.as === "words" ? { kind: "words" } : row));
}

/* ---- icons: each fills a box `s` wide and high ---- */
const ICONS = {
  shop(c, s) {
    c.moveTo(0, s * .42); c.lineTo(s * .5, s * .06); c.lineTo(s, s * .42); c.lineTo(s * .88, s * .42);
    c.lineTo(s * .88, s * .94); c.lineTo(s * .12, s * .94); c.lineTo(s * .12, s * .42); c.closePath();
  },
  person(c, s) {
    c.arc(s * .5, s * .26, s * .19, 0, 7); c.closePath();
    c.moveTo(s * .14, s * .95); c.quadraticCurveTo(s * .14, s * .52, s * .5, s * .52);
    c.quadraticCurveTo(s * .86, s * .52, s * .86, s * .95); c.closePath();
  },
  table(c, s) {
    c.moveTo(s * .04, s * .3); c.lineTo(s * .96, s * .3); c.lineTo(s * .96, s * .45); c.lineTo(s * .57, s * .45);
    c.lineTo(s * .57, s * .8); c.lineTo(s * .78, s * .94); c.lineTo(s * .22, s * .94); c.lineTo(s * .43, s * .8);
    c.lineTo(s * .43, s * .45); c.lineTo(s * .04, s * .45); c.closePath();
  },
  dog(c, s) {
    c.ellipse(s * .5, s * .68, s * .24, s * .2, 0, 0, 7); c.closePath();
    for (const [x, y] of [[.17, .44], [.38, .22], [.62, .22], [.83, .44]]) { c.moveTo(s * (x + .1), s * y); c.arc(s * x, s * y, s * .1, 0, 7); }
  },
  star(c, s) {
    for (let i = 0; i < 10; i++) {
      const r = s * (i % 2 ? .21 : .5), a = -Math.PI / 2 + i * Math.PI / 5;
      c[i ? "lineTo" : "moveTo"](s * .5 + r * Math.cos(a), s * .53 + r * Math.sin(a));
    }
    c.closePath();
  },
  block(c, s) { c.rect(s * .1, s * .1, s * .8, s * .8); },
};

function icon(ctx, name, x, y, s, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  (ICONS[name] ?? ICONS.block)(ctx, s);
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = DIM;
  ctx.stroke();
  if (filled > 0) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = GOLD;
    ctx.fillRect(0, 0, s * Math.min(1, filled), s);
    ctx.restore();
  }
  ctx.restore();
}

/** How big `count` icons can be in this space, and how many go in a line. */
export function fit(count, w, h) {
  let best = { size: 0 };
  for (let lines = 1; lines <= 8; lines++) {
    const across = Math.ceil(count / lines), size = Math.min(w / across, h / lines, 46);
    if (size > best.size) best = { size, across };
  }
  return best;
}

function marker(ctx, text, x, y, w, h, t) {
  const tall = Math.min(h, 38);
  let size = Math.round(tall * .62);
  do { ctx.font = `bold ${size}px 'Courier New', monospace`; } while (ctx.measureText(text).width > w - 20 && --size > 10);
  const wide = ctx.measureText(text).width + 20;
  ctx.fillStyle = WHITE;
  ctx.fillText(text, x + 10, y + tall / 2 + size * .3);
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, wide * t, tall); ctx.clip();
  ctx.fillStyle = MARKER; ctx.fillRect(x, y, wide, tall);
  ctx.fillStyle = "#0d0900"; ctx.fillText(text, x + 10, y + tall / 2 + size * .3);
  ctx.restore();
  // The rest of the page it was marked on.
  ctx.fillStyle = FAINT;
  if (wide + 14 < w) for (const at of [.28, .68]) ctx.fillRect(x + wide + 14, y + tall * at, w - wide - 14, 2);
}

/** Does the picture print the value itself? Then the row doesn't need it as well. */
export const saysItself = (row) => row.kind === "words" || row.kind === "missing" || row.kind === "box";

/**
 * One row's picture, inside x, y, w, h. `t` runs from 0 to 1 as it draws itself in.
 * @param size  the biggest an icon may be, so that every row on a screen counts in the same size.
 * @param gap  for "how far apart": 0 is next door, 1 is as far as the screen goes. Only the first row uses it.
 */
export function drawPicture(ctx, row, value, { x, y, w, h, t = 1, name = "block", gap = null, size: most = 99 }) {
  const text = String(value).toUpperCase();
  if (gap !== null) {
    const s = Math.min(h, 46), apart = (w - s * 2) * gap;
    icon(ctx, "shop", x, y, s, 1);
    icon(ctx, "shop", x + s + apart * t, y, s, 1);
    ctx.fillStyle = DIM;
    for (let at = x + s + 5; at < x + s + apart * t - 4; at += 9) ctx.fillRect(at, y + s * .9, 5, 2);
    return;
  }
  if (row.kind === "part" || row.as === "icons") {
    const of = row.of ?? row.max, whole = row.kind === "part";
    const glyph = whole && of === 5 && !Number.isInteger(row.n) ? "star" : name;
    const own = fit(of, w, h), size = Math.min(own.size, most), shown = row.n * t;
    const across = size < own.size ? Math.max(own.across, Math.floor(w / size)) : own.across;
    for (let i = 0; i < (whole ? of : Math.ceil(shown)); i++)
      icon(ctx, glyph, x + (i % across) * size + 1, y + Math.floor(i / across) * size, size - 3, Math.max(0, shown - i));
    return;
  }
  const tall = Math.min(h - 2, 40);
  if (row.kind === "share" || row.as === "bar") {
    const part = row.kind === "share" ? row.n : row.n / row.max;
    ctx.fillStyle = GOLD;
    ctx.fillRect(x, y, w * part * t, tall);
    // Only a share has a whole to be part of. An amount is just as long as it is.
    if (row.kind === "share") { ctx.strokeStyle = DIM; ctx.lineWidth = 1.2; ctx.strokeRect(x + .5, y + .5, w - 1, tall - 1); }
    return;
  }
  if (row.kind === "change") {
    const mid = x + w / 2, long = (w / 2 - 4) * (row.n / row.max) * t, way = Math.sign(row.n), tip = Math.min(14, Math.abs(long));
    ctx.fillStyle = GOLD;
    ctx.fillRect(Math.min(mid, mid + long - way * tip), y + tall * .25, Math.abs(long) - tip, tall * .5);
    ctx.beginPath();
    ctx.moveTo(mid + long - way * tip, y); ctx.lineTo(mid + long, y + tall / 2); ctx.lineTo(mid + long - way * tip, y + tall); ctx.fill();
    ctx.fillStyle = DIM; ctx.fillRect(mid - 1, y - 2, 2, tall + 4);
    return;
  }
  if (row.kind === "time" || row.kind === "month") {
    const cells = row.kind === "month" ? 12 : Math.max(12, Math.ceil(row.months)), wide = w / cells;
    ctx.font = `${tall > 30 ? 12 : 10}px 'Courier New', monospace`;
    for (let i = 0; i < cells; i++) {
      const full = row.kind === "month" ? (i === row.month ? t : 0) : Math.max(0, Math.min(1, row.months * t - i));
      ctx.strokeStyle = DIM; ctx.lineWidth = 1.2; ctx.strokeRect(x + i * wide + 1.5, y + .5, wide - 4, tall - 1);
      ctx.fillStyle = MARKER; ctx.fillRect(x + i * wide + 1.5, y, (wide - 4) * full, tall);
      const letter = row.kind === "month" ? MONTHS[i] : String(i + 1);
      ctx.fillStyle = full > .6 ? "#1a1300" : "rgba(234,255,249,0.6)";
      ctx.fillText(letter, x + i * wide + (wide - ctx.measureText(letter).width) / 2, y + tall / 2 + 4);
    }
    return;
  }
  if (row.kind === "box") {
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, tall - 2, tall - 2);
    if (row.on) {
      ctx.save(); ctx.beginPath(); ctx.rect(x, y, tall * t, tall); ctx.clip();
      ctx.lineWidth = 4; ctx.beginPath();
      ctx.moveTo(x + tall * .24, y + tall * .52); ctx.lineTo(x + tall * .43, y + tall * .72); ctx.lineTo(x + tall * .78, y + tall * .26); ctx.stroke();
      ctx.restore();
    }
    ctx.font = `bold ${Math.round(tall * .62)}px 'Courier New', monospace`; ctx.fillStyle = WHITE; ctx.fillText(text, x + tall + 12, y + tall * .7);
    return;
  }
  if (row.kind === "missing") {
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, tall); ctx.clip();
    ctx.strokeStyle = FAINT; ctx.lineWidth = 3;
    for (let at = -tall; at < w; at += 12) { ctx.beginPath(); ctx.moveTo(x + at, y + tall); ctx.lineTo(x + at + tall, y); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = DIM; ctx.lineWidth = 1.2; ctx.setLineDash([6, 5]); ctx.strokeRect(x + .5, y + .5, w - 1, tall - 1); ctx.setLineDash([]);
    ctx.font = "bold 16px 'Courier New', monospace";
    const wide = ctx.measureText(text).width;
    ctx.fillStyle = "#02100e"; ctx.fillRect(x + (w - wide) / 2 - 8, y + 2, wide + 16, tall - 4);
    ctx.fillStyle = WHITE; ctx.fillText(text, x + (w - wide) / 2, y + tall / 2 + 5);
    return;
  }
  marker(ctx, text, x, y, w, h, t);
}
