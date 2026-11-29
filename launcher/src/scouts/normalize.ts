import type {
  AdventureProgress,
  AdventureStatus,
  RankProgress,
  RequirementProgress,
  RequirementStatus,
  ScoutsPins,
  ScoutsProgress,
  SyncStatus,
} from "./model";

const ID_PATTERN = /^[A-Za-z0-9_.:-]{1,80}$/;
const HTTPS_URL = /^https:\/\/\S{1,500}$/;
const ELECTIVES_REQUIRED_DEFAULT = 2;
const REQUIREMENT_TEXT_LIMIT = 2000;

const present = <T>(value: T | null): value is T => value !== null;

const record = (value: unknown): Record<string, unknown> | null =>
  value !== null && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;

const foldStatus = (value: unknown) => {
  if (typeof value !== "string") {
    return "";
  }
  return value
    .trim()
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");
};

const ADVENTURE_STATUS: Readonly<Record<string, AdventureStatus>> = {
  awarded: "Awarded",
  complete: "Completed",
  completed: "Completed",
  "in progress": "Started",
  inprogress: "Started",
  "not started": "NotStarted",
  notstarted: "NotStarted",
  started: "Started",
};

const id = (value: unknown) => {
  const text = typeof value === "number" && Number.isSafeInteger(value) ? String(value) : value;
  return typeof text === "string" && ID_PATTERN.test(text) ? text : null;
};

const shortText = (value: unknown, max: number) => {
  const text = typeof value === "number" && Number.isFinite(value) ? String(value) : value;
  if (typeof text !== "string") {
    return null;
  }
  let cleaned = "";
  for (const char of text) {
    if (char.charCodeAt(0) > 31) {
      cleaned += char;
    }
  }
  cleaned = cleaned.trim();
  if (!cleaned || cleaned.length > max) {
    return null;
  }
  return cleaned;
};

const day = (value: unknown) => {
  if (typeof value !== "string") {
    return null;
  }
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(value.trim());
  return match ? match[1] : null;
};

const percent = (value: unknown) => {
  const numeric = typeof value === "string" ? Number(value.trim().replace(/%$/, "")) : value;
  if (typeof numeric !== "number" || !Number.isFinite(numeric) || numeric < 0) {
    return null;
  }
  const unit = numeric > 1 ? numeric / 100 : numeric;
  if (unit > 1) {
    return null;
  }
  return Math.round(unit * 1000) / 1000;
};

const sortOrder = (value: unknown, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.round(value)) : fallback;

const electivesRequired = (value: unknown) =>
  typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 20
    ? value
    : ELECTIVES_REQUIRED_DEFAULT;

const adventureStatus = (value: unknown, percentCompleted: number): AdventureStatus => {
  const folded = foldStatus(value);
  if (folded === "approved") {
    return "Awarded";
  }
  const mapped = ADVENTURE_STATUS[folded];
  if (mapped) {
    return mapped;
  }
  if (percentCompleted >= 1) {
    return "Completed";
  }
  if (percentCompleted > 0) {
    return "Started";
  }
  return "NotStarted";
};

const requirementStatus = (value: unknown, isCompleted: boolean): RequirementStatus => {
  const folded = foldStatus(value);
  if (folded === "approved" || folded === "awarded") {
    return "Approved";
  }
  if (folded === "completed" || folded === "complete") {
    return "Completed";
  }
  return isCompleted ? "Completed" : "NotStarted";
};

const requirement = (value: unknown, index: number): RequirementProgress | null => {
  const item = record(value);
  if (!item) {
    return null;
  }
  const placeholder = item.placeholder === true;
  const name = shortText(item.requirementName, REQUIREMENT_TEXT_LIMIT) || (placeholder ? "" : null);
  if (name === null) {
    return null;
  }
  const status = requirementStatus(item.status, item.isCompleted === true);
  const completed = day(item.dateCompleted);
  const approved = day(item.leaderApprovedDate);
  const requirementId = id(item.requirementId);
  const listNumber = shortText(item.listNumber, 12);
  return {
    isCompleted: status === "Completed" || status === "Approved",
    requirementName: name,
    requirementNumber: shortText(item.requirementNumber ?? item.listNumber ?? index + 1, 12) || String(index + 1),
    sortOrder: sortOrder(item.sortOrder, index + 1),
    status,
    ...(completed ? { dateCompleted: completed } : {}),
    ...(approved ? { leaderApprovedDate: approved } : {}),
    ...(listNumber ? { listNumber } : {}),
    ...(placeholder ? { placeholder: true } : {}),
    ...(requirementId ? { requirementId } : {}),
  };
};

const adventure = (value: unknown, index: number): AdventureProgress | null => {
  const item = record(value);
  if (!item) {
    return null;
  }
  const adventureId = id(item.adventureId);
  const adventureName = shortText(item.adventureName, 80);
  if (!adventureId || !adventureName) {
    return null;
  }
  const percentCompleted = percent(item.percentCompleted) ?? 0;
  const rankId = id(item.rankId);
  const imageUrl = typeof item.imageUrl === "string" && HTTPS_URL.test(item.imageUrl) ? item.imageUrl : null;
  const awardedDate = day(item.awardedDate);
  const dateCompleted = day(item.dateCompleted);
  const leaderApprovedDate = day(item.leaderApprovedDate);
  const markedDateCompleted = day(item.markedDateCompleted);
  return {
    adventureId,
    adventureName,
    isRequired: item.isRequired === true,
    percentCompleted,
    sortOrder: sortOrder(item.sortOrder, index + 1),
    status: adventureStatus(item.status, percentCompleted),
    ...(awardedDate ? { awardedDate } : {}),
    ...(item.awarded === true ? { awarded: true } : {}),
    ...(dateCompleted ? { dateCompleted } : {}),
    ...(imageUrl ? { imageUrl } : {}),
    ...(leaderApprovedDate ? { leaderApprovedDate } : {}),
    ...(markedDateCompleted ? { markedDateCompleted } : {}),
    ...(rankId ? { rankId } : {}),
    ...(Array.isArray(item.requirements) ? { requirements: item.requirements.map(requirement).filter(present) } : {}),
    ...(item.requirementsHidden === true ? { requirementsHidden: true } : {}),
  };
};

const rankSlug = (rankName: string, index: number) => {
  const slug = rankName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return id(slug) || "rank-" + String(index + 1);
};

const rank = (value: unknown, index: number): RankProgress | null => {
  const item = record(value);
  if (!item) {
    return null;
  }
  const rankName = shortText(item.rankName, 40);
  if (!rankName) {
    return null;
  }
  const percentCompleted = percent(item.percentCompleted) ?? 0;
  const awardedDate = day(item.awardedDate);
  return {
    adventures: Array.isArray(item.adventures) ? item.adventures.map(adventure).filter(present) : [],
    electivesRequired: electivesRequired(item.electivesRequired),
    percentCompleted,
    rankId: id(item.rankId) || rankSlug(rankName, index),
    rankName,
    status: adventureStatus(item.status, percentCompleted),
    ...(awardedDate ? { awardedDate } : {}),
  };
};

const youth = (value: unknown) => {
  const item = record(value);
  if (!item) {
    return null;
  }
  const youthId = id(item.youthId);
  const firstName = shortText(item.firstName, 40);
  const ranks = Array.isArray(item.ranks) ? item.ranks.map(rank).filter(present) : [];
  if (!youthId || !firstName || ranks.length === 0) {
    return null;
  }
  return { firstName, ranks, youthId };
};

const syncStatus = (value: unknown): SyncStatus => (value === "partial" || value === "seed" ? value : "ok");

// Drops unknown fields. Percents may be 0–1 or 0–100, and status words are case-insensitive.
export const normalizeProgress = (value: unknown): ScoutsProgress | null => {
  const item = record(value);
  if (!item || (item.schemaVersion !== undefined && item.schemaVersion !== 1)) {
    return null;
  }
  const list = Array.isArray(item.youth) ? item.youth.map(youth).filter(present) : [];
  if (list.length === 0) {
    return null;
  }
  return {
    schemaVersion: 1,
    syncStatus: syncStatus(item.syncStatus),
    syncedAt: typeof item.syncedAt === "string" && item.syncedAt ? item.syncedAt : null,
    youth: list,
  };
};

const pinYouth = (value: unknown) => {
  const item = record(value);
  if (!item) {
    return null;
  }
  const youthId = id(item.youthId);
  if (!youthId || !Array.isArray(item.adventureIds)) {
    return null;
  }
  const adventureIds: string[] = [];
  for (const candidate of item.adventureIds) {
    const adventureId = id(candidate);
    if (adventureId && !adventureIds.includes(adventureId)) {
      adventureIds.push(adventureId);
    }
    if (adventureIds.length >= 40) {
      break;
    }
  }
  return { adventureIds, youthId };
};

export const normalizePins = (value: unknown): ScoutsPins | null => {
  const item = record(value);
  if (!item || (item.schemaVersion !== undefined && item.schemaVersion !== 1) || !Array.isArray(item.youth)) {
    return null;
  }
  return { schemaVersion: 1, youth: item.youth.map(pinYouth).filter(present) };
};

export const cleanApiBaseUrl = (value: string, fallback: string) => {
  try {
    const url = new URL(value.trim());
    if ((url.protocol !== "https:" && url.protocol !== "http:") || url.username || url.password) {
      return fallback;
    }
    return url.origin;
  } catch {
    return fallback;
  }
};
