import { useEffect, useState } from "preact/hooks";

import type { FamilyForecastSnapshot } from "../../../contracts/familyForecast";
import type { RadarView } from "../../../contracts/preferences";
import type { RadarMapSnapshot } from "../../../contracts/radarMap";
import { radarAgeMinutes, radarTimeline } from "../../../services/radar/radarTimeline";
import { radarViewport } from "../../../services/radar/radarView";
import { radarOverlay } from "../../../services/radar/rainViewer";
import { useTranslation } from "../../../shared/i18n/useTranslation";

const AGE_REFRESH_MS = 30 * 1000;

// The newest radar image for the saved view, with the "Updated N minutes ago" note that
// full-screen radar and the screensaver both show. The note re-reads the clock every 30 s.
export const useLiveRadarFrame = ({
  forecast,
  map,
  saved,
}: {
  forecast: FamilyForecastSnapshot;
  map: RadarMapSnapshot;
  saved: RadarView | null;
}) => {
  const { t } = useTranslation();
  const viewport = radarViewport(saved, forecast);
  const [clock, setClock] = useState(() => Date.now());
  const overlay = radarOverlay(viewport.zoom, viewport.latitude, viewport.longitude);
  const timeline = radarTimeline(map.frames, 1, overlay.kind, Math.floor(clock / 1000));
  const index = timeline.nowIndex;
  const nowTime = timeline.entries[index]?.time ?? 0;
  const age = radarAgeMinutes(map.generated, nowTime, clock);
  const updated = (() => {
    if (age === null) {
      return "";
    }
    if (age < 1) {
      return t("family.radarUpdatedNow");
    }
    return t("family.radarUpdated", { minutes: age });
  })();

  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), AGE_REFRESH_MS);
    return () => window.clearInterval(timer);
  }, []);

  return { entries: timeline.entries, index, updated, viewport };
};
