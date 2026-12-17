import type { ScreensaverControls } from "./createScreensaverControls";

// A mouse press that wakes the screensaver (the TV's pointer remote) is followed by its release and click.
export const SCREENSAVER_POINTER_GRACE_MS = 500;

interface InputHost {
  addEventListener(type: string, listener: (event: Event) => void, capture: boolean): void;
  document: Pick<Document, "addEventListener" | "removeEventListener">;
  removeEventListener(type: string, listener: (event: Event) => void, capture: boolean): void;
}

const POINTER_FOLLOW_EVENTS = ["mouseup", "click"] as const;

// Watches the whole page, ahead of every other key handler, for the two jobs the screensaver has:
// any input restarts the idle wait, and any input while it is showing only wakes it. That
// key (and its repeats and its release) never reaches the launcher, so waking cannot also act.
export const bindScreensaverInput = (host: InputHost, controls: ScreensaverControls, now: () => number) => {
  const heldKeys = new Set<number>();
  let pointerGraceUntil = 0;
  const swallow = (event: Event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  const keydown = (event: Event) => {
    const code = (event as KeyboardEvent).keyCode;
    if (controls.isActive()) {
      heldKeys.add(code);
      controls.wake();
      swallow(event);
      return;
    }
    if (heldKeys.has(code)) {
      swallow(event);
      return;
    }
    controls.activity();
  };
  const keyup = (event: Event) => {
    const code = (event as KeyboardEvent).keyCode;
    if (controls.isActive()) {
      controls.wake();
      swallow(event);
      return;
    }
    if (heldKeys.delete(code)) {
      swallow(event);
      return;
    }
    controls.activity();
  };
  const pointerWake = (event: Event) => {
    if (controls.isActive()) {
      pointerGraceUntil = now() + SCREENSAVER_POINTER_GRACE_MS;
      controls.wake();
      swallow(event);
      return;
    }
    controls.activity();
  };
  const pointerFollow = (event: Event) => {
    if (controls.isActive() || now() < pointerGraceUntil) {
      swallow(event);
      return;
    }
    controls.activity();
  };
  // The page is hidden when another app takes the screen and shown again on return.
  const visibility = () => {
    controls.wake();
    controls.activity();
  };
  const listeners: [string, (event: Event) => void][] = [
    ["keydown", keydown],
    ["keyup", keyup],
    ["mousedown", pointerWake],
    ...POINTER_FOLLOW_EVENTS.map((type): [string, (event: Event) => void] => [type, pointerFollow]),
  ];
  listeners.forEach(([type, listener]) => host.addEventListener(type, listener, true));
  host.document.addEventListener("visibilitychange", visibility);
  return () => {
    listeners.forEach(([type, listener]) => host.removeEventListener(type, listener, true));
    host.document.removeEventListener("visibilitychange", visibility);
  };
};
