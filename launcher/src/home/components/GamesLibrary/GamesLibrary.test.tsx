import { screen } from "@testing-library/preact";
import { expect, test } from "vitest";

import { renderWithEnglish } from "../../../test/renderWithEnglish";
import { createCardEnvironment } from "../../test/createCardEnvironment";

import { GamesLibrary } from "./GamesLibrary";

test("the Games library stacks 16:9 posters and focuses the selected card", () => {
  const env = createCardEnvironment("game:moonshot");
  renderWithEnglish(<GamesLibrary env={env} shown />);
  const posters = screen.getAllByRole("button");
  expect(posters.map((card) => card.getAttribute("data-game"))).toEqual([
    "wakebreak",
    "moonshot",
    "moon-aliens",
    "island-run",
    "rebound-king",
    "quest-of-the-full-send",
    "captain-black-feather",
    "willow-puppy-world",
  ]);
  expect(screen.getByRole("button", { name: "Moonshot" }).getAttribute("data-focused")).toBe("true");
  expect(screen.getByRole("button", { name: "Wakebreak" }).querySelector("img")?.getAttribute("src")).toBe(
    "assets/games/wakebreak.png",
  );
  expect(screen.getByRole("button", { name: "Island Run" }).querySelector("[data-coming-soon]")).toBeNull();
  const comingSoon = screen.getByRole("button", { name: "Quest of the Full Send, Coming Soon" });
  expect(comingSoon.querySelector("img")?.getAttribute("src")).toBe("assets/games/quest-of-the-full-send.png");
  expect(comingSoon.querySelector("[data-coming-soon]")?.textContent).toBe("COMING SOON");
  const captain = screen.getByRole("button", { name: "Adventures of Captain Black Feather" });
  expect(captain.querySelector("img")?.getAttribute("src")).toBe("assets/games/captain-black-feather.png");
  expect(captain.querySelector("[data-coming-soon]")).toBeNull();
  const willow = screen.getByRole("button", { name: "Willow's Puppy World" });
  expect(willow.querySelector("img")?.getAttribute("src")).toBe("assets/games/willow-puppy-world.png");
  expect(willow.querySelector("[data-coming-soon]")).toBeNull();
});
