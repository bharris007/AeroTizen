import type { MessageKey } from "../shared/i18n/catalogues";

import type { CountdownEventId } from "./christmasCountdown";

export interface CountdownEventCopy {
  readonly celebrate: MessageKey;
  readonly detail: MessageKey;
  readonly title: MessageKey;
  readonly until: MessageKey;
}

export const COUNTDOWN_EVENT_COPY: Readonly<Record<CountdownEventId, CountdownEventCopy>> = {
  backToSchool: {
    title: "countdown.event.backToSchool",
    until: "countdown.until.backToSchool",
    celebrate: "countdown.celebrate.backToSchool",
    detail: "countdown.celebrateDetail.backToSchool",
  },
  cabinInTheWoods: {
    title: "countdown.event.cabinInTheWoods",
    until: "countdown.until.cabinInTheWoods",
    celebrate: "countdown.celebrate.cabinInTheWoods",
    detail: "countdown.celebrateDetail.cabinInTheWoods",
  },
  christmas: {
    title: "countdown.event.christmas",
    until: "countdown.until.christmas",
    celebrate: "countdown.celebrate.christmas",
    detail: "countdown.celebrateDetail.christmas",
  },
  endOfSchoolYear: {
    title: "countdown.event.endOfSchoolYear",
    until: "countdown.until.endOfSchoolYear",
    celebrate: "countdown.celebrate.endOfSchoolYear",
    detail: "countdown.celebrateDetail.endOfSchoolYear",
  },
  fallBreak: {
    title: "countdown.event.fallBreak",
    until: "countdown.until.fallBreak",
    celebrate: "countdown.celebrate.fallBreak",
    detail: "countdown.celebrateDetail.fallBreak",
  },
  fourthOfJuly: {
    title: "countdown.event.fourthOfJuly",
    until: "countdown.until.fourthOfJuly",
    celebrate: "countdown.celebrate.fourthOfJuly",
    detail: "countdown.celebrateDetail.fourthOfJuly",
  },
  newYearsEve: {
    title: "countdown.event.newYearsEve",
    until: "countdown.until.newYearsEve",
    celebrate: "countdown.celebrate.newYearsEve",
    detail: "countdown.celebrateDetail.newYearsEve",
  },
  springBreak: {
    title: "countdown.event.springBreak",
    until: "countdown.until.springBreak",
    celebrate: "countdown.celebrate.springBreak",
    detail: "countdown.celebrateDetail.springBreak",
  },
  thanksgiving: {
    title: "countdown.event.thanksgiving",
    until: "countdown.until.thanksgiving",
    celebrate: "countdown.celebrate.thanksgiving",
    detail: "countdown.celebrateDetail.thanksgiving",
  },
};
