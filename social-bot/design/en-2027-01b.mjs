// @artega.videodesigner — 11–31 января 2027 (время США: 12:10 и 19:10 Нью-Йорк).
// Вечер (19:10 NY = 00:10 UTC следующего дня): карусель. Пн/Чт — An editor's eye, Вт — Prompt language,
// Ср/Сб — AI ads by niche, Пт — открытый слот, Вс — Building Salam Motion.
// День (12:10 NY = 17:10 UTC): одиночный пост — промпт дня / совет / вопрос.
const EDIT = '#aivideo #videoediting #aiads #videomarketing #contentcreator';
const PROMPT = '#aivideo #promptengineering #aiads #videomarketing #contentcreator';
const NICHE = '#aivideo #aiads #smallbusiness #videomarketing #adplan';
const FOUNDER = '#founder #startup #aivideo #buildinpublic #salammotion';
const TIP = '#aivideo #promptengineering #aifilmmaking #contentcreator #aitips';
const Q = '#aivideo #contentcreator #smallbusiness #videomarketing #aiads';

const nicheCta = { t: 'cta', h2: 'Want a plan like this for your business?', p: "Swap the details for yours — or tell me your niche.", comment: "PLAN — I'll write one for your niche" };
const niche = (n, slug, day, { h1, title, emoji, plan, note, details, mainTitle, main, extra, caption, th }) => ({
  n, slug, day,
  slides: [
    { t: 'cover', kick: 'AI ad plan', h1, p: 'Edit plan, one line of details and the main-moment prompt. Save it.' },
    { t: 'list', kick: 'Edit plan · 20 s', h2: 'Five clips, one idea', rows: plan, note },
    { t: 'code', kick: 'Details', h2: 'One line in every prompt', label: 'Word for word in all clips', code: details, p: 'That keeps the product, the place and the light the same from clip to clip.' },
    { t: 'code', kick: 'Main moment', h2: mainTitle, label: 'Prompt · clip 3', code: main },
    extra,
    nicheCta,
  ],
  ig: `${title} ${emoji}\n${caption}\n\nComment PLAN for one for your business.\n\n${NICHE}`,
  th,
});

export const carousels = [
  // ── Пн 11.01 · An editor's eye
  { n: 51, slug: 'hero-shot', day: 11,
    slides: [
      { t: 'cover', kick: "Editor's eye", h1: 'End on<br>the <span class="pk">hero shot</span>', p: 'The last 3 seconds decide what people remember. Four rules from 22 years of editing.' },
      { t: 'list', kick: 'The hero shot', h2: 'Four rules', rows: [['1', 'The product alone, in its best light'], ['2', 'The longest shot of the ad: 3–4 seconds'], ['3', 'Top third empty — room for the logo'], ['4', 'The motion slows down and stops']] },
      { t: 'badbetter', kick: 'In the prompt', h2: 'Write the stop in', bad: '"the bottle on a table, the camera moves around"', better: '"0-3s: slow push-in. 3-4s: the camera settles and holds still. Empty space above."' },
      { t: 'code', kick: 'Copy this', h2: 'Hero-shot prompt', label: 'Prompt', code: 'Medium shot: [your product] centered on dark stone. 0-3s: slow push-in, eye level. 3-4s: the camera settles and holds still. Soft key light from the left, thin rim light behind. Top third of the frame empty. Clean unbranded frame.' },
      { t: 'list', kick: 'In the edit', h2: 'Then add, in this order', rows: [['1', 'the music hits its last accent'], ['2', 'the logo fades into the empty top'], ['3', 'one short line: the offer or the site'], ['4', 'the AI label in the caption']] },
      { t: 'cta', h2: 'Want a hero shot for your product?', p: "Tell me what you sell — I'll write the prompt.", site: false, comment: 'PROMPT — and the product name' },
    ],
    ig: `How to end an AI ad: the hero shot 🏁\nThe product alone, the longest shot, an empty top third, motion that stops. Prompt inside — copy it.\n\nComment PROMPT with your product and I'll write one for you.\n\n${EDIT}`,
    th: `The last shot of an ad is the one people remember.\n\nMy rules for the hero shot:\n— the product alone, in its best light\n— the longest shot: 3–4 seconds\n— top third empty for the logo\n— the motion slows down and stops\n\nWrite the stop into the prompt: "3-4s: the camera settles and holds still."` },

  // ── Вт 12.01 · Prompt language
  { n: 52, slug: 'materials', day: 12,
    slides: [
      { t: 'cover', kick: 'Prompt language', h1: 'Name the<br><span class="pk">material</span>', p: '"A cup" looks like plastic. "A matte ceramic cup" looks real. Five materials and the words for them.' },
      { t: 'pairs', items: [
        { kick: 'Cafés, tableware', title: 'Matte ceramic', text: 'Soft highlights, no mirror shine.', code: 'matte speckled ceramic cup' },
        { kick: 'Watches, tools', title: 'Brushed steel', text: 'Fine lines catch the light.', code: 'brushed stainless steel, fine grain' }] },
      { t: 'pairs', items: [
        { kick: 'Perfume, skincare', title: 'Frosted glass', text: 'Light glows through it.', code: 'frosted glass bottle glowing in backlight' },
        { kick: 'Hotels, fashion', title: 'Raw linen', text: 'Visible weave, soft folds.', code: 'raw linen, visible weave, soft folds' }] },
      { t: 'pairs', items: [
        { kick: 'Furniture, bakeries', title: 'Oiled wood', text: 'Warm grain, low sheen.', code: 'oiled walnut with visible grain' },
        { kick: 'The rule', title: 'One shiny thing per shot', text: 'Two glossy materials fight for the light. Keep the second one matte.' }] },
      { t: 'badbetter', kick: 'Before / after', h2: 'Same prompt, two words changed', bad: '"a perfume bottle on a table"', better: '"a frosted glass perfume bottle on raw travertine"' },
      { t: 'cta', h2: 'Which material is your product?', p: "Tell me — I'll give you the exact words.", site: false, comment: 'MATERIAL — and your product' },
    ],
    ig: `Name the material — that's what makes AI shots look real 🪵\nMatte ceramic, brushed steel, frosted glass, raw linen, oiled wood — with the exact words to copy.\n\nTell me your product — I'll give you the words.\n\n${PROMPT}`,
    th: `"A cup" in a prompt can be anything — so it often comes out looking like plastic.\n\nName the material:\nmatte speckled ceramic\nbrushed stainless steel\nfrosted glass in backlight\nraw linen with a visible weave\noiled walnut with visible grain\n\nOne shiny material per shot. Keep the rest matte.` },

  // ── Ср 13.01 · AI ads by niche
  niche(53, 'niche-florist', 13, {
    h1: 'A flower<br>shop ad<br><span class="pk">with no shoot</span>', title: 'A flower shop ad with no shoot', emoji: '💐',
    plan: [['0–3 s', 'hook: a peony bud opens in macro'], ['3–7 s', 'detail: hands trim the stems'], ['7–12 s', '<span class="pk">main:</span> the bouquet wrapped in kraft paper'], ['12–16 s', 'the ribbon pulled tight'], ['16–20 s', 'hero: the bouquet on the counter, logo']],
    note: 'Bloom → craft → the moment → the gift.',
    details: 'pale pink peonies · kraft paper · wooden workbench · soft window light from the left',
    mainTitle: 'The wrap',
    main: "Medium close-up: a florist's hands wrap pale pink peonies in kraft paper on a wooden workbench. 0-3s: the paper folds around the stems. 3-6s: the hands turn the bouquet a quarter turn. 6-8s: the hands let go, the bouquet stands still. Eye level, slow push-in. Soft window light from the left. Clean unbranded frame.",
    extra: { t: 'list', kick: 'In the edit', h2: 'Make it feel like a gift', rows: [['music', 'soft, one track, cut on the beat'], ['text', '"Order for Feb 14" — four words'], ['end', 'logo in the empty top of the hero shot']] },
    caption: 'Bloom → craft → the wrap → the gift. Edit plan, the details line and the main-moment prompt inside. Valentine\'s is a month away.',
    th: `Flower shop ad, no shoot — the main moment:\n\n0–3s the kraft paper folds around the stems\n3–6s the hands turn the bouquet a quarter turn\n6–8s they let go, the bouquet stands still\n\nSlow push-in, soft window light from the left. Valentine's is a month away.` }),

  // ── Чт 14.01 · An editor's eye
  { n: 54, slug: 'shot-length', day: 14,
    slides: [
      { t: 'cover', kick: "Editor's eye", h1: 'How long<br>is <span class="pk">one shot?</span>', p: 'AI gives you 8 seconds. Your ad needs 2 of them. Here is how I cut.' },
      { t: 'list', kick: 'My defaults', h2: 'Shot length by job', rows: [['hook', '1–2 s — it has to stop the scroll'], ['detail', '1.5–2 s — one look is enough'], ['main', '3–5 s — let it happen'], ['hero', '3–4 s — let it breathe'], ['logo', '1–2 s — then stop']] },
      { t: 'pairs', items: [
        { kick: 'Rule 1', title: "Cut before it's boring", text: 'If you notice the shot, it is too long. Cut while the motion is still going.' },
        { kick: 'Rule 2', title: 'Use the best 2 seconds', text: 'An 8-second clip usually has one great moment. Find it and cut around it.' }] },
      { t: 'badbetter', kick: 'The math', h2: 'A 15-second ad', p: 'Five equal shots feel flat. Vary them:', bad: '3 · 3 · 3 · 3 · 3 s', better: '1.5 · 2 · 5 · 2.5 · 4 s — fast, fast, long, fast, hold' },
      { t: 'code', kick: 'In the prompt', h2: 'Plan the cut before you generate', label: 'Add to the end of the prompt', code: '5-8s: the motion slows down and stops.', p: 'A clean ending gives you a place to cut.' },
      { t: 'cta', h2: 'Send me your ad length', p: "15, 20 or 30 seconds — I'll split it into shots.", site: false, comment: 'TIMING — and the length' },
    ],
    ig: `How long should one shot be? ⏱\nHook 1–2 s, detail 1.5–2 s, main moment 3–5 s, hero shot 3–4 s. Five equal shots feel flat — vary them.\n\nTell me your ad length — I'll split it into shots.\n\n${EDIT}`,
    th: `AI gives you an 8-second clip. Your ad needs about 2 seconds of it.\n\nMy defaults:\nhook — 1–2 s\ndetail — 1.5–2 s\nmain moment — 3–5 s\nhero shot — 3–4 s\n\nIf you notice the shot, it's too long.` },

  // ── Пт 15.01 · Open slot: план года
  { n: 55, slug: 'ad-year', day: 15,
    slides: [
      { t: 'cover', kick: 'January', h1: 'Your ad<br>year in<br><span class="pk">4 lines</span>', p: 'A small business runs the same four moments every year. Plan them now — each one takes an evening.' },
      { t: 'list', kick: 'The year', h2: 'Four moments', rows: [['Feb', "Valentine's: gifts, flowers, dinners"], ['spring', 'new collection, new menu, fresh start'], ['summer', 'cold drinks, travel, outdoors'], ['Nov–Dec', 'holidays: gifts and cozy']] },
      { t: 'list', kick: 'For each one', h2: 'Write one sentence', rows: [['1', 'what you sell'], ['2', "who it's for"], ['3', 'the one moment you want to show']], note: '"Iced lemonade for hot afternoons — ice dropping into the glass." That is a full ad idea.' },
      { t: 'code', kick: 'Example', h2: "Valentine's in one sentence", label: 'One sentence', code: 'Dark chocolate gift box for couples — the lid lifts and the ribbon falls away.', p: 'From this I build the shot list: hook, detail, main moment, hero shot.' },
      { t: 'list', kick: 'Roughly', h2: 'One evening per moment', rows: [['30 min', 'sentence → shot list → prompts'], ['30 min', 'generate the clips'], ['30 min', 'edit, music, logo, AI label']] },
      { t: 'cta', h2: 'Which moment is first for you?', p: "Tell me your business and the moment — I'll write the sentence.", site: false, comment: 'YEAR — and your niche' },
    ],
    ig: `Plan your 2027 ads in 4 lines 🗓\nValentine's, spring, summer, holidays. One sentence for each — what you sell, who it's for, the one moment to show.\n\nTell me your business — I'll write the first sentence.\n\n#aivideo #aiads #smallbusiness #videomarketing #marketingplan`,
    th: `A small business runs the same four ad moments every year:\n\nValentine's\nspring\nsummer\nthe holidays\n\nPlan them now. One sentence each: what you sell, who it's for, the one moment you want to show.\n\nWhich one is first for you?` },

  // ── Сб 16.01 · AI ads by niche
  niche(56, 'niche-barbershop', 16, {
    h1: 'A barbershop<br>ad with<br><span class="pk">no shoot</span>', title: 'A barbershop ad made with AI', emoji: '💈',
    plan: [['0–3 s', 'hook: the clipper switches on'], ['3–7 s', 'detail: the razor on a leather strop'], ['7–12 s', '<span class="pk">main:</span> the mirror reveal, a clean fade'], ['12–16 s', 'hot towel, steam in the light'], ['16–20 s', 'hero: the empty chair, logo']],
    note: 'Sound → precision → the reveal → the ritual.',
    details: 'black leather barber chair · oiled wood counter · brass tools · warm tungsten light from the right',
    mainTitle: 'The reveal',
    main: 'Medium shot from behind: a man in a black leather barber chair with a fresh skin fade, his reflection in a round mirror. 0-2s: the barber steps out of frame. 2-6s: slow push-in toward the mirror. 6-8s: he turns his head slightly and stops. Warm tungsten light from the right. Clean unbranded frame.',
    extra: { t: 'list', kick: 'Sound', h2: 'Let the sound sell it', rows: [['0 s', 'the clipper buzz — the hook is a sound'], ['razor', 'a soft scrape on the strop'], ['towel', 'a quiet hiss of steam'], ['music', 'enters after the hook, low']] },
    caption: 'Sound → precision → the reveal → the ritual. Edit plan, the details line and the mirror-reveal prompt inside.',
    th: `Barbershop ad, no shoot. Start with a sound, not a picture:\n\n0s the clipper buzz\nthen the razor on a leather strop\nthe mirror reveal — a clean fade\nhot towel, steam in warm light\nthe empty chair and the logo` }),

  // ── Вс 17.01 · Building Salam Motion
  { n: 57, slug: 'aica', day: 17,
    slides: [
      { t: 'cover', kick: 'Building in public', h1: '2nd place at<br><span class="pk">AICA Awards</span>', p: 'Category: AI breakthrough in media. A small team from Ashgabat, one idea.' },
      { t: 'list', kick: 'The idea', h2: 'One sentence → an ad', rows: [['1', 'you write what you sell'], ['2', 'Salam Motion writes the shot list'], ['3', 'and makes the video ad']] },
      { t: 'pairs', items: [
        { kick: 'The idea behind it', title: 'A plan comes first', text: 'Every ad gets a hook, one main moment and a hero shot — the structure I used for 22 years of editing.' },
        { kick: 'What stays', title: 'Honest AI', text: 'Every ad we make is labeled as AI-generated. Trust is part of the product.' }] },
      { t: 'list', kick: 'The road so far', h2: 'Two milestones', rows: [['SWC', 'regional winner, Ashgabat → finalist in San Francisco'], ['AICA', '2nd place, AI breakthrough in media']] },
      { t: 'cta', h2: 'Try it with one sentence', p: 'Write what you sell — see the script it builds.', small: 'Link in bio.', comment: "SCRIPT — I'll show you one for your business" },
    ],
    ig: `2nd place at AICA Awards 🏆\nCategory: AI breakthrough in media. The idea: one sentence → a shot list → a video ad — built by an editor, labeled as AI.\n\nWant to see the script for your business? Comment SCRIPT.\n\n${FOUNDER}`,
    th: `Salam Motion took 2nd place at AICA Awards — AI breakthrough in media.\n\nThe idea is simple: you write one sentence about what you sell, it writes the shot list and makes the ad.\n\nThe plan comes first. The AI label stays on.` },

  // ── Пн 18.01 · An editor's eye
  { n: 58, slug: 'pre-post-check', day: 18,
    slides: [
      { t: 'cover', kick: "Editor's eye", h1: 'Check this<br><span class="pk">before you<br>post</span>', p: 'Six things I look at in every AI ad before it goes out.' },
      { t: 'list', kick: 'The product', h2: 'Same in every shot?', rows: [['1', 'color, shape and label match from clip to clip'], ['2', 'no extra parts: handles, caps, buttons'], ['3', "the text on the product isn't scrambled"]] },
      { t: 'list', kick: 'People', h2: 'Look at hands and eyes', rows: [['4', 'count the fingers in every frame'], ['5', 'the eyes look at something — not through it']] },
      { t: 'list', kick: 'The edit', h2: 'And the label', rows: [['6', 'the AI label is on — in the caption or on screen']], note: 'Bonus: the first second already moves. The music ends with the ad, not mid-note.' },
      { t: 'badbetter', kick: "Fix, don't hide", h2: 'Found a problem?', badLabel: 'Don\'t', betterLabel: 'Do', bad: 'cover it with text or a fast cut', better: 'regenerate the shot — or cut a second before it breaks' },
      { t: 'cta', h2: 'Save this for your next ad', p: 'Which point fails most often for you?', site: false, comment: 'The number — 1 to 6' },
    ],
    ig: `Before you post an AI ad: my 6-point check ✅\nSame product in every shot, no extra parts, no scrambled text, count the fingers, eyes that look at something, the AI label on.\n\nWhich point fails most for you? Reply with the number.\n\n${EDIT}`,
    th: `My check before any AI ad goes out:\n\n1 the product is the same in every shot\n2 no extra handles, caps, buttons\n3 the text on the product isn't scrambled\n4 count the fingers\n5 the eyes look at something\n6 the AI label is on\n\nFound a problem? Regenerate the shot. Don't hide it with text.` },

  // ── Вт 19.01 · Prompt language
  { n: 59, slug: 'verbs', day: 19,
    slides: [
      { t: 'cover', kick: 'Prompt language', h1: 'Write the<br><span class="pk">verb</span>', p: '"Coffee in a cup" is a photo. "Coffee pours into a cup" is a video. Verbs that work in AI video.' },
      { t: 'pairs', items: [
        { kick: 'Liquids', title: 'pours, fills, drips', text: 'Drinks, sauces, oils.', code: 'coffee pours into the cup and fills it' },
        { kick: 'Air', title: 'rises, curls, drifts', text: 'Steam, smoke, snow, dust.', code: 'steam rises and curls in the backlight' }] },
      { t: 'pairs', items: [
        { kick: 'Objects', title: 'slides, lands, settles', text: 'Boxes, bottles, shoes.', code: 'the box slides in and settles on the table' },
        { kick: 'Fabric & paper', title: 'unfolds, falls away', text: 'Ribbons, wrapping, clothes.', code: 'the silk ribbon falls away from the box' }] },
      { t: 'badbetter', kick: 'The rule', h2: 'Every verb needs an end', bad: '"the cup spins and the camera moves"', better: '"0-3s: the cup turns a quarter turn. 3-5s: it stops, handle to the right."' },
      { t: 'list', kick: 'Avoid', h2: 'Verbs a camera can\'t see', rows: [['transforms', 'into what, and how?'], ['appears', 'from where?'], ['dances', 'too many moves at once']], note: 'Write what the camera would actually see.' },
      { t: 'cta', h2: 'Send me your product', p: "I'll give you three verbs that fit it.", site: false, comment: 'VERB — and your product' },
    ],
    ig: `Verbs that move AI video 🎬\n"Coffee in a cup" is a photo. "Coffee pours into a cup and fills it" is a video. Verbs for liquids, air, objects and fabric — and why every verb needs an end.\n\nTell me your product — I'll give you three verbs.\n\n${PROMPT}`,
    th: `"Coffee in a cup" is a photo.\n"Coffee pours into the cup and fills it" is a video.\n\nVerbs that work:\nliquids — pours, fills, drips\nair — rises, curls, drifts\nobjects — slides, lands, settles\nfabric — unfolds, falls away\n\nAnd give every verb an ending.` },

  // ── Ср 20.01 · AI ads by niche
  niche(60, 'niche-tea-house', 20, {
    h1: 'A tea house<br>ad with<br><span class="pk">no shoot</span>', title: 'A tea house ad for a cold January', emoji: '🍵',
    plan: [['0–3 s', 'hook: hot water hits the leaves'], ['3–7 s', 'detail: leaves unfold in a glass teapot'], ['7–12 s', '<span class="pk">main:</span> the pour, steam in the backlight'], ['12–16 s', 'hands wrap around the cup'], ['16–20 s', 'hero: the tea set by a frosted window, logo']],
    note: 'Heat → patience → the pour → warmth.',
    details: 'clear glass teapot · amber tea · dark wooden tray · frosted window · warm backlight',
    mainTitle: 'The pour',
    main: 'Close-up: amber tea pours from a clear glass teapot into a small ceramic cup on a dark wooden tray. 0-3s: the stream fills the cup. 3-6s: steam rises and curls in warm backlight. 6-8s: the pour stops, a few drops fall. Eye level, 85mm feel, static camera. Frosted window behind, soft focus. Clean unbranded frame.',
    extra: { t: 'list', kick: 'The season', h2: 'Make the cold part of the ad', rows: [['outside', 'frost on the window, snow drifting slowly'], ['inside', 'warm amber light and steam'], ['text', '"Warm up" — two words']] },
    caption: 'Heat → patience → the pour → warmth. Edit plan, the details line and the pour prompt inside.',
    th: `Tea house ad for January, no shoot:\n\nhot water hits the leaves\nthe leaves unfold in a glass teapot\nthe pour — steam curling in warm backlight\nhands around the cup\nthe tea set by a frosted window\n\nMake the cold outside part of the ad.` }),

  // ── Чт 21.01 · An editor's eye
  { n: 61, slug: 'text-on-screen', day: 21,
    slides: [
      { t: 'cover', kick: "Editor's eye", h1: 'Text on<br>screen:<br><span class="pk">4 rules</span>', p: 'Most AI ads have too much text. Here is how much an ad really needs.' },
      { t: 'list', kick: 'The rules', h2: 'Less, bigger, later', rows: [['1', '5 words max per line'], ['2', 'on screen for 2 seconds or longer'], ['3', 'one font, two weights'], ['4', 'never over the main moment']] },
      { t: 'pairs', items: [
        { kick: 'Safe zone', title: 'Keep it in the middle', text: 'The bottom fifth is covered by the caption and buttons. The top tenth by the profile name.' },
        { kick: 'Contrast', title: 'Light on dark', text: "No outlines, no glow. If it's hard to read, the shot behind it is too busy." }] },
      { t: 'badbetter', kick: 'Example', h2: 'Cut the sentence', bad: '"Our handmade cakes are baked fresh every morning with love"', better: '"Baked this morning."' },
      { t: 'list', kick: 'Where text goes', h2: 'In a 20-second ad', rows: [['0–3 s', 'no text — let the hook move'], ['detail', 'one word, maybe'], ['hero', 'the offer or the name, 2–4 words'], ['end', 'the site or the handle']] },
      { t: 'cta', h2: 'Send me your ad text', p: "I'll cut it to five words.", site: false, comment: 'TEXT — and your line' },
    ],
    ig: `Text on screen: 4 rules for AI ads 🔤\nFive words max, at least two seconds, one font, never over the main moment. And keep it out of the bottom fifth.\n\nPaste your ad line in the comments — I'll cut it to five words.\n\n${EDIT}`,
    th: `Most AI ads have too much text on screen.\n\nMy rules:\n5 words max per line\n2 seconds or longer\none font, two weights\nnever over the main moment\n\n"Our handmade cakes are baked fresh every morning with love" → "Baked this morning."` },

  // ── Пт 22.01 · Open slot
  { n: 62, slug: 'ai-or-shoot', day: 22,
    slides: [
      { t: 'cover', kick: 'Honest answer', h1: 'AI or<br>a real<br><span class="pk">shoot?</span>', p: "I've worked with cameras for 22 years and with AI video since it appeared. When each one wins." },
      { t: 'list', kick: 'Film it', h2: 'When a camera wins', rows: [['faces', 'real people, reviews, your team'], ['places', 'your actual shop, street, view'], ['exact', 'a product that must look exactly like it is']] },
      { t: 'list', kick: 'Generate it', h2: 'When AI wins', rows: [['mood', 'steam, splashes, slow motion, macro'], ['budget', "shots you'd never afford to film"], ['speed', 'a new ad every week']] },
      { t: 'pairs', items: [
        { kick: 'The mix', title: 'Use both', text: 'Film your people and your place on a phone. Generate the mood shots. Cut them into one ad.' },
        { kick: 'The rule', title: 'Label the AI part', text: 'If a shot is generated, say so in the caption. It costs nothing and keeps trust.' }] },
      { t: 'cta', h2: 'Your ad — film or AI?', p: "Tell me what you sell — I'll tell you which part to film.", site: false, comment: 'MIX — and your business' },
    ],
    ig: `AI ad or a real shoot? An honest answer 🎥\nFilm faces, your place and anything that must look exactly real. Generate mood, macro and the shots you can't afford. Best ads use both — and label the AI part.\n\nTell me your business — I'll tell you what to film.\n\n${EDIT}`,
    th: `AI or a real shoot? Honestly — both.\n\nFilm: real people, reviews, your actual shop, a product that must look exactly like it is.\n\nGenerate: steam, splashes, macro, slow motion — the shots you'd never afford.\n\nCut them into one ad. Label the AI part.` },

  // ── Сб 23.01 · AI ads by niche
  niche(63, 'niche-furniture', 23, {
    h1: 'A furniture<br>ad with<br><span class="pk">no shoot</span>', title: 'A furniture store ad with no shoot', emoji: '🛋',
    plan: [['0–3 s', 'hook: morning light sweeps across the room'], ['3–7 s', 'detail: a hand runs along the oak armrest'], ['7–12 s', '<span class="pk">main:</span> the armchair, a slow half orbit'], ['12–16 s', 'a cup set down on the side table'], ['16–20 s', 'hero: the corner, styled and still, logo']],
    note: 'Light → touch → the piece → the life around it.',
    details: 'olive bouclé armchair · oiled oak legs · warm white walls · morning light from the right',
    mainTitle: 'The orbit',
    main: 'Medium shot: an olive bouclé armchair with oiled oak legs in a warm white room. 0-5s: slow half orbit around the chair, eye level. 5-8s: the camera stops at a three-quarter view. Morning light from the right, soft shadows on the floor. Clean unbranded frame.',
    extra: { t: 'list', kick: 'Texture', h2: 'Make them want to touch it', rows: [['bouclé', '"visible loops of the bouclé fabric"'], ['wood', '"oiled oak with visible grain"'], ['light', 'low side light shows texture best']] },
    caption: 'Light → touch → the piece → the life around it. Edit plan, the details line and the orbit prompt inside.',
    th: `Furniture ad, no shoot — the main moment:\n\nan olive bouclé armchair, oiled oak legs\n0–5s slow half orbit, eye level\n5–8s the camera stops at three-quarters\n\nLow morning light from the side. That's what shows the texture.` }),

  // ── Вс 24.01 · Building Salam Motion
  { n: 64, slug: 'habits-in-code', day: 24,
    slides: [
      { t: 'cover', kick: 'Building in public', h1: '22 years<br>of habits,<br><span class="pk">now in code</span>', p: 'Five rules from every edit I made — Salam Motion follows them in every script it writes.' },
      { t: 'list', kick: 'Habits 1–3', h2: 'Structure', rows: [['1', 'start with motion, never with a logo'], ['2', 'one main moment per ad'], ['3', 'calm, busy, calm — never busy all the way']] },
      { t: 'list', kick: 'Habits 4–5', h2: 'Consistency', rows: [['4', 'the same details in every shot'], ['5', 'end on a still hero shot with room for the logo']] },
      { t: 'pairs', items: [
        { kick: 'Why', title: 'Structure beats luck', text: 'AI is fast. Without a plan it is fast and random.' },
        { kick: 'Honest', title: "What it doesn't replace", text: "An editor's taste. It gives you a solid plan and a first cut — faster." }] },
      { t: 'cta', h2: 'See the plan it writes', p: 'One sentence about your product is enough.', small: 'Link in bio.', comment: 'or SCRIPT — and your product' },
    ],
    ig: `22 years of editing habits, now in code ✂️\nStart with motion, one main moment, calm-busy-calm, the same details in every shot, a still hero shot at the end. Salam Motion writes every script this way.\n\nComment SCRIPT with your product — I'll show you the plan.\n\n${FOUNDER}`,
    th: `Five habits from 22 years of editing that I put into Salam Motion:\n\n1 start with motion, never a logo\n2 one main moment per ad\n3 calm, busy, calm\n4 the same details in every shot\n5 end on a still hero shot\n\nAI is fast. Without a plan it's fast and random.` },

  // ── Пн 25.01 · An editor's eye
  { n: 65, slug: 'three-shots', day: 25,
    slides: [
      { t: 'cover', kick: "Editor's eye", h1: 'An ad in<br><span class="pk">3 shots</span>', p: 'Not every ad needs five clips. The shortest story that still sells: problem → product → result.' },
      { t: 'list', kick: 'The structure', h2: 'Three shots', rows: [['shot 1', 'the problem — tired, cold, messy, empty'], ['shot 2', 'the product — in action, close'], ['shot 3', 'the result — calm, warm, clean, full']] },
      { t: 'code', kick: 'Example · coffee', h2: 'Three prompts', label: 'Shot list', code: '1. Close-up: a hand hits the snooze button in a dim bedroom.\n2. Macro: espresso pours into a white cup, warm backlight.\n3. Medium shot: the cup on a sunny windowsill, steam rising, still.' },
      { t: 'list', kick: 'Timing', h2: '10 seconds total', rows: [['0–2 s', 'problem — fast'], ['2–6 s', 'product — the main moment'], ['6–10 s', 'result — hold it, add the logo']] },
      { t: 'badbetter', kick: 'The trap', h2: 'Keep the problem light', badLabel: 'Don\'t', betterLabel: 'Do', bad: 'a dark, sad problem shot that feels like another ad', better: 'the same room and light in shots 1 and 3 — only the mood changes' },
      { t: 'cta', h2: 'Your product in 3 shots?', p: "Tell me what you sell — I'll write the problem and the result.", site: false, comment: '3 SHOTS — and your product' },
    ],
    ig: `The 3-shot ad: problem → product → result 🎞\nTen seconds, three prompts, one story. Example for a coffee shop inside — copy the structure.\n\nTell me your product — I'll write your three shots.\n\n${EDIT}`,
    th: `The shortest ad that still sells has three shots:\n\n1 the problem — a hand hits snooze in a dim room\n2 the product — espresso pours into a white cup\n3 the result — the cup on a sunny windowsill\n\nSame room, same light in 1 and 3. Only the mood changes.` },

  // ── Вт 26.01 · Prompt language
  { n: 66, slug: 'color-moods', day: 26,
    slides: [
      { t: 'cover', kick: 'Prompt language', h1: 'Pick one<br><span class="pk">color mood</span>', p: 'Color tells people how to feel before they read anything. Five moods and the words for them.' },
      { t: 'pairs', items: [
        { kick: 'Cafés, bakeries', title: 'Warm amber', text: 'Cozy, slow, winter.', code: 'warm amber light, honey tones' },
        { kick: 'Tech, sport, drinks', title: 'Cool steel', text: 'Fresh, precise, cold.', code: 'cool blue light, steel grey, crisp shadows' }] },
      { t: 'pairs', items: [
        { kick: 'Beauty, flowers', title: 'Soft pastel', text: 'Light, gentle, airy.', code: 'soft pastel palette, airy light, low contrast' },
        { kick: 'Perfume, watches', title: 'Noir', text: 'Premium, bold, quiet.', code: 'deep black background, one hard light' }] },
      { t: 'pairs', items: [
        { kick: 'Home, craft', title: 'Earth & linen', text: 'Natural, honest, calm.', code: 'earthy tones, linen and clay, daylight' },
        { kick: 'The rule', title: 'Same mood in every clip', text: 'Put it in your details line, word for word.' }] },
      { t: 'badbetter', kick: 'Don\'t stack moods', h2: 'One mood, said plainly', bad: '"cinematic, moody, vibrant, pastel, neon"', better: '"warm amber light, honey tones"' },
      { t: 'cta', h2: 'Which mood is your brand?', p: "Tell me your product — I'll pick the mood and the words.", site: false, comment: 'MOOD — and your product' },
    ],
    ig: `5 color moods for AI video prompts 🎨\nWarm amber, cool steel, soft pastel, noir, earth & linen — with the words to copy. One mood per ad, in every clip.\n\nTell me your product — I'll pick the mood.\n\n${PROMPT}`,
    th: `Color tells people how to feel before they read a word.\n\nPick one mood and write it plainly:\nwarm amber light, honey tones\ncool blue light, steel grey\nsoft pastel, airy light\ndeep black background, one hard light\nearthy tones, linen and clay\n\nNot "cinematic, moody, vibrant, neon".` },

  // ── Ср 27.01 · AI ads by niche
  niche(67, 'niche-pizza', 27, {
    h1: 'A pizza<br>place ad<br><span class="pk">with no shoot</span>', title: 'A pizza place ad made with AI', emoji: '🍕',
    plan: [['0–3 s', 'hook: dough lands on a floured counter'], ['3–7 s', 'detail: basil leaves land on the sauce'], ['7–12 s', '<span class="pk">main:</span> the pizza slides out of the fire'], ['12–16 s', 'a slice lifts, the cheese stretches'], ['16–20 s', 'hero: the pizza on a wooden board, logo']],
    note: 'Craft → detail → fire → the pull.',
    details: 'wood-fired oven · blistered crust · fresh basil · dark wooden board · warm fire light from the left',
    mainTitle: 'Out of the fire',
    main: 'Medium close-up: a pizza with a blistered crust slides out of a wood-fired oven on a wooden peel. 0-3s: the peel pulls the pizza toward the camera. 3-6s: steam and small sparks rise in the fire light. 6-8s: the peel stops, the pizza fills the frame. Eye level, 35mm feel, static camera. Warm fire light from the left. Clean unbranded frame.',
    extra: { t: 'list', kick: 'The cheese pull', h2: 'Done right', rows: [['slow', '"the slice lifts slowly, slow motion"'], ['ending', '"the cheese strands stretch and break"'], ['light', 'backlight makes the cheese glow']] },
    caption: 'Craft → detail → fire → the pull. Edit plan, the details line and the out-of-the-oven prompt inside.',
    th: `Pizza place ad, no shoot — the main moment:\n\n0–3s the peel pulls the pizza out of the fire\n3–6s steam and small sparks rise\n6–8s it stops, the pizza fills the frame\n\nFor the cheese pull, give it an ending: "the strands stretch and break".` }),

  // ── Чт 28.01 · An editor's eye
  { n: 68, slug: 'same-clips', day: 28,
    slides: [
      { t: 'cover', kick: "Editor's eye", h1: 'Same clips.<br><span class="pk">3 different<br>ads.</span>', p: 'The order of shots changes the message. An editing trick you can use today.' },
      { t: 'list', kick: 'The clips · bakery', h2: 'Five shots', rows: [['A', 'flour falls through a beam of light'], ['B', 'hands knead the dough'], ['C', 'the bread comes out of the oven'], ['D', 'the crust is torn, steam rises'], ['E', 'the loaf on the counter']] },
      { t: 'list', kick: 'Ad 1 · craft', h2: 'A → B → C → D → E', rows: [['says', '"we make it by hand, from scratch"'], ['for', 'people who care how it is made']] },
      { t: 'list', kick: 'Ad 2 · craving', h2: 'D → C → E', rows: [['says', '"you want this right now"'], ['for', 'hungry people scrolling at 5 pm']] },
      { t: 'list', kick: 'Ad 3 · morning', h2: 'E → A → C → D', rows: [['says', '"fresh every morning"'], ['for', 'regulars and early birds']] },
      { t: 'cta', h2: 'Which ad would you run?', p: 'Answer 1, 2 or 3 — and tell me your business.', site: false, comment: '1, 2 or 3' },
    ],
    ig: `Same 5 clips, 3 different ads ✂️\nCraft, craving or morning — the order of shots decides what the ad says. Bakery example inside.\n\nWhich one would you run: 1, 2 or 3?\n\n${EDIT}`,
    th: `Same five bakery clips, three different ads:\n\nflour → kneading → oven → torn crust → the loaf\n= "made by hand"\n\ntorn crust → oven → the loaf\n= "you want this now"\n\nthe loaf → flour → oven → torn crust\n= "fresh every morning"\n\nThe edit decides what the ad says.` },

  // ── Пт 29.01 · Open slot: 14 февраля
  { n: 69, slug: 'valentines-ideas', day: 29,
    slides: [
      { t: 'cover', kick: "Feb 14 is close", h1: "5 Valentine's<br>ads with<br><span class=\"pk\">no shoot</span>", p: 'Two weeks left. Five ideas a small business can make this weekend.' },
      { t: 'list', kick: 'Five ideas', h2: 'Pick yours', rows: [['café', 'two cups, a heart in the latte art'], ['florist', 'a red rose opens in macro'], ['bakery', 'a heart-shaped cake, a slice lifted'], ['jewelry', 'a ring box opens in soft light'], ['restaurant', 'candles lit, two glasses touch']] },
      { t: 'code', kick: 'Prompt · florist', h2: 'The opening rose', label: 'Prompt', code: 'Macro: a red rose bud on a dark background. 0-5s: the petals slowly open. 5-8s: the rose stops, fully open, one drop of water on a petal. Static camera, 100mm macro feel. Soft key light from the left. Clean unbranded frame.' },
      { t: 'list', kick: 'Timing', h2: 'When to post', rows: [['Feb 1–7', 'the idea: gifts and booking'], ['Feb 8–12', 'the offer and the last order day'], ['Feb 13–14', 'last call']] },
      { t: 'cta', h2: 'Want yours planned?', p: "Tell me your business — I'll write the full plan.", site: false, comment: 'LOVE — and your niche' },
    ],
    ig: `Valentine's is in two weeks: 5 AI ads with no shoot 💝\nCafé, florist, bakery, jewelry, restaurant — one idea each, plus a full prompt for the opening rose.\n\nComment LOVE with your niche — I'll write your plan.\n\n#aivideo #aiads #smallbusiness #videomarketing #valentinesday`,
    th: `Valentine's is in two weeks. Five ads with no shoot:\n\ncafé — a heart in the latte art\nflorist — a red rose opens in macro\nbakery — a heart-shaped cake, a slice lifted\njewelry — a ring box opens in soft light\nrestaurant — candles lit, two glasses touch\n\nPost the idea in the first week, the offer in the second.` },

  // ── Сб 30.01 · AI ads by niche
  niche(70, 'niche-chocolate', 30, {
    h1: 'A chocolate<br>ad for<br><span class="pk">February 14</span>', title: "A chocolate shop ad for Valentine's", emoji: '🍫',
    plan: [['0–3 s', 'hook: a chocolate bar snaps'], ['3–7 s', 'detail: cocoa dust falls in a beam of light'], ['7–12 s', '<span class="pk">main:</span> the lid lifts, the ribbon falls away'], ['12–16 s', 'a truffle placed into the box'], ['16–20 s', 'hero: the box, red ribbon, logo']],
    note: 'Sound → texture → the reveal → the gift.',
    details: 'dark chocolate truffles · matte black box · red satin ribbon · dark background · soft key light from the left',
    mainTitle: 'The reveal',
    main: 'Close-up: a matte black gift box with a red satin ribbon on a dark background. 0-2s: the ribbon slides off. 2-5s: the lid lifts up out of frame. 5-8s: dark chocolate truffles inside, the camera holds still. Slightly high angle, slow push-in. Soft key light from the left. Clean unbranded frame.',
    extra: { t: 'list', kick: 'Sound', h2: 'Sound sells chocolate', rows: [['snap', 'the bar breaking — that is the hook'], ['satin', 'a soft slide of the ribbon'], ['music', 'quiet piano, enters after the snap']] },
    caption: 'Sound → texture → the reveal → the gift. Edit plan, the details line and the gift-box prompt inside.',
    th: `Chocolate shop ad for Feb 14, no shoot:\n\nthe snap of a bar — the hook is a sound\ncocoa dust in a beam of light\nthe ribbon slides off, the lid lifts\ntruffles inside, the camera holds\n\nQuiet piano after the snap. Nothing else.` }),

  // ── Вс 31.01 · Building Salam Motion
  { n: 71, slug: 'your-plan', day: 31,
    slides: [
      { t: 'cover', kick: 'Building in public', h1: 'Your business,<br><span class="pk">my plan</span>', p: 'This month: flowers, barbers, tea, furniture, pizza, chocolate. Next month — your niche.' },
      { t: 'list', kick: 'How it works', h2: 'Three steps', rows: [['1', 'comment your business in one line'], ['2', 'I pick a few and write full plans'], ['3', 'the plans go up as posts, free to copy']] },
      { t: 'list', kick: 'Every plan has', h2: 'What you get', rows: [['edit plan', 'five shots with timing'], ['details', 'the line that keeps clips consistent'], ['prompt', 'the main moment, ready to copy']] },
      { t: 'pairs', items: [
        { kick: "Can't wait?", title: 'One sentence → a script', text: 'Salam Motion writes the shot list and makes the ad from one sentence.' },
        { kick: 'Always', title: 'Labeled as AI', text: 'Every plan and every ad is marked as AI-generated.' }] },
      { t: 'cta', h2: "What's your business?", p: 'One line in the comments is enough.', small: 'Link in bio.', comment: 'PLAN — and your business' },
    ],
    ig: `Tell me your business — I'll plan your ad 📝\nThis month: flowers, barbers, tea, furniture, pizza, chocolate. In February I'll write plans for your niches — edit plan, details line, main-moment prompt.\n\nComment PLAN and your business in one line.\n\n${FOUNDER}`,
    th: `January plans: flowers, barbers, tea, furniture, pizza, chocolate.\n\nFebruary is yours. Reply with your business in one line — I'll pick a few and write full plans: five shots with timing, the details line, the main-moment prompt.\n\nFree to copy.` },
];

// ── Одиночные посты 12:10 NY
const pod = (slug, day, name, prompt) => ({ slug, day, t: 'pod', title: name.charAt(0).toUpperCase() + name.slice(1), prompt,
  ig: `Prompt of the day: ${name} 🎬\nCopy it and swap the details for your product:\n\n${prompt}\n\nSettings: 9:16, 8 seconds.\nWant a prompt for your product? Comment PROMPT.\n\n${PROMPT}`,
  th: `Prompt of the day — ${name}:\n\n${prompt}\n\nSwap the details for your product. 9:16, 8 seconds.` });
const tip = (slug, day, title, text, bad, better, kick) => ({ slug, day, t: 'tip', kick, title, text, bad, better,
  ig: `${title} 💡\n${text}\n\nBad: ${bad}\nBetter: ${better}\n\nSave this.\n\n${TIP}`,
  th: `${title}\n\n${text}\n\nBad: ${bad}\nBetter: ${better}` });
const question = (slug, day, title, options, ask) => ({ slug, day, t: 'question', title, options, comment: ask,
  ig: `${title} 🤔\n\n${options.map((o, i) => `${i + 1} — ${o}`).join('\n')}\n\n${ask}\n\n${Q}`,
  th: `${title}\n\n${options.map((o, i) => `${i + 1} — ${o}`).join('\n')}\n\n${ask}` });

export const singles = [
  pod('pod-tea', 11, 'tea in a glass cup', 'Close-up: a clear glass cup on a dark wooden tray. 0-3s: amber tea pours in and fills it. 3-6s: steam rises and curls in warm backlight. 6-8s: the pour stops, the surface settles. Eye level, 85mm feel, static camera. Dark background. Clean unbranded frame.'),
  tip('name-material', 12, 'Name the material', '"A cup" can be anything, so it often looks like plastic. "A matte ceramic cup" can only be one thing.', '"a cup on a table"', '"a matte speckled ceramic cup on oiled oak"'),
  pod('pod-peonies', 13, 'peonies in morning light', 'Medium close-up: pale pink peonies in a clear glass vase on a windowsill. 0-4s: a soft breeze moves the petals. 4-8s: the petals settle and the camera holds. Morning light from the left, warm white wall behind. Eye level, slow push-in. Clean unbranded frame.'),
  tip('dark-background', 14, 'Describe the background', 'A dark background makes the product glow. A busy one steals the shot.', '"a bottle in a kitchen"', '"a bottle on dark stone, soft-focus dark background"'),
  question('next-niche', 15, 'Which niche should I plan next?', ['pet shop', 'ice cream', 'bookstore', 'car rental'], 'Reply with a number — the top one gets a full plan in February.'),
  pod('pod-barber-tools', 16, 'barber tools on leather', 'Overhead shot: a straight razor, a comb and a brass brush on a dark leather tray. 0-4s: slow push-in from above. 4-8s: the camera stops, warm light glints along the razor edge. Warm tungsten light from the right. Clean unbranded frame.'),
  { slug: 'one-sentence', day: 17, t: 'note', title: 'Every ad starts with one sentence', text: "Before prompts, before clips, I write what the ad is about in one line. If I can't, the ad isn't ready yet.", comment: 'Your product in one sentence 👇',
    ig: `Every ad starts with one sentence\n\nBefore prompts, before clips, I write what the ad is about in one line. If I can't, the ad isn't ready yet. Salam Motion starts the same way.\n\nWrite your product in one sentence below 👇\n\n${FOUNDER}`,
    th: `Every ad I make starts with one sentence.\n\nBefore prompts, before clips — what is this ad about, in one line? If I can't write it, the ad isn't ready yet.\n\nWhat's yours?` },
  pod('pod-olive-oil', 18, 'an olive oil pour', 'Macro: golden olive oil pours from a glass bottle into a small ceramic dish. 0-4s: the thin stream fills the dish. 4-6s: the surface ripples. 6-8s: the pour stops, the oil settles. Eye level, 100mm macro feel, static camera. Warm backlight makes the oil glow. Dark background. Clean unbranded frame.'),
  tip('one-verb', 19, 'One verb per moment', '"Pours, spins, splashes and explodes" is four clips. Pick one and give it an ending.', '"the coffee pours, spins and splashes"', '"0-4s: the coffee pours into the cup and fills it"'),
  pod('pod-croissant', 20, 'a croissant torn open', 'Close-up: a golden croissant on a dark wooden board. 0-3s: two hands tear it open. 3-6s: thin flakes fall, steam rises in warm backlight. 6-8s: the hands stop, the layers face the camera. Eye level, 85mm feel, static camera. Clean unbranded frame.'),
  tip('five-words', 21, 'Five words on screen, max', 'People read text on screen in a second or two. Long lines get skipped.', '"Visit our new store for the best deals in town"', '"New store. Open today."', 'Edit tip'),
  question('hardest-part', 22, "What's the hardest part of an AI ad for you?", ['the idea', 'the shot list', 'the prompt', 'the edit'], "Reply with a number — I'll post about the top one."),
  pod('pod-honey', 23, 'honey on a dipper', 'Macro: a wooden honey dipper above a glass jar. 0-4s: thick golden honey drips slowly back into the jar. 4-8s: the last thread thins and breaks. Static camera, 100mm macro feel. Warm backlight, dark background. Clean unbranded frame.'),
  tip('cut-on-motion', 24, 'Cut on motion', "Cut while something is moving. The eye follows the motion into the next shot and doesn't notice the cut.", 'cut after the move stops and the shot sits still', 'cut mid-pour, mid-turn, mid-step', 'Edit tip'),
  pod('pod-lipstick', 25, 'a lipstick twist-up', 'Macro: a red lipstick in a gold case on black glass. 0-3s: the lipstick twists up out of the case. 3-6s: slow half orbit, a soft highlight slides across the gold. 6-8s: the camera stops. Hard key light from the left, deep black background. Clean unbranded frame.'),
  tip('time-of-day', 26, 'Say what time of day it is', '"Morning light" and "golden hour" make two different ads. Tell the model when it is.', '"nice lighting"', '"low golden-hour sun from the right, long soft shadows"'),
  pod('pod-ice', 27, 'ice into a glass', 'Close-up: a tall glass on a dark bar counter. 0-3s: three ice cubes drop in, one by one. 3-6s: sparkling water pours over them, bubbles rise. 6-8s: the glass settles, condensation forms. Eye level, 85mm feel, static camera. Cool backlight. Clean unbranded frame.'),
  tip('product-in-2s', 28, 'Show the product in 2 seconds', "If people can't tell what you sell by second two, they're gone.", 'a slow sunrise, then the product at second 6', 'the product in motion from the first frame', 'Edit tip'),
  question('valentines-what', 29, "Making a Valentine's ad?", ['flowers', 'sweets and cakes', 'a dinner', 'jewelry and gifts'], "Reply with a number — I'll write prompts for the top one."),
  pod('pod-ring', 30, 'a ring box opening', 'Close-up: a dark velvet ring box on a soft grey surface. 0-3s: the lid opens slowly. 3-6s: a thin gold ring catches the light, small sparkles. 6-8s: the push-in ends, the camera holds. Soft key light from above left, dark background. Clean unbranded frame.'),
  tip('side-light', 31, 'Side light shows texture', 'Light from the side shows fabric, crust and wood grain. Light from the front flattens them.', '"bright even light"', '"low side light from the left, soft shadows on the texture"'),
];
