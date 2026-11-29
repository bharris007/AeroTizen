import styles from "./BingoBurst.module.css";

const BELL = "🔔";
const STAR = "⭐";
const SPARKLE = "✨";
// Bells lead, with a star or a sparkle after every few: 12 bells, 3 stars, 3 sparkles.
const GLYPHS = [BELL, BELL, STAR, BELL, BELL, SPARKLE];
const PARTICLE_COUNT = 18;
const REACHES = [styles.near, styles.far, styles.mid];
const TILT_DEG = 16;

const PARTICLES = Array.from({ length: PARTICLE_COUNT }, (_, index) => {
  const angle = Math.round((index * 360) / PARTICLE_COUNT + (index % 2 === 0 ? 6 : -6));
  const glyph = GLYPHS[index % GLYPHS.length];
  const tilt = index % 2 === 0 ? TILT_DEG : -TILT_DEG;
  return {
    key: index,
    glyph,
    spoke: { transform: "rotate(" + angle + "deg)" },
    flight: styles.flight + " " + REACHES[index % REACHES.length] + (glyph === BELL ? "" : " " + styles.small),
    // The glyph turns back upright on its spoke, then leans like a ringing bell.
    upright: { transform: "rotate(" + (tilt - angle) + "deg)" },
  };
});

// A one-shot burst: its owner removes it once the flight is over.
export const BingoBurst = () => (
  <span class={styles.burst} aria-hidden="true" data-bingo-burst>
    <span class={styles.ring} />
    {PARTICLES.map((particle) => (
      <span key={particle.key} class={styles.spoke} style={particle.spoke}>
        <span class={particle.flight}>
          <span class={styles.glyph} style={particle.upright}>
            {particle.glyph}
          </span>
        </span>
      </span>
    ))}
  </span>
);
