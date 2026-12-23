import { act, fireEvent } from "@testing-library/preact";
import { afterEach, expect, test, vi } from "vitest";

import type { MessageKey } from "../shared/i18n/catalogues";
import { PLAYER_SPLASH_FADE_MS } from "../shared/player/createPlayerSplash";

import { mountTrailer } from "./mountTrailer";
import { TRAILER_PAGE_ORIGIN, trailerPageUrl } from "./trailerUrl";

const translate = (key: MessageKey) => key;

afterEach(() => {
  vi.useRealTimers();
});

const setup = async (onTestFinished: (fn: () => void) => void) => {
  const host = document.createElement("div");
  document.body.append(host);
  let mounted: ReturnType<typeof mountTrailer> | undefined;
  await act(() => {
    mounted = mountTrailer(host, translate);
  });
  const trailer = mounted as ReturnType<typeof mountTrailer>;
  onTestFinished(() => {
    trailer.dispose();
    host.remove();
  });
  const frame = () => host.querySelector<HTMLIFrameElement>("[data-trailer-frame]");
  const ready = async () => {
    await act(() => {
      window.dispatchEvent(new MessageEvent("message", { data: { type: "ready" }, origin: TRAILER_PAGE_ORIGIN }));
    });
  };
  const playing = async () => {
    await act(() => {
      window.dispatchEvent(
        new MessageEvent("message", { data: { type: "state", state: 1 }, origin: TRAILER_PAGE_ORIGIN }),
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
  return { frame, host, playing, posted, ready, trailer };
};

test("opening a trailer loads the DadTube helper and asks it to play with sound", async ({ onTestFinished }) => {
  const { frame, host, posted, ready, trailer } = await setup(onTestFinished);
  expect(frame()).toBeNull();
  await act(() => trailer.bridge.open("tzX2x-EAsEE"));
  expect(frame()?.getAttribute("src")).toBe(trailerPageUrl("tzX2x-EAsEE"));
  expect(frame()?.getAttribute("allow")).toContain("autoplay");
  expect(frame()?.getAttribute("referrerPolicy")).toBe("strict-origin-when-cross-origin");
  expect(frame()?.tabIndex).toBe(-1);
  expect(host.querySelector("#trailer-mode")?.getAttribute("data-open")).toBe("true");
  expect(host.querySelector("[data-player-poster]")?.getAttribute("src")).toBe("assets/games/wakebreak.png");
  expect(host.querySelector("[data-player-splash]")?.getAttribute("data-player-splash")).toBe("loading");
  expect(host.querySelector("[data-player-spinner]")).not.toBeNull();
  const spy = posted();
  await ready();
  expect(spy).toHaveBeenCalledExactlyOnceWith({ type: "show" }, TRAILER_PAGE_ORIGIN);

  await act(() => trailer.bridge.close());
  expect(host.querySelector("#trailer-mode")).toBeNull();
  expect(trailer.bridge.isOpen()).toBe(false);
});

test("a show command sent before the helper is ready is delivered when it announces itself", async ({
  onTestFinished,
}) => {
  const { posted, ready, trailer } = await setup(onTestFinished);
  await act(() => trailer.bridge.open("PdT2prbcgBg"));
  const spy = posted();
  expect(spy).not.toHaveBeenCalled();
  await ready();
  expect(spy).toHaveBeenCalledExactlyOnceWith({ type: "show" }, TRAILER_PAGE_ORIGIN);
});

test("messages from other origins are ignored and the close button closes", async ({ onTestFinished }) => {
  const { host, posted, trailer } = await setup(onTestFinished);
  await act(() => trailer.bridge.open("tzX2x-EAsEE"));
  const spy = posted();
  await act(() => {
    window.dispatchEvent(new MessageEvent("message", { data: { type: "ready" }, origin: "https://evil.example" }));
  });
  expect(spy).not.toHaveBeenCalled();
  await act(() => {
    fireEvent.click(host.querySelector("[data-trailer-close]") as Element);
  });
  expect(trailer.bridge.isOpen()).toBe(false);
});

test("the poster splash stays until the helper reports playing, and close still works during loading", async ({
  onTestFinished,
}) => {
  vi.useFakeTimers();
  const { host, playing, trailer } = await setup(onTestFinished);
  await act(() => trailer.bridge.open("tzX2x-EAsEE"));
  expect(host.querySelector("[data-player-splash]")?.getAttribute("data-player-splash")).toBe("loading");
  await act(() => {
    window.dispatchEvent(
      new MessageEvent("message", { data: { type: "state", state: 1 }, origin: "https://evil.example" }),
    );
  });
  expect(host.querySelector("[data-player-splash]")?.getAttribute("data-player-splash")).toBe("loading");
  await playing();
  expect(host.querySelector("[data-player-splash]")?.getAttribute("data-player-splash")).toBe("fading");
  await act(() => {
    vi.advanceTimersByTime(PLAYER_SPLASH_FADE_MS);
  });
  expect(host.querySelector("[data-player-splash]")).toBeNull();

  await act(() => trailer.bridge.close());
  await act(() => trailer.bridge.open("PdT2prbcgBg"));
  expect(host.querySelector("[data-player-poster]")?.getAttribute("src")).toBe("assets/games/moonshot.png");
  await act(() => trailer.bridge.close());
  expect(host.querySelector("#trailer-mode")).toBeNull();
  vi.useRealTimers();
});
