// jonah-xmas.js - the home page's Christmas look (owner, 2026-12-03). Home page only: nothing here touches the browser's toolbar,
// the assistant or any other Jonah page.
//   * A Santa hat sits on the whale in the logo from 1 December to 6 January, and whenever the Christmas theme is on.
//   * Theme colour panel > "Christmas": a Christmas red for this page (theme-core.js apply(), NOT set(): the browser-wide colour the
//     person chose stays as it is), a red and green glow and falling snow. Picking any other colour, or Reset, turns it off.
// Loaded in <head> (so the page does not flash in the old colour); the panel button is added once the page is built.
(function () {
  "use strict";
  const KEY = "jonahHomeSeason";
  const XMAS_HEX = "#e0283c";
  const T = window.JonahTheme;
  const root = document.documentElement;
  const isOn = () => { try { return localStorage.getItem(KEY) === "christmas"; } catch (_) { return false; } };
  const now = new Date(), m = now.getMonth(), d = now.getDate();
  if ((m === 11) || (m === 0 && d <= 6)) root.classList.add("jx-season");

  function snow(on) {
    let layer = document.getElementById("jxSnow");
    if (!on) { if (layer) layer.remove(); return; }
    if (layer || !document.body) return;
    layer = document.createElement("div");
    layer.id = "jxSnow"; layer.setAttribute("aria-hidden", "true");
    const n = 60;
    for (let i = 0; i < n; i++) {
      const f = document.createElement("i");
      const size = 3 + Math.random() * 6;
      f.style.cssText = `left:${(Math.random() * 100).toFixed(2)}%;width:${size.toFixed(1)}px;height:${size.toFixed(1)}px;` +
        `opacity:${(0.35 + Math.random() * 0.55).toFixed(2)};animation-duration:${(9 + Math.random() * 12).toFixed(1)}s,${(3 + Math.random() * 4).toFixed(1)}s;` +
        `animation-delay:-${(Math.random() * 20).toFixed(1)}s,-${(Math.random() * 4).toFixed(1)}s`;
      layer.appendChild(f);
    }
    document.body.appendChild(layer);
  }
  // the picture: night sky, moon, Santa's sleigh, snowy hills, trees, Santa (js/jonah-xmas-scene.js)
  function scene(on) {
    const old = document.getElementById("jxScene");
    if (!on) { if (old) old.remove(); return; }
    if (old || !document.body || !window.JonahXmasScene) return;
    const sky = document.getElementById("sky-bg");
    const el = window.JonahXmasScene.build();
    if (sky && sky.nextSibling) sky.parentNode.insertBefore(el, sky.nextSibling); else document.body.prepend(el);
  }
  function turnOn(save) {
    root.classList.add("xmas");
    if (T) T.apply(XMAS_HEX);
    if (save) { try { localStorage.setItem(KEY, "christmas"); } catch (_) { /* not remembered */ } }
    scene(true);
    snow(true);
    mark();
  }
  function turnOff() {
    if (!root.classList.contains("xmas")) return;
    root.classList.remove("xmas");
    try { localStorage.removeItem(KEY); } catch (_) { /* nothing stored */ }
    scene(false);
    snow(false);
    mark();
  }
  function mark() {
    const b = document.getElementById("jxXmasBtn");
    if (b) { const on = root.classList.contains("xmas"); b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); }
    if (root.classList.contains("xmas")) {
      document.querySelectorAll("#themeGrid .sw.on").forEach((s) => s.classList.remove("on"));
      const name = document.getElementById("themeName"); if (name) name.textContent = "Christmas (home page only)";
    }
  }

  // early: the colour before the page is drawn
  if (isOn()) { root.classList.add("xmas"); if (T) T.apply(XMAS_HEX); }

  document.addEventListener("DOMContentLoaded", () => {
    const panel = document.getElementById("themePanel"), grid = document.getElementById("themeGrid");
    if (panel && grid) {
      const row = document.createElement("div");
      row.className = "jx-row";
      row.innerHTML = '<label>Seasonal</label><button type="button" id="jxXmasBtn" aria-pressed="false" title="Christmas theme (home page only)">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3.2 5H13.6l3.6 5h-2l4 5.5H4.8L8.8 12h-2l3.6-5H8.8z" fill="#22a34a"/><rect x="10.6" y="17.5" width="2.8" height="3.5" rx=".6" fill="#8b5a2b"/><circle cx="12" cy="2.6" r="1.4" fill="#ffd23f"/><circle cx="10" cy="10" r=".9" fill="#ff3b4e"/><circle cx="14.4" cy="14.4" r=".9" fill="#ffd23f"/><circle cx="9.3" cy="15.3" r=".9" fill="#ff3b4e"/></svg>' +
        '<span>Christmas</span></button>';
      grid.insertAdjacentElement("afterend", row);
      row.querySelector("#jxXmasBtn").addEventListener("click", () => (root.classList.contains("xmas") ? (turnOff(), T && T.apply(T.readStored()), restoreName()) : turnOn(true)));
      // any other colour choice ends the Christmas look (inline-3.js has already applied and saved that colour)
      grid.addEventListener("click", (e) => { if (e.target.closest(".sw")) turnOff(); });
      for (const id of ["themeHue", "themePick", "themeHex"]) { const el = document.getElementById(id); if (el) el.addEventListener("input", turnOff); }
      const reset = document.getElementById("themeReset"); if (reset) reset.addEventListener("click", turnOff);
    }
    if (isOn()) turnOn(false); else mark();
  });
  // after turning Christmas off with its own button: the panel shows the saved colour's name again
  function restoreName() {
    if (!T) return;
    const hex = T.readStored();
    let named = null;
    document.querySelectorAll("#themeGrid .sw").forEach((s) => { const on = s.dataset.hex === hex; s.classList.toggle("on", on); if (on) named = s.title; });
    const name = document.getElementById("themeName");
    if (name) name.textContent = named ? named + (T.isDefault(hex) ? " (default)" : "") : "Custom colour " + hex;
  }
})();
