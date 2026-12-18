import { fireEvent } from "@testing-library/preact";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { renderWithEnglish as render } from "../../../test/renderWithEnglish";

import { HeaderPinMark } from "./HeaderPinMark";
import { headerPinSources } from "./headerPinSources";

const mark = (id: string, sources: readonly string[] = [], letter = id.slice(0, 1)) => (
  <HeaderPinMark dadTubeId="__dadtube" fireplaceId="__fire" id={id} letter={letter} sources={sources} />
);

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const presentation = (artwork: readonly string[], appIcon = "") => ({ artwork, appIcon, title: "" });

test("header pin artwork prefers the tile image, then a package icon", () => {
  expect(
    headerPinSources(presentation(["/opt/share/webappservice/apps_icon/all/1/304x304.png"], "installed.png")),
  ).toEqual(["/opt/share/webappservice/apps_icon/all/1/304x304.png", "installed.png"]);
  expect(headerPinSources(presentation(["installed.png"], "installed.png"))).toEqual(["installed.png"]);
  expect(headerPinSources(presentation([], "local.png"))).toEqual(["local.png"]);
  expect(headerPinSources(undefined)).toEqual([]);
});

test("custom channels use their favicon instead of a glyph", () => {
  const { container } = render(mark("eagles"));
  const icon = container.querySelector("img");
  expect(icon?.getAttribute("src")).toBe("assets/channels/eagle-cam-favicon.png");
  expect(icon?.getAttribute("data-pin-favicon")).toBe("eagles");
  expect(container.querySelector("svg")).toBeNull();
});

test("DadTube and Fireplace use a rounded mark instead of the id's first character", () => {
  const dadTube = render(mark("__dadtube", [], "_"));
  expect(dadTube.container.querySelector("[data-pin-favicon='dadtube'] svg")).not.toBeNull();
  expect(dadTube.container.textContent).toBe("");
  dadTube.unmount();

  const fireplace = render(mark("__fire", [], "_"));
  expect(fireplace.container.querySelector("[data-pin-favicon='fireplace'] svg")).not.toBeNull();
  expect(fireplace.container.textContent).toBe("");
});

test("a streaming pin shows the crisp artwork and falls back to a letter when it is missing", () => {
  const loaded = render(mark("demo0", ["/youtube.png"], "Y"));
  const image = loaded.container.querySelector("img");
  expect(image?.getAttribute("src")).toBe("/youtube.png");
  expect(loaded.container.querySelector("[data-pin-fallback]")?.textContent).toBe("Y");
  fireEvent.load(image!);
  expect(image?.hidden).toBe(false);
  expect(loaded.container.querySelector("[data-pin-fallback]")).toBeNull();
  expect(vi.getTimerCount()).toBe(0);
  loaded.unmount();

  const missing = render(mark("demo1", [], "N"));
  expect(missing.container.querySelector("img")).toBeNull();
  expect(missing.container.querySelector("[data-pin-fallback]")?.textContent).toBe("N");
});
