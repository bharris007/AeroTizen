import type { ChristmasControls } from "../contracts/christmas";
import type { LauncherConfig, RemoteKeyHandler } from "../contracts/launcher";

import type { BingoDirection } from "./bingoCard";

export interface ChristmasRemote extends Omit<ChristmasControls, "open"> {
  /** Leaves the Bingo card, or Christmas Mode from the countdown. */
  back(): void;
  move(direction: BingoDirection): void;
  select(): void;
}

type ChristmasKeys = Pick<LauncherConfig["KEY"], "BACK" | "DOWN" | "ENTER" | "ESC" | "LEFT" | "RIGHT" | "UP">;

export const createChristmasKeyHandler = (keys: ChristmasKeys, christmas: ChristmasRemote): RemoteKeyHandler => {
  const directions: Readonly<Record<number, BingoDirection>> = {
    [keys.LEFT]: "left",
    [keys.RIGHT]: "right",
    [keys.UP]: "up",
    [keys.DOWN]: "down",
  };
  return {
    isActive: () => christmas.isOpen(),
    subscribe: (listener) => christmas.subscribe?.(listener) ?? (() => {}),
    keydown(code, event) {
      // The mode is a full-screen scene: every remote key is kept from Home underneath.
      event.preventDefault();
      if (code === keys.BACK || code === keys.ESC) {
        christmas.back();
        return;
      }
      if (code === keys.ENTER) {
        christmas.select();
        return;
      }
      const direction = directions[code];
      if (direction) {
        christmas.move(direction);
      }
    },
  };
};
