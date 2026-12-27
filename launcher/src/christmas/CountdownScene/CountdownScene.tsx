import type { Translate } from "../../shared/i18n/createTranslations";
import type { CountdownSnapshot } from "../christmasCountdown";

import { CabinInTheWoodsCountdownScene } from "./CabinInTheWoodsCountdownScene/CabinInTheWoodsCountdownScene";
import { ChristmasCountdownScene } from "./ChristmasCountdownScene";
import { EndOfSchoolYearCountdownScene } from "./EndOfSchoolYearCountdownScene/EndOfSchoolYearCountdownScene";
import { FourthOfJulyCountdownScene } from "./FourthOfJulyCountdownScene/FourthOfJulyCountdownScene";
import { NewYearsEveCountdownScene } from "./NewYearsEveCountdownScene/NewYearsEveCountdownScene";
import { SpringBreakCountdownScene } from "./SpringBreakCountdownScene/SpringBreakCountdownScene";

const SCENES = {
  cabinInTheWoods: CabinInTheWoodsCountdownScene,
  christmas: ChristmasCountdownScene,
  endOfSchoolYear: EndOfSchoolYearCountdownScene,
  fourthOfJuly: FourthOfJulyCountdownScene,
  newYearsEve: NewYearsEveCountdownScene,
  springBreak: SpringBreakCountdownScene,
} as const;

export const CountdownScene = ({ countdown, translate }: { countdown: CountdownSnapshot; translate: Translate }) => {
  const Scene = SCENES[countdown.eventId];
  return <Scene countdown={countdown} translate={translate} />;
};
