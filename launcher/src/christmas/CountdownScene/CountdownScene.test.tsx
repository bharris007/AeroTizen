import { cleanup } from "@testing-library/preact";
import { afterEach, expect, test } from "vitest";

import type { MessageKey } from "../../shared/i18n/catalogues";
import { renderWithEnglish } from "../../test/renderWithEnglish";
import type { CountdownEventId, CountdownSnapshot } from "../christmasCountdown";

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

const YEAR_ROUND_EVENTS = ["newYearsEve", "springBreak", "endOfSchoolYear", "cabinInTheWoods", "fourthOfJuly"] as const;

test.each(YEAR_ROUND_EVENTS)("the %s countdown uses its own illustrated scene", (eventId) => {
  const { container } = renderWithEnglish(<CountdownScene countdown={countdownFor(eventId)} translate={translate} />);
  expect(container.querySelector("[data-countdown-event]")?.getAttribute("data-countdown-event")).toBe(eventId);
  expect(container.querySelector("[data-countdown-art]")?.getAttribute("data-countdown-art")).toBe(eventId);
  expect(container.querySelector("[data-christmas-countdown]")?.getAttribute("data-christmas-countdown")).toBe(
    "countdown",
  );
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
  expect(container.textContent).toContain("countdown.celebrate." + eventId);
});

test("Christmas still uses the original illustrated midnight scene", () => {
  const { container } = renderWithEnglish(
    <CountdownScene countdown={countdownFor("christmas")} translate={translate} />,
  );
  expect(container.querySelector("[data-countdown-event]")?.getAttribute("data-countdown-event")).toBe("christmas");
  expect(container.querySelector("[data-countdown-art]")).toBeNull();
  expect(container.textContent).toContain("countdown.event.christmas");
});
