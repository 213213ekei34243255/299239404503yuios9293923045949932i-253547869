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

test("the Santa hat sits on the logo, shows in the season or with the theme on, and the panel gets a Christmas button", () => {
  const home = read("home.html");
  assert.match(home, /<div class="jx-logo"><img[\s\S]*?class="wc-logo"><svg class="jx-hat"/);
  assert.match(read("css/jonah-xmas.css"), /html\.jx-season \.jx-hat,html\.xmas \.jx-hat\{display:block/);
  const js = read("js/jonah-xmas.js");
  assert.match(js, /m === 11\) \|\| \(m === 0 && d <= 6\)/, "1 December to 6 January");
  assert.match(js, /jxXmasBtn/);
  for (const id of ["themePanel", "themeGrid", "sky-bg"]) assert.ok(home.includes(`id="${id}"`), "the page has #" + id);
});

test("the release workflow builds no Windows installer and still builds both kinds of Mac", () => {
  const wf = read(".github/workflows/release.yml");
  assert.doesNotMatch(wf, /- id: windows|runner: windows-latest|electron-builder --win/);
  assert.match(wf, /npx electron-builder --mac dmg zip --x64 --publish never/);
  assert.match(wf, /npx electron-builder --mac dmg zip --arm64 --publish never/);
});
