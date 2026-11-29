import type { MessageKey } from "../shared/i18n/catalogues";

import type {
  AdventureProgress,
  AdventureStatus,
  RankProgress,
  RequirementStatus,
  ScoutsPins,
  ScoutsProgress,
  YouthProgress,
} from "./model";
import { allElectivesKey, electiveKey, requirementKey, tileKey } from "./navigation";

export interface AdventureItem {
  readonly adventureId: string;
  readonly imageUrl?: string;
  readonly key: string;
  readonly name: string;
  readonly percentCompleted: number;
  readonly pinned: boolean;
  readonly status: AdventureStatus;
}

export interface ChecklistModel {
  readonly adventureId: string;
  readonly doneCount: number;
  readonly firstName: string;
  readonly hidden: boolean;
  readonly imageUrl?: string;
  readonly isRequired: boolean;
  readonly name: string;
  readonly pending: boolean;
  readonly percentCompleted: number;
  readonly pinned: boolean;
  readonly rankId: string;
  readonly rankName: string;
  readonly requirements: readonly RequirementItem[];
  readonly status: AdventureStatus;
  readonly youthId: string;
}

export interface RequirementItem {
  readonly dateCompleted?: string;
  readonly key: string;
  readonly requirementName: string;
  readonly requirementNumber: string;
  readonly status: RequirementStatus;
}

export interface YouthColumnModel {
  readonly allKey: string;
  readonly electiveDone: number;
  readonly electiveRequired: number;
  readonly firstName: string;
  readonly percentCompleted: number;
  readonly pinned: readonly AdventureItem[];
  readonly pinnedCount: number;
  readonly rankId: string;
  readonly rankName: string;
  readonly required: readonly AdventureItem[];
  readonly requiredDone: number;
  readonly youthId: string;
}

const STATUS_LABELS: Readonly<Record<AdventureStatus | RequirementStatus, MessageKey>> = {
  Approved: "scouts.approved",
  Awarded: "scouts.awarded",
  Completed: "scouts.completed",
  NotStarted: "scouts.notStarted",
  Started: "scouts.started",
};

export const statusLabel = (status: AdventureStatus | RequirementStatus): MessageKey => STATUS_LABELS[status];

export const rankFinished = (rank: RankProgress) =>
  rank.status === "Awarded" || (rank.status === "Completed" && rank.percentCompleted >= 1);

export const activeRank = (youth: YouthProgress): RankProgress | null => {
  const working = youth.ranks.find((rank) => !rankFinished(rank));
  return working ?? youth.ranks[youth.ranks.length - 1] ?? null;
};

const byOrder = (first: AdventureProgress, second: AdventureProgress) => first.sortOrder - second.sortOrder;

const toItem = (adventure: AdventureProgress, key: string, pinned: boolean): AdventureItem => ({
  adventureId: adventure.adventureId,
  key,
  name: adventure.adventureName,
  percentCompleted: adventure.percentCompleted,
  pinned,
  status: adventure.status,
  ...(adventure.imageUrl ? { imageUrl: adventure.imageUrl } : {}),
});

const pinnedIds = (pins: ScoutsPins, youthId: string) =>
  pins.youth.find((item) => item.youthId === youthId)?.adventureIds ?? [];

export const boardModel = (progress: ScoutsProgress, pins: ScoutsPins): readonly YouthColumnModel[] =>
  progress.youth.map((youth) => {
    const rank = activeRank(youth);
    const required = (rank?.adventures ?? []).filter((adventure) => adventure.isRequired).sort(byOrder);
    const electives = (rank?.adventures ?? []).filter((adventure) => !adventure.isRequired).sort(byOrder);
    const electiveById = new Map(electives.map((adventure) => [adventure.adventureId, adventure]));
    const pinned: AdventureItem[] = [];
    for (const adventureId of pinnedIds(pins, youth.youthId)) {
      const adventure = electiveById.get(adventureId);
      if (adventure) {
        pinned.push(toItem(adventure, tileKey(youth.youthId, adventure.adventureId), true));
      }
    }
    const earned = (adventure: AdventureProgress) => adventure.status === "Completed" || adventure.status === "Awarded";
    return {
      allKey: allElectivesKey(youth.youthId),
      electiveDone: electives.filter(earned).length,
      electiveRequired: rank?.electivesRequired ?? 2,
      firstName: youth.firstName,
      percentCompleted: rank?.percentCompleted ?? 0,
      pinned,
      pinnedCount: pinned.length,
      rankId: rank?.rankId ?? "",
      rankName: rank?.rankName ?? "",
      required: required.map((adventure) => toItem(adventure, tileKey(youth.youthId, adventure.adventureId), false)),
      requiredDone: required.filter(earned).length,
      youthId: youth.youthId,
    };
  });

export const electiveItems = (
  progress: ScoutsProgress,
  pins: ScoutsPins,
  youthId: string,
): readonly AdventureItem[] => {
  const youth = progress.youth.find((item) => item.youthId === youthId);
  const rank = youth ? activeRank(youth) : null;
  if (!youth || !rank) {
    return [];
  }
  const selected = new Set(pinnedIds(pins, youthId));
  return rank.adventures
    .filter((adventure) => !adventure.isRequired)
    .sort(byOrder)
    .map((adventure) =>
      toItem(adventure, electiveKey(youthId, adventure.adventureId), selected.has(adventure.adventureId)),
    );
};

const findAdventure = (progress: ScoutsProgress, youthId: string, adventureId: string) => {
  const youth = progress.youth.find((item) => item.youthId === youthId);
  const rank = youth ? activeRank(youth) : null;
  const adventure = rank?.adventures.find((item) => item.adventureId === adventureId);
  return youth && adventure ? { adventure, youth } : null;
};

export const checklistModel = (
  progress: ScoutsProgress,
  pins: ScoutsPins,
  youthId: string,
  adventureId: string,
): ChecklistModel | null => {
  const found = findAdventure(progress, youthId, adventureId);
  if (!found) {
    return null;
  }
  const requirements = (found.adventure.requirements ?? [])
    .filter((item) => !item.placeholder && item.requirementName)
    .slice()
    .sort((first, second) => first.sortOrder - second.sortOrder);
  const hidden =
    found.adventure.requirementsHidden === true ||
    (found.adventure.requirements ?? []).some((item) => item.placeholder === true);
  const shown = requirements.map((item, index) => ({
    key: requirementKey(index),
    requirementName: item.requirementName,
    requirementNumber: item.requirementNumber,
    status: item.status,
    ...(item.dateCompleted ? { dateCompleted: item.dateCompleted } : {}),
  }));
  const rank = activeRank(found.youth);
  return {
    adventureId,
    doneCount: shown.filter((item) => item.status === "Completed" || item.status === "Approved").length,
    firstName: found.youth.firstName,
    hidden: hidden && shown.length === 0,
    isRequired: found.adventure.isRequired,
    name: found.adventure.adventureName,
    pending: !hidden && shown.length === 0,
    percentCompleted: found.adventure.percentCompleted,
    pinned: pinnedIds(pins, youthId).includes(adventureId),
    rankId: rank?.rankId ?? "",
    rankName: rank?.rankName ?? "",
    requirements: shown,
    status: found.adventure.status,
    youthId,
    ...(found.adventure.imageUrl ? { imageUrl: found.adventure.imageUrl } : {}),
  };
};

export const formatScoutDate = (day: string, language: string) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) {
    return day;
  }
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return new Intl.DateTimeFormat(language, { day: "numeric", month: "short", year: "numeric" }).format(date);
};

export const formatSynced = (
  iso: string | null,
  language: string,
  now: number,
): { readonly key: "scouts.lastSynced" | "scouts.notSynced" | "scouts.syncedToday"; readonly time: string } => {
  if (!iso) {
    return { key: "scouts.notSynced", time: "" };
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return { key: "scouts.lastSynced", time: iso };
  }
  const today = new Date(now);
  const sameDay =
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate();
  if (sameDay) {
    return {
      key: "scouts.syncedToday",
      time: new Intl.DateTimeFormat(language, { hour: "numeric", minute: "2-digit" }).format(date),
    };
  }
  return { key: "scouts.lastSynced", time: formatSyncTime(iso, language) };
};

export const formatSyncTime = (iso: string, language: string) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return new Intl.DateTimeFormat(language, {
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    month: "short",
  }).format(date);
};

export const endpointHost = (apiBaseUrl: string) => {
  try {
    return new URL(apiBaseUrl).host;
  } catch {
    return apiBaseUrl;
  }
};
