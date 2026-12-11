// Генератор слайдов для Instagram/Threads (тёмный стиль Salam Motion / @artega.videodesigner).
//   node social-bot/design/make.mjs <data.mjs> [--only slug,slug] [--no-anim]
// Файл данных экспортирует { carousels: [...], singles: [...] } (пример: en-2027-01b.mjs).
// Карусель → assets/social/en-NN-slug/01.mp4 (анимированная обложка, 5 с) + 01.jpg + 02…NN.jpg
// Одиночный пост → assets/social/en-s-slug/01.jpg
// Проверяет, что текст не вылезает за поля и не уходит под нижнюю строку.
import { createRequire } from 'node:module';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const LOGO = 'data:image/png;base64,' + (await readFile(path.join(HERE, 'logo.png'))).toString('base64');
const W = 1080, H = 1350, FPS = 30, SECONDS = 5;

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// В заголовках разрешены <br> и <span class="pk">…</span>; всё остальное — обычный текст.
const rich = s => esc(s).replace(/&lt;br&gt;/g, '<br>').replace(/&lt;span class="pk"&gt;/g, '<span class="pk">').replace(/&lt;\/span&gt;/g, '</span>');

const CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${W}px;height:${H}px;background:#0e0d12;overflow:hidden}
body{font-family:"Inter",sans-serif;color:#fff;-webkit-font-smoothing:antialiased}
.slide{position:relative;width:${W}px;height:${H}px;padding:0 84px;background:#0e0d12;overflow:hidden}
.glow{position:absolute;right:-260px;top:-330px;width:900px;height:900px;border-radius:50%;
  background:radial-gradient(circle, rgba(128,28,56,.62) 0%, rgba(96,22,44,.35) 34%, rgba(14,13,18,0) 68%)}
.head{position:absolute;left:84px;right:84px;top:84px;height:66px;display:flex;align-items:center;gap:20px;z-index:2}
.head img{width:62px;height:62px}
.head .site{font:600 30px "Inter";letter-spacing:-.005em}
.head .num{margin-left:auto;font:500 26px "Inter";color:#8d8a99}
.body{position:absolute;left:84px;right:84px;top:200px;bottom:170px;display:flex;flex-direction:column;justify-content:center;z-index:2}
.body.top{justify-content:flex-start;padding-top:70px}
.swipe{position:absolute;right:84px;bottom:92px;font:700 27px "Inter";color:#E8365D;z-index:2}
.kick{font:800 30px "Inter";color:#E8365D;text-transform:uppercase;letter-spacing:.03em;margin-bottom:26px;align-self:flex-start;position:relative}
.kick .bar{position:absolute;left:0;bottom:-10px;height:4px;width:100%;background:#E8365D;transform-origin:left;transform:scaleX(0)}
h1{font:900 118px/0.96 "Inter Display";text-transform:uppercase;letter-spacing:-.02em}
h1 .ln{display:block}
.pk{color:#E8365D}
h2{font:800 76px/1.06 "Inter Display";letter-spacing:-.015em;margin-bottom:28px}
h3{font:800 64px/1.05 "Inter Display";letter-spacing:-.012em;margin-bottom:12px}
p.lead{font:400 39px/1.42 "Inter";color:#dad7e2;margin-top:34px}
p.txt{font:400 37px/1.42 "Inter";color:#dad7e2}
p.note{font:500 30px/1.4 "Inter";color:#8d8a99;margin-top:26px}
.rows{display:flex;flex-direction:column}
.row{display:flex;gap:28px;padding:26px 0;border-bottom:2px solid #24222c;align-items:baseline}
.row:last-child{border-bottom:0}
.row .l{flex:0 0 220px;font:800 29px "Inter";color:#E8365D;text-transform:uppercase}
.row .r{flex:1;font:600 35px/1.35 "Inter"}
.row .r .pk{font-weight:600}
.box{border:3px solid rgba(232,54,93,.75);background:#1b1118;border-radius:26px;padding:34px 38px;margin-top:6px}
.box .lab{font:800 24px "Inter";color:#E8365D;text-transform:uppercase;letter-spacing:.03em;margin-bottom:16px}
.box .code{font:400 31px/1.55 "DejaVu Sans Mono",monospace;color:#ece9f2;white-space:pre-wrap}
.box .say{font:700 37px/1.38 "Inter"}
.gray{border:2px solid #34313d;background:#18171e}
.gray .lab{color:#8d8a99}
.gray .say{color:#cfccd8;font-weight:600}
.pill{display:inline-block;background:#E8365D;border-radius:20px;padding:26px 40px;font:800 58px "Inter";margin-top:36px;align-self:flex-start}
.small{font:500 27px "Inter";color:#8d8a99;margin-top:26px}
.pair{padding:30px 0;border-bottom:2px solid #24222c}
.pair:last-child{border-bottom:0}
.pair .kick{margin-bottom:12px;font-size:27px}
.snip{margin-top:20px;background:#1b1a22;border:2px solid #26242e;border-radius:14px;padding:18px 24px;font:400 28px/1.45 "DejaVu Sans Mono",monospace;color:#cfccd8}
.stack>*+*{margin-top:26px}
`;

// Надписи на слайдах. Язык задаёт файл данных: export const lang = 'ru' (по умолчанию en).
const TXT = {
  en: { swipe: 'swipe →', small: "Link in bio. Save this post so you don't lose it.", comment: 'Comment', bad: 'Bad', better: 'Better', prompt: 'Prompt',
    pod: 'Prompt of the day', podNote: 'Full prompt in the caption · 9:16 · 8 s', tip: 'Prompt tip', question: 'Question', note: 'Founder note' },
  ru: { swipe: 'листай →', small: 'Ссылка в шапке профиля. Сохраните пост, чтобы не потерять.', comment: 'Напишите в комментариях', bad: 'Плохо', better: 'Лучше', prompt: 'Промпт',
    pod: 'Промпт дня', podNote: 'Полный промпт — в подписи · 9:16 · 8 секунд', tip: 'Совет', question: 'Вопрос', note: 'Изнутри Salam Motion' },
};
let L = TXT.en;
const head = (i, n) => `<div class="glow"></div><div class="head"><img src="${LOGO}"><span class="site">salammotion.com</span>${n ? `<span class="num">${String(i).padStart(2, '0')} / ${String(n).padStart(2, '0')}</span>` : ''}</div>`;
const rows = rs => `<div class="rows">${rs.map(([l, r]) => `<div class="row"><div class="l">${esc(l)}</div><div class="r">${rich(r)}</div></div>`).join('')}</div>`;
const say = (lab, text, gray) => `<div class="box${gray ? ' gray' : ''}"><div class="lab">${esc(lab)}</div><div class="say">${esc(text)}</div></div>`;
const code = (lab, text) => `<div class="box"><div class="lab">${esc(lab)}</div><div class="code">${esc(text)}</div></div>`;

// Строки заголовка для построчной анимации; акцент <span class="pk"> может переходить через <br>.
function h1Lines(h) {
  let open = false;
  return String(h).split('<br>').map(l => {
    let out = (open ? '<span class="pk">' : '') + l;
    const opens = (l.match(/<span class="pk">/g) || []).length, closes = (l.match(/<\/span>/g) || []).length;
    open = open ? closes === 0 || opens >= closes : opens > closes;
    if (open) out += '</span>';
    return out;
  });
}
// Одна функция на тип слайда. s — объект из файла данных.
const SLIDES = {
  cover: s => `<div class="kick">${esc(s.kick)}<span class="bar"></span></div>
    <h1>${h1Lines(s.h1).map(l => `<span class="ln">${rich(l)}</span>`).join('')}</h1>
    <p class="lead">${esc(s.p)}</p>`,
  list: s => `${s.kick ? `<div class="kick">${esc(s.kick)}</div>` : ''}${s.h2 ? `<h2>${rich(s.h2)}</h2>` : ''}${s.p ? `<p class="txt" style="margin-bottom:22px">${esc(s.p)}</p>` : ''}${rows(s.rows)}${s.note ? `<p class="note">${esc(s.note)}</p>` : ''}`,
  code: s => `<div class="kick">${esc(s.kick)}</div><h2>${rich(s.h2)}</h2>${code(s.label || L.prompt, s.code)}${s.p ? `<p class="txt" style="margin-top:30px">${esc(s.p)}</p>` : ''}`,
  pairs: s => s.items.map(it => `<div class="pair"><div class="kick">${esc(it.kick)}</div><h3>${rich(it.title)}</h3><p class="txt">${esc(it.text)}</p>${it.code ? `<div class="snip">${esc(it.code)}</div>` : ''}</div>`).join(''),
  badbetter: s => `<div class="kick">${esc(s.kick)}</div><h2>${rich(s.h2)}</h2>${s.p ? `<p class="txt" style="margin-bottom:30px">${esc(s.p)}</p>` : ''}<div class="stack">${say(s.badLabel || L.bad, s.bad, true)}${say(s.betterLabel || L.better, s.better)}</div>`,
  cta: s => `<h2>${rich(s.h2)}</h2><p class="txt">${esc(s.p)}</p>${s.site !== false ? `<div class="pill">salammotion.com</div><p class="small">${esc(s.small || L.small)}</p>` : ''}<div style="margin-top:40px">${say(L.comment, s.comment)}</div>`,
  // одиночные посты
  pod: s => `<div class="kick">${esc(L.pod)}</div><h2>${rich(s.title)}</h2>${code(L.prompt, s.prompt)}<p class="note">${esc(L.podNote)}</p>`,
  tip: s => `<div class="kick">${esc(s.kick || L.tip)}</div><h2>${rich(s.title)}</h2><p class="txt" style="margin-bottom:36px">${esc(s.text)}</p><div class="stack">${say(L.bad, s.bad, true)}${say(L.better, s.better)}</div>`,
  question: s => `<div class="kick">${esc(L.question)}</div><h2>${rich(s.title)}</h2>${rows(s.options.map((o, i) => [String(i + 1), o]))}<div style="margin-top:34px">${say(L.comment, s.comment)}</div>`,
  note: s => `<div class="kick">${esc(s.kick || L.note)}</div><h2>${rich(s.title)}</h2><p class="txt">${esc(s.text)}</p><div style="margin-top:40px">${say(L.comment, s.comment)}</div>`,
};

const ANIM_CSS = `
@keyframes up{from{opacity:0;transform:translateY(36px)}to{opacity:1;transform:none}}
@keyframes blurin{from{opacity:0;filter:blur(18px);transform:translateX(-40px)}to{opacity:1;filter:none;transform:none}}
@keyframes bar{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes fade{from{opacity:0}to{opacity:1}}
.anim .kick{animation:up .45s cubic-bezier(.2,.7,.2,1) .35s both}
.anim .kick .bar{animation:bar .5s cubic-bezier(.2,.7,.2,1) 1.7s both}
.anim h1 .ln{animation:up .55s cubic-bezier(.2,.7,.2,1) both}
.anim h1 .ln.hasPk{animation:blurin .8s cubic-bezier(.2,.7,.2,1) both}
.anim p.lead{animation:fade .6s ease 2.0s both}
.anim .swipe{animation:fade .5s ease 2.4s both}
`;

function page(body, { i, n, swipe, top, anim, extraCss = '' }) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}${anim ? ANIM_CSS : ''}${extraCss}</style></head>
<body><div class="slide${anim ? ' anim' : ''}">${head(i, n)}<div class="body${top ? ' top' : ''}">${body}</div>${swipe ? `<div class="swipe">${L.swipe}</div>` : ''}</div></body></html>`;
}

// Текст не должен выходить за поля и залезать на нижнюю строку «swipe».
async function checkFit(pg, label) {
  const bad = await pg.evaluate(() => {
    const out = []; const b = document.querySelector('.body').getBoundingClientRect();
    for (const el of document.querySelectorAll('.body *')) {
      const r = el.getBoundingClientRect(); if (!r.width) continue;
      if (r.right > b.right + 1 || r.left < b.left - 1) out.push('шире поля: ' + el.className + ' ' + (el.textContent || '').slice(0, 40));
      if (r.bottom > b.bottom + 1 || r.top < b.top - 1) out.push('вылезает по высоте: ' + el.className + ' ' + (el.textContent || '').slice(0, 40));
      if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflow !== 'visible') out.push('обрезано: ' + el.className);
    }
    return [...new Set(out)];
  });
  if (bad.length) throw new Error(`${label}: ${bad.slice(0, 3).join('; ')}`);
}

async function shot(pg, html, file, label) {
  await pg.setContent(html, { waitUntil: 'load' });
  await pg.evaluate(() => document.fonts.ready);
  await checkFit(pg, label);
  await pg.screenshot({ path: file, type: 'jpeg', quality: 93 });
}

async function animCover(pg, html, outMp4, tmpDir, label) {
  await pg.setContent(html, { waitUntil: 'load' });
  await pg.evaluate(() => document.fonts.ready);
  await pg.evaluate(() => {
    const lines = [...document.querySelectorAll('h1 .ln')];
    lines.forEach((l, k) => { if (l.querySelector('.pk')) l.classList.add('hasPk'); l.style.animationDelay = (0.55 + k * 0.16) + 's'; });
    document.getAnimations().forEach(a => a.pause());
  });
  await pg.evaluate(t => document.getAnimations().forEach(a => { a.currentTime = t; }), SECONDS * 1000); // проверяем финальный кадр
  await checkFit(pg, label);
  await rm(tmpDir, { recursive: true, force: true }); await mkdir(tmpDir, { recursive: true });
  for (let f = 0; f < FPS * SECONDS; f++) {
    const t = f * 1000 / FPS;
    await pg.evaluate(t => document.getAnimations().forEach(a => { a.currentTime = t; }), t);
    await pg.screenshot({ path: path.join(tmpDir, `f${String(f).padStart(4, '0')}.png`), type: 'png' });
  }
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', path.join(tmpDir, 'f%04d.png'),
    '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-shortest', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18',
    '-preset', 'medium', '-r', String(FPS), '-c:a', 'aac', '-b:a', '64k', '-movflags', '+faststart', outMp4]);
  await rm(tmpDir, { recursive: true, force: true });
}

// Папка поста. По умолчанию en-NN-slug / en-s-slug; файл данных может задать свою: export const dirOf = (item, kind) => '…'
export const dirFor = (data, item, kind) => (data.dirOf ? data.dirOf(item, kind) : kind === 'carousel' ? `en-${item.n}-${item.slug}` : `en-s-${item.slug}`);

export async function build(data, { only = null, anim = true, tmp = path.join(ROOT, '.make-tmp') } = {}) {
  const { carousels = [], singles = [] } = data;
  L = TXT[data.lang] || TXT.en;
  const browser = await chromium.launch();
  const pg = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const done = [];
  try {
    for (const c of carousels) {
      if (only && !only.includes(c.slug)) continue;
      const dir = path.join(ROOT, 'assets/social', dirFor(data, c, 'carousel')); await mkdir(dir, { recursive: true });
      const n = c.slides.length;
      for (let k = 0; k < n; k++) {
        const s = c.slides[k], i = k + 1, last = i === n;
        const html = page(SLIDES[s.t](s), { i, n, swipe: !last, top: s.top });
        await shot(pg, html, path.join(dir, `${String(i).padStart(2, '0')}.jpg`), `${c.slug} слайд ${i}`);
        if (k === 0 && anim) await animCover(pg, page(SLIDES.cover(s), { i, n, swipe: true, anim: true }), path.join(dir, '01.mp4'), path.join(tmp, c.slug), `${c.slug} обложка`);
      }
      done.push(c.slug); console.log(`✓ ${dirFor(data, c, 'carousel')}: ${n} слайдов`);
    }
    for (const s of singles) {
      if (only && !only.includes(s.slug)) continue;
      const dir = path.join(ROOT, 'assets/social', dirFor(data, s, 'single')); await mkdir(dir, { recursive: true });
      await shot(pg, page(SLIDES[s.t](s), {}), path.join(dir, '01.jpg'), s.slug);
      done.push(s.slug); console.log(`✓ ${dirFor(data, s, 'single')}`);
    }
  } finally { await browser.close(); await rm(tmp, { recursive: true, force: true }); }
  return done;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const dataFile = args.find(a => !a.startsWith('--'));
  if (!dataFile) { console.error('Использование: make.mjs <data.mjs> [--only a,b] [--no-anim]'); process.exit(2); }
  const oi = args.indexOf('--only');
  const data = await import(pathToFileURL(path.resolve(dataFile)).href);
  await build(data, { only: oi >= 0 ? args[oi + 1].split(',') : null, anim: !args.includes('--no-anim') });
}
