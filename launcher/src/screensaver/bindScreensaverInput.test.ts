import { expect, test, vi } from "vitest";

import { bindScreensaverInput, SCREENSAVER_POINTER_GRACE_MS } from "./bindScreensaverInput";
import type { ScreensaverControls } from "./createScreensaverControls";

const OK = 13;
const RIGHT = 39;

const setup = () => {
  let active = false;
  const controls = {
    activity: vi.fn(),
    dispose: vi.fn(),
    isActive: () => active,
    reconfigure: vi.fn(),
    state: { getSnapshot: vi.fn(), subscribe: vi.fn() },
    wake: vi.fn(() => {
      const was = active;
      active = false;
      return was;
    }),
  } satisfies ScreensaverControls;
  let time = 0;
  const unbind = bindScreensaverInput(window, controls, () => time);
  // Stands in for every launcher key handler, which sits behind the screensaver's capture.
  const launcher = vi.fn();
  document.addEventListener("keydown", launcher);
  document.addEventListener("keyup", launcher);
  document.addEventListener("click", launcher);
  const key = (type: "keydown" | "keyup", keyCode: number) => {
    const event = new KeyboardEvent(type, { bubbles: true, cancelable: true });
    Object.defineProperty(event, "keyCode", { value: keyCode });
    document.body.dispatchEvent(event);
    return event;
  };
  return {
    controls,
    key,
    launcher,
    setActive: (value: boolean) => {
      active = value;
    },
    setTime: (value: number) => {
      time = value;
    },
    unbind: () => {
      unbind();
      document.removeEventListener("keydown", launcher);
      document.removeEventListener("keyup", launcher);
      document.removeEventListener("click", launcher);
    },
  };
};

test("keys while the launcher is showing restart the idle wait and carry on to the launcher", () => {
  const { controls, key, launcher, unbind } = setup();
  key("keydown", RIGHT);
  key("keyup", RIGHT);
  expect(controls.activity).toHaveBeenCalledTimes(2);
  expect(launcher).toHaveBeenCalledTimes(2);
  expect(controls.wake).not.toHaveBeenCalled();
  unbind();
});

test("the key that wakes the screensaver, its repeats and its release never reach the launcher", () => {
  const { controls, key, launcher, setActive, unbind } = setup();
  setActive(true);
  const down = key("keydown", OK);
  expect(controls.wake).toHaveBeenCalledTimes(1);
  expect(down.defaultPrevented).toBe(true);
  // Held down, the remote keeps sending the same key.
  key("keydown", OK);
  key("keydown", OK);
  const up = key("keyup", OK);
  expect(up.defaultPrevented).toBe(true);
  expect(launcher).not.toHaveBeenCalled();
  // The next press is an ordinary one.
  key("keydown", OK);
  key("keyup", OK);
  expect(launcher).toHaveBeenCalledTimes(2);
  unbind();
});

test("a different key pressed while the waking key is still held is an ordinary press", () => {
  const { key, launcher, setActive, unbind } = setup();
  setActive(true);
  key("keydown", OK);
  key("keydown", RIGHT);
  key("keyup", RIGHT);
  key("keyup", OK);
  expect(launcher).toHaveBeenCalledTimes(2);
  unbind();
});

test("a pointer press wakes it, and the click that follows is kept from the launcher", () => {
  const { controls, launcher, setActive, setTime, unbind } = setup();
  setActive(true);
  document.body.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
  expect(controls.wake).toHaveBeenCalledTimes(1);
  setTime(SCREENSAVER_POINTER_GRACE_MS - 1);
  document.body.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  expect(launcher).not.toHaveBeenCalled();
  setTime(SCREENSAVER_POINTER_GRACE_MS + 1);
  document.body.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  expect(launcher).toHaveBeenCalledTimes(1);
  unbind();
});

test("the screensaver leaves and the idle wait restarts when the page is hidden or shown", () => {
  const { controls, unbind } = setup();
  document.dispatchEvent(new Event("visibilitychange"));
  expect(controls.wake).toHaveBeenCalledTimes(1);
  expect(controls.activity).toHaveBeenCalledTimes(1);
  unbind();
});

test("unbinding stops all watching", () => {
  const { controls, key, unbind } = setup();
  unbind();
  key("keydown", OK);
  expect(controls.activity).not.toHaveBeenCalled();
});
