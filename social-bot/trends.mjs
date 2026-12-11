// Анализ трендов, SEO и обложек. Запускается в GitHub Actions (там лежат ключи), раз в неделю или вручную:
//   node social-bot/trends.mjs
// Что собирает:
//   1. Свою статистику: просмотры, охват, сохранения, репосты опубликованных постов (Instagram, Threads, YouTube).
//   2. Тренды ниши на YouTube Shorts по ключевым словам из social-bot/trends-config.json:
//      самые просматриваемые ролики за последние дни, частые слова и хештеги в названиях, длина названий.
//   3. Подсказки поиска YouTube (что люди набирают) — для SEO названий и описаний.
//   4. Обложки: доля обложек с текстом, число слов на обложке, яркость и насыщенность — у трендовых роликов и у наших.
// Результат: social-bot/reports/trends-latest.md (читать человеку) и trends-latest.json (для разбора).
// Чужие картинки в репозиторий не сохраняются — только цифры и ссылки.
// Instagram и TikTok не отдают тренды и трендовый звук через API: эту часть скилл собирает поиском в интернете.
import { readFile, writeFile, mkdir, mkdtemp } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ytClient } from './publish.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DAY = 864e5;

// ---------- чистые функции (проверяются тестами) ----------
const STOP = new Set(('и в во не что он на я с со как а то все она так его но да ты к у же вы за бы по только ее мне было вот от меня еще нет о из ему теперь когда даже ну вдруг ли если уже или ни быть был него до вас нибудь опять уж вам ведь там потом себя ничего ей может они тут где есть надо ней для мы тебя их чем была сам чтоб без будто чего раз тоже себе под будет ж тогда кто этот того потому этого какой совсем ним здесь этом один почти мой тем чтобы нее сейчас были куда зачем всех никогда можно при наконец два об другой хоть после над больше тот через эти нас про всего них какая много разве три эту моя впрочем хорошо свою этой перед иногда лучше чуть том нельзя такой им более всегда конечно всю между это '
  + 'the a an and or of to in on for with is are was it this that my your i you me at by from how what why be as so if not no do does just').split(/\s+/));

export const words = text => (String(text).toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).filter(w => w.length > 2 && !STOP.has(w) && !/^\d+$/.test(w));
export const hashtags = text => (String(text).match(/#[\p{L}\p{N}_]+/gu) || []).map(h => h.toLowerCase());

export function top(list, n = 15) {
  const m = new Map();
  for (const x of list) m.set(x, (m.get(x) || 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n);
}

export function titleStats(titles) {
  const t = titles.filter(Boolean);
  if (!t.length) return null;
  const share = f => Math.round(100 * t.filter(f).length / t.length);
  const len = t.map(s => [...s].length).sort((a, b) => a - b);
  return {
    count: t.length,
    medianLength: len[Math.floor(len.length / 2)],
    withEmoji: share(s => /\p{Extended_Pictographic}/u.test(s)),
    withNumber: share(s => /\d/.test(s)),
    withQuestion: share(s => s.includes('?')),
    withHashtag: share(s => s.includes('#')),
    capsWords: share(s => /\b[\p{Lu}]{3,}\b/u.test(s)),
  };
}

const num = x => (typeof x === 'number' ? x : Number(x) || 0);
export const engagement = r => (r.reach ? Math.round(1000 * (num(r.likes) + num(r.comments) + num(r.saved) + num(r.shares)) / r.reach) / 10 : null);

// Свои посты: среднее по площадке/типу и по часу публикации (UTC)
export function summarizeOwn(rows) {
  const groups = {};
  for (const r of rows) {
    const k = `${r.platform}${r.account === 'en' ? ' (en)' : ''} · ${r.type}`;
    (groups[k] ||= []).push(r);
  }
  const avg = (a, f) => { const v = a.map(f).filter(x => x !== null && x !== undefined); return v.length ? Math.round(v.reduce((s, x) => s + x, 0) / v.length) : null; };
  const byGroup = Object.entries(groups).map(([k, a]) => ({ group: k, posts: a.length, views: avg(a, r => r.views), reach: avg(a, r => r.reach), er: avg(a, r => engagement(r)) }))
    .sort((a, b) => (b.views || 0) - (a.views || 0));
  const hours = {};
  for (const r of rows) if (r.views != null) (hours[new Date(r.publish_at).getUTCHours()] ||= []).push(r.views);
  const byHour = Object.entries(hours).map(([h, v]) => ({ hourUTC: +h, posts: v.length, views: Math.round(v.reduce((s, x) => s + x, 0) / v.length) })).sort((a, b) => a.hourUTC - b.hourUTC);
  const best = [...rows].filter(r => r.views != null).sort((a, b) => b.views - a.views).slice(0, 10);
  const coverCmp = ['cover', 'cover_ms', 'нет'].map(c => {
    const a = rows.filter(r => r.type === 'REELS' && (c === 'нет' ? !r.cover && r.cover_ms == null : c === 'cover' ? r.cover : !r.cover && r.cover_ms != null));
    return { cover: c, posts: a.length, views: avg(a, r => r.views) };
  }).filter(x => x.posts);
  return { byGroup, byHour, best, coverCmp };
}

// ---------- сбор данных ----------
function graph({ fetchFn, token, host, version }) {
  const redact = s => String(s).split(token).join('***');
  return async (p, params = {}) => {
    const res = await fetchFn(`${host}/${version}/${p}?${new URLSearchParams({ ...params, access_token: token })}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.error) throw new Error(redact(`${res.status}: ${(data.error && data.error.message) || 'ошибка'}`));
    return data;
  };
}
const metricsOf = data => Object.fromEntries((data.data || []).map(m => [m.name, m.total_value ? m.total_value.value : (m.values && m.values[0] ? m.values[0].value : null)]));

async function ownStats({ env, fetchFn, posts, now, log, yt }) {
  const since = now - 60 * DAY;
  const done = posts.filter(p => p.status === 'published' && p.media_id && p.type !== 'STORY' && Date.parse(p.publish_at) >= since);
  const rows = []; const errors = new Set();
  const base = p => ({ id: p.id, platform: p.platform, account: p.account || 'main', type: p.type, publish_at: p.publish_at, permalink: p.permalink || null, cover: !!p.cover, cover_ms: p.cover_ms, title: p.title || String(p.caption || '').split('\n')[0].slice(0, 80) });
  const sfx = a => (a === 'en' ? '_EN' : '');
  for (const p of done.filter(p => p.platform === 'instagram')) {
    const token = (env['INSTAGRAM_ACCESS_TOKEN' + sfx(p.account)] || env.INSTAGRAM_ACCESS_TOKEN || '').trim();
    if (!token) { errors.add('Instagram: нет токена'); continue; }
    const g = graph({ fetchFn, token, host: /^IG/.test(token) ? 'https://graph.instagram.com' : 'https://graph.facebook.com', version: env.GRAPH_VERSION || 'v23.0' });
    try {
      let m;
      try { m = metricsOf(await g(`${p.media_id}/insights`, { metric: 'views,reach,likes,comments,saved,shares,total_interactions' })); }
      catch { m = metricsOf(await g(`${p.media_id}/insights`, { metric: 'reach,likes,comments,saved,shares' })); }
      rows.push({ ...base(p), ...m });
    } catch (e) { errors.add(`Instagram: ${e.message}`); }
  }
  for (const p of done.filter(p => p.platform === 'threads')) {
    const token = (env['THREADS_ACCESS_TOKEN' + sfx(p.account)] || '').trim();
    if (!token) { errors.add('Threads: нет токена'); continue; }
    try {
      const m = metricsOf(await graph({ fetchFn, token, host: 'https://graph.threads.net', version: env.THREADS_VERSION || 'v1.0' })(`${p.media_id}/insights`, { metric: 'views,likes,replies,reposts,quotes' }));
      rows.push({ ...base(p), ...m, comments: m.replies, shares: (m.reposts || 0) + (m.quotes || 0) });
    } catch (e) { errors.add(`Threads: ${e.message}`); }
  }
  const ytPosts = done.filter(p => p.platform === 'youtube');
  if (ytPosts.length && yt) {
    for (let i = 0; i < ytPosts.length; i += 50) {
      const chunk = ytPosts.slice(i, i + 50);
      try {
        const r = await yt.get('/videos', { part: 'statistics', id: chunk.map(p => p.media_id).join(',') });
        const st = Object.fromEntries((r.items || []).map(v => [v.id, v.statistics]));
        for (const p of chunk) if (st[p.media_id]) rows.push({ ...base(p), views: num(st[p.media_id].viewCount), likes: num(st[p.media_id].likeCount), comments: num(st[p.media_id].commentCount) });
      } catch (e) { errors.add(`YouTube: ${e.message}`); }
    }
  } else if (ytPosts.length) errors.add('YouTube: нет ключей');
  if (errors.size) log(`⚠️  статистика собрана не полностью:\n   ${[...errors].join('\n   ')}`);
  return { rows, errors: [...errors] };
}

async function ytTrends({ yt, cfg, now, log }) {
  const out = [];
  for (const q of cfg.queries) {
    try {
      const s = await yt.get('/search', { part: 'id', q: q.q, type: 'video', videoDuration: 'short', order: 'viewCount', maxResults: String(cfg.perQuery || 15),
        publishedAfter: new Date(now - (cfg.days || 14) * DAY).toISOString(), regionCode: q.region, relevanceLanguage: q.lang });
      const ids = (s.items || []).map(i => i.id.videoId).filter(Boolean);
      if (!ids.length) { out.push({ ...q, videos: [] }); continue; }
      const v = await yt.get('/videos', { part: 'snippet,statistics', id: ids.join(',') });
      const videos = (v.items || []).map(x => {
        const ageDays = Math.max(1, (now - Date.parse(x.snippet.publishedAt)) / DAY);
        const th = x.snippet.thumbnails || {};
        return { id: x.id, url: `https://www.youtube.com/shorts/${x.id}`, title: x.snippet.title, channel: x.snippet.channelTitle,
          views: num(x.statistics.viewCount), perDay: Math.round(num(x.statistics.viewCount) / ageDays), likes: num(x.statistics.likeCount),
          tags: (x.snippet.tags || []).slice(0, 20), hashtags: hashtags(`${x.snippet.title} ${x.snippet.description || ''}`).slice(0, 15),
          thumb: (th.maxres || th.high || th.medium || th.default || {}).url || null };
      }).sort((a, b) => b.views - a.views);
      out.push({ ...q, videos });
    } catch (e) { log(`⚠️  тренды YouTube «${q.q}»: ${e.message}`); out.push({ ...q, error: e.message, videos: [] }); }
  }
  return out;
}

// Подсказки поиска YouTube (неофициальный адрес Google: если не ответит — просто пропускаем)
async function suggestions({ fetchFn, cfg, log }) {
  const out = {};
  for (const q of cfg.queries) {
    try {
      const res = await fetchFn(`https://suggestqueries.google.com/complete/search?${new URLSearchParams({ client: 'firefox', ds: 'yt', hl: q.lang, oe: 'utf-8', q: q.q })}`);
      const cs = ((res.headers.get('content-type') || '').match(/charset=([\w-]+)/i) || [])[1] || 'utf-8';
      const data = JSON.parse(new TextDecoder(cs).decode(await res.arrayBuffer()).replace(/^\uFEFF/, ''));
      out[q.q] = (data[1] || []).slice(0, 10);
    } catch (e) { log(`⚠️  подсказки «${q.q}»: ${e.message}`); }
  }
  return out;
}

// Обложки: текст (OCR), яркость, насыщенность. Нужны ffmpeg и tesseract; без них часть пропускается.
function has(bin) { try { execFileSync('which', [bin], { stdio: 'ignore' }); return true; } catch { return false; } }
export function imageStats(file, { ocr = has('tesseract') } = {}) {
  const out = {};
  try {
    const j = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-f', 'lavfi', '-i', `movie=${file.replace(/([\\:'])/g, '\\$1')},scale=360:-2,signalstats`,
      '-show_entries', 'frame_tags=lavfi.signalstats.YAVG,lavfi.signalstats.SATAVG', '-of', 'json']).toString());
    const t = j.frames[0].tags;
    out.brightness = Math.round(100 * num(t['lavfi.signalstats.YAVG']) / 255);
    out.saturation = Math.round(100 * num(t['lavfi.signalstats.SATAVG']) / 128);
  } catch { /* нет ffmpeg */ }
  if (ocr) {
    try {
      const text = execFileSync('tesseract', [file, 'stdout', '-l', 'rus+eng', '--psm', '11'], { stdio: ['ignore', 'pipe', 'ignore'] }).toString();
      const w = (text.match(/[\p{L}]{3,}/gu) || []);
      out.words = w.length; out.text = w.slice(0, 8).join(' ');
    } catch { /* нет tesseract */ }
  }
  return out;
}

async function coverStats({ fetchFn, trends, own, log }) {
  const dir = await mkdtemp(path.join(tmpdir(), 'thumbs-'));
  const one = async (url, name) => {
    try {
      const r = await fetchFn(url); if (!r.ok) return null;
      const f = path.join(dir, name + '.jpg'); await writeFile(f, Buffer.from(await r.arrayBuffer()));
      return imageStats(f);
    } catch { return null; }
  };
  const trend = [];
  const seen = new Set();
  for (const t of trends) for (const v of t.videos.slice(0, 8)) {
    if (!v.thumb || seen.has(v.id)) continue; seen.add(v.id);
    const s = await one(v.thumb, 't' + trend.length); if (s) trend.push({ id: v.id, views: v.views, ...s });
  }
  const ours = [];
  for (const p of own) {
    if (p.cover) { try { ours.push({ id: p.id, views: p.views, ...imageStats(path.join(ROOT, p.coverPath)) }); } catch { /* файла нет */ } }
    else if (p.platform === 'youtube' && p.media_id) { const s = await one(`https://i.ytimg.com/vi/${p.media_id}/hqdefault.jpg`, 'o' + ours.length); if (s) ours.push({ id: p.id, views: p.views, ...s }); }
  }
  const sum = a => {
    if (!a.length) return null;
    const avg = k => { const v = a.map(x => x[k]).filter(x => typeof x === 'number'); return v.length ? Math.round(v.reduce((s, x) => s + x, 0) / v.length) : null; };
    const withW = a.filter(x => typeof x.words === 'number');
    return { count: a.length, withText: withW.length ? Math.round(100 * withW.filter(x => x.words >= 2).length / withW.length) : null, words: avg('words'), brightness: avg('brightness'), saturation: avg('saturation') };
  };
  if (!trend.length) log('⚠️  обложки трендов не скачались');
  return { trend: sum(trend), ours: sum(ours), trendItems: trend, ourItems: ours };
}

// ---------- отчёт ----------
const fmt = n => (n == null ? '—' : n >= 1e6 ? (n / 1e6).toFixed(1) + ' млн' : n >= 1e4 ? Math.round(n / 1e3) + ' тыс' : String(n));
export function renderReport(d) {
  const L = [`# Тренды, SEO и обложки — ${d.date}`, '', `Окно трендов: последние ${d.cfg.days || 14} дней, YouTube Shorts. Своя статистика: посты за 60 дней.`, ''];
  L.push('## Наши посты', '');
  if (d.own.rows.length) {
    const s = summarizeOwn(d.own.rows);
    L.push('| Площадка · тип | Постов | Просмотры (ср.) | Охват (ср.) | Вовлечённость, % |', '|---|---|---|---|---|');
    for (const g of s.byGroup) L.push(`| ${g.group} | ${g.posts} | ${fmt(g.views)} | ${fmt(g.reach)} | ${g.er ?? '—'} |`);
    L.push('', '**Лучшие по просмотрам**', '');
    for (const r of s.best) L.push(`- ${fmt(r.views)} — ${r.platform}${r.account === 'en' ? ' (en)' : ''} ${r.type}: ${r.title}${r.permalink ? ` — ${r.permalink}` : ''}`);
    L.push('', '**Час публикации (UTC) → средние просмотры**', '', s.byHour.map(h => `${String(h.hourUTC).padStart(2, '0')}:00 — ${fmt(h.views)} (${h.posts})`).join(' · ') || '—');
    if (s.coverCmp.length) L.push('', '**Reels: обложка → средние просмотры**', '', s.coverCmp.map(c => `${c.cover}: ${fmt(c.views)} (${c.posts})`).join(' · '));
  } else L.push('Статистики пока нет.');
  if (d.own.errors.length) L.push('', `> Не всё собралось: ${d.own.errors.join('; ')}`);
  L.push('', '## Тренды ниши (YouTube Shorts)', '');
  for (const t of d.trends) {
    L.push(`### «${t.q}» (${t.region})`, '');
    if (t.error) { L.push(`Ошибка: ${t.error}`, ''); continue; }
    for (const v of t.videos.slice(0, 8)) L.push(`- ${fmt(v.views)} (${fmt(v.perDay)}/день) — ${v.title} · ${v.channel} — ${v.url}`);
    const st = titleStats(t.videos.map(v => v.title));
    if (st) L.push('', `Названия: медиана ${st.medianLength} знаков · эмодзи ${st.withEmoji}% · цифры ${st.withNumber}% · вопрос ${st.withQuestion}% · хештеги ${st.withHashtag}% · слова КАПСОМ ${st.capsWords}%`);
    const w = top(t.videos.flatMap(v => words(v.title).concat(v.tags.flatMap(words))), 15);
    if (w.length) L.push(`Частые слова: ${w.map(([x, n]) => `${x} (${n})`).join(', ')}`);
    const h = top(t.videos.flatMap(v => v.hashtags), 10);
    if (h.length) L.push(`Хештеги: ${h.map(([x, n]) => `${x} (${n})`).join(' ')}`);
    L.push('');
  }
  L.push('## Что ищут (подсказки YouTube)', '');
  const sg = Object.entries(d.suggest);
  if (sg.length) for (const [q, a] of sg) L.push(`- **${q}**: ${a.join(' · ') || '—'}`);
  else L.push('Подсказки не получены.');
  L.push('', '## Обложки', '');
  const c = d.covers;
  const row = (n, s) => (s ? `| ${n} | ${s.count} | ${s.withText ?? '—'} | ${s.words ?? '—'} | ${s.brightness ?? '—'} | ${s.saturation ?? '—'} |` : `| ${n} | 0 | — | — | — | — |`);
  L.push('| | Обложек | С текстом, % | Слов (ср.) | Яркость, % | Насыщенность, % |', '|---|---|---|---|---|---|', row('Тренды', c.trend), row('Наши', c.ours));
  L.push('', '_Яркость и насыщенность — среднее по кадру (0–100). Текст распознан автоматически, мелкие надписи могут не попасть._', '');
  return L.join('\n');
}

export async function main({ env = process.env, fetchFn = fetch, now = Date.now(), log = console.log, root = ROOT, write = true } = {}) {
  const cfg = JSON.parse(await readFile(path.join(root, 'social-bot', 'trends-config.json'), 'utf8'));
  const posts = JSON.parse(await readFile(path.join(root, 'social-bot', 'queue.json'), 'utf8')).posts;
  const yt = env.YOUTUBE_CLIENT_ID && env.YOUTUBE_REFRESH_TOKEN
    ? ytClient({ fetchFn, clientId: env.YOUTUBE_CLIENT_ID, clientSecret: env.YOUTUBE_CLIENT_SECRET, refreshToken: env.YOUTUBE_REFRESH_TOKEN }) : null;
  const own = await ownStats({ env, fetchFn, posts, now, log, yt });
  const byId = Object.fromEntries(posts.map(p => [p.id, p]));
  for (const r of own.rows) { const p = byId[r.id]; r.coverPath = p.cover || null; r.media_id = p.media_id; }
  const trends = yt ? await ytTrends({ yt, cfg, now, log }) : (log('⚠️  нет ключей YouTube — тренды не собраны'), []);
  const suggest = await suggestions({ fetchFn, cfg, log });
  const covers = await coverStats({ fetchFn, trends, own: own.rows, log });
  const data = { date: new Date(now).toISOString().slice(0, 10), cfg, own, trends, suggest, covers };
  const md = renderReport(data);
  if (write) {
    const dir = path.join(root, 'social-bot', 'reports'); await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, 'trends-latest.json'), JSON.stringify(data, null, 1) + '\n');
    await writeFile(path.join(dir, 'trends-latest.md'), md + '\n');
  }
  log(md);
  return data;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch(e => { console.error('❌', e.message); process.exit(1); });
}
