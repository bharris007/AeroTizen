import { act, fireEvent } from "@testing-library/preact";
import { afterEach, expect, test, vi } from "vitest";

import type { MessageKey } from "../shared/i18n/catalogues";
import { PLAYER_SPLASH_FADE_MS } from "../shared/player/createPlayerSplash";

import { EAGLE_PAGE_ORIGIN, EAGLE_PAGE_URL } from "./createEagleControls";
import { EAGLE_WARM_DELAY_MS, mountEagle } from "./mountEagle";

const translate = (key: MessageKey) => key;

afterEach(() => {
  vi.useRealTimers();
});

const setup = async (onTestFinished: (fn: () => void) => void) => {
  const host = document.createElement("div");
  document.body.append(host);
  let warm: (() => void) | undefined;
  const win = {
    addEventListener: window.addEventListener.bind(window),
    removeEventListener: window.removeEventListener.bind(window),
    clearTimeout: vi.fn(),
    setTimeout: vi.fn((callback: () => void, ms: number) => {
      expect(ms).toBe(EAGLE_WARM_DELAY_MS);
      warm = callback;
      return 1;
    }),
  };
  let mounted: ReturnType<typeof mountEagle> | undefined;
  await act(() => {
    mounted = mountEagle(host, translate, win);
  });
  const eagle = mounted as ReturnType<typeof mountEagle>;
  onTestFinished(() => {
    eagle.dispose();
    host.remove();
  });
  const frame = () => host.querySelector<HTMLIFrameElement>("[data-eagle-frame]");
  // The player page announces itself once its player is ready for commands.
  const ready = async () => {
    await act(() => {
      window.dispatchEvent(new MessageEvent("message", { data: { type: "ready" }, origin: EAGLE_PAGE_ORIGIN }));
    });
  };
  const playing = async () => {
    await act(() => {
      window.dispatchEvent(
        new MessageEvent("message", { data: { type: "state", state: 1 }, origin: EAGLE_PAGE_ORIGIN }),
      );
    });
  };
  const posted = () => {
    const spy = vi.fn();
    const target = frame()?.contentWindow;
    if (target) {
      target.postMessage = spy;
    }
    return spy;
  };
  return { eagle, frame, host, playing, posted, ready, warm: async () => await act(() => warm?.()) };
};

test("the player is built shortly after launch, hidden, and opening only reveals it", async ({ onTestFinished }) => {
  const { eagle, frame, host, ready, warm, posted } = await setup(onTestFinished);
  expect(frame()).toBeNull();
  await warm();
  expect(frame()?.getAttribute("src")).toBe(EAGLE_PAGE_URL);
  expect(frame()?.getAttribute("allow")).toContain("autoplay");
  expect(host.querySelector("#eagle-mode")?.getAttribute("data-open")).toBe("false");
  const spy = posted();
  await ready();

  await act(() => eagle.bridge.open());
  expect(eagle.bridge.isOpen()).toBe(true);
  expect(host.querySelector("#eagle-mode")?.getAttribute("data-open")).toBe("true");
  expect(host.querySelector("[data-player-splash]")?.getAttribute("data-player-splash")).toBe("loading");
  expect(host.querySelector("[data-player-spinner]")).not.toBeNull();
  expect(spy).toHaveBeenLastCalledWith({ type: "show" }, EAGLE_PAGE_ORIGIN);

  const frameBefore = frame();
  await act(() => eagle.bridge.close());
  expect(host.querySelector("#eagle-mode")?.getAttribute("data-open")).toBe("false");
  expect(spy).toHaveBeenLastCalledWith({ type: "sleep" }, EAGLE_PAGE_ORIGIN);
  // The same frame stays for the next open: nothing is rebuilt.
  expect(frame()).toBe(frameBefore);
});

test("focus on the eagle icon starts the stream muted and leaving lets it go", async ({ onTestFinished }) => {
  const { eagle, ready, warm, posted } = await setup(onTestFinished);
  await warm();
  const spy = posted();
  await ready();
  await act(() => eagle.bridge.prime());
  expect(spy).toHaveBeenLastCalledWith({ type: "prime" }, EAGLE_PAGE_ORIGIN);
  await act(() => eagle.bridge.unprime());
  expect(spy).toHaveBeenLastCalledWith({ type: "unprime" }, EAGLE_PAGE_ORIGIN);
});

test("a command sent before the page is ready is delivered when it announces itself", async ({ onTestFinished }) => {
  const { eagle, ready, warm, posted } = await setup(onTestFinished);
  await warm();
  const spy = posted();
  await act(() => eagle.bridge.open());
  expect(spy).not.toHaveBeenCalled();
  await ready();
  expect(spy).toHaveBeenCalledExactlyOnceWith({ type: "show" }, EAGLE_PAGE_ORIGIN);
});

test("messages from other origins are ignored and the close button closes", async ({ onTestFinished }) => {
  const { eagle, host, warm, posted } = await setup(onTestFinished);
  await warm();
  const spy = posted();
  await act(() => eagle.bridge.open());
  await act(() => {
    window.dispatchEvent(new MessageEvent("message", { data: { type: "ready" }, origin: "https://evil.example" }));
  });
  expect(spy).not.toHaveBeenCalled();
  await act(() => {
    fireEvent.click(host.querySelector("[data-eagle-close]") as Element);
  });
  expect(eagle.bridge.isOpen()).toBe(false);
});

test("the eagle loading wheel stays until the helper reports playing, including after a muted prime", async ({
  onTestFinished,
}) => {
  vi.useFakeTimers();
  const { eagle, host, playing, ready, warm } = await setup(onTestFinished);
  await warm();
  await ready();
  await act(() => eagle.bridge.prime());
  await playing();
  await act(() => eagle.bridge.open());
  expect(host.querySelector("[data-player-splash]")).toBeNull();

  await act(() => eagle.bridge.close());
  await act(() => eagle.bridge.open());
  expect(host.querySelector("[data-player-splash]")?.getAttribute("data-player-splash")).toBe("loading");
  await playing();
  expect(host.querySelector("[data-player-splash]")?.getAttribute("data-player-splash")).toBe("fading");
  await act(() => {
    vi.advanceTimersByTime(PLAYER_SPLASH_FADE_MS);
  });
  expect(host.querySelector("[data-player-splash]")).toBeNull();
  vi.useRealTimers();
});
