import { expect, test } from "vitest";

import { normalizePins, normalizeProgress } from "./normalize";

test("page text percents and statuses become the canonical progress shape", () => {
  const progress = normalizeProgress({
    youth: [
      {
        firstName: "Huck",
        ranks: [
          {
            adventures: [
              {
                adventureId: 151,
                adventureName: "Bobcat (AOL)",
                isRequired: true,
                percentCompleted: "88%",
                requirements: [
                  {
                    isCompleted: true,
                    requirementName: "Recite the Scout Oath.",
                    requirementNumber: 1,
                    status: "approved",
                  },
                ],
                status: "in progress",
              },
              {
                adventureId: "aol-archery",
                adventureName: "Archery",
                requirements: [{ placeholder: true, requirementName: "", status: "not started" }],
                requirementsHidden: true,
              },
            ],
            percentCompleted: 25,
            rankName: "Arrow of Light",
            status: "Started",
          },
        ],
        youthId: 14440047,
      },
    ],
  });
  expect(progress?.youth[0].youthId).toBe("14440047");
  expect(progress?.youth[0].ranks[0].percentCompleted).toBe(0.25);
  const bobcat = progress?.youth[0].ranks[0].adventures[0];
  expect(bobcat).toMatchObject({ adventureId: "151", percentCompleted: 0.88, status: "Started" });
  expect(bobcat?.requirements?.[0].status).toBe("Approved");
  expect(progress?.youth[0].ranks[0].adventures[1].requirementsHidden).toBe(true);
  expect(normalizeProgress({ youth: [] })).toBeNull();
  expect(normalizePins({ youth: [{ adventureIds: ["151", "151", "bad id"], youthId: "14440047" }] })?.youth).toEqual([
    { adventureIds: ["151"], youthId: "14440047" },
  ]);
  const many = Array.from({ length: 41 }, (_, index) => "pin" + String(index + 1));
  expect(normalizePins({ youth: [{ adventureIds: many, youthId: "14440047" }] })?.youth[0].adventureIds).toEqual(many);
});
