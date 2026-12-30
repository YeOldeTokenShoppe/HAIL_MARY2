"use client";
// The desktop way around /trade. The pitch and the LT TV shows are three cubicle partitions along the bottom,
// made like the ones in the room: slate, a purple neon edge, a nameplate and a photo pinned to them. They have
// equal weight. Team chat is minor, so it is a word in the corner beside More (Michelle, Dec 28, 2026).
// Phones have TradeNavMenu instead. While a pitch is on, none of this shows: a stray click used to end the game.
import React, { useEffect, useRef, useState } from "react";
import { onPitcherChange, pitcherPortrait } from "@/game/terminal-traders/press/pitchers";
import { loadFund, pitchesHeard } from "@/game/terminal-traders/press/fund";
import { loadCases } from "@/game/terminal-traders/press/cases";
import { casesSolved } from "./press/CaseProgress";
import { SHOWS } from "@/content/lt-tv";
import useNewEpisodes from "./useNewEpisodes";

const PLACES = [
  { path: "/fountain", label: "Home" },
  { path: "/hailmary", label: "Hail Mary" },
  { path: "/exlibris", label: "Ex Libris" },
];
// Each show's hosts. A show without a picture gets a partition with none.
const PHOTOS = { news: "/lttv-news.webp", morality: "/lttv-morality.webp" };

/** The newest episode that can be played, so the partition changes by itself when one is added. */
const featured = SHOWS.map((show) => {
  const playable = show.episodes.map((episode, index) => ({ episode, index })).filter(({ episode }) => episode.playable);
  playable.sort((a, b) => String(b.episode.airDate).localeCompare(String(a.episode.airDate))
    || Number(b.episode.number) - Number(a.episode.number));
  return playable[0] ? { show, ...playable[0] } : null;
}).filter(Boolean).slice(0, 2);

const minutes = (runtime) => {
  const [m, s] = String(runtime).split(":").map(Number);
  return Number.isFinite(m) ? `${Math.max(1, Math.round(m + (s || 0) / 60))}\u00a0min` : null;
};

export default function DesktopTradeNav({
  hidden = false, quiet = false, onTv = false, beside = false, onPlay, onShow, onLeaveTv, onChat, onGo,
}) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const { isNew } = useNewEpisodes();
  // Whoever is up next. Read after mounting, because the server can't know.
  const [bot, setBot] = useState(null);
  useEffect(() => {
    const read = () => setBot(pitcherPortrait());
    read();
    return onPitcherChange(read);
  }, []);

  useEffect(() => {
    if (!open) return;
    const away = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("pointerdown", away);
    window.addEventListener("keydown", esc);
    return () => { window.removeEventListener("pointerdown", away); window.removeEventListener("keydown", esc); };
  }, [open]);
  // Read again each time they come back to the lobby. A first-time visitor sees what the game is instead.
  const [fund, setFund] = useState(null);
  useEffect(() => {
    if (hidden) { setOpen(false); return; }
    const saved = loadFund();
    setFund(pitchesHeard(saved) ? { left: saved.fund, solved: casesSolved(loadCases()) } : null);
  }, [hidden]);

  return (
    <>
      <style>{CSS}</style>
      <nav aria-label="Liminal Terminal" ref={box} inert={hidden || undefined}
           className={`dtn${hidden ? " off" : ""}${quiet ? " quiet" : ""}${beside ? " beside" : ""}`}>
        {onTv && <button type="button" onClick={onLeaveTv}>Back to the desks</button>}
        <button type="button" onClick={onChat}>Team chat</button>
        <button type="button" aria-expanded={open} aria-controls="dtn-more" onClick={() => setOpen((v) => !v)}>
          More
          <svg viewBox="0 0 10 6" width="11" height="7" aria-hidden="true"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
        </button>
        {open && (
          <div className="dtn-more" id="dtn-more">
            {PLACES.map(({ path, label }) => (
              <a key={path} href={path}
                 onClick={(e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); setOpen(false); onGo(path); }}>{label}</a>
            ))}
          </div>
        )}
      </nav>

      {!onTv && (
        <div className={`dtn-floor${hidden ? " off" : ""}`} inert={hidden || undefined}>
          <Partition plate="Pitch Bot" photo={bot} title="Hear a pitch"
                     line={fund === null ? "One deal, six points, your call." : <>Your fund: <strong>{fund.left}</strong><br />{fund.solved} cases solved</>} onClick={onPlay} />
          {featured.map(({ show, episode, index }) => (
            <Partition key={show.id} plate="LT TV" photo={PHOTOS[show.id]} title={show.title} fresh={isNew(episode)}
                       line={[episode.title, minutes(episode.runtime)].filter(Boolean).join(", ")}
                       onClick={() => onShow(show.id, index)} />
          ))}
        </div>
      )}
    </>
  );
}

function Partition({ plate, photo, title, line, fresh = false, onClick }) {
  return (
    <button type="button" className="dtn-wall" onClick={onClick}>
      <span className="dtn-photo">{photo && <img src={photo} alt="" />}</span>
      <span className="dtn-words">
        <span className="dtn-plate">{plate}</span>
        {fresh && <span className="dtn-new">New</span>}
        <b>{title}</b>
        <span className="dtn-line">{line}</span>
      </span>
    </button>
  );
}

const CSS = `
.dtn { position:fixed; top:18px; right:18px; z-index:1001; display:flex; align-items:center; gap:6px; height:44px;
  font-family:'Grenze Gotisch',serif; transition:opacity .3s ease; }
/* The music button keeps the corner. */
.dtn.beside { right:80px; }
.dtn button { display:inline-flex; align-items:center; gap:8px; height:44px; padding:0 14px; cursor:pointer;
  border:0; border-radius:6px; background:none; color:#f6f5f1; font:600 25px/1 'Grenze Gotisch',serif; white-space:nowrap;
  text-shadow:0 0 12px rgba(212,175,55,.75), 0 1px 3px #000; transition:color .15s ease, text-shadow .15s ease; }
.dtn button svg { margin-top:3px; }
.dtn button:hover, .dtn button[aria-expanded="true"] { color:#ffe08a; text-shadow:0 0 18px rgba(255,210,58,.95), 0 1px 3px #000; }
.dtn button:focus-visible, .dtn-more a:focus-visible, .dtn-wall:focus-visible { outline:3px solid #8ff0f0; outline-offset:3px; }
.dtn-more { position:absolute; top:50px; right:0; min-width:180px; padding:8px; border:2px solid #b14cff; border-radius:7px;
  background:#101822; }
.dtn-more a { display:block; padding:7px 12px; border-radius:4px; color:#f6f5f1; font-size:23px; line-height:1.25; text-decoration:none; }
.dtn-more a:hover { background:rgba(177,76,255,.28); }
.dtn.quiet { opacity:.4; }
.dtn.quiet:hover, .dtn.quiet:focus-within { opacity:1; }

.dtn-floor { position:fixed; left:50%; bottom:26px; z-index:40; transform:translateX(-50%); display:grid;
  grid-template-columns:repeat(3,minmax(0,1fr)); gap:16px; width:min(1120px, calc(100vw - 56px)); transition:opacity .3s ease; }
.dtn-wall { display:flex; align-items:center; gap:16px; min-width:0; padding:13px 16px 13px 14px; cursor:pointer; text-align:left;
  border:3px solid #b14cff; border-radius:8px; color:#fff; background:linear-gradient(180deg,#3d5068,#2b394c);
  box-shadow:0 10px 26px rgba(0,0,0,.6); transition:transform .18s ease, border-color .18s ease, box-shadow .18s ease; }
.dtn-wall:hover { transform:translateY(-5px); border-color:#d79bff; box-shadow:0 14px 30px rgba(0,0,0,.6), 0 0 26px rgba(177,76,255,.6); }
/* A print pinned to the wall, like the one clipped to the deal file. */
.dtn-photo { flex:none; width:92px; height:92px; padding:5px; background:#eef3ee; transform:rotate(-3deg);
  box-shadow:0 4px 9px rgba(0,0,0,.45); }
.dtn-wall:nth-child(2) .dtn-photo { transform:rotate(2deg); }
.dtn-photo img { display:block; width:100%; height:100%; object-fit:cover; background:#02100e; }
.dtn-words { display:block; min-width:0; }
.dtn-plate { display:inline-block; padding:3px 9px; background:#14171b; border-top:1px solid #6d6a52; border-bottom:1px solid #6d6a52;
  font:500 13px/1.3 'Gill Sans','Gill Sans MT',Calibri,sans-serif; }
.dtn-new { display:inline-block; margin-left:8px; padding:3px 7px; border-radius:3px; background:#ef62dc; color:#1b0716;
  font:700 12px/1.3 'Gill Sans','Gill Sans MT',Calibri,sans-serif; }
.dtn-wall b { display:block; margin:8px 0 4px; font:700 18px/1.15 'Orbitron',sans-serif; text-wrap:balance; }
.dtn-line { display:block; color:#dbe5ef; font:14px/1.35 'IoskeleyMono','Courier New',monospace; }
.dtn-line strong { color:#ffd23a; font:800 20px/1 'Orbitron',sans-serif; }
.dtn.off, .dtn-floor.off { opacity:0; pointer-events:none; }
.dtn-floor.off * { pointer-events:none; }
@media (max-width:1080px) { .dtn-photo { width:66px; height:66px; } .dtn-wall { gap:11px; padding:10px; } .dtn-wall b { font-size:15px; } .dtn-line { font-size:13px; } }
@media (max-height:640px) { .dtn-floor { bottom:12px; } .dtn-photo { width:58px; height:58px; } .dtn-line { display:none; } }
@media (prefers-reduced-motion:reduce) { .dtn, .dtn-floor, .dtn-wall { transition:none; } .dtn-wall:hover { transform:none; } }
`;
