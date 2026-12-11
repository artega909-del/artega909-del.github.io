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
export const more = [
  { ...RU, out: `${D}/superhero-gift-ru.jpg`, video: `${D}/superhero-gift.mp4`, t: 12.0, kick: 'Новогодний ИИ-ролик', title: 'Супергерой<br>дарит <span class="pk">парфюм</span>' },
  { ...EN, out: `${D}/superhero-gift-en.jpg`, video: `${D}/superhero-gift.mp4`, t: 12.0, kick: 'A holiday AI spot', title: 'A superhero<br><span class="pk">perfume ad</span>' },
  { ...RU, out: `${D}/rain-scooter-ru.jpg`, video: `${D}/rain-scooter.mp4`, t: 4.5, kick: 'Мы в аниме', title: 'Дождь,<br>мопед <span class="pk">и мы</span>' },
  { ...EN, out: `${D}/rain-scooter-en.jpg`, video: `${D}/rain-scooter.mp4`, t: 4.5, kick: 'Us, as anime', title: 'Rain.<br>Scooter.<br><span class="pk">Us.</span>' },
  { ...RU, out: `${D}/autumn-road-ru.jpg`, video: `${D}/autumn-road.mp4`, t: 25.5, kick: 'Мультфильм про нас', title: 'Едем<br>в <span class="pk">осень</span>' },
  { ...EN, out: `${D}/autumn-road-en.jpg`, video: `${D}/autumn-road.mp4`, t: 25.5, kick: 'A cartoon about us', title: 'Autumn<br><span class="pk">road trip</span>' },
  { ...RU, out: `${D}/magic-school-ru.jpg`, video: `${D}/magic-school.mp4`, t: 0.6, kick: 'Мне пришло письмо', title: 'Новый год<br>в <span class="pk">школе магии</span>' },
  { ...EN, out: `${D}/magic-school-en.jpg`, video: `${D}/magic-school.mp4`, t: 0.6, kick: 'My letter arrived', title: 'New Year<br>at <span class="pk">magic school</span>' },
];
