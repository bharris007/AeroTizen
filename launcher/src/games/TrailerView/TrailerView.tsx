import { PlayerLoadingOverlay } from "../../shared/components/PlayerLoadingOverlay/PlayerLoadingOverlay";
import { useStore } from "../../shared/hooks/useStore";
import type { Translate } from "../../shared/i18n/createTranslations";
import type { Store } from "../../shared/state/createStore";
import type { TrailerState } from "../createTrailerControls";

import styles from "./TrailerView.module.css";

// Full-screen trailer player. The frame is never focused, so remote keys stay with the launcher
// and Back always closes the view.
export const TrailerView = ({
  close,
  setFrame,
  state,
  translate,
}: {
  close(): void;
  setFrame(frame: HTMLIFrameElement | null): void;
  state: Store<TrailerState>;
  translate: Translate;
}) => {
  const { open, poster, splash, url } = useStore(state);
  if (!open || !url) {
    return null;
  }
  return (
    <div
      id="trailer-mode"
      class={styles.trailer}
      data-open="true"
      role="dialog"
      aria-label={translate("games.trailer")}
    >
      <iframe
        ref={setFrame}
        class={styles.frame}
        data-trailer-frame
        src={url}
        title={translate("games.trailer")}
        tabIndex={-1}
        allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
      <PlayerLoadingOverlay label={translate("games.trailerLoading")} poster={poster} splash={splash} />
      <div
        class={styles.close}
        role="button"
        aria-label={translate("games.trailerClose")}
        data-trailer-close
        onClick={close}
      >
        {translate("games.trailerClose")}
      </div>
    </div>
  );
};
