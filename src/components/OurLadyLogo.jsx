import styles from "./OurLadyLogo.module.css";

// The "Our Lady of Perpetual Profit" logo. `fontSize` scales all of it.
export default function OurLadyLogo({ fontSize = "3rem", is80sMode = false }) {
  return (
    <div
      role="img"
      aria-label="Our Lady of Perpetual Profit"
      className={`${styles.logo} ${is80sMode ? styles.eighties : ""}`}
      style={{ fontSize }}
    >
      <span className={styles.line}>Our Lady</span>
      <span className={styles.line}><span className={styles.of}>of </span>Perpetual</span>
      <span className={styles.last}>
        Profit
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={styles.icon} src="/favicon.svg" width="72" height="60" alt="" />
      </span>
    </div>
  );
}
