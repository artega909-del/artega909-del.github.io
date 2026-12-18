// Обложки для Reels/Shorts 1080×1920: кадр из ролика + затемнение + крупный заголовок.
// Текст держится в центральной зоне 3:4 (y 240…1680) — так обложка не обрезается в сетке профиля.
//   node social-bot/design/cover.mjs <data.mjs>        — данные: export default [{ out, video, t, kick, title, handle, tag }]
// shorts: true — раскладка для YouTube Shorts (текст выше и левее интерфейса); overlay: true — прозрачный PNG без кадра,
// его накладывает на начало ролика shorts-intro.mjs.
// title: строки через <br>, акцент — <span class="pk">…</span>. logo: false — без логотипа Salam Motion (чужие аккаунты, например Roblox).
import { createRequire } from 'node:module';
import { readFile, mkdir, mkdtemp } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const LOGO = 'data:image/png;base64,' + (await readFile(path.join(HERE, 'logo.png'))).toString('base64');

const css = `
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1080px;height:1920px;background:#0e0d12;overflow:hidden}
body{font-family:"Inter",sans-serif;color:#fff;-webkit-font-smoothing:antialiased;position:relative}
.bg{position:absolute;inset:0;background-size:cover;background-position:center}
.shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(14,13,18,.55) 0%,rgba(14,13,18,0) 22%,rgba(14,13,18,0) 50%,rgba(14,13,18,.84) 69%,rgba(14,13,18,.94) 100%)}
.top{position:absolute;left:84px;right:84px;top:268px;display:flex;align-items:center;gap:18px}
.top img{width:66px;height:66px;border-radius:50%}
.top .h{font:600 31px "Inter";text-shadow:0 2px 12px rgba(0,0,0,.6)}
.top .tag{margin-left:auto;font:800 24px "Inter";letter-spacing:.06em;text-transform:uppercase;border:2px solid rgba(255,255,255,.7);border-radius:40px;padding:10px 20px;background:rgba(14,13,18,.35)}
.body{position:absolute;left:84px;right:84px;bottom:262px}
.kick{display:inline-block;background:#E8365D;font:800 30px "Inter";text-transform:uppercase;letter-spacing:.04em;padding:14px 24px;border-radius:12px;margin-bottom:30px}
h1{font:900 128px/0.94 "Inter Display";text-transform:uppercase;letter-spacing:-.022em;text-shadow:0 4px 30px rgba(0,0,0,.45)}
h1 .pk{color:#E8365D}
/* Shorts: текст выше и левее — снизу подпись и канал, справа кнопки YouTube */
body.shorts .body{bottom:600px;right:170px}
body.shorts h1{font-size:116px}
body.shorts .shade{background:linear-gradient(180deg,rgba(14,13,18,.45) 0%,rgba(14,13,18,.08) 22%,rgba(14,13,18,.5) 42%,rgba(14,13,18,.86) 62%,rgba(14,13,18,.7) 100%)}
body.overlay,html.overlay{background:transparent}
/* blur: кадр размыт и притушен — когда в самом ролике уже есть текст (игры, чужие надписи) */
body.blur .bg{filter:blur(22px) brightness(.62) saturate(1.15);transform:scale(1.12)}
`;

const page = c => `<!doctype html><html class="${c.overlay ? 'overlay' : ''}"><head><meta charset="utf-8"><style>${css}</style></head><body class="${c.shorts ? 'shorts' : ''} ${c.overlay ? 'overlay' : ''} ${c.blur ? 'blur' : ''}">
${c.overlay ? '' : `<div class="bg" style="background-image:url('${c.frame}')"></div>`}<div class="shade"></div>
<div class="top">${c.logo === false ? '' : `<img src="${LOGO}">`}<div class="h">${c.handle}</div>${c.tag ? `<div class="tag">${c.tag}</div>` : ''}</div>
<div class="body"><div class="kick">${c.kick}</div><h1>${c.title}</h1></div></body></html>`;

export async function build(items) {
  const tmp = await mkdtemp(path.join(tmpdir(), 'cover-'));
  const browser = await chromium.launch();
  const pg = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  try {
    for (const [i, c] of items.entries()) {
      let frame = null;
      if (!c.overlay) {
        frame = path.join(tmp, `f${i}.jpg`);
        execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(c.t), '-i', c.video, '-frames:v', '1', '-vf', 'scale=1080:1920:flags=lanczos', '-q:v', '2', frame]);
        frame = 'data:image/jpeg;base64,' + (await readFile(frame)).toString('base64');
      }
      await pg.setContent(page({ ...c, frame }), { waitUntil: 'load' });
      await pg.evaluate(() => document.fonts.ready);
      const bad = await pg.evaluate(shorts => {
        const r = document.querySelector('.body').getBoundingClientRect();
        const t = document.querySelector('h1').getBoundingClientRect();
        const right = 1080 - (shorts ? 170 : 84) + 1, bottom = shorts ? 1920 - 560 : 1680;
        const w = [...document.querySelectorAll('h1,.kick')].some(e => e.scrollWidth > e.clientWidth + 1 || [...e.getClientRects()].some(q => q.right > right));
        const spans = [...document.querySelectorAll('h1')].some(h => { const rg = document.createRange(); rg.selectNodeContents(h); return [...rg.getClientRects()].some(q => q.right > right); });
        return w || spans || r.top < 240 || t.bottom > bottom ? `top ${Math.round(r.top)}, bottom ${Math.round(t.bottom)}` : '';
      }, !!c.shorts);
      if (bad) throw new Error(`${c.out}: текст вне безопасной зоны (${bad})`);
      const out = path.resolve(ROOT, c.out);
      await mkdir(path.dirname(out), { recursive: true });
      if (c.overlay) await pg.screenshot({ path: out, type: 'png', omitBackground: true });
      else await pg.screenshot({ path: out, type: 'jpeg', quality: 90 });
      console.log('✓', c.out);
    }
  } finally { await browser.close(); }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const data = (await import(pathToFileURL(path.resolve(process.argv[2])).href)).default;
  await build(data);
}
