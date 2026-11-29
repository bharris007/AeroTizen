import styles from "./HomeChristmasSnow.module.css";

// A six-armed flake with small branches, drawn once and reused.
const FLAKE_PATH = "M0 -10V10M-8.7 -5L8.7 5M-8.7 5L8.7 -5M0 -6.5L-2.5 -9M0 -6.5L2.5 -9M0 6.5L-2.5 9M0 6.5L2.5 9";

// Placed in the header's open spaces, clear of the icons, tabs and status text.
const FLAKES = [
  { x: 330, y: 30, size: 0.8, opacity: 0.32 },
  { x: 402, y: 74, size: 0.6, opacity: 0.22 },
  { x: 470, y: 40, size: 1, opacity: 0.38 },
  { x: 548, y: 82, size: 0.7, opacity: 0.24 },
  { x: 612, y: 26, size: 0.6, opacity: 0.28 },
  { x: 688, y: 64, size: 0.9, opacity: 0.34 },
  { x: 752, y: 34, size: 0.55, opacity: 0.2 },
  { x: 1160, y: 84, size: 0.55, opacity: 0.22 },
  { x: 1690, y: 90, size: 0.55, opacity: 0.2 },
  { x: 1796, y: 92, size: 0.65, opacity: 0.22 },
] as const;
const TWINKLE = { x: 560, y: 50 };

export const HomeChristmasSnow = () => (
  <div class={styles.snow} aria-hidden="true" data-home-christmas="snow">
    <svg class={styles.art} viewBox="0 0 1920 112">
      <defs>
        <path id="home-christmas-flake" d={FLAKE_PATH} stroke="#eaf3ff" stroke-width="1.6" stroke-linecap="round" />
      </defs>
      {FLAKES.map((flake) => (
        <use
          key={flake.x}
          href="#home-christmas-flake"
          opacity={flake.opacity}
          transform={`translate(${flake.x} ${flake.y}) scale(${flake.size})`}
        />
      ))}
    </svg>
    <svg
      class={styles.twinkle}
      viewBox="-12 -12 24 24"
      style={{ left: TWINKLE.x - 12 + "px", top: TWINKLE.y - 12 + "px" }}
    >
      <path d={FLAKE_PATH} stroke="#fff6dc" stroke-width="1.8" stroke-linecap="round" />
    </svg>
  </div>
);
