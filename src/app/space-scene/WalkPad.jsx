import styles from "./space-scene.module.css";

const WAYS = [["forward", "Walk forward", "▲"], ["left", "Turn left", "◀"], ["back", "Walk back", "▼"], ["right", "Turn right", "▶"]];

// Arrows to hold down, for screens without a keyboard.
export default function WalkPad({ press }) {
  return (
    <div className={styles.pad}>
      {WAYS.map(([way, label, arrow]) => (
        <button
          key={way}
          type="button"
          aria-label={label}
          data-way={way}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            press(way, true);
          }}
          onPointerUp={() => press(way, false)}
          onPointerCancel={() => press(way, false)}
          onContextMenu={(event) => event.preventDefault()}
        >
          {arrow}
        </button>
      ))}
    </div>
  );
}
