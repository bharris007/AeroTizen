import { render } from "preact";

import type { Translate } from "../shared/i18n/createTranslations";

import type { BingoStorage } from "./bingoStorage";
import { ChristmasView } from "./ChristmasView/ChristmasView";
import { type ChristmasTimers, createChristmasControls } from "./createChristmasControls";

export const mountChristmas = (
  host: HTMLElement,
  translate: Translate,
  now: () => number = () => Date.now(),
  timers: ChristmasTimers = window,
  storage: BingoStorage = window.localStorage,
) => {
  const { dispose, state, ...bridge } = createChristmasControls({ now, storage, timers });
  render(<ChristmasView state={state} translate={translate} />, host);
  return {
    bridge,
    dispose() {
      dispose();
      render(null, host);
    },
  };
};
