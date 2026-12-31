#!/usr/bin/env node
// Публикация в Instagram и Threads по очереди social-bot/queue.json (официальные API Meta).
//
//   node social-bot/publish.mjs check     — проверить, что токен и аккаунт работают (ничего не публикует)
//   node social-bot/publish.mjs dry-run   — показать, что вышло бы в эфир сейчас (ничего не публикует)
//   node social-bot/publish.mjs publish   — опубликовать всё, что пора (режим по умолчанию)
//
// Секреты берутся только из переменных окружения INSTAGRAM_ACCESS_TOKEN, INSTAGRAM_ACCOUNT_ID
// и THREADS_ACCESS_TOKEN (необязательный: без него записи для Threads просто ждут).
// Второй аккаунт (поле "account": "en" в записи очереди): INSTAGRAM_ACCOUNT_ID_EN, THREADS_ACCESS_TOKEN_EN
// и при необходимости INSTAGRAM_ACCESS_TOKEN_EN (иначе берётся основной токен системного пользователя).
// Токен «входа через Instagram» (начинается с IG) работает через graph.instagram.com и живёт 60 дней — бот его продлевает.
// YouTube Shorts (platform: youtube): YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET и YOUTUBE_REFRESH_TOKEN (для en — YOUTUBE_REFRESH_TOKEN_EN).
// TikTok (platform: tiktok, type DRAFT — черновик во «Входящие»): TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET и зашифрованный
// файл токена social-bot/tiktok-token[-en].json (создаётся workflow «TikTok — подключение», см. tiktok.mjs).
// Токены не печатаются в логах и не попадают в файлы.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { ttClient, publishTikTok, validateTikTok, tokenFile } from './tiktok.mjs';

const SITE = 'https://artega909-del.github.io';
const DEFAULT_QUEUE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'queue.json');
const HOUR = 3600e3;
const DAY = 24 * HOUR;
const isVideo = u => /\.(mp4|mov)(\?|#|$)/i.test(u);

// Файл из репозитория (assets/x.mp4) → публичная ссылка на GitHub Pages; готовую https-ссылку оставляем как есть.
export function mediaUrl(media, site = SITE) {
  if (/^https:\/\//i.test(media)) return media;
  return site + '/' + String(media).replace(/^\/+/, '').split('/').map(encodeURIComponent).join('/');
}

function validateYouTube(item, errs) { // YouTube Shorts: вертикальное видео до 3 минут, заголовок обязателен
  if (item.type !== 'SHORT') errs.push('для YouTube type должен быть SHORT');
  if (typeof item.media !== 'string' || !isVideo(item.media)) errs.push('для YouTube нужен один файл .mp4 или .mov');
  else if (!/^https:\/\//i.test(item.media) && (/^[a-z][a-z0-9+.-]*:/i.test(item.media) || item.media.split('/').includes('..'))) errs.push('media: путь внутри репозитория (assets/…) или ссылка https://');
  const title = item.title ?? '';
  if (typeof title !== 'string' || !title.trim()) errs.push('для YouTube нужен title (заголовок)');
  else if ([...title].length > 100 || /[<>]/.test(title)) errs.push('title: до 100 символов, без < и >');
  if (typeof (item.caption ?? '') !== 'string' || [...(item.caption || '')].length > 5000 || /[<>]/.test(item.caption || '')) errs.push('описание YouTube: до 5000 символов, без < и >');
  if (item.tags !== undefined && (!Array.isArray(item.tags) || item.tags.join(',').length > 450)) errs.push('tags: список слов, всего до 450 символов');
  if (item.account !== undefined && !/^[a-z]{2,10}$/.test(item.account)) errs.push('account: короткое имя аккаунта латиницей, например en');
  if (item.thumbnail !== undefined && (typeof item.thumbnail !== 'string' || !/\.(jpe?g|png)$/i.test(item.thumbnail) || /^[a-z][a-z0-9+.-]*:/i.test(item.thumbnail) || item.thumbnail.split('/').includes('..')))
    errs.push('thumbnail: картинка .jpg или .png из репозитория (assets/…)');
  if (Number.isNaN(Date.parse(item.publish_at))) errs.push('publish_at: время вида 2026-12-01T09:00:00Z');
  return errs;
}

// Повтор ролика с новым хуком: hook.overlay — заставка 1080×1920 (прозрачный PNG или непрозрачная карточка JPG), она лежит
// поверх первых секунд ролика и плавно исчезает (как у shorts-intro.mjs). Видео собирается при публикации во временную папку .render/ и в репозиторий
// не попадает: сайт на GitHub Pages ограничен 1 ГБ, а каждая копия ролика — ещё 10–30 МБ.
//   "hook": { "overlay": "assets/…/x.png", "hold": 1.2, "fade": 0.4, "trim": 0.5 }  (trim — срезать начало исходника, сек)
const HOOK_TYPES = { instagram: 'REELS', youtube: 'SHORT', tiktok: 'DRAFT' };
function hookErrors(item) {
  const h = item.hook, errs = [];
  if (!h || typeof h !== 'object') return ['hook: объект { overlay: "assets/….png" }'];
  if (HOOK_TYPES[item.platform] !== item.type) errs.push('hook бывает только у видео: REELS, SHORT или черновика TikTok');
  const local = m => typeof m === 'string' && !/^[a-z][a-z0-9+.-]*:/i.test(m) && !m.split('/').includes('..');
  if (!local(h.overlay) || !/\.(png|jpe?g)$/i.test(h.overlay)) errs.push('hook.overlay: картинка .png (прозрачная) или .jpg (карточка во весь экран) из репозитория');
  if (!local(item.media) || !isVideo(item.media)) errs.push('с hook media — исходный ролик .mp4 из репозитория (assets/…)');
  for (const k of ['hold', 'fade', 'trim']) if (h[k] !== undefined && !(typeof h[k] === 'number' && h[k] >= 0 && h[k] <= 10)) errs.push(`hook.${k}: число секунд от 0 до 10`);
  return errs;
}
export function hookArgs(h, src, overlay, out) {
  const hold = h.hold ?? 1.2, fade = h.fade ?? 0.4;
  return ['-v', 'error', '-y', ...(h.trim ? ['-ss', String(h.trim)] : []), '-i', src, '-loop', '1', '-t', String(hold + fade), '-i', overlay,
    '-filter_complex', `[1:v][0:v]scale2ref=flags=lanczos[o0][b];[o0]format=rgba,fade=t=out:st=${hold}:d=${fade}:alpha=1[o];[b][o]overlay=0:0:eof_action=pass,format=yuv420p[v]`,
    '-map', '[v]', '-map', '0:a?', '-c:v', 'libx264', '-crf', '20', '-preset', 'veryfast', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', out];
}
let ffmpegReady = false;
export async function renderHook(item, ctx) {
  const rel = `.render/${item.id}.mp4`, out = path.join(ctx.repoRoot, rel);
  if (existsSync(out)) return rel;
  for (const f of [item.media, item.hook.overlay]) if (!existsSync(path.join(ctx.repoRoot, f))) throw new Error(`нет файла ${f}`);
  if (!ffmpegReady) {
    try { execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' }); }
    catch { ctx.log('ffmpeg не найден — ставлю'); execFileSync('sudo', ['apt-get', 'update', '-qq'], { stdio: 'ignore' }); execFileSync('sudo', ['apt-get', 'install', '-y', '-qq', 'ffmpeg'], { stdio: 'ignore' }); }
    ffmpegReady = true;
  }
  await mkdir(path.dirname(out), { recursive: true });
  try { execFileSync('ffmpeg', hookArgs(item.hook, path.join(ctx.repoRoot, item.media), path.join(ctx.repoRoot, item.hook.overlay), out), { stdio: ['ignore', 'ignore', 'pipe'] }); }
  catch (e) { throw new Error('не удалось собрать ролик с заставкой: ' + String(e.stderr || e.message).trim().slice(-300)); }
  return rel;
}

// Проверка записи очереди. Возвращает список проблем (пустой — всё в порядке).
export function validate(item) {
  const errs = validateBase(item);
  if (item.hook !== undefined) errs.push(...hookErrors(item));
  return errs;
}

function validateBase(item) {
  const errs = [];
  if (!item.id) errs.push('нет id');
  const threads = item.platform === 'threads';
  if (item.platform === 'youtube') return validateYouTube(item, errs);
  if (item.platform === 'tiktok') return validateTikTok(item, errs);
  if (item.platform !== 'instagram' && !threads) errs.push(`платформа «${item.platform}» пока не поддерживается`);
  const types = threads ? ['TEXT', 'IMAGE', 'VIDEO', 'CAROUSEL'] : ['REELS', 'IMAGE', 'CAROUSEL', 'STORY'];
  if (!types.includes(item.type)) errs.push(`type должен быть ${types.slice(0, -1).join(', ')} или ${types.at(-1)}${threads ? ' (для Threads)' : ''}`);
  const checkOne = media => {
    if (typeof media !== 'string' || !media) { errs.push('не указан media'); return; }
    const isHttps = /^https:\/\//i.test(media);
    if (!isHttps && (/^[a-z][a-z0-9+.-]*:/i.test(media) || media.split('/').includes('..'))) {
      errs.push('media: путь внутри репозитория (assets/…) или ссылка https://');
    }
    if (threads) {
      if (item.type === 'IMAGE' && !/\.(jpe?g|png)(\?|#|$)/i.test(media)) errs.push('для IMAGE в Threads нужен JPEG или PNG');
      if (item.type === 'VIDEO' && !isVideo(media)) errs.push('для VIDEO нужен файл .mp4 или .mov');
      if (item.type === 'CAROUSEL' && !/\.(jpe?g|png|mp4|mov)(\?|#|$)/i.test(media)) errs.push('в карусели Threads — JPEG, PNG или видео .mp4/.mov');
      return;
    }
    if (item.type === 'REELS' && !isVideo(media)) errs.push('для REELS нужен файл .mp4 или .mov');
    if (item.type === 'STORY' && !/\.(jpe?g|mp4|mov)(\?|#|$)/i.test(media)) errs.push('для STORY нужен JPEG (.jpg) или видео .mp4/.mov');
    if (item.type === 'CAROUSEL' && isVideo(media)) return; // в карусели Instagram можно видео (например, анимированная обложка)
    if (!['REELS', 'STORY'].includes(item.type) && !/\.jpe?g(\?|#|$)/i.test(media)) errs.push(`для ${item.type} нужен JPEG (.jpg)`);
  };
  const maxSlides = threads ? 20 : 10;
  if (item.type === 'CAROUSEL') {
    if (!Array.isArray(item.media) || item.media.length < 2 || item.media.length > maxSlides) errs.push(`для CAROUSEL media — список из 2–${maxSlides} ${threads ? 'файлов' : 'картинок'}`);
    else item.media.forEach(checkOne);
  } else if (threads && item.type === 'TEXT') {
    if (item.media !== undefined) errs.push('у TEXT нет media: для поста с файлом укажите type IMAGE, VIDEO или CAROUSEL');
  } else checkOne(item.media);
  const caption = item.caption ?? '';
  if (typeof caption !== 'string') errs.push('caption должен быть текстом');
  else if (threads) {
    if ([...caption].length > 500) errs.push('текст для Threads длиннее 500 символов');
    if (item.type === 'TEXT' && !caption.trim()) errs.push('у TEXT должен быть текст в caption');
  } else {
    if ([...caption].length > 2200) errs.push('подпись длиннее 2200 символов');
    if ((caption.match(/#[\p{L}\p{N}_]+/gu) || []).length > 30) errs.push('больше 30 хештегов');
  }
  if (item.link !== undefined) {
    if (!threads || item.type !== 'TEXT') errs.push('link (ссылка с превью) бывает только у текстового поста Threads');
    else if (typeof item.link !== 'string' || !/^https:\/\/\S+$/i.test(item.link)) errs.push('link: ссылка вида https://…');
  }
  if (item.account !== undefined && !/^[a-z]{2,10}$/.test(item.account)) errs.push('account: короткое имя аккаунта латиницей, например en (без поля — основной аккаунт)');
  if (Number.isNaN(Date.parse(item.publish_at))) errs.push('publish_at: время вида 2026-12-01T09:00:00Z');
  if (item.cover_ms !== undefined && !(Number.isInteger(item.cover_ms) && item.cover_ms >= 0)) errs.push('cover_ms: целое число миллисекунд от начала видео (кадр-обложка)');
  if (item.cover_ms !== undefined && item.type !== 'REELS') errs.push('cover_ms бывает только у REELS');
  if (item.cover !== undefined) { // своя обложка Reels: картинка JPEG из репозитория или https-ссылка
    if (item.type !== 'REELS' || item.platform === 'threads') errs.push('cover (своя обложка) бывает только у REELS');
    else if (typeof item.cover !== 'string' || !/\.jpe?g$/i.test(item.cover)) errs.push('cover: картинка .jpg');
  }
  return errs;
}

function graphClient({ fetchFn, token, host = 'https://graph.facebook.com', version, name = 'Instagram' }) {
  const redact = s => String(s).split(token).join('***');
  // noVersion — для адресов без версии API (продление токена Threads)
  async function call(method, pathname, params = {}, { noVersion = false } = {}) {
    const body = new URLSearchParams({ ...params, access_token: token });
    let url = host + (noVersion ? '' : '/' + version) + pathname;
    let init;
    if (method === 'GET') { url += '?' + body; init = { method }; }
    else init = { method, headers: { 'content-type': 'application/x-www-form-urlencoded' }, body };
    let res;
    try { res = await fetchFn(url, init); }
    catch (e) { throw new Error(redact(`нет связи с ${name} API: ` + (e && e.message))); }
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.error) {
      const e = data.error || {};
      const code = e.code ? ` (код ${e.code}${e.error_subcode ? '/' + e.error_subcode : ''})` : '';
      throw new Error(redact(`${name} API ${res.status}: ${e.message || 'ошибка'}${code}`));
    }
    return data;
  }
  return { call, redact, token, version };
}

// Проверка, что все файлы поста доступны по публичной ссылке. bad — первый недоступный файл.
async function checkFiles(item, ctx) {
  if (item.media === undefined) return { urls: [], bad: null, text: 'текст без файла' };
  const urls = [].concat(item.media).map(m => mediaUrl(m, ctx.site));
  let bad = null;
  for (const url of urls) {
    const head = await ctx.fetchFn(url, { method: 'HEAD', redirect: 'follow' }).catch(() => null);
    if (!head || !head.ok) { bad = { url, status: head ? head.status : 'нет ответа' }; break; }
  }
  const text = urls.length === 1 ? `${urls[0]} [файл: ${bad ? bad.status : 200}]`
    : `${urls.length} слайдов, ${urls[0]} … [файлы: ${bad ? `${bad.status} — ${bad.url}` : 'все 200'}]`;
  return { urls, bad, text };
}

async function publishOne(item, ctx) {
  const { api, igId, fetchFn, sleep } = ctx;
  // Файлы должны уже быть доступны по ссылке (GitHub Pages обновляется не мгновенно) — иначе ждём следующего запуска.
  // localFile — ролик собран при публикации (hook) и загружается напрямую, по ссылке проверяем только обложку
  const files = await checkFiles(item.localFile ? { media: item.cover ? [item.cover] : undefined } : item.cover ? { ...item, media: [].concat(item.media, item.cover) } : item, ctx);
  if (files.bad) return { skipped: `файл пока не доступен по ссылке (${files.bad.status}): ${files.bad.url}` };
  const url = files.urls[0];
  const waitReady = async id => { // ждём, пока Instagram обработает файл
    for (let i = 0; ; i++) {
      const st = await api.call('GET', `/${id}`, { fields: 'status_code,status' });
      if (st.status_code === 'FINISHED') return;
      if (st.status_code === 'ERROR' || st.status_code === 'EXPIRED') throw new Error('Instagram не смог обработать файл: ' + st.status_code + (st.status && st.status !== st.status_code ? ' — ' + st.status : ''));
      if (i >= ctx.maxPolls) throw new Error('Instagram слишком долго обрабатывает файл');
      await sleep(ctx.pollMs);
    }
  };

  // Защита от повторной публикации: если прошлый запуск опубликовал пост, но не успел сохранить статус
  // (сбой, отменённый запуск, конфликт при git push), такой же пост уже есть в аккаунте — второй раз не публикуем.
  const caption = (item.caption || '').trim();
  if (caption && !item.repeat) {
    try {
      const recent = await api.call('GET', `/${igId}/media`, { fields: 'id,caption,permalink', limit: '25' });
      const same = (recent.data || []).find(m => (m.caption || '').trim() === caption);
      if (same) return { media_id: same.id, permalink: same.permalink || null, duplicate: true };
    } catch (e) { ctx.log(`⚠️  ${item.id}: не удалось проверить последние посты на повтор (${e.message}), публикую`); }
  }

  const params = { caption: item.caption || '' };
  if (item.type === 'STORY') { // история: картинка или видео 9:16, подписи у историй нет
    delete params.caption; params.media_type = 'STORIES';
    if (/\.(mp4|mov)(\?|#|$)/i.test(url)) params.video_url = url; else params.image_url = url;
  } else if (item.type === 'REELS') {
    params.media_type = 'REELS'; params.share_to_feed = 'true';
    if (item.localFile) params.upload_type = 'resumable'; else params.video_url = url;
    if (item.cover_ms !== undefined) params.thumb_offset = String(item.cover_ms);
    if (item.cover) params.cover_url = mediaUrl(item.cover, ctx.site);
  } else if (item.type === 'CAROUSEL') { // сначала каждый слайд отдельно, потом общий контейнер
    const children = [];
    for (const u of files.urls) {
      const child = await api.call('POST', `/${igId}/media`, { ...(isVideo(u) ? { media_type: 'VIDEO', video_url: u } : { image_url: u }), is_carousel_item: 'true' });
      await waitReady(child.id); children.push(child.id);
    }
    params.media_type = 'CAROUSEL'; params.children = children.join(',');
  } else params.image_url = url;

  // Отметка «Информация об ИИ»: без неё Instagram не рекомендует реалистичные ИИ-посты неподписчикам (с 02.12.2026).
  // У карусели — только на общем контейнере. Настоящая съёмка: "ai": false в записи.
  if (item.ai !== false) params.is_ai_generated = 'true';
  let created;
  try { created = await api.call('POST', `/${igId}/media`, params); }
  catch (e) {
    if (!params.is_ai_generated || !/is_ai_generated/i.test(e.message)) throw e;
    ctx.log(`⚠️  ${item.id}: Instagram не принял отметку об ИИ (${e.message}), публикую без неё`);
    delete params.is_ai_generated; created = await api.call('POST', `/${igId}/media`, params);
  }
  if (item.localFile) await uploadResumable(created, item.localFile, ctx);
  await waitReady(created.id);
  const pub = await api.call('POST', `/${igId}/media_publish`, { creation_id: created.id });
  let permalink = null;
  try { permalink = (await api.call('GET', `/${pub.id}`, { fields: 'permalink' })).permalink || null; } catch { /* ссылка не обязательна */ }
  return { media_id: pub.id, permalink };
}

// Загрузка своего файла в контейнер Instagram (upload_type=resumable): байты уходят на rupload.facebook.com.
async function uploadResumable(created, rel, ctx) {
  const bytes = await readFile(path.join(ctx.repoRoot, rel));
  const url = created.uri || `https://rupload.facebook.com/ig-api-upload/${ctx.api.version}/${created.id}`;
  let res;
  try { res = await ctx.fetchFn(url, { method: 'POST', headers: { authorization: 'OAuth ' + ctx.api.token, offset: '0', file_size: String(bytes.length) }, body: bytes }); }
  catch (e) { throw new Error('нет связи с сервером загрузки Instagram: ' + (e && e.message)); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success === false || data.error)
    throw new Error(ctx.api.redact(`Instagram не принял файл ролика (${res.status}): ${(data.error && data.error.message) || (data.debug_info && data.debug_info.message) || 'без пояснения'}`));
}

// Threads: порядок тот же, что у Instagram, — контейнер → ожидание обработки → публикация.
async function threadsUser(ctx) {
  if (!ctx.threads.me) ctx.threads.me = await ctx.threads.call('GET', '/me', { fields: 'id,username' });
  return ctx.threads.me;
}

async function publishThreads(item, ctx) {
  const api = ctx.threads;
  const files = await checkFiles(item, ctx);
  if (files.bad) return { skipped: `файл пока не доступен по ссылке (${files.bad.status}): ${files.bad.url}` };
  const uid = (await threadsUser(ctx)).id;
  const waitReady = async id => {
    for (let i = 0; ; i++) {
      const st = await api.call('GET', `/${id}`, { fields: 'status,error_message' });
      if (st.status === 'FINISHED' || st.status === 'PUBLISHED') return;
      if (st.status === 'ERROR' || st.status === 'EXPIRED') throw new Error('Threads не смог обработать файл: ' + st.status + (st.error_message ? ' — ' + st.error_message : ''));
      if (i >= ctx.maxPolls) throw new Error('Threads слишком долго обрабатывает файл');
      await ctx.sleep(ctx.pollMs);
    }
  };

  // Защита от повторной публикации — по тексту среди последних постов (как у Instagram по подписи).
  const text = (item.caption || '').trim();
  if (text && !item.repeat) {
    try {
      const recent = await api.call('GET', `/${uid}/threads`, { fields: 'id,text,permalink', limit: '25' });
      const same = (recent.data || []).find(m => (m.text || '').trim() === text);
      if (same) return { media_id: same.id, permalink: same.permalink || null, duplicate: true };
    } catch (e) { ctx.log(`⚠️  ${item.id}: не удалось проверить последние посты Threads на повтор (${e.message}), публикую`); }
  }

  const one = u => (isVideo(u) ? { media_type: 'VIDEO', video_url: u } : { media_type: 'IMAGE', image_url: u });
  let params;
  if (item.type === 'TEXT') {
    params = { media_type: 'TEXT', text };
    if (item.link) params.link_attachment = item.link;
  } else if (item.type === 'CAROUSEL') {
    const children = [];
    for (const u of files.urls) {
      const child = await api.call('POST', `/${uid}/threads`, { ...one(u), is_carousel_item: 'true' });
      await waitReady(child.id); children.push(child.id);
    }
    params = { media_type: 'CAROUSEL', children: children.join(','), text };
  } else params = { ...one(files.urls[0]), text };

  const created = await api.call('POST', `/${uid}/threads`, params);
  // Ждём готовности контейнера и для текста: если опубликовать сразу, Threads отвечает «resource does not exist».
  await waitReady(created.id);
  let pub;
  for (let i = 0; ; i++) {
    try { pub = await api.call('POST', `/${uid}/threads_publish`, { creation_id: created.id }); break; }
    catch (e) { // контейнер ещё не виден сервису публикации — короткая пауза и ещё попытка
      if (i >= 3 || !/does not exist|4279009/.test(e.message)) throw e;
      await ctx.sleep(Math.max(ctx.pollMs, 1) * 2);
    }
  }
  let permalink = null;
  try { permalink = (await api.call('GET', `/${pub.id}`, { fields: 'permalink' })).permalink || null; } catch { /* ссылка не обязательна */ }
  return { media_id: pub.id, permalink };
}

// YouTube: доступ по постоянному ключу (refresh token) — каждый запуск получает временный ключ доступа.
export function ytClient({ fetchFn, clientId, clientSecret, refreshToken }) {
  const secrets = [clientSecret, refreshToken].filter(Boolean);
  let access = null;
  const redact = s => [...secrets, access].filter(Boolean).reduce((t, x) => t.split(x).join('***'), String(s));
  async function json(res, what) {
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.error) {
      const e = data.error || {}; const msg = typeof e === 'string' ? `${e}${data.error_description ? ': ' + data.error_description : ''}` : (e.message || 'ошибка');
      const reason = e.errors && e.errors[0] && e.errors[0].reason ? ` (${e.errors[0].reason})` : '';
      throw new Error(redact(`YouTube ${what} ${res.status}: ${msg}${reason}`));
    }
    return data;
  }
  async function token() {
    if (access) return access;
    const res = await fetchFn('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, refresh_token: refreshToken, grant_type: 'refresh_token' }).toString() });
    access = (await json(res, 'вход')).access_token; return access;
  }
  async function get(pathname, params) {
    const res = await fetchFn('https://www.googleapis.com/youtube/v3' + pathname + '?' + new URLSearchParams(params), { headers: { authorization: 'Bearer ' + await token() } });
    return json(res, 'API');
  }
  return { token, get, json, redact, get access() { return access; } };
}

async function publishYouTube(item, ctx) {
  const yt = ctx.yt;
  // ролик с заставкой (hook) собран в .render/ на диске, по ссылке его нет — проверять нечего
  const files = await checkFiles(item.hook ? { media: undefined } : item, ctx);
  if (files.bad) return { skipped: `файл пока не доступен по ссылке (${files.bad.status}): ${files.bad.url}` };
  const title = item.title.trim();
  if (!item.repeat) { // защита от повтора: такое же название среди последних загрузок канала
    try {
      const ch = await yt.get('/channels', { part: 'contentDetails', mine: 'true' });
      const up = ch.items && ch.items[0] && ch.items[0].contentDetails.relatedPlaylists.uploads;
      if (up) {
        const list = await yt.get('/playlistItems', { part: 'snippet', playlistId: up, maxResults: '25' });
        const same = (list.items || []).find(v => (v.snippet.title || '').trim() === title);
        if (same) { const id = same.snippet.resourceId.videoId; return { media_id: id, permalink: `https://www.youtube.com/shorts/${id}`, duplicate: true }; }
      }
    } catch (e) { ctx.log(`⚠️  ${item.id}: не удалось проверить последние видео канала на повтор (${e.message}), загружаю`); }
  }
  // файл: из репозитория (бот работает в его копии), иначе скачиваем по ссылке
  let bytes = null;
  if (!/^https:\/\//i.test(item.media)) bytes = await readFile(path.join(ctx.repoRoot, item.media)).catch(() => null);
  if (!bytes && item.hook) throw new Error('не найден собранный ролик с заставкой: ' + item.media);
  if (!bytes) { const r = await ctx.fetchFn(files.urls[0]); if (!r.ok) throw new Error(`не удалось скачать видео (${r.status})`); bytes = Buffer.from(await r.arrayBuffer()); }
  const privacy = item.privacy || 'public';
  const meta = { snippet: { title, description: item.caption || '', tags: item.tags || [], categoryId: item.category || '22' },
    status: { privacyStatus: privacy, selfDeclaredMadeForKids: false, containsSyntheticMedia: item.ai !== false } };
  const init = await ctx.fetchFn('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', { method: 'POST',
    headers: { authorization: 'Bearer ' + await yt.token(), 'content-type': 'application/json; charset=UTF-8', 'x-upload-content-type': 'video/mp4', 'x-upload-content-length': String(bytes.length) },
    body: JSON.stringify(meta) });
  if (!init.ok) await yt.json(init, 'загрузка');
  const loc = init.headers.get('location');
  if (!loc) throw new Error('YouTube не вернул адрес для загрузки файла');
  const done = await yt.json(await ctx.fetchFn(loc, { method: 'PUT', headers: { 'content-type': 'video/mp4' }, body: bytes }), 'загрузка файла');
  const got = done.status && done.status.privacyStatus;
  const notes = [];
  if (got && got !== privacy) notes.push(`YouTube выставил доступ «${got}» вместо «${privacy}»: видимо, API-проект ещё не прошёл проверку YouTube`);
  if (item.thumbnail) { // своя обложка; если YouTube её не примет, видео всё равно опубликовано
    try {
      const img = await readFile(path.join(ctx.repoRoot, item.thumbnail));
      await yt.json(await ctx.fetchFn(`https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=${done.id}&uploadType=media`, {
        method: 'POST', headers: { authorization: 'Bearer ' + await yt.token(), 'content-type': /\.png$/i.test(item.thumbnail) ? 'image/png' : 'image/jpeg' }, body: img }), 'обложка');
    } catch (e) { notes.push('обложка не поставилась: ' + e.message); }
  }
  return { media_id: done.id, permalink: `https://www.youtube.com/shorts/${done.id}`, note: notes.join('; ') || null };
}

// Токен Threads живёт 60 дней. Пока он действует, его можно продлевать запросом — бот делает это сам.
// Возвращает, сколько дней осталось (null — узнать не удалось), и предупреждение, если пора действовать вручную.
async function threadsTokenCare({ api, log, now, renew }) {
  let left = null;
  try {
    const d = (await api.call('GET', '/debug_token', { input_token: api.token })).data || {};
    if (d.expires_at) left = (d.expires_at * 1000 - now()) / DAY;
  } catch { /* срок узнаем из ответа на продление */ }
  if (renew && (left === null || left < 45)) {
    try {
      const r = await api.call('GET', '/refresh_access_token', { grant_type: 'th_refresh_token' }, { noVersion: true });
      if (r.access_token === api.token) {
        if (r.expires_in) left = r.expires_in / 86400;
        log(`Токен Threads продлён${left !== null ? `, действует ещё ${Math.floor(left)} дн.` : ''}`);
      } else if (r.access_token) {
        log('⚠️  Threads выдал при продлении другой токен. Бот не может сам записать его в секреты: срок текущего токена не изменился.');
      }
    } catch (e) { if (left === null || left < 20) log('⚠️  продлить токен Threads не удалось: ' + e.message); }
  }
  const warning = left !== null && left < 10
    ? `токен Threads истекает через ${Math.max(0, Math.floor(left))} дн.: выпустите новый и обновите секрет THREADS_ACCESS_TOKEN` : null;
  if (warning) log('⚠️  ' + warning);
  return { left, warning };
}

// Подсказки, если доступ к аккаунту не получен. Секреты не показываем: ID печатается только началом и длиной.
async function diagnose({ api, igId, log }) {
  log(`ID аккаунта в секрете: ${igId.length} цифр, начинается с «${igId.slice(0, 5)}». ID Instagram-аккаунта обычно из 17 цифр и начинается с 17841.`);
  try {
    const me = await api.call('GET', '/me', { fields: 'id,name' });
    log(`Токен принадлежит: ${me.name || '?'} (id ${me.id}). Должен быть системный пользователь salam-bot.`);
  } catch (e) { log('Токен не удалось проверить: ' + e.message); }
  try { // какие именно объекты доступны токену: Meta отдаёт их в granular_scopes (ID аккаунтов не секретны)
    const d = (await api.call('GET', '/debug_token', { input_token: api.token })).data || {};
    log(`Токен: действителен=${d.is_valid}, приложение ${d.app_id}, срок ${d.expires_at ? new Date(d.expires_at * 1000).toISOString() : 'не истекает'}`);
    const ids = [...new Set((d.granular_scopes || []).filter(s => /^instagram_/.test(s.scope)).flatMap(s => s.target_ids || []))];
    if (!ids.length) log('⚠️  токену не назначен ни один Instagram-аккаунт: назначьте @salammotion пользователю salam-bot (Назначенные объекты) и при необходимости сгенерируйте токен заново');
    else {
      log('Токену доступны Instagram-аккаунты (ID): ' + ids.join(', '));
      log(ids.includes(igId) ? 'ID из секрета есть в этом списке' : '⚠️  ID из секрета НЕ совпадает ни с одним из доступных: исправьте INSTAGRAM_ACCOUNT_ID на один из ID выше');
    }
  } catch (e) { log('Список доступных объектов получить не удалось: ' + e.message); }
  try {
    const p = await api.call('GET', '/me/permissions');
    const granted = (p.data || []).filter(x => x.status === 'granted').map(x => x.permission);
    log('Разрешения токена: ' + (granted.join(', ') || 'нет'));
    for (const need of ['instagram_basic', 'instagram_content_publish']) {
      if (!granted.includes(need)) log(`⚠️  у токена нет разрешения ${need}: сгенерируйте новый токен с этим разрешением`);
    }
  } catch (e) { log('Разрешения прочитать не удалось: ' + e.message); }
  log('Что проверить: 1) Business Settings → Системные пользователи → salam-bot → «Назначенные объекты»: там должен быть @salammotion с управлением контентом;');
  log('2) в секрете INSTAGRAM_ACCOUNT_ID лежит ID именно Instagram-аккаунта (Аккаунты → Аккаунты Instagram), а не приложения или пользователя;');
  log('3) токен создан для приложения Salam Motion Bot.');
}

export async function main({
  mode = 'publish',
  env = process.env,
  fetchFn = globalThis.fetch,
  now = () => Date.now(),
  sleep = ms => new Promise(r => setTimeout(r, ms)),
  queuePath = DEFAULT_QUEUE,
  log = console.log,
} = {}) {
  if (!['check', 'dry-run', 'publish', 'upload-test'].includes(mode)) throw new Error(`Неизвестный режим «${mode}». Допустимо: check, dry-run, publish, upload-test`);
  const missing = ['INSTAGRAM_ACCESS_TOKEN', 'INSTAGRAM_ACCOUNT_ID'].filter(k => !(env[k] || '').trim());
  if (missing.length) throw new Error('Не заданы секреты: ' + missing.join(', ') + ' (GitHub → Settings → Secrets and variables → Actions)');
  const token = env.INSTAGRAM_ACCESS_TOKEN.trim();
  const igId = env.INSTAGRAM_ACCOUNT_ID.trim();
  if (!/^\d{4,20}$/.test(igId)) {
    throw new Error(`INSTAGRAM_ACCOUNT_ID должен состоять только из цифр (у Instagram-аккаунта их около 17), а в секрете ${igId.length} символов. ` +
      'Заново скопируйте ID из Business Settings → Аккаунты → Аккаунты Instagram и сохраните секрет без пробелов, переносов строк и лишних чисел.');
  }
  const igClient = t => graphClient({ fetchFn, token: t, version: env.GRAPH_VERSION || 'v23.0',
    ...(/^IG/.test(t) ? { host: 'https://graph.instagram.com' } : {}) });
  const thClient = t => (t ? graphClient({ fetchFn, token: t, host: 'https://graph.threads.net', version: env.THREADS_VERSION || 'v1.0', name: 'Threads' }) : null);
  const api = igClient(token);
  const threads = thClient((env.THREADS_ACCESS_TOKEN || '').trim());
  // Аккаунты: main — основной; дополнительные (например en) — по секретам с суффиксом _EN.
  const ytFor = sfx => {
    const rt = (env['YOUTUBE_REFRESH_TOKEN' + sfx] || '').trim();
    const id = (env['YOUTUBE_CLIENT_ID' + sfx] || env.YOUTUBE_CLIENT_ID || '').trim(), sec = (env['YOUTUBE_CLIENT_SECRET' + sfx] || env.YOUTUBE_CLIENT_SECRET || '').trim();
    return rt && id && sec ? ytClient({ fetchFn, clientId: id, clientSecret: sec, refreshToken: rt }) : null;
  };
  const repoRoot = env.REPO_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
  const ttKey = (env.TIKTOK_CLIENT_KEY || '').trim(), ttSecret = (env.TIKTOK_CLIENT_SECRET || '').trim();
  const ttFor = name => (ttKey && ttSecret && existsSync(tokenFile(name, repoRoot)) ? ttClient({ fetchFn, clientKey: ttKey, clientSecret: ttSecret, file: tokenFile(name, repoRoot), now }) : null);
  const accounts = { main: { name: 'main', label: 'основной', api, igId, threads, yt: ytFor(''), tt: ttFor('main'), sfx: '' } };
  for (const name of ['en', 'roblox']) { // roblox — только TikTok @bloxforge_ai
    const sfx = '_' + name.toUpperCase();
    const id = (env['INSTAGRAM_ACCOUNT_ID' + sfx] || '').trim();
    const thT = (env['THREADS_ACCESS_TOKEN' + sfx] || '').trim();
    const ytAcc = ytFor(sfx), ttAcc = ttFor(name);
    if (!id && !thT && !ytAcc && !ttAcc) continue;
    if (id && !/^\d{4,20}$/.test(id)) { // ошибка в секретах второго аккаунта не должна останавливать основной
      log(`⚠️  INSTAGRAM_ACCOUNT_ID${sfx} должен состоять только из цифр, а в секрете ${id.length} символов — аккаунт ${name.toUpperCase()} пропускаю. ` +
        (id.length > 40 ? 'Похоже, туда попал маркер: маркер кладут в INSTAGRAM_ACCESS_TOKEN' + sfx + ', а сюда — ID аккаунта.' : ''));
      continue;
    }
    const igT = (env['INSTAGRAM_ACCESS_TOKEN' + sfx] || '').trim() || token;
    accounts[name] = { name, label: name.toUpperCase(), api: id ? (igT === token ? api : igClient(igT)) : null, igId: id || null, threads: thClient(thT), yt: ytAcc, tt: ttAcc, sfx, igLogin: /^IG/.test(igT) };
  }
  const clients = Object.values(accounts).flatMap(a => [a.api, a.threads, a.yt, a.tt]).filter(Boolean);
  const redact = s => clients.reduce((t, a) => a.redact(t), s);
  const summary = { published: [], failed: [], missed: [], waiting: [], skipped: [] };

  if (mode === 'check') {
    let acc;
    try { acc = await api.call('GET', `/${igId}`, { fields: 'username' }); }
    catch (e) {
      log('❌ ' + e.message);
      await diagnose({ api, igId, log });
      throw new Error('проверка доступа не пройдена, подсказки выше');
    }
    log(`Доступ есть: @${acc.username}`);
    try { // нужно для защиты от повторной публикации
      const m = await api.call('GET', `/${igId}/media`, { fields: 'id', limit: '1' });
      log(`Чтение последних постов работает (защита от повтора), ${(m.data || []).length ? 'в аккаунте есть посты' : 'постов в аккаунте пока нет'}`);
    } catch (e) { log('⚠️  не удалось прочитать последние посты, защита от повтора не сработает: ' + e.message); }
    let threadsUsername = null;
    if (!threads) log('Threads: секрет THREADS_ACCESS_TOKEN не задан — публикация в Threads выключена');
    else {
      let me;
      try { me = await threads.call('GET', '/me', { fields: 'id,username' }); }
      catch (e) {
        log('❌ Threads: ' + e.message);
        log('Что проверить: 1) в секрете THREADS_ACCESS_TOKEN лежит токен Threads (из раздела «Доступ к Threads API» приложения), а не токен Instagram;');
        log('2) аккаунт Threads добавлен в приложение как тестировщик, и приглашение принято в настройках Threads;');
        log('3) токену выданы разрешения threads_basic и threads_content_publish; 4) токен не старше 60 дней.');
        throw new Error('проверка доступа к Threads не пройдена, подсказки выше');
      }
      threadsUsername = me.username;
      log(`Threads: доступ есть: @${me.username}`);
      const { left } = await threadsTokenCare({ api: threads, log, now, renew: false });
      log(left === null ? 'Threads: срок токена узнать не удалось' : `Threads: токен действует ещё ${Math.floor(left)} дн. (бот продлевает его сам при публикациях)`);
      try {
        await threads.call('GET', `/${me.id}/threads`, { fields: 'id', limit: '1' });
        log('Threads: чтение последних постов работает (защита от повтора)');
      } catch (e) { log('⚠️  Threads: не удалось прочитать последние посты, защита от повтора не сработает: ' + e.message); }
    }
    const extra = {};
    for (const a of Object.values(accounts).filter(x => x.name !== 'main')) {
      const r = extra[a.name] = {};
      if (!a.igId) log(`Аккаунт ${a.label}: секрет INSTAGRAM_ACCOUNT_ID${a.sfx} не задан — Instagram для него выключен`);
      else {
        try { r.username = (await a.api.call('GET', `/${a.igId}`, { fields: 'username' })).username; log(`Аккаунт ${a.label}: Instagram, доступ есть: @${r.username}`); }
        catch (e) {
          log(`❌ Аккаунт ${a.label}, Instagram: ${e.message}`);
          log(`Что проверить: аккаунт назначен системному пользователю salam-bot (Назначенные объекты), в секрете INSTAGRAM_ACCOUNT_ID${a.sfx} — ID этого Instagram-аккаунта.`);
          throw new Error(`проверка доступа к аккаунту ${a.label} не пройдена, подсказки выше`);
        }
        if (!a.igLogin && a.api !== api) { // токен не системного пользователя: показать, сколько он проживёт
          try {
            const d = (await a.api.call('GET', '/debug_token', { input_token: a.api.token })).data || {};
            r.expires = d.expires_at ? new Date(d.expires_at * 1000).toISOString() : 'never';
            const h = d.expires_at ? (d.expires_at * 1000 - now()) / HOUR : null;
            log(`Аккаунт ${a.label}: токен Instagram ${h === null ? 'без срока действия' : h < 48 ? `истекает через ${Math.max(0, Math.round(h))} ч — это короткий токен, нужен долгий` : `действует ещё ${Math.floor(h / 24)} дн.`}`);
          } catch (e) { log(`Аккаунт ${a.label}: срок токена узнать не удалось (${e.message})`); }
        }
      }
      if (!a.threads) log(`Аккаунт ${a.label}: секрет THREADS_ACCESS_TOKEN${a.sfx} не задан — Threads для него выключен`);
      else {
        try { r.threadsUsername = (await a.threads.call('GET', '/me', { fields: 'id,username' })).username; log(`Аккаунт ${a.label}: Threads, доступ есть: @${r.threadsUsername}`); }
        catch (e) { log(`❌ Аккаунт ${a.label}, Threads: ${e.message}`); throw new Error(`проверка доступа к Threads аккаунта ${a.label} не пройдена`); }
        const { left } = await threadsTokenCare({ api: a.threads, log, now, renew: false });
        if (left !== null) log(`Аккаунт ${a.label}: токен Threads действует ещё ${Math.floor(left)} дн.`);
      }
    }
    const youtube = {};
    for (const a of Object.values(accounts)) {
      if (!a.yt) { log(`YouTube (${a.label}): секрет YOUTUBE_REFRESH_TOKEN${a.sfx} не задан — Shorts выключены`); continue; }
      try {
        const ch = await a.yt.get('/channels', { part: 'snippet', mine: 'true' });
        youtube[a.name] = ch.items && ch.items[0] ? ch.items[0].snippet.title : null;
        log(youtube[a.name] ? `YouTube (${a.label}): доступ есть, канал «${youtube[a.name]}»` : `⚠️  YouTube (${a.label}): вход есть, но канала у этого Google-аккаунта нет`);
      } catch (e) {
        log(`❌ YouTube (${a.label}): ${a.yt.redact(e.message)}`);
        // подсказка о формате ключей без вывода значений
        const id = (env['YOUTUBE_CLIENT_ID' + a.sfx] || env.YOUTUBE_CLIENT_ID || '').trim(), sec = (env['YOUTUBE_CLIENT_SECRET' + a.sfx] || env.YOUTUBE_CLIENT_SECRET || '').trim();
        const rt = (env['YOUTUBE_REFRESH_TOKEN' + a.sfx] || '').trim();
        log(`Формат ключей: ID клиента ${id.endsWith('.apps.googleusercontent.com') ? 'похож на ID клиента' : 'НЕ похож на ID клиента (должен оканчиваться на .apps.googleusercontent.com)'}; ` +
          `секрет ${sec.startsWith('GOCSPX-') ? 'начинается с GOCSPX-' : 'НЕ начинается с GOCSPX-'}, ${sec.length} символов${/["'\s]/.test(sec) ? ', есть кавычки или пробелы внутри' : ''}; ` +
          `refresh token ${rt.startsWith('1//') ? 'начинается с 1//' : 'НЕ начинается с 1//'}, ${rt.length} символов`); log('Что проверить: включён YouTube Data API v3; ключ выдан с правами youtube.upload и youtube.readonly; экран согласия в рабочем режиме (в тестовом ключ живёт 7 дней).'); }
    }
    const tiktok = {};
    for (const a of Object.values(accounts)) { // TikTok: только срок ключа, без обновления (check не сохраняет файлы)
      if (!a.tt) { log(`TikTok (${a.label}): ${ttKey && ttSecret ? 'не подключён (нет файла токена)' : 'секреты TIKTOK_CLIENT_KEY и TIKTOK_CLIENT_SECRET не заданы'} — черновики выключены`); continue; }
      try {
        const st = await a.tt.load(); const d = Math.floor((st.refresh_expires_at - now()) / DAY);
        tiktok[a.name] = d;
        log(`TikTok (${a.label}): подключён, ключ обновления действует ещё ${d} дн.${d < 14 ? ' — скоро нужно подключить заново' : ''}`);
      } catch (e) { log(`❌ TikTok (${a.label}): ${a.tt.redact(e.message)}`); }
    }
    return { ok: true, username: acc.username, threadsUsername, extra, youtube, tiktok, ...summary };
  }

  const queue = JSON.parse(await readFile(queuePath, 'utf8'));
  const posts = Array.isArray(queue.posts) ? queue.posts : [];
  const maxPerRun = Number(env.MAX_PER_RUN) || 6;
  const maxLate = (Number(env.MAX_LATE_HOURS) || 48) * HOUR;
  const save = () => writeFile(queuePath, JSON.stringify(queue, null, 2) + '\n');
  // ожидание обработки видео: до ~5 минут на пост (3 поста × 5 мин укладываются в лимит задания)
  const ctx = { api, threads, igId, fetchFn, sleep, log, repoRoot, site: env.SITE_URL || SITE, pollMs: Number(env.POLL_MS) || 5000, maxPolls: Number(env.MAX_POLLS) || 60 };

  if (mode === 'upload-test') { // собрать ролик с хуком и загрузить его в Instagram, НЕ публикуя (контейнер истечёт сам)
    for (const a of Object.values(accounts).filter(x => x.api && x.igId)) {
      const item = posts.find(p => p.status === 'scheduled' && p.hook && p.platform === 'instagram' && (p.account || 'main') === a.name);
      if (!item) { log(`upload-test ${a.label}: нет записей Instagram с hook`); continue; }
      try {
        const ictx = { ...ctx, api: a.api, igId: a.igId }, t0 = Date.now();
        const rel = await renderHook(item, ictx);
        log(`ролик ${item.id} собран за ${Math.round((Date.now() - t0) / 1000)} с`);
        const created = await a.api.call('POST', `/${a.igId}/media`, { media_type: 'REELS', upload_type: 'resumable', share_to_feed: 'false', caption: '' });
        await uploadResumable(created, rel, ictx);
        for (let i = 0; ; i++) {
          const st = await a.api.call('GET', `/${created.id}`, { fields: 'status_code,status' });
          if (st.status_code === 'FINISHED') { log(`✅ upload-test ${a.label}: Instagram принял и обработал ролик (не опубликован)`); break; }
          if (['ERROR', 'EXPIRED'].includes(st.status_code)) throw new Error(`Instagram не обработал ролик: ${st.status_code} ${st.status || ''}`);
          if (i >= ctx.maxPolls) throw new Error('Instagram слишком долго обрабатывает ролик');
          await sleep(ctx.pollMs);
        }
      } catch (e) { summary.failed.push('upload-test-' + a.name); log(`❌ upload-test ${a.label}: ${redact(e.message)}`); }
    }
    return summary;
  }
  if (mode === 'publish') { // токены «входа через Instagram» живут 60 дней: продлеваем при каждой публикации
    for (const a of Object.values(accounts).filter(x => x.igLogin && x.api)) {
      try {
        const r = await a.api.call('GET', '/refresh_access_token', { grant_type: 'ig_refresh_token' }, { noVersion: true });
        if (r.access_token && r.access_token !== a.api.token) log(`⚠️  Instagram ${a.label}: при продлении выдан другой токен, бот не может записать его в секреты сам`);
        else if (r.expires_in) log(`Токен Instagram ${a.label} продлён, действует ещё ${Math.floor(r.expires_in / 86400)} дн.`);
      } catch (e) { log(`⚠️  Instagram ${a.label}: продлить токен не удалось (${e.message}). Если до конца 60 дней с выпуска меньше недели — выпустите новый и обновите INSTAGRAM_ACCESS_TOKEN${a.sfx}`); }
    }
  }
  if (mode === 'publish') { // продление токенов Threads и предупреждение, если какой-то скоро истечёт
    for (const a of Object.values(accounts).filter(x => x.threads)) {
      const care = await threadsTokenCare({ api: a.threads, log, now, renew: true });
      if (care.warning) summary.warnings = [...(summary.warnings || []), a.name === 'main' ? care.warning : `аккаунт ${a.label}: ${care.warning.replace('THREADS_ACCESS_TOKEN', 'THREADS_ACCESS_TOKEN' + a.sfx)}`];
    }
  }
  const saidMissing = new Set();
  let done = 0;
  for (const item of posts) {
    if (item.status !== 'scheduled') continue;
    const t = Date.parse(item.publish_at);
    if (!Number.isNaN(t) && t > now()) {
      summary.waiting.push(item.id);
      if (mode === 'dry-run') { // предпросмотр будущих постов: запись в порядке? файл уже доступен по ссылке?
        const errs = validate(item);
        log(`⏰ ${item.id}: выйдет после ${item.publish_at}` + (errs.length ? ` ❌ ${errs.join('; ')}` : ` → ${(await checkFiles(item, ctx)).text}`));
      }
      continue;
    }
    if (!Number.isNaN(t) && now() - t > maxLate) {
      summary.missed.push(item.id);
      log(`⏭  ${item.id}: время прошло более ${maxLate / HOUR} ч назад, пропускаю (status → missed)`);
      if (mode === 'publish') { item.status = 'missed'; item.note = 'пропущено: время публикации давно прошло, назначьте новое время и верните status: scheduled'; await save(); }
      continue;
    }
    const errs = validate(item);
    if (errs.length) {
      summary.failed.push(item.id);
      log(`❌ ${item.id}: ${errs.join('; ')}`);
      if (mode === 'publish') { item.status = 'failed'; item.error = errs.join('; '); await save(); }
      continue;
    }
    // аккаунт или площадка ещё не подключены: запись ждёт, остальные публикуются
    const acc = accounts[item.account || 'main'];
    const sfx = item.account && item.account !== 'main' ? '_' + item.account.toUpperCase() : '';
    const missing = !acc ? `аккаунт «${item.account}» не подключён (нет секретов с суффиксом ${sfx})`
      : item.platform === 'threads' && !acc.threads ? `секрет THREADS_ACCESS_TOKEN${sfx} не задан, записи для Threads ждут`
      : item.platform === 'youtube' && !acc.yt ? `секреты YouTube (YOUTUBE_REFRESH_TOKEN${sfx}) не заданы, записи для YouTube ждут`
      : item.platform === 'tiktok' && !acc.tt ? `TikTok${sfx ? ' ' + sfx.slice(1) : ''} не подключён (секреты TIKTOK_CLIENT_KEY/TIKTOK_CLIENT_SECRET и файл токена), записи для TikTok ждут`
      : item.platform === 'instagram' && !acc.igId ? `секрет INSTAGRAM_ACCOUNT_ID${sfx} не задан, записи для Instagram ждут` : null;
    if (missing) {
      summary.skipped.push(item.id);
      if (!saidMissing.has(missing)) log(`⏳ ${item.id}: ${missing}`);
      saidMissing.add(missing);
      continue;
    }
    if (done >= maxPerRun) { summary.waiting.push(item.id); continue; }

    if (mode === 'dry-run') {
      log(`🔎 вышло бы: ${item.id} (${item.platform === 'threads' ? 'Threads, ' : item.platform === 'youtube' ? 'YouTube, ' : item.platform === 'tiktok' ? 'TikTok, ' : ''}${item.type}) → ${(await checkFiles(item, ctx)).text}`);
      done++;
      continue;
    }

    try {
      const ictx = { ...ctx, api: acc.api, igId: acc.igId, threads: acc.threads, yt: acc.yt, tt: acc.tt };
      let it = item;
      if (item.hook) { // повтор с новым хуком: собираем ролик здесь же
        const rel = await renderHook(item, ictx);
        it = item.platform === 'instagram' ? { ...item, localFile: rel } : { ...item, media: rel };
      }
      const r = await (it.platform === 'threads' ? publishThreads(it, ictx) : it.platform === 'youtube' ? publishYouTube(it, ictx)
        : it.platform === 'tiktok' ? publishTikTok(it, ictx) : publishOne(it, ictx));
      if (r.note) { item.note = r.note; log(`⚠️  ${item.id}: ${r.note}`); }
      if (r.skipped) { summary.skipped.push(item.id); log(`⏳ ${item.id}: ${r.skipped}`); continue; }
      item.status = 'published';
      item.media_id = r.media_id;
      item.permalink = r.permalink;
      delete item.error;
      if (r.duplicate) {
        item.note = 'уже был в аккаунте (найден по подписи), повторно не публиковался';
        summary.duplicates = [...(summary.duplicates || []), item.id];
        log(`♻️  ${item.id}: такой пост уже есть в аккаунте${r.permalink ? ' → ' + r.permalink : ''}, повторно не публикую`);
      } else {
        item.published_at = new Date(now()).toISOString();
        summary.published.push(item.id);
        log(`✅ ${item.id}: опубликовано${r.permalink ? ' → ' + r.permalink : ''}`);
      }
      done++;
    } catch (e) {
      item.status = 'failed';
      item.error = redact(e.message);
      summary.failed.push(item.id);
      log(`❌ ${item.id}: ${item.error}`);
    }
    await save(); // записываем после каждого поста, чтобы не опубликовать дважды при сбое
  }
  log(`Итого: опубликовано ${summary.published.length}, ошибок ${summary.failed.length}, ждут ${summary.waiting.length}, пропущено ${summary.missed.length}, отложено ${summary.skipped.length}`);
  return summary;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main({ mode: process.argv[2] || 'publish' })
    .then(s => { if (s.failed && s.failed.length) process.exitCode = 1; })
    .catch(e => { console.error('Ошибка: ' + e.message); process.exitCode = 1; });
}
