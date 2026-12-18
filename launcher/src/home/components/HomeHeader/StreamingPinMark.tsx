import { useImageSequence } from "../../../shared/hooks/useImageSequence";

import styles from "./HomeHeader.module.css";

export const StreamingPinMark = ({ letter, sources }: { letter: string; sources: readonly string[] }) => {
  const artwork = useImageSequence(sources, sources.length > 0);
  return (
    <>
      {artwork.src ? (
        <img
          ref={artwork.ref}
          class={styles.pinFavicon}
          data-pin-favicon="app"
          alt=""
          src={artwork.src}
          hidden={!artwork.loaded}
          onLoad={artwork.onLoad}
          onError={artwork.onError}
        />
      ) : null}
      {artwork.loaded ? null : (
        <span class={styles.pinPlate} data-pin-fallback>
          <span class={styles.pinLetter}>{letter}</span>
        </span>
      )}
    </>
  );
};
