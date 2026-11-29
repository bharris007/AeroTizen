import seedDocument from "../../../relay/calendar/data/scouts-seed.json";

import { normalizePins, normalizeProgress } from "./normalize";

const progress = normalizeProgress(seedDocument.progress);
const pins = normalizePins(seedDocument.pins);
if (!progress || !pins) {
  throw new Error("Scouts seed data is invalid.");
}

export const SCOUTS_SEED_PINS = pins;
export const SCOUTS_SEED_PROGRESS = progress;
