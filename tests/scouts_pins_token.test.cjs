const assert = require("node:assert/strict");
const path = require("node:path");
const test = require("node:test");
const { pathToFileURL } = require("node:url");

const helper = import(pathToFileURL(path.join(__dirname, "..", "tools", "scouts-pins-token.js")).href);

test("the build reads the pins token from the environment before the local file", async () => {
  const { readScoutsPinsToken } = await helper;
  const file = () => JSON.stringify({ pinsToken: "from-file" });
  assert.equal(readScoutsPinsToken({ SCOUTS_PINS_TOKEN: " from-env " }, file), "from-env");
  assert.equal(readScoutsPinsToken({}, file), "from-file");
  assert.equal(
    readScoutsPinsToken({}, () => {
      throw new Error("missing");
    }),
    "",
  );
  assert.equal(
    readScoutsPinsToken({}, () => "{"),
    "",
  );
  assert.equal(
    readScoutsPinsToken({ SCOUTS_PINS_TOKEN: "x".repeat(250) }, () => "{}"),
    "x".repeat(200),
  );
});
