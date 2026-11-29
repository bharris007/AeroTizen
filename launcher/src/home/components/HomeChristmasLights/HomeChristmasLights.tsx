import styles from "./HomeChristmasLights.module.css";

const WIDTH_PX = 1920;
const SWAG_COUNT = 8;
const SWAG_WIDTH_PX = WIDTH_PX / SWAG_COUNT;
const ANCHOR_Y_PX = 1;
const SAG_PX = 15;
const BULBS_PER_SWAG = 5;
const COLOURS = ["#ff5b5b", "#ffd25e", "#5fd47a", "#62b6ff", "#fff1d0"];
// Only these bulbs twinkle, slowly; the rest are painted once.
const TWINKLING = new Set([13, 27]);

// A quadratic swag between two anchors, with its slope for tilting the bulb.
const swagPoint = (swag: number, t: number) => {
  const x = (swag + t) * SWAG_WIDTH_PX;
  const y = ANCHOR_Y_PX + SAG_PX * 4 * t * (1 - t);
  const slope = (SAG_PX * 4 * (1 - 2 * t)) / SWAG_WIDTH_PX;
  return { x, y, tiltDeg: (Math.atan(slope) * 180) / Math.PI };
};

const WIRE = Array.from({ length: SWAG_COUNT }, (_, swag) => {
  const start = swag * SWAG_WIDTH_PX;
  const end = start + SWAG_WIDTH_PX;
  return `M${start} ${ANCHOR_Y_PX} Q${start + SWAG_WIDTH_PX / 2} ${ANCHOR_Y_PX + SAG_PX * 2} ${end} ${ANCHOR_Y_PX}`;
}).join(" ");

const BULBS = Array.from({ length: SWAG_COUNT * BULBS_PER_SWAG }, (_, order) => {
  const swag = Math.floor(order / BULBS_PER_SWAG);
  const spot = swagPoint(swag, ((order % BULBS_PER_SWAG) + 0.5) / BULBS_PER_SWAG);
  return {
    key: order,
    colour: COLOURS[order % COLOURS.length],
    transform: `translate(${spot.x.toFixed(1)} ${spot.y.toFixed(1)}) rotate(${spot.tiltDeg.toFixed(1)})`,
    twinkle: TWINKLING.has(order) ? { left: spot.x.toFixed(0) + "px", top: (spot.y + 12).toFixed(0) + "px" } : null,
  };
});

// A thin string of glass bulbs along the top edge of the screen. Everything is one
// static SVG; two halos breathe slowly with opacity only.
export const HomeChristmasLights = () => (
  <div class={styles.lights} aria-hidden="true" data-home-christmas="lights">
    <svg class={styles.art} viewBox={`0 0 ${WIDTH_PX} 44`}>
      <defs>
        <radialGradient id="home-christmas-halo">
          <stop offset="0" stop-color="#fff" stop-opacity="0.55" />
          <stop offset="1" stop-color="#fff" stop-opacity="0" />
        </radialGradient>
      </defs>
      <path d={WIRE} fill="none" stroke="#1d2a1f" stroke-width="2" />
      {BULBS.map((bulb) => (
        <g key={bulb.key} transform={bulb.transform}>
          <circle cy="12" r="11" fill={bulb.colour} opacity="0.28" />
          <rect x="-2.5" y="-1" width="5" height="5" rx="1" fill="#3a4038" />
          <ellipse cy="11" rx="4.2" ry="6.6" fill={bulb.colour} />
          <ellipse cx="-1.4" cy="9" rx="1.2" ry="2.4" fill="url(#home-christmas-halo)" />
        </g>
      ))}
    </svg>
    {BULBS.map((bulb) =>
      bulb.twinkle ? (
        <span
          key={bulb.key}
          class={styles.twinkle}
          style={{ ...bulb.twinkle, background: `radial-gradient(circle closest-side, ${bulb.colour}, transparent)` }}
        />
      ) : null,
    )}
  </div>
);
