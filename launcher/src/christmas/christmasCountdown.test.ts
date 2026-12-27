import { expect, test } from "vitest";

import {
  backToSchoolDay,
  fallBreakDay,
  getCountdown,
  lastSchoolDay,
  memorialDay,
  msUntilNextMinute,
  padCountdownUnit,
  shownCountdown,
  springBreakDay,
  thanksgivingDay,
} from "./christmasCountdown";

test("counts whole days, hours and minutes to the next local midnight target", () => {
  expect(getCountdown(new Date(2026, 11, 27, 14, 7))).toEqual({
    kind: "countdown",
    eventId: "newYearsEve",
    days: 4,
    hours: 9,
    minutes: 53,
  });
});

test("the countdown agrees with the wall clock and turns over exactly on the minute", () => {
  expect(getCountdown(new Date(2026, 11, 31, 18, 30, 0))).toMatchObject({ hours: 5, minutes: 30 });
  expect(getCountdown(new Date(2026, 11, 31, 18, 30, 59, 999))).toMatchObject({ hours: 5, minutes: 30 });
  expect(getCountdown(new Date(2026, 11, 31, 18, 31, 0))).toMatchObject({ hours: 5, minutes: 29 });
});

test("a whole day left reads as one day rather than 23 h 60 min", () => {
  expect(getCountdown(new Date(2026, 11, 31, 0, 0, 0))).toEqual({
    kind: "countdown",
    eventId: "newYearsEve",
    days: 1,
    hours: 0,
    minutes: 0,
  });
  expect(getCountdown(new Date(2026, 11, 31, 0, 0, 59))).toMatchObject({ days: 1, hours: 0, minutes: 0 });
  expect(getCountdown(new Date(2026, 11, 31, 0, 1, 0))).toMatchObject({ days: 0, hours: 23, minutes: 59 });
});

test("the last minute of New Year's Eve still shows one minute instead of zero", () => {
  expect(getCountdown(new Date(2026, 11, 31, 23, 59, 59, 500))).toEqual({
    kind: "countdown",
    eventId: "newYearsEve",
    days: 0,
    hours: 0,
    minutes: 1,
  });
});

test.each([
  [new Date(2026, 11, 27, 12, 0), { kind: "countdown", eventId: "newYearsEve" }],
  [new Date(2026, 11, 31, 23, 0), { kind: "countdown", eventId: "newYearsEve" }],
  [new Date(2027, 0, 1, 0, 0), { kind: "celebration", eventId: "newYearsEve" }],
  [new Date(2027, 0, 1, 23, 59), { kind: "celebration", eventId: "newYearsEve" }],
  [new Date(2027, 0, 2, 0, 0), { kind: "countdown", eventId: "springBreak" }],
  [new Date(2027, 2, 14, 23, 59), { kind: "countdown", eventId: "springBreak" }],
  [new Date(2027, 2, 15, 0, 0), { kind: "celebration", eventId: "springBreak" }],
  [new Date(2027, 2, 15, 23, 59), { kind: "celebration", eventId: "springBreak" }],
  [new Date(2027, 2, 16, 0, 0), { kind: "countdown", eventId: "endOfSchoolYear" }],
  [new Date(2027, 4, 26, 23, 59), { kind: "countdown", eventId: "endOfSchoolYear" }],
  [new Date(2027, 4, 27, 0, 0), { kind: "celebration", eventId: "endOfSchoolYear" }],
  [new Date(2027, 4, 27, 23, 59), { kind: "celebration", eventId: "endOfSchoolYear" }],
  [new Date(2027, 4, 28, 0, 0), { kind: "countdown", eventId: "cabinInTheWoods" }],
  [new Date(2027, 4, 30, 23, 59), { kind: "countdown", eventId: "cabinInTheWoods" }],
  [new Date(2027, 4, 31, 0, 0), { kind: "celebration", eventId: "cabinInTheWoods" }],
  [new Date(2027, 4, 31, 23, 59), { kind: "celebration", eventId: "cabinInTheWoods" }],
  [new Date(2027, 5, 1, 0, 0), { kind: "countdown", eventId: "fourthOfJuly" }],
  [new Date(2027, 6, 3, 23, 59), { kind: "countdown", eventId: "fourthOfJuly" }],
  [new Date(2027, 6, 4, 0, 0), { kind: "celebration", eventId: "fourthOfJuly" }],
  [new Date(2027, 6, 4, 23, 59), { kind: "celebration", eventId: "fourthOfJuly" }],
  [new Date(2027, 6, 5, 0, 0), { kind: "countdown", eventId: "backToSchool" }],
  [new Date(2027, 7, 8, 23, 59), { kind: "countdown", eventId: "backToSchool" }],
  [new Date(2027, 7, 9, 0, 0), { kind: "celebration", eventId: "backToSchool" }],
  [new Date(2027, 7, 9, 23, 59), { kind: "celebration", eventId: "backToSchool" }],
  [new Date(2027, 7, 10, 0, 0), { kind: "countdown", eventId: "fallBreak" }],
  [new Date(2027, 9, 10, 23, 59), { kind: "countdown", eventId: "fallBreak" }],
  [new Date(2027, 9, 11, 0, 0), { kind: "celebration", eventId: "fallBreak" }],
  [new Date(2027, 9, 11, 23, 59), { kind: "celebration", eventId: "fallBreak" }],
  [new Date(2027, 9, 12, 0, 0), { kind: "countdown", eventId: "thanksgiving" }],
  [new Date(2027, 10, 24, 23, 59), { kind: "countdown", eventId: "thanksgiving" }],
  [new Date(2027, 10, 25, 0, 0), { kind: "celebration", eventId: "thanksgiving" }],
  [new Date(2027, 10, 25, 23, 59), { kind: "celebration", eventId: "thanksgiving" }],
  [new Date(2027, 10, 26, 0, 0), { kind: "countdown", eventId: "christmas" }],
  [new Date(2027, 11, 24, 23, 59), { kind: "countdown", eventId: "christmas" }],
  [new Date(2027, 11, 25, 0, 0), { kind: "celebration", eventId: "christmas" }],
  [new Date(2027, 11, 25, 23, 59), { kind: "celebration", eventId: "christmas" }],
  [new Date(2027, 11, 26, 0, 0), { kind: "countdown", eventId: "newYearsEve" }],
] as const)("the family schedule selects the active event at %s", (now, expected) => {
  expect(getCountdown(now)).toMatchObject(expected);
});

test("Memorial Day is the last Monday in May", () => {
  expect(memorialDay(2027)).toEqual(new Date(2027, 4, 31));
  expect(memorialDay(2028)).toEqual(new Date(2028, 4, 29));
  expect(memorialDay(2029)).toEqual(new Date(2029, 4, 28));
});

test("Thanksgiving is the fourth Thursday in November", () => {
  expect(thanksgivingDay(2027)).toEqual(new Date(2027, 10, 25));
  expect(thanksgivingDay(2028)).toEqual(new Date(2028, 10, 23));
  expect(thanksgivingDay(2029)).toEqual(new Date(2029, 10, 22));
});

test("later school years keep the published Williamson County dates", () => {
  expect(getCountdown(new Date(2028, 0, 2))).toMatchObject({ kind: "countdown", eventId: "springBreak" });
  expect(getCountdown(new Date(2028, 2, 13))).toMatchObject({ kind: "celebration", eventId: "springBreak" });
  expect(getCountdown(new Date(2028, 2, 14))).toMatchObject({ kind: "countdown", eventId: "endOfSchoolYear" });
  expect(getCountdown(new Date(2028, 4, 25))).toMatchObject({ kind: "celebration", eventId: "endOfSchoolYear" });
  expect(getCountdown(new Date(2028, 4, 26))).toMatchObject({ kind: "countdown", eventId: "cabinInTheWoods" });
  expect(getCountdown(new Date(2028, 4, 29))).toMatchObject({ kind: "celebration", eventId: "cabinInTheWoods" });
  expect(getCountdown(new Date(2028, 6, 5))).toMatchObject({ kind: "countdown", eventId: "backToSchool" });
  expect(getCountdown(new Date(2028, 7, 7))).toMatchObject({ kind: "celebration", eventId: "backToSchool" });
  expect(getCountdown(new Date(2028, 7, 8))).toMatchObject({ kind: "countdown", eventId: "fallBreak" });
  expect(getCountdown(new Date(2028, 9, 9))).toMatchObject({ kind: "celebration", eventId: "fallBreak" });
  expect(getCountdown(new Date(2028, 9, 10))).toMatchObject({ kind: "countdown", eventId: "thanksgiving" });
  expect(getCountdown(new Date(2028, 10, 23))).toMatchObject({ kind: "celebration", eventId: "thanksgiving" });
  expect(getCountdown(new Date(2028, 10, 24))).toMatchObject({ kind: "countdown", eventId: "christmas" });
  expect(getCountdown(new Date(2029, 2, 12))).toMatchObject({ kind: "celebration", eventId: "springBreak" });
  expect(getCountdown(new Date(2029, 4, 24))).toMatchObject({ kind: "celebration", eventId: "endOfSchoolYear" });
  expect(getCountdown(new Date(2029, 4, 28))).toMatchObject({ kind: "celebration", eventId: "cabinInTheWoods" });
  expect(getCountdown(new Date(2029, 10, 22))).toMatchObject({ kind: "celebration", eventId: "thanksgiving" });
});

test("unpublished school years fall back to the usual weekday rules", () => {
  expect(springBreakDay(2030)).toEqual(new Date(2030, 2, 18));
  expect(lastSchoolDay(2030)).toEqual(new Date(2030, 4, 23));
  expect(backToSchoolDay(2029)).toEqual(new Date(2029, 7, 13));
  expect(fallBreakDay(2029)).toEqual(new Date(2029, 9, 8));
  expect(backToSchoolDay(2030)).toEqual(new Date(2030, 7, 12));
  expect(fallBreakDay(2030)).toEqual(new Date(2030, 9, 14));
  expect(getCountdown(new Date(2029, 7, 13))).toMatchObject({ kind: "celebration", eventId: "backToSchool" });
  expect(getCountdown(new Date(2029, 9, 8))).toMatchObject({ kind: "celebration", eventId: "fallBreak" });
});

test("the shown identity changes when the event or the celebration window changes", () => {
  expect(shownCountdown(getCountdown(new Date(2026, 11, 27, 14, 7)))).toBe("newYearsEve:4:9:53");
  expect(shownCountdown(getCountdown(new Date(2027, 0, 1, 12, 0)))).toBe("newYearsEve:celebration");
  expect(shownCountdown(getCountdown(new Date(2027, 0, 2, 0, 0)))).toMatch(/^springBreak:/);
  expect(shownCountdown(getCountdown(new Date(2027, 6, 5, 0, 0)))).toMatch(/^backToSchool:/);
});

test("the next tick lands on the next local minute boundary", () => {
  expect(msUntilNextMinute(new Date(2026, 11, 31, 23, 58, 30, 250))).toBe(29750);
  expect(msUntilNextMinute(new Date(2026, 11, 31, 23, 58, 59, 999))).toBe(1);
  expect(msUntilNextMinute(new Date(2026, 11, 31, 23, 59, 0, 0))).toBe(60000);
});

test("units pad to two digits", () => {
  expect(padCountdownUnit(0)).toBe("00");
  expect(padCountdownUnit(7)).toBe("07");
  expect(padCountdownUnit(42)).toBe("42");
});
