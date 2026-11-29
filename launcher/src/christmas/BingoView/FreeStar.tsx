import styles from "./BingoView.module.css";

export const FreeStar = () => (
  <svg class={styles.freeStar} viewBox="0 0 24 24" aria-hidden="true">
    <defs>
      <linearGradient id="christmas-bingo-star" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stop-color="#fff6dc" />
        <stop offset="0.5" stop-color="#f3d38a" />
        <stop offset="1" stop-color="#c48a35" />
      </linearGradient>
    </defs>
    <path
      d="M12 1.8l3 6.4 7 .8-5.2 4.8 1.4 6.9L12 17.2l-6.2 3.5 1.4-6.9L2 9l7-.8z"
      fill="url(#christmas-bingo-star)"
      stroke="#7a4a12"
      stroke-width="0.6"
    />
  </svg>
);
