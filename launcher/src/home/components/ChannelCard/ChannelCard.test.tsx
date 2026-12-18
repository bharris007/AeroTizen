import { screen } from "@testing-library/preact";
import { expect, test } from "vitest";

import { renderWithEnglish as render } from "../../../test/renderWithEnglish";
import { createCardEnvironment } from "../../test/createCardEnvironment";

import { ChannelCard } from "./ChannelCard";

test("a custom channel fills its tile with artwork and keeps the label and pin badge", () => {
  const env = createCardEnvironment("channel:eagles");
  render(<ChannelCard env={env} id="eagles" registered headerPinned homePinned={false} />);
  const card = screen.getByRole("button", { name: "Eagle Cam" });
  const art = card.querySelector("img");
  expect(art?.getAttribute("src")).toBe("assets/channels/eagle-cam.png");
  expect(art?.getAttribute("data-channel-art")).toBe("eagles");
  expect(card.querySelectorAll("svg").length).toBe(1);
  expect(card.querySelector("[data-pin-badge]")).not.toBeNull();
  expect(card.querySelector("[data-home-badge]")).toBeNull();
  expect(card.textContent).toContain("Eagle Cam");
});

test("Track channels use their own artwork", () => {
  const env = createCardEnvironment("channel:christmas");
  render(<ChannelCard env={env} id="christmas" registered headerPinned={false} homePinned />);
  const card = screen.getByRole("button", { name: "Christmas Countdown" });
  expect(card.querySelector("img")?.getAttribute("src")).toBe("assets/channels/christmas.png");
  expect(card.querySelector("[data-home-badge]")).not.toBeNull();
  expect(card.querySelector("[data-pin-badge]")).toBeNull();
});
