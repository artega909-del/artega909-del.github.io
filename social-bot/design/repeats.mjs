// Повторы роликов с новыми хуками: картинки (заставка PNG + обложка JPG) и записи очереди.
//   node social-bot/design/repeats.mjs social-bot/design/repeats-2027-01.mjs [--queue] [--force]
// Заставки и обложки кладутся в папку data.dir и assets/social/roblox/hooks/; готовые не пересобираются.
// Сами ролики с заставкой собирает бот при публикации (поле hook в очереди) — в репозиторий они не попадают.
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from './cover.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const REELS = 'assets/social/reels-2026-12';
const RU = { handle: '@salammotion', tag: 'AI-видео' };
const EN = { handle: '@artega.videodesigner', tag: 'AI video' };
const BLOX = { handle: '@bloxforge_ai', tag: 'Roblox', logo: false, blur: true };
const REEL_HOOK = { hold: 1.0, fade: 0.4 }; // как у заставок декабря (shorts-intro.mjs)
const BLOX_HOOK = { hold: 1.2, fade: 0.4 };

export function plan(data) {
  const DIR = data.dir;
  const images = [], posts = [];
  for (const r of data.reels) {
    const key = `${r.slug}-r${r.n}`, video = `${REELS}/${r.slug}.mp4`;
    for (const [lang, who] of [['ru', RU], ['en', EN]]) {
      const c = r[lang];
      images.push({ ...who, kick: c.kick, title: c.title, video, t: r.t, out: `${DIR}/${key}-${lang}.jpg` });
      images.push({ ...who, kick: c.kick, title: c.title, video, shorts: true, overlay: true, out: `${DIR}/${key}-${lang}-hook.png` });
    }
    const base = { brand: 'salam', media: video, status: 'scheduled', repeat_of: r.slug };
    const hook = lang => ({ overlay: `${DIR}/${key}-${lang}-hook.png`, ...REEL_HOOK });
    const ruCap = `${r.ru.caption}\n\n${r.ru.tagsLine}`;
    posts.push(
      { id: `tt-reel-${key}`, ...base, platform: 'tiktok', type: 'DRAFT', hook: hook('ru'), caption: ruCap, publish_at: `${r.date}T08:00:00Z` },
      { id: `yt-ru-${key}`, ...base, platform: 'youtube', type: 'SHORT', hook: hook('ru'), title: r.ru.yt, caption: r.ru.caption, tags: r.ru.tags, thumbnail: `${DIR}/${key}-ru.jpg`, publish_at: `${r.date}T16:05:00Z` },
      { id: `reel-ru-${key}`, ...base, platform: 'instagram', type: 'REELS', hook: hook('ru'), cover: `${DIR}/${key}-ru.jpg`, caption: ruCap, publish_at: `${r.date}T17:00:00Z` },
      { id: `en-ig-reel-${key}`, ...base, account: 'en', platform: 'instagram', type: 'REELS', hook: hook('en'), cover: `${DIR}/${key}-en.jpg`, caption: r.en.caption, publish_at: `${r.date}T21:10:00Z` },
    );
  }
  const used = {}, start = Date.parse(data.robloxOrder.start + 'T13:00:00Z');
  data.robloxOrder.order.forEach((s, i) => {
    const v = data.robloxVideos[s], k = used[s] = (used[s] || 0) + 1, c = v.variants[k - 1];
    if (!c) throw new Error(`${s}: не хватает вариантов хука (${k})`);
    // у роликов Roblox в начале уже вшит игровой текст, поэтому хук — непрозрачная карточка (кадр из игры + текст):
    // она же первый кадр, который TikTok берёт обложкой. Кадр для каждого повтора свой.
    const id = `tt-roblox-${v.file}-r${k + 1}`, overlay = `assets/social/roblox/hooks/${v.file}-r${k + 1}.jpg`;
    images.push({ ...BLOX, kick: c.kick, title: c.title, shorts: true, video: `assets/social/roblox/${v.file}.mp4`, t: [4, 9, 14, 19, 6.5, 11.5][k - 1], out: overlay });
    posts.push({ id, brand: 'roblox', account: 'roblox', platform: 'tiktok', type: 'DRAFT', media: `assets/social/roblox/${v.file}.mp4`,
      hook: { overlay, ...BLOX_HOOK, ...(v.trim ? { trim: v.trim } : {}) }, caption: c.caption, repeat_of: v.file,
      publish_at: new Date(start + i * 864e5).toISOString().replace('.000Z', 'Z'), status: 'scheduled' });
  });
  return { images, posts };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const data = await import(pathToFileURL(path.resolve(process.argv[2])).href);
  const { images, posts } = plan(data);
  const force = process.argv.includes('--force');
  const todo = images.filter(c => force || !existsSync(path.resolve(ROOT, c.out)));
  if (todo.length) await build(todo.map(c => ({ ...c, video: c.video && path.resolve(ROOT, c.video) })));
  console.log(`картинки: ${images.length} (новых ${todo.length})`);
  if (process.argv.includes('--queue')) {
    const qp = path.join(ROOT, 'social-bot/queue.json');
    const raw = await readFile(qp, 'utf8'), q = JSON.parse(raw);
    const have = new Set(q.posts.map(p => p.id));
    const add = posts.filter(p => !have.has(p.id));
    q.posts.push(...add);
    await writeFile(qp, JSON.stringify(q, null, 2) + '\n');
    console.log(`очередь: добавлено ${add.length}, уже было ${posts.length - add.length}`);
  } else console.log(`записей очереди: ${posts.length} (добавить: --queue)`);
}
