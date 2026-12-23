import type { EagleControls } from "../contracts/eagle";
import { createPlayerSplash, type PlayerSplashPhase } from "../shared/player/createPlayerSplash";
import { createStore, type Store } from "../shared/state/createStore";

// The launcher page is file://, which sends no referrer, and YouTube then refuses the embed (error 153).
// This small https page holds the player so YouTube sees a real origin. It is driven with postMessage:
//   prime   start playing muted at the live edge so the stream is already running
//   unprime the remote moved away; the page lets the stream go after a short grace
//   show    unmute and be on screen now, always at the live edge
//   sleep   stop and free the stream
export const EAGLE_PAGE_ORIGIN = "https://dadtube.vercel.app";
// The TV caches this address. Bump the query when the host page changes so the
// next launcher build loads the new player instead of a stored copy.
export const EAGLE_PAGE_URL = EAGLE_PAGE_ORIGIN + "/eagle?v=5";

export type EagleCommand = "prime" | "show" | "sleep" | "unprime";

export interface EagleState {
  readonly open: boolean;
  readonly splash: PlayerSplashPhase;
  /** The hidden player frame exists, so a click only has to reveal it. */
  readonly warm: boolean;
}

export interface EagleModeControls extends Required<EagleControls> {
  dispose(): void;
  /** The helper reported whether the live stream is playing. */
  pagePlayback(playing: boolean): void;
  /** The page says it is ready for commands. */
  pageReady(): void;
  /** The eagle icon has focus: have the live stream already running, muted. */
  prime(): void;
  /** The view reports its frame so commands can be posted to it. */
  setFrame(frame: Pick<HTMLIFrameElement, "contentWindow"> | null): void;
  readonly state: Store<EagleState>;
  /** Focus left the eagle icon. */
  unprime(): void;
  /** Start the hidden player. It stays out of sight until the eagle opens. */
  warmUp(): void;
}

const CLOSED: EagleState = { open: false, splash: "hidden", warm: false };

export const createEagleControls = (): EagleModeControls => {
  const state = createStore<EagleState>(CLOSED);
  let frame: Pick<HTMLIFrameElement, "contentWindow"> | null = null;
  let loaded = false;
  let desired: EagleCommand = "sleep";
  let disposed = false;
  let playing = false;
  const splash = createPlayerSplash((phase) => {
    if (!state.getSnapshot().open && phase !== "hidden") {
      return;
    }
    state.set({ ...state.getSnapshot(), splash: phase });
  });
  const post = () => {
    if (!loaded) {
      return;
    }
    try {
      frame?.contentWindow?.postMessage({ type: desired }, EAGLE_PAGE_ORIGIN);
    } catch {
      // A frame that is going away has nobody to tell.
    }
  };
  const command = (next: EagleCommand) => {
    desired = next;
    post();
  };
  const warmUp = () => {
    if (!disposed && !state.getSnapshot().warm) {
      state.set({ ...state.getSnapshot(), warm: true });
    }
  };
  const close = () => {
    if (!state.getSnapshot().open) {
      return;
    }
    // Hide first, then stop the sound: Back is instant and silent.
    playing = false;
    splash.hide();
    state.set({ ...state.getSnapshot(), open: false, splash: "hidden" });
    command("sleep");
  };
  return {
    state,
    subscribe: state.subscribe,
    isOpen: () => state.getSnapshot().open,
    open() {
      if (disposed || state.getSnapshot().open) {
        return;
      }
      state.set({ open: true, splash: playing ? "hidden" : "loading", warm: true });
      if (!playing) {
        splash.show();
      }
      command("show");
    },
    close,
    pagePlayback(nextPlaying) {
      playing = nextPlaying;
      if (nextPlaying && state.getSnapshot().open) {
        splash.reveal();
      }
    },
    warmUp,
    prime() {
      if (!state.getSnapshot().open) {
        warmUp();
        command("prime");
      }
    },
    unprime() {
      if (!state.getSnapshot().open && desired === "prime") {
        command("unprime");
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
      playing = false;
      state.set(CLOSED);
    },
  };
};
