import { expect, test } from "vitest";

import {
  ADDED_QUIET_TIME_END_HOUR,
  ADDED_QUIET_TIME_START_HOUR,
  addedQuietTime,
  createQuietTimeId,
  DEFAULT_QUIET_TIME_ID,
  DEFAULT_QUIET_TIMES,
  isInQuietTime,
  isQuietTimeRuleActive,
  MAX_QUIET_TIMES,
  msUntilNextHour,
  nextQuietTimeDays,
  normalizeQuietTimes,
  stepHour,
} from "./quietTime";

const at = (day: number, hour: number, minute = 0, second = 0, ms = 0) =>
  new Date(2026, 11, day, hour, minute, second, ms);

const rule = (days: "everyday" | "weekdays" | "weekends", startHour: number, endHour: number, enabled = true) => ({
  id: days + "-" + startHour + "-" + endHour,
  enabled,
  days,
  startHour,
  endHour,
});

test("the first-run window is weekday mornings, 7:00 to 8:00", () => {
  expect(DEFAULT_QUIET_TIMES).toEqual([
    { id: DEFAULT_QUIET_TIME_ID, enabled: true, days: "weekdays", startHour: 7, endHour: 8 },
  ]);
  expect(isInQuietTime(DEFAULT_QUIET_TIMES, at(14, 7, 0))).toBe(true);
  expect(isInQuietTime(DEFAULT_QUIET_TIMES, at(14, 7, 59))).toBe(true);
  expect(isInQuietTime(DEFAULT_QUIET_TIMES, at(18, 7, 30))).toBe(true);
  expect(isInQuietTime(DEFAULT_QUIET_TIMES, at(14, 6, 59))).toBe(false);
  expect(isInQuietTime(DEFAULT_QUIET_TIMES, at(14, 8, 0))).toBe(false);
  expect(isInQuietTime(DEFAULT_QUIET_TIMES, at(12, 7, 30))).toBe(false);
  expect(isInQuietTime(DEFAULT_QUIET_TIMES, at(13, 7, 30))).toBe(false);
});

test("weekends, every day, and a disabled rule each match on their own", () => {
  const weekends = [rule("weekends", 7, 8)];
  expect(isInQuietTime(weekends, at(12, 7, 15))).toBe(true);
  expect(isInQuietTime(weekends, at(13, 7, 15))).toBe(true);
  expect(isInQuietTime(weekends, at(14, 7, 15))).toBe(false);
  expect(isInQuietTime([rule("everyday", 7, 8)], at(12, 7))).toBe(true);
  expect(isInQuietTime([rule("everyday", 7, 8)], at(14, 7))).toBe(true);
  expect(isQuietTimeRuleActive(rule("weekdays", 7, 8, false), at(14, 7, 30))).toBe(false);
  expect(isInQuietTime([rule("weekdays", 7, 7)], at(14, 7, 30))).toBe(false);
});

test("several windows are quiet when any enabled one matches", () => {
  const rules = [rule("weekdays", 7, 8), rule("everyday", 21, 22, false), rule("weekends", 21, 23)];
  expect(isInQuietTime(rules, at(14, 7, 30))).toBe(true);
  expect(isInQuietTime(rules, at(12, 7, 30))).toBe(false);
  expect(isInQuietTime(rules, at(12, 21, 30))).toBe(true);
  expect(isInQuietTime(rules, at(14, 21, 30))).toBe(false);
  expect(isInQuietTime(rules, at(13, 22, 30))).toBe(true);
});

test("an overnight window uses today's day and wraps past midnight", () => {
  const nights = [rule("weekdays", 22, 6)];
  expect(isInQuietTime(nights, at(18, 22, 0))).toBe(true);
  expect(isInQuietTime(nights, at(18, 21, 59))).toBe(false);
  expect(isInQuietTime(nights, at(18, 23, 30))).toBe(true);
  expect(isInQuietTime(nights, at(14, 0, 0))).toBe(true);
  expect(isInQuietTime(nights, at(14, 5, 59))).toBe(true);
  expect(isInQuietTime(nights, at(14, 6, 0))).toBe(false);
  expect(isInQuietTime(nights, at(12, 1, 0))).toBe(false);
  expect(isInQuietTime(nights, at(13, 23, 0))).toBe(false);
  expect(isInQuietTime([rule("weekends", 22, 6)], at(13, 23, 15))).toBe(true);
  expect(isInQuietTime([rule("weekends", 22, 6)], at(12, 22, 0))).toBe(true);
  expect(isInQuietTime([rule("weekends", 22, 6)], at(14, 1, 0))).toBe(false);
});

test("saved quiet times keep valid rules, drop junk, and fall back only when the list itself is missing", () => {
  const night = { id: "night", enabled: true, days: "everyday", startHour: 22, endHour: 6 };
  const saved = normalizeQuietTimes(
    [
      { ...DEFAULT_QUIET_TIMES[0] },
      { id: "bad", enabled: "yes", days: "weekdays", startHour: 1, endHour: 2 },
      night,
      { ...night, days: "weekends" },
      { id: "nope", enabled: true, days: "mondays", startHour: 1, endHour: 2 },
      { id: "float", enabled: true, days: "weekdays", startHour: 7.5, endHour: 8 },
      { id: "late", enabled: true, days: "weekdays", startHour: 24, endHour: 1 },
    ],
    DEFAULT_QUIET_TIMES,
  );
  expect(saved).toEqual([{ ...DEFAULT_QUIET_TIMES[0] }, night]);
  expect(normalizeQuietTimes(undefined, DEFAULT_QUIET_TIMES)).toEqual([{ ...DEFAULT_QUIET_TIMES[0] }]);
  expect(normalizeQuietTimes("nope", DEFAULT_QUIET_TIMES)).toEqual([{ ...DEFAULT_QUIET_TIMES[0] }]);
  expect(normalizeQuietTimes([], DEFAULT_QUIET_TIMES)).toEqual([]);
  const extra = Array.from({ length: MAX_QUIET_TIMES + 2 }, (_, index) => ({
    id: "rule-" + index,
    enabled: true,
    days: "everyday" as const,
    startHour: index % 24,
    endHour: (index + 1) % 24,
  }));
  expect(normalizeQuietTimes(extra, DEFAULT_QUIET_TIMES)).toHaveLength(MAX_QUIET_TIMES);
});

test("days cycle, hours wrap, and a new window is an enabled evening", () => {
  expect(nextQuietTimeDays("weekdays")).toBe("weekends");
  expect(nextQuietTimeDays("weekends")).toBe("everyday");
  expect(nextQuietTimeDays("everyday")).toBe("weekdays");
  expect(stepHour(7, 1)).toBe(8);
  expect(stepHour(7, -1)).toBe(6);
  expect(stepHour(0, -1)).toBe(23);
  expect(stepHour(23, 1)).toBe(0);
  const added = addedQuietTime(createQuietTimeId(1_700_000_000_000, ["quiet-k6"]));
  expect(added).toMatchObject({
    enabled: true,
    days: "everyday",
    startHour: ADDED_QUIET_TIME_START_HOUR,
    endHour: ADDED_QUIET_TIME_END_HOUR,
  });
  expect(added.id).not.toBe("quiet-k6");
  expect(createQuietTimeId(10, [createQuietTimeId(10, [])])).not.toBe(createQuietTimeId(10, []));
});

test("the next quiet check waits until the local hour changes", () => {
  expect(msUntilNextHour(at(14, 7, 0).getTime())).toBe(60 * 60 * 1000);
  expect(msUntilNextHour(at(14, 7, 30).getTime())).toBe(30 * 60 * 1000);
  expect(msUntilNextHour(at(14, 7, 59, 59, 500).getTime())).toBe(500);
});
