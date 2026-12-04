// Noah/test/unit/xmas-theme.test.cjs - the Christmas look of the home page: the files are there, the page loads them, the hat is on the logo.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const ROOT = path.resolve(__dirname, "..", "..", "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");

test("the home page loads the Christmas theme after the theme colour code, and only the home page", () => {
  const home = read("home.html");
  for (const f of ["css/jonah-xmas.css", "js/jonah-xmas-scene.js", "js/jonah-xmas.js"]) {
    assert.ok(fs.existsSync(path.join(ROOT, f)), f + " exists");
    assert.ok(home.includes(f), "home.html loads " + f);
    assert.ok(!read("index.html").includes(f), "the browser's own window does not load " + f);
  }
  assert.ok(home.indexOf("theme-core.js") < home.indexOf("js/jonah-xmas.js"), "needs JonahTheme first");
  assert.ok(home.indexOf("js/jonah-xmas-scene.js") < home.indexOf("js/jonah-xmas.js"), "the pictures come before the loader");
});

test("the season is 2 December to 3 January, every year", () => {
  const body = read("js/jonah-xmas.js").match(/const inSeason = (\(when = new Date\(\)\) => \{[^\n]*\});\n/)[1];
  const inSeason = new Function("return " + body)();
  for (const d of ["2026-12-02", "2026-12-25", "2026-12-31", "2027-01-01", "2027-01-03", "2027-12-02", "2028-01-03"]) assert.equal(inSeason(new Date(d + "T12:00:00")), true, d);
  for (const d of ["2026-12-01", "2027-01-04", "2027-02-01", "2027-07-15", "2027-11-30", "2027-12-01"]) assert.equal(inSeason(new Date(d + "T12:00:00")), false, d);
  assert.equal(inSeason(new Date(2027, 0, 3, 23, 59, 59)), true, "the last minute of 3 January");
  assert.equal(inSeason(new Date(2027, 0, 4, 0, 0, 0)), false, "midnight after it");
});

test("the Santa hat sits on the logo, shows in the season or with the theme on, and the panel gets a Christmas button", () => {
  const home = read("home.html");
  assert.match(home, /<div class="jx-logo"><img[\s\S]*?class="wc-logo"><svg class="jx-hat"/);
  assert.match(read("css/jonah-xmas.css"), /html\.jx-season \.jx-hat,html\.xmas \.jx-hat\{display:block/);
  const js = read("js/jonah-xmas.js");
  assert.match(js, /row\.style\.display = season \? "" : "none"/, "the button leaves the panel outside the season");
  assert.match(js, /jxXmasBtn/);
  for (const id of ["themePanel", "themeGrid", "sky-bg"]) assert.ok(home.includes(`id="${id}"`), "the page has #" + id);
});

test("the release workflow builds no Windows installer and still builds both kinds of Mac", () => {
  const wf = read(".github/workflows/release.yml");
  assert.doesNotMatch(wf, /- id: windows|runner: windows-latest|electron-builder --win/);
  assert.match(wf, /npx electron-builder --mac dmg zip --x64 --publish never/);
  assert.match(wf, /npx electron-builder --mac dmg zip --arm64 --publish never/);
});
