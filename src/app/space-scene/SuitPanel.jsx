import { SignInButton } from "@clerk/nextjs";
import { SUITS, TRIMS } from "@/lib/spaceCrewCore.mjs";
import { ART_TYPES } from "./flagArt";
import PictureStatus from "./PictureStatus";
import styles from "./space-scene.module.css";

const SUIT_NAMES = ["White", "Orange", "Yellow", "Mint", "Sky", "Pink", "Charcoal"];
const TRIM_NAMES = ["Blue", "Red", "Gold", "Green", "Purple", "Black", "White"];

function Colours({ label, colours, names, value, onChange }) {
  return (
    <fieldset className={styles.colours}>
      <legend>{label}</legend>
      {colours.map((colour, i) => (
        <button
          key={colour}
          type="button"
          aria-label={names[i]}
          aria-pressed={i === value}
          style={{ "--swatch": colour }}
          onClick={() => onChange(i)}
        />
      ))}
    </fieldset>
  );
}

// face: your own helmet photo, or null. closeUp: whether the camera is on your helmet.
export default function SuitPanel({ crew, face, signedIn, problem, closeUp, onCloseUp, onChooseFace, onRemoveFace, onShareFace, onVisit }) {
  const { style, setStyle, visible, others } = crew;
  return (
    <section className={styles.suit} aria-label="Your spacewalk">
      <Colours label="Suit" colours={SUITS} names={SUIT_NAMES} value={style.suit} onChange={(suit) => setStyle({ ...style, suit })} />
      <Colours label="Trim" colours={TRIMS} names={TRIM_NAMES} value={style.trim} onChange={(trim) => setStyle({ ...style, trim })} />
      <div className={styles.faceRow}>
        <span>Face</span>
        <label className={styles.tool}>
          {face?.url ? "Change photo" : "Add your photo"}
          <input type="file" accept={ART_TYPES.join(",")} className={styles.fileInput} onChange={onChooseFace} />
        </label>
        {face?.url && (
          <button type="button" className={styles.tool} onClick={onRemoveFace}>Remove</button>
        )}
        <button type="button" className={styles.tool} aria-pressed={closeUp} onClick={onCloseUp}>
          {closeUp ? "Step back" : "Close-up"}
        </button>
      </div>
      {problem && <p className={styles.small} role="alert">{problem}</p>}
      <PictureStatus picture={face} signedIn={signedIn} onShare={onShareFace} />
      {visible ? (
        <p>
          {others === 0 ? "Nobody else is out here right now." : `${others} other${others === 1 ? "" : "s"} out here. `}
          {others > 0 && <button type="button" className={styles.tool} onClick={onVisit}>Visit</button>}
        </p>
      ) : (
        <p>
          Only you can see your astronaut.{" "}
          <SignInButton mode="modal">
            <button type="button" className={styles.tool}>Sign in so others can</button>
          </SignInButton>
        </p>
      )}
      <button type="button" className={styles.secondary} onClick={crew.comeIn}>Go inside</button>
    </section>
  );
}
