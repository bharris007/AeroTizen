import { act, fireEvent } from "@testing-library/preact";
import { expect, test, vi } from "vitest";

import type { MessageKey } from "../shared/i18n/catalogues";

import { mountTrailer } from "./mountTrailer";
import { TRAILER_PAGE_ORIGIN, trailerPageUrl } from "./trailerUrl";

const translate = (key: MessageKey) => key;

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
  const posted = () => {
    const spy = vi.fn();
    const target = frame()?.contentWindow;
    if (target) {
      target.postMessage = spy;
    }
    return spy;
  };
  return { frame, host, posted, ready, trailer };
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
