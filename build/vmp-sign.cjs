// build/vmp-sign.cjs - electron-builder "afterPack" step: VMP-signs the Mac app with castLabs' free EVS service, which streaming services check before they play protected content.
//
// On macOS this must happen BEFORE Apple code signing (afterPack runs before it). It needs the account in EVS_ACCOUNT_NAME / EVS_PASSWD and the client
// (python3 -m pip install castlabs-evs). Without an account the build still succeeds, with a loud warning: DRM then only has castLabs' development signature,
// and services such as Netflix, Disney+ or Prime Video are likely to refuse playback. With an account, a failed signature FAILS the build.
"use strict";
const { execFileSync } = require("child_process");

function plan(context, env) {
  if (context.electronPlatformName !== "darwin") return { sign: false, why: "not a Mac build" };
  if (!env.EVS_ACCOUNT_NAME || !env.EVS_PASSWD) return { sign: false, why: "no EVS account (EVS_ACCOUNT_NAME / EVS_PASSWD)" };
  return {
    sign: true,
    steps: [
      ["-m", "castlabs_evs.account", "reauth"],
      ["-m", "castlabs_evs.vmp", "sign-pkg", context.appOutDir],
      ["-m", "castlabs_evs.vmp", "verify-pkg", context.appOutDir],
    ],
  };
}

async function afterPack(context, { env = process.env, run = execFileSync, log = console.log } = {}) {
  const p = plan(context, env);
  if (!p.sign) {
    if (context.electronPlatformName === "darwin") log(`  ! NOT VMP-SIGNED: ${p.why}. Protected video from some services will not play in this build.`);
    return false;
  }
  for (const args of p.steps) run(env.EVS_PYTHON || "python3", args, { stdio: "inherit", env: { ...env, EVS_NO_ASK: "1" } });
  log("  VMP-signed for protected content");
  return true;
}

module.exports = afterPack;
module.exports.default = afterPack;
module.exports.plan = plan;
