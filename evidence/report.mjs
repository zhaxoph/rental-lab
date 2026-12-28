import { copy } from './language.mjs';

const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const clock = ms => [Math.floor(ms / 60000), Math.floor(ms / 1000) % 60]
  .map(n => String(n).padStart(2, '0')).join(':');

function checkRow({ atMs, field, expected, observed, ok }, t) {
  return `<tr class="${ok ? '' : 'fault'}">
    <td><button type="button" data-ms="${escape(atMs)}" aria-label="${escape(t.jump(field, clock(atMs)))}">${clock(atMs)}</button></td>
    <th scope="row">${escape(field)}</th><td>${escape(expected)}</td>
    <td>${ok ? '✓' : '✗'} ${escape(observed)}</td></tr>`;
}

function chapter(scene, i, t) {
  return `<section id="${escape(scene.scenario)}">
    <h2><span>0${i + 1}</span>${escape(scene.title)}</h2>
    <div class="scene">
      <div>
        <video aria-label="${escape(scene.title)}" controls playsinline preload="metadata"
          poster="${escape(scene.screenshot)}" src="${escape(scene.video)}">${t.fallback}</video>
        <div class="files"><a href="${escape(scene.video)}">${t.webm}</a><a href="${escape(scene.screenshot)}">${t.screenshot}</a></div>
      </div>
      <div>
        <p class="status ${i ? 'fault' : ''}">${i ? t.caught : t.passed}</p>
        <p>${t[scene.scenario].note}</p>
        <table aria-label="${escape(t.checks(scene.title))}">
          <thead><tr>${t.headers.map(h => `<th>${h}</th>`).join('')}</tr></thead>
          <tbody>${scene.checks.map(check => checkRow(check, t)).join('')}</tbody>
        </table>
      </div>
    </div>
  </section>`;
}

export function renderReport({ generatedAt, language, movie, chapters }, other) {
  const t = copy[language];
  const date = new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'medium', timeZone: 'UTC' });
  const link = other ? `<a lang="${other}" hreflang="${other}" href="../${other}/index.html">${other === 'es' ? 'Español' : 'English'}</a>` : '';
  return `<!doctype html>
<html lang="${language}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Rental Lab · ${t.report}</title>
<style>
*{box-sizing:border-box}
body{max-width:1480px;margin:auto;padding:22px 4vw 40px;background:#f8f5eb;color:#123b31;font:16px/1.48 system-ui,sans-serif}
header,footer,.files,nav{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
header,footer{font-size:.9rem}header{padding-bottom:15px;border-bottom:1px solid #91a39b}
header b{font:700 24px Georgia,serif;letter-spacing:-1px}header b::before{content:'▶';font:14px/32px system-ui;text-align:center;display:inline-block;background:#ff793f;border-radius:50%;width:32px;margin-right:9px;vertical-align:3px}
h1,h2{font-family:Georgia,serif;line-height:1.08;letter-spacing:-.04em;text-wrap:balance}
h1{font-size:clamp(34px,4.7vw,66px);margin:34px 0 15px}
h2{font-size:clamp(26px,2.6vw,40px);margin:0 0 24px}
h2 span{font:600 18px monospace;vertical-align:middle;color:#a5441c;margin-right:16px}
p{max-width:76ch;margin:0 0 18px}
nav,.files{justify-content:flex-start;font-size:.92rem}
nav{margin:26px 0;gap:22px}
a,button{color:inherit;text-decoration:underline;text-underline-offset:4px}
a:hover,button:hover{color:#98350e}
a:focus-visible,button:focus-visible{outline:3px solid #d5511a;outline-offset:4px}
.movie{font-weight:650;text-decoration:none;padding:12px 20px;border-radius:6px;background:#123b31;color:white}
.movie:hover{background:#ff793f;color:#123b31}
section{border-top:1px solid #91a39b;padding:32px 0 36px}
.scene{display:grid;grid-template-columns:minmax(0,1.85fr) minmax(385px,1fr);gap:clamp(20px,3vw,42px)}
video{width:100%;aspect-ratio:1640/960;background:#102922;display:block;border:1px solid #b8c1b9;border-radius:6px}
.files{margin-top:10px}.status{font-weight:700;margin-bottom:7px;color:#12633b}
table{width:100%;border-collapse:collapse;font-size:clamp(12px,1.1vw,15px);font-variant-numeric:tabular-nums}
td,th{padding:8px 5px;text-align:left;border-bottom:1px solid #cdd4c9}
td{white-space:nowrap}th{overflow-wrap:anywhere}td:last-child{font-weight:650}
th{font-weight:550}thead th{font-size:.92em;color:#46635b}
.fault{color:#a62a12}tr.fault{background:#ffe6d7}
button{background:none;border:0;padding:4px 0;font:inherit;cursor:pointer}
footer{border-top:1px solid #91a39b;padding-top:22px}
@media(max-width:940px){.scene{grid-template-columns:100%}table{font-size:clamp(12px,2.1vw,15px)}nav{gap:12px}header{gap:6px}}
@media(max-width:440px){td,th{padding:8px 2px}body{padding:15px 3vw 24px}.movie{padding:10px 12px}}
</style></head>
<body>
<header><b>Rental Lab</b><div class="files"><time datetime="${escape(generatedAt)}">${date.format(new Date(generatedAt))} UTC</time>${link}</div></header>
<main>
<h1>${t.heading}</h1>
<p>${t.intro}</p>
<nav aria-label="${t.report}">
<a class="movie" href="${escape(movie)}">▶ ${t.watch} · ${movie.endsWith('.webm') ? 'WebM' : 'MP4'}</a>
<a href="#control">${t.control.tab}</a><a href="#discount">${t.discount.tab}</a><a href="#duplicate">${t.duplicate.tab}</a><a href="summary.json">${t.data} · JSON</a>
</nav>
<p>${t.guide}</p>
${chapters.map((scene, i) => chapter(scene, i, t)).join('')}
</main>
<footer><strong>${t.credit}</strong><span>${t.footer}</span></footer>
<script>
const clips = document.querySelectorAll('video');
for (const video of clips) video.addEventListener('play', () => {
  for (const other of clips) if (other !== video) other.pause();
});
for (const button of document.querySelectorAll('[data-ms]')) button.addEventListener('click', () => {
  const video = button.closest('section').querySelector('video');
  video.scrollIntoView({ block: 'nearest' });
  video.currentTime = Math.max(0, Number(button.dataset.ms) / 1000 - 0.4);
  video.play().catch(() => video.focus());
});
</script>
</body></html>`;
}
