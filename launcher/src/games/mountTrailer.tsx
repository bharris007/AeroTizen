import { render } from "preact";

import type { Translate } from "../shared/i18n/createTranslations";

import { createTrailerControls } from "./createTrailerControls";
import { TrailerView } from "./TrailerView/TrailerView";

export const mountTrailer = (host: HTMLElement, translate: Translate) => {
  const { dispose, state, ...bridge } = createTrailerControls();
  render(<TrailerView state={state} translate={translate} close={bridge.close} />, host);
  return {
    bridge,
    dispose() {
      dispose();
      render(null, host);
    },
  };
};
