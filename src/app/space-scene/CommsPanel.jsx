"use client";

// Radio to mission control. The look follows src/components/CommsPanel.jsx.

import { useEffect, useRef, useState } from "react";
import { Share_Tech_Mono } from "next/font/google";
import { SignInButton, useUser } from "@clerk/nextjs";
import styles from "./comms.module.css";

// Geo, the original panel's font, draws 0, 8 and 9 like letters, so "GR80" and the
// message count were hard to read. It stays on the title only.
const mono = Share_Tech_Mono({ subsets: ["latin"], weight: "400" });

const CREW = [
  { id: "gr80", name: "Saint GR80", image: "/thumbnail_gr80.png", hello: "channel open. go ahead." },
  { id: "connor", name: "Connor", image: "/thumbnail_connor.png", hello: "who gave YOU this frequency?" },
];
const MAX_MESSAGE = 280;
const PROBLEMS = {
  limit: "That's all your free messages for today. The channel reopens at midnight UTC.",
  "sign-in-required": "Sign in to use the radio.",
  offline: "Mission control is off the air right now.",
};

export default function CommsPanel({ onClose }) {
  const { isLoaded, isSignedIn } = useUser();
  const [active, setActive] = useState(0);
  const [talks, setTalks] = useState({ gr80: [], connor: [] });
  const [draft, setDraft] = useState("");
  const [waiting, setWaiting] = useState(null);
  const [problem, setProblem] = useState(null);
  const [left, setLeft] = useState(null);
  const dialog = useRef(null);
  const log = useRef(null);
  const crew = CREW[active];
  const talk = talks[crew.id];

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);
  useEffect(() => {
    if (!isSignedIn) return;
    fetch("/api/space-comms")
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => data && setLeft(data.left))
      .catch(() => {});
  }, [isSignedIn]);
  useEffect(() => {
    log.current.scrollTop = log.current.scrollHeight;
  }, [talk, waiting, problem]);

  const send = async (event) => {
    event.preventDefault();
    const content = draft.trim();
    if (!content || waiting) return;
    const { id } = crew;
    const before = talks[id];
    const messages = [...before, { role: "user", content }];
    setTalks((all) => ({ ...all, [id]: messages }));
    setDraft("");
    setProblem(null);
    setWaiting(id);
    try {
      const response = await fetch("/api/space-comms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ crew: id, messages }),
      });
      const data = await response.json().catch(() => ({}));
      if (typeof data.left === "number") setLeft(data.left);
      if (!response.ok) throw new Error(data.error);
      setTalks((all) => ({ ...all, [id]: [...messages, { role: "assistant", content: data.reply }] }));
    } catch (error) {
      // Put the message back so it isn't lost.
      setTalks((all) => ({ ...all, [id]: before }));
      setDraft(content);
      setProblem(PROBLEMS[error.message] ?? "Interference on the line. Try sending that again.");
    } finally {
      setWaiting(null);
    }
  };

  return (
    <dialog
      ref={dialog}
      className={`${styles.panel} ${mono.className}`}
      aria-label="Hail Mary comms"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialog.current) onClose();
      }}
    >
      <div className={styles.frame}>
        <header className={styles.top}>
          <h2>{"// Hail Mary comms"}</h2>
          <button type="button" onClick={onClose} aria-label="Close comms">×</button>
        </header>
        <div className={styles.crew} role="tablist">
          {CREW.map((member, i) => (
            <button
              key={member.id}
              type="button"
              role="tab"
              aria-selected={i === active}
              onClick={() => {
                setActive(i);
                setProblem(null);
              }}
            >
              <img src={member.image} alt="" />
              {member.name}
            </button>
          ))}
        </div>
        <div className={`${styles.screen} ${waiting === crew.id ? styles.sending : ""}`}>
          <img src={crew.image} alt={crew.name} />
        </div>
        <div className={styles.log} ref={log} aria-live="polite">
          <p className={styles.them}>{crew.hello}</p>
          {talk.map((turn, i) => (
            <p key={i} className={turn.role === "user" ? styles.me : styles.them}>{turn.content}</p>
          ))}
          {waiting === crew.id && <p className={styles.them}>…</p>}
          {problem && <p className={styles.problem} role="alert">{problem}</p>}
        </div>
        {isSignedIn ? (
          <form className={styles.send} onSubmit={send}>
            <input
              autoFocus
              aria-label={`Message ${crew.name}`}
              placeholder={left === 0 ? "Back at midnight UTC" : `Message ${crew.name}`}
              maxLength={MAX_MESSAGE}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              disabled={left === 0}
            />
            <button type="submit" disabled={!draft.trim() || Boolean(waiting) || left === 0}>Send</button>
          </form>
        ) : (
          isLoaded && (
            <div className={styles.send}>
              {/* The sign-in window can't open on top of a dialog, so this closes first. */}
              <SignInButton mode="modal">
                <button type="button" className={styles.signIn} onClick={onClose}>Sign in to use the radio</button>
              </SignInButton>
            </div>
          )
        )}
        <footer className={styles.foot}>
          <span>AI characters. Don&rsquo;t share anything private.</span>
          {isSignedIn && left !== null && <span className={styles.left}>{left} left today</span>}
        </footer>
      </div>
    </dialog>
  );
}
