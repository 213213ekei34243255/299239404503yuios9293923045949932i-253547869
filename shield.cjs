// shield.cjs - Jonah Shield's rules and decisions (the Chromium build's js/jonah-shield.js, for the Electron app). Protects against dangerous sites and downloads.
// Noah AI (shield-ai.cjs) makes the decision; Jonah's own address rules decide only when it cannot be reached, and an AI "safe" never clears an address that clearly
// impersonates a brand. shield-guest.cjs connects this to the browser's tabs.
"use strict";

// ------------------------------------------------------------------ addresses
const TWO_LEVEL = new Set(["co.in", "co.uk", "org.uk", "ac.uk", "gov.uk", "com.au", "net.au", "org.au", "co.jp", "ne.jp", "com.br", "com.mx", "co.za", "com.sg",
  "com.my", "co.id", "com.pk", "com.bd", "gov.in", "ac.in", "org.in", "net.in", "nic.in", "res.in", "edu.in", "co.nz", "com.tr", "com.cn", "com.hk", "co.kr", "com.ng", "com.ar"]);
function domainOf(host) {
  const p = String(host || "").toLowerCase().replace(/\.$/, "").split(".");
  if (p.length <= 2) return p.join(".");
  const last2 = p.slice(-2).join(".");
  return TWO_LEVEL.has(last2) ? p.slice(-3).join(".") : last2;
}
const TRUSTED = new Set(("google.com google.co.in youtube.com gmail.com googleusercontent.com gstatic.com facebook.com instagram.com whatsapp.com messenger.com " +
  "microsoft.com live.com outlook.com office.com bing.com msn.com windows.com xbox.com apple.com icloud.com amazon.com amazon.in amazon.co.uk wikipedia.org wikimedia.org " +
  "github.com githubusercontent.com gitlab.com stackoverflow.com netflix.com x.com twitter.com reddit.com linkedin.com yahoo.com duckduckgo.com twitch.tv tiktok.com " +
  "spotify.com zoom.us paypal.com ebay.com ebay.in flipkart.com myntra.com noahai.live jonahbrowser.store jonahbrowser.com canva.com chatgpt.com openai.com anthropic.com claude.ai " +
  "discord.com discord.gg telegram.org cloudflare.com dropbox.com adobe.com mozilla.org vimeo.com dailymotion.com pinterest.com quora.com medium.com notion.so " +
  "slack.com steamcommunity.com steampowered.com epicgames.com roblox.com hotstar.com jiocinema.com primevideo.com irctc.co.in sbi.co.in hdfcbank.com icicibank.com " +
  "paytm.com phonepe.com zomato.com swiggy.com bbc.co.uk bbc.com cnn.com nytimes.com theguardian.com ndtv.com timesofindia.com hindustantimes.com " +
  "example.com example.net example.org gov.in nic.in").split(/\s+/));
const isTrusted = (host) => TRUSTED.has(domainOf(host)) || /\.(gov|edu|mil)(\.[a-z]{2})?$/.test(host);
const BRANDS = ["paypal", "apple", "icloud", "microsoft", "windows", "office365", "outlook", "amazon", "netflix", "google", "gmail", "facebook", "instagram",
  "whatsapp", "mcafee", "norton", "avast", "kaspersky", "binance", "coinbase", "metamask", "steam", "roblox", "sbi", "hdfc", "icici", "paytm", "phonepe", "irctc", "dhl", "fedex"];
const RISKY_TLD = /\.(xyz|top|click|icu|buzz|rest|cfd|sbs|gq|tk|ml|cf|ga|work|loan|country|zip|mov|monster|cyou|bond|beauty|hair|quest|support)$/;
const URL_WORDS = /(login|signin|verify|secure|account|update|wallet|gift|prize|winner|reward|virus|infected|alert|renew|subscription|captcha|allow-?notification|antivirus|support-?team)/i;

/** Jonah's own address rules: { score, brand, signals[] } (instant, no network) */
function rules(url) {
  let u; try { u = new URL(url); } catch (_) { return { score: 0, signals: [] }; }
  const host = u.hostname.toLowerCase(), dom = domainOf(host), first = host.split(".")[0];
  const signals = []; let score = 0, brand = null;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(":")) { score += 2; signals.push("the address is a bare number (IP address)"); }
  if (host.includes("xn--")) { score += 2; signals.push("the address uses look-alike letters (punycode)"); }
  for (const b of BRANDS) {
    if (host.includes(b) && !dom.startsWith(b + ".") && !TRUSTED.has(dom)) { score += 4; brand = b; signals.push(`the address uses the name "${b}" but is not ${b}'s own site`); break; }
  }
  if (RISKY_TLD.test(host)) { score += 2; signals.push("a domain ending often used by scam sites"); }
  if (host !== dom && /^(?=[a-z0-9]*\d)(?=[a-z0-9]*[a-z])[a-z0-9]{5,10}$/.test(first)) { score += 2; signals.push("a random-looking sub-address (\"" + first + "\")"); }
  if (host.split(".").length >= 5) { score += 1; signals.push("an unusually deep address"); }
  if ((dom.match(/-/g) || []).length >= 2) { score += 1; signals.push("many dashes in the address"); }
  if (URL_WORDS.test(u.pathname + u.search) || URL_WORDS.test(host)) { score += 1; signals.push("words often used by scams in the address"); }
  return { score, brand, signals };
}

// ------------------------------------------------------------------ remembered verdicts and the decision (Noah AI, then the rules as guard / fallback)
const DAY = 86400000, KEEP = { safe: 7 * DAY, suspicious: DAY, dangerous: 30 * DAY };
const RISKY_FILE = /\.(exe|msi|msix|msixbundle|appx|bat|cmd|com|scr|pif|ps1|psm1|vbs|vbe|js|jse|wsf|wsh|hta|jar|apk|xapk|dll|sys|lnk|iso|img|vhd|vhdx|reg|cpl|inf|chm|application|gadget|xll|docm|xlsm|pptm|dmg|pkg|app|command|sh|mobileconfig)$/i;
const httpUrl = (url) => /^https?:\/\//i.test(url || "");
const hostOf = (url) => { try { return new URL(url).hostname.toLowerCase(); } catch (_) { return ""; } };
const isLocal = (host) => !host.includes(".") || /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host) || /\.(local|localhost|internal|lan|test)$/.test(host);

/** ai(info) -> { ok, verdict, category, reason } ; load() / save(object) keep the verdicts between runs ; isEnabled() is the person's switch */
function createShield({ ai, load = () => ({}), save = () => {}, isEnabled = () => true, now = () => Date.now(), aiTimeoutMs = 20000 }) {
  let verdicts = {};
  try { verdicts = load() || {}; } catch (_) { verdicts = {}; }
  for (const [d, v] of Object.entries(verdicts)) if (!v || now() - v.at > (KEEP[v.verdict] || DAY)) delete verdicts[d];
  const persist = () => { try { save(verdicts); } catch (_) { /* remembered for this run only */ } };
  const remembered = (host) => { const v = verdicts[domainOf(host)]; return v && now() - v.at <= (KEEP[v.verdict] || DAY) ? v : null; };
  // the person's "open anyway" / "download anyway", for this run only, per kind: opening a blocked PAGE anyway never unlocks DOWNLOADS from it
  const bypasses = new Set();
  const bypassed = (host, kind = "page") => bypasses.has(kind + ":" + domainOf(host));
  const addBypass = (host, kind = "page") => bypasses.add(kind + ":" + domainOf(host));
  const pending = new Map();
  let running = 0; const queue = [];
  const slot = () => new Promise((res) => { if (running < 2) { running++; res(); } else queue.push(res); });
  const release = () => { const n = queue.shift(); if (n) n(); else running--; };

  /** info = { kind, host, url, path?, title?, text?, signals?, fileName?, mime? }; rulesOnly: nothing is sent anywhere (private windows) */
  async function judge(info, { rulesOnly = false } = {}) {
    const dom = domainOf(info.host);
    const key = info.kind + ":" + dom + ":" + (rulesOnly ? "r" : "a");
    if (info.kind === "page") { const v = remembered(info.host); if (v) return v; }
    if (pending.has(key)) return pending.get(key);
    const p = (async () => {
      const r = rules(info.url || ("https://" + info.host + "/"));
      let answer = { ok: false, error: "not asked" };
      if (!rulesOnly) {
        await slot();
        let timer;
        try {
          answer = await Promise.race([ai(Object.assign({}, info, { signals: (info.signals || []).concat(r.signals) })),
            new Promise((res) => { timer = setTimeout(() => res({ ok: false, error: "Noah AI did not answer in time" }), aiTimeoutMs); })]);
        } catch (e) { answer = { ok: false, error: String((e && e.message) || e) }; }
        finally { clearTimeout(timer); release(); }
      }
      let v;
      if (answer && answer.ok) {
        v = { verdict: answer.verdict, category: answer.category, reason: answer.reason, source: "ai" };
        if (v.verdict === "safe" && r.brand) v = { verdict: "suspicious", category: "brand look-alike", reason: `Noah AI found nothing wrong, but this address uses the name "${r.brand}" without being ${r.brand}'s own site.`, source: "ai+rules" };
      } else {
        v = r.score >= 4 ? { verdict: "dangerous", category: "risky address", reason: "Jonah's safety rules: " + r.signals.join(", ") + ".", source: "rules" }
          : r.score >= 2 ? { verdict: "suspicious", category: "risky address", reason: "Jonah's safety rules: " + r.signals.join(", ") + ".", source: "rules" }
          : { verdict: "safe", category: "no warning signs", reason: "Noah AI could not be reached; Jonah's rules found no warning signs.", source: "rules" };
      }
      v.at = now();
      // remembered: Noah AI's answers about the page's CONTENT, and clear dangers. A "safe" from the address alone or from the rules is asked again next time.
      const fromContent = !!(info.text && info.text.length > 40);
      if (info.kind === "page" && !rulesOnly && (v.verdict === "dangerous" || (v.source !== "rules" && (fromContent || v.verdict !== "safe")))) { verdicts[dom] = v; persist(); }
      return v;
    })();
    pending.set(key, p);
    try { return await p; } finally { pending.delete(key); }
  }

  /** Should this address be checked at all? */
  const watches = (url) => { const host = hostOf(url); return Boolean(isEnabled() && httpUrl(url) && host && !isLocal(host) && !isTrusted(host)); };
  /** Before a page loads: { mode: "blocked", verdict } | { mode: "check" } | null (let it load) */
  function beforeLoad(url) {
    if (!watches(url)) return null;
    const host = hostOf(url);
    if (bypassed(host)) return null;
    const v = remembered(host);
    if (v) return v.verdict === "dangerous" ? { mode: "blocked", verdict: v } : null;
    return rules(url).score >= 2 ? { mode: "check" } : null;
  }
  /** Is this download one that waits for a check? (program files from sites Jonah does not already trust) */
  function holdsDownload(url, fileName, referrer) {
    if (!isEnabled() || !httpUrl(url)) return false;
    const host = hostOf(url), ref = httpUrl(referrer) ? hostOf(referrer) : "";
    if (!host || isLocal(host) || bypassed(host, "download")) return false;
    if ([remembered(host), ref && remembered(ref)].some((v) => v && v.verdict === "dangerous")) return true;
    return RISKY_FILE.test(String(fileName || "")) && !isTrusted(host) && !(ref && isTrusted(ref));
  }

  return { judge, beforeLoad, watches, holdsDownload, remembered, bypassed, addBypass, isEnabled };
}

module.exports = { createShield, rules, domainOf, isTrusted, isLocal, hostOf, httpUrl, RISKY_FILE };
