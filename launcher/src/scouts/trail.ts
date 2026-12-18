import type { AdventureProgress, AdventureStatus, ScoutsPins, ScoutsProgress } from "./model";
import { trailKey } from "./navigation";
import { activeRank } from "./progress";

export type TrailBand = "complete" | "progress" | "upcoming";

export interface TrailWaypoint {
  readonly adventureId: string;
  readonly band: TrailBand;
  readonly key: string;
  readonly name: string;
  readonly percentCompleted: number;
  readonly pinned: boolean;
}

export interface YouthTrail {
  readonly electiveDone: number;
  readonly electiveRequired: number;
  readonly firstName: string;
  readonly percentCompleted: number;
  readonly rankId: string;
  readonly rankName: string;
  readonly requiredDone: number;
  readonly requiredTotal: number;
  /** Waypoint the hiker stands on: the first in-progress adventure, otherwise the highest completed one. -1 when nothing is started. */
  readonly restIndex: number;
  readonly waypoints: readonly TrailWaypoint[];
  readonly youthId: string;
}

const BAND_RANK: Readonly<Record<TrailBand, number>> = { complete: 0, progress: 1, upcoming: 2 };

export const trailPercent = (percent: number) => String(Math.round(percent * 100)) + "%";

const bandOf = (status: AdventureStatus): TrailBand => {
  if (status === "Awarded" || status === "Completed") {
    return "complete";
  }
  if (status === "Started") {
    return "progress";
  }
  return "upcoming";
};

const finished = (adventure: AdventureProgress) => adventure.status === "Awarded" || adventure.status === "Completed";

interface ListedAdventure {
  readonly adventure: AdventureProgress;
  readonly pinned: boolean;
}

const byBand = (first: ListedAdventure, second: ListedAdventure) => {
  const band = BAND_RANK[bandOf(first.adventure.status)] - BAND_RANK[bandOf(second.adventure.status)];
  if (band !== 0) {
    return band;
  }
  if (first.adventure.sortOrder !== second.adventure.sortOrder) {
    return first.adventure.sortOrder - second.adventure.sortOrder;
  }
  return first.adventure.adventureName.localeCompare(second.adventure.adventureName);
};

const restIndexFor = (waypoints: readonly TrailWaypoint[]) => {
  if (waypoints.length === 0) {
    return -1;
  }
  const progress = waypoints.findIndex((waypoint) => waypoint.band === "progress");
  if (progress >= 0) {
    return progress;
  }
  let highestComplete = -1;
  for (let index = 0; index < waypoints.length; index += 1) {
    if (waypoints[index]?.band === "complete") {
      highestComplete = index;
    }
  }
  return highestComplete;
};

// Required adventures, then pinned electives, for the rank the scout is working on.
// Completed waypoints sit at the foot of the trail, in-progress ones in the middle,
// and adventures not yet started lead up to the summit. Each adventure is listed once.
export const trailModel = (progress: ScoutsProgress, pins: ScoutsPins): readonly YouthTrail[] =>
  progress.youth.map((youth) => {
    const rank = activeRank(youth);
    const adventures = rank?.adventures ?? [];
    const required = adventures.filter((adventure) => adventure.isRequired);
    const electives = adventures.filter((adventure) => !adventure.isRequired);
    const electiveById = new Map(electives.map((adventure) => [adventure.adventureId, adventure]));
    const pinnedIds = pins.youth.find((item) => item.youthId === youth.youthId)?.adventureIds ?? [];
    const seen = new Set<string>();
    const listed: ListedAdventure[] = [];
    for (const adventure of required) {
      if (!seen.has(adventure.adventureId)) {
        seen.add(adventure.adventureId);
        listed.push({ adventure, pinned: false });
      }
    }
    for (const adventureId of pinnedIds) {
      const adventure = electiveById.get(adventureId);
      if (adventure && !seen.has(adventure.adventureId)) {
        seen.add(adventure.adventureId);
        listed.push({ adventure, pinned: true });
      }
    }
    listed.sort(byBand);
    const waypoints = listed.map(({ adventure, pinned }) => ({
      adventureId: adventure.adventureId,
      band: bandOf(adventure.status),
      key: trailKey(youth.youthId, adventure.adventureId),
      name: adventure.adventureName,
      percentCompleted: adventure.percentCompleted,
      pinned,
    }));
    return {
      electiveDone: electives.filter(finished).length,
      electiveRequired: rank?.electivesRequired ?? 2,
      firstName: youth.firstName,
      percentCompleted: rank?.percentCompleted ?? 0,
      rankId: rank?.rankId ?? "",
      rankName: rank?.rankName ?? "",
      requiredDone: required.filter(finished).length,
      requiredTotal: required.length,
      restIndex: restIndexFor(waypoints),
      waypoints,
      youthId: youth.youthId,
    };
  });
