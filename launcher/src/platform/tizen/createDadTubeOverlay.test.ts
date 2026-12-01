import { afterEach, expect, test, vi } from "vitest";

import { createDadTubeOverlay, DADTUBE_EXIT_MESSAGE, isDadTubeExit } from "./createDadTubeOverlay";

const URL = "https://dadtube.example/";
const ORIGIN = "https://dadtube.example";

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = "";
});

const fakeHost = () => {
  const keys = { registered: new Set<string>(), unregistered: [] as string[] };
  const host = {
    addEventListener: window.addEventListener.bind(window),
    clearTimeout: window.clearTimeout.bind(window),
    document,
    focus: vi.fn(),
    removeEventListener: window.removeEventListener.bind(window),
    setTimeout: window.setTimeout.bind(window),
    tizen: {
      tvinputdevice: {
        registerKey: (key: string) => keys.registered.add(key),
        unregisterKey: (key: string) => {
          keys.registered.delete(key);
          keys.unregistered.push(key);
        },
      },
    },
  };
  return { host, keys };
};

test("only DadTube's own exit message from its exact origin closes the overlay", () => {
  const exit = { type: DADTUBE_EXIT_MESSAGE };
  expect(isDadTubeExit(exit, ORIGIN, ORIGIN)).toBe(true);
  expect(isDadTubeExit(exit, "https://evil.example", ORIGIN)).toBe(false);
  expect(isDadTubeExit({ type: "other" }, ORIGIN, ORIGIN)).toBe(false);
  expect(isDadTubeExit("dadtube:exit", ORIGIN, ORIGIN)).toBe(false);
  expect(isDadTubeExit(exit, ORIGIN, "")).toBe(false);
});

test("opening shows DadTube in a full-screen frame with its remote keys; the exit message removes it", () => {
  vi.useFakeTimers();
  const { host, keys } = fakeHost();
  const overlay = createDadTubeOverlay(host);
  const tile = document.createElement("button");
  document.body.appendChild(tile);
  tile.focus();

  overlay.open(URL);
  const frame = document.querySelector<HTMLIFrameElement>("[data-dadtube-overlay] iframe");
  expect(frame?.src).toBe(URL);
  expect(keys.registered.has("5")).toBe(true);
  overlay.open(URL);
  expect(document.querySelectorAll("[data-dadtube-overlay]").length).toBe(1);

  window.dispatchEvent(
    new MessageEvent("message", { data: { type: DADTUBE_EXIT_MESSAGE }, origin: "https://evil.example" }),
  );
  expect(overlay.isOpen()).toBe(true);
  window.dispatchEvent(new MessageEvent("message", { data: { type: DADTUBE_EXIT_MESSAGE }, origin: ORIGIN }));
  expect(overlay.isOpen()).toBe(false);
  expect(host.focus).toHaveBeenCalled();
  expect(document.activeElement).toBe(tile);
  expect(keys.registered.has("5")).toBe(false);
  vi.runAllTimers();
  expect(document.querySelector("[data-dadtube-overlay]")).toBeNull();
});

test("Home (the launcher app coming back to the front) closes DadTube and stray keys never reach the launcher", () => {
  const { host } = fakeHost();
  const overlay = createDadTubeOverlay(host);
  const launcherKey = vi.fn();
  document.addEventListener("keydown", launcherKey);
  overlay.open(URL);

  document.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, keyCode: 13 }));
  expect(launcherKey).not.toHaveBeenCalled();

  window.dispatchEvent(new Event("appcontrol"));
  expect(overlay.isOpen()).toBe(false);
  document.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, keyCode: 13 }));
  expect(launcherKey).toHaveBeenCalledTimes(1);
  document.removeEventListener("keydown", launcherKey);
});
