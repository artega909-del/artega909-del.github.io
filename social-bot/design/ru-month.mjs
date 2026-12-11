// Русский месяц Salam Motion (@salammotion, Threads @art_motion909): истории + записи в social-bot/queue.json.
//   node social-bot/design/make.mjs <data.mjs> --no-anim        — сначала слайды
//   node social-bot/design/ru-month.mjs <data.mjs> <год> <месяц> [--queue]
// Время (UTC, Ашхабад = UTC+5): лента 14:00 (19:00), история-совет 05:00, история-анонс 14:05,
// Threads-текст 05:10, Threads-карусель 14:10 (только посты с thCarousel). Существующие id не трогает.
import { readFile, writeFile } from 'node:fs/promises';
import { readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildStories } from './story.mjs';
import { dirFor } from './make.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const QUEUE = path.join(ROOT, 'social-bot', 'queue.json');
const mmdd = (m, d) => String(m).padStart(2, '0') + String(d).padStart(2, '0');

export function plan(data, year, month) {
  const at = (day, h, m) => new Date(Date.UTC(year, month - 1, day, h, m)).toISOString().replace('.000Z', 'Z');
  const posts = [...(data.carousels || []).map(c => ({ ...c, kind: 'carousel' })), ...(data.singles || []).map(s => ({ ...s, kind: 'single' }))]
    .sort((a, b) => a.day - b.day);
  const stories = [], queue = [];
  for (const p of posts) {
    const dir = `assets/social/${dirFor(data, p, p.kind)}`;
    const jpgs = readdirSync(path.join(ROOT, dir)).filter(f => /^\d\d\.jpg$/.test(f)).sort().map(f => `${dir}/${f}`);
    const md = mmdd(month, p.day);
    const tip = (data.tips || []).find(t => t.day === p.day);
    if (tip) {
      const out = `assets/social/stories/${md}-am-${tip.slug}.jpg`;
      stories.push({ out, type: 'tip', title: tip.title, text: tip.text, code: tip.code, codeLabel: tip.label });
      queue.push({ id: `story-${md}-am-${tip.slug}`, brand: 'salam', platform: 'instagram', type: 'STORY', media: out, caption: '', publish_at: at(p.day, 5, 0), status: 'scheduled' });
    }
    if (p.th) queue.push({ id: `th-${md}-text`, brand: 'salam', platform: 'threads', type: 'TEXT', caption: p.th, publish_at: at(p.day, 5, 10), status: 'scheduled' });
    queue.push({ id: dirFor(data, p, p.kind), brand: 'salam', platform: 'instagram', type: p.kind === 'carousel' ? 'CAROUSEL' : 'IMAGE',
      media: p.kind === 'carousel' ? jpgs : jpgs[0], caption: p.ig, publish_at: at(p.day, 14, 0), status: 'scheduled' });
    const pm = `assets/social/stories/${md}-pm-${p.slug}.jpg`;
    stories.push({ out: pm, type: 'post', title: p.short, text: p.storyLine, cover: jpgs[0] });
    queue.push({ id: `story-${md}-pm-${p.slug}`, brand: 'salam', platform: 'instagram', type: 'STORY', media: pm, caption: '', publish_at: at(p.day, 14, 5), status: 'scheduled' });
    if (p.thCarousel) queue.push({ id: `th-${md}-carousel-${p.slug}`, brand: 'salam', platform: 'threads', type: 'CAROUSEL', media: jpgs,
      caption: data.thCaps?.[p.slug] || `${p.short} — листайте.\n\n${p.storyLine}`, publish_at: at(p.day, 14, 10), status: 'scheduled' });
  }
  return { stories, queue };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [file, y, m] = process.argv.slice(2).filter(a => !a.startsWith('--'));
  const data = await import(pathToFileURL(path.resolve(file)).href);
  const { stories, queue } = plan(data, Number(y), Number(m));
  const todo = process.argv.includes('--force') ? stories : stories.filter(s => !existsSync(path.join(ROOT, s.out)));
  if (todo.length) await buildStories(todo);
  console.log(`Истории: ${todo.length} новых из ${stories.length}`);
  if (process.argv.includes('--queue')) {
    const q = JSON.parse(await readFile(QUEUE, 'utf8'));
    const have = new Set(q.posts.map(p => p.id));
    const add = queue.filter(e => !have.has(e.id));
    q.posts.push(...add);
    await writeFile(QUEUE, JSON.stringify(q, null, 2) + '\n');
    console.log(`В очередь добавлено: ${add.length} из ${queue.length}`);
  }
}
