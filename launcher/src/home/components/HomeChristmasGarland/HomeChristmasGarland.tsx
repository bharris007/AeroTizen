import styles from "./HomeChristmasGarland.module.css";

const WIDTH_PX = 880;
const HEIGHT_PX = 38;
const EDGE_Y_PX = 15;
const TUFT_STEP_PX = 8;
const NEEDLES_PER_TUFT = 7;
const SHADES = ["#174a2c", "#22663b", "#2f8049", "#3f9a5a"];
const BERRY_CLUSTERS_X = [170, 330, 550, 710];
const BOWS_X = [34, WIDTH_PX - 34];

// A fixed seed keeps the boughs identical on every render and every TV.
const createRandom = (seed: number) => {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
};

// Short needles fanned around tufts along the card's top edge, grouped by shade so the
// whole bough is a handful of static paths.
const createBoughs = () => {
  const random = createRandom(29);
  const paths = SHADES.map(() => [] as string[]);
  for (let x = 14; x <= WIDTH_PX - 14; x += TUFT_STEP_PX) {
    const cy = EDGE_Y_PX + Math.sin(x / 70) * 2.5;
    for (let needle = 0; needle < NEEDLES_PER_TUFT; needle++) {
      const angle = (needle / NEEDLES_PER_TUFT) * Math.PI * 2 + random() * 0.6;
      const length = 8 + random() * 7;
      const x2 = x + Math.cos(angle) * length * 1.25;
      const y2 = cy + Math.sin(angle) * length * 0.8;
      paths[Math.floor(random() * SHADES.length)].push(
        `M${x.toFixed(1)} ${cy.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`,
      );
    }
  }
  return paths.map((segments, index) => ({ key: index, colour: SHADES[index], d: segments.join("") }));
};

const BOUGHS = createBoughs();
const BERRIES = BERRY_CLUSTERS_X.map((x, index) => ({
  key: x,
  spots: [
    [x - 6, EDGE_Y_PX + 3],
    [x + 5, EDGE_Y_PX + 4],
    [x, EDGE_Y_PX - 4 + (index % 2)],
  ],
}));

// A slim evergreen garland with a few berries and two small bows, laid along the top
// of a Home card. One static SVG, nothing animates.
export const HomeChristmasGarland = () => (
  <svg class={styles.garland} viewBox={`0 0 ${WIDTH_PX} ${HEIGHT_PX}`} aria-hidden="true" data-home-christmas="garland">
    <defs>
      <radialGradient id="home-garland-berry" cx="0.35" cy="0.35" r="0.7">
        <stop offset="0" stop-color="#ff8a8a" />
        <stop offset="0.45" stop-color="#d0202f" />
        <stop offset="1" stop-color="#6a0a14" />
      </radialGradient>
    </defs>
    {BOUGHS.map((bough) => (
      <path key={bough.key} d={bough.d} stroke={bough.colour} stroke-width="2.4" stroke-linecap="round" />
    ))}
    {BERRIES.map((cluster) => (
      <g key={cluster.key}>
        {cluster.spots.map(([cx, cy]) => (
          <circle key={cx + ":" + cy} cx={cx} cy={cy} r="4.6" fill="url(#home-garland-berry)" />
        ))}
      </g>
    ))}
    {BOWS_X.map((x) => (
      <g key={x} transform={`translate(${x} ${EDGE_Y_PX})`}>
        <path d="M0 0 C-8 -12 -20 -10 -18 -1 C-17 6 -7 5 0 0 Z" fill="#c8202f" />
        <path d="M0 0 C8 -12 20 -10 18 -1 C17 6 7 5 0 0 Z" fill="#b01a29" />
        <path d="M-2 1 L-9 17 L-5 15 L-3 19 Z M2 1 L9 17 L5 15 L3 19 Z" fill="#9e1524" />
        <circle r="3.6" fill="#e0384a" />
      </g>
    ))}
  </svg>
);
