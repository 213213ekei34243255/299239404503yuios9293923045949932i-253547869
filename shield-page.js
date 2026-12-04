// shield-page.js - mode=check asks for a verdict and then goes on to the site, warns, or blocks; mode=blocked shows a verdict Jonah already has.
// "Open anyway" lets the person through until Jonah is closed.
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const q = new URLSearchParams(location.search);
  const target = q.get("url") || "";
  let host = ""; try { host = new URL(target).hostname; } catch (_) { /* not an address */ }
  const safeTarget = /^https?:\/\//i.test(target) ? target : "";
  const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const ICONS = {
    check: svg('<path d="M21 12a9 9 0 1 1-6.2-8.6"/>'),
    blocked: svg('<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9.5 9.5l5 5M14.5 9.5l-5 5"/>'),
    warn: svg('<path d="M12 3l10 17H2z"/><path d="M12 10v4.5M12 17.4v.1"/>'),
  };

  function show(mode, v) {
    $("box").className = "sh " + mode;
    $("ico").innerHTML = ICONS[mode];
    $("title").textContent = { check: "Checking this site", blocked: "Jonah blocked this site", warn: "Be careful with this site" }[mode];
    $("lead").textContent = "";
    const site = document.createElement("span"); site.className = "site"; site.textContent = host;
    if (mode === "check") $("lead").append("Noah AI is checking ", site, " before it opens.");
    else if (mode === "blocked") $("lead").append(site, " looks dangerous, so Jonah stopped it before it could harm your computer or steal your accounts.");
    else $("lead").append("Noah AI is not sure ", site, " is safe. Only continue if you trust it.");
    $("why").hidden = mode === "check";
    $("acts").hidden = mode === "check";
    $("cont").hidden = mode !== "warn";
    $("anyway").hidden = mode !== "blocked";
    if (v) {
      $("cat").textContent = v.category || "Why";
      $("reason").textContent = v.reason || "";
      $("who").textContent = v.source === "rules" ? "Decided by Jonah's safety rules." : "Decided by Noah AI" + (v.source === "ai+rules" ? " and Jonah's safety rules." : ".");
    }
    document.title = $("title").textContent + " - Jonah Shield";
  }

  async function goThrough(bypass) {
    if (!safeTarget) return;
    if (bypass && window.jonahShield) await window.jonahShield.bypass(safeTarget).catch(() => {});
    location.replace(safeTarget);
  }
  $("back").addEventListener("click", () => location.replace("home.html"));
  $("cont").addEventListener("click", () => goThrough(true));
  $("openAnyway").addEventListener("click", () => {
    if (confirm(`Open ${host} even though Jonah found it dangerous?\n\nIt may try to steal passwords or install harmful software.`)) goThrough(true);
  });

  if (q.get("mode") === "blocked") {
    let v = null; try { v = JSON.parse(q.get("v") || "null"); } catch (_) { /* no verdict text */ }
    show("blocked", v);
  } else {
    show("check");
    const unchecked = () => show("warn", { category: "Not checked", reason: "Jonah could not check this site right now.", source: "rules" });
    if (!window.jonahShield) unchecked();
    else window.jonahShield.check(safeTarget).then((v) => {
      // a safe answer: let it through (a risky-looking address would otherwise be held again and again)
      if (!v || v.verdict === "safe") return goThrough(true);
      show(v.verdict === "dangerous" ? "blocked" : "warn", v);
    }).catch(unchecked);
  }
})();
