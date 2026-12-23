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
  ]);
  expect(screen.getByRole("button", { name: "Moonshot" }).getAttribute("data-focused")).toBe("true");
  expect(screen.getByRole("button", { name: "Wakebreak" }).querySelector("img")?.getAttribute("src")).toBe(
    "assets/games/wakebreak.png",
  );
});
