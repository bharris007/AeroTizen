import { render } from "preact";

import { TranslationContext } from "../shared/i18n/useTranslation";

import { bindScreensaverInput } from "./bindScreensaverInput";
import { createScreensaverControls, type ScreensaverTimings } from "./createScreensaverControls";
import type { ScreensaverEnvironment } from "./ScreensaverPanel/ScreensaverPanel";
import type { ScreensaverOptions } from "./screensaverSettings";
import { ScreensaverView } from "./ScreensaverView/ScreensaverView";

// Starts the idle watch and mounts the (initially empty) screensaver layer.
export const startScreensaver = ({
  environment,
  host,
  isBlocked,
  onOptionsChange,
  options,
  timings,
  window: win = window,
}: {
  environment: ScreensaverEnvironment;
  host: HTMLElement;
  /** True while a video, a live stream or another app has the screen: it never starts over them. */
  isBlocked(): boolean;
  /** Called when the saved options may have changed. Returns the way to stop listening. */
  onOptionsChange(listener: () => void): () => void;
  options(): ScreensaverOptions;
  timings: ScreensaverTimings;
  window?: Window;
}) => {
  const controls = createScreensaverControls({ isBlocked, now: () => Date.now(), options, timers: win, timings });
  const stopWatchingOptions = onOptionsChange(controls.reconfigure);
  const unbindInput = bindScreensaverInput(win, controls, () => Date.now());
  render(
    <TranslationContext.Provider value={environment.translations}>
      <ScreensaverView environment={environment} state={controls.state} timings={timings} />
    </TranslationContext.Provider>,
    host,
  );
  return {
    controls,
    dispose() {
      stopWatchingOptions();
      unbindInput();
      controls.dispose();
      render(null, host);
    },
  };
};
