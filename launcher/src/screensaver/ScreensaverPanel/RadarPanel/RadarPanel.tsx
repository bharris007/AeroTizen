import { useMemo } from "preact/hooks";

import { useLiveRadarFrame } from "../../../home/components/FamilyRadarFull/useLiveRadarFrame";
import { FamilyRadarMap } from "../../../home/components/FamilyRadarMap/FamilyRadarMap";
import { useStore } from "../../../shared/hooks/useStore";
import type { ScreensaverRuntime } from "../ScreensaverPanel";

import styles from "./RadarPanel.module.css";

// The latest live radar for the saved view. Home's full-screen radar shows the same map with zoom
// and pan tools; here it is only watched. It refreshes through the radar service while it is on screen.
export const RadarPanel = ({ runtime }: { runtime: ScreensaverRuntime }) => {
  const forecast = useStore(runtime.familyForecast);
  const map = useStore(runtime.radarMap);
  const { radarView } = useStore(runtime.settings);
  const { entries, index, updated, viewport } = useLiveRadarFrame({ forecast, map, saved: radarView });
  const env = useMemo(() => ({ runtime }), [runtime]);
  return (
    <section class={styles.screen} data-screensaver-radar>
      <FamilyRadarMap
        chrome="full"
        enabled
        entries={entries}
        env={env}
        frameIndex={index}
        isolated
        label={forecast.locationLabel}
        latitude={viewport.latitude}
        longitude={viewport.longitude}
        placeLatitude={forecast.latitude}
        placeLongitude={forecast.longitude}
        updated={updated}
        zoom={viewport.zoom}
      />
    </section>
  );
};
