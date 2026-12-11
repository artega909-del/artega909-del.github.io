// Истории Instagram 1080×1920 в стиле Salam Motion.
//   tip  — «Совет дня»: заголовок, строка текста, строка «В промпт», кнопка «Больше — в профиле»
//   post — «Новый пост»: заголовок, мини-обложка поста (первый слайд), строка текста, кнопка «Смотрите в профиле»
// import { buildStories } from './story.mjs'; await buildStories([{ out, type, kick, title, text, code, cover, button }])
import { createRequire } from 'node:module';
import { readFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const LOGO = 'data:image/png;base64,' + (await readFile(path.join(HERE, 'logo.png'))).toString('base64');
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const css = `
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1080px;height:1920px;background:#0e0d12;overflow:hidden}
body{font-family:"Inter",sans-serif;color:#fff;-webkit-font-smoothing:antialiased;position:relative}
.glow{position:absolute;right:-260px;top:-300px;width:1100px;height:1100px;border-radius:50%;background:radial-gradient(circle,rgba(232,54,93,.42) 0%,rgba(232,54,93,.12) 38%,rgba(14,13,18,0) 70%)}
.head{position:absolute;left:90px;top:270px;display:flex;align-items:center;gap:22px}
.head img{width:72px;height:72px;border-radius:50%}
.head span{font:600 34px "Inter"}
.body{position:absolute;left:90px;right:90px;top:540px;display:flex;flex-direction:column;align-items:flex-start}
.body.post{top:390px}
.kick{font:800 34px "Inter";color:#E8365D;text-transform:uppercase;letter-spacing:.03em;margin-bottom:30px}
h1{font:800 108px/1.06 "Inter Display";letter-spacing:-.015em}
.post h1{font-size:88px}
.txt{font:400 48px/1.4 "Inter";color:#dad7e2;margin-top:34px}
.post .txt{font-size:42px;margin-top:40px}
.box{margin-top:44px;border:3px solid #E8365D;border-radius:30px;padding:30px 36px;background:#16141c;align-self:stretch}
.box .lab{font:800 27px "Inter";color:#E8365D;text-transform:uppercase;letter-spacing:.03em;margin-bottom:14px}
.box .code{font:400 38px/1.5 "DejaVu Sans Mono",monospace;color:#ece9f2;white-space:pre-wrap}
.cover{margin-top:34px;align-self:center;width:520px;height:650px;border-radius:22px;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.6),0 0 0 2px #26242e}
.cover img{width:100%;height:100%;object-fit:cover;display:block}
.btn{position:absolute;left:90px;top:1480px;background:#E8365D;border-radius:24px;padding:28px 44px;font:800 44px "Inter"}
`;

const page = (s, cover) => `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>
<div class="glow"></div><div class="head"><img src="${LOGO}"><span>salammotion.com</span></div>
<div class="body ${s.type}"><div class="kick">${esc(s.kick || (s.type === 'post' ? 'Новый пост' : 'Совет дня'))}</div><h1>${esc(s.title)}</h1>
${s.type === 'post' ? `<div class="cover"><img src="${cover}"></div>` : ''}
${s.text ? `<p class="txt">${esc(s.text)}</p>` : ''}
${s.type === 'tip' && s.code ? `<div class="box"><div class="lab">${esc(s.codeLabel || 'В промпт')}</div><div class="code">${esc(s.code)}</div></div>` : ''}</div>
<div class="btn">${esc(s.button || (s.type === 'post' ? 'Смотрите в профиле' : 'Больше — в профиле'))}</div></body></html>`;

export async function buildStories(items) {
  const browser = await chromium.launch();
  const pg = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  try {
    for (const s of items) {
      const cover = s.cover ? 'data:image/jpeg;base64,' + (await readFile(path.resolve(ROOT, s.cover))).toString('base64') : '';
      await pg.setContent(page(s, cover), { waitUntil: 'load' });
      await pg.evaluate(() => document.fonts.ready);
      // Длинный заголовок поста: уменьшаем мини-обложку, пока текст не отойдёт от кнопки.
      await pg.evaluate(() => {
        const c = document.querySelector('.cover'); if (!c) return;
        const btn = document.querySelector('.btn').getBoundingClientRect().top - 40;
        for (let w = 520; w >= 400 && document.querySelector('.body').getBoundingClientRect().bottom > btn; w -= 20) {
          c.style.width = w + 'px'; c.style.height = Math.round(w * 1.25) + 'px';
        }
      });
      const bad = await pg.evaluate(() => {
        const b = document.querySelector('.body').getBoundingClientRect(), btn = document.querySelector('.btn').getBoundingClientRect();
        const wide = [...document.querySelectorAll('.body *')].some(e => e.getBoundingClientRect().right > 1080 - 90 + 1 || e.scrollWidth > e.clientWidth + 1);
        return wide ? 'шире полей' : b.bottom > btn.top - 40 ? `текст залезает на кнопку (${Math.round(b.bottom)} > ${Math.round(btn.top - 40)})` : '';
      });
      if (bad) throw new Error(`${s.out}: ${bad}`);
      const out = path.resolve(ROOT, s.out);
      await mkdir(path.dirname(out), { recursive: true });
      await pg.screenshot({ path: out, type: 'jpeg', quality: 90 });
    }
  } finally { await browser.close(); }
}
