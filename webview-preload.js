// Preload script injected into every page loaded inside the <webview>
// (i.e. every site the user actually browses to, as opposed to the app
// shell in index.html). Kept intentionally minimal — camera/microphone
// and notification permissions are handled at the session level in
// main.cjs (see attachSessionPolicies), not here, so they work
// identically for every site without needing per-page JS.
// Tell the main process when the USER clicks / scrolls / touches the page, so the Noah agent can pause and let them take
// over (Noah's own injected input is recognised there by timing). `isTrusted` keeps page scripts from faking it, and
// the channel can only ever pause the agent. Throttled; carries no page data.
try {
    const { ipcRenderer } = require("electron");
    let lastSent = 0;
    for (const type of ["mousedown", "wheel", "touchstart"]) {
        window.addEventListener(
            type,
            (e) => {
                const t = Date.now();
                if (!e.isTrusted || t - lastSent < 80) return;
                lastSent = t;
                ipcRenderer.send("noah:page-input", { type, t });
            },
            { capture: true, passive: true }
        );
    }
} catch (e) {
    // no ipcRenderer in this context: takeover by click/scroll simply is not reported
}

// YouTube ads (see yt-adfree.cjs, which holds the same function and is what the tests check). Runs in the page's own world before YouTube's scripts, only while ad blocking is on.
try {
    const { ipcRenderer, contextBridge } = require("electron");
    if (/(^|\.)(youtube\.com|youtube-nocookie\.com)$/i.test(location.hostname) && ipcRenderer.sendSync("adblock:enabled") === true) {
        contextBridge.executeInMainWorld({ func: function youtubeAdfree() {
          "use strict";
          if (window.__jonahYtAdfree) return;
          window.__jonahYtAdfree = true;
        
          const AD_KEYS = ["adPlacements", "playerAds", "adSlots", "adBreakHeartbeatParams"];
          // remove the ad fields from a player answer (also when it is wrapped: {playerResponse: {...}} on page navigation)
          function prune(o) {
            if (!o || typeof o !== "object") return o;
            try {
              for (const k of AD_KEYS) if (k in o) delete o[k];
              if (o.playerResponse && typeof o.playerResponse === "object") prune(o.playerResponse);
              if (Array.isArray(o)) for (const x of o) if (x && typeof x === "object" && x.playerResponse) prune(x.playerResponse);
            } catch (_) {}
            return o;
          }
          const hasAds = (o) => !!o && typeof o === "object" && (AD_KEYS.some((k) => k in o) || (!!o.playerResponse && typeof o.playerResponse === "object"));
        
          // 1) the first video's data is written by an inline <script>: "var ytInitialPlayerResponse = {...}"
          let initial;
          try {
            Object.defineProperty(window, "ytInitialPlayerResponse", {
              configurable: true,
              get() { return initial; },
              set(v) { initial = prune(v); },
            });
          } catch (_) {}
        
          // 2) every later video (clicking around YouTube) arrives as JSON from /youtubei/v1/player or /next and is parsed with JSON.parse
          const parse = JSON.parse;
          JSON.parse = function () {
            const r = parse.apply(this, arguments);
            return hasAds(r) ? prune(r) : r;
          };
          // 3) ...or with Response.json()
          const json = Response.prototype.json;
          Response.prototype.json = function () {
            return json.apply(this, arguments).then((r) => (hasAds(r) ? prune(r) : r));
          };
        } });
    }
} catch (e) {
    // not YouTube, or this engine cannot run it before the page: the page loads as it is
}

// Jonah Shield's own page (shield.html) asks for its verdict; the main process answers only that page.
try {
    const { ipcRenderer, contextBridge } = require("electron");
    if (location.protocol === "file:" && /\/shield\.html$/.test(location.pathname)) {
        contextBridge.exposeInMainWorld("jonahShield", {
            check: (url) => ipcRenderer.invoke("shield:check", String(url)),
            bypass: (url) => ipcRenderer.invoke("shield:bypass", String(url)),
        });
    }
} catch (e) {
    // not Jonah's page
}

try {
    Object.defineProperty(navigator, "webdriver", {
        get: () => false,
    });
} catch (e) {
    // ignore — some pages may already have a non-configurable descriptor
}

// Theme colour: Jonah's OWN home page (a file: page called home.html) says which colour the user picked, and the browser around it - its toolbar and the
// assistant panel - follows. Nothing else is allowed to do this: a website's script cannot recolour the browser. Only a six-digit hex colour is passed on.
try {
    const { ipcRenderer } = require("electron");
    window.addEventListener("jonah-theme", (e) => {
        if (location.protocol !== "file:" || !/\/home\.html$/.test(location.pathname)) return;
        const hex = String((e && e.detail) || "");
        if (/^#[0-9a-fA-F]{6}$/.test(hex)) ipcRenderer.sendToHost("jonah-theme", hex);
    });
} catch (e) {
    // no ipcRenderer in this context: the colour still applies to the page itself, just not to the browser around it
}

// Home page dock: Jonah's OWN home.html asks the browser window to open one of its hubs. Only these three names are ever passed on.
try {
    const { ipcRenderer } = require("electron");
    window.addEventListener("jonah-open-hub", (e) => {
        if (location.protocol !== "file:" || !/\/home\.html$/.test(location.pathname)) return;
        const name = String((e && e.detail) || "");
        if (name === "game" || name === "creator" || name === "aesthetic") ipcRenderer.sendToHost("jonah-open-hub", name);
    });
} catch (e) {
    // no ipcRenderer in this context: the dock simply cannot open a hub
}
