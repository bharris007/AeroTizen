import type { Translate } from "../../shared/i18n/createTranslations";
import { type TrailBand, trailPercent, type TrailWaypoint, type YouthTrail } from "../trail";
import {
  PANE_CURVE,
  PANE_SUMMIT,
  PANORAMA_CURVE,
  PANORAMA_SUMMIT,
  placeWaypoints,
  pointList,
  trailStroke,
} from "../trailGeometry";

import { SummitEmblem } from "./SummitEmblem";
import styles from "./TrailScene.module.css";

const STROKE: Readonly<Record<TrailBand, string>> = {
  complete: "#3ee08a",
  progress: "#ffc14d",
  upcoming: "#5eb6ff",
};

export const TRAIL_ART = {
  hiker: "assets/scouts/scout-hiker.png",
  pane: "assets/scouts/trail-bg-pane.jpg",
  panorama: "assets/scouts/trail-bg-panoramic.jpg",
} as const;

const bandStatus = (band: TrailBand, t: Translate) => {
  if (band === "complete") {
    return t("scouts.completed");
  }
  if (band === "progress") {
    return t("scouts.inProgress");
  }
  return t("scouts.notStarted");
};

const accessibleName = (waypoint: TrailWaypoint, t: Translate) => {
  const status = bandStatus(waypoint.band, t);
  if (waypoint.band === "progress") {
    return waypoint.name + ", " + status + ", " + trailPercent(waypoint.percentCompleted);
  }
  return waypoint.name + ", " + status;
};

export const TrailScene = ({
  focusedKey,
  onActivate,
  t,
  trail,
  variant,
}: {
  focusedKey: string | null;
  onActivate?: (key: string) => void;
  t: Translate;
  trail: YouthTrail;
  variant: "pane" | "panorama";
}) => {
  const curve = variant === "panorama" ? PANORAMA_CURVE : PANE_CURVE;
  const summit = variant === "panorama" ? PANORAMA_SUMMIT : PANE_SUMMIT;
  const points = placeWaypoints(curve, trail.waypoints.length);
  const stroke = trailStroke(
    curve,
    trail.waypoints.map((waypoint) => waypoint.band),
  );
  const hikerIndex = trail.restIndex;
  const hikerPoint = hikerIndex >= 0 && points[hikerIndex] ? points[hikerIndex] : curve[0];
  const hikerAdventure = hikerIndex >= 0 ? trail.waypoints[hikerIndex]?.adventureId : undefined;
  const restAdventure = trail.restIndex >= 0 ? trail.waypoints[trail.restIndex]?.adventureId : undefined;
  const bands: readonly TrailBand[] = ["complete", "progress", "upcoming"];
  return (
    <div
      class={styles.scene}
      data-trail-variant={variant}
      data-rest-adventure={restAdventure ?? ""}
      data-youth={trail.youthId}
    >
      <img class={styles.photo} src={TRAIL_ART[variant]} alt="" />
      {variant === "pane" ? <div class={styles.vignette} /> : null}
      <svg class={styles.trail} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {bands.map((band) =>
          stroke[band].length > 1 ? (
            <g key={band}>
              <polyline
                points={pointList(stroke[band])}
                fill="none"
                stroke={STROKE[band]}
                stroke-width={band === "upcoming" ? 7 : 12}
                stroke-opacity="0.35"
                stroke-linecap="round"
                stroke-linejoin="round"
                vector-effect="non-scaling-stroke"
              />
              <polyline
                points={pointList(stroke[band])}
                fill="none"
                stroke={STROKE[band]}
                stroke-width={band === "upcoming" ? 3 : 4.5}
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-dasharray={band === "upcoming" ? "7 9" : undefined}
                vector-effect="non-scaling-stroke"
              />
            </g>
          ) : null,
        )}
      </svg>
      <div class={styles.glow} style={{ left: summit.x + "%", top: summit.y + "%" }} />
      <div class={styles.emblem} style={{ left: summit.x + "%", top: summit.y + "%" }}>
        <SummitEmblem rankId={trail.rankId} />
      </div>
      <div
        class={styles.hiker}
        data-hiker
        data-adventure={hikerAdventure ?? ""}
        style={{ left: hikerPoint.x + "%", top: hikerPoint.y + "%" }}
      >
        <img class={styles.hikerImage} src={TRAIL_ART.hiker} alt="" />
      </div>
      <div class={styles.identity}>
        <h2 class={styles.scoutName}>{trail.firstName}</h2>
        <p class={styles.rank}>
          {trail.rankName}
          {trail.rankName ? " · " + trailPercent(trail.percentCompleted) : ""}
        </p>
        {variant === "panorama" ? (
          <p class={styles.counts}>
            {t("scouts.trailCounts", {
              done: trail.requiredDone,
              earned: trail.electiveDone,
              electives: trail.electiveRequired,
              total: trail.requiredTotal,
            })}
          </p>
        ) : null}
      </div>
      {trail.waypoints.map((waypoint, index) => {
        const point = points[index];
        if (!point) {
          return null;
        }
        const focused = waypoint.key === focusedKey;
        return (
          <span
            key={waypoint.key}
            class={styles.marker}
            data-band={waypoint.band}
            data-focused={focused ? "true" : undefined}
            data-trail-marker={waypoint.adventureId}
            style={{ left: point.x + "%", top: point.y + "%" }}
            aria-hidden="true"
          >
            {waypoint.band === "complete" ? (
              <svg viewBox="0 0 16 16" class={styles.check}>
                <path
                  d="M3.2 8.2 L6.6 11.5 L12.8 4.6"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2.4"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            ) : null}
          </span>
        );
      })}
      {trail.waypoints.map((waypoint, index) => {
        const point = points[index];
        if (!point) {
          return null;
        }
        const focused = waypoint.key === focusedKey;
        const name =
          waypoint.band === "progress"
            ? waypoint.name + " · " + trailPercent(waypoint.percentCompleted)
            : waypoint.name;
        const common = {
          "data-adventure": waypoint.adventureId,
          "data-band": waypoint.band,
          "data-focused": focused ? "true" : undefined,
          "data-trail-waypoint": waypoint.adventureId,
          class: styles.waypoint,
          style: { left: point.x + "%", top: point.y + "%" },
        };
        if (!onActivate) {
          return (
            <div key={waypoint.key} {...common}>
              <span class={styles.waypointName}>{name}</span>
            </div>
          );
        }
        return (
          <button
            key={waypoint.key}
            type="button"
            {...common}
            aria-label={accessibleName(waypoint, t)}
            onClick={(event) => {
              event.stopPropagation();
              onActivate(waypoint.key);
            }}
          >
            <span class={styles.waypointName}>{name}</span>
          </button>
        );
      })}
    </div>
  );
};
