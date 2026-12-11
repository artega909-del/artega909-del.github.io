// Добавляет в social-bot/queue.json записи из файла данных (Instagram + Threads для @artega.videodesigner).
//   node social-bot/design/queue-add.mjs <data.mjs> <год> <месяц>
// Карусель дня D: Instagram в 19:10 Нью-Йорка (зимой это 00:10 UTC следующего дня), Threads через 2 минуты.
// Одиночный пост дня D: 12:10 Нью-Йорка (17:10 UTC), Threads в 17:12.
// Уже существующие id не трогает. Летом (EDT) время нужно сдвинуть на час — тогда передайте --utc-offset -4.
import { readFile, writeFile } from 'node:fs/promises';
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const QUEUE = path.join(ROOT, 'social-bot', 'queue.json');

export function entries({ carousels = [], singles = [] }, year, month, nyOffset = -5) {
  const at = (day, h, m) => new Date(Date.UTC(year, month - 1, day, h - nyOffset, m)).toISOString().replace('.000Z', 'Z');
  const out = [];
  for (const c of carousels) {
    const dir = `assets/social/en-${c.n}-${c.slug}`;
    const jpgs = readdirSync(path.join(ROOT, dir)).filter(f => /^\d\d\.jpg$/.test(f) && f !== '01.jpg').sort();
    out.push({ id: `en-ig-${c.n}-${c.slug}`, brand: 'salam', account: 'en', platform: 'instagram', type: 'CAROUSEL',
      media: [`${dir}/01.mp4`, ...jpgs.map(f => `${dir}/${f}`)], caption: c.ig, publish_at: at(c.day, 19, 10), status: 'scheduled' });
    out.push({ id: `en-th-${c.n}-${c.slug}`, brand: 'salam', account: 'en', platform: 'threads', type: 'TEXT',
      caption: c.th, publish_at: at(c.day, 19, 12), status: 'scheduled' });
  }
  for (const s of singles) {
    out.push({ id: `en-ig-s-${s.slug}`, brand: 'salam', account: 'en', platform: 'instagram', type: 'IMAGE',
      media: `assets/social/en-s-${s.slug}/01.jpg`, caption: s.ig, publish_at: at(s.day, 12, 10), status: 'scheduled' });
    out.push({ id: `en-th-s-${s.slug}`, brand: 'salam', account: 'en', platform: 'threads', type: 'TEXT',
      caption: s.th, publish_at: at(s.day, 12, 12), status: 'scheduled' });
  }
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [file, y, m] = process.argv.slice(2);
  const oi = process.argv.indexOf('--utc-offset');
  const data = await import(pathToFileURL(path.resolve(file)).href);
  const q = JSON.parse(await readFile(QUEUE, 'utf8'));
  const have = new Set(q.posts.map(p => p.id));
  const add = entries(data, Number(y), Number(m), oi > 0 ? Number(process.argv[oi + 1]) : -5).filter(e => !have.has(e.id));
  q.posts.push(...add);
  await writeFile(QUEUE, JSON.stringify(q, null, 2) + '\n');
  console.log(`Добавлено записей: ${add.length}` + (add.length ? ` (${add[0].publish_at} … ${add.at(-1).publish_at})` : ''));
}
