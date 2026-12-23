import { expect, test, vi } from "vitest";

import { launcherConfig } from "../launcherConfig";

import { createTrailerKeyHandler } from "./createTrailerKeyHandler";

const { KEY } = launcherConfig;
const createControls = () => ({ isOpen: vi.fn(() => true), close: vi.fn(), open: vi.fn() });

test.each([KEY.BACK, KEY.ESC])("return key %i closes the trailer", (code) => {
  const controls = createControls();
  const event = { preventDefault: vi.fn() };
  createTrailerKeyHandler(KEY, controls).keydown(code, event);
  expect(event.preventDefault).toHaveBeenCalledOnce();
  expect(controls.close).toHaveBeenCalledOnce();
});

test.each([KEY.LEFT, KEY.RIGHT, KEY.UP, KEY.DOWN, KEY.ENTER])("key %i is kept from Home and does not close", (code) => {
  const controls = createControls();
  const event = { preventDefault: vi.fn() };
  createTrailerKeyHandler(KEY, controls).keydown(code, event);
  expect(event.preventDefault).toHaveBeenCalledOnce();
  expect(controls.close).not.toHaveBeenCalled();
});
