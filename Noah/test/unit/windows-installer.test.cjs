// Noah/test/unit/windows-installer.test.cjs - Windows ships as ONE full installer (the whole app inside), never as the small web installer, and the release workflow publishes exactly the files the in-app updater needs.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const yaml = (() => { try { return require("js-yaml"); } catch (_) { return null; } })();
const ROOT = path.resolve(__dirname, "..", "..", "..");
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
const wf = fs.readFileSync(path.join(ROOT, ".github", "workflows", "release.yml"), "utf8");

test("package.json builds the full NSIS installer: no web installer target or settings are left", () => {
  assert.deepEqual(pkg.build.win.target, ["nsis"]);
  assert.equal("nsisWeb" in pkg.build, false);
  assert.equal(pkg.build.win.artifactName, "${productName}-Setup-${version}.${ext}", "Jonah-Setup-<version>.exe");
  assert.equal(pkg.build.nsis.oneClick, false, "the assisted installer (choose the folder) is unchanged");
  assert.equal(pkg.build.publish.repo, "jonah-releases", "the in-app updater still reads the public releases repository");
});

// The owner turned the Windows build OFF in the workflow (2026-12-03): they supply the Windows installer themselves.
test("the release workflow builds no Windows installer", () => {
  assert.doesNotMatch(wf, /nsis-web|Web-Setup|nsis[.]7z|electron-builder --win|runner: windows-latest/);
  if (!yaml) return;
  const ids = yaml.load(wf).jobs.build.strategy.matrix.include.map((m) => m.id);
  assert.deepEqual(ids, ["mac-x64", "mac-arm64"]);
});

test("the release notes are for macOS and do not promise a Windows installer", () => {
  assert.equal(wf.includes("**Windows** - download"), false);
  assert.ok(wf.includes("**macOS** - download"));
});

test("every build prints a signing report and a failing report never fails the build", () => {
  const i = wf.indexOf("- name: Signing report");
  assert.ok(i > 0, "the step exists");
  const step = wf.slice(i, wf.indexOf("- name:", i + 10));
  assert.match(step, /continue-on-error: true/);
  assert.match(step, /Get-AuthenticodeSignature/);
  assert.match(step, /codesign -dv/);
});
