// Scouts progress and elective pins, stored beside the calendar relay in the same
// private Blob store. Reads are public. Progress writes and pin writes use different tokens.
import { readFileSync } from "node:fs";
import { timingSafeEqual } from "node:crypto";

const PROGRESS_PATH = "scouts/progress.json";
const PINS_PATH = "scouts/pins.json";
const MAX_BODY_CHARS = 256 * 1024;
const ID_PATTERN = /^[A-Za-z0-9_.:-]{1,80}$/;
const HTTPS_URL = /^https:\/\/\S{1,500}$/;

const seedDocument = JSON.parse(readFileSync(new URL("../data/scouts-seed.json", import.meta.url), "utf8"));

const CORS = {
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Max-Age": "86400",
  "Cache-Control": "no-store",
};

const json = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });

const clone = (value) => JSON.parse(JSON.stringify(value));

const record = (value) => (value !== null && typeof value === "object" && !Array.isArray(value) ? value : null);

const foldStatus = (value) => {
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

const ADVENTURE_STATUS = {
  awarded: "Awarded",
  complete: "Completed",
  completed: "Completed",
  "in progress": "Started",
  inprogress: "Started",
  "not started": "NotStarted",
  notstarted: "NotStarted",
  started: "Started",
};

const id = (value) => {
  const text = typeof value === "number" && Number.isSafeInteger(value) ? String(value) : value;
  return typeof text === "string" && ID_PATTERN.test(text) ? text : null;
};

const shortText = (value, max) => {
  const text = typeof value === "number" && Number.isFinite(value) ? String(value) : value;
  if (typeof text !== "string") {
    return null;
  }
  const cleaned = text.replace(/[\u0000-\u001f]/g, "").trim();
  if (!cleaned || cleaned.length > max) {
    return null;
  }
  return cleaned;
};

const day = (value) => {
  if (typeof value !== "string") {
    return null;
  }
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(value.trim());
  return match ? match[1] : null;
};

const percent = (value) => {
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

const sortOrder = (value, fallback) =>
  typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.round(value)) : fallback;

const electivesRequired = (value) =>
  typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 20 ? value : 2;

const rankSlug = (rankName, index) => {
  const slug = rankName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return id(slug) || "rank-" + String(index + 1);
};

const adventureStatus = (value, percentCompleted) => {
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

const requirementStatus = (value, isCompleted) => {
  const folded = foldStatus(value);
  if (folded === "approved" || folded === "awarded") {
    return "Approved";
  }
  if (folded === "completed" || folded === "complete") {
    return "Completed";
  }
  if (folded === "not started" || folded === "notstarted" || folded === "") {
    return isCompleted ? "Completed" : "NotStarted";
  }
  return isCompleted ? "Completed" : "NotStarted";
};

const requirement = (value, index) => {
  const item = record(value);
  if (!item) {
    return null;
  }
  const placeholder = item.placeholder === true;
  const name = shortText(item.requirementName, 2000) || (placeholder ? "" : null);
  if (name === null) {
    return null;
  }
  const status = requirementStatus(item.status, item.isCompleted === true);
  const number = shortText(item.requirementNumber ?? item.listNumber ?? index + 1, 12) || String(index + 1);
  const result = {
    isCompleted: status === "Completed" || status === "Approved",
    requirementName: name,
    requirementNumber: number,
    sortOrder: sortOrder(item.sortOrder, index + 1),
    status,
  };
  const requirementId = id(item.requirementId);
  if (requirementId) {
    result.requirementId = requirementId;
  }
  const listNumber = shortText(item.listNumber, 12);
  if (listNumber) {
    result.listNumber = listNumber;
  }
  const completed = day(item.dateCompleted);
  if (completed) {
    result.dateCompleted = completed;
  }
  const approved = day(item.leaderApprovedDate);
  if (approved) {
    result.leaderApprovedDate = approved;
  }
  if (placeholder) {
    result.placeholder = true;
  }
  return result;
};

const adventure = (value, index) => {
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
  const result = {
    adventureId,
    adventureName,
    isRequired: item.isRequired === true,
    percentCompleted,
    sortOrder: sortOrder(item.sortOrder, index + 1),
    status: adventureStatus(item.status, percentCompleted),
  };
  const rankId = id(item.rankId);
  if (rankId) {
    result.rankId = rankId;
  }
  if (typeof item.imageUrl === "string" && HTTPS_URL.test(item.imageUrl)) {
    result.imageUrl = item.imageUrl;
  }
  for (const field of ["awardedDate", "dateCompleted", "leaderApprovedDate", "markedDateCompleted"]) {
    const parsed = day(item[field]);
    if (parsed) {
      result[field] = parsed;
    }
  }
  if (item.awarded === true) {
    result.awarded = true;
  }
  if (item.requirementsHidden === true) {
    result.requirementsHidden = true;
  }
  if (Array.isArray(item.requirements)) {
    result.requirements = item.requirements.map(requirement).filter(Boolean);
  }
  return result;
};

const rank = (value, index) => {
  const item = record(value);
  if (!item) {
    return null;
  }
  const rankName = shortText(item.rankName, 40);
  if (!rankName) {
    return null;
  }
  const percentCompleted = percent(item.percentCompleted) ?? 0;
  const adventures = Array.isArray(item.adventures) ? item.adventures.map(adventure).filter(Boolean) : [];
  const result = {
    adventures,
    electivesRequired: electivesRequired(item.electivesRequired),
    percentCompleted,
    rankId: id(item.rankId) || rankSlug(rankName, index),
    rankName,
    status: adventureStatus(item.status, percentCompleted),
  };
  const awardedDate = day(item.awardedDate);
  if (awardedDate) {
    result.awardedDate = awardedDate;
  }
  return result;
};

const youth = (value) => {
  const item = record(value);
  if (!item) {
    return null;
  }
  const youthId = id(item.youthId);
  const firstName = shortText(item.firstName, 40);
  const ranks = Array.isArray(item.ranks) ? item.ranks.map(rank).filter(Boolean) : [];
  if (!youthId || !firstName || ranks.length === 0) {
    return null;
  }
  return { firstName, ranks, youthId };
};

// Accepts the stored document or a sync body. Unknown fields are dropped.
// Percents may be 0–1 or 0–100. Status words are case-insensitive.
export const normalizeProgress = (value) => {
  const item = record(value);
  if (!item || (item.schemaVersion !== undefined && item.schemaVersion !== 1)) {
    return null;
  }
  const list = Array.isArray(item.youth) ? item.youth.map(youth).filter(Boolean) : [];
  if (list.length === 0) {
    return null;
  }
  let syncStatus = "ok";
  if (item.syncStatus === "partial" || item.syncStatus === "seed") {
    syncStatus = item.syncStatus;
  }
  return {
    schemaVersion: 1,
    syncStatus,
    syncedAt: typeof item.syncedAt === "string" && item.syncedAt ? item.syncedAt : null,
    youth: list,
  };
};

const pinYouth = (value) => {
  const item = record(value);
  if (!item) {
    return null;
  }
  const youthId = id(item.youthId);
  if (!youthId || !Array.isArray(item.adventureIds)) {
    return null;
  }
  const adventureIds = [];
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

export const normalizePins = (value) => {
  const item = record(value);
  if (!item || (item.schemaVersion !== undefined && item.schemaVersion !== 1) || !Array.isArray(item.youth)) {
    return null;
  }
  return { schemaVersion: 1, youth: item.youth.map(pinYouth).filter(Boolean) };
};

const SEED_PROGRESS = normalizeProgress(seedDocument.progress);
const SEED_PINS = normalizePins(seedDocument.pins);
if (!SEED_PROGRESS || !SEED_PINS) {
  throw new Error("Scouts seed data is invalid.");
}

const bearer = (request) => {
  const header = request.headers.get("authorization") || "";
  const match = /^Bearer\s+(\S+)$/i.exec(header);
  return match ? match[1] : "";
};

const sameSecret = (expected, actual) => {
  if (typeof expected !== "string" || expected.length === 0 || typeof actual !== "string") {
    return false;
  }
  const left = Buffer.from(expected);
  const right = Buffer.from(actual);
  const length = Math.max(left.length, right.length);
  const paddedLeft = Buffer.alloc(length);
  const paddedRight = Buffer.alloc(length);
  left.copy(paddedLeft);
  right.copy(paddedRight);
  return left.length === right.length && timingSafeEqual(paddedLeft, paddedRight);
};

const authorize = (request, expected) => {
  if (typeof expected !== "string" || expected.length === 0) {
    return json(503, { error: "unconfigured" });
  }
  if (!sameSecret(expected, bearer(request))) {
    return json(401, { error: "unauthorized" });
  }
  return null;
};

const readJson = async (request) => {
  let text = "";
  try {
    text = await request.text();
  } catch {
    return { error: "bad-payload" };
  }
  if (text.length > MAX_BODY_CHARS) {
    return { error: "too-large" };
  }
  try {
    return { value: JSON.parse(text) };
  } catch {
    return { error: "bad-payload" };
  }
};

export const createScouts = ({ env, now = () => Date.now(), store }) => {
  const readSafe = async (pathname) => {
    try {
      return await store.read(pathname);
    } catch {
      return null;
    }
  };
  const loadProgress = async () => normalizeProgress(await readSafe(PROGRESS_PATH)) || clone(SEED_PROGRESS);
  const loadPins = async () => normalizePins(await readSafe(PINS_PATH)) || clone(SEED_PINS);
  const syncOf = (progress) => ({ status: progress.syncStatus, syncedAt: progress.syncedAt });

  const handle = async (request, parts, method) => {
    const path = parts.join("/");
    if (path === "" && method === "GET") {
      const progress = await loadProgress();
      const pins = await loadPins();
      return json(200, { pins, progress, sync: syncOf(progress) });
    }
    if (path === "sync" && method === "GET") {
      return json(200, syncOf(await loadProgress()));
    }
    if (path === "pins" && method === "GET") {
      return json(200, await loadPins());
    }
    if (path === "pins" && method === "PUT") {
      const denied = authorize(request, env.SCOUTS_PINS_TOKEN);
      if (denied) {
        return denied;
      }
      const body = await readJson(request);
      if (body.error) {
        return json(body.error === "too-large" ? 413 : 400, { error: body.error });
      }
      const pins = normalizePins(body.value);
      if (!pins) {
        return json(400, { error: "bad-payload" });
      }
      await store.write(PINS_PATH, pins, { overwrite: true });
      return json(200, pins);
    }
    if (path === "progress" && method === "PUT") {
      const denied = authorize(request, env.SCOUTS_SYNC_SECRET);
      if (denied) {
        return denied;
      }
      const body = await readJson(request);
      if (body.error) {
        return json(body.error === "too-large" ? 413 : 400, { error: body.error });
      }
      const progress = normalizeProgress(body.value);
      if (!progress) {
        return json(400, { error: "bad-payload" });
      }
      const requested = record(body.value);
      const stored = {
        ...progress,
        syncStatus: requested && requested.syncStatus === "partial" ? "partial" : "ok",
        syncedAt: new Date(now()).toISOString(),
      };
      await store.write(PROGRESS_PATH, stored, { overwrite: true });
      return json(200, { progress: stored, sync: syncOf(stored) });
    }
    if (path === "" || path === "sync" || path === "pins" || path === "progress") {
      return json(405, { error: "method" });
    }
    return json(404, { error: "not-found" });
  };

  return { handle };
};
