import type { TrailerControls } from "../contracts/trailer";
import { createPlayerSplash, type PlayerSplashPhase } from "../shared/player/createPlayerSplash";
import { createStore, type Store } from "../shared/state/createStore";

import { gameByYoutubeVideoId } from "./gameCatalog";
import { isYoutubeVideoId, TRAILER_PAGE_ORIGIN, trailerPageUrl } from "./trailerUrl";

// Driven with postMessage, matching the Eagle Cam helper:
//   show   unmute and play the trailer now
//   sleep  stop and free the player
export type TrailerCommand = "show" | "sleep";

export interface TrailerState {
  readonly open: boolean;
  readonly poster: string | null;
  readonly splash: PlayerSplashPhase;
  readonly url: string | null;
  readonly videoId: string | null;
}

export interface TrailerModeControls extends Required<TrailerControls> {
  dispose(): void;
  /** The helper reported that the trailer is playing. */
  pagePlaying(): void;
  /** The page says it is ready for commands. */
  pageReady(): void;
  /** The view reports its frame so commands can be posted to it. */
  setFrame(frame: Pick<HTMLIFrameElement, "contentWindow"> | null): void;
  readonly state: Store<TrailerState>;
}

const CLOSED: TrailerState = { open: false, poster: null, splash: "hidden", url: null, videoId: null };

export const createTrailerControls = (): TrailerModeControls => {
  const state = createStore<TrailerState>(CLOSED);
  let frame: Pick<HTMLIFrameElement, "contentWindow"> | null = null;
  let loaded = false;
  let desired: TrailerCommand = "sleep";
  let disposed = false;
  const splash = createPlayerSplash((phase) => {
    if (!state.getSnapshot().open) {
      return;
    }
    state.set({ ...state.getSnapshot(), splash: phase });
  });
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
    splash.hide();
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
      const poster = gameByYoutubeVideoId(youtubeVideoId)?.poster ?? null;
      state.set({
        open: true,
        poster,
        splash: "loading",
        url: trailerPageUrl(youtubeVideoId),
        videoId: youtubeVideoId,
      });
      splash.show();
      command("show");
    },
    close,
    pagePlaying() {
      if (state.getSnapshot().open) {
        splash.reveal();
      }
    },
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
      splash.hide();
      state.set(CLOSED);
    },
  };
};
