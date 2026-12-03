// jonah-xmas-scene.js - the pictures of the home page's Christmas theme (js/jonah-xmas.js shows / removes them). All drawn here as
// SVG (no downloaded pictures): a winter night sky with twinkling stars and the moon, Santa's sleigh and reindeer flying across it,
// snowy hills with a pine forest, two decorated Christmas trees with lights and a star, presents, and Santa Claus waving.
(function () {
  "use strict";
  const rnd = (a, b) => a + Math.random() * (b - a);
  const f = (n) => Math.round(n * 10) / 10;

  // ---------------------------------------------------------------- a decorated Christmas tree (viewBox 0 0 200 320)
  function tier(top, h, w, n) {
    const L = 100 - w / 2, R = 100 + w / 2, y = top + h;
    let d = `M100 ${top} C${f(100 - w * 0.12)} ${f(top + h * 0.3)} ${f(100 - w * 0.3)} ${f(top + h * 0.72)} ${f(L)} ${f(y)} `;
    let snow = `M${f(L)} ${f(y)} `;
    for (let i = 0; i < n; i++) {
      const a = L + (w * i) / n, b = L + (w * (i + 1)) / n, m = (a + b) / 2;
      d += `Q${f(m)} ${f(y + 11)} ${f(b)} ${f(y)} `;
      snow += `Q${f(m)} ${f(y + 11)} ${f(b)} ${f(y)} `;
    }
    d += `C${f(100 + w * 0.3)} ${f(top + h * 0.72)} ${f(100 + w * 0.12)} ${f(top + h * 0.3)} 100 ${top}Z`;
    return { d, snow, y };
  }
  function christmasTree(id) {
    const tiers = [tier(34, 62, 84, 3), tier(70, 74, 122, 4), tier(112, 84, 158, 5), tier(160, 92, 194, 6)];
    let s = `<svg viewBox="0 0 200 320" class="jx-tree" aria-hidden="true"><defs>
      <linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2f9a52"/><stop offset=".55" stop-color="#17703a"/><stop offset="1" stop-color="#0b4521"/></linearGradient>
      <radialGradient id="${id}star"><stop offset="0" stop-color="#fff7c2"/><stop offset=".5" stop-color="#ffd23f" stop-opacity=".55"/><stop offset="1" stop-color="#ffd23f" stop-opacity="0"/></radialGradient>
      <radialGradient id="${id}r" cx=".35" cy=".35"><stop offset="0" stop-color="#ff8a95"/><stop offset=".6" stop-color="#d81b33"/><stop offset="1" stop-color="#7d0a18"/></radialGradient>
      <radialGradient id="${id}o" cx=".35" cy=".35"><stop offset="0" stop-color="#fff2b0"/><stop offset=".6" stop-color="#e8b923"/><stop offset="1" stop-color="#8a6510"/></radialGradient>
      <radialGradient id="${id}b" cx=".35" cy=".35"><stop offset="0" stop-color="#bfe3ff"/><stop offset=".6" stop-color="#2f7de1"/><stop offset="1" stop-color="#123f80"/></radialGradient>
      <radialGradient id="${id}s" cx=".35" cy=".35"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#cfd8e3"/><stop offset="1" stop-color="#7d8a99"/></radialGradient>
    </defs>
    <ellipse cx="100" cy="300" rx="96" ry="12" fill="#000" opacity=".28"/>
    <path d="M89 250h22l3 46h-28z" fill="#5b3a1e"/><path d="M95 250h5l1 46h-7z" fill="#7a4f2a" opacity=".7"/>`;
    for (const t of tiers) {
      s += `<path d="${t.d}" fill="url(#${id}g)" stroke="#0a3d1c" stroke-width="1.2"/>`;
      s += `<path d="${t.snow}" fill="none" stroke="#f4f8ff" stroke-width="5.5" stroke-linecap="round" opacity=".92"/>`;
      s += `<path d="${t.snow}" fill="none" stroke="#c9d6e8" stroke-width="2" stroke-linecap="round" transform="translate(0 2.6)" opacity=".7"/>`;
    }
    // golden garlands
    s += `<path d="M66 96 Q100 116 136 92 M48 140 Q100 168 152 134 M32 190 Q100 226 168 184 M22 238 Q100 270 180 232" fill="none" stroke="#f5cf5b" stroke-width="2.2" stroke-dasharray="1 4.2" stroke-linecap="round"/>`;
    // baubles
    const balls = [[86, 84, "r"], [118, 102, "o"], [74, 124, "b"], [128, 140, "r"], [96, 150, "s"], [58, 172, "o"], [142, 176, "b"], [100, 192, "r"],
      [44, 220, "s"], [78, 228, "b"], [124, 224, "o"], [160, 222, "r"], [100, 246, "o"], [60, 252, "r"], [146, 252, "s"]];
    for (const [x, y, c] of balls) s += `<line x1="${x}" y1="${y - 7}" x2="${x}" y2="${y - 4}" stroke="#d9c27a" stroke-width="1.2"/><circle cx="${x}" cy="${y}" r="5.4" fill="url(#${id}${c})"/><circle cx="${x - 1.8}" cy="${y - 1.8}" r="1.3" fill="#fff" opacity=".8"/>`;
    // twinkling lights
    const colors = ["#ffd23f", "#ff4d5e", "#6fd3ff", "#8dff8a", "#ff9de2"];
    for (let i = 0; i < 34; i++) {
      const t = tiers[Math.floor(Math.random() * 4)];
      const yy = rnd(t.y - 50, t.y - 4), half = ((yy - 34) / 290) * 100 + 8;
      const xx = rnd(100 - half * 0.78, 100 + half * 0.78);
      s += `<circle class="jx-light" cx="${f(xx)}" cy="${f(yy)}" r="2.2" fill="${colors[i % 5]}" style="animation-delay:-${f(rnd(0, 3))}s;animation-duration:${f(rnd(1.4, 3))}s"/>`;
    }
    // the star
    s += `<circle cx="100" cy="30" r="26" fill="url(#${id}star)" class="jx-starglow"/>
      <path d="M100 12 L105.3 25.2 L119.5 26 L108.5 35 L112.2 48.8 L100 41 L87.8 48.8 L91.5 35 L80.5 26 L94.7 25.2Z" fill="#ffd23f" stroke="#fff3b0" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M100 18 L103 27 L100 38 L97 27Z" fill="#fff7d6" opacity=".7"/></svg>`;
    return s;
  }

  // ---------------------------------------------------------------- a distant snowy pine (viewBox 0 0 60 100)
  const pine = (tone) => `<svg viewBox="0 0 60 100" aria-hidden="true"><path d="M27 86h6v14h-6z" fill="#2b2420"/>
    <path d="M30 4 L44 32 L38 31 L52 58 L45 57 L58 86 L2 86 L15 57 L8 58 L22 31 L16 32Z" fill="${tone}"/>
    <path d="M30 4 L37 18 L33 19 L30 14 L27 19 L23 18Z M16 32 L22 31 L26 35 L31 31 L36 35 L38 31 L44 32 L40 36 L20 36Z M8 58 L15 57 L22 62 L30 57 L38 62 L45 57 L52 58 L47 63 L13 63Z M2 86 L58 86 L54 82 L44 85 L36 81 L28 85 L18 81 L8 85Z" fill="#e9f1fb" opacity=".9"/></svg>`;

  // ---------------------------------------------------------------- presents (viewBox 0 0 120 60)
  const presents = () => `<svg viewBox="0 0 120 60" class="jx-presents" aria-hidden="true">
    <rect x="4" y="22" width="40" height="36" rx="2" fill="#d81b33"/><rect x="20" y="22" width="8" height="36" fill="#ffd23f"/><rect x="4" y="34" width="40" height="7" fill="#ffd23f"/>
    <path d="M24 22 C14 10 6 18 22 22 M24 22 C34 10 42 18 26 22" fill="none" stroke="#ffd23f" stroke-width="3"/>
    <rect x="48" y="32" width="34" height="26" rx="2" fill="#1f6fd1"/><rect x="61" y="32" width="7" height="26" fill="#f4f8ff"/><rect x="48" y="41" width="34" height="6" fill="#f4f8ff"/>
    <rect x="84" y="14" width="32" height="44" rx="2" fill="#1f8a3c"/><rect x="96" y="14" width="7" height="44" fill="#d81b33"/>
    <path d="M100 14 C92 4 86 10 99 14 M100 14 C108 4 114 10 101 14" fill="none" stroke="#d81b33" stroke-width="3"/>
    <rect x="4" y="22" width="40" height="4" fill="#fff" opacity=".18"/><rect x="84" y="14" width="32" height="4" fill="#fff" opacity=".18"/></svg>`;

  // ---------------------------------------------------------------- Santa Claus, standing and waving (viewBox 0 0 160 250)
  const santa = () => `<svg viewBox="0 0 160 250" class="jx-santa" aria-hidden="true"><defs>
      <linearGradient id="jsRed" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ef3b4c"/><stop offset=".6" stop-color="#c8102e"/><stop offset="1" stop-color="#8d0a1f"/></linearGradient>
      <radialGradient id="jsFace" cx=".45" cy=".4"><stop offset="0" stop-color="#ffe0c7"/><stop offset="1" stop-color="#eab08c"/></radialGradient>
      <linearGradient id="jsSack" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b98a52"/><stop offset="1" stop-color="#6f4b24"/></linearGradient></defs>
    <ellipse cx="82" cy="242" rx="62" ry="8" fill="#000" opacity=".3"/>
    <path d="M110 128 C150 120 158 170 146 214 C138 236 104 238 96 214 C88 180 92 140 110 128Z" fill="url(#jsSack)"/>
    <path d="M104 132 C112 124 124 124 130 130" fill="none" stroke="#5a3a1a" stroke-width="3"/>
    <path d="M58 196 h22 v34 h-22z M84 196 h22 v34 h-22z" fill="#b30d27"/>
    <path d="M52 226 h30 a8 8 0 0 1 8 8 v4 h-38z M82 226 h30 a8 8 0 0 1 8 8 v4 h-38z" fill="#16110f"/>
    <path d="M44 118 C46 96 64 88 82 88 C100 88 118 96 120 118 L126 204 L38 204Z" fill="url(#jsRed)"/>
    <path d="M38 196 h88 a7 7 0 0 1 0 14 h-88 a7 7 0 0 1 0 -14z" fill="#f6f8fb"/>
    <rect x="77" y="98" width="10" height="100" fill="#f6f8fb"/>
    <rect x="41" y="156" width="82" height="13" fill="#1b1512"/><rect x="73" y="153" width="18" height="19" rx="2" fill="none" stroke="#f2c230" stroke-width="3.4"/>
    <path d="M46 116 C30 124 24 146 28 164" fill="none" stroke="url(#jsRed)" stroke-width="17" stroke-linecap="round"/>
    <circle cx="28" cy="170" r="9" fill="#1d5a32"/><rect x="18" y="156" width="20" height="8" rx="4" fill="#f6f8fb"/>
    <g class="jx-wave"><path d="M118 112 C134 100 140 82 138 62" fill="none" stroke="url(#jsRed)" stroke-width="17" stroke-linecap="round"/>
      <rect x="128" y="62" width="21" height="8" rx="4" fill="#f6f8fb" transform="rotate(-8 138 66)"/><circle cx="139" cy="52" r="9.5" fill="#1d5a32"/><path d="M146 46 l6 -6" stroke="#1d5a32" stroke-width="5" stroke-linecap="round"/></g>
    <circle cx="82" cy="62" r="25" fill="url(#jsFace)"/>
    <circle cx="70" cy="66" r="5" fill="#f08a8a" opacity=".55"/><circle cx="94" cy="66" r="5" fill="#f08a8a" opacity=".55"/>
    <path d="M72 58 q3 -3 6 0 M86 58 q3 -3 6 0" fill="none" stroke="#2b1d16" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M66 52 q6 -5 12 -1 M86 51 q6 -4 12 1" fill="none" stroke="#f6f8fb" stroke-width="3.4" stroke-linecap="round"/>
    <circle cx="82" cy="66" r="4.6" fill="#e98f7a"/>
    <path d="M56 70 C54 94 66 116 82 120 C98 116 110 94 108 70 C102 80 94 76 82 80 C70 76 62 80 56 70Z" fill="#f6f8fb"/>
    <path d="M60 86 c-4 8 0 16 6 20 M104 86 c4 8 0 16 -6 20 M72 100 c0 8 4 14 10 16 c6 -2 10 -8 10 -16" fill="none" stroke="#d7dee8" stroke-width="2" stroke-linecap="round"/>
    <path d="M66 74 C72 70 78 72 82 76 C86 72 92 70 98 74 C94 82 86 80 82 78 C78 80 70 82 66 74Z" fill="#ffffff" stroke="#d7dee8" stroke-width="1"/>
    <path d="M82 81 q-4 5 0 7 q4 -2 0 -7" fill="#9c3b3b"/>
    <path d="M57 46 C58 22 80 10 100 16 C118 22 126 40 124 56 C116 44 108 36 96 34 C84 34 70 38 57 46Z" fill="url(#jsRed)"/>
    <circle cx="125" cy="58" r="8.5" fill="#f6f8fb"/>
    <path d="M54 42 C70 32 96 30 112 40 a6 6 0 0 1 -2 11 C94 44 72 44 58 52 a6 6 0 0 1 -4 -10z" fill="#f6f8fb"/></svg>`;

  // ---------------------------------------------------------------- the sleigh and reindeer (viewBox 0 0 640 130), flying right
  function reindeer(x, y, lead, phase) {
    const legs = phase ? "M17 25 L8 33 L3 31 M21 26 L13 35 M40 25 L50 30 L55 27 M37 26 L45 34" : "M17 25 L6 30 L1 27 M21 26 L10 32 M40 25 L52 33 L56 31 M37 26 L47 30";
    return `<g transform="translate(${x} ${y})">
      <path d="${legs}" fill="none" stroke="#5a3418" stroke-width="3.2" stroke-linecap="round"/>
      <ellipse cx="28" cy="21" rx="16" ry="7.5" fill="#8a5630"/><ellipse cx="28" cy="25" rx="12" ry="3.4" fill="#c79a6a" opacity=".8"/>
      <path d="M11 18 l-6 -3 l2 5z" fill="#efe1cc"/>
      <path d="M38 18 C42 12 44 8 48 4 L53 7 C50 12 46 18 42 23Z" fill="#8a5630"/>
      <ellipse cx="53" cy="6" rx="7" ry="4" fill="#8a5630" transform="rotate(14 53 6)"/>
      <circle cx="54" cy="4.5" r="1" fill="#1a1a1a"/>
      <path d="M49 2 C47 -4 44 -8 40 -11 M45 -4 L48 -10 M43 -7 L39 -6 M52 1 C53 -5 56 -9 60 -11 M55 -4 L52 -9" fill="none" stroke="#e3c79a" stroke-width="1.7" stroke-linecap="round"/>
      <path d="M48 0 l-4 -2 l1 4z" fill="#6b3f1f"/>
      <path d="M14 21 C22 17 34 17 42 21" fill="none" stroke="#c8102e" stroke-width="2.2"/><circle cx="28" cy="20" r="1.6" fill="#ffd23f"/>
      ${lead ? '<circle cx="60" cy="7.5" r="3.6" fill="#ff2a3d" class="jx-rudolph"/><circle cx="60" cy="7.5" r="8" fill="#ff2a3d" opacity=".25" class="jx-rudolph"/>' : '<circle cx="60" cy="7.5" r="2" fill="#2b1a12"/>'}
    </g>`;
  }
  function sleigh() {
    let deer = "";
    for (let i = 0; i < 4; i++) {
      deer += reindeer(200 + i * 100, 46 + (i % 2) * 6, i === 3, i % 2);
      deer += reindeer(186 + i * 100, 60 + (i % 2) * 6, false, (i + 1) % 2);
    }
    return `<svg viewBox="0 0 640 130" class="jx-sleigh" aria-hidden="true">
      <path d="M150 92 C230 80 330 74 600 66 M150 94 C230 92 330 88 590 80" fill="none" stroke="#e8c76a" stroke-width="1.1" opacity=".8"/>
      ${deer}
      <path d="M18 112 C40 122 120 122 150 108 C158 104 160 96 152 96" fill="none" stroke="#e8c76a" stroke-width="4" stroke-linecap="round"/>
      <path d="M40 108 L46 96 M118 108 L122 96" stroke="#e8c76a" stroke-width="3"/>
      <path d="M22 70 C20 92 30 100 46 100 L130 100 C150 100 156 88 150 72 C146 80 136 84 124 84 L60 84 C48 84 40 78 36 66Z" fill="#c8102e" stroke="#8d0a1f" stroke-width="1.5"/>
      <path d="M36 66 C40 78 48 84 60 84 L124 84 C136 84 146 80 150 72" fill="none" stroke="#ffd23f" stroke-width="2.6"/>
      <path d="M20 66 C14 52 30 46 34 58" fill="none" stroke="#ffd23f" stroke-width="3"/>
      <path d="M50 84 C46 60 62 50 76 58 C80 46 98 46 98 62 L100 84Z" fill="#7a4f2a"/>
      <path d="M58 60 C56 48 68 44 72 54" fill="#1f8a3c"/><rect x="82" y="52" width="14" height="14" fill="#1f6fd1" transform="rotate(10 89 59)"/>
      <path d="M102 84 C98 66 104 54 116 52 C128 54 132 66 128 84Z" fill="#c8102e"/>
      <path d="M104 84 h26" stroke="#f6f8fb" stroke-width="5"/>
      <circle cx="117" cy="46" r="8" fill="#ffd9c0"/><path d="M110 48 C110 58 124 58 126 48 C122 52 114 52 110 48Z" fill="#f6f8fb"/>
      <path d="M108 42 C108 30 124 26 130 36 C134 42 140 40 142 46" fill="#c8102e"/><circle cx="142" cy="47" r="3.4" fill="#f6f8fb"/>
      <path d="M108 42 h18" stroke="#f6f8fb" stroke-width="4" stroke-linecap="round"/>
      <path d="M126 62 C140 62 150 64 160 70" fill="none" stroke="#c8102e" stroke-width="5" stroke-linecap="round"/>
    </svg>`;
  }

  // ---------------------------------------------------------------- the whole scene
  function build() {
    const scene = document.createElement("div");
    scene.id = "jxScene"; scene.setAttribute("aria-hidden", "true");
    let stars = "";
    for (let i = 0; i < 90; i++) {
      const big = Math.random() < 0.12;
      stars += `<i class="jx-star${big ? " big" : ""}" style="left:${f(rnd(0, 100))}%;top:${f(rnd(0, 58))}%;animation-delay:-${f(rnd(0, 4))}s;animation-duration:${f(rnd(2.2, 5))}s"></i>`;
    }
    let pines = "";
    for (let i = 0; i < 26; i++) {
      const x = (i / 26) * 100 + rnd(-1.5, 1.5), h = rnd(7, 13), far = h < 9.5;
      pines += `<div class="jx-pine" style="left:${f(x)}%;height:${f(h)}vh;bottom:${f(rnd(8.5, 12))}vh;z-index:${far ? 1 : 2}">${pine(far ? "#1d3b4a" : "#18452f")}</div>`;
    }
    scene.innerHTML = `<div class="jx-aurora"></div>${stars}
      <div class="jx-moon"><div class="jx-moon-disc"></div></div>
      <div class="jx-sleigh-wrap">${sleigh()}</div>
      <svg class="jx-hills" viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 90 C120 50 240 60 360 86 C480 112 600 54 760 66 C860 74 940 92 1000 80 L1000 200 L0 200Z" fill="#c9d8ea"/>
        <path d="M0 126 C140 96 300 104 420 122 C560 142 700 100 840 108 C920 112 970 124 1000 120 L1000 200 L0 200Z" fill="#e3ecf7"/>
        <path d="M0 160 C160 138 340 150 500 158 C660 166 820 142 1000 152 L1000 200 L0 200Z" fill="#f7fbff"/></svg>
      ${pines}
      <div class="jx-tree-wrap left">${christmasTree("jxt1")}${presents()}</div>
      <div class="jx-santa-wrap">${santa()}</div>
      <div class="jx-tree-wrap right">${christmasTree("jxt2")}${presents()}</div>`;
    return scene;
  }
  window.JonahXmasScene = { build };
})();
