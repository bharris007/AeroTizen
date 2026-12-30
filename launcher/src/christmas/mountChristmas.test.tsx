import { act } from "@testing-library/preact";
import { expect, test, vi } from "vitest";

import type { MessageKey } from "../shared/i18n/catalogues";

import { BINGO_BURST_MS, BINGO_LINE_CELEBRATION_MS } from "./createChristmasControls";
import { mountChristmas } from "./mountChristmas";

const translate = (key: MessageKey) => key;

const createHarness = async (onTestFinished: (fn: () => void) => void, start = new Date(2026, 11, 31, 23, 59, 58)) => {
  const host = document.createElement("div");
  document.body.append(host);
  let now = start.getTime();
  let pending: (() => void) | undefined;
  const timers = {
    setTimeout: vi.fn((callback: () => void) => {
      pending = callback;
      return 1;
    }),
    clearTimeout: vi.fn(),
  };
  let mounted: ReturnType<typeof mountChristmas> | undefined;
  // Mount inside act so the view's store subscription is live before the bridge is used.
  await act(() => {
    mounted = mountChristmas(host, translate, () => now, timers);
  });
  const christmas = mounted as ReturnType<typeof mountChristmas>;
  onTestFinished(() => {
    christmas.dispose();
    host.remove();
  });
  // Advance the clock to when the scheduled timeout fires and run it.
  const fire = async (ms: number) =>
    await act(() => {
      now += ms;
      pending?.();
    });
  const minutes = () => host.querySelector('[data-christmas-unit="minutes"]')?.textContent;
  // Bingo opens first; the top-right switch leads to the countdown.
  const openCountdown = async () =>
    await act(() => {
      christmas.bridge.open();
      christmas.bridge.move("up");
      christmas.bridge.select();
    });
  return { host, christmas, timers, fire, minutes, openCountdown };
};

test("Christmas Mode opens on Bingo without building the countdown, which the switch then shows", async ({
  onTestFinished,
}) => {
  const { host, christmas, minutes } = await createHarness(onTestFinished);
  expect(host.innerHTML).toBe("");
  await act(() => christmas.bridge.open());
  expect(christmas.bridge.isOpen()).toBe(true);
  expect(host.querySelector("[data-christmas-bingo]")).not.toBeNull();
  expect(host.querySelector("[data-christmas-countdown]")).toBeNull();
  expect(
    host.querySelector('[data-christmas-view-switch="countdown"] [role="button"]')?.getAttribute("aria-label"),
  ).toBe("countdown.title");
  await act(() => {
    christmas.bridge.move("up");
    christmas.bridge.select();
  });
  expect(host.querySelector("[data-christmas-bingo]")).toBeNull();
  expect(
    [...host.querySelectorAll("[data-christmas-unit]")].map((unit) => unit.getAttribute("data-christmas-unit")),
  ).toEqual(["days", "hours", "minutes"]);
  expect(minutes()).toContain("01");
  expect(host.querySelector('[data-christmas-view-switch="bingo"] [data-focused="true"]')).not.toBeNull();
  expect(host.textContent).not.toContain("christmas.mode");
});

test("the Bingo card shows saved checks calm, then stamps, glows and clears each burst after it flies", async ({
  onTestFinished,
}) => {
  vi.useFakeTimers();
  const host = document.createElement("div");
  document.body.append(host);
  const saved = new Map([["aerotizen.christmas.bingo-2026", "[0,1,2,3]"]]);
  const storage = { getItem: (key: string) => saved.get(key) ?? null, setItem: vi.fn() };
  let mounted: ReturnType<typeof mountChristmas> | undefined;
  await act(() => {
    mounted = mountChristmas(host, translate, () => new Date(2026, 11, 20, 19, 0).getTime(), window, storage);
  });
  const { bridge, dispose } = mounted as ReturnType<typeof mountChristmas>;
  onTestFinished(() => {
    dispose();
    host.remove();
    vi.useRealTimers();
  });
  await act(() => bridge.open());
  const squares = () => [...host.querySelectorAll("[data-bingo-square]")];
  const where = (attribute: string) =>
    squares()
      .map((square, index) => (square.getAttribute(attribute) === "true" ? index : -1))
      .filter((index) => index >= 0);
  expect(squares()).toHaveLength(25);
  expect(host.querySelector("[data-christmas-countdown]")).toBeNull();
  expect(where("data-focused")).toEqual([0]);
  expect(where("aria-checked")).toEqual([0, 1, 2, 3, 12]);
  expect(where("data-glowing")).toEqual([]);

  await act(() => {
    [1, 2, 3, 4].forEach(() => bridge.move("right"));
    bridge.select();
  });
  expect(where("data-focused")).toEqual([4]);
  expect(where("aria-checked")).toEqual([0, 1, 2, 3, 4, 12]);
  expect(where("data-glowing")).toEqual([0, 1, 2, 3, 4]);
  expect(squares()[4].querySelectorAll("[data-bingo-burst]")).toHaveLength(1);
  expect(host.querySelector("[data-bingo-celebration]")?.textContent).toContain("christmas.bingoWin");

  await act(() => {
    vi.advanceTimersByTime(BINGO_BURST_MS);
  });
  expect(host.querySelectorAll("[data-bingo-burst]")).toHaveLength(0);
  await act(() => {
    vi.advanceTimersByTime(BINGO_LINE_CELEBRATION_MS);
  });
  expect(host.querySelector("[data-bingo-celebration]")).toBeNull();
  expect(where("data-glowing")).toEqual([0, 1, 2, 3, 4]);

  await act(() => bridge.move("up"));
  expect(where("data-focused")).toEqual([]);
  expect(host.querySelector('[data-christmas-view-switch="countdown"] [data-focused="true"]')).not.toBeNull();
});

test("the owner wakes on the next minute boundary and celebrates at midnight", async ({ onTestFinished }) => {
  const { host, timers, fire, openCountdown } = await createHarness(onTestFinished);
  await openCountdown();
  expect(host.querySelector("[data-countdown-event]")?.getAttribute("data-countdown-event")).toBe("newYearsEve");
  expect(host.textContent).toContain("countdown.event.newYearsEve");
  expect(timers.setTimeout).toHaveBeenLastCalledWith(expect.any(Function), 2000);
  await fire(2000);
  expect(host.querySelector("[data-christmas-countdown]")?.getAttribute("data-christmas-countdown")).toBe(
    "celebration",
  );
  expect(host.textContent).toContain("countdown.celebrate.newYearsEve");
  expect(timers.setTimeout).toHaveBeenLastCalledWith(expect.any(Function), 60000);
});

test("the shown minute turns over exactly on the boundary and an early wake-up changes nothing", async ({
  onTestFinished,
}) => {
  const { host, timers, fire, minutes, openCountdown } = await createHarness(
    onTestFinished,
    new Date(2026, 11, 31, 23, 57, 30),
  );
  await openCountdown();
  expect(minutes()).toContain("03");
  expect(timers.setTimeout).toHaveBeenLastCalledWith(expect.any(Function), 30000);
  const tile = host.querySelector('[data-christmas-unit="minutes"]');
  await fire(29999);
  expect(host.querySelector('[data-christmas-unit="minutes"]')).toBe(tile);
  expect(minutes()).toContain("03");
  expect(timers.setTimeout).toHaveBeenLastCalledWith(expect.any(Function), 1);
  await fire(1);
  expect(minutes()).toContain("02");
  expect(timers.setTimeout).toHaveBeenLastCalledWith(expect.any(Function), 60000);
});

test("closing stops the ticker, unmounts the scene and reopens on Bingo", async ({ onTestFinished }) => {
  const { host, christmas, timers, openCountdown } = await createHarness(onTestFinished);
  await openCountdown();
  await act(() => christmas.bridge.close());
  expect(timers.clearTimeout).toHaveBeenCalledOnce();
  expect(christmas.bridge.isOpen()).toBe(false);
  expect(host.innerHTML).toBe("");
  await act(() => christmas.bridge.open());
  expect(host.querySelector("[data-christmas-countdown]")).toBeNull();
  expect(host.querySelector("[data-christmas-bingo]")).not.toBeNull();
});

test("a disposed mode cannot reopen", async ({ onTestFinished }) => {
  const { host, christmas } = await createHarness(onTestFinished);
  christmas.dispose();
  christmas.bridge.open();
  expect(christmas.bridge.isOpen()).toBe(false);
  expect(host.innerHTML).toBe("");
});
