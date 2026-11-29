import { Minus, Move, Plus } from "lucide-preact";

import type { FamilyForecastSnapshot } from "../../../contracts/familyForecast";
import type { TimeFormat } from "../../../contracts/preferences";
import { formatRadarShortTime, radarTimeline } from "../../../services/radar/radarTimeline";
import { radarViewport } from "../../../services/radar/radarView";
import { radarOverlay } from "../../../services/radar/rainViewer";
import { useStore, useStoreSelector } from "../../../shared/hooks/useStore";
import { useTranslation } from "../../../shared/i18n/useTranslation";
import { Icon } from "../../../shared/icons/Icon/Icon";
import type { HomeEnvironment } from "../../types";
import { FamilyRadarMap } from "../FamilyRadarMap/FamilyRadarMap";
import { HomeControl } from "../HomeControl/HomeControl";

import styles from "./FamilyRadarCard.module.css";

// Weather card live radar. Shows only the latest image and swaps it in place
// every 10 minutes. Zoom and pan stay; playback, timeline, and Lite are gone.
export const FamilyRadarCard = ({
  cardClass,
  enabled,
  env,
  forecast,
  registered,
  timeFormat,
}: {
  cardClass: string;
  enabled: boolean;
  env: HomeEnvironment;
  forecast: FamilyForecastSnapshot;
  registered: boolean;
  timeFormat: TimeFormat;
}) => {
  const { language, t } = useTranslation();
  const saved = useStoreSelector(env.settings, (settings) => settings.radarView);
  const focus = useStoreSelector(env.state, (state) => state.weatherFocus);
  const selectedKey = useStoreSelector(env.state, (state) => state.selected);
  const panning = useStoreSelector(env.state, (state) => state.radarPanning);
  const map = useStore(env.runtime.radarMap);
  const viewport = radarViewport(saved, forecast);
  const overlay = radarOverlay(viewport.zoom, viewport.latitude, viewport.longitude);
  const timeline = radarTimeline(map.frames, 1, overlay.kind, Math.floor(Date.now() / 1000));
  const index = timeline.nowIndex;
  const selectedEntry = timeline.entries[index] ?? null;
  const cardActive = enabled && selectedKey === "family-weather";
  const title = t("family.radar") + ", " + forecast.locationLabel + ". " + t("family.openFullScreen");
  const zoom = (delta: number) => (event: Event) => {
    event.stopPropagation();
    env.zoomRadar(delta);
  };

  return (
    <HomeControl env={env} controlKey="family-weather" className={cardClass} registered={registered} title={title}>
      <FamilyRadarMap
        chrome="card"
        enabled={enabled}
        entries={timeline.entries}
        env={env}
        frameIndex={index}
        label={forecast.locationLabel}
        latitude={viewport.latitude}
        longitude={viewport.longitude}
        placeLatitude={forecast.latitude}
        placeLongitude={forecast.longitude}
        zoom={viewport.zoom}
      />
      <div class={styles.tools} data-family-radar-panning={panning ? "true" : "false"}>
        <div class={styles.zoom} role="group" aria-label={t("family.radarZoom")} data-family-radar-zoom>
          <button
            type="button"
            class={styles.zoomButton}
            tabIndex={-1}
            aria-label={t("family.radarZoomIn")}
            data-family-radar-zoom="1"
            data-focused={cardActive && focus === "zoomIn" ? "true" : undefined}
            onClick={zoom(1)}
          >
            <Icon icon={Plus} size={24} />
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
            data-focused={cardActive && focus === "zoomOut" ? "true" : undefined}
            onClick={zoom(-1)}
          >
            <Icon icon={Minus} size={24} />
          </button>
        </div>
        <button
          type="button"
          class={styles.pan}
          tabIndex={-1}
          aria-label={t("family.radarPan")}
          aria-pressed={panning ? "true" : "false"}
          data-family-radar-pan
          data-focused={cardActive && focus === "pan" ? "true" : undefined}
          data-active={panning ? "true" : undefined}
          onClick={(event) => {
            event.stopPropagation();
            env.toggleRadarPanning();
          }}
        >
          <Icon icon={Move} size={20} />
          <span class={styles.panLabel}>{t(panning ? "family.radarPanOn" : "family.radarPan")}</span>
        </button>
      </div>
      <div class={styles.staticPill} data-family-radar-live-pill>
        <span class={styles.phase} data-radar-phase-badge="now">
          {t("family.now")}
        </span>
        <span class={styles.timeText} data-family-radar-when>
          {selectedEntry ? formatRadarShortTime(selectedEntry.time, forecast.timeZone, language, timeFormat) : ""}
        </span>
      </div>
    </HomeControl>
  );
};
