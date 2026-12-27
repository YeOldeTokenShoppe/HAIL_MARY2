import { useState } from "react";
import { SignInButton } from "@clerk/nextjs";
import styles from "./space-scene.module.css";

// Lets anyone signed in object to somebody else's picture. Give it key={id}, so it
// starts afresh for each picture.
export default function ReportButton({ id, label, signedIn }) {
  const [state, setState] = useState("ready");
  if (!signedIn) {
    return (
      <SignInButton mode="modal">
        <button type="button" className={styles.report}>{label}</button>
      </SignInButton>
    );
  }
  if (state === "sent") return <span className={styles.report} role="status">Reported. Thank you.</span>;
  const send = async () => {
    setState("sending");
    try {
      const response = await fetch(`/api/space-picture/${id}`, { method: "POST" });
      // Already gone is as good as reported.
      setState(response.ok || response.status === 404 ? "sent" : "failed");
    } catch {
      setState("failed");
    }
  };
  return (
    <button type="button" className={styles.report} disabled={state === "sending"} onClick={send}>
      {state === "failed" ? "That didn't send. Try again" : label}
    </button>
  );
}
