// widevine.cjs - protected video and music (Spotify, Apple Music, Prime Video, Disney+, JioHotstar ...).
//
// Jonah is built on castLabs' Electron for Content Security (ECS). ECS fetches Google's Widevine module through the browser's component updater, so Jonah does not ship
// the module itself. Stock Electron has no `components` object: there this does nothing and protected content simply does not play.
//
// A streaming service also checks that the app is VMP-signed (build/vmp-sign.cjs) and may still limit quality or refuse a browser it does not list. Jonah does not
// disguise itself to get past that.
"use strict";

/**
 * Asks ECS to install Widevine and waits for it, but never holds up the window for longer than `waitMs` and never throws: a computer that is offline still gets its browser.
 * -> "ready" | "pending" (still downloading, it finishes in the background) | "failed" | "unavailable" (not an ECS build)
 */
async function startWidevine(components, { log = () => {}, waitMs = 8000 } = {}) {
  if (!components || typeof components.whenReady !== "function") {
    log("this build has no Widevine support: protected video and music will not play");
    return "unavailable";
  }
  let timer;
  const ready = Promise.resolve()
    .then(() => components.whenReady())
    .then(() => { log("ready", JSON.stringify(components.status ? components.status() : {})); return "ready"; })
    .catch((e) => { log("could not be installed:", (e && e.message) || e); return "failed"; });
  const late = new Promise((resolve) => { timer = setTimeout(() => resolve("pending"), waitMs); });
  const result = await Promise.race([ready, late]);
  clearTimeout(timer);
  if (result === "pending") log("still installing; it carries on in the background (reload a streaming page after a minute)");
  return result;
}

module.exports = { startWidevine };
