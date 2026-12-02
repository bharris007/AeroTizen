import type { EagleControls } from "../contracts/eagle";
import { createStore, type Store } from "../shared/state/createStore";

export interface EagleState {
  readonly open: boolean;
}

export interface EagleModeControls extends Required<EagleControls> {
  dispose(): void;
  readonly state: Store<EagleState>;
}

export const createEagleControls = (): EagleModeControls => {
  const state = createStore<EagleState>({ open: false });
  let disposed = false;
  const close = () => {
    if (state.getSnapshot().open) {
      state.set({ open: false });
    }
  };
  return {
    state,
    subscribe: state.subscribe,
    isOpen: () => state.getSnapshot().open,
    open() {
      if (!disposed && !state.getSnapshot().open) {
        state.set({ open: true });
      }
    },
    close,
    dispose() {
      disposed = true;
      close();
    },
  };
};
