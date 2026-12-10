// THE TEST RIG for the Playtest 3 table (2026-12-03). Not part of the game: nothing loads this file.
// It plays the built table inside an iframe WITH STORAGE WRITES BLOCKED, so a test game cannot add cards or awards to Michelle's
// binder (localStorage rl80.tcg.binder.v1) or change her sound setting. Reads still work, so her binder shows as it is.
//
// How to use it, in a browser on the dev machine (npm run dev):
//   1. open a tab on a plain file of the same origin:  http://localhost:3000/TCG/rcana/cardBack.webp
//   2. run this whole file in that tab (paste it in the console, or send it through a browser tool)
//   3. await __rig(1440, 860)            the desktop table        ·  await __rig(375, 623)   an iPhone 13 mini
//      await __start('devotion', 'monje') deck and Trader key; deals and stops (decks: devotion, degen, shuffle). A third argument
//                                         is how BOT's turn is shown: 'read', 'step' or 'quick' (the default here); __fast() first
//                                         makes the timed notices go by in a blink. In the General shuffle the die gives you
//                                         your Trader (BOT is The Octobot): __start('shuffle', null, 'quick', 1234) deals seed 1234,
//                                         and the same seed gives the same Trader (__state().me.roll is the die's face)
//      await __playOn(3, 30000)           plays up to 3 rounds or 30 s, the bots' policy choosing for YOU; returns __state()
//      await __playOn(3, 30000, true)     the same, but YOUR coins are left alone, to try the vending machine by hand (#vendChip,
//                                         then .vd[data-pick=coffee|liquid80|energy] in #overlayHost, then .vend-leave)
//      __realErrs()                       console errors seen in the table (should be [])
//   Keep one call under about 40 seconds: a browser tool gives up on a script that runs longer.
//   W().__T is the table's own scope, for looking: S (the game: S.g, S.me), byKey, RULES, FACES, ROSTER, RECIPES, BINDER_SET, AWARDS,
//   acts(), resolveMain(action), fxText(card), handPlayReason(card), render().  To try a card: S.me.hand.push({ ...byKey.key }); render().
//   Since 2026-12-04 also: ATTRS, DRINK_NAMES, COACH, coachDrink(g, p), coachLabel(g, p, action), seenOf(q), seenHow(q), youSay(text).
//   Since 2026-12-08 (the traits out) also: VULNERABILITY, vulText(key), heldDrinks(g, p). To put a drink on a desk: S.me.tea = true (the
//   Fluid80 Tea), S.me.peek = 3 (the Coffee), S.me.drink = { k: 'energy', m: 25 } (the Hops); then render(). To bring up a vulnerability
//   among the Market Reports: S.g.fates.unshift({ ...byKey.techwreck }) puts Tech Wreck (Eugene's) face up for next round.
//   The guided first game: GUIDE (its state), GUIDE_GAME (deck, Trader, seed: set GUIDE_GAME.seed before #firstGame is pressed to try
//   another), GUIDE_LINES, guideStepNow() (the step the Coach is on), guideAction(step) (the play she has ringed).
window.__wait = (ms) => new Promise((r) => setTimeout(r, ms));
window.W = () => document.getElementById('rig').contentWindow;
window.D = () => document.getElementById('rig').contentDocument;
window.__q = (sel) => D().querySelector(sel);
window.__qa = (sel) => [...D().querySelectorAll(sel)];
window.__shown = (el) => !!el && el.getClientRects().length > 0 && W().getComputedStyle(el).visibility !== 'hidden';
window.__realErrs = () => (W().__errs || []).filter((e) => !/ResizeObserver loop/.test(e));
window.__log = [];
window.__rig = async (w, h) => {
  document.documentElement.style.background = '#222'; document.body.innerHTML = ''; document.body.style.cssText = 'margin:0;background:#222';
  let html = await (await fetch('/playtest3/table.html', { cache: 'no-store' })).text();
  const m = html.indexOf('<script type="module">'); if (m < 0) throw new Error('no module script'); const e = html.indexOf('</scr' + 'ipt>', m);
  const hook = '\n;window.__T = { get S() { return S; }, get byKey() { return byKey; }, get RULES() { return RULES; }, get FACES() { return FACES; }, get ROSTER() { return ROSTER; }, get RECIPES() { return RECIPES; }, get BINDER_SET() { return BINDER_SET; }, get AWARDS() { return AWARDS; }, get BINDER() { return BINDER; }, get EVENT_SUBTYPES() { return EVENT_SUBTYPES; }, get TRINITY_TEXT() { return TRINITY_TEXT; }, acts: () => acts(), get ATTRS() { return ATTRS; }, get DRINK_NAMES() { return DRINK_NAMES; }, get COACH() { return COACH; }, coachDrink: (g, p) => coachDrink(g, p), coachLabel: (g, p, a) => coachLabel(g, p, a), seenOf: (q) => seenOf(q), seenHow: (q) => seenHow(q), youSay: (t) => youSay(t), get PACE() { return typeof PACE === "undefined" ? null : PACE; }, paceMode: () => paceMode(), readMs: (t, y, f) => readMs(t, y, f), turnOf: (q) => turnOf(q), showTurn: (g, q) => showTurn(g, q), presentNotice: (...a) => presentNotice(...a), fxText, render, resolveMain, GreedyBot, Game, handPlayReason, binderCount, get VULNERABILITY() { return VULNERABILITY; }, vulText: (k) => vulText(k), heldDrinks: (g, p) => heldDrinks(g, p), get GUIDE() { return GUIDE; }, get GUIDE_GAME() { return GUIDE_GAME; }, get GUIDE_LINES() { return GUIDE_LINES; }, guideStepNow: () => guideStepNow(), guideAction: (s) => guideAction(s) };\n';
  html = html.slice(0, e) + hook + html.slice(e);
  const guard = '<base href="/playtest3/table.html"><scr' + 'ipt>(function(){ var no = function(){ throw new Error("storage blocked by the rig"); }; Storage.prototype.setItem = no; Storage.prototype.removeItem = no; Storage.prototype.clear = no; window.__errs = []; window.addEventListener("error", function(ev){ window.__errs.push(String(ev.message || ev.error)); }); window.addEventListener("unhandledrejection", function(ev){ window.__errs.push("rej: " + String((ev.reason && ev.reason.stack) || ev.reason).slice(0, 400)); }); HTMLMediaElement.prototype.play = function(){ return Promise.resolve(); }; try { Object.defineProperty(document, "hidden", { configurable: true, get: function(){ return !!window.__away; } }); } catch (e) {} })();</scr' + 'ipt>';
  html = html.replace('<head>', '<head>' + guard);
  const f = document.createElement('iframe'); f.id = 'rig'; f.style.cssText = 'width:' + w + 'px;height:' + h + 'px;border:0;display:block;background:#000'; document.body.appendChild(f);
  const doc = f.contentDocument; doc.open(); doc.write(html); doc.close();
  for (let i = 0; i < 60 && !f.contentWindow.__T; i++) await __wait(100);
  return !!f.contentWindow.__T;
};
// One step of whatever the table is waiting for: a dialog's main button, an offer (taken), a card to pick, the enlarged card (closed), a banner, the draw.
window.__step = async () => {
  const T = W().__T, S = T.S, d = D();
  const dlg = [...d.querySelectorAll('dialog[open]')].pop();
  if (dlg) { const b = dlg.querySelector('button.primary') || dlg.querySelector('button'); if (b) { b.click(); return 'dialog:' + (dlg.id || dlg.className) + ':' + b.textContent.trim().slice(0, 28); } }
  const host = d.getElementById('overlayHost');
  if (host && host.children.length) {
    const yes = host.querySelector('#aYes'); if (yes) { yes.click(); return 'offer:yes'; }
    const audit = host.querySelector('.audit-box'); // The Audit shows a hand: only a Calamity in it can be picked (a tap on another card opens it large), and then the books are closed
    const row = audit ? audit.querySelector('#pickRow .card.playable') : host.querySelector('#pickRow .card, #peekRow .card'); if (row) { row.click(); return 'pick:card'; }
    const b = host.querySelector('button.primary') || host.querySelector('button'); if (b) { b.click(); return 'overlay:' + b.textContent.trim().slice(0, 28); }
  }
  const lb = d.querySelector('#lightbox'); if (lb && lb.children.length) { const c = lb.querySelector('.lbx') || lb.querySelector('button'); if (c) { c.click(); return 'lightbox:close'; } }
  const pb = d.querySelector('.playbanner button.primary'); if (pb && __shown(pb)) { pb.click(); return 'banner'; }
  if (S.drawResolve) { const dr = d.querySelector('#mePiles .drawable') || d.querySelector('.drawable'); if (dr) { dr.click(); return 'draw'; } }
  return null;
};
window.__state = () => { const S = W().__T.S, g = S.g; if (!g) return { noGame: true };
  const pl = (p) => p && ({ name: p.name, trader: p.trader && p.trader.key, roll: p.traderRoll ? p.traderRoll.roll : null, drinks: [p.peek ? 'coffee' : '', p.tea ? 'liquid80' : '', p.drink && p.drink.m ? 'energy' : ''].filter(Boolean), nemesis: p.stats.nemesis || 0, cash: p.cash, purse: p.purse, pulls: p.stats.pulls || 0, sips: p.sips || {}, hand: p.hand.map((c) => c.key), invest: p.invest.map((c) => c.key), arts: p.artifacts.map((c) => c.key), seeds: p.seeds.map((c) => c.key), standing: (p.standing || []).map((c) => c.key), haz: p.hazards.map((c) => c.key), deeds: p.deeds, miracles: p.miracles, deck: p.deck.length, scandal: !!(p.trader && p.trader.credNow != null && p.trader.credNow < p.trader.cred) });
  return { round: g.turnNo, over: g.over, winner: g.winner && g.winner.name, active: g.active && g.active.name, drawResolve: !!S.drawResolve, mainResolve: !!S.mainResolve, me: pl(S.me), bot: pl(g.players.find((q) => q !== S.me)), errs: __realErrs() }; };
// Enter the table, choose the deck and the Trader, set how BOT's turn is shown (quick unless told), deal.
// __fast(): the timed notices of BOT's turn go by in a blink (for playing games through); it lasts until the rig is loaded again.
window.__fast = () => { const P = W().__T.PACE; if (P) { P.quick = .02; P.quickMin = 60; } return P; };
window.__start = async (deck, starter, pace, seed) => { const d = D(); if (__shown(__q('#enterTable'))) { __q('#enterTable').click(); await __wait(500); }
  if (deck) { const sel = d.getElementById('meDeck'); sel.value = deck; sel.dispatchEvent(new Event('change', { bubbles: true })); await __wait(300); }
  if (seed) d.getElementById('seed').value = seed; // the same seed deals the same game, and in the General shuffle rolls the same Trader
  if (starter && !d.getElementById('meStarter').disabled) { const st = d.getElementById('meStarter'); st.value = starter; st.dispatchEvent(new Event('change', { bubbles: true })); await __wait(200); }
  const slow = d.getElementById('slowMode'); if (slow && slow.checked) { slow.checked = false; slow.dispatchEvent(new Event('change', { bubbles: true })); } // a build from before 2026-12-03 (night)
  const pc = d.getElementById('pace'); if (pc) { pc.value = pace || 'quick'; pc.dispatchEvent(new Event('change', { bubbles: true })); } // BOT's turn: 'read', 'step' or 'quick' (the rig's default)
  d.getElementById('deal').click(); await __wait(1200); return __state(); };
// Play on: the table's prompts are stepped through, and on YOUR main action the bots' policy (GreedyBot) chooses.
window.__playOn = async (rounds, maxMs, noPull) => { const T = W().__T, t0 = Date.now(); let S = T.S; const start = S.g ? S.g.turnNo : 0; let idle = 0;
  while (Date.now() - t0 < maxMs) { S = T.S; const g = S.g; if (!g || g.over) break; if (g.turnNo >= start + rounds && S.mainResolve && g.active === S.me && !S.drawResolve) break;
    const r = await __step(); if (r) { __log.push(r); idle = 0; await __wait(90); continue; }
    if (S.mainResolve && g.active === S.me) { const bot = new T.GreedyBot(); if (noPull) bot.pulls = () => false; const a = bot.main(g, S.me); idle = 0;
      if (!a || a.t === 'pass') { D().getElementById('passBtn').click(); __log.push('pass'); } else { __log.push('act:' + a.t + (a.c ? ':' + a.c.key : a.a ? ':' + a.a.key : '')); T.resolveMain(a); }
      await __wait(140); continue; }
    idle++; await __wait(120); if (idle > 150) { __log.push('IDLE'); break; } }
  return __state(); };
