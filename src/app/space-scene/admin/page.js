"use client";

// Open, reveal or reset the planet, and check people's pictures (/space-scene/admin). Password-gated by
// /api/space-admin (ADMIN_PASSWORD); the password is held in memory only.

import { useState } from "react";

const box = { padding: "10px 12px", borderRadius: 6, border: "1px solid #555", background: "#15101c", color: "#fff", font: "inherit", fontSize: 16 };
const button = { ...box, cursor: "pointer" };
const MESSAGES = {
  gone: "That picture was changed or removed. The list is up to date now.",
  unauthorized: "Wrong password.",
  "already-open": "This planet is already open.",
  "not-finished": "All 50 plots have to be claimed and drawn first.",
  "not-a-test": "This is a real planet, so it can't be reset.",
};

function Pictures({ title, empty, list, children }) {
  return (
    <section>
      <h2 style={{ margin: "32px 0 12px", fontSize: 20, fontFamily: "inherit" }}>{title}</h2>
      {list.length === 0 && <p>{empty}</p>}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 20 }}>
        {list.map((picture) => (
          <div key={picture.id} style={{ display: "grid", gap: 8, alignContent: "end" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`data:image/webp;base64,${picture.data}`} alt="" style={{ height: 180, borderRadius: 4 }} />
            <span>{picture.kind === "flag" ? `Flag, plot ${picture.plot + 1}` : "Astronaut face"}{picture.reports > 0 && `, reported by ${picture.reports}`}</span>
            <div style={{ display: "flex", gap: 8 }}>{children(picture)}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function SpaceAdminPage() {
  const [password, setPassword] = useState("");
  const [planet, setPlanet] = useState(null);
  const [pictures, setPictures] = useState(null);
  const [message, setMessage] = useState("");
  const [sure, setSure] = useState(false);

  const run = async (action, id) => {
    setMessage("");
    setSure(false);
    try {
      const response = await fetch("/api/space-admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, action, id }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setPlanet(data.planet);
      setPictures(data.pictures);
    } catch (error) {
      if (error.message === "gone") await run("status");
      setMessage(MESSAGES[error.message] ?? `That didn't work (${error.message}).`);
    }
  };

  return (
    <main style={{ minHeight: "100vh", padding: 24, background: "#0b0710", color: "#fff", fontFamily: "system-ui, sans-serif", fontSize: 16 }}>
      <h1 style={{ margin: "0 0 16px", fontSize: 24, fontFamily: "inherit" }}>Planet admin</h1>
      <form onSubmit={(e) => { e.preventDefault(); run("status"); }} style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        <input type="password" aria-label="Admin password" placeholder="Admin password" value={password} onChange={(e) => setPassword(e.target.value)} style={box} autoComplete="current-password" />
        <button type="submit" style={button} disabled={!password}>Check planet</button>
      </form>
      <p role="alert" style={{ minHeight: 24, color: "#ffb4a8" }}>{message}</p>

      {planet && !planet.open && (
        <>
          <p>No planet is open, so /space-scene is showing the preview.</p>
          <button type="button" style={button} onClick={() => run("open")}>Open the test planet</button>
        </>
      )}
      {planet?.open && (
        <>
          <p>
            {planet.test ? "Test planet" : "Planet"} is open. {planet.claims} of 50 plots claimed,{" "}
            {planet.finds.length} surveyed.
          </p>
          <p style={{ overflowWrap: "anywhere" }}>Seal: <code>{planet.seal}</code></p>
          {planet.revealed && <p style={{ overflowWrap: "anywhere" }}>Revealed secret: <code>{planet.revealed}</code></p>}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {planet.claims === 50 && !planet.revealed && (
              <button type="button" style={button} onClick={() => run("reveal")}>Reveal the secret</button>
            )}
            {planet.test && !sure && (
              <button type="button" style={button} onClick={() => setSure(true)}>Reset the test planet…</button>
            )}
            {sure && (
              <>
                <button type="button" style={{ ...button, borderColor: "#ff8a75" }} onClick={() => run("reset")}>Delete all its claims</button>
                <button type="button" style={button} onClick={() => setSure(false)}>Cancel</button>
              </>
            )}
          </div>
        </>
      )}
      {pictures && (
        <>
          <Pictures title={`Waiting for you (${pictures.waiting.length})`} empty="Nothing to check." list={pictures.waiting}>
            {(picture) => (
              <>
                <button type="button" style={button} onClick={() => run("approve", picture.id)}>Approve</button>
                <button type="button" style={button} onClick={() => run("refuse", picture.id)}>Refuse</button>
              </>
            )}
          </Pictures>
          <Pictures title={`Reported (${pictures.reported.length})`} empty="Nothing reported." list={pictures.reported}>
            {(picture) => (
              <>
                <button type="button" style={button} onClick={() => run("refuse", picture.id)}>Take down</button>
                <button type="button" style={button} onClick={() => run("keep", picture.id)}>Keep</button>
              </>
            )}
          </Pictures>
          <Pictures title="Showing now, newest first" empty="None yet." list={pictures.approved}>
            {(picture) => <button type="button" style={button} onClick={() => run("refuse", picture.id)}>Take down</button>}
          </Pictures>
        </>
      )}
    </main>
  );
}
