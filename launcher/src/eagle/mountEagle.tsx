import { render } from "preact";

import type { Translate } from "../shared/i18n/createTranslations";

import { createEagleControls, EAGLE_PAGE_ORIGIN } from "./createEagleControls";
import { EagleView } from "./EagleView/EagleView";

// The player is built shortly after the launcher is up, so starting it never competes with first paint.
export const EAGLE_WARM_DELAY_MS = 5000;

export interface EagleHost {
  addEventListener(type: "message", listener: (event: MessageEvent) => void): void;
  clearTimeout(id: number): void;
  removeEventListener(type: "message", listener: (event: MessageEvent) => void): void;
  setTimeout(callback: () => void, ms: number): number;
}

export const mountEagle = (host: HTMLElement, translate: Translate, win: EagleHost = window) => {
  const { dispose, state, setFrame, pageReady, ...bridge } = createEagleControls();
  const onMessage = (event: MessageEvent) => {
    const data: unknown = event.data;
    if (
      event.origin === EAGLE_PAGE_ORIGIN &&
      data &&
      typeof data === "object" &&
      "type" in data &&
      data.type === "ready"
    ) {
      pageReady();
    }
  };
  win.addEventListener("message", onMessage);
  const warmTimer = win.setTimeout(bridge.warmUp, EAGLE_WARM_DELAY_MS);
  render(<EagleView state={state} translate={translate} close={bridge.close} setFrame={setFrame} />, host);
  return {
    bridge,
    dispose() {
      win.clearTimeout(warmTimer);
      win.removeEventListener("message", onMessage);
      dispose();
      render(null, host);
    },
  };
};
