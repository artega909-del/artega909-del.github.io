// Разбор Instagram: наши аккаунты и открытые цифры других (Business Discovery). Только чтение, ничего не публикует.
//   IG_NAMES="name1,name2" node social-bot/ig-audit.mjs
const V = 'v23.0', FB = 'https://graph.facebook.com', IG = 'https://graph.instagram.com';
const env = k => (process.env[k] || '').trim();
const ru = env('INSTAGRAM_ACCESS_TOKEN'), en = env('INSTAGRAM_ACCESS_TOKEN_EN');
const clean = s => [ru, en].filter(Boolean).reduce((a, t) => a.split(t).join('***'), String(s));
async function get(token, path, params) {
  const r = await fetch(`${/^IG/.test(token) ? IG : FB}/${V}/${path}?${new URLSearchParams({ ...params, access_token: token })}`);
  const j = await r.json().catch(() => ({}));
  if (j.error) throw new Error(clean(`${j.error.code}: ${j.error.message}`).slice(0, 200));
  return j;
}
const med = a => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; };
const kind = m => m.media_product_type === 'REELS' ? 'REELS' : m.media_type;
const row = m => `${m.timestamp.slice(0, 10)} ${kind(m)} просм=${m.view_count ?? '—'} лайк=${m.like_count ?? '—'} комм=${m.comments_count ?? '—'}${m.is_ai_generated === undefined ? '' : ' ии-метка=' + m.is_ai_generated} ${m.permalink} | ${(m.caption || '').replace(/\s+/g, ' ').slice(0, 110)}`;
function show(name, u, own) {
  const ms = u.media?.data || [];
  console.log(`\n=== @${u.username || name} подписчиков=${u.followers_count} постов=${u.media_count} | ${(u.name || '')} | ${(u.biography || '').replace(/\s+/g, ' ').slice(0, 140)}`);
  for (const k of [...new Set(ms.map(kind))]) {
    const g = ms.filter(m => kind(m) === k), d = g.map(m => Date.parse(m.timestamp));
    console.log(`  ${k}: ${g.length} шт за ${Math.round((Math.max(...d) - Math.min(...d)) / 864e5)} дн; медиана просмотров ${med(g.map(m => m.view_count))}, лайков ${med(g.map(m => m.like_count))}, комментариев ${med(g.map(m => m.comments_count))}`);
  }
  const top = [...ms].sort((a, b) => (b.view_count ?? 0) - (a.view_count ?? 0) || (b.like_count ?? 0) - (a.like_count ?? 0));
  for (const m of own ? top : top.slice(0, 5)) console.log('  ' + row(m));
}
const F = 'timestamp,media_type,media_product_type,like_count,comments_count,permalink,caption';
for (const [label, token, id] of [['основной', ru, env('INSTAGRAM_ACCOUNT_ID')], ['en', en || ru, env('INSTAGRAM_ACCOUNT_ID_EN')]]) {
  if (!token) continue;
  for (const f of [F + ',view_count,is_ai_generated', F + ',view_count', F + ',is_ai_generated', F]) {
    try { show(label, await get(token, /^IG/.test(token) ? 'me' : id, { fields: `username,followers_count,media_count,media.limit(90){${f}}` }), true); break; }
    catch (e) { console.log(`${label}: ${e.message}`); }
  }
}
for (const n of env('IG_NAMES').split(',').map(s => s.trim()).filter(Boolean)) {
  for (const f of [F + ',view_count', F]) {
    try { const j = await get(ru, env('INSTAGRAM_ACCOUNT_ID'), { fields: `business_discovery.username(${n}){username,name,biography,followers_count,media_count,media.limit(40){${f}}}` }); show(n, j.business_discovery); break; }
    catch (e) { console.log(`@${n}: ${e.message}`); if (!/view_count|nonexisting|#100/.test(e.message)) break; }
  }
}
