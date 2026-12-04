// Noah/test/unit/drm-adblock.test.cjs - protected content (Widevine) and the YouTube ad blocker.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const ROOT = path.resolve(__dirname, "..", "..", "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const { startWidevine } = require("../../../widevine.cjs");
const vmp = require("../../../build/vmp-sign.cjs");
const { youtubeAdfree, isYouTubeHost } = require("../../../yt-adfree.cjs");
const pkg = JSON.parse(read("package.json"));

test("Widevine start-up: stock Electron is reported, a ready or failing install never throws, a slow one never holds the window", async () => {
  assert.equal(await startWidevine(undefined), "unavailable");
  assert.equal(await startWidevine({ whenReady: async () => [], status: () => ({}) }), "ready");
  assert.equal(await startWidevine({ whenReady: async () => { throw new Error("offline"); } }), "failed");
  assert.equal(await startWidevine({ whenReady: () => new Promise(() => {}) }, { waitMs: 20 }), "pending");
});

test("the app is built on castLabs' Electron, starts Widevine before its window, and lets pages ask for protected playback", () => {
  assert.match(pkg.devDependencies.electron, /castlabs\/electron-releases#v45\.\d+\.\d+\+wvcus$/);
  assert.equal(pkg.build.electronDownload.mirror, "https://github.com/castlabs/electron-releases/releases/download/v");
  assert.equal(pkg.build.afterPack, "build/vmp-sign.cjs");
  const main = read("main.cjs");
  assert.ok(main.indexOf("await startWidevine(") > 0 && main.indexOf("await startWidevine(") < main.indexOf("await createWindow()"));
  assert.match(main, /ALLOWED_PERMISSIONS = new Set\(\[[\s\S]*?"mediaKeySystem"/);
  assert.match(read("Rexy/bridge.cjs"), /DISPLAY_ONLY_PERMISSIONS = new Set\(\[[^\]]*"mediaKeySystem"/);
  assert.match(read("build/entitlements.mac.plist"), /disable-library-validation/);
});

test("VMP signing: only Macs, only with an account; it signs then verifies, and a failure fails the build", async () => {
  const mac = { electronPlatformName: "darwin", appOutDir: "/out/mac" };
  const env = { EVS_ACCOUNT_NAME: "a", EVS_PASSWD: "b" };
  const calls = [];
  const quiet = () => {};
  assert.equal(await vmp(mac, { env: {}, run: () => assert.fail("must not run"), log: quiet }), false);
  assert.equal(await vmp({ electronPlatformName: "win32", appOutDir: "x" }, { env, run: () => assert.fail("must not run"), log: quiet }), false);
  assert.equal(await vmp(mac, { env, run: (_cmd, args) => calls.push(args.slice(1, 3).join(" ")), log: quiet }), true);
  assert.deepEqual(calls, ["castlabs_evs.account reauth", "castlabs_evs.vmp sign-pkg", "castlabs_evs.vmp verify-pkg"]);
  await assert.rejects(vmp(mac, { env, run: () => { throw new Error("denied"); }, log: quiet }), /denied/);
});

test("release.yml gives the Mac builds the EVS client and the account from repository secrets", () => {
  const wf = read(".github/workflows/release.yml");
  assert.match(wf, /castlabs-evs/);
  assert.match(wf, /EVS_ACCOUNT_NAME: \$\{\{ secrets\.EVS_ACCOUNT_NAME \}\}/);
  assert.match(wf, /EVS_PASSWD: \$\{\{ secrets\.EVS_PASSWD \}\}/);
});

test("YouTube hosts only", () => {
  for (const h of ["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "www.youtube-nocookie.com"]) assert.ok(isYouTubeHost(h), h);
  for (const h of ["youtube.com.evil.example", "notyoutube.com", "netflix.com", "", undefined]) assert.ok(!isYouTubeHost(h), String(h));
});

test("the YouTube blocker removes the ad schedule from the page's first data, from JSON.parse and from Response.json, and nothing else", async () => {
  const sandbox = { Response: class { constructor(t) { this.t = t; } json() { return Promise.resolve(JSON.parse(this.t)); } } };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(`(${youtubeAdfree.toString()})()`, sandbox);
  const answer = JSON.stringify({ adPlacements: [1], playerAds: [2], adSlots: [3], videoDetails: { title: "t" } });
  assert.equal(vm.runInContext(`window.ytInitialPlayerResponse = ${answer}; JSON.stringify(window.ytInitialPlayerResponse)`, sandbox), '{"videoDetails":{"title":"t"}}');
  assert.equal(vm.runInContext(`JSON.stringify(JSON.parse(${JSON.stringify(answer)}))`, sandbox), '{"videoDetails":{"title":"t"}}');
  assert.equal(vm.runInContext(`JSON.stringify(JSON.parse('{"playerResponse":{"adSlots":[1],"x":1}}'))`, sandbox), '{"playerResponse":{"x":1}}');
  assert.equal(vm.runInContext(`JSON.stringify(JSON.parse('{"items":[1,2],"ads":true}'))`, sandbox), '{"items":[1,2],"ads":true}');
  const viaFetch = await vm.runInContext(`new Response(${JSON.stringify(answer)}).json()`, sandbox);
  assert.equal(JSON.stringify(viaFetch), '{"videoDetails":{"title":"t"}}');
});
