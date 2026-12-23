import type { TrailerControls } from "../contracts/trailer";
import { createStore, type Store } from "../shared/state/createStore";

import { isYoutubeVideoId, TRAILER_PAGE_ORIGIN, trailerPageUrl } from "./trailerUrl";

// Driven with postMessage, matching the Eagle Cam helper:
//   show   unmute and play the trailer now
//   sleep  stop and free the player
export type TrailerCommand = "show" | "sleep";

export interface TrailerState {
  readonly open: boolean;
  readonly url: string | null;
  readonly videoId: string | null;
}

export interface TrailerModeControls extends Required<TrailerControls> {
  dispose(): void;
  /** The page says it is ready for commands. */
  pageReady(): void;
  /** The view reports its frame so commands can be posted to it. */
  setFrame(frame: Pick<HTMLIFrameElement, "contentWindow"> | null): void;
  readonly state: Store<TrailerState>;
}

const CLOSED: TrailerState = { open: false, url: null, videoId: null };

export const createTrailerControls = (): TrailerModeControls => {
  const state = createStore<TrailerState>(CLOSED);
  let frame: Pick<HTMLIFrameElement, "contentWindow"> | null = null;
  let loaded = false;
  let desired: TrailerCommand = "sleep";
  let disposed = false;
  const post = () => {
    if (!loaded) {
      return;
    }
    try {
      frame?.contentWindow?.postMessage({ type: desired }, TRAILER_PAGE_ORIGIN);
    } catch {
      // A frame that is going away has nobody to tell.
    }
  };
  const command = (next: TrailerCommand) => {
    desired = next;
    post();
  };
  const close = () => {
    if (!state.getSnapshot().open) {
      return;
    }
    // Stop the sound first, then hide: Back is instant and silent.
    command("sleep");
    loaded = false;
    state.set(CLOSED);
  };
  return {
    state,
    subscribe: state.subscribe,
    isOpen: () => state.getSnapshot().open,
    open(youtubeVideoId) {
      if (disposed || state.getSnapshot().open || !isYoutubeVideoId(youtubeVideoId)) {
        return;
      }
      state.set({ open: true, url: trailerPageUrl(youtubeVideoId), videoId: youtubeVideoId });
      command("show");
    },
    close,
    setFrame(next) {
      frame = next;
      if (!next) {
        loaded = false;
      }
    },
    pageReady() {
      loaded = true;
      post();
    },
    dispose() {
      disposed = true;
      close();
      state.set(CLOSED);
    },
  };
};
