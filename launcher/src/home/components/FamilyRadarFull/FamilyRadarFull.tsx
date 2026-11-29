import { Minus, Move, Plus } from "lucide-preact";
import { useEffect, useState } from "preact/hooks";

import type { FamilyForecastSnapshot } from "../../../contracts/familyForecast";
import type { TimeFormat } from "../../../contracts/preferences";
import { radarAgeMinutes, radarTimeline } from "../../../services/radar/radarTimeline";
import { radarViewport } from "../../../services/radar/radarView";
import { radarOverlay } from "../../../services/radar/rainViewer";
import { useStore, useStoreSelector } from "../../../shared/hooks/useStore";
import { useTranslation } from "../../../shared/i18n/useTranslation";
import { Icon } from "../../../shared/icons/Icon/Icon";
import type { HomeEnvironment, WeatherFocus } from "../../types";
import { FamilyRadarMap } from "../FamilyRadarMap/FamilyRadarMap";

import styles from "./FamilyRadarFull.module.css";

const AGE_REFRESH_MS = 30 * 1000;

// Full-screen live radar. One latest image, swapped in place every 10 minutes.
// Zoom and pan stay; playback, the timeline, and the Lite toggle are gone.
export const FamilyRadarFull = ({
  env,
  focus,
  forecast,
}: {
  env: HomeEnvironment;
  focus: WeatherFocus;
  forecast: FamilyForecastSnapshot;
  timeFormat?: TimeFormat;
}) => {
  const { t } = useTranslation();
  const saved = useStoreSelector(env.settings, (settings) => settings.radarView);
  const viewport = radarViewport(saved, forecast);
  const map = useStore(env.runtime.radarMap);
  const panning = useStoreSelector(env.state, (state) => state.radarPanning);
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

  const zoom = (delta: number) => (event: MouseEvent) => {
    event.stopPropagation();
    env.zoomRadar(delta);
  };

  return (
    <section
      class={styles.screen}
      data-family-expanded="radar"
      data-family-radar-panning={panning ? "true" : "false"}
      aria-label={t("family.radar") + ", " + forecast.locationLabel}
    >
      <FamilyRadarMap
        chrome="full"
        enabled
        entries={timeline.entries}
        env={env}
        frameIndex={index}
        label={forecast.locationLabel}
        latitude={viewport.latitude}
        longitude={viewport.longitude}
        placeLatitude={forecast.latitude}
        placeLongitude={forecast.longitude}
        updated={updated}
        zoom={viewport.zoom}
      />
      <div class={styles.tools}>
        <div class={styles.zoom} role="group" aria-label={t("family.radarZoom")} data-family-radar-zoom>
          <button
            type="button"
            class={styles.zoomButton}
            tabIndex={-1}
            aria-label={t("family.radarZoomIn")}
            data-family-radar-zoom="1"
            data-focused={focus === "zoomIn" ? "true" : undefined}
            onClick={zoom(1)}
          >
            <Icon icon={Plus} size={32} />
          </button>
          <span class={styles.zoomLevel} data-family-radar-zoom-level>
            {viewport.zoom}
          </span>
          <button
            type="button"
            class={styles.zoomButton}
            tabIndex={-1}
            aria-label={t("family.radarZoomOut")}
            data-family-radar-zoom="-1"
            data-focused={focus === "zoomOut" ? "true" : undefined}
            onClick={zoom(-1)}
          >
            <Icon icon={Minus} size={32} />
          </button>
        </div>
        <button
          type="button"
          class={styles.toolButton}
          tabIndex={-1}
          aria-label={t("family.radarPan")}
          aria-pressed={panning ? "true" : "false"}
          data-family-radar-pan
          data-focused={focus === "pan" ? "true" : undefined}
          data-active={panning ? "true" : undefined}
          onClick={(event) => {
            event.stopPropagation();
            env.toggleRadarPanning();
          }}
        >
          <Icon icon={Move} size={26} />
          <span class={styles.toolLabel}>{t(panning ? "family.radarPanOn" : "family.radarPan")}</span>
        </button>
      </div>
      <p class={styles.hint}>{t("family.closeHint")}</p>
    </section>
  );
};
