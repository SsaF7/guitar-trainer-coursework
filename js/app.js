(function () {
  'use strict';

  const STORE_KEY = 'guitar-trainer-v1';

  const state = {
    progText: 'Am Dm E Am',
    progression: [],
    patternId: 'shesterka',
    bpm: 90,
    defaultBars: 2,
    display: 'diagram',
    showFingers: true,
    strumSound: false,
    countIn: false,
    playing: false,
  };

  let uiMode = 'practice'; // 'practice' | 'trainer'

  // Позиция воспроизведения в момент ПЛАНИРОВАНИЯ — забегает вперёд реального звука.
  const head = { step: 0, chordIdx: 0, barsOnChord: 0, countInLeft: 0 };
  // То, что сейчас реально слышно и нарисовано.
  const view = { step: -1, chordIdx: -1, countIn: false };

  const queue = [];

  const el = {};
  ['chordCurrent', 'chordNext', 'countdown', 'patternName', 'patternHint', 'patternGrid',
   'progStrip', 'playBtn', 'playIcon', 'playTxt', 'bpmVal', 'bpmSlider', 'bpmUp', 'bpmDown',
   'patternSelect', 'barsInput', 'setupBtn', 'setupRow', 'progInput', 'progError', 'presetSelect',
   'optStrum', 'optCountIn', 'optFingers', 'displayToggle', 'picker', 'pickerBtn', 'pickerClose',
   'pickerSearch', 'pickerBody',
   'modeToggle', 'practiceStage', 'trainerStage', 'practiceTransport', 'trainerTransport',
   'trainerCardA', 'trainerCardB', 'trainerCount', 'trainerTimer', 'trainerRate', 'trainerTap',
   'trainerResult', 'trainerStartBtn', 'trainerStartIcon', 'trainerStartTxt', 'trainerDuration',
   'trainerChordASelect', 'trainerChordBSelect', 'trainerRandomBtn', 'trainerBest',
  ].forEach(id => { el[id] = document.getElementById(id); });

  const sched = new Scheduler(onStep);
  sched.onResync = () => { queue.length = 0; };

  const pattern = () => PATTERN_INDEX[state.patternId] || PATTERNS[0];
  const chordAt = i => state.progression[i] || null;

  // ---------- планирование ----------

  function onStep(time) {
    const p = pattern();
    const steps = p.steps;
    const stepsPerBeat = steps.length / p.beats;
    const stepDur = (60 / state.bpm) * p.beats / steps.length;
    const inCountIn = head.countInLeft > 0;

    if (head.step % stepsPerBeat === 0) {
      const first = head.step === 0;
      sched.click(time, { freq: first ? 1500 : 950, gain: first ? 0.5 : 0.28, decay: first ? 0.06 : 0.04 });
    }

    if (state.strumSound && !inCountIn) {
      const sym = steps[head.step];
      if (sym === 'D') sched.click(time, { freq: 320, type: 'triangle', gain: 0.3, decay: 0.1 });
      else if (sym === 'U') sched.click(time, { freq: 470, type: 'triangle', gain: 0.18, decay: 0.07 });
      else if (sym === 'X') sched.noise(time, { gain: 0.25, decay: 0.04 });
      else if (sym === 'B') sched.click(time, { freq: 170, type: 'triangle', gain: 0.32, decay: 0.13 });
      else if (sym !== '-') sched.click(time, { freq: 380 + Number(sym) * 130, type: 'triangle', gain: 0.2, decay: 0.09 });
    }

    // Пока вкладка скрыта, requestAnimationFrame не вызывается и очередь не разбирается.
    if (queue.length > 256) queue.shift();
    queue.push({
      time,
      step: head.step,
      chordIdx: head.chordIdx,
      barsOnChord: head.barsOnChord,
      countIn: inCountIn,
      countInLeft: head.countInLeft,
    });

    head.step++;
    if (head.step >= steps.length) {
      head.step = 0;
      if (inCountIn) {
        head.countInLeft--;
      } else {
        head.barsOnChord++;
        const cur = chordAt(head.chordIdx);
        if (!cur || head.barsOnChord >= cur.bars) {
          head.barsOnChord = 0;
          head.chordIdx = (head.chordIdx + 1) % Math.max(1, state.progression.length);
        }
      }
    }

    return stepDur;
  }

  // ---------- отрисовка по часам звука ----------

  function frame() {
    if (state.playing && sched.ctx) {
      const now = sched.now;
      let ev = null;
      while (queue.length && queue[0].time <= now) ev = queue.shift();
      if (ev) applyEvent(ev);
    }
    if (trainer.phase === 'running') {
      const remainMs = Math.max(0, trainer.endTime - performance.now());
      const secs = Math.ceil(remainMs / 1000);
      if (el.trainerTimer.textContent !== String(secs)) el.trainerTimer.textContent = String(secs);
      const elapsed = trainer.duration - remainMs / 1000;
      if (elapsed > 0.5) el.trainerRate.textContent = (trainer.count / elapsed * 60).toFixed(1) + ' смен/мин';
      if (remainMs <= 0) trainerFinish();
    }
    requestAnimationFrame(frame);
  }

  function applyEvent(ev) {
    if (ev.step !== view.step) {
      highlightStep(ev.step);
      view.step = ev.step;
    }
    if (ev.chordIdx !== view.chordIdx || ev.countIn !== view.countIn) {
      view.chordIdx = ev.chordIdx;
      view.countIn = ev.countIn;
      renderChords(ev.chordIdx);
      renderStrip(ev.chordIdx);
    }
    updateCountdown(ev);
  }

  function updateCountdown(ev) {
    const p = pattern();
    if (ev.countIn) {
      el.countdown.textContent = 'Отсчёт: ' + ev.countInLeft;
      el.countdown.classList.add('soon');
      return;
    }
    const cur = chordAt(ev.chordIdx);
    if (!cur) { el.countdown.textContent = '—'; return; }
    const stepsPerBeat = p.steps.length / p.beats;
    const total = cur.bars * p.steps.length;
    const left = total - (ev.barsOnChord * p.steps.length + ev.step);
    const beats = Math.ceil(left / stepsPerBeat);
    el.countdown.textContent = 'Смена через ' + beats;
    el.countdown.classList.toggle('soon', beats <= 2);
  }

  function highlightStep(step) {
    const cells = el.patternGrid.children;
    for (let i = 0; i < cells.length; i++) cells[i].classList.toggle('on', i === step);
  }

  // ---------- аккорды ----------

  function chordMarkup(item, big) {
    if (!item) return '<div class="missing">—</div>';
    const title = '<div class="title">' + escapeHtml(item.name) + '</div>';
    if (!item.chord) {
      return title + '<div class="missing">нет в библиотеке</div>';
    }
    if (state.display === 'name') return title;
    const svg = renderChordDiagram(item.chord, { showFingers: state.showFingers });
    return title + '<div class="diagram' + (big ? '' : ' small') + '">' + svg + '</div>';
  }

  function renderChords(idx) {
    const nextIdx = state.progression.length ? (idx + 1) % state.progression.length : 0;
    el.chordCurrent.className = 'chord-current' + (state.display === 'name' ? ' name-only' : '');
    el.chordCurrent.innerHTML = chordMarkup(chordAt(idx), true);
    el.chordNext.innerHTML = chordMarkup(chordAt(nextIdx), false);
  }

  function renderStrip(activeIdx) {
    el.progStrip.innerHTML = '';
    state.progression.forEach((item, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip' + (i === activeIdx ? ' on' : '') + (item.chord ? '' : ' bad');
      b.innerHTML = escapeHtml(item.name) + (item.bars > 1 ? '<span class="bars">×' + item.bars + '</span>' : '');
      b.title = 'Перейти к этому аккорду';
      b.addEventListener('click', () => jumpTo(i));
      el.progStrip.appendChild(b);
    });
  }

  function jumpTo(i) {
    head.chordIdx = i;
    head.barsOnChord = 0;
    head.step = 0;
    queue.length = 0;
    view.chordIdx = i;
    renderChords(i);
    renderStrip(i);
  }

  // ---------- бой ----------

  const GLYPH = { D: '↓', U: '↑', X: '✕', B: 'Б', '-': '·' };
  const BEAT_MARK = ['1', '2', '3', '4', '5', '6', '7', '8'];

  function renderPattern() {
    const p = pattern();
    el.patternName.textContent = p.name;
    el.patternHint.textContent = p.hint || '';
    el.patternGrid.style.gridTemplateColumns = 'repeat(' + p.steps.length + ', 1fr)';
    el.patternGrid.innerHTML = '';

    const stepsPerBeat = p.steps.length / p.beats;
    p.steps.forEach((sym, i) => {
      const isDownbeat = i % stepsPerBeat === 0;
      const cell = document.createElement('div');
      cell.className = 'pstep' + (isDownbeat ? ' downbeat' : '') +
        (sym === '-' ? ' rest' : '') + (sym === 'X' ? ' mute' : '');
      // На паузе показываем бледную стрелку: рука качается всегда, просто не задевает струны.
      const glyph = sym === '-'
        ? (p.kind === 'strum' ? (i % 2 === 0 ? '↓' : '↑') : '·')
        : (GLYPH[sym] !== undefined ? GLYPH[sym] : sym);
      let beatLabel;
      if (stepsPerBeat === 1) beatLabel = BEAT_MARK[i];
      else if (isDownbeat) beatLabel = BEAT_MARK[i / stepsPerBeat];
      else beatLabel = stepsPerBeat === 2 ? 'и' : '·';
      cell.innerHTML = '<div class="glyph">' + glyph + '</div><div class="beat">' + beatLabel + '</div>';
      el.patternGrid.appendChild(cell);
    });
    view.step = -1;
  }

  // ---------- прогрессия ----------

  function applyProgression(text) {
    state.progText = text;
    state.progression = parseProgression(text, state.defaultBars);
    const bad = state.progression.filter(i => !i.chord).map(i => i.name);
    el.progError.hidden = bad.length === 0;
    el.progError.textContent = bad.length ? 'Не нашёл в библиотеке: ' + bad.join(', ') : '';

    if (head.chordIdx >= state.progression.length) {
      head.chordIdx = 0;
      head.barsOnChord = 0;
    }
    const idx = state.playing ? head.chordIdx : 0;
    view.chordIdx = idx;
    renderChords(idx);
    renderStrip(idx);
    save();
  }

  // ---------- транспорт ----------

  function togglePlay() {
    if (state.playing) stop(); else start();
  }

  function start() {
    if (!state.progression.length) {
      el.progError.hidden = false;
      el.progError.textContent = 'Добавь хотя бы один аккорд.';
      return;
    }
    head.step = 0;
    head.barsOnChord = 0;
    head.countInLeft = state.countIn ? 1 : 0;
    queue.length = 0;
    view.step = -1;
    view.countIn = state.countIn;
    state.playing = true;
    el.playBtn.classList.add('playing');
    el.playIcon.textContent = '■';
    el.playTxt.textContent = 'Стоп';
    sched.start();
  }

  function stop() {
    state.playing = false;
    sched.stop();
    queue.length = 0;
    el.playBtn.classList.remove('playing');
    el.playIcon.textContent = '▶';
    el.playTxt.textContent = 'Старт';
    el.countdown.textContent = '—';
    el.countdown.classList.remove('soon');
    highlightStep(-1);
    view.step = -1;
  }

  function restartIfPlaying() {
    if (state.playing) { stop(); start(); }
  }

  function setBpm(v) {
    state.bpm = Math.max(40, Math.min(220, Math.round(v)));
    el.bpmVal.textContent = state.bpm;
    el.bpmSlider.value = state.bpm;
    save();
  }

  // ---------- выбор аккорда ----------

  function buildPicker(filter) {
    const q = (filter || '').trim().toLowerCase();
    el.pickerBody.innerHTML = '';
    Object.keys(CHORD_GROUPS).forEach(group => {
      const list = CHORD_GROUPS[group].filter(c => !q || c.name.toLowerCase().includes(q));
      if (!list.length) return;
      const wrap = document.createElement('div');
      wrap.className = 'pick-group';
      const h = document.createElement('h3');
      h.textContent = group;
      const row = document.createElement('div');
      row.className = 'pick-list';
      list.forEach(c => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = c.name;
        b.addEventListener('click', () => {
          el.progInput.value = (el.progInput.value.trim() + ' ' + c.name).trim();
          applyProgression(el.progInput.value);
        });
        row.appendChild(b);
      });
      wrap.append(h, row);
      el.pickerBody.appendChild(wrap);
    });
  }

  // ---------- тренажёр переходов ----------

  const TRAINER_BEST_PREFIX = 'guitar-trainer-best:';

  const trainer = {
    phase: 'idle', // idle | countin | running | done
    chordA: null,
    chordB: null,
    target: 'A',
    count: 0,
    duration: 60,
    endTime: 0,
    countInTimer: null,
  };

  function setMode(mode) {
    uiMode = mode;
    Array.from(el.modeToggle.children).forEach(b => b.classList.toggle('on', b.dataset.mode === mode));
    if (mode === 'trainer') {
      if (state.playing) stop();
      el.practiceStage.hidden = true;
      el.practiceTransport.hidden = true;
      el.trainerStage.hidden = false;
      el.trainerTransport.hidden = false;
      renderTrainerCards();
    } else {
      if (trainer.phase === 'countin' || trainer.phase === 'running') trainerAbort();
      el.trainerStage.hidden = true;
      el.trainerTransport.hidden = true;
      el.practiceStage.hidden = false;
      el.practiceTransport.hidden = false;
    }
  }

  function trainerPairKey() {
    if (!trainer.chordA || !trainer.chordB) return null;
    return [trainer.chordA.name, trainer.chordB.name].sort().join('-');
  }

  function trainerBestKey() {
    const pk = trainerPairKey();
    return pk ? TRAINER_BEST_PREFIX + pk + ':' + trainer.duration : null;
  }

  function trainerLoadBest() {
    const key = trainerBestKey();
    if (!key) return 0;
    try { return +localStorage.getItem(key) || 0; } catch (e) { return 0; }
  }

  function trainerSaveBestIfRecord() {
    const key = trainerBestKey();
    if (!key) return false;
    if (trainer.count > trainerLoadBest()) {
      try { localStorage.setItem(key, String(trainer.count)); } catch (e) { /* приватный режим — не сохраняем */ }
      return true;
    }
    return false;
  }

  function trainerUpdateBestLabel() {
    const best = trainerLoadBest();
    el.trainerBest.textContent = best ? best + ' смен' : '—';
  }

  function populateTrainerSelects() {
    [el.trainerChordASelect, el.trainerChordBSelect].forEach(sel => {
      Object.keys(CHORD_GROUPS).forEach(group => {
        const og = document.createElement('optgroup');
        og.label = group;
        CHORD_GROUPS[group].forEach(c => {
          const o = document.createElement('option');
          o.value = c.name;
          o.textContent = c.name;
          og.appendChild(o);
        });
        sel.appendChild(og);
      });
    });
  }

  function pickRandomPair() {
    const a = CHORDS[Math.floor(Math.random() * CHORDS.length)];
    let b = a;
    let guard = 0;
    while (b.name === a.name && guard++ < 20) {
      b = CHORDS[Math.floor(Math.random() * CHORDS.length)];
    }
    el.trainerChordASelect.value = a.name;
    el.trainerChordBSelect.value = b.name;
    trainerSetPair();
  }

  function trainerSetPair() {
    const a = findChord(el.trainerChordASelect.value);
    let b = findChord(el.trainerChordBSelect.value);
    if (a && b && a.name === b.name) {
      // не даём выбрать дважды один и тот же аккорд — сдвигаем B на следующий по списку
      const idx = CHORDS.findIndex(c => c.name === b.name);
      b = CHORDS[(idx + 1) % CHORDS.length];
      el.trainerChordBSelect.value = b.name;
    }
    trainer.chordA = a;
    trainer.chordB = b;
    trainerResetVisual();
  }

  function renderTrainerCards() {
    if (!trainer.chordA || !trainer.chordB) return;
    const nameOnly = state.display === 'name';
    el.trainerCardA.className = 'trainer-card' + (nameOnly ? ' name-only' : '');
    el.trainerCardB.className = 'trainer-card' + (nameOnly ? ' name-only' : '');
    el.trainerCardA.innerHTML = chordMarkup({ name: trainer.chordA.name, chord: trainer.chordA }, true);
    el.trainerCardB.innerHTML = chordMarkup({ name: trainer.chordB.name, chord: trainer.chordB }, true);
    if (trainer.phase === 'running') {
      el.trainerCardA.classList.toggle('target', trainer.target === 'A');
      el.trainerCardB.classList.toggle('target', trainer.target === 'B');
      el.trainerCardA.classList.toggle('dim', trainer.target !== 'A');
      el.trainerCardB.classList.toggle('dim', trainer.target !== 'B');
    }
  }

  function trainerSetControlsDisabled(disabled) {
    [el.trainerChordASelect, el.trainerChordBSelect, el.trainerRandomBtn, el.trainerDuration]
      .forEach(x => { x.disabled = disabled; });
  }

  function trainerResetVisual() {
    trainer.phase = 'idle';
    trainer.count = 0;
    trainer.target = 'A';
    el.trainerCount.textContent = '0';
    el.trainerTimer.textContent = String(trainer.duration);
    el.trainerRate.textContent = '';
    el.trainerResult.hidden = true;
    el.trainerTap.disabled = true;
    el.trainerStartTxt.textContent = 'Старт';
    trainerSetControlsDisabled(false);
    renderTrainerCards();
    trainerUpdateBestLabel();
  }

  function trainerAbort() {
    if (trainer.countInTimer) { clearTimeout(trainer.countInTimer); trainer.countInTimer = null; }
    trainerResetVisual();
  }

  function trainerStartCountIn() {
    if (!trainer.chordA || !trainer.chordB) return;
    sched.ensureContext();
    trainer.phase = 'countin';
    trainer.count = 0;
    el.trainerCount.textContent = '0';
    el.trainerRate.textContent = '';
    el.trainerResult.hidden = true;
    el.trainerTap.disabled = true;
    el.trainerStartTxt.textContent = 'Стоп';
    trainerSetControlsDisabled(true);
    renderTrainerCards();

    let left = 3;
    el.trainerTimer.textContent = String(left);
    sched.click(sched.now, { freq: 1200, gain: 0.4, decay: 0.05 });

    trainer.countInTimer = setTimeout(function tick() {
      left--;
      if (left <= 0) { trainerStartRun(); return; }
      el.trainerTimer.textContent = String(left);
      sched.click(sched.now, { freq: 1200, gain: 0.4, decay: 0.05 });
      trainer.countInTimer = setTimeout(tick, 700);
    }, 700);
  }

  function trainerStartRun() {
    trainer.countInTimer = null;
    trainer.phase = 'running';
    trainer.count = 0;
    trainer.target = 'A';
    trainer.endTime = performance.now() + trainer.duration * 1000;
    el.trainerCount.textContent = '0';
    el.trainerRate.textContent = '';
    el.trainerTap.disabled = false;
    sched.click(sched.now, { freq: 1600, gain: 0.45, decay: 0.08 });
    renderTrainerCards();
  }

  function trainerTap() {
    if (trainer.phase !== 'running') return;
    trainer.count++;
    trainer.target = trainer.target === 'A' ? 'B' : 'A';
    el.trainerCount.textContent = String(trainer.count);
    sched.click(sched.now, { freq: 700, gain: 0.22, decay: 0.03 });
    renderTrainerCards();
  }

  function trainerFinish() {
    trainer.phase = 'done';
    el.trainerTap.disabled = true;
    sched.click(sched.now, { freq: 500, gain: 0.4, decay: 0.12 });
    sched.click(sched.now + 0.14, { freq: 380, gain: 0.4, decay: 0.16 });

    const rate = trainer.count / trainer.duration * 60;
    const isRecord = trainer.count > 0 && trainerSaveBestIfRecord();
    trainerUpdateBestLabel();

    el.trainerResult.innerHTML =
      '<div class="big">' + trainer.count + ' смен</div>' +
      '<div class="sub">' + rate.toFixed(1) + ' смен/мин · ' + trainer.duration + ' сек</div>' +
      (isRecord ? '<div class="record">Новый рекорд!</div>' : '');
    el.trainerResult.hidden = false;

    el.trainerStartTxt.textContent = 'Ещё раз';
    trainerSetControlsDisabled(false);
    renderTrainerCards();
  }

  function trainerToggleStart() {
    if (trainer.phase === 'idle' || trainer.phase === 'done') trainerStartCountIn();
    else trainerAbort();
  }

  // ---------- сохранение ----------

  function save() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({
        progText: state.progText, patternId: state.patternId, bpm: state.bpm,
        defaultBars: state.defaultBars, display: state.display, showFingers: state.showFingers,
        strumSound: state.strumSound, countIn: state.countIn,
      }));
    } catch (e) { /* приватный режим — просто не сохраняем */ }
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) Object.assign(state, JSON.parse(raw));
    } catch (e) { /* игнорируем битые данные */ }
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // ---------- запуск ----------

  function init() {
    load();

    PATTERNS.forEach(p => {
      const o = document.createElement('option');
      o.value = p.id;
      o.textContent = p.name;
      el.patternSelect.appendChild(o);
    });
    el.patternSelect.value = pattern().id;

    const ph = document.createElement('option');
    ph.value = '';
    ph.textContent = '— выбрать —';
    el.presetSelect.appendChild(ph);
    PROGRESSIONS.forEach((p, i) => {
      const o = document.createElement('option');
      o.value = String(i);
      o.textContent = p.name;
      el.presetSelect.appendChild(o);
    });

    el.bpmSlider.value = state.bpm;
    el.bpmVal.textContent = state.bpm;
    el.barsInput.value = state.defaultBars;
    el.progInput.value = state.progText;
    el.optStrum.checked = state.strumSound;
    el.optCountIn.checked = state.countIn;
    el.optFingers.checked = state.showFingers;
    Array.from(el.displayToggle.children).forEach(b =>
      b.classList.toggle('on', b.dataset.display === state.display));

    populateTrainerSelects();
    trainer.duration = +el.trainerDuration.value || 60;
    pickRandomPair();

    el.modeToggle.addEventListener('click', e => {
      const btn = e.target.closest('button');
      if (!btn) return;
      setMode(btn.dataset.mode);
    });

    el.trainerStartBtn.addEventListener('click', trainerToggleStart);
    el.trainerTap.addEventListener('click', trainerTap);
    el.trainerRandomBtn.addEventListener('click', pickRandomPair);
    el.trainerChordASelect.addEventListener('change', trainerSetPair);
    el.trainerChordBSelect.addEventListener('change', trainerSetPair);
    el.trainerDuration.addEventListener('change', e => {
      trainer.duration = +e.target.value || 60;
      trainerResetVisual();
    });

    el.playBtn.addEventListener('click', togglePlay);
    el.bpmSlider.addEventListener('input', e => setBpm(+e.target.value));
    el.bpmUp.addEventListener('click', () => setBpm(state.bpm + 1));
    el.bpmDown.addEventListener('click', () => setBpm(state.bpm - 1));

    el.patternSelect.addEventListener('change', e => {
      state.patternId = e.target.value;
      renderPattern();
      save();
      restartIfPlaying();
    });

    el.barsInput.addEventListener('change', e => {
      state.defaultBars = Math.max(1, Math.min(16, +e.target.value || 1));
      e.target.value = state.defaultBars;
      applyProgression(el.progInput.value);
    });

    el.progInput.addEventListener('input', e => applyProgression(e.target.value));

    el.presetSelect.addEventListener('change', e => {
      const p = PROGRESSIONS[+e.target.value];
      if (!p) return;
      el.progInput.value = p.chords;
      applyProgression(p.chords);
      e.target.value = '';
    });

    el.displayToggle.addEventListener('click', e => {
      const btn = e.target.closest('button');
      if (!btn) return;
      state.display = btn.dataset.display;
      Array.from(el.displayToggle.children).forEach(b =>
        b.classList.toggle('on', b === btn));
      renderChords(view.chordIdx < 0 ? 0 : view.chordIdx);
      renderTrainerCards();
      save();
    });

    el.setupBtn.addEventListener('click', () => {
      const open = el.setupRow.hidden;
      el.setupRow.hidden = !open;
      el.setupBtn.setAttribute('aria-expanded', String(open));
      el.setupBtn.textContent = open ? 'Настройка ▴' : 'Настройка ▾';
    });

    el.optStrum.addEventListener('change', e => { state.strumSound = e.target.checked; save(); });
    el.optCountIn.addEventListener('change', e => { state.countIn = e.target.checked; save(); });
    el.optFingers.addEventListener('change', e => {
      state.showFingers = e.target.checked;
      renderChords(view.chordIdx < 0 ? 0 : view.chordIdx);
      renderTrainerCards();
      save();
    });

    el.pickerBtn.addEventListener('click', () => {
      el.picker.hidden = false;
      buildPicker('');
      el.pickerSearch.value = '';
      el.pickerSearch.focus();
    });
    el.pickerClose.addEventListener('click', () => { el.picker.hidden = true; });
    el.picker.addEventListener('click', e => { if (e.target === el.picker) el.picker.hidden = true; });
    el.pickerSearch.addEventListener('input', e => buildPicker(e.target.value));

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !el.picker.hidden) { el.picker.hidden = true; return; }
      const typing = /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName);
      if (typing) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (e.repeat) return;
        if (uiMode === 'trainer') trainerTap();
        else togglePlay();
      } else if (uiMode === 'practice' && e.key === 'ArrowUp') {
        e.preventDefault(); setBpm(state.bpm + (e.shiftKey ? 5 : 1));
      } else if (uiMode === 'practice' && e.key === 'ArrowDown') {
        e.preventDefault(); setBpm(state.bpm - (e.shiftKey ? 5 : 1));
      }
    });

    renderPattern();
    applyProgression(state.progText);
    requestAnimationFrame(frame);
  }

  init();
})();
