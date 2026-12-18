import type { QuietTime, QuietTimeDays } from "../contracts/preferences";

// Whole hours on the TV's local clock. 7 means 7:00, and the window runs until the end hour.
export const QUIET_TIME_FIRST_HOUR = 0;
export const QUIET_TIME_LAST_HOUR = 23;
export const HOURS_PER_DAY = 24;
export const MAX_QUIET_TIMES = 8;

export const DEFAULT_QUIET_TIME_ID = "weekday-morning";
// First run, and any saved settings that never stored quiet hours, start with this window.
export const DEFAULT_QUIET_TIMES: readonly QuietTime[] = Object.freeze([
  Object.freeze({
    id: DEFAULT_QUIET_TIME_ID,
    enabled: true,
    days: "weekdays",
    startHour: 7,
    endHour: 8,
  }),
]);

export const ADDED_QUIET_TIME_START_HOUR = 21;
export const ADDED_QUIET_TIME_END_HOUR = 22;

const HOUR_MS = 60 * 60 * 1000;
const QUIET_TIME_DAYS: readonly QuietTimeDays[] = ["weekdays", "weekends", "everyday"];
const QUIET_TIME_ID = /^[A-Za-z0-9_.-]{1,80}$/;

export const addedQuietTime = (id: string): QuietTime => ({
  id,
  enabled: true,
  days: "everyday",
  startHour: ADDED_QUIET_TIME_START_HOUR,
  endHour: ADDED_QUIET_TIME_END_HOUR,
});

export const createQuietTimeId = (now: number, taken: readonly string[]) => {
  const used = new Set(taken);
  const base = Math.trunc(Math.abs(now)).toString(36);
  let id = "quiet-" + base;
  let salt = 0;
  while (used.has(id)) {
    salt += 1;
    id = "quiet-" + base + "-" + salt.toString(36);
  }
  return id;
};

export const nextQuietTimeDays = (days: QuietTimeDays): QuietTimeDays => {
  const index = QUIET_TIME_DAYS.indexOf(days);
  return QUIET_TIME_DAYS[(index + 1) % QUIET_TIME_DAYS.length];
};

export const stepHour = (hour: number, steps: number) => {
  const wrapped = (hour + Math.trunc(steps)) % HOURS_PER_DAY;
  return wrapped < 0 ? wrapped + HOURS_PER_DAY : wrapped;
};

const hourValue = (value: unknown) =>
  typeof value === "number" &&
  Number.isInteger(value) &&
  value >= QUIET_TIME_FIRST_HOUR &&
  value <= QUIET_TIME_LAST_HOUR
    ? value
    : null;

const dayValue = (value: unknown): QuietTimeDays | null =>
  value === "weekdays" || value === "weekends" || value === "everyday" ? value : null;

const quietTimeFromUnknown = (value: unknown): QuietTime | null => {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }
  const item = value as Record<string, unknown>;
  const days = dayValue(item.days);
  const startHour = hourValue(item.startHour);
  const endHour = hourValue(item.endHour);
  if (typeof item.id !== "string" || !QUIET_TIME_ID.test(item.id) || typeof item.enabled !== "boolean") {
    return null;
  }
  if (days === null || startHour === null || endHour === null) {
    return null;
  }
  return { id: item.id, enabled: item.enabled, days, startHour, endHour };
};

// A missing value uses the fallback. An array is a saved choice, including an empty one.
export const normalizeQuietTimes = (value: unknown, fallback: readonly QuietTime[]): QuietTime[] => {
  const source = Array.isArray(value) ? value : fallback;
  const seen = new Set<string>();
  const rules: QuietTime[] = [];
  for (const item of source) {
    const rule = quietTimeFromUnknown(item);
    if (!rule || seen.has(rule.id)) {
      continue;
    }
    seen.add(rule.id);
    rules.push(rule);
    if (rules.length === MAX_QUIET_TIMES) {
      break;
    }
  }
  return rules;
};

const isWeekend = (day: number) => day === 0 || day === 6;

const matchesDay = (days: QuietTimeDays, day: number) => {
  if (days === "everyday") {
    return true;
  }
  if (days === "weekends") {
    return isWeekend(day);
  }
  return !isWeekend(day);
};

// Hours are half-open: 7–8 covers 7:00 up to but not including 8:00.
// Overnight (startHour > endHour) continues past midnight. The day category is today's
// calendar day, so Monday 5:00 is a weekday even when the window started Sunday evening.
const matchesHour = (rule: QuietTime, hour: number) => {
  if (rule.startHour === rule.endHour) {
    return false;
  }
  if (rule.startHour < rule.endHour) {
    return hour >= rule.startHour && hour < rule.endHour;
  }
  return hour >= rule.startHour || hour < rule.endHour;
};

export const isQuietTimeRuleActive = (rule: QuietTime, date: Date) =>
  rule.enabled && matchesDay(rule.days, date.getDay()) && matchesHour(rule, date.getHours());

export const isInQuietTime = (rules: readonly QuietTime[], date: Date) =>
  rules.some((rule) => isQuietTimeRuleActive(rule, date));

// Quiet hours only change when the local hour changes, so the screensaver can sleep until then.
export const msUntilNextHour = (at: number) => {
  const date = new Date(at);
  const elapsed = date.getMinutes() * 60 * 1000 + date.getSeconds() * 1000 + date.getMilliseconds();
  const remaining = HOUR_MS - elapsed;
  return remaining > 0 ? remaining : HOUR_MS;
};
