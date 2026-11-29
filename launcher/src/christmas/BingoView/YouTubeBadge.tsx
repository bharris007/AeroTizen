import styles from "./BingoView.module.css";

export const YouTubeBadge = () => (
  <svg class={styles.badge} viewBox="0 0 40 28" aria-hidden="true">
    <rect width="40" height="28" rx="8" fill="#ff1f3d" />
    <path d="M16 8.5v11l9.5-5.5z" fill="#fff" />
  </svg>
);
