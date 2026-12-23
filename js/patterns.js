// Шаги паттерна: 'D' вниз, 'U' вверх, 'X' глушение, '-' пауза.
// Для переборов: 'B' бас, '1'/'2'/'3' — номер струны.
// beats — долей в такте, steps.length всегда кратно beats.

const PATTERNS = [
  {
    id: 'chetverka', name: 'Четвёрка', kind: 'strum', beats: 4,
    hint: 'Четыре удара вниз. С этого начинают все.',
    steps: ['D', '-', 'D', '-', 'D', '-', 'D', '-'],
  },
  {
    id: 'vosmerka', name: 'Восьмёрка', kind: 'strum', beats: 4,
    hint: 'Непрерывное вниз-вверх. Руку не останавливаем.',
    steps: ['D', 'U', 'D', 'U', 'D', 'U', 'D', 'U'],
  },
  {
    id: 'shesterka', name: 'Шестёрка', kind: 'strum', beats: 4,
    hint: 'Самый ходовой бой. Рука качается ровно, на паузах просто не задевает струны.',
    steps: ['D', '-', 'D', 'U', '-', 'U', 'D', 'U'],
  },
  {
    id: 'ballada', name: 'Баллада', kind: 'strum', beats: 4,
    hint: 'Мягкий, для медленных песен.',
    steps: ['D', '-', '-', 'U', 'D', '-', 'D', 'U'],
  },
  {
    id: 'galop', name: 'Галоп', kind: 'strum', beats: 4,
    hint: 'Подвижный, для быстрых вещей.',
    steps: ['D', '-', 'D', 'U', 'D', '-', 'D', 'U'],
  },
  {
    id: 'dvorovyi', name: 'Дворовый (с глушением)', kind: 'strum', beats: 4,
    hint: 'Крестик — глушение ребром ладони по струнам.',
    steps: ['D', '-', 'X', 'U', 'D', 'U', 'X', 'U'],
  },
  {
    id: 'rock', name: 'Рок 8/8', kind: 'strum', beats: 4,
    hint: 'Восемь ударов вниз подряд. Тяжело и жёстко.',
    steps: ['D', 'D', 'D', 'D', 'D', 'D', 'D', 'D'],
  },
  {
    id: 'reggae', name: 'Регги', kind: 'strum', beats: 4,
    hint: 'Только слабые доли. Сильные молчат.',
    steps: ['-', 'U', '-', 'U', '-', 'U', '-', 'U'],
  },
  {
    id: 'vals', name: 'Вальс 3/4', kind: 'strum', beats: 3,
    hint: 'Раз-два-три. Бас на первую долю.',
    steps: ['D', '-', 'D', 'U', 'D', 'U'],
  },
  {
    id: 'perebor6', name: 'Перебор «шестёрка»', kind: 'pick', beats: 3,
    hint: 'Бас — большой палец, струны 3-2-1 — указательный, средний, безымянный.',
    steps: ['B', '3', '2', '1', '2', '3'],
  },
  {
    id: 'perebor4', name: 'Перебор «четвёрка»', kind: 'pick', beats: 4,
    hint: 'Бас и три струны по порядку.',
    steps: ['B', '-', '3', '-', '2', '-', '1', '-'],
  },
  {
    id: 'perebor8', name: 'Перебор «восьмёрка»', kind: 'pick', beats: 4,
    hint: 'Бас, затем волна вверх-вниз по трём струнам.',
    steps: ['B', '3', '2', '1', '2', '3', '2', '1'],
  },
];

const PATTERN_INDEX = {};
PATTERNS.forEach(p => { PATTERN_INDEX[p.id] = p; });

const PROGRESSIONS = [
  { name: 'Дворовая: Am–Dm–E–Am', chords: 'Am Dm E Am' },
  { name: 'Am–F–C–G', chords: 'Am F C G' },
  { name: 'C–G–Am–F', chords: 'C G Am F' },
  { name: 'G–D–Em–C', chords: 'G D Em C' },
  { name: 'Em–C–G–D', chords: 'Em C G D' },
  { name: 'Нисходящая: Am–G–F–E', chords: 'Am G F E' },
  { name: 'Канон: D–A–Bm–F#m–G–D–G–A', chords: 'D A Bm F#m G D G A' },
  { name: 'Блюз 12 тактов (A)', chords: 'A7:4 D7:2 A7:2 E7 D7 A7 E7' },
  { name: 'Романс: Am–E–Am–Dm–Am–E–Am', chords: 'Am E Am Dm Am E Am' },
  { name: 'Только смены Am↔F (баррэ)', chords: 'Am F' },
];

// "Am Dm:2 E" → [{ name:'Am', bars:1 }, { name:'Dm', bars:2 }, ...]
function parseProgression(text, defaultBars) {
  return text
    .split(/[\s,|]+/)
    .filter(Boolean)
    .map(token => {
      const [name, barsRaw] = token.split(':');
      const bars = Math.max(1, Math.min(16, parseInt(barsRaw, 10) || defaultBars || 1));
      return { name, bars, chord: findChord(name) };
    });
}
