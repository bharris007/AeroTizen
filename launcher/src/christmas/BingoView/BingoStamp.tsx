import styles from "./BingoView.module.css";

export const BingoStamp = () => (
  <span class={styles.stamp} aria-hidden="true">
    <svg viewBox="0 0 24 24">
      <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" />
    </svg>
  </span>
);
