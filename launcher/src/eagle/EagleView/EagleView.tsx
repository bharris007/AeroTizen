import { useStore } from "../../shared/hooks/useStore";
import type { Translate } from "../../shared/i18n/createTranslations";
import type { Store } from "../../shared/state/createStore";
import type { EagleState } from "../createEagleControls";

import styles from "./EagleView.module.css";

// The Big Bear bald eagle nest cam, shown full screen through YouTube's embed player.
// The launcher page is file://, which sends no referrer, and YouTube then refuses the embed (error 153).
// This small https page holds the embed so YouTube sees a real origin.
export const EAGLE_EMBED_URL = "https://dadtube.vercel.app/eagle";

// The frame is never focused, so remote keys stay with the launcher and Back always closes the view.
export const EagleView = ({
  close,
  state,
  translate,
}: {
  close(): void;
  state: Store<EagleState>;
  translate: Translate;
}) => {
  const { open } = useStore(state);
  if (!open) {
    return null;
  }
  return (
    <div id="eagle-mode" class={styles.eagle} role="dialog" aria-label={translate("eagle.title")}>
      <iframe
        class={styles.frame}
        data-eagle-frame
        src={EAGLE_EMBED_URL}
        title={translate("eagle.title")}
        tabIndex={-1}
        allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
      <div class={styles.close} role="button" aria-label={translate("eagle.close")} data-eagle-close onClick={close}>
        {translate("eagle.close")}
      </div>
    </div>
  );
};
