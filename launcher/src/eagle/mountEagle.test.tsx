import { act, fireEvent } from "@testing-library/preact";
import { expect, test } from "vitest";

import type { MessageKey } from "../shared/i18n/catalogues";

import { mountEagle } from "./mountEagle";

const translate = (key: MessageKey) => key;

test("the eagle cam embeds the live stream full screen and closes from the bridge or the button", async ({
  onTestFinished,
}) => {
  const host = document.createElement("div");
  document.body.append(host);
  let mounted: ReturnType<typeof mountEagle> | undefined;
  await act(() => {
    mounted = mountEagle(host, translate);
  });
  const eagle = mounted as ReturnType<typeof mountEagle>;
  onTestFinished(() => {
    eagle.dispose();
    host.remove();
  });
  expect(host.querySelector("#eagle-mode")).toBeNull();

  await act(() => eagle.bridge.open());
  expect(eagle.bridge.isOpen()).toBe(true);
  const frame = host.querySelector<HTMLIFrameElement>("[data-eagle-frame]");
  expect(frame?.getAttribute("src")).toBe("https://www.youtube.com/embed/B4-L2nfGcuE?autoplay=1&rel=0&playsinline=1");
  expect(frame?.getAttribute("allow")).toContain("autoplay");

  await act(() => eagle.bridge.close());
  expect(host.querySelector("#eagle-mode")).toBeNull();

  await act(() => eagle.bridge.open());
  await act(() => {
    fireEvent.click(host.querySelector("[data-eagle-close]") as Element);
  });
  expect(eagle.bridge.isOpen()).toBe(false);
  expect(host.querySelector("#eagle-mode")).toBeNull();
});
