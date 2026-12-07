import type { TimeFormat } from "../../contracts/preferences";
import type { Translate } from "../../shared/i18n/createTranslations";
import { zonedDate } from "../../shared/time/zonedDate";

const DAY_KEYS = [
  "family.day0",
  "family.day1",
  "family.day2",
  "family.day3",
  "family.day4",
  "family.day5",
  "family.day6",
] as const;

// "Updated Sun 3:10 PM" for a forecast that is more than about 3 hours old; "" when it is fresh.
export const formatUpdated = (
  stale: boolean | undefined,
  updatedAt: number | null | undefined,
  timeZone: string,
  format: TimeFormat,
  t: Translate,
) => {
  if (!stale || !updatedAt) {
    return "";
  }
  const d = zonedDate(updatedAt, timeZone);
  const minute = d.getMinutes() < 10 ? "0" + d.getMinutes() : String(d.getMinutes());
  const hour = d.getHours();
  const clock =
    format === "24"
      ? (hour < 10 ? "0" + hour : String(hour)) + ":" + minute
      : (hour % 12 || 12) + ":" + minute + (hour < 12 ? " AM" : " PM");
  return t("family.updated", { time: t(DAY_KEYS[d.getDay()] ?? "family.day0") + " " + clock });
};
