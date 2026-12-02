import { expect, test, vi } from "vitest";

import { launcherConfig } from "../launcherConfig";

import { createEagleKeyHandler } from "./createEagleKeyHandler";

const { KEY } = launcherConfig;
const createControls = () => ({ isOpen: vi.fn(() => true), close: vi.fn(), open: vi.fn() });

test("the handler is active while the eagle cam is open", () => {
  const controls = createControls();
  const handler = createEagleKeyHandler(KEY, controls);
  expect(handler.isActive()).toBe(true);
  controls.isOpen.mockReturnValue(false);
  expect(handler.isActive()).toBe(false);
});

test.each([KEY.BACK, KEY.ESC])("return key %i closes the eagle cam", (code) => {
  const controls = createControls();
  const event = { preventDefault: vi.fn() };
  createEagleKeyHandler(KEY, controls).keydown(code, event);
  expect(event.preventDefault).toHaveBeenCalledOnce();
  expect(controls.close).toHaveBeenCalledOnce();
});

test.each([KEY.LEFT, KEY.RIGHT, KEY.UP, KEY.DOWN, KEY.ENTER])("key %i is kept from Home and does not close", (code) => {
  const controls = createControls();
  const event = { preventDefault: vi.fn() };
  createEagleKeyHandler(KEY, controls).keydown(code, event);
  expect(event.preventDefault).toHaveBeenCalledOnce();
  expect(controls.close).not.toHaveBeenCalled();
});
