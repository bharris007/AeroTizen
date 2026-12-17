import { useStore } from "../../shared/hooks/useStore";
import type { Store } from "../../shared/state/createStore";
import {
  SCREENSAVER_EXIT_FADE_MS,
  type ScreensaverPanel as PanelName,
  type ScreensaverState,
  type ScreensaverTimings,
} from "../createScreensaverControls";
import { type ScreensaverEnvironment, ScreensaverPanel } from "../ScreensaverPanel/ScreensaverPanel";

import styles from "./ScreensaverView.module.css";

interface Layer {
  readonly panel: PanelName;
  readonly visible: boolean;
}

// Nothing is rendered while the screensaver is off. When it shows, the current panel stays fully
// visible and the next one fades in over it, so no frame ever shows the background between them.
export const ScreensaverView = ({
  environment,
  state,
  timings,
}: {
  environment: ScreensaverEnvironment;
  state: Store<ScreensaverState>;
  timings: ScreensaverTimings;
}) => {
  const { blending, current, incoming, phase } = useStore(state);
  if (phase === "off") {
    return null;
  }
  const layers: readonly Layer[] = incoming
    ? [
        { panel: current, visible: true },
        { panel: incoming, visible: blending },
      ]
    : [{ panel: current, visible: true }];
  return (
    <div
      class={styles.screensaver}
      data-screensaver
      data-phase={phase}
      aria-hidden="true"
      style={{
        animationDuration: timings.fadeMs + "ms",
        transitionDuration: SCREENSAVER_EXIT_FADE_MS + "ms",
      }}
    >
      {layers.map(({ panel, visible }) => (
        <div
          key={panel}
          class={styles.layer}
          data-screensaver-panel={panel}
          data-visible={visible ? "true" : "false"}
          style={{ transitionDuration: timings.fadeMs + "ms" }}
        >
          <ScreensaverPanel environment={environment} panel={panel} />
        </div>
      ))}
    </div>
  );
};
