import type { Translate } from "../../shared/i18n/createTranslations";
import type { CountdownSnapshot } from "../christmasCountdown";

import { ChristmasCountdownScene } from "./ChristmasCountdownScene";
import { IllustratedCountdownScene } from "./IllustratedCountdownScene/IllustratedCountdownScene";

export const CountdownScene = ({ countdown, translate }: { countdown: CountdownSnapshot; translate: Translate }) =>
  countdown.eventId === "christmas" ? (
    <ChristmasCountdownScene countdown={countdown} translate={translate} />
  ) : (
    <IllustratedCountdownScene countdown={countdown} translate={translate} />
  );
