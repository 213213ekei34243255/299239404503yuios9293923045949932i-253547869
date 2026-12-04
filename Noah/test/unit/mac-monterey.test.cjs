// Noah/test/unit/mac-monterey.test.cjs - the separate Intel build for macOS 12: its engine, its name, no update feed, no self-update, and the one-line installer picks it.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const read = (f) => fs.readFileSync(path.resolve(__dirname, "..", "..", "..", f), "utf8").replace(/\r\n/g, "\n");

test("the macOS 12 build is Intel only, on Electron 43, named apart, and publishes no update feed", () => {
  const wf = read(".github/workflows/release.yml");
  const job = wf.slice(wf.indexOf("- id: mac-x64-macos12"), wf.indexOf("runs-on: ${{ matrix.runner }}"));
  assert.match(job, /--x64 -c\.electronVersion=43\.\d+\.\d+\+wvcus -c\.mac\.minimumSystemVersion=12\.0\.0/);
  assert.ok(job.includes("-macOS12.${ext}"));
  assert.ok(!job.includes("latest-mac"), "other Macs must never be offered it");
  assert.match(read("main.cjs"), /const monterey = process\.platform === "darwin"[^\n]*< 45;\n\s*if \(monterey\) \{/);
});

test("a release without both normal Mac builds gets no update feed and is never marked latest", () => {
  const wf = read(".github/workflows/release.yml");
  assert.match(wf, /LATEST=--latest=false\n\s+if \[ -f artifacts\/latest-mac-mac-x64\.yml \] && \[ -f artifacts\/latest-mac-mac-arm64\.yml \]; then/);
  assert.match(wf, /--draft \$LATEST --title/);
});

test("the installer script chooses the macOS 12 file only there, and refuses what cannot run", () => {
  const sh = read("build/install-jonah-mac.command");
  assert.ok(sh.includes('SUFFIX="x64-macOS12"'));
  assert.ok(sh.includes('-lt 12 ]; then fail'));
  assert.ok(sh.includes("-${SUFFIX}\\.zip$"));
});
