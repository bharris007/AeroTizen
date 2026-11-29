export const PINS_TOKEN_LIMIT = 200;

const trimmed = (value) => (typeof value === "string" ? value.trim().slice(0, PINS_TOKEN_LIMIT) : "");

// The environment variable wins over the gitignored file. A missing file leaves the token empty.
export const readScoutsPinsToken = (env, readFile) => {
  const fromEnv = trimmed(env.SCOUTS_PINS_TOKEN);
  if (fromEnv) {
    return fromEnv;
  }
  let text = "";
  try {
    text = readFile();
  } catch {
    return "";
  }
  try {
    const parsed = JSON.parse(text);
    if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed) && "pinsToken" in parsed) {
      return trimmed(parsed.pinsToken);
    }
  } catch {
    return "";
  }
  return "";
};
