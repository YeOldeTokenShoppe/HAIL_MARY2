<!doctype html>
<html lang="it">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>QPC Candlelight</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,200..700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="./style.css">
  <script type="module">
    import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.min.js';
    window.THREE = THREE;
  </script>
</head>
<body>

  <section class="qpc-candlelight" aria-label="2027 scritto con le candele">
    <canvas class="qpc-candlelight__stage" aria-hidden="true"></canvas>

    <ul class="qpc-candlelight__hints">
      <li class="qpc-candlelight__hint" data-hint="scroll">🕯️ Swipe to walk among the candles all the way to the end! 🕯️</li>
      <li class="qpc-candlelight__hint" data-hint="out"><span data-pointer="fine">Click</span><span data-pointer="coarse">Tap</span> a candle to extinguish it</li>
      <li class="qpc-candlelight__hint" data-hint="lit">Hold down: a match re-lights it</li>
    </ul>

    <div class="qpc-candlelight__controls" role="group" aria-label="Comandi">
      <button class="qpc-candlelight__button" type="button" data-action="overview" aria-pressed="false">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 4H20v5.5M20 4l-6.5 6.5M9.5 20H4v-5.5M4 20l6.5-6.5"/></svg>
         View from above
      </button>
      <button class="qpc-candlelight__button" type="button" data-action="start">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4.5v5h5M4.6 9.5A8 8 0 1 1 4 13"/></svg>
         Return to start
      </button>
      <button class="qpc-candlelight__button" type="button" popovertarget="qpc-flames">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path class="qpc-candlelight__fire" d="M12.5 2c.3 3.3 2 4.7 3.5 6.5 1.5 1.8 2.5 3.7 2.5 6.2a6.5 6.5 0 0 1-13 0c0-2.2.9-3.9 2.3-5.4.2 1.5.8 2.5 1.9 3C9.3 8.7 9.7 4.7 12.5 2z"/></svg>
        Flame Color
      </button>
      <button class="qpc-candlelight__button" type="button" data-action="sound" aria-pressed="true">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path class="qpc-candlelight__waves" d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/></svg>
        Audio
      </button>
    </div>

    <div class="qpc-candlelight__flames" id="qpc-flames" role="group" aria-label="Colore della fiamma" popover>
      <p class="qpc-candlelight__caption">Each element colors the flame in its own way</p>
      <button class="qpc-candlelight__flame" type="button" data-flame="candle"><b>C</b>Default</button>
      <button class="qpc-candlelight__flame" type="button" data-flame="lithium"><b>Li</b> Lithium</button>
      <button class="qpc-candlelight__flame" type="button" data-flame="sodium"><b>Na</b> Sodium</button>
      <button class="qpc-candlelight__flame" type="button" data-flame="potassium"><b>K</b> Potassium</button>
      <button class="qpc-candlelight__flame" type="button" data-flame="calcium"><b>Ca</b> Calcium</button>
      <button class="qpc-candlelight__flame" type="button" data-flame="strontium"><b>Sr</b> Strontium</button>
      <button class="qpc-candlelight__flame" type="button" data-flame="barium"><b>Ba</b> Barium</button>
      <button class="qpc-candlelight__flame" type="button" data-flame="copper"><b>Cu</b> Copper</button>
      <button class="qpc-candlelight__flame" type="button" data-flame="iron"><b>Fe</b> Iron</button>
      <button class="qpc-candlelight__flame" type="button" data-flame="magnesium"><b>Mg</b> Magnesium</button>
      <button class="qpc-candlelight__flame" type="button" data-flame="mix"><b>+</b> All</button>
    </div>

    <div class="qpc-info">
      <button class="qpc-info__toggle" type="button" aria-label="Informazioni" aria-haspopup="dialog">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="10.75" fill="none" stroke="currentColor" stroke-width="1.5"/>
          <path d="M10.75 6h2.5v2.5h-2.5zM10.75 10h2.5v8h-2.5z" fill="currentColor"/>
        </svg>
      </button>
      <dialog class="qpc-info__modal" aria-label="Informazioni">
        <svg class="qpc-info__git" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M10.226 17.284c-2.965-.36-5.054-2.493-5.054-5.256 0-1.123.404-2.336 1.078-3.144-.292-.741-.247-2.314.09-2.965.898-.112 2.111.36 2.83 1.01.853-.269 1.752-.404 2.853-.404 1.1 0 1.999.135 2.807.382.696-.629 1.932-1.1 2.83-.988.315.606.36 2.179.067 2.942.72.854 1.101 2 1.101 3.167 0 2.763-2.089 4.852-5.098 5.234.763.494 1.28 1.572 1.28 2.807v2.336c0 .674.561 1.056 1.235.786 4.066-1.55 7.255-5.615 7.255-10.646C23.5 6.188 18.334 1 11.978 1 5.62 1 .5 6.188.5 12.545c0 4.986 3.167 9.12 7.435 10.669.606.225 1.19-.18 1.19-.786V20.63a2.9 2.9 0 0 1-1.078.224c-1.483 0-2.359-.808-2.987-2.313-.247-.607-.517-.966-1.034-1.033-.27-.023-.359-.135-.359-.27 0-.27.45-.471.898-.471.652 0 1.213.404 1.797 1.235.45.651.921.943 1.483.943.561 0 .92-.202 1.437-.719.382-.381.674-.718.944-.943"/></svg>
        <a class="qpc-info__link" href="https://github.com/quartopianodesign/qpc-candlelight" target="_blank" rel="noopener">Scarica la risorsa su GitHub</a>
        <form method="dialog"><button class="qpc-info__close" aria-label="Chiudi">×</button></form>
      </dialog>
    </div>
  </section>

  <script>
    document.addEventListener('DOMContentLoaded', () => {
      QPC.candlelight({
        text: '2027',     // cifre disegnate dalle candele
        flame: 'candle',  // 'lithium', 'sodium', 'copper'… o 'mix' per averli tutti
        flicker: 1,       // tremolio delle fiamme (0 = ferme)
        smoke: 1,         // fumo (0 = spento)
        roughness: 0.5,   // ruvidità del pavimento
        volume: 0.6       // suoni (0 = parte muto)
      });
    });
  </script>

  <script src="./script.js"></script>
</body>
</html>
:root {
  --ground: #0b0603;
  --soft: #f7ead6;
  --glow: 255 202 136;
}

*,
*::before,
*::after {
  box-sizing: border-box;
}

body {
  min-height: 100vh;
  margin: 0;
  background: var(--ground);
  -webkit-font-smoothing: antialiased;
}

.qpc-candlelight {
  --soft: color-mix(in srgb, #fff 72%, rgb(var(--glow)));
  position: fixed;
  inset: 0;
  overflow: hidden;
  background: #000;
  color: var(--soft);
  font-family: "Inter", system-ui, sans-serif;
  touch-action: none;
  overscroll-behavior: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  -webkit-tap-highlight-color: transparent;
}
.qpc-candlelight__stage {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  opacity: 0;
  transition: opacity 0.35s;
}
.qpc-candlelight.is-ready .qpc-candlelight__stage {
  opacity: 1;
}
.qpc-candlelight.is-fading .qpc-candlelight__stage {
  opacity: 0;
}
.qpc-candlelight__hints {
  position: absolute;
  right: 1rem;
  bottom: calc(5.75rem + env(safe-area-inset-bottom));
  left: 1rem;
  display: grid;
  margin: 0;
  padding: 0;
  list-style: none;
  pointer-events: none;
  transition: opacity 0.3s;
}
.qpc-candlelight__hint {
  grid-area: 1/1;
  font-size: 0.875rem;
  letter-spacing: 0.01em;
  text-align: center;
  text-wrap: balance;
  text-shadow: 0 0 0.75rem #000, 0 0 0.25rem #000;
  opacity: 0;
  visibility: hidden;
  transition: opacity 0.6s, visibility 0.6s;
}
.qpc-candlelight__hint.is-active {
  opacity: 0.85;
  visibility: visible;
}
.qpc-candlelight [data-pointer=coarse] {
  display: none;
}
@media (pointer: coarse) {
  .qpc-candlelight [data-pointer=fine] {
    display: none;
  }
  .qpc-candlelight [data-pointer=coarse] {
    display: inline;
  }
}
.qpc-candlelight__controls {
  position: absolute;
  right: 1rem;
  bottom: calc(1.5rem + env(safe-area-inset-bottom));
  left: 1rem;
  display: flex;
  justify-content: center;
  gap: 0.5rem;
  pointer-events: none;
}
.qpc-candlelight__button {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 2.75rem;
  padding: 0.5rem 1.125rem 0.5rem 0.875rem;
  border: 1px solid rgb(var(--glow)/0.22);
  border-radius: 2rem;
  background: rgba(12, 7, 4, 0.55);
  color: inherit;
  font: 500 0.8125rem/1.2 "Inter", system-ui, sans-serif;
  cursor: pointer;
  pointer-events: auto;
  backdrop-filter: blur(0.75rem);
  -webkit-backdrop-filter: blur(0.75rem);
  transition: border-color 0.3s, background-color 0.3s, color 0.3s;
}
.qpc-candlelight__button:hover {
  border-color: rgb(var(--glow)/0.6);
}
.qpc-candlelight__button:focus-visible {
  outline: 2px solid rgb(var(--glow));
  outline-offset: 3px;
}
.qpc-candlelight__button[aria-pressed=true], :has(:popover-open) .qpc-candlelight__button[popovertarget] {
  border-color: rgb(var(--glow)/0.55);
  background: rgb(var(--glow)/0.2);
}
.qpc-candlelight__button svg {
  flex: none;
  width: 1.25rem;
  height: 1.25rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.qpc-candlelight__waves {
  transition: opacity 0.3s;
}
[aria-pressed=false] .qpc-candlelight__waves {
  opacity: 0.2;
}
.qpc-candlelight__fire {
  fill: rgb(var(--glow));
  stroke: none;
  transition: fill 0.6s;
}
.qpc-candlelight__flames {
  --shut: translateY(2rem) scale(.86);
  position: fixed;
  inset: auto 0 calc(5.25rem + env(safe-area-inset-bottom));
  display: grid;
  grid-template-columns: repeat(11, 4.25rem);
  width: fit-content;
  margin: 0 auto;
  padding: 0.75rem 0.75rem 0.625rem;
  overflow: visible;
  border: 1px solid rgb(var(--glow)/0.22);
  border-radius: 1.5rem;
  background: rgba(12, 7, 4, 0.72);
  color: inherit;
  opacity: 0;
  visibility: hidden;
  transform: var(--shut);
  transform-origin: 63% 100%;
  backdrop-filter: blur(1rem);
  -webkit-backdrop-filter: blur(1rem);
  transition: opacity 0.25s, visibility 0.25s, transform 0.25s ease-in, border-color 0.25s;
}
.qpc-candlelight__flames:popover-open {
  opacity: 1;
  visibility: visible;
  transform: none;
  transition-duration: 0.55s;
  transition-timing-function: cubic-bezier(0.2, 1.3, 0.4, 1);
}
.qpc-candlelight:has(.qpc-candlelight__flames:popover-open) .qpc-candlelight__hints {
  opacity: 0;
}
.qpc-candlelight__caption {
  grid-column: 1/-1;
  margin: 0 0 0.375rem;
  font-size: 0.8125rem;
  text-align: center;
  opacity: 0.7;
}
.qpc-candlelight__flame {
  --flame: 255 143 53;
  display: grid;
  justify-items: center;
  padding: 1.125rem 0 0.5rem;
  border: 0;
  border-radius: 1rem;
  background: none;
  color: inherit;
  font: 400 0.6875rem/1.3 "Inter", system-ui, sans-serif;
  cursor: pointer;
  transition: background-color 0.3s;
}
.qpc-candlelight__flame::before {
  content: "";
  width: 1.5rem;
  height: 1.5rem;
  margin-bottom: 0.75rem;
  border-radius: 0 58% 58%;
  background: radial-gradient(circle at 66% 66%, #fff 12%, rgb(var(--flame)) 62%);
  box-shadow: 0 0 1rem rgb(var(--flame)/0.55);
  transform: scale(0.55, 1.05) rotate(45deg);
  transition: transform 0.5s cubic-bezier(0.3, 2.4, 0.5, 1);
}
:popover-open > .qpc-candlelight__flame::before {
  animation: qpc-flame 0.6s calc(var(--n) * 40ms + 120ms) backwards;
}
.qpc-candlelight__flame b {
  font-size: 0.9375rem;
  font-weight: 600;
}
.qpc-candlelight__flame:hover {
  background: rgb(var(--flame)/0.12);
}
.qpc-candlelight__flame:focus-visible {
  outline: 2px solid rgb(var(--flame));
  outline-offset: -2px;
}
.qpc-candlelight__flame[aria-pressed=true] {
  background: rgb(var(--flame)/0.24);
}
.qpc-candlelight__flame[aria-pressed=true]::before {
  transform: scale(0.68, 1.3) rotate(45deg);
}
.qpc-candlelight [data-flame=mix]::before {
  background: linear-gradient(135deg in oklab, #6affe8 20%, #ffc641 45%, #ff94ee 65%, #a5d4ff 90%);
}
@media (max-width: 40rem) {
  .qpc-candlelight__controls {
    gap: 0.375rem;
  }
  .qpc-candlelight__hints {
    bottom: calc(6.75rem + env(safe-area-inset-bottom));
  }
  .qpc-candlelight__flames {
    bottom: calc(6.25rem + env(safe-area-inset-bottom));
    grid-template-columns: repeat(6, 1fr);
    width: calc(100% - 1.5rem);
  }
  .qpc-candlelight__flame {
    padding-top: 0.875rem;
  }
  .qpc-candlelight__flame::before {
    margin-bottom: 0.5rem;
  }
  .qpc-candlelight [data-flame=mix] {
    grid-column: span 2;
  }
  .qpc-candlelight__button {
    flex: 1;
    flex-direction: column;
    justify-content: center;
    gap: 0.3125rem;
    padding: 0.5625rem 0.25rem;
    border-radius: 1rem;
    font-size: 0.6875rem;
  }
}
@media (max-height: 30rem) {
  .qpc-candlelight__caption {
    display: none;
  }
}
@media (prefers-reduced-motion: reduce) {
  .qpc-candlelight__hint, .qpc-candlelight__button, .qpc-candlelight__fire, .qpc-candlelight__flame {
    transition: none;
  }
  .qpc-candlelight__flames {
    --shut: none;
  }
  .qpc-candlelight__flames .qpc-candlelight__flame::before {
    transition: none;
    animation: none;
  }
}

@keyframes qpc-flame {
  from {
    opacity: 0;
    transform: translateY(60%) scale(0.1) rotate(45deg);
  }
  45% {
    opacity: 1;
    transform: translateY(-14%) scale(0.44, 1.5) rotate(45deg);
  }
}
.qpc-info__toggle {
  position: fixed;
  top: 1rem;
  border-radius: 100%;
  right: 1rem;
  width: 2.5rem;
  height: 2.5rem;
  padding: 0.5rem;
  border: 0;
  background: none;
  color: var(--soft);
  opacity: 0.6;
  cursor: pointer;
  transition: opacity 0.3s;
}
.qpc-info__toggle:hover, .qpc-info__toggle:focus-visible {
  opacity: 1;
}
.qpc-info__toggle svg {
  display: block;
  width: 100%;
  height: 100%;
}
.qpc-info__modal {
  padding: 2rem 3.5rem 2rem 2rem;
  border: 0;
  background: var(--soft);
  color: var(--ground);
  font: 500 1.125rem/1.4 system-ui, sans-serif;
  opacity: 0;
  transition: opacity 0.3s, display 0.3s allow-discrete, overlay 0.3s allow-discrete;
}
.qpc-info__modal::backdrop {
  background: rgba(0, 0, 0, 0);
  transition: background 0.3s, display 0.3s allow-discrete, overlay 0.3s allow-discrete;
}
.qpc-info__modal[open] {
  opacity: 1;
}
@starting-style {
  .qpc-info__modal[open] {
    opacity: 0;
  }
}
.qpc-info__modal[open]::backdrop {
  background: rgba(0, 0, 0, 0.55);
}
@starting-style {
  .qpc-info__modal[open]::backdrop {
    background: rgba(0, 0, 0, 0);
  }
}
@media (prefers-reduced-motion: reduce) {
  .qpc-info__modal, .qpc-info__modal::backdrop {
    transition: none;
  }
}
.qpc-info__git {
  width: 1.5em;
  height: 1.5em;
  margin-right: 0.5em;
  vertical-align: -0.4em;
}
.qpc-info__link {
  color: inherit;
  text-underline-offset: 0.2em;
}
.qpc-info__close {
  position: absolute;
  top: 0.25rem;
  right: 0.25rem;
  width: 2.5rem;
  height: 2.5rem;
  border: 0;
  background: none;
  color: inherit;
  font-size: 1.5rem;
  cursor: pointer;
}
/******/ (() => { // webpackBootstrap
/******/ 	"use strict";

;// ./src/js/modules/cifre.js
/**
 * Cifre — dal testo alle candele e al percorso della camera.
 *
 * Ogni cifra è un tratto unico, scritto come path SVG in un riquadro 6×10 con
 * la y verso il basso: è la linea su cui viaggia la camera. Le candele stanno
 * sul contorno di quel tratto, come se fosse disegnato con un pennarello dalla
 * punta tonda: due file, con la camera in mezzo.
 *
 * Misure in unità di scena: 1 = 10 cm.
 */
const CIFRE = {
  0: 'M3 10C5.2 10 6 7.6 6 5S5.2 0 3 0 0 2.4 0 5 .8 10 3 10',
  1: 'M1 2.2 3.4 0V10',
  2: 'M.3 2.9C.3 1.1 1.5 0 3.1 0S5.8 1.1 5.8 2.8C5.8 5.3 1.6 6.8 .2 10H6',
  3: 'M.4 1.5C1 .5 2 0 3 0 4.6 0 5.6 1 5.6 2.4S4.4 4.7 2.8 4.7C4.7 4.7 6 5.8 6 7.4S4.7 10 2.9 10C1.6 10 .6 9.4 0 8.4',
  4: 'M4.4 10V0L0 7H6',
  5: 'M5.4 0H1L.6 4.6C1.4 4 2.2 3.8 3 3.8 4.8 3.8 6 5 6 6.8S4.8 10 2.9 10C1.6 10 .6 9.4 0 8.5',
  6: 'M5 .3C2 1.4 0 4 0 6.9 0 8.8 1.3 10 3 10S6 8.8 6 6.9 4.8 3.9 3 3.9 .3 5.2 0 6.9',
  7: 'M0 0H6C4.2 3 2.8 6.4 2.4 10',
  8: 'M3 4.7C1.4 4.7 .5 3.7 .5 2.4S1.4 0 3 0 5.5 1 5.5 2.4 4.6 4.7 3 4.7C1.2 4.7 0 5.8 0 7.3S1.2 10 3 10 6 8.9 6 7.3 4.8 4.7 3 4.7',
  9: 'M6 3.1C5.7 4.8 4.8 6.1 3 6.1S0 5 0 3.1 1.3 0 3 0 6 1.2 6 3.1C6 6 4 8.6 1 9.7',
};

const SCALA = 2.1;     // da riquadro a scena: una cifra è alta 21
const STACCO = 6.5;    // spazio fra le cifre
const ACAPO = 8.5;     // spazio fra le righe
const CORSIA = 1.6;    // dalla camera a ciascuna fila
const PASSO = 1.5;     // distanza media fra le candele, se il testo non è un anno
const STRETTE = 1.12;  // più vicine di così si toccherebbero
const SGUARDO = 1.95;  // altezza della camera nel corridoio
const VOLO = 3.4;      // quanto si alza per passare da una cifra all'altra

// numeri a caso, ma sempre gli stessi: la scena non cambia a ogni visita
function dado(seme) {
  return () => {
    seme = (seme + 0x6D2B79F5) | 0;
    let t = Math.imul(seme ^ (seme >>> 15), 1 | seme);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// una candela per ogni giorno dell'anno
const giorni = anno => (new Date(anno, 1, 29).getMonth() === 1 ? 366 : 365);

// i punti del tratto, uno ogni 0,2, spostati dove sta la cifra
function traccia(cifra, x0, z0) {
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', CIFRE[cifra]);
  const lungo = path.getTotalLength();
  const n = Math.round(lungo * SCALA / 0.2);
  return Array.from({ length: n + 1 }, (_, i) => {
    const p = path.getPointAtLength(lungo * i / n);
    return { x: x0 + p.x * SCALA, z: z0 + p.y * SCALA };
  });
}

const distanza = (a, b) => Math.sqrt((a.x - b.x) ** 2 + (a.z - b.z) ** 2); // Math.hypot qui è troppo lento
function minima(p, punti) {
  let m = Infinity;
  for (const q of punti) m = Math.min(m, distanza(p, q));
  return m;
}

// il contorno: i punti a distanza CORSIA dal tratto, nell'ordine in cui la penna li sfiora
function contorno(tratto) {
  return tratto.flatMap(p => Array.from({ length: 28 }, (_, k) => {
    const a = k / 28 * Math.PI * 2;
    return { a, x: p.x + Math.cos(a) * CORSIA, z: p.z + Math.sin(a) * CORSIA };
  })).filter(c => minima(c, tratto) >= CORSIA - 0.02);
}

// verso del tratto in partenza (capo = 0) o in arrivo (capo = 1)
function verso(tratto, capo) {
  const n = tratto.length - 1;
  const [a, b] = capo ? [tratto[n - 4], tratto[n]] : [tratto[0], tratto[4]];
  const d = distanza(a, b);
  return { x: (b.x - a.x) / d, z: (b.z - a.z) / d };
}

// da una cifra all'altra: una curva che parte e arriva lungo i tratti, e
// intanto si alza sopra le candele
function volo(da, a) {
  const [p, q] = [da.at(-1), a[0]];
  const [u, v] = [verso(da, 1), verso(a, 0)];
  const forza = distanza(p, q) * 0.45;
  const curva = new THREE.CubicBezierCurve3(
    new THREE.Vector3(p.x, 0, p.z),
    new THREE.Vector3(p.x + u.x * forza, 0, p.z + u.z * forza),
    new THREE.Vector3(q.x - v.x * forza, 0, q.z - v.z * forza),
    new THREE.Vector3(q.x, 0, q.z),
  );
  const n = Math.round(curva.getLength() / 0.4);
  return curva.getSpacedPoints(n).slice(1, -1)
    .map(({ x, z }, i) => ({ x, z, y: SGUARDO + VOLO * Math.sin(Math.PI * (i + 1) / n) }));
}

// ogni punto diventa la media dei vicini: gli spigoli delle cifre si arrotondano
function ammorbidisci(punti, raggio = 4) {
  return punti.map((_, i) => {
    const r = Math.min(raggio, i, punti.length - 1 - i);
    const vicini = punti.slice(i - r, i + r + 1);
    const media = k => vicini.reduce((s, p) => s + p[k], 0) / vicini.length;
    return { x: media('x'), y: media('y'), z: media('z') };
  });
}

/**
 * Dispone le candele e disegna il percorso
 * @param {string} cifre
 * @param {number} colonne - cifre per riga: con 2, «2027» va su due righe
 * @returns {{ candele: Array<{x, z, r, h, ordine, fiamma}>, percorso: THREE.CatmullRomCurve3,
 *   lungo: number, sguardo: number, larga: number, alta: number }}
 */
function disponi(cifre, colonne) {
  const righe = Math.ceil(cifre.length / colonne);
  const larga = colonne * 6 * SCALA + (colonne - 1) * STACCO;
  const alta = righe * 10 * SCALA + (righe - 1) * ACAPO;

  const tratti = [...cifre].map((c, i) => traccia(c,
    (i % colonne) * (6 * SCALA + STACCO) - larga / 2,
    Math.floor(i / colonne) * (10 * SCALA + ACAPO) - alta / 2));

  // --- percorso: si entra da fuori, si percorre ogni cifra, si vola alla prossima
  const u = verso(tratti[0], 0);
  const punti = Array.from({ length: 14 }, (_, i) => {
    const d = (14 - i) * 0.4;
    return { x: tratti[0][0].x - u.x * d, z: tratti[0][0].z - u.z * d };
  });
  tratti.forEach((tratto, i) => {
    punti.push(...tratto.filter((_, k) => k % 2 === 0));
    if (tratti[i + 1]) punti.push(...volo(tratto, tratti[i + 1]));
  });
  const corsa = ammorbidisci(ammorbidisci(punti.map(p => ({ y: SGUARDO, ...p }))));
  const percorso = new THREE.CatmullRomCurve3(corsa.map(p => new THREE.Vector3(p.x, p.y, p.z)));
  percorso.arcLengthDivisions = 1500;

  // --- candele: si prova ogni punto del contorno, e si tiene se è abbastanza
  // lontano dalle altre. La camera deve poter passare: dove entra ed esce dalle
  // cifre si apre un varco
  const contorni = tratti.map(contorno);
  const libero = c => corsa.every(p => p.y > c.h + 1.7 || distanza(p, c) > c.r + 0.8);
  let caso, fra;

  function posa(passo) {
    const candele = [];
    caso = dado(2027);
    fra = (a, b) => a + (b - a) * caso();
    contorni.forEach((punti, i) => {
      const posate = [];
      punti.forEach(({ a, x, z }) => {
        if (minima({ x, z }, posate) < passo * fra(0.86, 1.2)) return;

        // le basse sono larghe, le alte sottili
        const alta = caso();
        const c = { x, z, r: fra(0.32, 0.4) + (1 - alta) * 0.08, h: 0.45 + alta };
        posate.push(c);
        candele.push(c);

        // una su tre ha accanto una compagna più piccola, sul lato esterno
        if (caso() > 0.34) return;
        const b = a + fra(-0.9, 0.9);
        const r = fra(0.24, 0.3);
        const d = r + 0.52;
        const e = { x: x + Math.cos(b) * d, z: z + Math.sin(b) * d, r, h: fra(0.28, 0.7), piccola: true };
        if (minima(e, tratti[i]) > CORSIA + 0.3 && minima(e, posate) > d - 0.02) { posate.push(e); candele.push(e); }
      });
    });
    return candele.filter(libero);
  }

  // un anno ha tante candele quanti sono i suoi giorni: si cerca la distanza
  // giusta per tentativi, e quelle di troppo si tolgono fra le piccole
  let candele = posa(PASSO);
  if (cifre.length === 4) {
    const quante = giorni(cifre);
    let [stretto, largo] = [STRETTE, 2.2];
    candele = posa(stretto);
    for (let k = 0; k < 8; k++) {
      const passo = (stretto + largo) / 2;
      const prova = posa(passo);
      if (prova.length < quante) largo = passo;
      else { stretto = passo; candele = prova; }
    }
    while (candele.length > quante) candele.splice(candele.findLastIndex(c => c.piccola), 1);
  }

  // ordine: a che punto del percorso si incontra la candela, da 0 a 1
  candele.forEach(c => {
    c.fiamma = fra(0.84, 1.16);
    let vicino = Infinity;
    corsa.forEach((p, i) => {
      const d = distanza(p, c);
      if (d < vicino - 0.01) { vicino = d; c.ordine = i / corsa.length; }
    });
  });

  return { candele, percorso, lungo: percorso.getLength(), sguardo: SGUARDO, larga: larga + CORSIA * 2, alta: alta + CORSIA * 2 };
}

;// ./src/js/modules/shader.js
/**
 * Shader — tutto quello che si vede è disegnato qui, senza immagini.
 *
 * Ogni candela arriva allo shader come tre vettori:
 *   aBase   x, z, raggio, altezza (dove inizia lo stoppino)
 *   aVivo   quanto è accesa (0-1), quando è stata spenta, grandezza della fiamma, seme
 *   aTinta  colore della sua luce
 *
 * Misure in unità di scena: 1 = 10 cm.
 */

// comune a tutti: rumore, tremolio, coordinate della mappa di luce
const COMUNE = /* glsl */`
  uniform float uTempo;
  uniform float uTremolio;
  uniform float uSpecchio;  // 1 la scena, -1 la scena capovolta sotto il pavimento
  uniform vec4 uPianta;     // mappa di luce: centro e mezza misura, sul pavimento
  uniform float uAlto;      // 0 fra le candele, 1 dall'alto

  float caso(float n) {
    n = fract(n * .1031);
    n *= n + 33.33;
    n *= n + n;
    return fract(n);
  }

  // rumore morbido in una dimensione, fra -1 e 1
  float onda(float x) {
    float i = floor(x), f = fract(x);
    return mix(caso(i), caso(i + 1.), f * f * (3. - 2. * f)) * 2. - 1.;
  }

  // quanta luce fa una fiamma: un respiro lento e ogni tanto un guizzo. Gira intorno a 1
  float luce(float seme) {
    float t = uTempo + seme * 90.;
    float guizzo = smoothstep(.4, 1., onda(t * .37));
    return 1. + uTremolio * (.09 * onda(t * 1.7) + .06 * onda(t * 5.3) + (.03 + .2 * guizzo) * onda(t * 11.));
  }

  // di quanto si sposta la punta della fiamma, in orizzontale
  vec2 oscilla(float seme) {
    float t = uTempo + seme * 90.;
    float guizzo = .4 + smoothstep(.4, 1., onda(t * .37));
    return uTremolio * .09 * guizzo * vec2(onda(t * 1.3) + .5 * onda(t * 4.1), onda(t * 1.5 + 40.) + .5 * onda(t * 3.7 + 40.));
  }

  vec2 pianta(vec2 p) { return (p - uPianta.xy) / uPianta.zw * .5 + .5; }

  // il colore senza la forza: il canale più alto diventa 1
  vec3 tono(vec3 c) { return c / max(max(c.r, c.g), max(c.b, 1e-4)); }
`;

const ISTANZA = /* glsl */`
  attribute vec4 aBase;
  attribute vec4 aVivo;
  attribute vec3 aTinta;
`;

// a tutto schermo
const SCHERMO = /* glsl */`
  varying vec2 vUv;
  void main() {
    vUv = position.xy * .5 + .5;
    gl_Position = vec4(position.xy, 0., 1.);
  }
`;

// ------------------------------------------------------------ mappa di luce

// la luce di tutte le candele, vista dall'alto. Ogni candela vi somma il suo
// alone; pavimento e cera leggono la mappa una volta sola, quindi il costo per
// pixel non dipende da quante sono
const shader_luci = {
  vertex: /* glsl */`
    ${COMUNE}${ISTANZA}
    uniform sampler2D uVicine;  // per ogni candela, le sei più vicine: x, z, raggio, altezza
    varying vec2 vQui;
    flat varying vec3 vLume;    // forza, altezza, raggio della candela
    flat varying vec3 vTinta;
    flat varying vec4 vVicine[6];

    void main() {
      float raggio = 8.;
      vTinta = aTinta;
      vec2 centro = aBase.xy + oscilla(aVivo.w);
      vLume = vec3(aVivo.x * luce(aVivo.w), aBase.w + .32, aBase.z);
      for (int i = 0; i < 6; i++) {
        vVicine[i] = texelFetch(uVicine, ivec2(i, gl_InstanceID), 0);
        vVicine[i].xy -= centro;
      }
      vQui = position.xy * raggio;
      gl_Position = vec4((centro + vQui - uPianta.xy) / uPianta.zw, 0., 1.);

      // niente da disegnare se è spenta, o se il suo alone resta tutto fuori dall'inquadratura
      vec3 v = (viewMatrix * vec4(centro.x, 0., centro.y, 1.)).xyz;
      vec2 apre = vec2(projectionMatrix[0][0], projectionMatrix[1][1]);
      vec2 fuori = (abs(v.xy) * apre + v.z) / sqrt(1. + apre * apre);
      if (vLume.x < .002 || max(v.z, max(fuori.x, fuori.y)) > raggio + 1.5) gl_Position = vec4(2., 2., 2., 1.);
    }
  `,
  fragment: /* glsl */`
    varying vec2 vQui;
    flat varying vec3 vLume;
    flat varying vec3 vTinta;
    flat varying vec4 vVicine[6];
    layout(location = 0) out vec4 oLuce;    // colore con le ombre; nell'alpha la forza senza ombre
    layout(location = 1) out vec4 oVerso;   // da che parte arriva, e la forza con le ombre

    void main() {
      float d2 = dot(vQui, vQui), d = sqrt(d2), h = vLume.y;
      float fine = max(0., 1. - d2 / 64.);
      float luce = vLume.x * h * pow(d2 + h * h, -1.5) * fine * fine;

      // ai piedi della candela è buio: il corpo copre la propria fiamma
      float ombra = smoothstep(vLume.z, vLume.z + .75, d) * .85 + .15;

      // le vicine: per ognuna, il punto del raggio di luce che le passa più accanto
      for (int i = 0; i < 6; i++) {
        vec4 c = vVicine[i];
        float t = clamp(dot(c.xy, vQui) / max(d2, 1e-4), 0., 1.);
        float lato = length(c.xy - vQui * t);
        float sfuma = .1 + .25 * (1. - t);  // più è lontana, più il bordo è morbido
        float quota = h * (1. - t);
        ombra *= 1. - .88 * smoothstep(c.z + sfuma, c.z - sfuma, lato) * smoothstep(c.w + .15, c.w - .1, quota);
      }

      float cade = luce * ombra;
      oLuce = vec4(vTinta * cade, luce);
      oVerso = vec4(vQui / max(d, 1e-3) * cade, cade, 0.);
    }
  `,
};

// ------------------------------------------------------------ cera

const cera = {
  vertex: /* glsl */`
    ${COMUNE}${ISTANZA}
    attribute vec3 tangente;
    attribute float giro;
    varying vec3 vPos;
    varying vec3 vNormale;
    varying float vRaggio;      // 0 al centro, 1 sul fianco
    flat varying vec4 vBase;
    flat varying vec4 vFuoco;   // posizione della fiamma, forza
    flat varying vec3 vTinta;
    flat varying vec3 vAssorbe; // quanto in fretta la cera spegne rosso, verde e blu

    // il punto della superficie ad angolo a. p: raggio, quota, altezza dell'orlo
    vec3 superficie(float a, vec3 p) {
      float s = aVivo.w * 60., R = aBase.z, H = aBase.w;
      float onde = sin(a * 2. + s) * .5 + sin(a * 3. + s * 1.7) * .3 + sin(a * 5. + s * 2.9) * .2;
      float orlo = p.z * R * ((.4 + .9 * caso(s + 3.)) * (1. + onde * .32) + .03 * sin(a * 9. + s) * sin(a * 7. + s));
      float y = p.y * H + orlo;
      float r = p.x * R * (1. + .018 * onde + .012 * sin(y * 4. + a * 2. + s));

      // colature: scendono dall'orlo e finiscono in una goccia
      float fianco = smoothstep(.93, 1., p.x);
      for (int i = 0; i < 3; i++) {
        float n = caso(s * 7. + float(i) * 13.);
        if (n > .62) continue;
        float da = abs(mod(a - n * 10.13 + 3.1416, 6.2832) - 3.1416);
        float lunga = H * (.2 + .7 * caso(n * 97.));
        float giu = H - y;
        float largo = .13 + .07 * smoothstep(lunga * .5, lunga, giu);
        r += R * .075 * fianco * exp(-da * da / (largo * largo)) * smoothstep(lunga, lunga - .1, giu);
      }
      return vec3(cos(a) * r, y, sin(a) * r);
    }

    void main() {
      // ogni candela la disegna una sola delle due geometrie: vicino tante facce,
      // lontano e nel riflesso (che è sfocato) poche
      float dista = (projectionMatrix * viewMatrix * vec4(aBase.x, 0., aBase.y, 1.)).w;
      bool vicina = dista < 7. && uSpecchio > 0.;
      if (dista < -1. || vicina != (VICINA == 1) || aBase.z < .01) { gl_Position = vec4(2., 2., 2., 1.); return; }

      vec3 p = superficie(giro, position);
      vec3 lungo = superficie(giro, position + tangente * .02) - p;
      vec3 attorno = superficie(giro + .04, position) - p;
      vNormale = normalize(cross(lungo, attorno) + vec3(0., 1e-7, 0.));
      vPos = p + vec3(aBase.x, 0., aBase.y);
      vRaggio = position.x;
      vBase = aBase;
      vTinta = aTinta;
      // il colore della luce è quello che attraversa meglio la cera
      vec3 x = -log(aTinta);
      vAssorbe = 1.8 + 3.6 * x + 1.4 * x * x;
      vec2 o = oscilla(aVivo.w) * .5;
      vFuoco = vec4(aBase.x + o.x, aBase.w + .3, aBase.y + o.y, aVivo.x * luce(aVivo.w));
      gl_Position = projectionMatrix * viewMatrix * vec4(vPos.x, vPos.y * uSpecchio, vPos.z, 1.);
    }
  `,
  fragment: /* glsl */`
    ${COMUNE}
    uniform sampler2D uLuci;
    uniform sampler2D uRilievo;
    uniform float uNebbia;
    varying vec3 vPos;
    varying vec3 vNormale;
    varying float vRaggio;
    flat varying vec4 vBase;
    flat varying vec4 vFuoco;
    flat varying vec3 vTinta;
    flat varying vec3 vAssorbe;

    void main() {
      vec3 n = normalize(vNormale);
      vec3 occhio = cameraPosition * vec3(1., uSpecchio, 1.);
      vec3 v = normalize(occhio - vPos);

      // la grana della cera: lo stesso rilievo del pavimento, steso sui tre lati
      vec3 lati = n * n;
      vec2 sposta = vBase.xy * .37;
      vec4 grana = texture(uRilievo, vPos.zy * .3 + sposta) * lati.x + texture(uRilievo, vPos.xy * .3 + sposta) * lati.z + texture(uRilievo, vPos.xz * .4 + sposta) * lati.y;
      float solida = smoothstep(.45, .7, vRaggio);   // al centro la cera è fusa, e liscia
      n = normalize(n + vec3(grana.x, 0., grana.y) * .1 * solida);

      // la fiamma illumina la conca e l'orlo
      vec3 l = vFuoco.xyz - vPos;
      float d2 = dot(l, l);
      l /= sqrt(d2);
      float diretta = max(dot(n, l), 0.) * .05 / (d2 + .05);

      // e attraversa la cera: scendendo si spegne prima il blu, poi il verde, poi il rosso
      float via = length(vPos - vec3(vBase.x, vBase.w + .1, vBase.y)) - vBase.z * .4;
      vec3 dentro = exp(-max(via, 0.) * vAssorbe * mix(.8, 1.25, grana.a)) * mix(1., .5 + .6 * abs(dot(n, v)), solida);

      // le altre candele, dal lato in cui stanno. Si notano soprattutto se questa è spenta
      vec4 mappa = texture(uLuci, pianta(vBase.xy + n.xz * (vBase.z + .35)));
      vec3 altre = tono(mappa.rgb) * tono(mappa.rgb) * mappa.a * (.14 + .1 * max(n.y, 0.)) * mix(1., .3, min(vFuoco.w, 1.));

      // cera fusa: è liscia e riflette la fiamma
      vec3 r = reflect(-v, normalize(n + vec3(onda(vPos.x * 30.), 0., onda(vPos.z * 30.)) * .03));
      float lungo = clamp(dot(vFuoco.xyz - vPos, r), 0., 2.);
      vec3 manca = vPos + r * lungo - vFuoco.xyz;
      manca.y *= .35;
      float lucida = smoothstep(.08, .02, length(manca)) * smoothstep(.75, .5, vRaggio) * smoothstep(.0, .3, r.y) * smoothstep(24., 8., length(occhio - vPos));

      vec3 colore = vTinta * vFuoco.w * (diretta + sqrt(vTinta) * dentro * mix(.45, .74, solida) * (1. - .45 * uAlto)) + altre;
      colore += vTinta * vFuoco.w * lucida * 5.;

      colore *= exp(-length(cameraPosition - vPos) * uNebbia);
      gl_FragColor = vec4(colore, vPos.y / 4.);  // nel riflesso l'alpha è l'altezza
    }
  `,
};

// ------------------------------------------------------------ stoppino

const stoppino = {
  vertex: /* glsl */`
    ${COMUNE}${ISTANZA}
    varying float vSu;
    flat varying float vBrace;
    void main() {
      vSu = position.y + .5;
      float a = aVivo.w * 6.2832;
      vec3 p = vec3(aBase.x, aBase.w - .02 + vSu * .19, aBase.y);
      p.xz += position.xz * .013 * (1.2 - .4 * vSu) + vec2(cos(a), sin(a)) * vSu * vSu * .05;
      // appena spenta la punta resta rossa, poi si raffredda
      vBrace = mix(exp(-(uTempo - aVivo.y) * .8), .25, aVivo.x);
      p.y *= uSpecchio;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
      if (aBase.z < .01) gl_Position = vec4(2., 2., 2., 1.);
    }
  `,
  fragment: /* glsl */`
    varying float vSu;
    flat varying float vBrace;
    void main() {
      vec3 brace = vec3(3.2, .45, .06) * smoothstep(.45, 1., vSu) * vSu * vBrace;
      gl_FragColor = vec4(vec3(.024, .018, .014) * vBrace + brace, .5);
    }
  `,
};

// ------------------------------------------------------------ cerino

// il bastoncino che si tiene in mano: la fiamma è l'ultima delle istanze, una
// candela senza corpo. Per lui aVivo.y dice quanto è entrato in scena
const cerino = {
  vertex: /* glsl */`
    ${COMUNE}${ISTANZA}
    uniform vec3 uGambo;        // dalla capocchia verso la mano
    varying vec3 vPos;
    varying vec3 vNormale;
    varying float vLungo;       // quanto è lontano dalla capocchia
    flat varying vec4 vFuoco;   // posizione della fiamma, forza
    flat varying vec4 vTinta;   // colore, grandezza
    void main() {
      float t = position.y + .5, grande = aVivo.z;
      vLungo = t * t * 2.;      // anelli più fitti verso la capocchia
      vec3 a = normalize(cross(uGambo, vec3(.3, 1., .2))), b = cross(a, uGambo);
      vNormale = a * position.x + b * position.z;
      float testa = (vLungo - .08) / .085;
      float raggio = max(.026 * smoothstep(0., .03, vLungo), .048 * sqrt(max(0., 1. - testa * testa)));
      vec3 capo = vec3(aBase.x, aBase.w + .06 + .12 * grande, aBase.y);
      vPos = capo + (uGambo * vLungo + vNormale * raggio) * grande;
      vFuoco = vec4(capo + vec3(0., .16 * grande, 0.), aVivo.x * luce(aVivo.w));
      vTinta = vec4(aTinta, grande);
      gl_Position = projectionMatrix * viewMatrix * vec4(vPos.x, vPos.y * uSpecchio, vPos.z, 1.);
      if (aVivo.y < .01) gl_Position = vec4(2., 2., 2., 1.);
    }
  `,
  fragment: /* glsl */`
    ${COMUNE}
    uniform sampler2D uLuci;
    varying vec3 vPos;
    varying vec3 vNormale;
    varying float vLungo;
    flat varying vec4 vFuoco;
    flat varying vec4 vTinta;
    void main() {
      // la carta cerata lascia passare la luce: un po' ne arriva anche dietro
      vec3 l = (vFuoco.xyz - vPos) / vTinta.w;
      float d2 = dot(l, l);
      float sua = vFuoco.w * (.6 + .4 * dot(normalize(vNormale), l / sqrt(d2))) * .2 / (d2 + .06);
      vec4 mappa = texture(uLuci, pianta(vPos.xz));
      vec3 altre = tono(mappa.rgb) * min(mappa.a, 1.5) * .14;

      // vicino alla fiamma è già carbone, e sul confine c'è la brace
      float punto = vLungo + .02 * onda(vLungo * 40. + vNormale.x * 3.);
      vec3 carta = mix(vec3(.03, .02, .016), vec3(.95, .85, .66), smoothstep(.2, .32, punto));
      vec3 colore = carta * (vTinta.rgb * sua + altre);
      colore += vec3(2.4, .36, .05) * vFuoco.w * smoothstep(.14, .2, punto) * smoothstep(.28, .22, punto);
      gl_FragColor = vec4(colore, vPos.y / 4.);
    }
  `,
};

// ------------------------------------------------------------ fiamma

const fiamma = {
  vertex: /* glsl */`
    ${COMUNE}${ISTANZA}
    varying vec2 vUv;           // x in mezze larghezze, y da 0 alla base a 1 in punta
    flat varying vec4 vForma;   // forza, piega della punta, quanto si guarda dall'alto, seme
    flat varying vec3 vCuore;
    flat varying vec3 vBordo;
    void main() {
      // il bordo è più carico del cuore
      vCuore = pow(aTinta, vec3(1.3));
      vBordo = pow(aTinta, vec3(2.5));
      float vita = aVivo.x, seme = aVivo.w;
      float forza = luce(seme);
      // dall'alto quelle delle candele sono più grandi del vero: da così lontano sparirebbero nella cera
      float cresce = aBase.z > 0. ? uAlto : 0.;
      float alta = .63 * aVivo.z * (.35 + .65 * vita) * (.7 + .3 * forza) * (1. + .5 * cresce);
      float larga = .088 * aVivo.z * (.55 + .45 * vita) * (1. + .9 * cresce);

      vec3 centro = vec3(aBase.x, (aBase.w + .06 + alta * .5) * uSpecchio, aBase.y);
      vec3 v = normalize(cameraPosition - centro);
      vec3 destra = normalize(vec3(v.z + 1e-4, 0., -v.x));
      vec3 su = cross(v, destra) * uSpecchio;

      // un cartello rivolto alla camera: dall'alto la fiamma si accorcia fino a un disco
      float sopra = abs(v.y);
      float mezza = mix(alta * .5, larga * 1.15, smoothstep(.45, 1., sopra));
      vec2 o = oscilla(seme);
      vForma = vec4(vita * forza, dot(vec3(o.x, 0., o.y), destra) / larga, smoothstep(.45, 1., sopra), seme);
      vUv = vec2(position.x * 3., position.y * .7 + .5);
      vec3 p = centro + destra * position.x * 3. * larga + su * position.y * 1.4 * mezza;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
      if (vita < .004) gl_Position = vec4(2., 2., 2., 1.);
    }
  `,
  fragment: /* glsl */`
    ${COMUNE}
    uniform float uNebbia;
    varying vec2 vUv;
    flat varying vec4 vForma;
    flat varying vec3 vCuore;
    flat varying vec3 vBordo;

    void main() {
      float y = vUv.y;
      float su = clamp(y, 0., 1.);
      // la punta oscilla, la base sta ferma sullo stoppino
      float x = vUv.x - vForma.y * su * su * (1. - vForma.z) - .12 * onda(su * 3. - uTempo * 3. + vForma.w * 50.) * su * uTremolio;

      // mezza larghezza a ogni altezza: stretta in basso, piena a un terzo, a punta in cima
      float goccia = 1.75 * pow(su, .5) * pow(1. - su, .8);
      float disco = 2. * sqrt(su * (1. - su));
      float largo = max(mix(goccia, disco, vForma.z), .001);
      float d = abs(x) / largo;
      float dentro = step(0., y) * step(y, 1.);

      float corpo = dentro * smoothstep(1.05, .6, d);
      float cuore = dentro * smoothstep(.98, .3, d) * mix(smoothstep(.1, .42, su), 1., vForma.z);
      // in basso è trasparente e si intravede lo stoppino
      float velo = mix(mix(.12, 1., smoothstep(.04, .38, su)), 1., vForma.z);

      vec3 colore = (vBordo * corpo * velo * 3. + vCuore * cuore * 11.) * (uSpecchio < 0. ? 1.7 : 1.);
      // alla base brucia azzurra, sul bordo
      colore += vec3(0., .06, .15) * dentro * smoothstep(.24, .02, su) * smoothstep(1.2, .75, d) * smoothstep(.2, .9, d) * (1. - vForma.z);
      // alone nell'aria
      float r = length(vec2(vUv.x * .5, (y - .45) * 2.));
      colore += vBordo * .35 * pow(max(0., 1. - r / 1.4), 3.);

      colore *= vForma.x * exp(-uNebbia * .75 / max(gl_FragCoord.w, 1e-4));
      gl_FragColor = vec4(colore, 1.);
    }
  `,
};

// ------------------------------------------------------------ fumo

const shader_fumo = {
  vertex: /* glsl */`
    ${COMUNE}${ISTANZA}
    varying vec2 vUv;
    flat varying vec3 vFumo;    // da quanto è spenta, filo delle candele accese, seme
    flat varying vec3 vTinta;
    void main() {
      vTinta = mix(vec3(1.), aTinta, .65);
      float spenta = (uTempo - aVivo.y) * (aVivo.x < .5 ? 1. : 1e3);
      float filo = step(.62, caso(aVivo.w * 313.)) * aVivo.x;   // fumano sempre solo alcune
      vFumo = vec3(spenta, filo, aVivo.w);
      vUv = vec2(position.x, position.y * .5 + .5);

      vec3 piede = vec3(aBase.x, aBase.w + mix(.17, .62, aVivo.x), aBase.y);
      vec3 v = cameraPosition - piede;
      vec3 destra = normalize(vec3(v.z + 1e-4, 0., -v.x));
      vec3 p = piede + destra * position.x * .75 + vec3(0., vUv.y * 4.4, 0.);
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
      if (aBase.z < .01 || (spenta > 9. && filo < .01) || length(v) < 1.) gl_Position = vec4(2., 2., 2., 1.);
    }
  `,
  fragment: /* glsl */`
    ${COMUNE}
    uniform float uFumo;
    uniform float uNebbia;
    varying vec2 vUv;
    flat varying vec3 vFumo;
    flat varying vec3 vTinta;

    void main() {
      float su = clamp(vUv.y, 0., 1.), x = vUv.x;
      float t = uTempo * .55 + vFumo.z * 70.;
      // un filo che salendo serpeggia e si apre in tre lembi, ognuno con un lato
      // netto e uno che sfuma: come un velo piegato
      float ampio = smoothstep(.0, .6, su), lembi = 0.;
      for (int i = 0; i < 3; i++) {
        float k = float(i);
        float c = ampio * .55 * onda(su * (3.2 + k * .5) - t + k * .7)
          + smoothstep(.03, .3, su) * (.13 * onda(su * (9. + k) - t * 2.6 + k * .9) + .05 * onda(su * 21. - t * 5. + k * 3.));
        float s = (x - c) * (i == 1 ? -1. : 1.);
        lembi += smoothstep(-.012, .012, s) * exp(-max(s, 0.) / (.03 + .2 * ampio)) * (.6 + .4 * onda(su * 7. - t * 2. + k * 3.));
      }

      // quello che si vede a quest'altezza è uscito dallo stoppino un po' di tempo fa
      float uscito = vFumo.x - su * 2.6;
      float sbuffo = smoothstep(0., .6, uscito) * exp(-uscito * .6) * 2.2;
      float forza = sbuffo + vFumo.y * .16;

      forza *= lembi * smoothstep(0., .015, su) * pow(1. - su, 1.4) * smoothstep(1., .75, abs(x));
      gl_FragColor = vec4(vTinta * forza * uFumo * .11 * exp(-uNebbia / max(gl_FragCoord.w, 1e-4)), 1.);
    }
  `,
};

// ------------------------------------------------------------ pavimento

// il rilievo, calcolato una volta sola in una texture che si ripete senza giunte.
// rg pendenza, b pendenza al quadrato, a macchie: allontanandosi le mipmap
// spianano la prima ma non la seconda, e la differenza dice quanto è ruvido
const shader_rilievo = /* glsl */`
  varying vec2 vUv;

  vec2 dado(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * vec3(.1031, .103, .0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.xx + q.yz) * q.zy);
  }
  float punta(vec2 c, vec2 f) { float a = dado(c).x * 6.2832; return dot(vec2(cos(a), sin(a)), f); }
  float rumore(vec2 p, float giro) {
    vec2 i = floor(p), f = p - i, u = f * f * f * (f * (f * 6. - 15.) + 10.);
    vec2 a = mod(i, giro), b = mod(i + 1., giro);
    return mix(mix(punta(a, f), punta(vec2(b.x, a.y), f - vec2(1., 0.)), u.x),
               mix(punta(vec2(a.x, b.y), f - vec2(0., 1.)), punta(b, f - 1.), u.x), u.y);
  }
  // bollicine, come un velo d'acqua su una pietra
  float bolle(vec2 p, float giro) {
    vec2 i = floor(p), f = p - i;
    float m = 1.;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 o = vec2(x, y), c = o + .1 + .8 * dado(mod(i + o, giro)) - f;
      m = min(m, dot(c, c));
    }
    return m;
  }
  float quota(vec2 u) {
    return rumore(u * 13., 13.) * .2 + rumore(u * 34., 34.) * .2 + rumore(u * 87., 87.) * .13 - bolle(u * 61., 61.) * .12;
  }

  void main() {
    const float e = 1. / 1024.;
    vec2 p = vec2(quota(vUv + vec2(e, 0.)) - quota(vUv - vec2(e, 0.)), quota(vUv + vec2(0., e)) - quota(vUv - vec2(0., e))) / (2. * e) / 9.;
    float macchie = rumore(vUv * 5., 5.) + .5 * rumore(vUv * 11., 11.) + .25 * rumore(vUv * 23., 23.);
    gl_FragColor = vec4(p, dot(p, p), macchie * .5 + .5);
  }
`;

const shader_pavimento = {
  vertex: /* glsl */`
    varying vec3 vPos;
    void main() {
      vPos = vec3(position.x, 0., position.y);
      gl_Position = projectionMatrix * viewMatrix * vec4(vPos, 1.);
    }
  `,
  fragment: /* glsl */`
    ${COMUNE}
    uniform sampler2D uLuci;
    uniform sampler2D uVerso;
    uniform sampler2D uRilievo;
    uniform sampler2D uRiflesso;  // la scena capovolta; nell'alpha l'altezza di ciò che si vede
    uniform mat4 uVista;          // con che camera è stata disegnata
    uniform float uRuvido;
    uniform float uNebbia;
    uniform float uPatina;         // quanto si vede la superficie, oltre ai riflessi
    varying vec3 vPos;

    const vec2 GIRI[8] = vec2[8](
      vec2(.24, .1), vec2(-.42, .3), vec2(.1, -.62), vec2(-.3, -.72), vec2(.95, .35), vec2(-1.05, -.15), vec2(.2, 1.3), vec2(.35, -1.45));

    // dove finisce lo sguardo rimbalzando su una pendenza. Nella scena capovolta
    // il raggio non rimbalza, prosegue sotto il pavimento: basta sapere a che
    // altezza sta quello che incontra
    vec2 rimbalza(vec3 verso, vec2 pendenza, float quota) {
      vec3 r = reflect(verso, normalize(vec3(-pendenza.x, 1., -pendenza.y)));
      r.y = max(r.y, .05);
      vec4 c = uVista * vec4(vPos + vec3(r.x, -r.y, r.z) * quota / r.y, 1.);
      return c.w < .05 ? vec2(-1.) : c.xy / c.w * .5 + .5;
    }

    vec4 dadi(vec2 p) {
      vec4 q = fract(p.xyxy * vec4(.1031, .103, .0973, .1099));
      q += dot(q, q.wzxy + 33.33);
      return fract((q.xxyz + q.yzzw) * q.zywx);
    }

    // dall'alto il rilievo è troppo fine per vedersi, ma luccica: è fatto di faccette
    // inclinate a caso, e brilla quella che riflette una fiamma proprio verso chi
    // guarda. Basta che la fiamma tremi, o che ci si sposti, e ne brilla un'altra
    float scintille(vec2 dove, float lato, vec2 serve, float pixel) {
      vec2 cella = floor(dove / lato);         // una faccetta per cella
      vec4 sorte = dadi(cella);
      vec4 altra = dadi(cella + 71.3);
      float a = sorte.y * 6.2832;
      float t = uTempo * min(uTremolio, 1.) * 1.7;
      vec2 trema = vec2(onda(t + altra.x * 90.), onda(t * 1.3 + altra.y * 90.)) * .15;
      vec2 manca = vec2(cos(a), sin(a)) * sqrt(-2. * log(sorte.x + 1e-4)) * .42 + trema - serve;

      // mai più piccola di un pixel, altrimenti sfarfalla; ma se si allarga si attenua
      float grande = max(.02, pixel * .8);
      vec2 qui = dove - (cella + .18 + .64 * sorte.zw) * lato;
      // tante deboli, poche forti
      return exp(-dot(manca, manca) / .025 - dot(qui, qui) / (grande * grande)) * (.12 + pow(altra.z, 5.) * 2.) * .8 / grande;
    }

    void main() {
      vec3 verso = vPos - cameraPosition;
      float dista = length(verso);
      verso /= dista;

      // due strati della stessa texture, girati e in scala diversa: non si vede che si ripete
      const mat2 GIRO = mat2(.8, .6, -.6, .8);
      vec4 a = texture(uRilievo, vPos.xz * .4);
      vec4 b = texture(uRilievo, GIRO * vPos.xz * .23 + .37);
      float macchie = a.a * .45 + b.a * .55;
      float ruvido = uRuvido * mix(.4, 1.3, smoothstep(.36, .62, b.a));
      vec2 pendenza = (a.xy + b.xy * GIRO * .8) * ruvido;
      float perso = max(0., a.b - dot(a.xy, a.xy)) + .64 * max(0., b.b - dot(b.xy, b.xy));
      float sparso = sqrt(perso * .5) * ruvido + .014 + .04 * uRuvido;

      // --- riflesso: vicino, ogni rilievo riflette un pezzo diverso di fiamma;
      // lontano i rilievi non si distinguono più e restano scie morbide
      float corpo = textureLod(uRiflesso, rimbalza(verso, vec2(0.), .5), 1.).a * 4.;
      float quota = min(corpo + .06, 1.7);
      vec2 qui = rimbalza(verso, pendenza, quota);
      vec2 passo = (rimbalza(verso, pendenza + vec2(0., sparso), quota) - qui) * vec2(textureSize(uRiflesso, 0));
      float lod = clamp(log2(length(passo) * .6 + 1e-3), 0., 6.);
      vec3 riflesso = vec3(0.);
      for (int i = 0; i < 8; i++) {
        vec2 uv = rimbalza(verso, pendenza + GIRI[i] * sparso, quota);
        vec2 bordo = smoothstep(vec2(0.), vec2(.04), uv) * smoothstep(vec2(1.), vec2(.96), uv);
        riflesso += textureLod(uRiflesso, uv, lod).rgb * bordo.x * bordo.y;
      }
      riflesso *= .125;
      float fresnel = .3 + .7 * pow(clamp(1. + verso.y, 0., 1.), 5.);

      // --- la superficie: scura, con una patina d'oro che si accende vicino alle fiamme
      vec3 luce = texture(uLuci, pianta(vPos.xz)).rgb;
      vec3 arriva = texture(uVerso, pianta(vPos.xz)).xyz;
      vec2 da = arriva.xy / max(arriva.z, 1e-3);
      float rilievo = max(0., 1. + dot(pendenza, da) * mix(1.1, .4, uAlto));
      float oro = mix(smoothstep(.3, .75, macchie), .75, uAlto);
      // dall'alto più contrasto: chiaro vicino alle fiamme, scuro fra una fila e l'altra
      float lume = mix(1., arriva.z * .8, uAlto);
      // il metallo rende la luce più carica: dove è buio il tono lo dà il riflesso
      vec3 metallo = tono(luce + riflesso * .01);
      vec3 superficie = luce * metallo * mix(.45, 1., oro) * lume * rilievo;

      // dall'alto i riflessi sono puntini sotto le candele: si spengono
      vec3 colore = superficie * uPatina + riflesso * fresnel * mix(vec3(1.), metallo * 1.6, .75) * (1. - uAlto);
      if (uAlto > .3) {
        // da quanta luce arriva si capisce quanto è lontana la fiamma, e che pendenza serve
        const float FIAMMA = 1.1;   // altezza media
        float via = sqrt(max(0., pow(FIAMMA / max(arriva.z, .02), .667) - FIAMMA * FIAMMA));
        vec3 n = normalize(vec3(-da.x * via, FIAMMA, -da.y * via)) - verso;
        float pixel = length(dFdx(vPos.xz));
        float brilla = scintille(GIRO * vPos.xz, .19, -n.xz / n.y, pixel) + scintille(vPos.zx * GIRO + 9., .31, -n.zx / n.y, pixel * 1.3);
        colore += metallo * brilla * lume * arriva.z * smoothstep(.3, 1., uAlto);
      }
      colore *= exp(-dista * uNebbia);
      gl_FragColor = vec4(colore, 1.);
    }
  `,
};

// ------------------------------------------------------------ bagliore e stampa

// l'alone delle fiamme: la scena rimpicciolita sei volte, poi risommata dalla
// più piccola alla più grande
const shader_riduci = /* glsl */`
  uniform sampler2D uDa;
  uniform float uPrimo;
  varying vec2 vUv;
  vec4 t(vec2 o) { return texture(uDa, vUv + o / vec2(textureSize(uDa, 0))); }
  // al primo giro i puntini accecanti pesano meno: niente sfarfallio
  vec4 media(vec4 a, vec4 b, vec4 c, vec4 d) {
    vec4 m = vec4(.25);
    if (uPrimo > .5) {
      m = 1. / (1. + vec4(max(a.r, a.b), max(b.r, b.b), max(c.r, c.b), max(d.r, d.b)));
      m /= dot(m, vec4(1.));
    }
    return a * m.x + b * m.y + c * m.z + d * m.w;
  }
  void main() {
    vec4 a = t(vec2(-2, 2)), b = t(vec2(0, 2)), c = t(vec2(2, 2)), d = t(vec2(-2, 0)), e = t(vec2(0)), f = t(vec2(2, 0));
    vec4 g = t(vec2(-2, -2)), h = t(vec2(0, -2)), i = t(vec2(2, -2));
    vec4 j = t(vec2(-1, 1)), k = t(vec2(1, 1)), l = t(vec2(-1, -1)), m = t(vec2(1, -1));
    gl_FragColor = media(j, k, l, m) * .5 + (media(a, b, d, e) + media(b, c, e, f) + media(d, e, g, h) + media(e, f, h, i)) * .125;
  }
`;

const shader_ingrandisci = /* glsl */`
  uniform sampler2D uDa;
  uniform float uPeso;
  varying vec2 vUv;
  void main() {
    vec2 p = 1. / vec2(textureSize(uDa, 0));
    vec3 c = texture(uDa, vUv).rgb * 4.;
    c += (texture(uDa, vUv + vec2(p.x, 0.)).rgb + texture(uDa, vUv - vec2(p.x, 0.)).rgb + texture(uDa, vUv + vec2(0., p.y)).rgb + texture(uDa, vUv - vec2(0., p.y)).rgb) * 2.;
    c += texture(uDa, vUv + p).rgb + texture(uDa, vUv - p).rgb + texture(uDa, vUv + vec2(p.x, -p.y)).rgb + texture(uDa, vUv + vec2(-p.x, p.y)).rgb;
    gl_FragColor = vec4(c / 16. * uPeso, 1.);
  }
`;

const shader_stampa = /* glsl */`
  uniform sampler2D uQuadro;
  uniform sampler2D uAlone;
  uniform float uBagliore;
  uniform float uEspone;
  uniform float uTempo;
  varying vec2 vUv;
  vec3 pellicola(vec3 c) { return clamp(c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14), 0., 1.); }
  void main() {
    // il bagliore è un po' più carico di quello che lo fa: così non sbianca
    vec3 a = texture(uAlone, vUv).rgb;
    a *= pow(a / max(max(a.r, a.g), max(a.b, 1e-4)), vec3(.37));
    vec3 c = texture(uQuadro, vUv).rgb + a * uBagliore;
    vec2 q = vUv - .5;
    c *= uEspone * (1. - .9 * dot(q, q));
    // curva da pellicola: le fiamme non bruciano, i neri restano neri
    // (i mezzi toni tengono la tinta, solo le luci forti vanno verso il bianco)
    float m = max(max(c.r, c.g), max(c.b, 1e-4));
    c = mix(c / m * pellicola(vec3(m)), pellicola(c), smoothstep(.4, 5., m) * .8 + .2);
    c = mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c));
    // un velo di grana, che toglie le bande dalle sfumature scure
    vec3 g = fract(vec3(gl_FragCoord.xyx) * vec3(.1031, .103, .0973) + fract(uTempo * 7.13));
    g += dot(g, g.yzx + 33.33);
    gl_FragColor = vec4(c + (fract((g.x + g.y) * g.z) - .5) * .018, 1.);
  }
`;

;// ./src/js/modules/scena.js
/**
 * Scena — candele, pavimento e luce, con three.js.
 *
 * 365 luci vere sarebbero troppe per qualunque scheda video. Qui ogni fotogramma
 * è fatto così:
 *   1. la mappa di luce: le candele viste dall'alto, ognuna somma il suo alone
 *      e le ombre delle vicine;
 *   2. il riflesso: le candele capovolte sotto il pavimento;
 *   3. il quadro: pavimento, candele, fiamme e fumo, che leggono le prime due;
 *   4. il bagliore attorno alle fiamme e la stampa sullo schermo.
 *
 * THREE è globale: dalla CDN su CodePen, iniettato da webpack nella build del sito.
 */


const MARGINE = 8;     // quanto la mappa di luce esce dalle cifre
const LARGA = 1.25;    // il riflesso vede un po' più della camera: le candele appena fuori campo si riflettono lo stesso

// profilo di una candela, dal piede al centro della conca:
// raggio, quota (1 = dove inizia lo stoppino), altezza dell'orlo
const PROFILO = [
  [1.03, 0, 0], [1.005, 0.03, 0], [1, 0.16, 0], [1, 0.3, 0], [1, 0.44, 0], [1, 0.57, 0], [1, 0.69, 0], [1, 0.8, 0], [1, 0.9, 0], [1, 1, 0],
  [0.995, 1, 0.1], [0.965, 1, 0.17], [0.91, 1, 0.205], [0.84, 1, 0.2], [0.77, 1, 0.16], [0.7, 1, 0.1], [0.62, 1, 0.045], [0.5, 1, 0.012], [0.28, 1, 0], [0, 1, 0],
];

/**
 * @param {HTMLCanvasElement} canvas
 */
function creaScena(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, depth: false, powerPreference: 'high-performance' });
  renderer.autoClear = false;
  renderer.setClearColor(0x000000, 1);

  const tela = opts => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, ...opts });
  const quadro = tela({ depthBuffer: true, samples: 4 });
  const riflesso = tela({ depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const luci = tela({ count: 2 }); // colore della luce, da che parte arriva
  const aloni = Array.from({ length: 6 }, () => tela());

  // un solo oggetto di uniform per tutti i materiali
  const u = {
    uTempo: { value: 0 },
    uTremolio: { value: 1 },
    uSpecchio: { value: 1 },
    uPianta: { value: new THREE.Vector4(0, 0, 1, 1) },
    uAlto: { value: 0 },
    uNebbia: { value: 0 },
    uFumo: { value: 1 },
    uRuvido: { value: 0.1 },
    uPatina: { value: 0 },
    uVista: { value: new THREE.Matrix4() },
    uGambo: { value: new THREE.Vector3(0, -1, 0) },
    uVicine: { value: null },
    uLuci: { value: luci.textures[0] },
    uVerso: { value: luci.textures[1] },
    uRiflesso: { value: riflesso.texture },
    uRilievo: { value: null },
    uQuadro: { value: quadro.texture },
    uAlone: { value: aloni[0].texture },
    uDa: { value: null },
    uPrimo: { value: 1 },
    uPeso: { value: 1 },
    uBagliore: { value: 0 },
    uEspone: { value: 1 },
  };

  // ------------------------------------------------------------ geometrie e materiali

  const geometrie = [];
  function istanze({ index, attributes }) {
    const g = new THREE.InstancedBufferGeometry();
    g.setIndex(index);
    Object.entries(attributes).forEach(([nome, a]) => g.setAttribute(nome, a));
    geometrie.push(g);
    return g;
  }
  const stecco = istanze(new THREE.CylinderGeometry(1, 1, 1, 10, 30));

  function corpo(spicchi) {
    const g = new THREE.PlaneGeometry(1, 1, spicchi, PROFILO.length - 1);
    const pos = [], tan = [], giro = [];
    PROFILO.forEach((p, j) => {
      const a = PROFILO[Math.max(0, j - 1)], b = PROFILO[Math.min(PROFILO.length - 1, j + 1)];
      const d = b.map((v, k) => v - a[k]);
      const l = Math.hypot(...d);
      for (let i = 0; i <= spicchi; i++) {
        pos.push(...p);
        tan.push(...d.map(v => v / l));
        giro.push(i / spicchi * Math.PI * 2);
      }
    });
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('tangente', new THREE.Float32BufferAttribute(tan, 3));
    g.setAttribute('giro', new THREE.Float32BufferAttribute(giro, 1));
    ['normal', 'uv'].forEach(k => g.deleteAttribute(k));
    return g;
  }

  const cartello = new THREE.PlaneGeometry(2, 2);
  const somma = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
  const pieno = { blending: THREE.NoBlending, side: THREE.DoubleSide };

  function materiale({ vertex = SCHERMO, fragment }, opts = {}) {
    return new THREE.ShaderMaterial({ uniforms: u, vertexShader: vertex, fragmentShader: fragment, ...opts });
  }
  function oggetto(geometria, mat, ordine = 0) {
    const m = new THREE.Mesh(geometria, mat);
    m.frustumCulled = false;
    m.renderOrder = ordine;
    return m;
  }

  const terra = new THREE.PlaneGeometry(400, 400);
  const pavimento = oggetto(terra, materiale(shader_pavimento, pieno), 1);
  const velo = { ...somma, depthWrite: false, transparent: true, side: THREE.DoubleSide };
  const fumo = oggetto(istanze(cartello), materiale(shader_fumo, velo), 3);
  const vicine = oggetto(istanze(corpo(72)), materiale(cera, { ...pieno, defines: { VICINA: 1 } }));
  const scena = new THREE.Scene().add(
    vicine,
    oggetto(istanze(corpo(22)), materiale(cera, { ...pieno, defines: { VICINA: 0 } })),
    oggetto(istanze(new THREE.CylinderGeometry(1, 1, 1, 6, 5)), materiale(stoppino, pieno)),
    oggetto(stecco, materiale(cerino, pieno)),
    pavimento,
    oggetto(istanze(cartello), materiale(fiamma, velo), 2),
    fumo,
  );
  const mappa = oggetto(istanze(cartello), materiale(shader_luci, {
    glslVersion: THREE.GLSL3, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false,
  }));

  // ------------------------------------------------------------ passate a tutto schermo

  const schermo = oggetto(cartello, null);
  const piatto = { blending: THREE.NoBlending, depthTest: false, depthWrite: false };
  const riduci = materiale({ fragment: shader_riduci }, piatto);
  const ingrandisci = materiale({ fragment: shader_ingrandisci }, { ...somma, blendSrcAlpha: null, blendDstAlpha: null, depthTest: false, depthWrite: false });
  const stampa = materiale({ fragment: shader_stampa }, piatto);
  const larga = new THREE.PerspectiveCamera();

  function passa(cosa, dove, camera = larga, pulisci = true) {
    renderer.setRenderTarget(dove);
    if (pulisci) renderer.clear();
    renderer.render(cosa, camera);
  }
  function filtra(mat, dove) {
    schermo.material = mat;
    passa(schermo, dove, larga, false);
  }

  // il rilievo del pavimento non cambia mai: basta disegnarlo una volta
  const rilievo = new THREE.WebGLRenderTarget(1024, 1024, {
    type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter,
    wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: renderer.capabilities.getMaxAnisotropy(),
  });
  const scolpisci = () => filtra(materiale({ fragment: shader_rilievo }, piatto), rilievo);
  scolpisci();
  canvas.addEventListener('webglcontextrestored', scolpisci); // un telefono può buttare via le texture
  u.uRilievo.value = rilievo.texture;

  // ------------------------------------------------------------ da fuori

  let attributi = [];

  return {
    renderer,
    uniform: u,

    /** Mette in scena le candele, più una senza corpo in fondo: il cerino */
    disponi({ candele, larga: w, alta: h }) {
      const n = candele.length;
      const base = new Float32Array((n + 1) * 4);
      const vivo = new Float32Array((n + 1) * 4);
      const tinta = new Float32Array((n + 1) * 3).fill(1);
      const attorno = new Float32Array((n + 1) * 6 * 4); // per ogni candela, le sei più vicine
      candele.forEach((c, i) => {
        base.set([c.x, c.z, c.r, c.h], i * 4);
        vivo.set([0, -1e3, c.fiamma, (i * 0.618) % 1], i * 4);
        candele.filter(v => v !== c)
          .map(v => [v.x, v.z, v.r, v.h, Math.hypot(v.x - c.x, v.z - c.z)])
          .sort((a, b) => a[4] - b[4]).slice(0, 6)
          .forEach((v, k) => attorno.set(v.slice(0, 4), (i * 6 + k) * 4));
      });
      vivo.set([0, 0, 1, 0.5], n * 4);

      const nomi = { aBase: [base, 4], aVivo: [vivo, 4], aTinta: [tinta, 3] };
      attributi = Object.entries(nomi).flatMap(([nome, [dati, lato]]) => {
        const a = new THREE.InstancedBufferAttribute(dati, lato);
        const ultima = new THREE.InstancedBufferAttribute(dati.subarray(n * lato), lato); // il bastoncino è uno solo
        geometrie.forEach(g => g.setAttribute(nome, g === stecco ? ultima : a));
        return [a, ultima].map(a => a.setUsage(THREE.DynamicDrawUsage));
      });
      geometrie.forEach(g => { g.instanceCount = g === stecco ? 1 : n + 1; });
      u.uVicine.value?.dispose();
      u.uVicine.value = new THREE.DataTexture(attorno, 6, n + 1, THREE.RGBAFormat, THREE.FloatType);
      u.uVicine.value.needsUpdate = true;

      const mezza = [w / 2 + MARGINE, h / 2 + MARGINE];
      u.uPianta.value.set(0, 0, ...mezza);
      luci.setSize(...mezza.map(m => Math.round(m * 2 * 11)));
      return { base, vivo, tinta };
    },

    /** Misure in px del canvas, già moltiplicate per la densità */
    misura(w, h) {
      renderer.setSize(w, h, false);
      quadro.setSize(w, h);
      riflesso.setSize(Math.round(w * LARGA / 2), Math.round(h * LARGA / 2));
      aloni.forEach((a, i) => a.setSize(Math.max(1, w >> (i + 1)), Math.max(1, h >> (i + 1))));
    },

    /** alto: 0 fra le candele, 1 dall'alto. Salendo la nebbia si dirada e il bagliore cresce */
    disegna(camera, tempo, alto) {
      u.uTempo.value = tempo;
      u.uAlto.value = alto;
      u.uNebbia.value = 0.045 * (1 - alto);
      u.uPatina.value = 0.09 + 0.09 * alto;
      u.uBagliore.value = 0.07 + 0.09 * alto;
      attributi.forEach(a => { a.needsUpdate = true; });

      larga.copy(camera);
      larga.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * LARGA));
      larga.updateProjectionMatrix();
      larga.updateMatrixWorld();
      u.uVista.value.multiplyMatrices(larga.projectionMatrix, larga.matrixWorldInverse);
      passa(mappa, luci);

      u.uSpecchio.value = -1;
      pavimento.visible = fumo.visible = vicine.visible = false;
      passa(scena, riflesso);

      u.uSpecchio.value = 1;
      pavimento.visible = vicine.visible = true;
      fumo.visible = u.uFumo.value > 0;
      passa(scena, quadro, camera);

      aloni.forEach((dove, i) => {
        u.uDa.value = i ? aloni[i - 1].texture : quadro.texture;
        u.uPrimo.value = i ? 0 : 1;
        filtra(riduci, dove);
      });
      for (let i = aloni.length - 1; i > 0; i--) {
        u.uDa.value = aloni[i].texture;
        filtra(ingrandisci, aloni[i - 1]);
      }
      filtra(stampa, null);
    },
  };
}

;// ./src/js/modules/crepitio.js
/**
 * Crepitio — i suoni del fuoco, scritti campione per campione: nessun file.
 *
 * Le proporzioni vengono dalle misure su candele vere con lo stoppino di legno:
 * decine di scoppiettii al secondo, quasi tutti deboli e lunghi da uno a tre
 * millesimi, che risuonano attorno a 1,7 kHz; e sotto, due o tre volte al
 * secondo, lo sbuffo basso della fiamma che si muove.
 *
 * Ogni funzione riempie un nastro (Float32Array) che si ripete senza giunte.
 */
const rumore = () => Math.random() * 2 - 1;

// un andamento morbido e casuale fra -1 e 1, che alla fine del nastro torna da capo
function ondeggia(passi) {
  const v = Array.from({ length: passi }, rumore);
  return x => { // x da 0 a 1
    const p = x * passi, i = Math.floor(p), f = p - i;
    return v[i % passi] + (v[(i + 1) % passi] - v[i % passi]) * f * f * (3 - 2 * f);
  };
}

/**
 * Una candela che brucia
 * @param {number} [vita=1] - quanto è agitata dall'aria. Sotto 0,05 è quieta: pochi colpi, mai forti
 */
function brucia(d, rate, vita = 1) {
  const n = d.length, secondi = n / rate;
  const [lento, svelto] = [ondeggia(Math.round(secondi * 0.8)), ondeggia(Math.round(secondi * 4))];

  // frigge: colpetti fittissimi e appena udibili, che fanno risuonare la cera
  for (let t = 0; t < n; t += Math.ceil(Math.random() * rate / 300)) {
    d[t] = rumore() ** 5 * (0.01 + 0.006 * lento(t / n)) * vita;
  }
  const [r, giro] = [0.93, 2 * Math.cos(1700 / rate * Math.PI * 2)];
  let [y, z] = [0, 0];
  for (let i = 0; i < n; i++) [y, z] = [d[i] = d[i] + r * giro * y - r * r * z, y];

  // scoppietta: a raffiche e pause, tanti colpi deboli e pochi forti
  for (let t = 0; t < n;) {
    const ritmo = 32 * vita * Math.exp(lento(t / n) + 0.7 * svelto(t / n));
    t += Math.ceil(-Math.log(1 - Math.random()) / ritmo * rate);
    const forza = Math.min(3 + 7 * vita, Math.random() ** -0.58) / 10;
    const nota = 1700 * 2 ** (rumore() * 0.4) / rate * Math.PI * 2;
    const cala = (0.00025 + 0.0005 * Math.random() + 0.0012 * forza) * rate;
    for (let i = 0; i < cala * 7; i++) {
      d[(t + i) % n] += forza * Math.exp(-i / cala) * (Math.cos(i * nota) * 0.5 + rumore() * 0.7);
    }
  }

  // gli acuti si smussano, altrimenti sembra un disco graffiato
  let a = 0;
  for (let i = 0; i < n; i++) d[i] = a += (d[i] - a) * 0.55;

  // sbuffa: rumore basso, attacco secco e coda morbida
  for (let k = 0; k < secondi * 2.8 * vita; k++) {
    const t = Math.floor(Math.random() * n);
    const forza = 0.15 + Math.random() ** 2;
    const cala = (0.03 + 0.07 * Math.random()) * rate;
    const taglio = (150 + 170 * Math.random()) / rate * Math.PI * 2;
    const f = [0, 0, 0];
    for (let i = 0; i < cala * 5; i++) {
      let x = rumore();
      for (let j = 0; j < 3; j++) x = f[j] += (x - f[j]) * taglio;
      d[(t + i) % n] += x * forza * 1.3 * Math.min(1, i / (rate * 0.004)) * Math.exp(-i / cala);
    }
  }
}

/** Una fiamma che sventola nell'aria */
function sventola(d, rate) {
  const n = d.length, secondi = n / rate;
  const [batte, respira] = [ondeggia(Math.round(secondi * 26)), ondeggia(Math.round(secondi * 5))];
  const taglio = 420 / rate * Math.PI * 2, sotto = 60 / rate * Math.PI * 2;
  let a = 0, b = 0, c = 0;
  for (let i = 0; i < n; i++) {
    a += (rumore() - a) * taglio;
    b += (a - b) * taglio;
    c += (b - c) * sotto;
    const quanto = Math.max(0, 0.45 + 0.55 * batte(i / n)) ** 1.6 * (0.7 + 0.3 * respira(i / n));
    d[i] = (b - c) * quanto * 3.2 * Math.min(1, i / 400, (n - i) / 400);
  }
}

/** L'eco di una stanza piccola: dà ai suoni un posto dove stare */
function stanza(d, rate) {
  let a = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / rate;
    a += (rumore() - a) * (0.55 * Math.exp(-t * 6) + 0.06);
    d[i] = a * Math.exp(-t * 11) * Math.min(1, t / 0.004);
  }
}

/** Rumore bianco: la materia prima di soffio e cerino */
function fruscia(d) {
  for (let i = 0; i < d.length; i++) d[i] = rumore();
}

;// ./src/js/modules/suoni.js
/**
 * Suoni — il fuoco che si sente camminando fra le candele, con Web Audio.
 *
 * Ognuna delle candele accese più vicine ha la sua voce: più è vicina più è forte
 * e nitida, e quando le si passa accanto scivola di lato. Da fermi scoppiettano
 * piano e di rado; camminando si muove l'aria e il crepitio si infittisce, correndo
 * le fiamme sventolano. Dall'alto resta il mormorio di tutte insieme.
 *
 * I nastri li scrive crepitio.js, subito: così al primo gesto non c'è attesa. I
 * browser non fanno partire l'audio prima: il contesto nasce con sveglia(), al
 * primo click, tap o tasto.
 */


const VOCI = 6;

function nastro(secondi, scrivi, canali = 1, sampleRate = 48000) {
  const b = new AudioBuffer({ length: Math.round(sampleRate * secondi), numberOfChannels: canali, sampleRate });
  for (let c = 0; c < canali; c++) scrivi(b.getChannelData(c), sampleRate);
  return b;
}

/**
 * @param {number} volume - da 0 a 1
 */
function creaSuoni(volume) {
  const [candela, aria, bianco] = [nastro(17, brucia), nastro(7, sventola), nastro(3, fruscia)];
  const quieta = nastro(23, (d, rate) => brucia(d, rate, 0.02));
  let ctx, uscita, eco, coro;
  let voci = [];
  let attivo = true;
  let prossimo = 0;

  // collega i nodi in fila e restituisce il primo
  function fila(...nodi) {
    nodi.reduce((a, b) => a.connect(b));
    return nodi[0];
  }

  const filtro = (type, frequency, Q = 0.7) => new BiquadFilterNode(ctx, { type, frequency, Q });
  const forza = gain => new GainNode(ctx, { gain });

  // un nastro che gira da un punto a caso: due voci non suonano mai uguali
  function gira(buffer, playbackRate) {
    const s = new AudioBufferSourceNode(ctx, { buffer, loop: true, playbackRate });
    s.start(0, Math.random() * buffer.duration);
    return s;
  }

  const verso = (parametro, valore, tempo = 0.06) => parametro.setTargetAtTime(valore, ctx.currentTime, tempo);

  // un colpo di fruscio: sale, sta, cala. pan: da -1 (sinistra) a 1
  function colpo(pan, { tipo, nota, Q, quanto, dopo = 0, sale, sta, cala }) {
    const t = ctx.currentTime + dopo;
    const g = forza(0);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(quanto, t + sale);
    g.gain.setTargetAtTime(0, t + sale + sta, cala);
    const s = gira(bianco, 1);
    const lato = new StereoPannerNode(ctx, { pan });
    fila(s, filtro(tipo, nota, Q), g, lato, uscita);
    lato.connect(eco);
    s.stop(t + sale + sta + cala * 7);
  }

  function accorda() {
    uscita = forza(attivo ? volume : 0);
    fila(uscita, new DynamicsCompressorNode(ctx, { threshold: -18, ratio: 8, attack: 0.001 }), ctx.destination);
    eco = new ConvolverNode(ctx, { buffer: nastro(0.6, stanza, 2, ctx.sampleRate) });
    fila(eco, forza(0.5), uscita);

    voci = Array.from({ length: VOCI }, (_, k) => {
      const passo = 0.85 + k * 0.07;
      const v = { passo, fuoco: gira(candela, passo), brio: forza(0), vento: forza(0), tono: filtro('lowpass', 2000), volume: forza(0), lato: new StereoPannerNode(ctx) };
      fila(gira(quieta, passo), forza(0.55), v.tono, v.volume, v.lato, uscita);
      fila(v.fuoco, v.brio, v.tono);
      fila(gira(aria, 0.8 + k * 0.09), v.vento, v.tono);
      v.lato.connect(eco);
      return v;
    });

    // tutte le altre, lontane: due nastri rallentati ai lati, soprattutto nell'eco
    coro = forza(0);
    [-0.6, 0.6].forEach(pan => fila(gira(candela, 0.75 - pan * 0.15), new StereoPannerNode(ctx, { pan }), coro));
    const lontano = filtro('lowpass', 2200);
    fila(coro, lontano, uscita);
    lontano.connect(eco);
  }

  return {
    /** Da chiamare dentro un gesto dell'utente */
    sveglia() {
      if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
      ctx = new AudioContext();
      document.addEventListener('visibilitychange', () => (document.hidden ? ctx.suspend() : ctx.resume()));
      accorda();
    },

    attiva(si) {
      attivo = si;
      if (ctx) verso(uscita.gain, si ? volume : 0, 0.08);
    },

    /**
     * Cosa c'è attorno a chi ascolta
     * @param {Array<{i, lontano, lato}>} vicine - le candele accese più vicine, al massimo VOCI
     * @param {number} corsa - quanto si va veloci, da 0 a 1
     * @param {number} altre - quanto si sentono tutte le altre, da 0 a 1
     */
    attorno(vicine, corsa, altre) {
      if (!ctx || ctx.currentTime < prossimo) return;
      prossimo = ctx.currentTime + 0.04;
      // una candela tiene la sua voce finché resta fra le vicine
      const nuove = vicine.filter(c => !voci.some(v => v.i === c.i));
      voci.forEach(v => {
        const c = vicine.find(c => c.i === v.i) ?? nuove.shift();
        v.i = c?.i;
        const quanto = c ? 1 / (1 + (c.lontano / 1.7) ** 2) : 0;
        verso(v.volume.gain, quanto * (3.8 + corsa));
        verso(v.brio.gain, Math.min(1, corsa * 10), 0.3); // basta un passo, e fermandosi si calma
        verso(v.vento.gain, corsa * 0.25);
        verso(v.fuoco.playbackRate, v.passo * (1 + corsa * 0.35), 0.2);
        verso(v.tono.frequency, 1200 + 9000 * quanto);
        if (c) verso(v.lato.pan, c.lato);
      });
      verso(coro.gain, altre, 0.3);
    },

    /** Un soffio, poi lo stoppino che sfrigola appena */
    spegni(pan) {
      if (!ctx) return;
      colpo(pan, { tipo: 'bandpass', nota: 720, Q: 0.9, quanto: 1, sale: 0.045, sta: 0.1, cala: 0.035 });
      colpo(pan, { tipo: 'highpass', nota: 3200, quanto: 0.03, sale: 0.05, sta: 0.12, cala: 0.22 });
    },

    /** Il cerino: sfrega, scatta, sibila */
    sfrega(pan) {
      if (!ctx) return;
      colpo(pan, { tipo: 'bandpass', nota: 2600, Q: 0.6, quanto: 0.24, sale: 0.012, sta: 0.05, cala: 0.012 });
      colpo(pan, { tipo: 'lowpass', nota: 7000, quanto: 0.24, dopo: 0.07, sale: 0.01, sta: 0.025, cala: 0.03 });
      colpo(pan, { tipo: 'bandpass', nota: 620, Q: 0.6, quanto: 0.2, dopo: 0.09, sale: 0.04, sta: 0.08, cala: 0.13 });
      colpo(pan, { tipo: 'highpass', nota: 4200, quanto: 0.028, dopo: 0.1, sale: 0.03, sta: 0.3, cala: 0.25 });
    },

    /** Lo stoppino prende: un piccolo sbuffo */
    accendi(pan) {
      if (ctx) colpo(pan, { tipo: 'lowpass', nota: 380, quanto: 0.5, sale: 0.02, sta: 0.02, cala: 0.06 });
    },
  };
}

;// ./src/js/modules/gesti.js
/**
 * Gesti — rotella, mouse, dita e tastiera tradotti in poche intenzioni.
 *
 *   avanza(px)      lungo il percorso: rotella, swipe verticale, frecce
 *   zoom(quanto)    pinch, Ctrl + rotella, tasti + e -; positivo si allontana
 *   tocca(x, y)     click o tap
 *   accendi(x, y)   pressione prolungata, e poi ogni spostamento
 *   lascia()        fine della pressione
 *   guarda(x, y)    il mouse si muove
 *   inizio()        tasto Home
 *   sali()          tasto Fine: vista dall'alto
 *   gesto()         un gesto qualunque: serve a sbloccare l'audio
 *
 * @param {Element} el - il blocco: rotella
 * @param {Element} stage - il canvas: mouse e dita
 * @param {Object} fai - una funzione per ogni intenzione
 */
const ATTESA = 220;      // ms prima che un click diventi una pressione
const TOLLERA = 8;       // px di tremolio della mano
const SOPRA = 48;        // px: il cerino sta più in alto del dito, che altrimenti lo copre

function ascolta(el, stage, fai) {
  // ------------------------------------------------------------ rotella

  const inModale = e => e.target.closest?.('dialog'); // con la modale aperta la scena sta ferma

  el.addEventListener('wheel', e => {
    if (inModale(e)) return;
    e.preventDefault();
    const px = e.deltaY * (e.deltaMode === 1 ? 16 : 1); // Firefox conta le righe
    const d = Math.sign(px) * Math.min(Math.abs(px), 160);
    if (e.ctrlKey) fai.zoom(d / 100); // il pinch del trackpad arriva così
    else fai.avanza(d);
  }, { passive: false });

  // Safari sul Mac ha eventi suoi per il pinch del trackpad
  let scala = 1;
  el.addEventListener('gesturestart', e => { e.preventDefault(); scala = 1; });
  el.addEventListener('gesturechange', e => {
    e.preventDefault();
    if (!dita.size) fai.zoom(Math.log2(scala / e.scale) * 0.8);
    scala = e.scale;
  });

  // ------------------------------------------------------------ mouse e dita

  const dita = new Map();
  let modo = null;     // attesa, scorri, accendi, pinch
  let timer, da, mosso, spinta, prima;

  const apertura = () => { const [a, b] = [...dita.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  const inizia = (x, y) => { modo = 'accendi'; fai.accendi(x, y); };
  function smetti() {
    clearTimeout(timer);
    if (modo === 'accendi') fai.lascia();
    modo = null;
  }

  stage.addEventListener('pointerdown', e => {
    if (e.button) return;
    if (e.pointerType === 'mouse') fai.gesto(); // con il dito l'audio si sblocca solo quando si alza
    stage.setPointerCapture(e.pointerId);
    dita.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (dita.size === 2) { smetti(); modo = 'pinch'; prima = apertura(); }
    if (dita.size > 1) return;
    da = { x: e.clientX, y: e.clientY };
    mosso = false;
    spinta = 0;
    modo = 'attesa';
    timer = setTimeout(() => inizia(da.x, da.y), ATTESA);
  });

  stage.addEventListener('pointermove', e => {
    const { clientX: x, clientY: y } = e;
    if (e.pointerType === 'mouse') fai.guarda(x, y);
    const dito = dita.get(e.pointerId);
    if (!dito) return;
    const dy = dito.y - y;
    dita.set(e.pointerId, { x, y });

    if (modo === 'pinch' && dita.size === 2) {
      const ora = apertura();
      fai.zoom(Math.log2(prima / ora) * 0.9);
      prima = ora;
    }
    // il mouse trascina il fuoco, il dito scorre: per accendere deve prima fermarsi
    mosso ||= Math.hypot(x - da.x, y - da.y) > TOLLERA;
    if (modo === 'attesa' && mosso) {
      clearTimeout(timer);
      if (e.pointerType === 'mouse') inizia(da.x, da.y);
      else modo = 'scorri';
    }
    if (modo === 'accendi' && e.pointerType === 'mouse') fai.accendi(x, y);
    else if (modo === 'accendi' && mosso) fai.accendi(x, y - SOPRA);
    if (modo === 'scorri') { fai.avanza(dy * 2.4); spinta = spinta * 0.7 + dy * 0.3; }
  });

  function su(e) {
    if (!dita.delete(e.pointerId)) return;
    fai.gesto();
    if (modo === 'attesa' && e.type === 'pointerup') fai.tocca(e.clientX, e.clientY);
    if (modo === 'scorri') fai.avanza(spinta * 26); // lo slancio del dito
    if (!dita.size || modo !== 'pinch') smetti();
  }
  stage.addEventListener('pointerup', su);
  stage.addEventListener('pointercancel', su);
  stage.addEventListener('contextmenu', e => e.preventDefault()); // la pressione lunga del touch

  // ------------------------------------------------------------ tastiera

  // come in un gioco: freccia su va avanti
  const TASTI = {
    ArrowUp: 240, ArrowRight: 240, PageUp: 700, ' ': 700,
    ArrowDown: -240, ArrowLeft: -240, PageDown: -700,
  };
  window.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || inModale(e)) return;
    if (e.key === ' ' && e.target.closest?.('button, a')) return; // lo spazio preme il pulsante
    if (e.key in TASTI) fai.avanza(TASTI[e.key]);
    else if (e.key === 'Home') fai.inizio();
    else if (e.key === 'End') fai.sali();
    else if (e.key === '+' || e.key === '-') fai.zoom(e.key === '-' ? 0.6 : -0.6);
    else return;
    e.preventDefault();
    fai.gesto();
  });
}

;// ./src/js/modules/fiamme.js
/**
 * Fiamme — di che colore diventa il fuoco con ogni elemento chimico.
 *
 * Una candela è gialla per la fuliggine, cioè carbonio incandescente. Un pizzico
 * di sale nella fiamma e il colore diventa quello del suo metallo: è il saggio
 * alla fiamma, e anche quello che colora i fuochi d'artificio. Il magnesio fa
 * eccezione: i suoi sali non colorano niente, è il metallo che brucia bianco.
 *
 * Per ogni elemento basta il colore della luce, in valori lineari e con il canale
 * più forte a 1: cuore e bordo della fiamma, cera e pavimento si ricavano da
 * quello negli shader.
 */
const FIAMME = {
  candle: [1, 0.6, 0.25],
  lithium: [1, 0.46, 0.5],
  sodium: [1, 0.8, 0.3],
  potassium: [1, 0.62, 0.94],
  calcium: [1, 0.47, 0.16],
  strontium: [1, 0.38, 0.25],
  barium: [0.68, 1, 0.5],
  copper: [0.46, 1, 0.92],
  iron: [1, 0.8, 0.52],
  magnesium: [0.68, 0.85, 1],
};

;// ./src/js/modules/candlelight.js
/**
 * QPC Candlelight — un viale di candele accese da percorrere con la rotella:
 * dall'alto le candele scrivono un numero.
 *
 * Markup atteso (consigli, pulsanti e colori sono facoltativi):
 *   <section class="qpc-candlelight">
 *     <canvas class="qpc-candlelight__stage"></canvas>
 *     <ul class="qpc-candlelight__hints"><li class="qpc-candlelight__hint" data-hint="scroll">…</li></ul>
 *     <div class="qpc-candlelight__controls"><button data-action="overview">…</button></div>
 *     <div class="qpc-candlelight__flames" popover><button data-flame="copper">…</button></div>
 *   </section>
 *
 * Qui c'è la regia: dove sta la camera, quali candele sono accese, cosa fanno
 * gesti e pulsanti. Le immagini le fa scena.js.
 */






const ROTELLA = 0.035;      // unità di percorso per ogni px di rotella
const VANTAGGIO = 14;       // la camera insegue la rotella da non più lontano: è la sua velocità massima
const ACCENSIONE = 3.4;     // secondi per accendere tutte le candele, all'inizio
const ONDA = 1.8;           // secondi perché un colore nuovo arrivi alla candela più lontana
const FINE = 0.96;          // scendendo dall'alto si torna poco prima della fine, non sull'ultimo punto
const PIXEL = 3.4e6;        // oltre questi px il canvas non cresce: con questa luce non si nota
const PULSANTI = 128;       // px occupati in basso da consigli e pulsanti

/**
 * Accende le candele
 * @param {Object} [opts]
 * @param {string} [opts.text='2027'] - cifre disegnate dalle candele
 * @param {string} [opts.flame='candle'] - colore della fiamma: un elemento di fiamme.js, o 'mix' per averli tutti
 * @param {number} [opts.flicker=1] - tremolio delle fiamme; 0 = ferme
 * @param {number} [opts.smoke=1] - fumo; 0 = spento
 * @param {number} [opts.roughness=0.5] - ruvidità del pavimento: 0 specchio, 1 molto ruvido
 * @param {number} [opts.volume=0.6] - suoni; 0 = parte muto
 * @param {Element} [opts.el] - .qpc-candlelight (default: il primo della pagina)
 * @returns {Element} el; la scena si pilota da el.qpcCandlelight:
 *   go(0-1), start(), overview(), flame('copper'), sound(false)
 */
function createCandlelight({
  text = '2027',
  flame = 'candle',
  flicker = 1,
  smoke = 1,
  roughness = 0.5,
  volume = 0.6,
  el,
} = {}) {
  // qui dentro e non in cima al file: su CodePen THREE arriva dopo script.js
  const { clamp, degToRad, radToDeg, smoothstep, smootherstep } = THREE.MathUtils;

  let stage;
  if (!el) mos('.qpc-candlelight', c => { el ||= c; }); // il primo della pagina
  mos('.qpc-candlelight__stage', c => { stage ||= c; }, el);

  const rm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const scena = creaScena(stage);
  const { uniform } = scena;
  const suoni = creaSuoni(volume || 0.6); // con 0 si parte muti, ma il pulsante li accende
  const camera = new THREE.PerspectiveCamera(48, 1, 0.05, 400);

  const cifre = String(text).replace(/\D/g, ''); // si disegnano solo le cifre
  let mondo;            // candele e percorso
  let dati;             // base, vivo e tinta: quello che gli shader sanno di ogni candela
  let accese = [];
  let tempo = 0;

  // ------------------------------------------------------------ inquadrature

  // dove si va e dove si è: s lungo il percorso (0-1), q in quota (0 fra le candele, 1 dall'alto)
  const va = { s: 0, q: 0 };
  const qui = { s: 0, q: 0, vs: 0, vq: 0 };
  const mouse = { x: 0, y: 0 };   // da -1 a 1
  const testa = { x: 0, y: 0 };   // segue il mouse in ritardo
  let volo = null;                // passaggio guidato da un'inquadratura all'altra

  const posa = () => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 48, alto: 0 });
  function copia(da, a) {
    a.p.copy(da.p);
    a.q.copy(da.q);
    return Object.assign(a, { fov: da.fov, alto: da.alto });
  }
  const [bassa, alta, misto, finale] = [posa(), posa(), posa(), posa()];
  const [vA, vB, giro, matrice] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Euler(0, 0, 0, 'YXZ'), new THREE.Matrix4()];
  const SU = new THREE.Vector3(0, 1, 0);

  // fra le candele: lo sguardo anticipa la curva, un po' verso il basso
  function corridoio() {
    mondo.percorso.getPointAt(qui.s, bassa.p);
    mondo.percorso.getTangentAt(Math.min(1, qui.s + 2.4 / mondo.lungo), vA);
    const sotto = 14 + (bassa.p.y - mondo.sguardo) * 5;
    giro.set(degToRad(-sotto - testa.y * 3), Math.atan2(-vA.x, -vA.z) - testa.x * 0.12, 0);
    bassa.q.setFromEuler(giro);
    // in verticale il campo si allarga, altrimenti le file resterebbero fuori
    bassa.fov = Math.max(48, radToDeg(2 * Math.atan(Math.tan(degToRad(17)) / camera.aspect)));
  }

  // dall'alto: abbastanza lontano da vedere tutto il numero, nello spazio sopra i pulsanti
  function dallAlto() {
    const fov = 28, piega = degToRad(34);
    const tan = Math.tan(degToRad(fov / 2));
    const { larga: w, alta: h } = mondo;
    const libero = 1 - PULSANTI / stage.clientHeight;
    const lontano = h / 2 * Math.sin(piega)
      + Math.max(w / 2 / (tan * camera.aspect * 0.9), h / 2 * Math.cos(piega) / (tan * libero * 0.86));
    alta.p.set(testa.x * lontano * 0.05, Math.cos(piega) * lontano, Math.sin(piega) * lontano - testa.y * lontano * 0.05);
    vA.set(0, 0, lontano * tan * (1 - libero) / Math.cos(piega));
    alta.q.setFromRotationMatrix(matrice.lookAt(alta.p, vA, SU));
    Object.assign(alta, { fov, alto: 1 });
  }

  // da un'inquadratura all'altra. La velocità cresce con la quota: vicino alle
  // candele la camera parte piano, in alto corre, e all'occhio sembra costante
  function mescola(a, b, t, dove) {
    const r = b.p.y / a.p.y;
    const k = Math.abs(r - 1) < 0.02 ? t : (r ** t - 1) / (r - 1);
    // a parità di quota si passa sopra le candele, non in mezzo
    const arco = Math.hypot(b.p.x - a.p.x, b.p.z - a.p.z) * 0.22 * Math.min(r, 1 / r);
    dove.p.lerpVectors(a.p, b.p, k);
    dove.p.y += Math.sin(Math.PI * t) * arco;
    dove.q.slerpQuaternions(a.q, b.q, t);
    dove.fov = a.fov + (b.fov - a.fov) * t;
    dove.alto = a.alto + (b.alto - a.alto) * t;
    return dove;
  }

  // molla smorzata: parte piano, arriva piano e si può interrompere quando si vuole
  function insegui(k, tempoMolla, dt) {
    const w = 2 / tempoMolla, x = w * dt;
    const e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    const d = qui[k] - va[k];
    const v = (qui['v' + k] + w * d) * dt;
    qui['v' + k] = (qui['v' + k] - w * v) * e;
    qui[k] = clamp(va[k] + (d + v) * e, 0, 1);
  }

  // si parte da dove la camera è adesso, ovunque sia
  function vola(s, q, durata) {
    const parti = () => {
      volo = rm.matches ? null : { da: copia(finale, posa()), t: 0, durata };
      Object.assign(va, { s, q });
      Object.assign(qui, { s, q, vs: 0, vq: 0 });
      premi('overview', q === 1);
    };
    if (!rm.matches) return parti();
    // movimento ridotto: niente volo, una dissolvenza (una alla volta)
    if (el.classList.contains('is-fading')) return;
    el.classList.add('is-fading');
    setTimeout(() => { parti(); el.classList.remove('is-fading'); }, 350);
  }

  const inizio = () => vola(0, 0, 3.4);
  const sali = () => vola(Math.min(va.s, FINE), 1, 4.6);
  const scendi = () => vola(va.s, 0, 3.6);

  // ------------------------------------------------------------ candele

  // ferme al loro posto finché lo schermo non passa da largo a stretto
  function allestisci() {
    const colonne = camera.aspect < 1 && cifre.length > 2 ? Math.ceil(cifre.length / 2) : cifre.length;
    if (mondo?.colonne === colonne) return;
    mondo = { ...disponi(cifre, colonne), colonne };
    dati = scena.disponi(mondo);
    if (colore) tingi(0);
    // girando il telefono le candele spente restano spente
    const pronte = rm.matches || tempo > ACCENSIONE;
    accese = mondo.candele.map((_, i) => accese[i] ?? pronte);
    accese.forEach((si, i) => { dati.vivo[i * 4] = si ? 1 : 0; });
    const primo = Math.min(...mondo.candele.map(c => c.ordine));
    mondo.fila = pronte ? [] : mondo.candele.map((c, i) => [c.ordine - primo, i]).sort((a, b) => a[0] - b[0]);
  }

  // la candela sotto il puntatore: fra quelle colpite la più vicina, altrimenti
  // quella sfiorata di meno entro il margine
  function sotto(x, y, margine) {
    const { left, top, width: w, height: h } = stage.getBoundingClientRect();
    const fuoco = h / 2 / Math.tan(degToRad(camera.fov / 2));
    let scelta = -1, voto = Infinity;
    mondo.candele.forEach((c, i) => {
      vA.set(c.x, 0, c.z).applyMatrix4(camera.matrixWorldInverse);
      const lontano = -vA.z;
      if (lontano < 0.3) return; // alle spalle
      vA.applyMatrix4(camera.projectionMatrix);
      vB.set(c.x, c.h + 0.6, c.z).project(camera);
      // distanza dal segmento che va dal piede alla punta della fiamma, in px
      const ax = (vA.x + 1) / 2 * w + left, ay = (1 - vA.y) / 2 * h + top;
      const bx = (vB.x + 1) / 2 * w + left - ax, by = (1 - vB.y) / 2 * h + top - ay;
      const t = clamp(((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by), 0, 1);
      const d = Math.hypot(ax + bx * t - x, ay + by * t - y) - c.r / lontano * fuoco;
      const v = d < 0 ? lontano : 1e4 + d;
      if (d < margine && v < voto) { voto = v; scelta = i; }
    });
    return scelta;
  }

  const lato = x => clamp(x / window.innerWidth * 2 - 1, -1, 1) * 0.7; // da che parte viene il suono

  // un click spegne; se è già spenta arriva un cerino e la riaccende
  function tocca(x, y) {
    const i = sotto(x, y, 22);
    if (i < 0) return;
    if (!accese[i]) return sfrega(x, y, i);
    accese[i] = false;
    dati.vivo[i * 4 + 1] = tempo; // da qui parte il fumo
    suoni.spegni(lato(x));
    fatto('out');
  }

  // ------------------------------------------------------------ cerino

  // sta in mano finché si preme, e accende le candele che incontra
  let cerino = null;            // dove punta la mano (x, y), su quale candela sta e fino a quando; solo: non lo tiene nessuno
  let [entra, chino, grande] = [0, 0, 1]; // quanto è in scena, quanto è piegato sullo stoppino, quanto è grande
  const punta = new THREE.Vector3();
  const [RITTO, PIEGATO] = [new THREE.Vector3(0.5, -0.82, 0.28), new THREE.Vector3(0.8, 0.16, 0.58)]; // verso la mano, visto dalla camera

  function sfrega(x, y, su = -1) {
    if (cerino?.solo) appicca(cerino.su); // quello di prima non fa in tempo ad arrivare
    cerino = { x, y, su, solo: su >= 0, fino: su < 0 ? 0 : tempo + 0.9 };
    suoni.sfrega(lato(x));
  }

  function appicca(i) {
    if (accese[i]) return;
    accese[i] = true;
    suoni.accendi(lato(cerino.x));
    fatto('lit');
  }

  function accendi(x, y) {
    if (!cerino || cerino.solo) sfrega(x, y);
    const { x: x0, y: y0 } = cerino;
    const passi = Math.ceil(Math.hypot(x - x0, y - y0) / 12) || 1;
    for (let k = 1; k <= passi; k++) { // anche se la mano è veloce non se ne salta una
      const i = sotto(x0 + (x - x0) * k / passi, y0 + (y - y0) * k / passi, 20);
      if (i < 0 || accese[i]) continue;
      appicca(i);
      Object.assign(cerino, { su: i, fino: tempo + 0.35 });
    }
    Object.assign(cerino, { x, y });
    stage.style.cursor = 'none';
  }

  // dove sta la capocchia: sullo stoppino da accendere, oppure a portata di mano
  function mano(c) {
    if (c) return vA.set(c.x, c.h + 0.1, c.z);
    const { left, top, width: w, height: h } = stage.getBoundingClientRect();
    vA.set((cerino.x - left) / w * 2 - 1, 1 - (cerino.y - top) / h * 2, 0.5).unproject(camera).sub(camera.position).normalize();
    // fra le candele è vicina agli occhi, davanti a tutto; dall'alto appena sopra le fiamme
    const lontano = Math.max(0.9, vA.y < -0.1 ? (camera.position.y - 2.6) / -vA.y : 0);
    return vA.multiplyScalar(lontano).add(camera.position);
  }

  function muoviCerino(dt) {
    const { base, vivo } = dati, k = mondo.candele.length * 4;
    const piano = svelto => (rm.matches ? 1 : 1 - Math.exp(-dt * svelto));
    if (cerino && tempo > cerino.fino) {
      if (cerino.solo) cerino = null;
      else cerino.su = -1;
    }
    if (cerino && !cerino.solo) accendi(cerino.x, cerino.y); // la mano è ferma, ma forse si cammina
    if (cerino) {
      const c = mondo.candele[cerino.su];
      punta.lerp(mano(c), entra < 0.02 ? 1 : piano(18));
      const lontano = punta.distanceTo(camera.position);
      const giusto = Math.max(lontano / 26, c ? 0.85 : Math.min(0.7, lontano * 0.29));
      grande += (giusto - grande) * (entra < 0.02 ? 1 : piano(18));
      chino += ((c ? 1 : 0) - chino) * (entra < 0.02 ? 1 : piano(12));
      if (c && entra > 0.85) appicca(cerino.su);
    }
    entra += ((cerino ? 1 : 0) - entra) * piano(9);
    vivo[k] += ((cerino ? 1 : 0) - vivo[k]) * piano(cerino ? 12 : 16);
    vivo[k + 1] = entra;
    vivo[k + 2] = grande;
    // entra ed esce dalla parte della mano
    const gambo = uniform.uGambo.value.lerpVectors(RITTO, PIEGATO, chino).normalize().applyQuaternion(camera.quaternion);
    vB.copy(punta).addScaledVector(gambo, (1 - entra) * 1.6 * grande);
    base.set([vB.x, vB.z, 0, vB.y - 0.06], k);
  }

  // ------------------------------------------------------------ colore

  let colore;           // l'elemento scelto
  let mete, quando;     // per ogni candela: il colore a cui va e il momento in cui comincia. In fondo il cerino, che cambia subito

  const css = c => c.map(v => Math.round(255 * v ** (1 / 2.2))).join(' ');

  // il colore nuovo parte da dove si è e corre lungo il percorso
  function tingi(durata) {
    const elementi = Object.values(FIAMME).slice(1);
    const da = qui.q > 0.5 ? 0 : qui.s;
    const n = mondo.candele.length;
    mete = Array.from({ length: n + 1 }, (_, i) => FIAMME[colore] ?? (i < n ? elementi[i % elementi.length] : FIAMME.candle));
    quando = mondo.candele.map(c => tempo + durata * Math.abs(c.ordine - da) ** 0.6);
    if (!durata) mete.forEach((c, i) => dati.tinta.set(c, i * 3));
  }

  function colora(nome) {
    if (nome !== 'mix' && !FIAMME[nome]) return;
    colore = nome;
    tingi(rm.matches ? 0 : ONDA);
    el.style.setProperty('--glow', css(FIAMME[nome] ?? FIAMME.candle)); // anche i pulsanti cambiano tinta
    mos('[data-flame]', b => b.setAttribute('aria-pressed', String(b.dataset.flame === nome)), el);
  }

  function sfuma(dt) {
    const quanto = 1 - Math.exp(-dt * 6);
    mete.forEach((c, i) => {
      if (tempo < quando[i]) return;
      for (let k = 0; k < 3; k++) dati.tinta[i * 3 + k] += (c[k] - dati.tinta[i * 3 + k]) * quanto;
    });
  }

  // ------------------------------------------------------------ orecchie

  const orecchio = new THREE.Vector3();
  let corsa = 0;        // quanto si va veloci, da 0 a 1

  function senti(dt, quante) {
    const { x, y, z } = camera.position;
    corsa += (Math.min(1, orecchio.distanceTo(camera.position) / dt / 12) - corsa) * (1 - Math.exp(-dt * 7));
    orecchio.copy(camera.position);
    const [dx, , dz] = camera.matrixWorld.elements; // la destra di chi guarda
    const vicine = [];
    mondo.candele.forEach((c, i) => {
      const lontano = Math.hypot(c.x - x, c.h + 0.3 - y, c.z - z);
      if (accese[i] && lontano < 9) vicine.push({ i, lontano, lato: ((c.x - x) * dx + (c.z - z) * dz) / lontano * 0.85 });
    });
    vicine.sort((a, b) => a.lontano - b.lontano);
    suoni.attorno(vicine.slice(0, (/* inlined export .VOCI */6)), corsa ** 1.5, quante / accese.length * (0.03 + 0.08 * finale.alto));
  }

  // ------------------------------------------------------------ pulsanti e consigli

  const premi = (azione, si) => mos(`[data-action="${azione}"]`, b => b.setAttribute('aria-pressed', String(si)), el);

  let audio = volume > 0;
  function suona(si) {
    audio = si;
    suoni.attiva(si);
    premi('sound', si);
  }

  // un consiglio alla volta: quando il gesto è stato fatto si passa al prossimo
  let consigli = [];
  mos('.qpc-candlelight__hint', li => consigli.push(li), el);
  function fatto(nome) {
    consigli.forEach(li => li.classList.remove('is-active'));
    consigli = consigli.filter(li => li.dataset.hint !== nome);
    consigli[0]?.classList.add('is-active');
  }

  const azioni = {
    overview: () => (va.q === 1 ? scendi() : sali()),
    start: inizio,
    sound: () => suona(!audio),
  };
  mos('[data-action]', b => b.addEventListener('click', () => { suoni.sveglia(); azioni[b.dataset.action](); }), el);
  mos('[data-flame]', (b, n) => {
    b.style.setProperty('--n', n); // aprendo il pannello si accendono in fila
    // più carico della luce: è il colore che la fiamma ha sul bordo
    const c = FIAMME[b.dataset.flame];
    if (c) b.style.setProperty('--flame', css(c.map(v => v ** 2.5)));
    b.addEventListener('click', () => { suoni.sveglia(); colora(b.dataset.flame); });
  }, el);

  // il click che chiude i colori non deve anche spegnere una candela
  let chiuso = 0;
  mos('.qpc-candlelight__flames', p => p.addEventListener('beforetoggle', e => { if (e.newState === 'closed') chiuso = performance.now(); }), el);

  ascolta(el, stage, {
    gesto: suoni.sveglia,
    tocca(x, y) {
      let aperto = false;
      mos('.qpc-candlelight__flames:popover-open', () => { aperto = true; }, el);
      if (!aperto && performance.now() - chiuso > 100) tocca(x, y);
    },
    accendi,
    lascia() {
      if (!cerino?.solo) cerino = null;
      stage.style.cursor = '';
    },
    guarda(x, y) {
      mouse.x = x / window.innerWidth * 2 - 1;
      mouse.y = y / window.innerHeight * 2 - 1;
      if (!cerino || cerino.solo) stage.style.cursor = sotto(x, y, 12) < 0 ? '' : 'pointer';
    },
    inizio,
    sali,
    avanza(px) {
      if (volo && volo.t < 0.75) return;
      // dall'alto si torna giù; dopo il finale solo scorrendo indietro
      if (va.q === 1) { if (px < 0 || va.s < FINE) scendi(); return; }
      const lungo = VANTAGGIO / mondo.lungo;
      va.s = clamp(clamp(va.s + px * ROTELLA / mondo.lungo, qui.s - lungo, qui.s + lungo), 0, 1);
      if (va.s > 0.02) fatto('scroll');
    },
    zoom(quanto) {
      va.q = clamp(va.q + quanto * 0.5, 0, 1);
      premi('overview', va.q === 1);
    },
  });

  // ------------------------------------------------------------ misure

  let densita = 1;      // scende se il dispositivo non tiene il passo
  let cambiato = false; // misure nuove, da applicare al prossimo fotogramma: così il canvas non lampeggia

  function misura() {
    cambiato = false;
    const { clientWidth: w, clientHeight: h } = el;
    if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio, 2, Math.sqrt(PIXEL / (w * h))) * densita;
    camera.aspect = w / h;
    scena.misura(Math.round(w * dpr), Math.round(h * dpr));
    allestisci();
  }

  // ogni 30 fotogrammi: se per due volte sono lenti si tolgono pixel. Se non
  // serve a niente il freno non è la scheda video, e si torna indietro
  const ritmo = { n: 0, somma: 0, lenti: 0, prima: 0, fermo: false };
  function regola(dt) {
    ritmo.somma += dt;
    if (++ritmo.n < 30) return;
    const media = ritmo.somma / ritmo.n;
    ritmo.n = ritmo.somma = 0;
    if (ritmo.fermo || document.hidden) return;
    if (ritmo.prima && media > ritmo.prima * 0.92) {
      densita /= 0.78;
      ritmo.fermo = true;
      return misura();
    }
    ritmo.prima = 0;
    ritmo.lenti = media > 1 / 48 ? ritmo.lenti + 1 : 0;
    if (ritmo.lenti < 2 || densita < 0.5) return;
    densita *= 0.78;
    ritmo.prima = media;
    misura();
  }

  // ------------------------------------------------------------ fotogramma

  let prima = performance.now();
  function passo(ora) {
    requestAnimationFrame(passo);
    const vero = (ora - prima) / 1000;
    if (vero <= 0) return; // Firefox e Safari possono dare lo stesso orario a due fotogrammi: la velocità sarebbe 0/0
    const dt = Math.min(vero, 0.05); // dopo una pausa non salta
    prima = ora;
    tempo += dt;
    if (cambiato) misura();
    if (tempo > 1.5) regola(vero);

    // all'inizio le candele si accendono una dopo l'altra, lungo il percorso:
    // piano quelle davanti agli occhi, poi sempre più in fretta
    while (mondo.fila[0]?.[0] <= Math.max(0, (tempo - 0.2) / (ACCENSIONE - 0.2)) ** 3) accese[mondo.fila.shift()[1]] = true;
    let quante = 0;
    accese.forEach((si, i) => {
      quante += si ? 1 : 0;
      dati.vivo[i * 4] += ((si ? 1 : 0) - dati.vivo[i * 4]) * (1 - Math.exp(-dt * (si ? 5 : 14)));
    });
    // camera
    const mossa = rm.matches ? 0 : 1 - Math.exp(-dt * 2.6);
    testa.x += (mouse.x - testa.x) * mossa;
    testa.y += (mouse.y - testa.y) * mossa;
    insegui('s', rm.matches ? 0.12 : 0.5, dt);
    insegui('q', rm.matches ? 0.12 : 0.45, dt);
    // in fondo al percorso la camera sale da sola e svela il numero
    if (va.s === 1 && qui.s > 0.99 && va.q === 0 && !volo) sali();
    corridoio();
    dallAlto();
    let scelta = mescola(bassa, alta, smoothstep(qui.q, 0, 1), misto);
    if (volo) {
      volo.t = Math.min(1, volo.t + dt / volo.durata);
      scelta = mescola(volo.da, misto, smootherstep(volo.t, 0, 1), finale);
      if (volo.t === 1) volo = null;
    }
    copia(scelta, finale);
    camera.position.copy(finale.p);
    camera.quaternion.copy(finale.q);
    camera.fov = finale.fov;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    muoviCerino(dt);
    sfuma(dt);
    senti(dt, quante);
    uniform.uTremolio.value = rm.matches ? 0 : flicker * (1 + corsa); // correndo si muove l'aria
    uniform.uFumo.value = rm.matches ? 0 : smoke;

    scena.disegna(camera, tempo, finale.alto);
  }

  // ------------------------------------------------------------ avvio

  uniform.uRuvido.value = 0.2 * roughness;
  suona(audio);
  fatto();
  misura();
  colora(FIAMME[flame] || flame === 'mix' ? flame : 'candle');
  tingi(0);
  new ResizeObserver(() => { cambiato = true; }).observe(el);
  requestAnimationFrame(passo);
  el.classList.add('is-ready');

  el.qpcCandlelight = {
    go: s => vola(clamp(s, 0, 1), 0, 3),
    start: inizio,
    overview: sali,
    flame: colora,
    sound: suona,
  };

  return el;
}

;// ./src/js/modules/info.js
/**
 * Info — icona in alto a destra che apre una modale con il link al repo.
 *
 * Markup atteso:
 *   <div class="qpc-info">
 *     <button class="qpc-info__toggle">…</button>
 *     <dialog class="qpc-info__modal">…</dialog>
 *   </div>
 *
 * La modale è un <dialog> nativo: Esc e il tasto × la chiudono da soli.
 */
function initInfo() {
  mos('.qpc-info', root => {
    mos('.qpc-info__modal', modal => {
      mos('.qpc-info__toggle', toggle => toggle.addEventListener('click', () => modal.showModal()), root);

      // click sul fondo, fuori dal riquadro: chiude
      modal.addEventListener('click', e => { if (e.target === modal) modal.close(); });

      // con la modale aperta tastiera e rotella restano alla modale
      ['keydown', 'wheel'].forEach(type => modal.addEventListener(type, e => e.stopPropagation()));
    }, root);
  });
}

;// ./src/js/app.js
/**
 * QPC Candlelight — entry point
 */



/**
 * API pubblica
 *
 * @example
 * QPC.candlelight({ text: '2027', flame: 'candle' });
 */
window.QPC = { candlelight: createCandlelight };

/**
 * Funzione helper globale per il DOM
 * Permette iterazione facile sugli elementi DOM
 *
 * @param {string|Element} selectorOrElement - Selettore CSS o elemento DOM
 * @param {Function} callback - Funzione da eseguire su ogni elemento (riceve el, index)
 * @param {Element} [context=document] - Contesto in cui cercare (opzionale)
 *
 * @example
 * mos('.my-class', el => el.classList.add('active'));
 * mos('.my-class', (el, index) => console.log(index, el));
 * mos('.child', el => console.log(el), parentElement);
 */
window.mos = function (selectorOrElement, callback, context = document) {
  let elements = [];

  if (typeof selectorOrElement === 'string') {
    elements = context.querySelectorAll(selectorOrElement);
  } else if (selectorOrElement instanceof Element || selectorOrElement === document) {
    elements = [selectorOrElement];
  } else {
    return;
  }

  if (typeof callback !== 'function') {
    return;
  }

  elements.forEach((el, index) => callback(el, index));
};

/**
 * DOM Ready handler
 */
document.addEventListener('DOMContentLoaded', () => {

  /**
   * Initialize multiple functions sequentially
   * @param {Function[]} functions - Array of functions to execute
   */
  function initCode(functions) {
    functions.forEach(fn => {
      try { fn(); } catch (e) { console.warn('[QPC] Init error in', fn.name || 'anonymous', e); }
    });
  }

  initCode([initInfo]);
});

/******/ })()
;