import { acquireRadarMediaKeys } from "./registerMediaKeys";

// DadTube runs in a full-screen frame over the launcher instead of replacing the launcher page.
// Leaving it removes the frame, so the Watch tab is already on screen: no launcher reload and no
// white page while the launcher starts again. Saved tile order is never at risk from a reload.
export const DADTUBE_EXIT_MESSAGE = "dadtube:exit";
const OVERLAY_FADE_MS = 180;
const DADTUBE_KEYS = [
  "0",
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "MediaFastForward",
  "MediaRewind",
  "MediaStop",
] as const;
const OVERLAY_STYLE =
  "position:fixed;top:0;left:0;width:100%;height:100%;z-index:2147483000;background:#000;opacity:1;transition:opacity 180ms ease";
const FRAME_STYLE = "position:absolute;top:0;left:0;width:100%;height:100%;border:0;background:#000";

interface TvInputDevice {
  registerKey?(name: string): void;
  unregisterKey?(name: string): void;
}

export interface DadTubeOverlayHost {
  addEventListener: Window["addEventListener"];
  clearTimeout: Window["clearTimeout"];
  document: Document;
  focus(): void;
  removeEventListener: Window["removeEventListener"];
  setTimeout: Window["setTimeout"];
  tizen?: { tvinputdevice?: TvInputDevice } | null;
}

export interface DadTubeOverlay {
  close(): void;
  isOpen(): boolean;
  open(url: string): void;
}

const originOf = (url: string) => {
  const match = /^(https?:\/\/[^/?#]+)/i.exec(url);
  return match ? match[1].toLowerCase() : "";
};

/** True only for DadTube's own "leave" message, sent from the frame's exact origin. */
export const isDadTubeExit = (data: unknown, origin: string, expectedOrigin: string) =>
  !!expectedOrigin &&
  origin === expectedOrigin &&
  !!data &&
  typeof data === "object" &&
  "type" in data &&
  data.type === DADTUBE_EXIT_MESSAGE;

const setKeys = (device: TvInputDevice | undefined, action: "registerKey" | "unregisterKey") => {
  const fn = device?.[action];
  if (typeof fn !== "function") {
    return;
  }
  DADTUBE_KEYS.forEach((key) => {
    try {
      fn.call(device, key);
    } catch {
      // Older firmware may not know every key; the remaining keys still work.
    }
  });
};

export const createDadTubeOverlay = (host: DadTubeOverlayHost): DadTubeOverlay => {
  let root: HTMLDivElement | null = null;
  let frame: HTMLIFrameElement | null = null;
  let origin = "";
  let releaseMediaKeys: (() => void) | null = null;
  let removeTimer: number | undefined;
  let returnFocus: HTMLElement | null = null;

  const focusFrame = () => {
    try {
      frame?.contentWindow?.focus();
      frame?.focus();
    } catch {
      // A frame that is still loading can refuse focus; the load handler retries.
    }
  };
  const onMessage = (event: MessageEvent) => {
    if (isDadTubeExit(event.data, event.origin, origin)) {
      overlay.close();
    }
  };
  // Keys only reach the launcher page while DadTube is open if focus slipped out of the frame.
  const onStrayKey = (event: KeyboardEvent) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    focusFrame();
  };
  // Home brings the launcher app back to the front; show the launcher, not DadTube.
  const onAppControl = () => overlay.close();

  const overlay: DadTubeOverlay = {
    close() {
      if (!root) {
        return;
      }
      const closing = root;
      root = null;
      frame = null;
      host.removeEventListener("message", onMessage);
      host.removeEventListener("keydown", onStrayKey, true);
      host.removeEventListener("appcontrol", onAppControl);
      setKeys(host.tizen?.tvinputdevice, "unregisterKey");
      releaseMediaKeys?.();
      releaseMediaKeys = null;
      host.focus();
      // Put remote focus back on the tile that opened DadTube so arrows keep working on the Watch tab.
      returnFocus?.focus();
      returnFocus = null;
      closing.style.opacity = "0";
      host.clearTimeout(removeTimer);
      removeTimer = host.setTimeout(() => closing.parentNode?.removeChild(closing), OVERLAY_FADE_MS);
    },
    isOpen: () => !!root,
    open(url) {
      if (root) {
        return;
      }
      const doc = host.document;
      returnFocus = doc.activeElement instanceof HTMLElement ? doc.activeElement : null;
      origin = originOf(url);
      root = doc.createElement("div");
      root.setAttribute("data-dadtube-overlay", "");
      root.style.cssText = OVERLAY_STYLE;
      frame = doc.createElement("iframe");
      frame.setAttribute("allow", "autoplay; encrypted-media");
      frame.style.cssText = FRAME_STYLE;
      frame.addEventListener("load", focusFrame);
      frame.src = url;
      root.appendChild(frame);
      doc.body.appendChild(root);
      host.addEventListener("message", onMessage);
      host.addEventListener("keydown", onStrayKey, true);
      host.addEventListener("appcontrol", onAppControl);
      // DadTube has no Tizen API of its own: register the number keys (parent code) and media keys for it.
      setKeys(host.tizen?.tvinputdevice, "registerKey");
      releaseMediaKeys = acquireRadarMediaKeys(host);
      focusFrame();
    },
  };
  return overlay;
};
