import { render } from "preact";

import type { Translate } from "../shared/i18n/createTranslations";
import { helperPlaybackFromMessage, isHelperReadyMessage } from "../shared/player/helperPlayback";

import { createTrailerControls } from "./createTrailerControls";
import { TRAILER_PAGE_ORIGIN } from "./trailerUrl";
import { TrailerView } from "./TrailerView/TrailerView";

export interface TrailerHost {
  addEventListener(type: "message", listener: (event: MessageEvent) => void): void;
  removeEventListener(type: "message", listener: (event: MessageEvent) => void): void;
}

export const mountTrailer = (host: HTMLElement, translate: Translate, win: TrailerHost = window) => {
  const { dispose, state, setFrame, pageReady, pagePlaying, ...bridge } = createTrailerControls();
  const onMessage = (event: MessageEvent) => {
    if (event.origin !== TRAILER_PAGE_ORIGIN) {
      return;
    }
    const data: unknown = event.data;
    if (isHelperReadyMessage(data)) {
      pageReady();
    }
    if (helperPlaybackFromMessage(data) === "playing") {
      pagePlaying();
    }
  };
  win.addEventListener("message", onMessage);
  render(<TrailerView state={state} translate={translate} close={bridge.close} setFrame={setFrame} />, host);
  return {
    bridge,
    dispose() {
      win.removeEventListener("message", onMessage);
      dispose();
      render(null, host);
    },
  };
};
