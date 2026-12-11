// Обложки для роликов декабря 2026 (AI-видео автора). Запуск: node social-bot/design/cover.mjs social-bot/design/covers-2026-12.mjs
const D = 'assets/social/reels-2026-12';
const RU = { handle: '@salammotion', tag: 'AI-видео' };
const EN = { handle: '@artega.videodesigner', tag: 'AI video' };
export default [
  { ...RU, out: `${D}/g-class-ru.jpg`, video: `${D}/g-class.mp4`, t: 4.0, kick: 'Никто это не снимал', title: 'На меня<br>летит <span class="pk">гелик</span>' },
  { ...EN, out: `${D}/g-class-en.jpg`, video: `${D}/g-class.mp4`, t: 4.0, kick: 'Nobody filmed this', title: 'A 6×6 jumps<br><span class="pk">over my head</span>' },
  { ...RU, out: `${D}/miami-night-ru.jpg`, video: `${D}/miami-night.mp4`, t: 18.2, kick: 'Ноль камер', title: 'Ночной<br><span class="pk">Майами</span>' },
  { ...EN, out: `${D}/miami-night-en.jpg`, video: `${D}/miami-night.mp4`, t: 18.2, kick: 'Zero cameras', title: 'Miami<br><span class="pk">nights</span>' },
  { ...RU, out: `${D}/zombie-dance-ru.jpg`, video: `${D}/zombie-dance.mp4`, t: 1.1, kick: 'Без единой съёмки', title: 'Танцую<br>с <span class="pk">зомби</span>' },
  { ...EN, out: `${D}/zombie-dance-en.jpg`, video: `${D}/zombie-dance.mp4`, t: 1.1, kick: 'Zero shoot days', title: 'Dance-off<br>with <span class="pk">zombies</span>' },
];
