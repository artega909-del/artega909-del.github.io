// Заставка с текстом в начале вертикального ролика (YouTube Shorts, Instagram Reels, TikTok): обложка лежит поверх
// видео первую секунду и плавно исчезает, ролик под ней идёт без остановки. Текст стоит выше подписи и левее кнопок —
// у всех трёх площадок интерфейс расположен одинаково, поэтому один файл подходит для всех.
//   node social-bot/design/shorts-intro.mjs <covers.mjs> [--hold 1.0] [--fade 0.4] [--force]
// Берёт из файла обложек записи с out «…-ru.jpg» / «…-en.jpg» и делает рядом с видео «<имя>-intro-ru.mp4» / «…-intro-en.mp4».
// Готовые файлы не пересобирает (кроме --force).
import { mkdtemp } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from './cover.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

export const introPath = c => c.video.replace(/\.mp4$/i, `-intro-${(/-(\w+)\.jpg$/.exec(c.out) || [])[1] || 'ru'}.mp4`);

export async function intro(items, { hold = 1.0, fade = 0.4, force = false } = {}) {
  const todo = items.filter(c => force || !existsSync(path.resolve(ROOT, introPath(c))));
  if (!todo.length) return;
  const tmp = await mkdtemp(path.join(tmpdir(), 'intro-'));
  const cards = todo.map((c, i) => ({ ...c, final: introPath(c), shorts: true, overlay: true, out: path.join(tmp, `card${i}.png`) }));
  await build(cards);
  for (const c of cards) {
    const src = path.resolve(ROOT, c.video), out = path.resolve(ROOT, c.final);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', src, '-loop', '1', '-t', String(hold + fade), '-i', c.out,
      '-filter_complex', `[1:v][0:v]scale2ref=flags=lanczos[o0][b];[o0]format=rgba,fade=t=out:st=${hold}:d=${fade}:alpha=1[o];[b][o]overlay=0:0:eof_action=pass,format=yuv420p[v]`,
      '-map', '[v]', '-map', '0:a?', '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-c:a', 'copy', '-movflags', '+faststart', out]);
    console.log('✓', path.relative(ROOT, out));
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? Number(process.argv[i + 1]) : d; };
  const mod = await import(pathToFileURL(path.resolve(process.argv[2])).href);
  const all = [...(mod.default || []), ...(mod.more || [])].filter(c => /-(ru|en)\.jpg$/.test(c.out));
  await intro(all, { hold: arg('--hold', 1.0), fade: arg('--fade', 0.4), force: process.argv.includes('--force') });
}
