import { FIELD_TOTAL, GRADES, POT_USD, gradeOf, valueOf } from "./geology.mjs";
import styles from "./survey.module.css";

export const usd = (amount) =>
  amount.toLocaleString("en-US", { style: "currency", currency: "USD" });

// finds: the deposits surveyed so far, in kg. A claimed plot that hasn't been
// surveyed still counts as undiscovered, so the display never spoils a result.
export default function PotDisplay({ finds, claimed, plots, note, showNote, font }) {
  const found = finds.reduce((sum, kg) => sum + kg, 0);
  const motherlode = finds.some((kg) => gradeOf(kg) === GRADES.length - 1);
  return (
    <section className={`${styles.pot} ${font}`} aria-label="Prize pot">
      <div className={styles.potSums}>
        <span><b>{usd(valueOf(found))}</b> found</span>
        <span><b>{usd(POT_USD - valueOf(found))}</b> undiscovered</span>
      </div>
      <div className={styles.potBar}>
        <div style={{ width: `${(found / FIELD_TOTAL) * 100}%` }} />
      </div>
      <p>
        {claimed} of {plots} plots claimed. Motherlode {motherlode ? "found!" : "still out there."}
      </p>
      {showNote && <p className={styles.potTest}>{note}</p>}
    </section>
  );
}
