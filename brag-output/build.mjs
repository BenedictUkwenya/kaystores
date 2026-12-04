import fs from "node:fs";
import path from "node:path";

const DURATION = 68;
const here = path.dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, "$1");

const formats = {
  landscape: { dir: "composition", W: 1920, H: 1080 },
  vertical: { dir: "composition-vertical", W: 1080, H: 1920 },
};

function ribbonSvg(p, W, H, cx, cy, s, wave) {
  const d = wave;
  const loop = (dir) =>
    `M 0 -20 C ${dir * 70} -120, ${dir * 200} -170, ${dir * 245} -110 C ${dir * 280} -60, ${dir * 220} 20, ${dir * 150} 30 C ${dir * 90} 38, ${dir * 40} 30, 0 20 Z`;
  const innerFold = (dir) =>
    `M ${dir * 20} -8 C ${dir * 90} -90, ${dir * 190} -122, ${dir * 228} -96 C ${dir * 200} -66, ${dir * 120} -28, ${dir * 20} 8 Z`;
  const tail = (dir) =>
    `M ${dir * 8} 14 C ${dir * 40} 90, ${dir * 92} 170, ${dir * 136} 250 L ${dir * 104} 236 L ${dir * 84} 274 C ${dir * 48} 190, ${dir * 8} 100, ${dir * -18} 26 Z`;
  return `
<svg class="ribbon-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="${p}-satin" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${W}" y2="0">
      <stop offset="0" stop-color="#0d0d0d" />
      <stop offset="0.18" stop-color="#2e2c29" />
      <stop offset="0.33" stop-color="#0b0b0b" />
      <stop offset="0.5" stop-color="#3a3733" />
      <stop offset="0.66" stop-color="#0d0d0d" />
      <stop offset="0.82" stop-color="#2a2825" />
      <stop offset="1" stop-color="#0b0b0b" />
    </linearGradient>
    <linearGradient id="${p}-loop" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#3b3834" />
      <stop offset="0.45" stop-color="#0c0c0c" />
      <stop offset="1" stop-color="#26241f" />
    </linearGradient>
    <linearGradient id="${p}-shine" gradientUnits="userSpaceOnUse" x1="-900" y1="0" x2="-500" y2="${Math.round(H * 0.25)}">
      <stop offset="0" stop-color="#f3e2b8" stop-opacity="0" />
      <stop offset="0.5" stop-color="#f3e2b8" stop-opacity="0.95" />
      <stop offset="1" stop-color="#f3e2b8" stop-opacity="0" />
    </linearGradient>
    <mask id="${p}-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}" style="mask-type: alpha">
      <use href="#${p}-band" />
      <use href="#${p}-bowpos" />
    </mask>
  </defs>
  <g id="${p}-art">
    <path id="${p}-edge" class="${p}-draw" d="${d}" fill="none" stroke="#b89a6a" stroke-width="${Math.round(54 * s)}" stroke-linecap="butt" />
    <path id="${p}-band" class="${p}-draw" d="${d}" fill="none" stroke="url(#${p}-satin)" stroke-width="${Math.round(46 * s)}" stroke-linecap="butt" />
    <g id="${p}-bowpos" transform="translate(${cx} ${cy})">
    <g id="${p}-bow" transform="scale(${s})">
      <g id="${p}-tail-l">
        <path d="${tail(-1)}" fill="url(#${p}-loop)" stroke="#b89a6a" stroke-width="3" />
        <text x="-96" y="160" fill="#c9ab72" font-family="Playfair Display, Georgia, serif" font-size="28" transform="rotate(-64 -96 160)">Kay</text>
      </g>
      <g id="${p}-tail-r">
        <path d="${tail(1)}" fill="url(#${p}-loop)" stroke="#b89a6a" stroke-width="3" />
        <text x="70" y="124" fill="#c9ab72" font-family="Playfair Display, Georgia, serif" font-size="28" transform="rotate(64 70 124)">Kay</text>
      </g>
      <g id="${p}-loop-l">
        <path d="${loop(-1)}" fill="url(#${p}-loop)" stroke="#b89a6a" stroke-width="3" />
        <path d="${innerFold(-1)}" fill="#000" opacity="0.55" />
      </g>
      <g id="${p}-loop-r">
        <path d="${loop(1)}" fill="url(#${p}-loop)" stroke="#b89a6a" stroke-width="3" />
        <path d="${innerFold(1)}" fill="#000" opacity="0.55" />
      </g>
      <rect id="${p}-knot" x="-30" y="-34" width="60" height="66" rx="18" fill="#111" stroke="#b89a6a" stroke-width="3" />
    </g>
    </g>
  </g>
  <rect width="${W}" height="${H}" fill="url(#${p}-shine)" mask="url(#${p}-mask)" />
</svg>`;
}

function logoLockup(id, markH, cls = "") {
  return `<div class="lockup ${cls}" id="${id}" style="--mark-h:${markH}px">
  <img class="lockup-mark" id="${id}-mark" src="assets/img/logo.png" alt="" />
  <span class="lockup-word" id="${id}-word">ay</span>
</div>`;
}

const img = (name, ext = "jpg") => `assets/img/${name}.${ext}`;

function build(kind) {
  const { W, H } = formats[kind];
  const L = kind === "landscape";

  const r1 = L
    ? { cx: 960, cy: 400, s: 1.3, wave: "M -120 610 C 280 330, 620 570, 960 400 S 1620 270, 2040 490" }
    : { cx: 540, cy: 760, s: 1.5, wave: "M -120 980 C 160 640, 360 900, 540 760 S 900 560, 1200 820" };
  const r2 = L
    ? { cx: 960, cy: 760, s: 0.9, wave: "M -120 880 C 300 680, 640 870, 960 760 S 1600 640, 2040 840" }
    : { cx: 540, cy: 1340, s: 1.2, wave: "M -120 1500 C 160 1220, 360 1440, 540 1340 S 900 1180, 1200 1400" };

  const cards = ["bouquet", "baccarat", "coco", "watch", "slide", "gown", "bloom-set"];
  const cardPos = L
    ? [
        [250, 420, -6], [480, 400, 3], [710, 430, -2], [960, 395, 4],
        [1210, 430, -3], [1440, 400, 2], [1670, 425, -5],
      ]
    : [
        [330, 330, -5], [750, 320, 4],
        [210, 690, 3], [540, 660, -3], [870, 690, 5],
        [330, 1030, -4], [750, 1020, 3],
      ];
  const cardW = L ? 290 : 300;
  const cardH = L ? 362 : 375;

  const cakes = ["redvelvet", "size8", "surprise", "bento"];
  const cakePos = L
    ? [[330, 430, -4], [740, 410, 3], [1160, 430, -2], [1580, 410, 4]]
    : [[310, 420, -4], [770, 400, 3], [310, 930, 3], [770, 910, -4]];
  const cakeW = L ? 340 : 400;
  const cakeH = L ? 425 : 500;

  const cardEls = (list, pos, w, h, prefix) =>
    list
      .map(
        (n, i) =>
          `<figure class="polaroid" id="${prefix}-${i}" style="left:${pos[i][0] - w / 2}px;top:${pos[i][1] - h / 2}px;width:${w}px;height:${h}px" data-r="${pos[i][2]}"><img src="${img(n)}" alt="" /></figure>`,
      )
      .join("\n");

  const css = `
@font-face { font-family: "Playfair Display"; font-style: normal; font-weight: 500; src: url("assets/fonts/playfair-latin.woff2") format("woff2"); }
@font-face { font-family: Inter; font-style: normal; font-weight: 400; src: url("assets/fonts/inter-latin.woff2") format("woff2"); }
html, body { margin: 0; padding: 0; width: ${W}px; height: ${H}px; overflow: hidden; background: #f9f7f2; }
#root { position: relative; width: ${W}px; height: ${H}px; overflow: hidden; background: #f9f7f2; color: #000; }
.clip { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; overflow: hidden; }
.cam { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; }
.ribbon-svg { position: absolute; left: 0; top: 0; display: block; }
h1, .h1 { margin: 0; font-family: "Playfair Display", Georgia, serif; font-weight: 500; letter-spacing: -0.02em; line-height: 1.02; }
.eyebrow { margin: 0; font-family: Inter, sans-serif; font-size: ${L ? 22 : 26}px; letter-spacing: 0.22em; text-transform: uppercase; color: #6b5430; }
.lockup { display: inline-flex; align-items: flex-end; }
.lockup-mark { height: var(--mark-h); width: auto; display: block; }
.lockup-word { font-family: "Playfair Display", Georgia, serif; font-weight: 500; font-size: calc(var(--mark-h) * 0.78); line-height: 0.8; letter-spacing: -0.04em; margin-left: calc(var(--mark-h) * -0.02); position: relative; top: calc(var(--mark-h) * -0.06); }
.polaroid { position: absolute; margin: 0; padding: 10px; box-sizing: border-box; background: #fff; border-radius: 6px; box-shadow: 0 18px 40px rgba(60, 45, 20, 0.16); }
.polaroid img { width: 100%; height: 100%; object-fit: cover; display: block; border-radius: 2px; }

/* scene 1 */
#hero-frame { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; overflow: hidden; transform-origin: 50% 50%; }
#hero-img { width: 100%; height: 100%; object-fit: cover; object-position: ${L ? "50% 50%" : "44% 50%"}; display: block; transform-origin: 50% 45%; }
#veil { position: absolute; inset: 0; background: #f9f7f2; }
#lock1 { position: absolute; ${L ? "left: 72px; top: 60px;" : "left: 0; top: 70px; width: 1080px; justify-content: center;"} }
#s1-text { position: absolute; ${L ? "left: 140px; top: 330px; width: 640px;" : "left: 0; width: 1080px; top: 1390px; text-align: center;"} }
#s1-h { font-size: ${L ? 128 : 128}px; transform-origin: ${L ? "0% 50%" : "50% 50%"}; }
#s1-sub { margin-top: 30px; font-family: Inter, sans-serif; font-size: ${L ? 30 : 34}px; color: #3d3527; }

/* scene 2 */
#s2-h { position: absolute; left: 0; width: ${W}px; text-align: center; top: ${L ? 860 : 1300}px; font-size: ${L ? 110 : 128}px; transform-origin: 50% 50%; }

/* scene 3 */
#s3-words { position: absolute; left: 0; width: ${W}px; top: ${L ? 700 : 1300}px; display: flex; flex-wrap: wrap; justify-content: center; gap: ${L ? "0 38px" : "0 30px"}; padding: 0 60px; box-sizing: border-box; }
#s3-words .h1 { font-size: ${L ? 86 : 96}px; transform-origin: 50% 60%; }
#s3-h { position: absolute; left: 0; width: ${W}px; text-align: center; top: ${L ? 710 : 1360}px; font-size: ${L ? 92 : 104}px; transform-origin: 50% 50%; }

/* scene 4 */
#s4 { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
#s4-eye { margin-bottom: 22px; }
#s4-h { font-size: ${L ? 104 : 92}px; transform-origin: 50% 50%; }
#s4-prompt { margin-top: 44px; width: ${L ? 900 : 900}px; height: 92px; box-sizing: border-box; padding: 0 38px; display: flex; align-items: center; gap: 18px; border: 1px solid #e4dccb; border-radius: 999px; background: #fff; font-family: Inter, sans-serif; font-size: ${L ? 34 : 36}px; text-align: left; box-shadow: 0 14px 34px rgba(60,45,20,0.08); }
#s4-spark { color: #8d7348; font-size: 34px; }
#s4-caret { display: inline-block; width: 3px; height: 40px; background: #b89a6a; margin-left: 2px; vertical-align: middle; }
#s4-results { margin-top: 44px; display: flex; gap: ${L ? 34 : 26}px; }
.result { width: ${L ? 330 : 290}px; padding: 12px 12px 20px; box-sizing: border-box; background: #fff; border: 1px solid #e4dccb; border-radius: 22px; text-align: left; }
.result img { width: 100%; height: ${L ? 250 : 300}px; object-fit: cover; border-radius: 14px; display: block; }
.result p { margin: 14px 6px 0; font-family: "Playfair Display", Georgia, serif; font-size: ${L ? 28 : 28}px; line-height: 1.15; }
#s4-r0 { position: relative; }
#s4-ring { position: absolute; inset: -6px; border: 3px solid #b89a6a; border-radius: 26px; }

/* scene 5 */
#s5-photo { position: absolute; overflow: hidden; ${L ? "left: 1040px; top: 90px; width: 720px; height: 900px;" : "left: 150px; top: 150px; width: 780px; height: 980px;"} border-radius: 360px 360px 18px 18px; }
#s5-photo img { width: 100%; height: 100%; object-fit: cover; display: block; }
#s5-tag { position: absolute; ${L ? "left: 1100px; top: 820px;" : "left: 210px; top: 1010px;"} padding: 16px 26px; background: #fff; border-radius: 16px; box-shadow: 0 14px 30px rgba(60,45,20,0.14); font-family: Inter, sans-serif; font-size: 28px; }
#s5-tag b { font-family: "Playfair Display", Georgia, serif; font-weight: 500; font-size: 32px; margin-right: 14px; }
#s5-text { position: absolute; ${L ? "left: 140px; top: 300px; width: 860px;" : "left: 0; top: 1240px; width: 1080px; text-align: center;"} }
#s5-h { margin-top: 22px; font-size: ${L ? 100 : 112}px; transform-origin: ${L ? "0% 50%" : "50% 50%"}; }
#s5-sub { margin-top: 30px; font-family: Inter, sans-serif; font-size: ${L ? 32 : 34}px; color: #3d3527; }

/* scene 6 */
#s6-words { position: absolute; left: 0; width: ${W}px; top: ${L ? 790 : 1300}px; display: flex; justify-content: center; gap: ${L ? 44 : 26}px; ${L ? "" : "flex-direction: column; align-items: center;"} }
#s6-words .h1 { font-size: ${L ? 100 : 112}px; transform-origin: 50% 60%; }

/* scene 7 delivery */
#s7 { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
#s7-h { margin-top: 22px; font-size: ${L ? 112 : 100}px; transform-origin: 50% 50%; }
.rate { margin-top: 30px; display: flex; align-items: baseline; justify-content: space-between; width: ${L ? 980 : 900}px; padding: 28px 40px; box-sizing: border-box; background: #fff; border: 1px solid #e4dccb; border-radius: 24px; font-family: Inter, sans-serif; font-size: ${L ? 34 : 34}px; }
.rate b { font-family: "Playfair Display", Georgia, serif; font-weight: 500; font-size: ${L ? 52 : 52}px; }
#s7-note { margin-top: 30px; font-family: Inter, sans-serif; font-size: 30px; color: #3d3527; }

/* finale */
#s8-top { position: absolute; left: 0; width: ${W}px; top: ${L ? 120 : 330}px; display: flex; flex-direction: column; align-items: center; text-align: center; }
#lock2 { transform-origin: 50% 50%; }
#s8-tag { margin-top: ${L ? 34 : 50}px; font-family: Inter, sans-serif; font-size: ${L ? 32 : 38}px; color: #3d3527; }
#s8-url { margin-top: ${L ? 14 : 20}px; font-size: ${L ? 84 : 100}px; color: #8d7348; transform-origin: 50% 50%; }
`;

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${W}, height=${H}" />
    <title>Kay Stores</title>
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js"></script>
    <style>${css}</style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-width="${W}" data-height="${H}" data-duration="${DURATION}">
      <audio id="bed" src="assets/music/bed.mp3" data-start="0" data-duration="${DURATION}" data-volume="0.5" data-track-index="4"></audio>

      <section id="scene-hero" class="clip" data-start="0" data-duration="8.02" data-track-index="1">
        <div class="cam" id="s1-cam">
          <div id="hero-frame"><img id="hero-img" src="${img("hero", "png")}" alt="" /></div>
          <div id="s1-text">
            <h1 id="s1-h">Thoughtful<br />gifts.</h1>
            <p id="s1-sub">Wrapped by hand. Sent with care.</p>
          </div>
          ${logoLockup("lock1", L ? 84 : 100)}
          <div id="veil"></div>
        </div>
      </section>

      <section id="scene-bow" class="clip" data-start="8.02" data-duration="8" data-track-index="1">
        <div class="cam" id="s2-cam">
          ${ribbonSvg("r1", W, H, r1.cx, r1.cy, r1.s, r1.wave)}
          <h1 id="s2-h">${L ? "Beautifully curated." : "Beautifully<br />curated."}</h1>
        </div>
      </section>

      <section id="scene-gifts" class="clip" data-start="16.02" data-duration="13" data-track-index="1">
        <div class="cam" id="s3-cam">
          <div id="s3-cards">${cardEls(cards, cardPos, cardW, cardH, "c")}</div>
          <div id="s3-words">
            <span class="h1" id="w0">Flowers.</span><span class="h1" id="w1">Fragrance.</span><span class="h1" id="w2">Watches.</span><span class="h1" id="w3">Style.</span>
          </div>
          <h1 id="s3-h">For everyone you love.</h1>
        </div>
      </section>

      <section id="scene-ai" class="clip" data-start="29.02" data-duration="11" data-track-index="1">
        <div class="cam" id="s4-cam">
          <div id="s4">
            <p class="eyebrow" id="s4-eye">Kay AI</p>
            <h1 id="s4-h">Not sure what to get?</h1>
            <div id="s4-prompt"><span id="s4-spark">✦</span><span><span id="s4-typed"></span><span id="s4-caret"></span></span></div>
            <div id="s4-results">
              <div class="result" id="s4-r0"><img src="${img("watch")}" alt="" /><p>Sovereign Blue watch</p><div id="s4-ring"></div></div>
              <div class="result" id="s4-r1"><img src="${img("baccarat")}" alt="" /><p>Baccarat Rouge 540</p></div>
              <div class="result" id="s4-r2"><img src="${img("bloom-set")}" alt="" /><p>Lilac Bloom Birthday Set</p></div>
            </div>
          </div>
        </div>
      </section>

      <section id="scene-kitchen" class="clip" data-start="40.02" data-duration="8" data-track-index="1">
        <div class="cam" id="s5-cam">
          <div id="s5-photo"><img id="s5-img" src="${img("bento")}" alt="" /></div>
          <div id="s5-tag"><b>Bento Cake</b>₦13,800</div>
          <div id="s5-text">
            <p class="eyebrow" id="s5-eye">Kay's Kitchen</p>
            <h1 id="s5-h">Cakes for every<br />celebration.</h1>
            <p id="s5-sub">Birthdays, anniversaries, just because.</p>
          </div>
        </div>
      </section>

      <section id="scene-cakes" class="clip" data-start="48.02" data-duration="5" data-track-index="1">
        <div class="cam" id="s6-cam">
          <div id="s6-cards">${cardEls(cakes, cakePos, cakeW, cakeH, "k")}</div>
          <div id="s6-words"><span class="h1" id="v0">Baked.</span><span class="h1" id="v1">Wrapped.</span><span class="h1" id="v2">Delivered.</span></div>
        </div>
      </section>

      <section id="scene-delivery" class="clip" data-start="53.02" data-duration="4" data-track-index="1">
        <div class="cam" id="s7-cam">
          <div id="s7">
            <p class="eyebrow" id="s7-eye">Door delivery</p>
            <h1 id="s7-h">Right to your door.</h1>
            <div class="rate" id="rate0"><span>Abuja &amp; Minna</span><b>₦5,000</b></div>
            <div class="rate" id="rate1"><span>Anywhere else</span><b>₦10,000</b></div>
          </div>
        </div>
      </section>

      <section id="scene-end" class="clip" data-start="57.02" data-duration="${(DURATION - 57.02).toFixed(2)}" data-track-index="1">
        <div class="cam" id="s8-cam">
          ${ribbonSvg("r2", W, H, r2.cx, r2.cy, r2.s, r2.wave)}
          <div id="s8-top">
            ${logoLockup("lock2", L ? 210 : 260)}
            <p id="s8-tag">Thoughtful gifts, beautifully curated.</p>
            <p class="h1" id="s8-url">shoponkay.com</p>
          </div>
        </div>
      </section>
    </div>
    <script>
      const W = ${W}, H = ${H}, L = ${L};
      const tl = gsap.timeline({ paused: true });
      document.querySelectorAll(".polaroid").forEach((el) => gsap.set(el, { rotation: parseFloat(el.dataset.r) }));

      // Lands on the beat: the move finishes exactly at t.
      function slam(sel, t, from = 1.55, dur = 0.2) {
        tl.fromTo(sel, { scale: from, opacity: 0 }, { scale: 1, opacity: 1, duration: dur, ease: "power3.in" }, t - dur);
      }
      function drift(sel, t, until, to = 1.06) {
        tl.fromTo(sel, { scale: 1 }, { scale: to, duration: until - t, ease: "none", immediateRender: false }, t);
      }
      function jolt(cam, t, amt = 14) {
        tl.fromTo(cam, { y: amt }, { y: 0, duration: 0.45, ease: "elastic.out(1, 0.35)", immediateRender: false }, t);
      }
      function drop(sel, t, dy = -90) {
        tl.fromTo(sel, { y: dy, scale: 1.3, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.18, ease: "power3.in" }, t - 0.18);
        tl.fromTo(sel, { y: 0 }, { y: -8, duration: 0.12, ease: "power2.out", yoyo: true, repeat: 1, immediateRender: false }, t);
      }
      function prepRibbon(p) {
        document.querySelectorAll("." + p + "-draw").forEach((el) => {
          const len = Math.ceil(el.getTotalLength());
          el.setAttribute("stroke-dasharray", len + " " + len);
          el.setAttribute("stroke-dashoffset", len);
          el.dataset.len = len;
        });
      }
      function sweep(p, t, dur = 1.1) {
        document.querySelectorAll("." + p + "-draw").forEach((el) => {
          tl.fromTo(el, { attr: { "stroke-dashoffset": +el.dataset.len } }, { attr: { "stroke-dashoffset": 0 }, duration: dur, ease: "power3.inOut" }, t);
        });
      }
      function tie(p, cx, cy, s, t) {
        const at = { svgOrigin: "0 0", smoothOrigin: false };
        tl.fromTo("#" + p + "-loop-l", { ...at, scale: 0, rotation: 50 }, { ...at, scale: 1, rotation: 0, duration: 0.5, ease: "back.out(1.7)" }, t);
        tl.fromTo("#" + p + "-loop-r", { ...at, scale: 0, rotation: -50 }, { ...at, scale: 1, rotation: 0, duration: 0.5, ease: "back.out(1.7)" }, t + 0.06);
        tl.fromTo(["#" + p + "-tail-l", "#" + p + "-tail-r"], { ...at, scaleY: 0 }, { ...at, scaleY: 1, duration: 0.45, ease: "power3.out" }, t + 0.5);
        tl.fromTo("#" + p + "-knot", { ...at, scale: 0 }, { ...at, scale: 1, duration: 0.3, ease: "back.out(3)" }, t + 0.25);
        tl.fromTo("#" + p + "-bow", { attr: { transform: "scale(" + s * 1.08 + ")" } }, { attr: { transform: "scale(" + s + ")" }, duration: 0.5, ease: "elastic.out(1, 0.4)", immediateRender: false }, t + 1);
      }
      function shimmer(p, t, dur = 1.4) {
        tl.fromTo("#" + p + "-shine", { attr: { x1: -900, x2: -500 } }, { attr: { x1: W + 500, x2: W + 900 }, duration: dur, ease: "power1.inOut" }, t);
      }

      // Scene 1 — hero photo opens, logo, headline lands, photo pulls back.
      tl.fromTo("#veil", { opacity: 1 }, { opacity: 0, duration: 1.4, ease: "power2.out" }, 0);
      tl.fromTo("#hero-img", { scale: 1.18 }, { scale: 1.02, duration: 8, ease: "none" }, 0);
      tl.fromTo("#lock1-mark", { clipPath: "inset(100% 0 0 0)" }, { clipPath: "inset(0% 0 0 0)", duration: 0.7, ease: "power3.out" }, 1.02);
      tl.fromTo("#lock1-word", { opacity: 0, x: -14 }, { opacity: 1, x: 0, duration: 0.4, ease: "power3.out" }, 1.52);
      ${
        L
          ? `tl.fromTo("#hero-frame", { x: 0, scale: 1, borderRadius: 0 }, { x: 400, scale: 0.5, borderRadius: 56, duration: 0.9, ease: "power4.inOut" }, 3.02);`
          : `tl.fromTo("#hero-frame", { y: 0, scale: 1, borderRadius: 0 }, { y: -200, scale: 0.6, borderRadius: 56, duration: 0.9, ease: "power4.inOut" }, 3.02);`
      }
      slam("#s1-h", 4.02);
      jolt("#s1-cam", 4.02);
      drift("#s1-h", 4.02, 7.9, 1.06);
      tl.fromTo("#s1-sub", { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.5, ease: "power3.out" }, 5.02);
      tl.to("#s1-cam", { opacity: 0, duration: 0.35, ease: "power2.in" }, 7.62);

      // Scene 2 — silk ribbon sweeps in and ties into a bow.
      prepRibbon("r1");
      sweep("r1", 8.02, 1.2);
      shimmer("r1", 8.6, 1.5);
      tie("r1", ${r1.cx}, ${r1.cy}, ${r1.s}, 10.02);
      shimmer("r1", 11.2, 1.4);
      slam("#s2-h", 12.02);
      jolt("#s2-cam", 12.02);
      drift("#s2-h", 12.02, 16, 1.07);
      tl.fromTo("#s2-cam", { scale: 1 }, { scale: 1.05, duration: 4, ease: "none", immediateRender: false }, 12.02);
      shimmer("r1", 13.6, 1.5);

      // Scene 3 — gifts land on the beat.
      [16.02, 17.02, 17.52, 18.02, 18.52, 19.02, 20.02].forEach((t, i) => drop("#c-" + i, t));
      [21.01, 22.01, 23.02, 23.52].forEach((t, i) => { slam("#w" + i, t, 1.7, 0.16); jolt("#s3-cam", t, 8); });
      tl.to("#s3-words", { y: -40, opacity: 0, duration: 0.3, ease: "power2.in" }, 24.62);
      slam("#s3-h", 25.02);
      drift("#s3-h", 25.02, 29, 1.06);
      tl.fromTo("#s3-cards", { scale: 1 }, { scale: 1.05, duration: 3.9, ease: "none", immediateRender: false }, 25.02);
      [26.02, 27.02, 28.02].forEach((t) => jolt("#s3-cards", t, 10));

      // Scene 4 — Kay AI.
      tl.fromTo("#s4-eye", { opacity: 0 }, { opacity: 1, duration: 0.4 }, 29.3);
      slam("#s4-h", 29.52);
      drift("#s4-h", 29.52, 31.5, 1.04);
      tl.fromTo("#s4-prompt", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.5, ease: "power3.out" }, 31.52);
      const phrase = "A gift for my boyfriend's birthday";
      tl.to({}, {
        duration: 2.4,
        onUpdate() {
          const n = Math.round(this.progress() * phrase.length);
          document.getElementById("s4-typed").textContent = phrase.slice(0, n);
        },
      }, 32.0);
      tl.fromTo("#s4-caret", { opacity: 1 }, { opacity: 0, duration: 0.25, repeat: 13, yoyo: true, ease: "steps(1)" }, 31.6);
      [35.02, 35.52, 36.02].forEach((t, i) =>
        tl.fromTo("#s4-r" + i, { y: 60, opacity: 0, scale: 0.92 }, { y: 0, opacity: 1, scale: 1, duration: 0.22, ease: "power3.in" }, t - 0.22),
      );
      tl.fromTo("#s4-ring", { opacity: 0, scale: 1.08 }, { opacity: 1, scale: 1, duration: 0.3, ease: "power3.out" }, 37.52);
      tl.fromTo("#s4-r0", { scale: 1 }, { scale: 1.04, duration: 0.3, ease: "power3.out", immediateRender: false }, 37.52);
      tl.fromTo("#s4-cam", { scale: 1 }, { scale: 1.04, duration: 6, ease: "none", immediateRender: false }, 34);

      // Scene 5 — Kay's Kitchen.
      tl.fromTo("#s5-photo", { clipPath: "inset(100% 0 0 0)" }, { clipPath: "inset(0% 0 0 0)", duration: 1, ease: "power4.inOut" }, 40.02);
      tl.fromTo("#s5-img", { scale: 1.2 }, { scale: 1.03, duration: 8, ease: "none" }, 40.02);
      tl.fromTo("#s5-eye", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.4, ease: "power3.out" }, 40.52);
      slam("#s5-h", 41.02);
      jolt("#s5-cam", 41.02);
      drift("#s5-h", 41.02, 48, 1.05);
      tl.fromTo("#s5-sub", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.5, ease: "power3.out" }, 42.52);
      tl.fromTo("#s5-tag", { opacity: 0, y: 30, scale: 0.9 }, { opacity: 1, y: 0, scale: 1, duration: 0.25, ease: "power3.in" }, 44.77);

      // Scene 6 — cakes on the beat.
      [48.02, 48.52, 49.02, 49.52].forEach((t, i) => drop("#k-" + i, t));
      [50.02, 51.01, 52.01].forEach((t, i) => { slam("#v" + i, t, 1.7, 0.16); jolt("#s6-cam", t, 8); });
      tl.fromTo("#s6-cards", { scale: 1 }, { scale: 1.05, duration: 3, ease: "none", immediateRender: false }, 50.02);

      // Scene 7 — door delivery.
      tl.fromTo("#s7-eye", { opacity: 0 }, { opacity: 1, duration: 0.3 }, 53.1);
      slam("#s7-h", 53.52);
      tl.fromTo("#rate0", { opacity: 0, x: -60 }, { opacity: 1, x: 0, duration: 0.2, ease: "power3.in" }, 53.82);
      tl.fromTo("#rate1", { opacity: 0, x: 60 }, { opacity: 1, x: 0, duration: 0.2, ease: "power3.in" }, 54.32);
      tl.fromTo("#s7-cam", { scale: 1 }, { scale: 1.05, duration: 3, ease: "none", immediateRender: false }, 54.02);

      // Finale — ribbon ties under the Kay logo.
      prepRibbon("r2");
      sweep("r2", 57.02, 1.0);
      tie("r2", ${r2.cx}, ${r2.cy}, ${r2.s}, 58.02);
      tl.fromTo("#lock2-mark", { clipPath: "inset(100% 0 0 0)", y: 30 }, { clipPath: "inset(0% 0 0 0)", y: 0, duration: 0.8, ease: "power3.out" }, 59.02);
      slam("#lock2-word", 60.02, 1.6);
      jolt("#s8-cam", 60.02);
      shimmer("r2", 60.1, 1.5);
      tl.fromTo("#s8-tag", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.5, ease: "power3.out" }, 60.6);
      slam("#s8-url", 61.52);
      drift("#lock2", 61.52, 68, 1.05);
      drift("#s8-url", 61.52, 68, 1.05);
      shimmer("r2", 63.0, 1.6);
      shimmer("r2", 65.02, 1.6);

      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
`;
  return html;
}

for (const kind of Object.keys(formats)) {
  const out = path.join(here, formats[kind].dir, "index.html");
  fs.writeFileSync(out, build(kind));
  console.log("wrote", out);
}
