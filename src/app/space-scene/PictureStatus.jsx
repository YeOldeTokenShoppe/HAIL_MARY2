import styles from "./space-scene.module.css";

const PROBLEMS = {
  "too-many": "That's the most pictures for one day. Try again tomorrow.",
  "bad-picture": "That picture couldn't be read. Try another.",
  "not-removed": "That wasn't removed. Try again.",
};
const WORDS = {
  sending: "Sending your picture…",
  waiting: "Only you see your picture until it's approved.",
  refused: "Your new picture wasn't approved. Try another.",
};

// Where a person's own flag or face picture has got to. Nothing to say once it's up.
export default function PictureStatus({ picture, signedIn, onShare }) {
  if (!picture || picture.status === "approved") return null;
  if (picture.status === "local") {
    if (!signedIn) return null;
    return (
      <p className={styles.small} role="status">
        Only you can see your picture.{" "}
        <button type="button" className={styles.tool} onClick={onShare}>Send it for approval</button>
      </p>
    );
  }
  if (picture.status !== "failed") return <p className={styles.small} role="status">{WORDS[picture.status]}</p>;
  return (
    <p className={styles.small} role="alert">
      {PROBLEMS[picture.problem] ?? "Your picture didn't send."}{" "}
      {!PROBLEMS[picture.problem] && (
        <button type="button" className={styles.tool} onClick={onShare}>Try again</button>
      )}
    </p>
  );
}
