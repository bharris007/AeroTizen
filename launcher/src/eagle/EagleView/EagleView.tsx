import { PlayerLoadingOverlay } from "../../shared/components/PlayerLoadingOverlay/PlayerLoadingOverlay";
import { useStore } from "../../shared/hooks/useStore";
import type { Translate } from "../../shared/i18n/createTranslations";
import type { Store } from "../../shared/state/createStore";
import { EAGLE_PAGE_URL, type EagleState } from "../createEagleControls";

import styles from "./EagleView.module.css";

// The Big Bear bald eagle nest cam in a full-screen player that is already running when it is opened.
// The frame is never focused, so remote keys stay with the launcher and Back always closes the view.
export const EagleView = ({
  close,
  setFrame,
  state,
  translate,
}: {
  close(): void;
  setFrame(frame: HTMLIFrameElement | null): void;
  state: Store<EagleState>;
  translate: Translate;
}) => {
  const { open, splash, warm } = useStore(state);
  if (!warm && !open) {
    return null;
  }
  return (
    <div
      id="eagle-mode"
      class={styles.eagle}
      data-open={open ? "true" : "false"}
      role="dialog"
      aria-hidden={open ? undefined : "true"}
      aria-label={translate("eagle.title")}
    >
      <iframe
        ref={setFrame}
        class={styles.frame}
        data-eagle-frame
        src={EAGLE_PAGE_URL}
        title={translate("eagle.title")}
        tabIndex={-1}
        allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
      {open ? <PlayerLoadingOverlay label={translate("eagle.loading")} splash={splash} /> : null}
      <div class={styles.close} role="button" aria-label={translate("eagle.close")} data-eagle-close onClick={close}>
        {translate("eagle.close")}
      </div>
    </div>
  );
};
