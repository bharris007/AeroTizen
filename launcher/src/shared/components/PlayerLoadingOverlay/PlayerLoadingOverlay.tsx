import type { PlayerSplashPhase } from "../../player/createPlayerSplash";

import styles from "./PlayerLoadingOverlay.module.css";

// Full-screen cover while a DadTube helper boots YouTube. Trailers pass the game poster;
// Eagle Cam uses the dark scrim and spinner alone.
export const PlayerLoadingOverlay = ({
  label,
  poster,
  splash,
}: {
  label: string;
  poster?: string | null;
  splash: PlayerSplashPhase;
}) => {
  if (splash === "hidden") {
    return null;
  }
  return (
    <div
      class={styles.overlay}
      data-player-splash={splash}
      data-fading={splash === "fading" ? "true" : "false"}
      aria-hidden={splash === "fading" ? "true" : undefined}
    >
      {poster ? <img class={styles.poster} src={poster} alt="" data-player-poster /> : null}
      <div class={styles.scrim} />
      <div class={styles.spinner} role="status" aria-label={label} data-player-spinner />
    </div>
  );
};
