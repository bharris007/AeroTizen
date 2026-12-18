import { expect, test } from "vitest";

import {
  BINGO_BURST_MS,
  BINGO_FINALE_MS,
  BINGO_LINE_CELEBRATION_MS,
  BINGO_MAX_BURSTS,
  createChristmasControls,
} from "./createChristmasControls";

const SEASON_KEY = "aerotizen.christmas.bingo-2026";

const createHarness = (start = new Date(2026, 11, 20, 19, 0), saved: Record<string, string> = {}) => {
  let now = start.getTime();
  let nextId = 1;
  const pending = new Map<number, { at: number; callback: () => void }>();
  const timers = {
    setTimeout(callback: () => void, ms: number) {
      const id = nextId++;
      pending.set(id, { at: now + ms, callback });
      return id;
    },
    clearTimeout(id: number) {
      pending.delete(id);
    },
  };
  const values = new Map(Object.entries(saved));
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
  };
  const controls = createChristmasControls({ now: () => now, storage, timers });
  const advance = (ms: number) => {
    now += ms;
    [...pending.entries()]
      .filter(([, timer]) => timer.at <= now)
      .forEach(([id, timer]) => {
        pending.delete(id);
        timer.callback();
      });
  };
  const bingo = () => controls.state.getSnapshot().bingo;
  const openCard = () => controls.open();
  const screen = () => controls.state.getSnapshot().screen;
  const switchFocused = () => controls.state.getSnapshot().switchFocused;
  // Moves from the top-left square, then presses OK.
  const check = (index: number) => {
    const row = Math.floor(index / 5);
    const column = index % 5;
    const current = bingo()?.focus ?? 0;
    for (let step = 0; step < Math.floor(current / 5); step++) {
      controls.move("up");
    }
    for (let step = 0; step < current % 5; step++) {
      controls.move("left");
    }
    for (let step = 0; step < row; step++) {
      controls.move("down");
    }
    for (let step = 0; step < column; step++) {
      controls.move("right");
    }
    controls.select();
  };
  return {
    advance,
    bingo,
    check,
    controls,
    openCard,
    pending,
    screen,
    switchFocused,
    values,
    setNow: (date: Date) => (now = date.getTime()),
  };
};

test("Bingo opens first; Up from the top row reaches the switch, OK flips screens in place, Back exits", () => {
  const { bingo, controls, screen, switchFocused } = createHarness();
  controls.open();
  expect(screen()).toBe("bingo");
  expect(bingo()).toMatchObject({ focus: 0, checked: [] });
  controls.move("right");
  controls.move("up");
  expect(switchFocused()).toBe(true);
  controls.move("right");
  expect(switchFocused()).toBe(true);
  controls.move("down");
  expect(switchFocused()).toBe(false);
  expect(bingo()?.focus).toBe(1);

  controls.move("up");
  controls.select();
  expect(screen()).toBe("countdown");
  expect(switchFocused()).toBe(true);
  controls.move("left");
  controls.select();
  expect(screen()).toBe("bingo");
  expect(switchFocused()).toBe(true);
  controls.select();
  controls.back();
  expect(controls.isOpen()).toBe(false);

  controls.open();
  expect(controls.state.getSnapshot()).toMatchObject({ screen: "bingo", switchFocused: false });
});

test("checking a square saves it for the season and a second OK undoes it", () => {
  const { bingo, check, controls, openCard, values } = createHarness();
  openCard();
  check(6);
  expect(bingo()?.checked).toEqual([6]);
  expect(values.get(SEASON_KEY)).toBe("[6]");
  controls.select();
  expect(bingo()?.checked).toEqual([]);
  expect(values.get(SEASON_KEY)).toBe("[]");
  check(12);
  expect(bingo()?.checked).toEqual([]);
});

test("a completed line glows for this visit, even past the countdown; reopening keeps checks without glow", () => {
  const { bingo, check, controls, openCard, values } = createHarness();
  openCard();
  [10, 11, 13].forEach(check);
  expect(bingo()?.celebration).toBeNull();
  check(14);
  expect(bingo()).toMatchObject({ glowing: ["row-2"], celebration: { full: false, lines: ["row-2"] } });
  expect(values.get(SEASON_KEY)).toBe("[10,11,13,14]");

  controls.select();
  expect(bingo()).toMatchObject({ glowing: [], celebration: null });
  controls.select();
  expect(bingo()?.glowing).toEqual(["row-2"]);

  [1, 2, 3].forEach(() => controls.move("up"));
  controls.select();
  controls.select();
  expect(bingo()).toMatchObject({ checked: [10, 11, 13, 14], glowing: ["row-2"], celebration: null });
  controls.back();
  openCard();
  expect(bingo()).toMatchObject({ checked: [10, 11, 13, 14], glowing: [], celebration: null });
});

test("a new season in January opens a fresh card", () => {
  const { bingo, openCard, controls, setNow } = createHarness(new Date(2027, 0, 1, 9, 0), {
    [SEASON_KEY]: "[0,1,2]",
  });
  openCard();
  expect(bingo()?.checked).toEqual([]);
  controls.close();
  setNow(new Date(2026, 11, 31, 9, 0));
  openCard();
  expect(bingo()?.checked).toEqual([0, 1, 2]);
});

test("bursts and celebrations end on their timers, at most two bursts fly at once, and switching cancels them", () => {
  const { advance, bingo, check, controls, openCard, pending } = createHarness();
  openCard();
  [0, 1, 2].forEach(check);
  expect(bingo()?.bursts.map((burst) => burst.index)).toEqual([1, 2]);
  expect(BINGO_MAX_BURSTS).toBe(2);
  advance(BINGO_BURST_MS);
  expect(bingo()?.bursts).toEqual([]);

  [3, 4].forEach(check);
  expect(bingo()?.celebration?.lines).toEqual(["row-0"]);
  advance(BINGO_LINE_CELEBRATION_MS);
  expect(bingo()).toMatchObject({ bursts: [], celebration: null, glowing: ["row-0"] });

  check(5);
  const ticker = pending.size - 1;
  controls.move("up");
  controls.move("up");
  controls.select();
  expect(pending.size).toBe(ticker);
  expect(bingo()).toMatchObject({ bursts: [], checked: [0, 1, 2, 3, 4, 5] });
});

test("the countdown channel opens on the countdown", () => {
  const { controls, screen } = createHarness();
  controls.open("countdown");
  expect(screen()).toBe("countdown");
  expect(controls.isOpen()).toBe(true);
});

test("the last square of a full card starts the finale", () => {
  const all = Array.from({ length: 25 }, (_, index) => index).filter((index) => index !== 12 && index !== 24);
  const { advance, bingo, check, openCard } = createHarness(undefined, { [SEASON_KEY]: JSON.stringify(all) });
  openCard();
  check(24);
  expect(bingo()?.celebration).toMatchObject({ full: true, lines: ["row-4", "column-4", "diagonal-down"] });
  advance(BINGO_LINE_CELEBRATION_MS);
  expect(bingo()?.celebration).not.toBeNull();
  advance(BINGO_FINALE_MS - BINGO_LINE_CELEBRATION_MS);
  expect(bingo()?.celebration).toBeNull();
});
