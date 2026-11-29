import type { ChristmasControls } from "../contracts/christmas";
import { createStore, type Store } from "../shared/state/createStore";

import {
  type BingoDirection,
  completedBingoLines,
  isBingoCardFull,
  moveBingoFocus,
  toggleBingoSquare,
} from "./bingoCard";
import { type BingoStorage, bingoStorageKey, parseBingoChecks, serializeBingoChecks } from "./bingoStorage";
import { getChristmasCountdown, msUntilNextMinute } from "./christmasCountdown";

export const BINGO_BURST_MS = 1100;
export const BINGO_LINE_CELEBRATION_MS = 2600;
export const BINGO_FINALE_MS = 4400;
// Each burst is a handful of short-lived layers; a third would only cost the TV frames.
export const BINGO_MAX_BURSTS = 2;

export interface BingoBurst {
  readonly id: number;
  readonly index: number;
}

export interface BingoCelebration {
  readonly full: boolean;
  readonly id: number;
  readonly lines: readonly string[];
}

export interface BingoState {
  readonly bursts: readonly BingoBurst[];
  readonly celebration: BingoCelebration | null;
  readonly checked: readonly number[];
  readonly focus: number;
  /** Lines completed since the card opened. They are not saved, so a reopened card starts calm. */
  readonly glowing: readonly string[];
}

export interface ChristmasState {
  /** The open Bingo card; null shows the countdown. */
  readonly bingo: BingoState | null;
  readonly bingoButtonFocused: boolean;
  readonly now: number;
  readonly open: boolean;
}

export interface ChristmasTimers {
  clearTimeout(id: number): void;
  setTimeout(callback: () => void, ms: number): number;
}

// The countdown shows days, hours and minutes, so only a change in those needs a render.
const shownCountdown = (time: number) => {
  const countdown = getChristmasCountdown(new Date(time));
  return countdown.kind === "christmas"
    ? "christmas"
    : countdown.days + ":" + countdown.hours + ":" + countdown.minutes;
};

const CLOSED: ChristmasState = { bingo: null, bingoButtonFocused: false, now: 0, open: false };

const readChecks = (storage: BingoStorage, key: string) => {
  try {
    return parseBingoChecks(storage.getItem(key));
  } catch {
    return [];
  }
};

export interface ChristmasModeControls extends Required<ChristmasControls> {
  back(): void;
  dispose(): void;
  move(direction: BingoDirection): void;
  select(): void;
  readonly state: Store<ChristmasState>;
}

export const createChristmasControls = ({
  now,
  storage,
  timers,
}: {
  now: () => number;
  storage: BingoStorage;
  timers: ChristmasTimers;
}): ChristmasModeControls => {
  const state = createStore<ChristmasState>({ ...CLOSED, now: now() });
  const effectTimers = new Set<number>();
  let ticker: number | undefined;
  let disposed = false;
  let nextEffectId = 1;
  let storageKey = "";

  // The owner wakes on each local minute boundary, when the shown minute turns over.
  // A timer that fires early or late simply re-reads the clock and aims for the next boundary.
  const scheduleTick = () => {
    ticker = timers.setTimeout(
      () => {
        const current = state.getSnapshot();
        const time = now();
        if (shownCountdown(current.now) !== shownCountdown(time)) {
          state.set({ ...current, now: time });
        }
        scheduleTick();
      },
      msUntilNextMinute(new Date(now())),
    );
  };
  const after = (ms: number, callback: () => void) => {
    const id = timers.setTimeout(() => {
      effectTimers.delete(id);
      callback();
    }, ms);
    effectTimers.add(id);
  };
  const stopEffects = () => {
    effectTimers.forEach((id) => timers.clearTimeout(id));
    effectTimers.clear();
  };
  const updateBingo = (update: (bingo: BingoState) => BingoState) => {
    const current = state.getSnapshot();
    if (current.bingo) {
      state.set({ ...current, bingo: update(current.bingo) });
    }
  };
  const save = (checked: readonly number[]) => {
    try {
      storage.setItem(storageKey, serializeBingoChecks(checked));
    } catch {
      // A full or unavailable store keeps the card for this session only.
    }
  };

  const openBingo = () => {
    storageKey = bingoStorageKey(new Date(now()));
    state.set({
      ...state.getSnapshot(),
      bingo: { bursts: [], celebration: null, checked: readChecks(storage, storageKey), focus: 0, glowing: [] },
    });
  };
  const closeBingo = () => {
    stopEffects();
    state.set({ ...state.getSnapshot(), bingo: null, bingoButtonFocused: true });
  };
  const toggleFocused = (bingo: BingoState) => {
    const checked = toggleBingoSquare(bingo.checked, bingo.focus);
    if (checked === bingo.checked) {
      return;
    }
    save(checked);
    const before = completedBingoLines(bingo.checked).map((line) => line.id);
    const complete = completedBingoLines(checked).map((line) => line.id);
    const added = complete.filter((id) => !before.includes(id));
    const glowing = bingo.glowing.filter((id) => complete.includes(id)).concat(added);
    if (checked.length < bingo.checked.length) {
      const celebration = bingo.celebration?.lines.every((id) => complete.includes(id)) ? bingo.celebration : null;
      updateBingo(() => ({ ...bingo, celebration, checked, glowing }));
      return;
    }
    const burst = { id: nextEffectId++, index: bingo.focus };
    after(BINGO_BURST_MS, () =>
      updateBingo((current) => ({ ...current, bursts: current.bursts.filter((item) => item.id !== burst.id) })),
    );
    const bursts = [...bingo.bursts.slice(1 - BINGO_MAX_BURSTS), burst];
    if (added.length === 0) {
      updateBingo(() => ({ ...bingo, bursts, checked, glowing }));
      return;
    }
    const full = isBingoCardFull(checked);
    const celebration = { full, id: nextEffectId++, lines: added };
    after(full ? BINGO_FINALE_MS : BINGO_LINE_CELEBRATION_MS, () =>
      updateBingo((current) =>
        current.celebration?.id === celebration.id ? { ...current, celebration: null } : current,
      ),
    );
    updateBingo(() => ({ ...bingo, bursts, celebration, checked, glowing }));
  };

  const close = () => {
    const current = state.getSnapshot();
    if (!current.open) {
      return;
    }
    if (ticker !== undefined) {
      timers.clearTimeout(ticker);
      ticker = undefined;
    }
    stopEffects();
    state.set({ ...CLOSED, now: current.now });
  };

  return {
    state,
    subscribe: state.subscribe,
    isOpen: () => state.getSnapshot().open,
    open() {
      if (disposed || state.getSnapshot().open) {
        return;
      }
      state.set({ ...CLOSED, open: true, now: now() });
      scheduleTick();
    },
    close,
    back() {
      if (state.getSnapshot().bingo) {
        closeBingo();
        return;
      }
      close();
    },
    move(direction) {
      const current = state.getSnapshot();
      if (!current.open) {
        return;
      }
      if (current.bingo) {
        updateBingo((bingo) => ({ ...bingo, focus: moveBingoFocus(bingo.focus, direction) }));
        return;
      }
      state.set({ ...current, bingoButtonFocused: true });
    },
    // The first press shows where focus is, so OK never opens the card unseen.
    select() {
      const current = state.getSnapshot();
      if (!current.open) {
        return;
      }
      if (current.bingo) {
        toggleFocused(current.bingo);
        return;
      }
      if (current.bingoButtonFocused) {
        openBingo();
        return;
      }
      state.set({ ...current, bingoButtonFocused: true });
    },
    dispose() {
      disposed = true;
      close();
    },
  };
};
