import { expect, test, vi } from "vitest";

import { launcherConfig } from "../launcherConfig";

import { createChristmasKeyHandler } from "./createChristmasKeyHandler";

const { KEY } = launcherConfig;
const createControls = () => ({
  isOpen: vi.fn(() => true),
  close: vi.fn(),
  back: vi.fn(),
  move: vi.fn(),
  select: vi.fn(),
});

test("the active state follows the Christmas Mode state", () => {
  const controls = createControls();
  const handler = createChristmasKeyHandler(KEY, controls);
  expect(handler.isActive()).toBe(true);
  controls.isOpen.mockReturnValue(false);
  expect(handler.isActive()).toBe(false);
});

test.each([KEY.BACK, KEY.ESC])("return key %i steps back", (code) => {
  const controls = createControls();
  const event = { preventDefault: vi.fn() };
  createChristmasKeyHandler(KEY, controls).keydown(code, event);
  expect(event.preventDefault).toHaveBeenCalledOnce();
  expect(controls.back).toHaveBeenCalledOnce();
  expect(controls.close).not.toHaveBeenCalled();
});

test.each([
  [KEY.LEFT, "left"],
  [KEY.RIGHT, "right"],
  [KEY.UP, "up"],
  [KEY.DOWN, "down"],
])("arrow key %i moves %s", (code, direction) => {
  const controls = createControls();
  const event = { preventDefault: vi.fn() };
  createChristmasKeyHandler(KEY, controls).keydown(code, event);
  expect(event.preventDefault).toHaveBeenCalledOnce();
  expect(controls.move).toHaveBeenCalledExactlyOnceWith(direction);
});

test("OK selects, and other keys are swallowed without an action", () => {
  const controls = createControls();
  const handler = createChristmasKeyHandler(KEY, controls);
  const event = { preventDefault: vi.fn() };
  handler.keydown(KEY.ENTER, event);
  expect(controls.select).toHaveBeenCalledOnce();
  handler.keydown(KEY.MEDIA_PLAY, event);
  expect(event.preventDefault).toHaveBeenCalledTimes(2);
  expect(controls.select).toHaveBeenCalledOnce();
  expect(controls.move).not.toHaveBeenCalled();
  expect(controls.back).not.toHaveBeenCalled();
});
