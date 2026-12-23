// Рисует диаграмму аккорда в SVG. Струны вертикальные, 6-я слева.

const FRET_ROWS = 5;

function chordBaseFret(chord) {
  const played = chord.frets.filter(f => f > 0);
  if (!played.length) return 1;
  const max = Math.max(...played);
  if (max <= FRET_ROWS) return 1;
  return Math.min(...played);
}

function renderChordDiagram(chord, opts) {
  const o = Object.assign({ width: 240, showFingers: true }, opts);
  const W = o.width;
  const scale = W / 240;
  const H = 280 * scale;
  const padX = 30 * scale;
  const padTop = 48 * scale;
  const padBottom = 24 * scale;
  const gridW = W - padX * 2;
  const gridH = H - padTop - padBottom;
  const dx = gridW / 5;
  const dy = gridH / FRET_ROWS;
  const base = chordBaseFret(chord);
  const dotR = Math.min(dx, dy) * 0.36;

  const stringX = i => padX + i * dx;
  const rowY = row => padTop + (row - 0.5) * dy;

  const parts = [];

  // лады
  for (let r = 0; r <= FRET_ROWS; r++) {
    const y = padTop + r * dy;
    const isNut = r === 0 && base === 1;
    parts.push(
      `<line x1="${padX}" y1="${y}" x2="${padX + gridW}" y2="${y}" ` +
      `stroke="${isNut ? 'var(--fg)' : 'var(--grid)'}" stroke-width="${isNut ? 6 * scale : 2 * scale}" ` +
      `stroke-linecap="round"/>`
    );
  }

  // струны
  for (let i = 0; i < 6; i++) {
    const x = stringX(i);
    parts.push(
      `<line x1="${x}" y1="${padTop}" x2="${x}" y2="${padTop + gridH}" ` +
      `stroke="var(--grid)" stroke-width="${(1.2 + i * 0.35) * scale}"/>`
    );
  }

  // номер лада слева, если аккорд выше первой позиции
  if (base > 1) {
    parts.push(
      `<text x="${padX - 12 * scale}" y="${rowY(1)}" text-anchor="end" dominant-baseline="central" ` +
      `fill="var(--muted)" font-size="${16 * scale}" font-weight="600">${base}</text>`
    );
  }

  // баррэ
  if (chord.barre) {
    const row = chord.barre.fret - base + 1;
    if (row >= 1 && row <= FRET_ROWS) {
      const x1 = stringX(chord.barre.from);
      const x2 = stringX(chord.barre.to);
      parts.push(
        `<rect x="${x1 - dotR}" y="${rowY(row) - dotR}" width="${x2 - x1 + dotR * 2}" height="${dotR * 2}" ` +
        `rx="${dotR}" fill="var(--dot)"/>`
      );
    }
  }

  // открытые и заглушенные струны
  const markY = padTop - 16 * scale;
  for (let i = 0; i < 6; i++) {
    const f = chord.frets[i];
    const x = stringX(i);
    if (f === 0) {
      parts.push(`<circle cx="${x}" cy="${markY}" r="${6.5 * scale}" fill="none" stroke="var(--fg)" stroke-width="${2 * scale}"/>`);
    } else if (f === -1) {
      const s = 5.5 * scale;
      parts.push(
        `<path d="M${x - s} ${markY - s} L${x + s} ${markY + s} M${x + s} ${markY - s} L${x - s} ${markY + s}" ` +
        `stroke="var(--muted)" stroke-width="${2.2 * scale}" stroke-linecap="round"/>`
      );
    }
  }

  // точки прижатия
  for (let i = 0; i < 6; i++) {
    const f = chord.frets[i];
    if (f <= 0) continue;
    const row = f - base + 1;
    if (row < 1 || row > FRET_ROWS) continue;
    const x = stringX(i);
    const y = rowY(row);
    const isBarreDot = chord.barre && chord.barre.fret === f && i >= chord.barre.from && i <= chord.barre.to;
    if (!isBarreDot) {
      parts.push(`<circle cx="${x}" cy="${y}" r="${dotR}" fill="var(--dot)"/>`);
    }
    const finger = chord.fingers && chord.fingers[i];
    if (o.showFingers && finger) {
      parts.push(
        `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" ` +
        `fill="var(--dot-text)" font-size="${dotR * 1.1}" font-weight="700">${finger}</text>`
      );
    }
  }

  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Аккорд ${chord.name}">${parts.join('')}</svg>`;
}
