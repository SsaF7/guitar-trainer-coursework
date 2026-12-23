// Аппликатуры. frets/fingers идут от 6-й струны (толстая, ми) к 1-й (тонкая, ми).
// -1 = струна глушится, 0 = открытая. barre: { fret, from, to } — индексы струн.

const CHORDS = [
  // мажор
  { name: 'C',   group: 'Мажор', frets: [-1, 3, 2, 0, 1, 0], fingers: [0, 3, 2, 0, 1, 0] },
  { name: 'C#',  group: 'Мажор', frets: [-1, 4, 6, 6, 6, 4], fingers: [0, 1, 2, 3, 4, 1], barre: { fret: 4, from: 1, to: 5 } },
  { name: 'D',   group: 'Мажор', frets: [-1, -1, 0, 2, 3, 2], fingers: [0, 0, 0, 1, 3, 2] },
  { name: 'D#',  group: 'Мажор', frets: [-1, 6, 8, 8, 8, 6], fingers: [0, 1, 2, 3, 4, 1], barre: { fret: 6, from: 1, to: 5 } },
  { name: 'E',   group: 'Мажор', frets: [0, 2, 2, 1, 0, 0], fingers: [0, 2, 3, 1, 0, 0] },
  { name: 'F',   group: 'Мажор', frets: [1, 3, 3, 2, 1, 1], fingers: [1, 3, 4, 2, 1, 1], barre: { fret: 1, from: 0, to: 5 } },
  { name: 'F#',  group: 'Мажор', frets: [2, 4, 4, 3, 2, 2], fingers: [1, 3, 4, 2, 1, 1], barre: { fret: 2, from: 0, to: 5 } },
  { name: 'G',   group: 'Мажор', frets: [3, 2, 0, 0, 0, 3], fingers: [2, 1, 0, 0, 0, 3] },
  { name: 'G#',  group: 'Мажор', frets: [4, 6, 6, 5, 4, 4], fingers: [1, 3, 4, 2, 1, 1], barre: { fret: 4, from: 0, to: 5 } },
  { name: 'A',   group: 'Мажор', frets: [-1, 0, 2, 2, 2, 0], fingers: [0, 0, 1, 2, 3, 0] },
  { name: 'A#',  group: 'Мажор', frets: [-1, 1, 3, 3, 3, 1], fingers: [0, 1, 2, 3, 4, 1], barre: { fret: 1, from: 1, to: 5 } },
  { name: 'B',   group: 'Мажор', frets: [-1, 2, 4, 4, 4, 2], fingers: [0, 1, 2, 3, 4, 1], barre: { fret: 2, from: 1, to: 5 } },

  // минор
  { name: 'Cm',  group: 'Минор', frets: [-1, 3, 5, 5, 4, 3], fingers: [0, 1, 3, 4, 2, 1], barre: { fret: 3, from: 1, to: 5 } },
  { name: 'C#m', group: 'Минор', frets: [-1, 4, 6, 6, 5, 4], fingers: [0, 1, 3, 4, 2, 1], barre: { fret: 4, from: 1, to: 5 } },
  { name: 'Dm',  group: 'Минор', frets: [-1, -1, 0, 2, 3, 1], fingers: [0, 0, 0, 2, 3, 1] },
  { name: 'D#m', group: 'Минор', frets: [-1, 6, 8, 8, 7, 6], fingers: [0, 1, 3, 4, 2, 1], barre: { fret: 6, from: 1, to: 5 } },
  { name: 'Em',  group: 'Минор', frets: [0, 2, 2, 0, 0, 0], fingers: [0, 2, 3, 0, 0, 0] },
  { name: 'Fm',  group: 'Минор', frets: [1, 3, 3, 1, 1, 1], fingers: [1, 3, 4, 1, 1, 1], barre: { fret: 1, from: 0, to: 5 } },
  { name: 'F#m', group: 'Минор', frets: [2, 4, 4, 2, 2, 2], fingers: [1, 3, 4, 1, 1, 1], barre: { fret: 2, from: 0, to: 5 } },
  { name: 'Gm',  group: 'Минор', frets: [3, 5, 5, 3, 3, 3], fingers: [1, 3, 4, 1, 1, 1], barre: { fret: 3, from: 0, to: 5 } },
  { name: 'G#m', group: 'Минор', frets: [4, 6, 6, 4, 4, 4], fingers: [1, 3, 4, 1, 1, 1], barre: { fret: 4, from: 0, to: 5 } },
  { name: 'Am',  group: 'Минор', frets: [-1, 0, 2, 2, 1, 0], fingers: [0, 0, 2, 3, 1, 0] },
  { name: 'A#m', group: 'Минор', frets: [-1, 1, 3, 3, 2, 1], fingers: [0, 1, 3, 4, 2, 1], barre: { fret: 1, from: 1, to: 5 } },
  { name: 'Bm',  group: 'Минор', frets: [-1, 2, 4, 4, 3, 2], fingers: [0, 1, 3, 4, 2, 1], barre: { fret: 2, from: 1, to: 5 } },

  // септаккорды
  { name: 'C7',  group: 'Септаккорды', frets: [-1, 3, 2, 3, 1, 0], fingers: [0, 3, 2, 4, 1, 0] },
  { name: 'D7',  group: 'Септаккорды', frets: [-1, -1, 0, 2, 1, 2], fingers: [0, 0, 0, 2, 1, 3] },
  { name: 'E7',  group: 'Септаккорды', frets: [0, 2, 0, 1, 0, 0], fingers: [0, 2, 0, 1, 0, 0] },
  { name: 'F7',  group: 'Септаккорды', frets: [1, 3, 1, 2, 1, 1], fingers: [1, 3, 1, 2, 1, 1], barre: { fret: 1, from: 0, to: 5 } },
  { name: 'G7',  group: 'Септаккорды', frets: [3, 2, 0, 0, 0, 1], fingers: [3, 2, 0, 0, 0, 1] },
  { name: 'A7',  group: 'Септаккорды', frets: [-1, 0, 2, 0, 2, 0], fingers: [0, 0, 2, 0, 3, 0] },
  { name: 'B7',  group: 'Септаккорды', frets: [-1, 2, 1, 2, 0, 2], fingers: [0, 2, 1, 3, 0, 4] },

  // минорные септаккорды
  { name: 'Cm7', group: 'Минорные 7', frets: [-1, 3, 5, 3, 4, 3], fingers: [0, 1, 3, 1, 2, 1], barre: { fret: 3, from: 1, to: 5 } },
  { name: 'Dm7', group: 'Минорные 7', frets: [-1, -1, 0, 2, 1, 1], fingers: [0, 0, 0, 2, 1, 1] },
  { name: 'Em7', group: 'Минорные 7', frets: [0, 2, 0, 0, 0, 0], fingers: [0, 2, 0, 0, 0, 0] },
  { name: 'Fm7', group: 'Минорные 7', frets: [1, 3, 1, 1, 1, 1], fingers: [1, 3, 1, 1, 1, 1], barre: { fret: 1, from: 0, to: 5 } },
  { name: 'Gm7', group: 'Минорные 7', frets: [3, 5, 3, 3, 3, 3], fingers: [1, 3, 1, 1, 1, 1], barre: { fret: 3, from: 0, to: 5 } },
  { name: 'Am7', group: 'Минорные 7', frets: [-1, 0, 2, 0, 1, 0], fingers: [0, 0, 2, 0, 1, 0] },
  { name: 'Bm7', group: 'Минорные 7', frets: [-1, 2, 4, 2, 3, 2], fingers: [0, 1, 3, 1, 2, 1], barre: { fret: 2, from: 1, to: 5 } },

  // большие септаккорды
  { name: 'Cmaj7', group: 'Большие 7', frets: [-1, 3, 2, 0, 0, 0], fingers: [0, 3, 2, 0, 0, 0] },
  { name: 'Dmaj7', group: 'Большие 7', frets: [-1, -1, 0, 2, 2, 2], fingers: [0, 0, 0, 1, 2, 3] },
  { name: 'Emaj7', group: 'Большие 7', frets: [0, 2, 1, 1, 0, 0], fingers: [0, 3, 1, 2, 0, 0] },
  { name: 'Fmaj7', group: 'Большие 7', frets: [-1, -1, 3, 2, 1, 0], fingers: [0, 0, 3, 2, 1, 0] },
  { name: 'Gmaj7', group: 'Большие 7', frets: [3, 2, 0, 0, 0, 2], fingers: [3, 2, 0, 0, 0, 1] },
  { name: 'Amaj7', group: 'Большие 7', frets: [-1, 0, 2, 1, 2, 0], fingers: [0, 0, 2, 1, 3, 0] },

  // sus
  { name: 'Csus2', group: 'Sus', frets: [-1, 3, 0, 0, 3, 3], fingers: [0, 2, 0, 0, 3, 4] },
  { name: 'Csus4', group: 'Sus', frets: [-1, 3, 3, 0, 1, 1], fingers: [0, 3, 4, 0, 1, 2] },
  { name: 'Dsus2', group: 'Sus', frets: [-1, -1, 0, 2, 3, 0], fingers: [0, 0, 0, 1, 2, 0] },
  { name: 'Dsus4', group: 'Sus', frets: [-1, -1, 0, 2, 3, 3], fingers: [0, 0, 0, 1, 2, 3] },
  { name: 'Esus4', group: 'Sus', frets: [0, 2, 2, 2, 0, 0], fingers: [0, 1, 2, 3, 0, 0] },
  { name: 'Gsus4', group: 'Sus', frets: [3, 3, 0, 0, 1, 3], fingers: [2, 3, 0, 0, 1, 4] },
  { name: 'Asus2', group: 'Sus', frets: [-1, 0, 2, 2, 0, 0], fingers: [0, 0, 1, 2, 0, 0] },
  { name: 'Asus4', group: 'Sus', frets: [-1, 0, 2, 2, 3, 0], fingers: [0, 0, 1, 2, 3, 0] },

  // с басом и добавленными ступенями
  { name: 'Cadd9', group: 'Прочие', frets: [-1, 3, 2, 0, 3, 0], fingers: [0, 2, 1, 0, 3, 0] },
  { name: 'C/G',   group: 'Прочие', frets: [3, 3, 2, 0, 1, 0], fingers: [3, 4, 2, 0, 1, 0] },
  { name: 'G/B',   group: 'Прочие', frets: [-1, 2, 0, 0, 0, 3], fingers: [0, 1, 0, 0, 0, 3] },
  { name: 'D/F#',  group: 'Прочие', frets: [2, 0, 0, 2, 3, 2], fingers: [1, 0, 0, 2, 4, 3] },
  { name: 'Am/G',  group: 'Прочие', frets: [3, 0, 2, 2, 1, 0], fingers: [3, 0, 2, 4, 1, 0] },
  { name: 'Adim',  group: 'Прочие', frets: [-1, 0, 1, 2, 1, -1], fingers: [0, 0, 1, 3, 2, 0] },
  { name: 'Bdim',  group: 'Прочие', frets: [-1, 2, 3, 4, 3, -1], fingers: [0, 1, 2, 4, 3, 0] },
  { name: 'Caug',  group: 'Прочие', frets: [-1, 3, 2, 1, 1, 0], fingers: [0, 4, 3, 1, 2, 0] },
  { name: 'Eaug',  group: 'Прочие', frets: [0, 3, 2, 1, 1, 0], fingers: [0, 4, 3, 1, 2, 0] },

  // квинтаккорды
  { name: 'E5',  group: 'Квинты', frets: [0, 2, 2, -1, -1, -1], fingers: [0, 1, 2, 0, 0, 0] },
  { name: 'A5',  group: 'Квинты', frets: [-1, 0, 2, 2, -1, -1], fingers: [0, 0, 1, 2, 0, 0] },
  { name: 'D5',  group: 'Квинты', frets: [-1, -1, 0, 2, 3, -1], fingers: [0, 0, 0, 1, 3, 0] },
  { name: 'G5',  group: 'Квинты', frets: [3, 5, 5, -1, -1, -1], fingers: [1, 3, 4, 0, 0, 0] },
  { name: 'C5',  group: 'Квинты', frets: [-1, 3, 5, 5, -1, -1], fingers: [0, 1, 3, 4, 0, 0] },
  { name: 'F5',  group: 'Квинты', frets: [1, 3, 3, -1, -1, -1], fingers: [1, 3, 4, 0, 0, 0] },
];

// Энгармонические синонимы: Bb → A#, Eb → D#m и т.д.
const ENHARMONIC = { Db: 'C#', Eb: 'D#', Gb: 'F#', Ab: 'G#', Bb: 'A#' };

const CHORD_INDEX = {};
CHORDS.forEach(c => { CHORD_INDEX[c.name.toLowerCase()] = c; });

function findChord(name) {
  if (!name) return null;
  const raw = name.trim();
  const direct = CHORD_INDEX[raw.toLowerCase()];
  if (direct) return direct;
  // Bbm → A#m
  const m = raw.match(/^([A-Ga-g][b#]?)(.*)$/);
  if (m) {
    const root = m[1][0].toUpperCase() + m[1].slice(1);
    const alt = ENHARMONIC[root];
    if (alt) return CHORD_INDEX[(alt + m[2]).toLowerCase()] || null;
  }
  return null;
}

const CHORD_GROUPS = CHORDS.reduce((acc, c) => {
  (acc[c.group] = acc[c.group] || []).push(c);
  return acc;
}, {});
