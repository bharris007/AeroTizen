import type { TrailerControls } from "../contracts/trailer";
import { createStore, type Store } from "../shared/state/createStore";

import { isYoutubeVideoId, trailerPageUrl } from "./trailerUrl";

export interface TrailerState {
  readonly open: boolean;
  readonly url: string | null;
  readonly videoId: string | null;
}

export interface TrailerModeControls extends Required<TrailerControls> {
  dispose(): void;
  readonly state: Store<TrailerState>;
}

const CLOSED: TrailerState = { open: false, url: null, videoId: null };

export const createTrailerControls = (): TrailerModeControls => {
  const state = createStore<TrailerState>(CLOSED);
  let disposed = false;
  return {
    state,
    subscribe: state.subscribe,
    isOpen: () => state.getSnapshot().open,
    open(youtubeVideoId) {
      if (disposed || state.getSnapshot().open || !isYoutubeVideoId(youtubeVideoId)) {
        return;
      }
      state.set({ open: true, url: trailerPageUrl(youtubeVideoId), videoId: youtubeVideoId });
    },
    close() {
      if (!state.getSnapshot().open) {
        return;
      }
      state.set(CLOSED);
    },
    dispose() {
      disposed = true;
      state.set(CLOSED);
    },
  };
};
