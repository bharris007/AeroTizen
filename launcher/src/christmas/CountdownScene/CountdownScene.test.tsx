import { cleanup } from "@testing-library/preact";
import { afterEach, expect, test } from "vitest";

import type { MessageKey } from "../../shared/i18n/catalogues";
import { renderWithEnglish } from "../../test/renderWithEnglish";
import { type CountdownEventId, type CountdownSnapshot, getCountdown } from "../christmasCountdown";

import { CountdownScene } from "./CountdownScene";

afterEach(cleanup);

const translate = (key: MessageKey) => key;

const countdownFor = (eventId: CountdownEventId): CountdownSnapshot => ({
  kind: "countdown",
  eventId,
  days: 3,
  hours: 4,
  minutes: 5,
});

const ARTWORK = {
  newYearsEve: "assets/countdowns/new-years-eve.jpg",
  springBreak: "assets/countdowns/spring-break.jpg",
  endOfSchoolYear: "assets/countdowns/end-of-school-year.jpg",
  cabinInTheWoods: "assets/countdowns/cabin-in-the-woods.jpg",
  fourthOfJuly: "assets/countdowns/fourth-of-july.jpg",
  backToSchool: "assets/countdowns/back-to-school.jpg",
  fallBreak: "assets/countdowns/fall-break.jpg",
  thanksgiving: "assets/countdowns/thanksgiving.jpg",
} as const;

const YEAR_ROUND_EVENTS = [
  "newYearsEve",
  "cabinInTheWoods",
  "springBreak",
  "endOfSchoolYear",
  "fourthOfJuly",
  "backToSchool",
  "fallBreak",
  "thanksgiving",
] as const;

test.each(YEAR_ROUND_EVENTS)("the %s countdown uses its own illustrated scene", (eventId) => {
  const { container } = renderWithEnglish(<CountdownScene countdown={countdownFor(eventId)} translate={translate} />);
  expect(container.querySelector("[data-countdown-event]")?.getAttribute("data-countdown-event")).toBe(eventId);
  expect(container.querySelector("[data-countdown-art]")?.getAttribute("data-countdown-art")).toBe(eventId);
  expect(container.querySelector("[data-christmas-countdown]")?.getAttribute("data-christmas-countdown")).toBe(
    "countdown",
  );
  expect(container.querySelector("img")?.getAttribute("src")).toBe(ARTWORK[eventId]);
  expect(container.textContent).toContain("countdown.event." + eventId);
});

test.each(YEAR_ROUND_EVENTS)("the %s celebration keeps the same illustrated scene", (eventId) => {
  const { container } = renderWithEnglish(
    <CountdownScene countdown={{ kind: "celebration", eventId }} translate={translate} />,
  );
  expect(container.querySelector("[data-countdown-art]")?.getAttribute("data-countdown-art")).toBe(eventId);
  expect(container.querySelector("[data-christmas-countdown]")?.getAttribute("data-christmas-countdown")).toBe(
    "celebration",
  );
  expect(container.querySelector("img")?.getAttribute("src")).toBe(ARTWORK[eventId]);
  expect(container.textContent).toContain("countdown.celebrate." + eventId);
});

test.each([
  [new Date(2027, 0, 2, 0, 0), "cabinInTheWoods", "countdown"],
  [new Date(2027, 0, 15, 20, 59), "cabinInTheWoods", "countdown"],
  [new Date(2027, 0, 15, 21, 0), "cabinInTheWoods", "celebration"],
  [new Date(2027, 0, 16, 20, 59), "cabinInTheWoods", "celebration"],
  [new Date(2027, 0, 16, 21, 0), "springBreak", "countdown"],
  [new Date(2028, 0, 14, 21, 0), "cabinInTheWoods", "celebration"],
  [new Date(2029, 0, 12, 21, 0), "cabinInTheWoods", "celebration"],
  [new Date(2027, 4, 28, 0, 0), "fourthOfJuly", "countdown"],
] as const)("the live schedule at %s renders the %s %s scene", (now, eventId, kind) => {
  const { container } = renderWithEnglish(<CountdownScene countdown={getCountdown(now)} translate={translate} />);
  expect(container.querySelector("[data-countdown-event]")?.getAttribute("data-countdown-event")).toBe(eventId);
  expect(container.querySelector("[data-christmas-countdown]")?.getAttribute("data-christmas-countdown")).toBe(kind);
  expect(container.querySelector("img")?.getAttribute("src")).toBe(ARTWORK[eventId]);
});

test("Christmas still uses the original illustrated midnight scene", () => {
  const { container } = renderWithEnglish(
    <CountdownScene countdown={countdownFor("christmas")} translate={translate} />,
  );
  expect(container.querySelector("[data-countdown-event]")?.getAttribute("data-countdown-event")).toBe("christmas");
  expect(container.querySelector("[data-countdown-art]")).toBeNull();
  expect(container.querySelector("img")).toBeNull();
  expect(container.textContent).toContain("countdown.event.christmas");
});
