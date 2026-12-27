const SECOND_MS = 1000;
const MINUTE_MS = 60 * SECOND_MS;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
export const EVENT_HOLD_MS = DAY_MS;

const JANUARY = 0;
const MARCH = 2;
const MAY = 4;
const JULY = 6;
const DECEMBER = 11;
const NEW_YEARS_DAY = 1;
const CHRISTMAS_DAY = 25;
const FOURTH_OF_JULY = 4;
const LAST_DAY_OF_MAY = 31;
const MONDAY = 1;
const DAYS_IN_WEEK = 7;

export type CountdownEventId =
  "cabinInTheWoods" | "christmas" | "endOfSchoolYear" | "fourthOfJuly" | "newYearsEve" | "springBreak";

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

interface SchoolYearDates {
  readonly lastDay: number;
  readonly lastMonth: number;
  readonly springDay: number;
  readonly springMonth: number;
}

// Williamson County Schools student calendars, keyed by the spring year of that school year.
const SCHOOL_YEARS: Readonly<Record<number, SchoolYearDates>> = {
  2027: { springMonth: MARCH, springDay: 15, lastMonth: MAY, lastDay: 27 },
  2028: { springMonth: MARCH, springDay: 13, lastMonth: MAY, lastDay: 25 },
  2029: { springMonth: MARCH, springDay: 12, lastMonth: MAY, lastDay: 24 },
};

const localMidnight = (year: number, month: number, day: number) => new Date(year, month, day);

// Memorial Day is the last Monday in May.
export const memorialDay = (year: number) => {
  const lastOfMay = localMidnight(year, MAY, LAST_DAY_OF_MAY);
  const daysSinceMonday = (lastOfMay.getDay() - MONDAY + DAYS_IN_WEEK) % DAYS_IN_WEEK;
  return localMidnight(year, MAY, LAST_DAY_OF_MAY - daysSinceMonday);
};

const eventsForYear = (year: number): CountdownEvent[] => {
  const events: CountdownEvent[] = [
    { eventId: "newYearsEve", target: localMidnight(year, JANUARY, NEW_YEARS_DAY) },
    { eventId: "cabinInTheWoods", target: memorialDay(year) },
    { eventId: "fourthOfJuly", target: localMidnight(year, JULY, FOURTH_OF_JULY) },
    { eventId: "christmas", target: localMidnight(year, DECEMBER, CHRISTMAS_DAY) },
  ];
  const school = SCHOOL_YEARS[year];
  if (school) {
    events.push(
      { eventId: "springBreak", target: localMidnight(year, school.springMonth, school.springDay) },
      { eventId: "endOfSchoolYear", target: localMidnight(year, school.lastMonth, school.lastDay) },
    );
  }
  return events.sort((left, right) => left.target.getTime() - right.target.getTime());
};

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
// down to local midnight, celebrates for 24 hours, then yields to the next one.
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
