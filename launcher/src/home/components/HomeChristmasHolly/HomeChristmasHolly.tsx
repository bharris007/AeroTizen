import styles from "./HomeChristmasHolly.module.css";

const LEAF_PATH =
  "M0 0 C6 -6 12 -4 16 -10 C18 -4 24 -4 28 -10 C30 -4 36 -2 42 -6 C38 2 40 8 34 12 C28 8 22 12 18 8 C14 12 8 10 4 6 C2 4 0 2 0 0 Z";

// A small holly sprig on a Home card's corner over a faint gold hairline along its top.
// Static paint only.
export const HomeChristmasHolly = ({ clearOfBadge = false }: { clearOfBadge?: boolean }) => (
  <div class={styles.holly} aria-hidden="true" data-home-christmas="holly" data-clear-of-badge={clearOfBadge}>
    <span class={styles.hairline} />
    <svg class={styles.sprig} viewBox="0 0 64 48">
      <defs>
        <linearGradient id="home-holly-leaf" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stop-color="#4c9a64" />
          <stop offset="1" stop-color="#1c5236" />
        </linearGradient>
        <radialGradient id="home-holly-berry" cx="0.35" cy="0.35" r="0.7">
          <stop offset="0" stop-color="#ff8a8a" />
          <stop offset="0.45" stop-color="#c8202f" />
          <stop offset="1" stop-color="#5c0812" />
        </radialGradient>
      </defs>
      <path d={LEAF_PATH} fill="url(#home-holly-leaf)" transform="translate(30 22) rotate(196) scale(0.62)" />
      <path d={LEAF_PATH} fill="url(#home-holly-leaf)" transform="translate(32 24) rotate(-28) scale(0.62)" />
      <path d={LEAF_PATH} fill="url(#home-holly-leaf)" transform="translate(30 26) rotate(80) scale(0.5)" />
      <circle cx="27" cy="23" r="4.6" fill="url(#home-holly-berry)" />
      <circle cx="36" cy="23" r="4.6" fill="url(#home-holly-berry)" />
      <circle cx="31.5" cy="16.5" r="4.6" fill="url(#home-holly-berry)" />
    </svg>
  </div>
);
