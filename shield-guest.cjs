// shield-guest.cjs - Jonah Shield in the browser's tabs (the Electron side of the Chromium build's jonah-shield.js).
//   * sites: an address that LOOKS risky is held on Jonah's checking page before it opens; other new sites are checked right after they load
//     and replaced by Jonah's block page if found dangerous, or get a warning bar if Noah AI is not sure.
//   * downloads: program files from sites Jonah does not already trust wait until the site is cleared; a dangerous one is cancelled.
// In private windows nothing about the page is sent anywhere: only Jonah's own address rules apply there.
"use strict";
const path = require("path");
const { pathToFileURL } = require("url");
const { hostOf, httpUrl } = require("./shield.cjs");

const ISOLATED_WORLD = 1207; // Jonah's own world in the page: page scripts cannot see or change what runs here

// runs in the page (isolated world): what the page says, for the check
function readPageInPage() {
  const text = (document.body ? document.body.innerText : "").replace(/\s+/g, " ").slice(0, 1500);
  const signals = [];
  if (document.querySelector('input[type="password"]')) signals.push("the page asks for a password");
  if (document.querySelector('input[autocomplete^="cc-"], input[name*="card" i], input[name*="cvv" i]')) signals.push("the page asks for card details");
  if (/(virus|infected|trojan|your (pc|computer|device) (is|has been)|call (microsoft|support)|toll.?free|renew (your )?(subscription|antivirus))/i.test(text)) signals.push("the page shows virus or renewal alarms");
  if (/(click allow|press allow|allow notifications to)/i.test(text)) signals.push("the page pushes the visitor to allow notifications");
  return { title: document.title.slice(0, 160), text, signals };
}
// runs in the page (isolated world): the "be careful" bar
function warnInPage(reason) {
  if (document.getElementById("jonah-shield-warn")) return;
  const host = document.createElement("div"); host.id = "jonah-shield-warn";
  host.style.cssText = "all:initial;position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:2147483000";
  const sh = host.attachShadow({ mode: "closed" });
  const style = document.createElement("style");
  style.textContent = ".c{font:14px/1.4 -apple-system,'Segoe UI',system-ui,sans-serif;color:#fff;background:#2a1d05;border:1px solid #f5a524;border-radius:14px;padding:12px 16px;display:flex;gap:14px;align-items:flex-start;max-width:520px;box-shadow:0 12px 40px rgba(0,0,0,.45)}b{display:block;margin-bottom:2px}button{all:unset;cursor:pointer;color:#f5c46b;font-weight:600;white-space:nowrap}";
  const card = document.createElement("div"); card.className = "c"; card.setAttribute("role", "alert");
  const words = document.createElement("div"), title = document.createElement("b"), why = document.createElement("span"), close = document.createElement("button");
  title.textContent = "Jonah Shield: be careful on this site"; why.textContent = reason; close.textContent = "Dismiss";
  close.onclick = () => host.remove();
  words.append(title, why); card.append(words, close); sh.append(style, card);
  document.documentElement.appendChild(host);
}

function createShieldGuest({ shield, appDir, dialog = null, getWindow = () => null, log = () => {}, readFirst = readBeforeOpening }) {
  const pageUrl = pathToFileURL(path.join(appDir, "shield.html")).href;
  const shieldPage = (mode, url, v) => `${pageUrl}?mode=${mode}&url=${encodeURIComponent(url)}` +
    (v ? `&v=${encodeURIComponent(JSON.stringify({ verdict: v.verdict, category: v.category, reason: v.reason, source: v.source }))}` : "");
  const isPrivate = (contents) => { try { return contents.session.isPersistent() === false; } catch (_) { return false; } };
  const inPage = (contents, fn, arg) => contents.executeJavaScriptInIsolatedWorld(ISOLATED_WORLD, [{ code: `(${fn.toString()})(${arg === undefined ? "" : JSON.stringify(arg)})` }]);
  const open = (contents, url) => { if (!contents.isDestroyed()) contents.loadURL(url).catch(() => {}); };

  function check(contents, url) {
    const a = shield.beforeLoad(url);
    if (!a) return false;
    setImmediate(() => open(contents, shieldPage(a.mode, url, a.verdict)));
    return true;
  }

  async function afterLoad(contents) {
    const url = contents.getURL();
    if (!shield.watches(url)) return;
    const host = hostOf(url);
    const known = shield.remembered(host);
    if (known && known.verdict !== "suspicious") return;
    if (shield.bypassed(host)) return;
    let v = known;
    if (!v) {
      const rulesOnly = isPrivate(contents);
      const page = rulesOnly ? null : await inPage(contents, readPageInPage).catch(() => null);
      v = await shield.judge({ kind: "page", host, url, path: new URL(url).pathname, title: page && page.title, text: page && page.text, signals: page ? page.signals : [] }, { rulesOnly });
    }
    if (contents.isDestroyed() || hostOf(contents.getURL()) !== host) return; // the person already went elsewhere
    if (v.verdict === "dangerous") open(contents, shieldPage("blocked", url, v));
    else if (v.verdict === "suspicious") await inPage(contents, warnInPage, v.reason || "Noah AI is not sure this site is safe.").catch(() => {});
  }

  /** a tab (a <webview> guest) */
  function wireTab(contents) {
    const starting = (details, url, inPlace, mainFrame) => {
      const d = details && details.url ? details : { url, isInPlace: inPlace, isMainFrame: mainFrame };
      if (d.isMainFrame && !d.isInPlace && httpUrl(d.url)) check(contents, d.url);
    };
    contents.on("did-start-navigation", starting);
    contents.on("did-redirect-navigation", starting);
    contents.on("did-finish-load", () => { afterLoad(contents).catch((e) => log("check failed:", e && e.message)); });
  }

  function guardDownload(item, contents) {
    const url = item.getURL(), name = item.getFilename(), host = hostOf(url);
    const referrer = contents && !contents.isDestroyed() ? contents.getURL() : "";
    if (!shield.holdsDownload(url, name, referrer)) return false;
    item.pause();
    let decided = false;
    const letThrough = () => { if (decided) return; decided = true; try { item.resume(); } catch (_) { /* already finished */ } };
    const giveUp = setTimeout(letThrough, 25000); // never keep a download waiting longer than this
    shield.judge({ kind: "download", host, url, path: new URL(url).pathname, fileName: name, mime: item.getMimeType(), signals: referrer && hostOf(referrer) !== host ? [`started from ${hostOf(referrer)}`] : [] },
      { rulesOnly: contents ? isPrivate(contents) : false })
      .then(async (v) => {
        const known = shield.remembered(host);
        const bad = v.verdict === "dangerous" ? v : known && known.verdict === "dangerous" ? known : null;
        if (!bad) { letThrough(); return; }
        if (decided) return;
        decided = true;
        try { item.cancel(); } catch (_) { /* already gone */ }
        if (!dialog) return;
        const session = contents && !contents.isDestroyed() ? contents.session : null;
        const win = getWindow();
        const options = { type: "warning", title: "Jonah Shield", message: "Jonah Shield blocked a download", detail: `${name} from ${host}: ${bad.reason || "Noah AI found it dangerous."}`, buttons: ["Keep blocked", "Download anyway (not recommended)"], defaultId: 0, cancelId: 0 };
        const answer = await (win ? dialog.showMessageBox(win, options) : dialog.showMessageBox(options));
        if (answer.response === 1 && session) { shield.addBypass(host, "download"); session.downloadURL(url); }
      })
      .catch(() => letThrough())
      .finally(() => clearTimeout(giveUp));
    return true;
  }

  /** the checking / block page's own two requests (only that page may ask) */
  function registerIpc(ipcMain) {
    const fromShieldPage = (event) => String((event.senderFrame && event.senderFrame.url) || "").split("?")[0] === pageUrl;
    ipcMain.handle("shield:check", async (event, url) => {
      if (!fromShieldPage(event) || !httpUrl(url)) return { verdict: "suspicious", reason: "Not a web address." };
      const host = hostOf(url);
      const rulesOnly = isPrivate(event.sender);
      const page = rulesOnly ? null : await readFirst(url); // the content, before the page is shown
      return shield.judge({ kind: "page", host, url, path: new URL(url).pathname, title: page && page.title, text: page && page.text,
        signals: page ? page.signals : ["Jonah could not read the page first"] }, { rulesOnly });
    });
    ipcMain.handle("shield:bypass", (event, url) => {
      if (!fromShieldPage(event) || !httpUrl(url)) return false;
      shield.addBypass(hostOf(url));
      return true;
    });
  }

  return { wireTab, guardDownload, registerIpc, shieldPage, pageUrl };
}

/** reads a page the way a visitor without cookies would (no account, no scripts run), for the checking page */
async function readBeforeOpening(url, doFetch = fetch) {
  try {
    const r = await doFetch(url, { credentials: "omit", redirect: "follow", cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!/text\/html|xhtml/i.test(r.headers.get("content-type") || "")) return null;
    const reader = r.body.getReader(); const decoder = new TextDecoder(); let html = "", got = 0;
    while (got < 300000) { const { done, value } = await reader.read(); if (done) break; got += value.length; html += decoder.decode(value, { stream: true }); }
    try { reader.cancel(); } catch (_) { /* done */ }
    const title = ((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || "").replace(/\s+/g, " ").trim().slice(0, 160);
    const body = html.replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;|&#160;/g, " ").replace(/\s+/g, " ").trim();
    const signals = [];
    if (/<input[^>]+type=["']?password/i.test(html)) signals.push("the page asks for a password");
    if (/<input[^>]+(cc-|card|cvv)/i.test(html)) signals.push("the page asks for card details");
    if (/(virus|infected|trojan|your (pc|computer|device) (is|has been)|call (microsoft|support)|toll.?free|renew (your )?(subscription|antivirus))/i.test(body)) signals.push("the page shows virus or renewal alarms");
    if (/(click allow|press allow|allow notifications to)/i.test(body)) signals.push("the page pushes the visitor to allow notifications");
    return { title, text: body.slice(0, 1500), signals };
  } catch (_) { return null; }
}

module.exports = { createShieldGuest, readBeforeOpening };
