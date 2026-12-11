// Builds the storyboard mockups (one HTML file per screen) and renders them to PNG.
//   node docs/native/mockups/build.mjs            # write HTML + render all
//   node docs/native/mockups/build.mjs map feed   # only some screens
// Needs Playwright with Chromium (preinstalled in the cloud sessions).
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const here = dirname(fileURLToPath(import.meta.url));
const imgDir = join(here, '..', 'img');
const A = '../../../assets/';
const F = '../../../fonts/';

const css = `
@font-face{font-family:Rubik;font-weight:400;src:url(${F}rubik-hebrew-400-normal.woff2)}
@font-face{font-family:Rubik;font-weight:700;src:url(${F}rubik-hebrew-700-normal.woff2)}
@font-face{font-family:Rubik;font-weight:800;src:url(${F}rubik-hebrew-800-normal.woff2)}
@font-face{font-family:RubikL;font-weight:400;src:url(${F}rubik-latin-400-normal.woff2)}
@font-face{font-family:RubikL;font-weight:700;src:url(${F}rubik-latin-700-normal.woff2)}
:root{--sky:#dff3fb;--ink:#1d2b4f;--mut:#4b5f8a;--sun:#ffc93c;--coral:#ff6b5b;--mint:#2bb894;--grape:#6c4fd6;--line:#c9e3ef;--sea:#7cc8ee}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:393px;height:852px;overflow:hidden}
body{font-family:Rubik,RubikL,system-ui,sans-serif;color:var(--ink);background:var(--sky);position:relative;direction:rtl}
.status{position:absolute;top:0;left:0;right:0;height:54px;display:flex;align-items:center;justify-content:space-between;padding:0 34px;font:700 17px RubikL;direction:ltr;z-index:50}
.island{position:absolute;top:11px;left:50%;transform:translateX(-50%);width:124px;height:36px;background:#000;border-radius:20px;z-index:51}
.homebar{position:absolute;bottom:8px;left:50%;transform:translateX(-50%);width:139px;height:5px;border-radius:3px;background:#1d2b4f;opacity:.85;z-index:51}
.dark .status{color:#fff}.dark .homebar{background:#fff}
.screen{position:absolute;inset:0;padding:58px 16px 34px;display:flex;flex-direction:column}
.top{display:flex;align-items:center;justify-content:space-between;height:56px;flex:none}
.rb{width:56px;height:56px;border-radius:50%;background:#fff;box-shadow:0 4px 0 var(--line);display:grid;place-items:center}
.rb img{width:36px}.rb svg{width:30px;height:30px}
.pill{background:#fff;border-radius:28px;padding:8px 16px;font-weight:700;font-size:18px;box-shadow:0 4px 0 var(--line);display:flex;gap:8px;align-items:center}
.steps{display:flex;gap:8px;align-items:center}
.steps i{width:30px;height:12px;border-radius:6px;background:#fff;border:2px solid var(--line)}
.steps i.on{background:var(--mint);border-color:var(--mint)}
.steps i.now{background:var(--sun);border-color:var(--sun)}
.big{font-weight:800}
.card{background:#fff;border-radius:28px;box-shadow:0 6px 0 var(--line)}
.btn{height:72px;border-radius:26px;background:var(--mint);color:#fff;font-weight:800;font-size:26px;display:flex;align-items:center;justify-content:center;gap:12px;box-shadow:0 6px 0 #1d8f72}
.btn.coral{background:var(--coral);box-shadow:0 6px 0 #d4493a}
.btn.grape{background:var(--grape);box-shadow:0 6px 0 #4a33a8}
.btn svg{width:34px;height:34px}
.spk{width:58px;height:58px;border-radius:50%;background:var(--sun);display:grid;place-items:center;box-shadow:0 4px 0 #e3a912}
.spk svg{width:30px;height:30px}
.bubble{position:relative;background:#fff;border-radius:22px;padding:12px 16px;font-size:20px;font-weight:700;box-shadow:0 4px 0 var(--line)}
.mon{filter:drop-shadow(0 8px 6px rgba(29,43,79,.18))}
.tile{background:#fff;border-radius:22px;box-shadow:0 6px 0 var(--line);display:grid;place-items:center;font-weight:800;font-size:50px;height:88px}
.slot{border:4px dashed #9cc7dc;border-radius:22px;display:grid;place-items:center;font-weight:800;font-size:50px;height:88px;background:rgba(255,255,255,.5)}
.slot.full{border:4px solid var(--mint);background:#e8fbf4}
.parent{background:#f6f7fb}
.parent .screen{padding-top:60px}
.ph1{font-size:28px;font-weight:800}
.small{font-size:15px;color:var(--mut)}
.row{display:flex;align-items:center;justify-content:space-between;padding:14px 16px;border-bottom:1px solid #e7eaf2;font-size:17px}
.row:last-child{border-bottom:0}
.tog{width:51px;height:31px;border-radius:16px;background:#d6dbe6;position:relative;flex:none}
.tog::after{content:'';position:absolute;top:2px;right:2px;width:27px;height:27px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3)}
.tog.on{background:#34c759}.tog.on::after{right:auto;left:2px}
.seg{display:flex;background:#e9ecf3;border-radius:10px;padding:2px}
.seg span{padding:6px 14px;border-radius:8px;font-size:16px}
.seg span.on{background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.15);font-weight:700}
.glow{box-shadow:0 0 0 6px rgba(255,201,60,.7),0 6px 0 var(--line)}
.wob{transform:rotate(-6deg);border:4px solid var(--sun)}
.tag{position:absolute;background:var(--ink);color:#fff;font-size:13px;padding:4px 10px;border-radius:10px;font-weight:700}
`;

const ic = {
  play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>',
  spk: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z" fill="#1d2b4f"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="#1d2b4f" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>',
  mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3" fill="#fff"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z" fill="none" stroke="#4b5f8a" stroke-width="2"/><path d="M19.4 13a7.5 7.5 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7.5 7.5 0 0 0-1.7-1L15 3.5h-4l-.4 2.5a7.5 7.5 0 0 0-1.7 1l-2.4-1-2 3.4L6.6 11a7.5 7.5 0 0 0 0 2l-2 1.6 2 3.4 2.4-1a7.5 7.5 0 0 0 1.7 1l.4 2.5h4l.4-2.5a7.5 7.5 0 0 0 1.7-1l2.4 1 2-3.4z" fill="none" stroke="#4b5f8a" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  book: '<svg viewBox="0 0 24 24"><path d="M4 5c3-1.5 5.5-1.5 8 0v15c-2.5-1.5-5-1.5-8 0zM20 5c-3-1.5-5.5-1.5-8 0v15c2.5-1.5 5-1.5 8 0z" fill="#ff6b5b" stroke="#c94436" stroke-width="1.4" stroke-linejoin="round"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="10" rx="2.5" fill="#8a97b8"/><path d="M8 10V7.5a4 4 0 0 1 8 0V10" stroke="#8a97b8" stroke-width="2.4" fill="none"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="#fff" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  ear: '<svg viewBox="0 0 24 24"><path d="M7 9a5 5 0 0 1 10 0c0 3-3 4-3 7a3 3 0 0 1-5.5 1.5" stroke="#1d2b4f" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M10 10a2 2 0 0 1 4 0" stroke="#1d2b4f" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>',
  drum: '<svg viewBox="0 0 64 64"><ellipse cx="32" cy="22" rx="24" ry="9" fill="#fff4d6" stroke="#c98a12" stroke-width="3"/><path d="M8 22v20c0 5 11 9 24 9s24-4 24-9V22" fill="#ff6b5b" stroke="#c94436" stroke-width="3"/><path d="M14 30l8 18M26 32l6 18M38 32l-6 18M50 30l-8 18" stroke="#ffd966" stroke-width="2.5"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" stroke="#1d2b4f" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
const img = (n, style = '', cls = '') => `<img class="${cls}" src="${A}${n}.webp" style="${style}" alt="">`;
const word = (id, style = '') => `<img src="${A}words/${id}.webp" style="${style}" alt="">`;
const home = `<div class="rb">${img('house')}</div>`;
const steps = (on, now, n = 3) => `<div class="steps">${Array.from({ length: n }, (_, k) => `<i class="${k < on ? 'on' : k === now ? 'now' : ''}"></i>`).join('')}</div>`;
const spk = (style = '') => `<div class="spk" style="${style}">${ic.spk}</div>`;
const gameTop = (on, now) => `<div class="top">${home}${steps(on, now, 5)}${spk('width:56px;height:56px')}</div>`;

const screens = {
  // ---------- first run ----------
  welcome: { bg: 'linear-gradient(#bfe8fb,#e8f7fd 60%,#c8efd9)', body: `
    <div style="position:absolute;inset:0;overflow:hidden">
      <svg width="393" height="852" style="position:absolute;inset:0">
        <circle cx="70" cy="150" r="5" fill="#fff"/><circle cx="330" cy="200" r="7" fill="#fff"/><circle cx="300" cy="120" r="4" fill="#fff"/>
        <ellipse cx="196" cy="760" rx="300" ry="120" fill="#9fdcb2"/>
      </svg></div>
    <div class="screen" style="align-items:center">
      <div style="height:90px"></div>
      <div class="bubble" style="font-size:26px;padding:16px 22px;margin-bottom:6px">שָׁלוֹם! אֲנִי זוּזִי 👋</div>
      <svg width="30" height="18" style="margin-top:-2px"><path d="M0 0h30L15 18z" fill="#fff"/></svg>
      ${img('monster-happy', 'width:270px;margin-top:10px', 'mon')}
      <div style="flex:1"></div>
      <div class="btn" style="width:150px;height:150px;border-radius:50%;margin-bottom:60px">${ic.play.replace('<svg', '<svg style="width:80px;height:80px"')}</div>
      <div class="small" style="position:absolute;bottom:44px;left:20px;display:flex;gap:6px;align-items:center">${ic.gear.replace('<svg', '<svg width="22" height="22"')} הורים</div>
    </div>` },

  setup: { parent: true, body: `
    <div class="screen">
      <div class="ph1" style="margin:10px 4px 4px">שלום להורה 👋</div>
      <p class="small" style="margin:0 4px 14px">שלוש שאלות קצרות, ואז נותנים את הטלפון לילד. אפשר לשנות הכול אחר כך.</p>
      <div class="card" style="box-shadow:none;border-radius:14px;margin-bottom:14px">
        <div class="row"><span>שם הילד/ה</span><span style="color:#1d2b4f;font-weight:700">נוֹעָה</span></div>
        <div class="row"><span>גיל</span><div class="seg"><span>4</span><span class="on">5</span><span>6</span></div></div>
        <div class="row" style="display:block"><div style="margin-bottom:10px">מאיפה מתחילים?</div>
          <div class="seg" style="justify-content:space-between"><span class="on">מההתחלה</span><span>מכיר/ה אותיות</span><span>קורא/ת הברות</span></div></div>
      </div>
      <div class="card" style="box-shadow:none;border-radius:14px;margin-bottom:14px">
        <div class="row"><span>זמן משחק ביום</span><span style="color:var(--mut)">10 דקות ›</span></div>
        <div class="row"><span>קריאה בקול (זיהוי דיבור)</span><div class="tog"></div></div>
      </div>
      <p class="small" style="margin:0 4px">השם משמש רק בתוך המכשיר: זוזי פונה לילד בשמו, ו"השם שלי" היא אחת המילים הראשונות שהילד בונה. אין חשבון, אין שרת, אין אנליטיקה.</p>
      <div style="flex:1"></div>
      <div class="btn grape" style="font-size:22px;height:60px;border-radius:16px">סיום, אפשר לתת לילד</div>
    </div>` },

  // ---------- map & session ----------
  map: { bg: 'linear-gradient(#bfe8fb,#7cc8ee 30%,#5bb6e6)', body: `
    <svg width="393" height="852" style="position:absolute;inset:0">
      <path d="M120 640 C 60 580, 300 540, 270 470 S 90 390, 140 320 S 330 240, 250 170" stroke="#fff" stroke-width="6" stroke-dasharray="2 14" stroke-linecap="round" fill="none" opacity=".9"/>
      ${[[120, 630, 1], [270, 470, 1], [140, 320, 0.4], [255, 165, 0.4]].map(([x, y, o], k) => `
        <g opacity="${o}"><ellipse cx="${x}" cy="${y + 26}" rx="92" ry="30" fill="#3a9fd4" opacity=".5"/>
        <ellipse cx="${x}" cy="${y + 12}" rx="86" ry="32" fill="#f3d9a4"/><ellipse cx="${x}" cy="${y}" rx="80" ry="28" fill="${['#7fd38b', '#8fd99a', '#9bdba5', '#a5dfae'][k]}"/></g>`).join('')}
      <circle cx="70" cy="606" r="12" fill="#2c8a4a"/><rect x="66" y="606" width="6" height="18" fill="#8a5a2b"/>
      <circle cx="325" cy="446" r="14" fill="#2c8a4a"/><rect x="321" y="446" width="7" height="20" fill="#8a5a2b"/>
    </svg>
    <div style="position:absolute;left:84px;top:668px" class="pill">אַ בָּ מָ ✓</div>
    <div style="position:absolute;left:112px;top:290px" class="rb">${ic.lock}</div>
    <div style="position:absolute;left:227px;top:136px" class="rb">${ic.lock}</div>
    <div style="position:absolute;left:216px;top:388px;text-align:center">${img('monster-happy', 'width:110px', 'mon')}</div>
    <div style="position:absolute;left:236px;top:510px" class="pill">לָ לִ לֵ</div>
    <div class="screen">
      <div class="top"><div class="rb">${ic.book}</div><div class="pill" style="font-size:20px">אִי הַצְּלִילִים</div><div class="rb" style="opacity:.75">${ic.gear}</div></div>
      <div style="flex:1"></div>
      <div class="btn coral" style="height:84px;font-size:30px">${ic.play} יוֹצְאִים לַדֶּרֶךְ</div>
    </div>` },

  journey: { bg: 'linear-gradient(#e8f7fd,#c8efd9)', body: `
    <div class="screen">
      <div class="top">${home}<div class="pill">הַמַּסָּע שֶׁל הַיּוֹם</div><div style="width:56px"></div></div>
      <div style="position:relative;flex:1">
        <svg width="361" height="560" style="position:absolute;top:10px">
          <path d="M280 60 C 80 80, 80 200, 180 230 S 300 360, 120 430 S 160 520, 260 520" stroke="#fff" stroke-width="22" fill="none" stroke-linecap="round"/>
          <path d="M280 60 C 80 80, 80 200, 180 230 S 300 360, 120 430 S 160 520, 260 520" stroke="#f0d79c" stroke-width="14" fill="none" stroke-linecap="round" stroke-dasharray="1 0"/>
        </svg>
        <div style="position:absolute;right:20px;top:20px;width:100px;height:100px;border-radius:50%;background:var(--sun);display:grid;place-items:center;box-shadow:0 6px 0 #e3a912;font-size:46px;font-weight:800">מְ</div>
        <div style="position:absolute;right:0;top:124px;font-weight:700;font-size:16px;width:140px;text-align:center">חימום</div>
        <div style="position:absolute;left:120px;top:190px;width:100px;height:100px;border-radius:50%;background:#c9b8ff;display:grid;place-items:center;box-shadow:0 6px 0 #9a83e8;font-size:46px;font-weight:800">לָ</div>
        <div style="position:absolute;left:100px;top:294px;font-weight:700;font-size:16px;width:140px;text-align:center">צליל חדש</div>
        <div style="position:absolute;left:50px;top:380px;width:100px;height:100px;border-radius:50%;background:#9fe3d0;display:grid;place-items:center;box-shadow:0 6px 0 #5fbfa5">${img('icon-bubbles', 'width:70px')}</div>
        <div style="position:absolute;left:30px;top:484px;font-weight:700;font-size:16px;width:140px;text-align:center">משחק</div>
        <div style="position:absolute;left:228px;top:470px;font-size:64px">🎁</div>
        <div style="position:absolute;right:130px;top:40px">${img('monster-happy', 'width:86px', 'mon')}</div>
      </div>
      <div class="btn" style="height:84px;font-size:30px">${ic.play} מַתְחִילִים</div>
    </div>` },

  starts: { body: `
    <div class="screen">
      ${gameTop(2, 2)}
      <div style="display:flex;align-items:center;gap:10px;margin-top:8px">
        ${img('monster-happy', 'width:92px', 'mon')}
        <div class="bubble" style="flex:1">מֵם אוֹמֶרֶת <b style="font-size:26px">מְ</b>. מָה מַתְחִיל בְּ־מְ?</div>
      </div>
      <div style="margin:18px auto 10px;width:170px;height:170px;border-radius:50%;background:var(--sun);display:grid;place-items:center;font-size:110px;font-weight:800;box-shadow:0 8px 0 #e3a912">מ</div>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-top:20px">
        <div class="card" style="height:150px;display:grid;place-items:center">${word('sus', 'width:100px')}</div>
        <div class="card" style="height:150px;display:grid;place-items:center">${word('mayim', 'width:100px')}</div>
        <div class="card" style="height:150px;display:grid;place-items:center">${word('dag', 'width:100px')}</div>
      </div>
      <p class="small" style="text-align:center;margin-top:16px">שלוש תמונות בלבד, בלי טקסט. המילה הכתובה מופיעה רק אחרי הבחירה.</p>
    </div>` },

  slide: { bg: 'linear-gradient(#efe9ff,#dff3fb)', body: `
    <div class="screen">
      ${gameTop(1, 1)}
      <div class="bubble" style="margin-top:8px;text-align:center">גִּרְרוּ אֶת הָאוֹת לַמַּגְלֵשָׁה!</div>
      <div style="position:relative;flex:1">
        <svg width="361" height="520" style="position:absolute;top:0">
          <path d="M70 70 C 140 70, 160 230, 300 260" stroke="#ff9f8f" stroke-width="40" fill="none" stroke-linecap="round"/>
          <path d="M70 70 C 140 70, 160 230, 300 260" stroke="#ffc4b8" stroke-width="22" fill="none" stroke-linecap="round"/>
          <rect x="40" y="70" width="12" height="230" fill="#c94436" rx="6"/>
          <path d="M150 120l20 10-20 10" stroke="#1d2b4f" stroke-width="4" fill="none" stroke-linecap="round" opacity=".5"/>
        </svg>
        <div class="tile" style="position:absolute;left:30px;top:10px;width:96px;height:96px;font-size:64px;border:4px solid var(--grape)">ל</div>
        <div style="position:absolute;right:6px;top:250px;width:120px;height:120px;border-radius:50%;background:#fff;border:5px dashed var(--grape);display:grid;place-items:center"><svg width="80" height="90" viewBox="0 0 80 90"><circle cx="40" cy="34" r="24" fill="none" stroke="#6c4fd6" stroke-width="4" stroke-dasharray="4 6"/><path d="M22 72h36M40 72v14" stroke="#6c4fd6" stroke-width="7" stroke-linecap="round"/></svg></div>
        <div style="position:absolute;right:12px;top:380px;font-weight:700;color:var(--grape);width:110px;text-align:center">קָמָץ</div>
        <div style="position:absolute;left:20px;top:330px;text-align:center">
          <div style="width:140px;height:140px;border-radius:32px;background:var(--mint);color:#fff;display:grid;place-items:center;font-size:96px;font-weight:800;box-shadow:0 8px 0 #1d8f72">לָ</div>
          <div style="font-weight:800;font-size:22px;margin-top:12px">"לָ" 🔊</div>
        </div>
        <div style="position:absolute;left:150px;top:420px">${img('monster-oh', 'width:84px', 'mon')}</div>
      </div>
    </div>` },

  feed: { bg: 'linear-gradient(#f3eeff,#e3d9ff)', body: `
    <div class="screen">
      ${gameTop(3, 3)}
      <div style="display:flex;align-items:center;gap:12px;margin-top:6px">
        <div class="card" style="width:110px;height:110px;display:grid;place-items:center">${word('banana', 'width:88px')}</div>
        <div class="bubble" style="flex:1">אֲנִי רוֹצָה <b>בָּנָנָה</b>! 🍽</div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:20px">
        <div class="slot full">בָּ</div><div class="slot full">נָ</div><div class="slot"></div>
      </div>
      <div style="text-align:center;margin-top:10px;position:relative">
        ${img('monster-oh', 'width:230px', 'mon')}
        <div class="tag" style="left:20px;top:30px">פה פתוח: מחכה להברה הבאה</div>
      </div>
      <div style="flex:1"></div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px">
        <div class="tile">דֶּ</div><div class="tile">נָה</div><div class="tile">לִי</div>
      </div>
    </div>` },

  bubbles: { bg: 'linear-gradient(#dff3fb,#bfe6f7)', body: `
    <div class="screen">
      ${gameTop(2, 2)}
      <div style="display:flex;align-items:center;gap:12px;margin-top:6px">
        ${spk('width:72px;height:72px')}
        <div class="bubble" style="flex:1">פַּצְּצוּ כָּל <b style="font-size:26px">בָּ</b>!</div>
        <div class="pill">${img('bubble-pink', 'width:26px')} 2/3</div>
      </div>
      <div style="position:relative;flex:1">
        ${[['bubble-blue', 30, 40, 'בָּ'], ['bubble-green', 200, 10, 'בִּ'], ['bubble-pink', 120, 170, 'דָּ'], ['bubble-blue', 250, 230, 'בָּ'], ['bubble-green', 20, 300, 'בּוּ'], ['bubble-pink', 160, 380, 'מָ'], ['bubble-blue', 260, 450, 'גָּ']].map(([b, x, y, t]) =>
          `<div style="position:absolute;left:${x}px;top:${y}px;width:104px;height:104px">${img(b, 'width:104px;position:absolute')}<div style="position:absolute;inset:0;display:grid;place-items:center;font-size:44px;font-weight:800">${t}</div></div>`).join('')}
        <div style="position:absolute;left:20px;top:130px;font-size:40px">✨</div>
        <div class="tag" style="left:110px;top:520px">איטי, בלי תותח, בלי טיימר</div>
      </div>
    </div>` },

  build: { body: `
    <div class="screen">
      ${gameTop(3, 3)}
      <div style="display:flex;align-items:center;justify-content:center;gap:16px;margin-top:10px">
        <div class="card" style="width:150px;height:150px;display:grid;place-items:center">${word('dag', 'width:120px')}</div>
        ${spk()}
      </div>
      <div style="display:grid;grid-template-columns:repeat(2,110px);gap:14px;justify-content:center;margin-top:30px">
        <div class="slot full">דָּ</div><div class="slot"></div>
      </div>
      <div style="text-align:center;margin-top:16px">${img('monster-happy', 'width:120px', 'mon')}</div>
      <div style="flex:1"></div>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px">
        <div class="tile">ג</div><div class="tile">ס</div><div class="tile">ל</div><div class="tile" style="visibility:hidden"></div>
      </div>
      <p class="small" style="text-align:center;margin-top:12px">אריחי הברה (אות + ניקוד) ואות סוגרת. נגיעה באריח משמיעה את הצליל שלו.</p>
    </div>` },

  hint: { body: `
    <div class="screen">
      ${gameTop(3, 3)}
      <div style="display:flex;align-items:center;justify-content:center;gap:16px;margin-top:10px">
        <div class="card" style="width:150px;height:150px;display:grid;place-items:center">${word('dag', 'width:120px')}</div>
        ${spk()}
      </div>
      <div style="display:grid;grid-template-columns:repeat(2,110px);gap:14px;justify-content:center;margin-top:30px">
        <div class="slot full">דָּ</div><div class="slot" style="border-color:var(--sun)"></div>
      </div>
      <div style="display:flex;align-items:center;gap:8px;justify-content:center;margin-top:16px">
        ${img('monster-oh', 'width:110px', 'mon')}
        <div class="bubble">כִּמְעַט! תַּקְשִׁיבוּ: דָּ־<b>ג</b>…</div>
      </div>
      <div style="flex:1"></div>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px">
        <div class="tile glow">ג</div><div class="tile wob">ס</div><div class="tile" style="opacity:.35">ל</div><div class="tile" style="visibility:hidden"></div>
      </div>
      <div style="display:flex;gap:8px;justify-content:center;margin-top:12px">
        <span class="pill" style="font-size:14px">טעות 1: הדגשת הצליל</span><span class="pill" style="font-size:14px">טעות 2: האריח הנכון זוהר</span>
      </div>
    </div>` },

  clap: { bg: 'linear-gradient(#fff6dc,#ffe7b8)', body: `
    <div class="screen">
      ${gameTop(1, 1)}
      <div class="bubble" style="margin-top:8px;text-align:center">כַּמָּה פְּעָמִים מְתוֹפְפִים? <b>בָּ־נָ־נָה</b></div>
      <div class="card" style="width:170px;height:170px;margin:22px auto 0;display:grid;place-items:center">${word('banana', 'width:140px')}</div>
      <div style="display:flex;gap:18px;justify-content:center;margin-top:26px">
        ${[1, 1, 0].map((on) => `<div style="width:44px;height:44px;border-radius:50%;background:${on ? 'var(--coral)' : '#fff'};border:4px solid var(--coral)"></div>`).join('')}
      </div>
      <div style="flex:1;display:flex;align-items:flex-end;justify-content:center;gap:10px;position:relative">
        ${img('monster-happy', 'width:120px;margin-bottom:30px', 'mon')}
        <div style="width:190px;height:190px">${ic.drum.replace('<svg', '<svg width="190" height="190"')}</div>
      </div>
      <p class="small" style="text-align:center;margin-top:6px">בלי אותיות בכלל: מודעות פונולוגית. תיפוף לכל הברה.</p>
    </div>` },

  read: { bg: 'linear-gradient(#e3fbef,#c8efd9)', body: `
    <div class="screen">
      ${gameTop(2, 2)}
      <div class="bubble" style="margin-top:8px;text-align:center">קִרְאוּ לִי אֶת הַמִּלָּה!</div>
      <div class="card" style="margin-top:20px;padding:26px 0 18px;text-align:center">
        <div style="font-size:110px;font-weight:800;line-height:1.2">דָּג</div>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:6px"><span class="pill" style="background:#f1ecff">דָּ</span><span class="pill" style="background:#f1ecff">ג</span></div>
      </div>
      <div style="display:flex;align-items:center;justify-content:center;gap:16px;margin-top:18px">
        ${img('monster-oh', 'width:150px', 'mon')}
        <div style="display:flex;flex-direction:column;gap:8px">${[0, 1, 2].map((k) => `<div style="height:10px;width:${40 + k * 18}px;border-radius:5px;background:var(--mint);opacity:${1 - k * .25}"></div>`).join('')}</div>
      </div>
      <div style="flex:1"></div>
      <div style="display:flex;gap:12px;align-items:center">
        <div class="btn coral" style="flex:1;height:96px;border-radius:48px;font-size:28px">${ic.mic} מַקְשִׁיבָה…</div>
        ${spk('width:72px;height:72px')}
      </div>
      <div style="text-align:center;margin-top:12px;line-height:1.5" class="small">הורה: לחיצה ארוכה על זוזי = "קרא נכון"<br>אחרי 3 ניסיונות קוראים ביחד</div>
    </div>` },

  gate: { bg: 'linear-gradient(#bfe8fb,#7cc8ee 55%,#5bb6e6)', body: `
    <svg width="393" height="852" style="position:absolute;inset:0">
      <rect x="0" y="560" width="393" height="292" fill="#5bb6e6"/>
      <ellipse cx="40" cy="560" rx="90" ry="40" fill="#7fd38b"/><ellipse cx="360" cy="560" rx="90" ry="40" fill="#a5dfae"/>
      ${[0, 1, 2, 3, 4].map((k) => `<rect x="${80 + k * 48}" y="548" width="40" height="22" rx="5" fill="${k < 3 ? '#c98a4b' : 'none'}" stroke="#8a5a2b" stroke-width="3" stroke-dasharray="${k < 3 ? '0' : '6 5'}"/>`).join('')}
    </svg>
    <div class="screen">
      <div class="top">${home}<div class="pill">הַגֶּשֶׁר אֶל הָאִי הַבָּא</div><div style="width:56px"></div></div>
      <div style="display:flex;align-items:center;gap:6px;margin-top:6px">
        ${img('dragon', 'width:130px', 'mon')}
        <div class="bubble" style="flex:1">עוֹד שְׁנֵי קְרָשִׁים! אֵיפֹה <b>לִ</b>?</div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-top:40px">
        <div class="tile" style="height:110px;font-size:60px">לָ</div><div class="tile" style="height:110px;font-size:60px">לִ</div><div class="tile" style="height:110px;font-size:60px">מִ</div>
      </div>
      <div style="position:absolute;left:4px;top:470px">${img('monster-happy', 'width:80px', 'mon')}</div>
      <div style="flex:1"></div>
      <p style="text-align:center;color:#fff;font-weight:700;font-size:16px;text-shadow:0 1px 2px rgba(0,0,0,.3)">הדרקון לא בוס: הוא חבר ששומר על הגשר. כל תשובה מוסיפה קרש.</p>
    </div>` },

  story: { bg: '#fffaf0', body: `
    <div class="screen">
      <div class="top">${home}<div class="pill">📖 סִפּוּר</div>${spk('width:56px;height:56px')}</div>
      <div class="card" style="margin-top:12px;height:300px;display:grid;place-items:center;background:linear-gradient(#bfe6f7,#7cc8ee);position:relative;overflow:hidden">
        <svg width="361" height="300" style="position:absolute;inset:0"><path d="M0 210 Q 90 180 180 210 T 361 210 V300 H0z" fill="#5bb6e6"/></svg>
        ${word('dag', 'width:150px;position:relative;top:30px')}
        ${img('monster-happy', 'width:90px;position:absolute;right:16px;top:20px', 'mon')}
      </div>
      <div style="display:flex;gap:14px;justify-content:center;flex-wrap:wrap;margin-top:30px;font-size:64px;font-weight:800;line-height:1.3">
        <span style="background:var(--sun);border-radius:18px;padding:0 12px">דָּג</span><span style="color:#8a97b8">בַּמַּיִם</span>
      </div>
      <p class="small" style="text-align:center;margin-top:10px">המילה הנקראת מודגשת (קריוקי). נגיעה במילה משמיעה אותה.</p>
      <div style="flex:1"></div>
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div class="rb">${ic.back}</div>
        <div class="steps"><i class="on"></i><i class="now"></i><i></i></div>
        <div class="rb" style="transform:scaleX(-1)">${ic.back}</div>
      </div>
    </div>` },

  reward: { bg: 'radial-gradient(circle at 50% 35%,#fff6c9,#ffd36b 70%)', body: `
    <svg width="393" height="852" style="position:absolute;inset:0">${Array.from({ length: 14 }, (_, k) => `<rect x="${(k * 53) % 380}" y="${80 + (k * 97) % 300}" width="10" height="16" rx="3" fill="${['#ff6b5b', '#6c4fd6', '#2bb894', '#fff'][k % 4]}" transform="rotate(${k * 25} ${(k * 53) % 380} ${80 + (k * 97) % 300})"/>`).join('')}</svg>
    <div class="screen" style="align-items:center">
      <div style="height:30px"></div>
      <div class="big" style="font-size:40px">כׇּל הַכָּבוֹד, נוֹעָה!</div>
      <div style="margin-top:24px;width:210px;height:210px;border-radius:50%;background:#fff;border:8px solid #fff;box-shadow:0 0 0 6px var(--coral),0 10px 20px rgba(0,0,0,.15);display:grid;place-items:center;transform:rotate(-8deg)">${word('dag', 'width:160px')}</div>
      <div class="pill" style="margin-top:20px;font-size:22px">מַדְבֵּקָה חֲדָשָׁה: דָּג</div>
      <div class="card" style="margin-top:26px;width:100%;padding:14px;display:grid;grid-template-columns:repeat(5,1fr);gap:10px">
        ${['banana', 'sus', 'pil', 'dag', '', '', '', '', '', ''].map((w, k) => `<div style="aspect-ratio:1;border-radius:50%;background:${w ? '#fff3e8' : '#eef3f8'};border:3px ${w ? 'solid #ffb3a7' : 'dashed #c9d6e3'};display:grid;place-items:center">${w ? word(w, 'width:70%') : ''}</div>`).join('')}
      </div>
      <div style="flex:1"></div>
      <div class="btn" style="width:100%">${ic.play} הַלְאָה</div>
    </div>` },

  sleep: { dark: true, bg: 'linear-gradient(#1d2b6f,#3b3f9a 60%,#6c4fd6)', body: `
    <svg width="393" height="852" style="position:absolute;inset:0">
      ${Array.from({ length: 22 }, (_, k) => `<circle cx="${(k * 71) % 393}" cy="${70 + (k * 43) % 420}" r="${1.5 + (k % 3)}" fill="#fff" opacity=".8"/>`).join('')}
      <circle cx="300" cy="150" r="46" fill="#fff4c2"/><circle cx="320" cy="135" r="42" fill="#2a347c"/>
      <ellipse cx="196" cy="820" rx="320" ry="170" fill="#2b2f74"/>
    </svg>
    <div class="screen" style="align-items:center;color:#fff">
      <div style="height:150px"></div>
      <div class="big" style="font-size:32px;text-align:center">זוּזִי הָלְכָה לִישֹׁן</div>
      <div style="font-size:20px;margin-top:8px;opacity:.9">נִפָּגֵשׁ מָחָר! 🌙</div>
      <div style="position:relative;margin-top:40px;filter:brightness(.7) saturate(.8)">${img('monster-happy', 'width:220px', 'mon')}
        <svg width="220" height="215" style="position:absolute;left:0;top:0"><circle cx="75" cy="76" r="22" fill="#b98ff0"/><circle cx="141" cy="76" r="22" fill="#b98ff0"/><path d="M58 78q17 12 34 0M124 78q17 12 34 0" stroke="#2a2550" stroke-width="5" fill="none" stroke-linecap="round"/></svg>
        <div style="position:absolute;left:-10px;top:-20px;font-size:40px;font-weight:800;opacity:.9">ז<span style="font-size:28px">ז</span><span style="font-size:20px">ז</span></div></div>
      <div style="flex:1"></div>
      <div class="card" style="width:100%;padding:14px 18px;background:rgba(255,255,255,.14);box-shadow:none;color:#fff;display:flex;gap:10px;align-items:center">
        <span style="font-size:26px">📖</span><span style="font-size:16px;flex:1">היום: לָ לִ לֵ, 4 מילים חדשות, 8 דקות</span>
      </div>
      <div style="margin-top:12px;font-size:15px;opacity:.75;display:flex;gap:6px;align-items:center">${ic.lock.replace('<svg', '<svg width="18" height="18"')} עוד סיבוב (להורים)</div>
    </div>` },

  lab: { body: `
    <div class="screen">
      <div class="top">${home}<div class="pill">🧪 הַסַּדְנָה</div>${img('monster-happy', 'width:56px', 'mon')}</div>
      <div class="card" style="margin-top:8px;height:120px;display:flex;align-items:center;justify-content:center;font-size:64px;font-weight:800;gap:4px">אַ<span>בָּ</span><span style="color:var(--grape)">א</span><span style="width:3px;height:56px;background:var(--grape);border-radius:2px"></span></div>
      <div style="display:flex;gap:10px;margin-top:12px">
        <div class="btn" style="flex:2.2;height:62px;font-size:22px">🔊 הַשְׁמִיעוּ</div>
        <div class="card" style="flex:1;height:62px;display:grid;place-items:center;font-size:26px">⌫</div>
        <div class="card" style="flex:1;height:62px;display:grid;place-items:center;font-size:20px;font-weight:700">שְׁמִי</div>
      </div>
      <div class="card" style="margin-top:12px;padding:10px;display:flex;gap:6px;justify-content:space-between;box-shadow:none;background:#efe9ff">
        ${['א', 'אָ', 'אַ', 'אִ', 'אֵ', 'אֶ', 'אֹ', 'אוּ'].map((t, k) => `<div style="flex:1;height:52px;border-radius:14px;background:${k === 0 ? 'var(--grape)' : '#fff'};color:${k === 0 ? '#fff' : 'var(--ink)'};display:grid;place-items:center;font-size:28px;font-weight:800">${t}</div>`).join('')}
      </div>
      <div style="flex:1"></div>
      <div style="display:grid;grid-template-columns:repeat(6,1fr);gap:7px;direction:rtl">
        ${'אבגדהוזחטיכלמנסעפצקרשת'.split('').map((l) => `<div class="tile" style="height:58px;font-size:30px;border-radius:14px;box-shadow:0 4px 0 var(--line)">${l}</div>`).join('')}
      </div>
    </div>` },

  pgate: { body: `
    <div style="position:absolute;inset:0;background:url(${A}words/kof.webp) center/0 no-repeat, linear-gradient(#bfe8fb,#5bb6e6);filter:blur(0)"></div>
    <div style="position:absolute;inset:0;background:rgba(29,43,79,.55)"></div>
    <div class="screen" style="justify-content:center">
      <div class="card" style="padding:22px 18px;border-radius:24px;box-shadow:0 20px 40px rgba(0,0,0,.25)">
        <div style="display:flex;justify-content:space-between;align-items:center"><div class="ph1" style="font-size:22px">לְהוֹרִים בִּלְבַד</div><div style="font-size:26px;color:var(--mut)">✕</div></div>
        <p style="margin-top:12px;font-size:18px">כדי להמשיך, הקישו את המספר:</p>
        <p style="margin-top:6px;font-size:24px;font-weight:800">שבעים ושלוש</p>
        <div style="display:flex;gap:10px;justify-content:center;margin:16px 0;direction:ltr">
          <div style="width:56px;height:64px;border-radius:14px;border:3px solid var(--grape);display:grid;place-items:center;font:800 32px RubikL">7</div>
          <div style="width:56px;height:64px;border-radius:14px;border:3px dashed #c9d6e3"></div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;direction:ltr">
          ${[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map((d) => `<div style="height:56px;border-radius:14px;background:${d === '' ? 'transparent' : '#f0f3f8'};display:grid;place-items:center;font:700 26px RubikL">${d}</div>`).join('')}
        </div>
        <p class="small" style="margin-top:12px">המספר משתנה בכל פעם וכתוב במילים, בלי קול, כך שילד שעוד לא קורא לא יעבור.</p>
      </div>
    </div>` },

  parents: { parent: true, body: `
    <div class="screen">
      <div style="display:flex;justify-content:space-between;align-items:center;margin:6px 4px 10px"><div class="ph1">אזור הורים</div><div style="color:#007aff;font-size:17px">סגירה</div></div>
      <div class="card" style="box-shadow:none;border-radius:14px;padding:14px 16px;margin-bottom:12px">
        <div style="display:flex;justify-content:space-between;font-size:17px;font-weight:700"><span>נועה · השבוע</span><span style="color:var(--mut);font-weight:400">5 ימים · 46 דק'</span></div>
        <div style="display:flex;align-items:flex-end;gap:10px;height:70px;margin-top:10px">
          ${[8, 10, 0, 9, 7, 12, 0].map((m, k) => `<div style="flex:1;text-align:center"><div style="height:${m * 4.5}px;background:${m ? 'var(--mint)' : '#e7eaf2'};border-radius:6px;min-height:6px"></div><div class="small" style="font-size:12px;margin-top:3px">${'אבגדהוש'[k]}</div></div>`).join('')}
        </div>
      </div>
      <div class="card" style="box-shadow:none;border-radius:14px;padding:14px 16px;margin-bottom:12px">
        <div style="font-size:17px;font-weight:700;margin-bottom:10px">אותיות וצלילים</div>
        <div style="display:grid;grid-template-columns:repeat(11,1fr);gap:4px;direction:rtl">
          ${'אבגדהוזחטיכלמנסעפצקרשת'.split('').map((l, k) => { const lv = [3, 3, 1, 2, 0, 0, 0, 0, 0, 1, 0, 3, 3, 1, 0, 0, 0, 0, 0, 1, 0, 2][k]; return `<div style="height:28px;border-radius:7px;display:grid;place-items:center;font-weight:700;font-size:16px;background:${['#eef1f6', '#ffe3a3', '#bfead9', '#2bb894'][lv]};color:${lv === 3 ? '#fff' : 'var(--ink)'}">${l}</div>`; }).join('')}
        </div>
        <div class="small" style="margin-top:8px;display:flex;gap:12px;font-size:13px"><span>⬜ עוד לא</span><span style="color:#c98a12">■ לומדים</span><span style="color:#2a9a77">■ שולטים</span></div>
        <p style="font-size:15px;margin-top:10px">💡 כדאי לתרגל יחד: <b>ה</b> ו<b>ח</b> מתבלבלות לה. נסו לחפש מילים שמתחילות ב־חֵית בבית.</p>
      </div>
      <div class="card" style="box-shadow:none;border-radius:14px">
        <div class="row"><span>זמן משחק ביום</span><span style="color:var(--mut)">10 דק' ›</span></div>
        <div class="row"><span>קריאה בקול (זיהוי דיבור)</span><div class="tog on"></div></div>
        <div class="row"><span>קול: הקלטות / קול המכשיר</span><span style="color:var(--mut)">הקלטות ›</span></div>
        <div class="row"><span>שם הילד ונקודת התחלה</span><span style="color:var(--mut)">›</span></div>
        <div class="row"><span style="color:#ff3b30">איפוס התקדמות</span><span></span></div>
      </div>
    </div>` },

  consent: { parent: true, body: `
    <div class="screen">
      <div style="text-align:center;margin-top:10px">${img('icon-read', 'height:110px')}</div>
      <div class="ph1" style="text-align:center;margin-top:8px">קריאה בקול</div>
      <div class="card" style="box-shadow:none;border-radius:14px;padding:16px;margin-top:14px;font-size:16px;line-height:1.55">
        <p>במשחק "קִרְאוּ לִי" הילד קורא מילה בקול וזוזי מקשיבה, בעזרת זיהוי הדיבור של אפל.</p>
        <p style="margin-top:8px">• אם המכשיר תומך בזיהוי עברית בלי רשת, השמע לא יוצא מהמכשיר. אחרת הוא נשלח לאפל רק כדי להפוך אותו לטקסט.</p>
        <p style="margin-top:8px">• האפליקציה לא שומרת הקלטות ולא שולחת אותן לשום מקום אחר.</p>
        <p style="margin-top:8px">• זיהוי של קול ילדים לא מדויק, ולכן אף פעם אין "כישלון": אחרי 3 ניסיונות קוראים ביחד, והורה יכול לאשר בלחיצה ארוכה.</p>
      </div>
      <p class="small" style="margin:12px 4px">אחרי האישור iOS יבקש הרשאה למיקרופון ולזיהוי דיבור. אפשר לכבות בכל רגע באזור ההורים.</p>
      <div style="flex:1"></div>
      <div class="btn grape" style="font-size:21px;height:58px;border-radius:16px">אני ההורה, מאשר/ת</div>
      <div style="text-align:center;margin-top:14px;color:#007aff;font-size:17px">לא עכשיו (המשחק ימשיך בלי מיקרופון)</div>
    </div>` },
};

const page = (name, s) => `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>${name}</title><style>${css}</style></head>
<body class="${s.parent ? 'parent' : ''} ${s.dark ? 'dark' : ''}" style="${s.bg ? `background:${s.bg}` : ''}">
<div class="status"><span>9:41</span><span>●●● ▮</span></div><div class="island"></div>
${s.body}<div class="homebar"></div></body></html>`;

const want = process.argv.slice(2);
const names = Object.keys(screens).filter((n) => !want.length || want.includes(n));
mkdirSync(imgDir, { recursive: true });
for (const n of names) writeFileSync(join(here, `${n}.html`), page(n, screens[n]));

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const browser = await chromium.launch();
const tab = await browser.newPage({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2 });
for (const n of names) {
  await tab.goto('file://' + join(here, `${n}.html`));
  await tab.evaluate(() => document.fonts.ready);
  await tab.waitForTimeout(150);
  await tab.screenshot({ path: join(imgDir, `${n}.png`) });
  console.log('rendered', n);
}
await browser.close();
