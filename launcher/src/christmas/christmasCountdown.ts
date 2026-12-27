const SECOND_MS = 1000;
const MINUTE_MS = 60 * SECOND_MS;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
export const EVENT_HOLD_MS = DAY_MS;

const JANUARY = 0;
const MARCH = 2;
const MAY = 4;
const JULY = 6;
const AUGUST = 7;
const OCTOBER = 9;
const NOVEMBER = 10;
const DECEMBER = 11;
const NEW_YEARS_DAY = 1;
const CHRISTMAS_DAY = 25;
const FOURTH_OF_JULY = 4;
const MONDAY = 1;
const THURSDAY = 4;
const DAYS_IN_WEEK = 7;
const SECOND_WEEK = 2;
const THIRD_WEEK = 3;
const FOURTH_WEEK = 4;
const DAYS_BEFORE_MLK_WEEKEND = 3;
const CABIN_LEAVE_HOUR = 21;

export type CountdownEventId =
  | "backToSchool"
  | "cabinInTheWoods"
  | "christmas"
  | "endOfSchoolYear"
  | "fallBreak"
  | "fourthOfJuly"
  | "newYearsEve"
  | "springBreak"
  | "thanksgiving";

export interface CountdownEvent {
  readonly eventId: CountdownEventId;
  readonly target: Date;
}

export type CountdownSnapshot =
  | {
      readonly days: number;
      readonly eventId: CountdownEventId;
      readonly hours: number;
      readonly kind: "countdown";
      readonly minutes: number;
    }
  | { readonly eventId: CountdownEventId; readonly kind: "celebration" };

interface PublishedSchoolDates {
  readonly fallBreakDay?: number;
  readonly lastDay?: number;
  readonly springDay?: number;
  readonly startDay?: number;
}

// Williamson County Schools student calendars, keyed by calendar year.
const PUBLISHED_SCHOOL_DATES: Readonly<Record<number, PublishedSchoolDates>> = {
  2027: { springDay: 15, lastDay: 27, startDay: 9, fallBreakDay: 11 },
  2028: { springDay: 13, lastDay: 25, startDay: 7, fallBreakDay: 9 },
  2029: { springDay: 12, lastDay: 24 },
};

const localMidnight = (year: number, month: number, day: number) => new Date(year, month, day);

// The nth weekday of a month, with Monday = 1 and Thursday = 4.
export const nthWeekdayOfMonth = (year: number, month: number, weekday: number, n: number) => {
  const first = localMidnight(year, month, 1);
  const offset = (weekday - first.getDay() + DAYS_IN_WEEK) % DAYS_IN_WEEK;
  return localMidnight(year, month, 1 + offset + (n - 1) * DAYS_IN_WEEK);
};

// MLK Day is the third Monday in January; the family leaves the Friday before at 21:00.
export const cabinInTheWoodsEvening = (year: number) => {
  const mlkDay = nthWeekdayOfMonth(year, JANUARY, MONDAY, THIRD_WEEK);
  return new Date(year, JANUARY, mlkDay.getDate() - DAYS_BEFORE_MLK_WEEKEND, CABIN_LEAVE_HOUR);
};

export const springBreakDay = (year: number) => {
  const published = PUBLISHED_SCHOOL_DATES[year]?.springDay;
  return published ? localMidnight(year, MARCH, published) : nthWeekdayOfMonth(year, MARCH, MONDAY, THIRD_WEEK);
};

export const lastSchoolDay = (year: number) => {
  const published = PUBLISHED_SCHOOL_DATES[year]?.lastDay;
  return published ? localMidnight(year, MAY, published) : nthWeekdayOfMonth(year, MAY, THURSDAY, FOURTH_WEEK);
};

export const backToSchoolDay = (year: number) => {
  const published = PUBLISHED_SCHOOL_DATES[year]?.startDay;
  return published ? localMidnight(year, AUGUST, published) : nthWeekdayOfMonth(year, AUGUST, MONDAY, SECOND_WEEK);
};

export const fallBreakDay = (year: number) => {
  const published = PUBLISHED_SCHOOL_DATES[year]?.fallBreakDay;
  return published ? localMidnight(year, OCTOBER, published) : nthWeekdayOfMonth(year, OCTOBER, MONDAY, SECOND_WEEK);
};

export const thanksgivingDay = (year: number) => nthWeekdayOfMonth(year, NOVEMBER, THURSDAY, FOURTH_WEEK);

const eventsForYear = (year: number): CountdownEvent[] =>
  [
    { eventId: "newYearsEve" as const, target: localMidnight(year, JANUARY, NEW_YEARS_DAY) },
    { eventId: "cabinInTheWoods" as const, target: cabinInTheWoodsEvening(year) },
    { eventId: "springBreak" as const, target: springBreakDay(year) },
    { eventId: "endOfSchoolYear" as const, target: lastSchoolDay(year) },
    { eventId: "fourthOfJuly" as const, target: localMidnight(year, JULY, FOURTH_OF_JULY) },
    { eventId: "backToSchool" as const, target: backToSchoolDay(year) },
    { eventId: "fallBreak" as const, target: fallBreakDay(year) },
    { eventId: "thanksgiving" as const, target: thanksgivingDay(year) },
    { eventId: "christmas" as const, target: localMidnight(year, DECEMBER, CHRISTMAS_DAY) },
  ].sort((left, right) => left.target.getTime() - right.target.getTime());

const nearbyEvents = (now: Date) => {
  const year = now.getFullYear();
  return [...eventsForYear(year - 1), ...eventsForYear(year), ...eventsForYear(year + 1)];
};

const remainingUnits = (target: Date, now: Date) => {
  const remaining = Math.max(0, target.getTime() - now.getTime());
  // Round up to a whole minute so the countdown agrees with the wall clock.
  const wholeMinutes = Math.ceil(remaining / MINUTE_MS) * MINUTE_MS;
  return {
    days: Math.floor(wholeMinutes / DAY_MS),
    hours: Math.floor((wholeMinutes % DAY_MS) / HOUR_MS),
    minutes: Math.floor((wholeMinutes % HOUR_MS) / MINUTE_MS),
  };
};

// Pick the first event whose celebration window is still open. Each event counts
// down to its local target, celebrates for 24 hours, then yields to the next one.
export const getCountdown = (now: Date): CountdownSnapshot => {
  const time = now.getTime();
  const event =
    nearbyEvents(now).find((candidate) => time < candidate.target.getTime() + EVENT_HOLD_MS) ??
    eventsForYear(now.getFullYear() + 1)[0];
  if (time < event.target.getTime()) {
    return { kind: "countdown", eventId: event.eventId, ...remainingUnits(event.target, now) };
  }
  return { kind: "celebration", eventId: event.eventId };
};

export const shownCountdown = (countdown: CountdownSnapshot) =>
  countdown.kind === "celebration"
    ? countdown.eventId + ":celebration"
    : countdown.eventId + ":" + countdown.days + ":" + countdown.hours + ":" + countdown.minutes;

// The shown countdown can only change on a local minute boundary.
export const msUntilNextMinute = (now: Date) => MINUTE_MS - (now.getSeconds() * SECOND_MS + now.getMilliseconds());

export const padCountdownUnit = (value: number) => (value < 10 ? "0" + value : String(value));
