import type { Translate } from "../../../shared/i18n/createTranslations";
import type { CountdownEventId, CountdownSnapshot } from "../../christmasCountdown";
import { Celebration } from "../Celebration";
import { CountdownDisplay } from "../CountdownDisplay";
import scene from "../CountdownScene.module.css";

import { IllustratedAtmosphere } from "./IllustratedAtmosphere";
import styles from "./IllustratedCountdownScene.module.css";

type IllustratedEventId = Exclude<CountdownEventId, "christmas">;

const ARTWORK: Readonly<Record<IllustratedEventId, string>> = {
  backToSchool: "assets/countdowns/back-to-school.jpg",
  cabinInTheWoods: "assets/countdowns/cabin-in-the-woods.jpg",
  endOfSchoolYear: "assets/countdowns/end-of-school-year.jpg",
  fallBreak: "assets/countdowns/fall-break.jpg",
  fourthOfJuly: "assets/countdowns/fourth-of-july.jpg",
  newYearsEve: "assets/countdowns/new-years-eve.jpg",
  springBreak: "assets/countdowns/spring-break.jpg",
  thanksgiving: "assets/countdowns/thanksgiving.jpg",
};

const isIllustratedEvent = (eventId: CountdownEventId): eventId is IllustratedEventId => eventId !== "christmas";

// Full-bleed painterly artwork with a slow breathe and a light atmospheric overlay.
export const IllustratedCountdownScene = ({
  countdown,
  translate,
}: {
  countdown: CountdownSnapshot;
  translate: Translate;
}) => {
  if (!isIllustratedEvent(countdown.eventId)) {
    return null;
  }
  return (
    <div
      class={styles.scene}
      data-christmas-countdown={countdown.kind}
      data-countdown-event={countdown.eventId}
      data-countdown-art={countdown.eventId}
    >
      <div class={styles.artworkWrap}>
        <img class={styles.artwork} src={ARTWORK[countdown.eventId]} alt="" />
      </div>
      <IllustratedAtmosphere eventId={countdown.eventId} />
      <span class={styles.scrim} />
      {countdown.kind === "celebration" ? (
        <Celebration class={scene.centeredCelebrate} eventId={countdown.eventId} translate={translate} />
      ) : (
        <CountdownDisplay class={scene.centeredCountdown} countdown={countdown} translate={translate} />
      )}
    </div>
  );
};
