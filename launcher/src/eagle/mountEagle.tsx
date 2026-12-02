import { render } from "preact";

import type { Translate } from "../shared/i18n/createTranslations";

import { createEagleControls } from "./createEagleControls";
import { EagleView } from "./EagleView/EagleView";

export const mountEagle = (host: HTMLElement, translate: Translate) => {
  const { dispose, state, ...bridge } = createEagleControls();
  render(<EagleView state={state} translate={translate} close={bridge.close} />, host);
  return {
    bridge,
    dispose() {
      dispose();
      render(null, host);
    },
  };
};
