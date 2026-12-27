import type { Translate } from "../../shared/i18n/createTranslations";
import type { CountdownSnapshot } from "../christmasCountdown";

import { ChristmasCountdownScene } from "./ChristmasCountdownScene";
import { ThemedCountdownScene } from "./ThemedCountdownScene";

export const CountdownScene = ({ countdown, translate }: { countdown: CountdownSnapshot; translate: Translate }) =>
  countdown.eventId === "christmas" ? (
    <ChristmasCountdownScene countdown={countdown} translate={translate} />
  ) : (
    <ThemedCountdownScene countdown={countdown} translate={translate} />
  );
