import { useMemo } from "preact/hooks";

import { getChristmasCountdown } from "../../christmas/christmasCountdown";
import { ChristmasCountdownScreen } from "../../christmas/ChristmasCountdownScreen/ChristmasCountdownScreen";
import { useStore } from "../../shared/hooks/useStore";
import type { Translate } from "../../shared/i18n/createTranslations";

import type { ScreensaverRuntime } from "./ScreensaverPanel";

// The countdown only changes once a minute, but the clock ticks more often. The scene is
// rebuilt only when the shown days, hours or minutes change, so it is not re-diffed on every tick.
export const ChristmasPanel = ({ runtime, translate }: { runtime: ScreensaverRuntime; translate: Translate }) => {
  const countdown = getChristmasCountdown(new Date(useStore(runtime.clock)));
  const shown =
    countdown.kind === "christmas" ? "christmas" : countdown.days + ":" + countdown.hours + ":" + countdown.minutes;
  return useMemo(
    () => <ChristmasCountdownScreen countdown={countdown} translate={translate} />,
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `shown` is the whole of `countdown`.
    [shown, translate],
  );
};
