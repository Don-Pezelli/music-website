(() => {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  let audio;
  let current;
  let metronome;

  function stopMetronome() {
    if (!metronome) return;
    clearTimeout(metronome.timer);
    metronome.output?.disconnect();
    metronome.toggle.setAttribute('aria-pressed', 'false');
    metronome.toggle.title = 'Metronom starten';
    metronome = null;
  }

  // BPM always counts quarters. A 6/8 pulse spans three eighth notes.
  function pulseSeconds(button, tempo) {
    return (button.dataset.meter === '6/8' ? 90 : 60) / Number(tempo.value);
  }

  function addMetronome(button, tempo, beats, status) {
    const group = document.createElement('span');
    group.className = 'tempo-controls';
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'button metronome-toggle';
    toggle.title = 'Metronom starten';
    toggle.setAttribute('aria-label', 'Metronom');
    toggle.setAttribute('aria-pressed', 'false');
    toggle.innerHTML = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="M4 21 9 3h5l5 18Z M5 17h13 M11 17 21 4 M16 7l3 2"/></svg>';
    group.append(tempo, toggle);
    button.parentElement.append(group);
    button.closest('details')?.addEventListener('toggle', event => {
      if (!event.target.open && metronome?.toggle === toggle) stopMetronome();
    });
    toggle.addEventListener('click', async () => {
      const active = metronome?.toggle === toggle;
      stop();
      if (active) return;
      const run = metronome = {toggle};
      toggle.setAttribute('aria-pressed', 'true');
      toggle.title = 'Metronom stoppen';
      if (!button.hasAttribute('data-powerchord-score-play')) status.textContent = '';
      try {
        audio ??= new AudioContext();
        await audio.resume();
        if (metronome !== run) return;
        run.output = audio.createGain();
        run.output.gain.value = .23;
        run.output.connect(audio.destination);
        let last = null, beat = 0;
        function tick() {
          if (metronome !== run) return;
          if (!toggle.isConnected) return stopMetronome();
          const now = audio.currentTime;
          const next = last === null ? now : last + pulseSeconds(button, tempo);
          if (next <= now + .08) {
            last = Math.max(now, next);
            guitarBeat(audio, last, beat++ % beats === 0, run.output);
          }
          run.timer = setTimeout(tick, 25);
        }
        tick();
      } catch {
        if (metronome !== run) return;
        stopMetronome();
        status.textContent = 'Das Metronom konnte nicht gestartet werden.';
      }
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopMetronome();
  });

  function stop() {
    stopMetronome();
    if (!current) return;
    cancelAnimationFrame(current.frame);
    current.output?.disconnect();
    current.marker.remove();
    current.button.textContent = '▶ Abspielen';
    current = null;
  }

  window.addEventListener('pagehide', stop);
  for (const button of document.querySelectorAll('[data-melody]')) {
    const song = button.closest('details');
    const scroll = song.querySelector('.score-scroll');
    const score = scroll.querySelector('.score-image-wrap');
    const toggle = song.querySelector('[data-melody-degrees]');
    const image = score.querySelector('img');
    const source = image.getAttribute('src');
    const tab = song.querySelector('[data-melody-tab]');
    const flip = document.createElement('button');
    flip.type = 'button';
    flip.className = 'button fretboard-orientation';
    flip.dataset.tabFlip = '';
    flip.textContent = 'Saitenansicht umdrehen';
    tab.after(flip);
    let flipped = false;
    const status = song.querySelector('[role="status"]');
    // MIDI pitch, length in eighth notes and SVG coordinates (x, system index).
    const notes = button.dataset.melody.split(' ').map(value => value.split(':').map(Number));
    const rows = notes[notes.length - 1][3] + 1;
    let showTab = tab.getAttribute('aria-pressed') === 'true';
    let showDegrees = false;
    let lineHeight, height;

    function fitScore() {
      if (!song.open) return;
      const controls = score.getBoundingClientRect().top - song.getBoundingClientRect().top;
      const space = Math.max(130, window.innerHeight - controls - 44);
      score.style.maxWidth = (space * 760 / height) + 'px';
    }

    function positionMarker(marker, index) {
      const [, , x, row] = notes[index];
      marker.style.top = ((row * lineHeight + 32) / height * 100) + '%';
      marker.style.height = ((showTab ? 206 : 106) / height * 100) + '%';
      marker.style.left = (x / 760 * 100) + '%';
    }

    function render() {
      lineHeight = showTab ? 226 : 145;
      height = rows * lineHeight + (showTab ? 29 : 0);
      flip.hidden = !showTab;
      const suffix = flipped ? '-saiten-gespiegelt.svg' : '.svg';
      const file = showTab ? source.replace(/-noten\.svg$/, suffix) : source;
      const url = file + (showDegrees ? '#tonstufen' : '');
      image.setAttribute('src', url);
      score.setAttribute('href', url);
      score.style.aspectRatio = '760 / ' + height;
      toggle.setAttribute('aria-pressed', String(showDegrees));
      toggle.textContent = showDegrees ? 'Tonstufen ausblenden' : 'Tonstufen einblenden';
      tab.setAttribute('aria-pressed', String(showTab));
      tab.textContent = showTab ? 'Tabulatur ausblenden' : 'Tabulatur einblenden';
      if (current?.button === button && current.index >= 0) {
        positionMarker(current.marker, current.index);
      }
      fitScore();
    }

    toggle.addEventListener('click', () => {
      showDegrees = !showDegrees;
      render();
    });
    tab.addEventListener('click', () => {
      showTab = !showTab;
      render();
    });
    window.addEventListener('resize', fitScore);
    song.addEventListener('toggle', () => {
      if (song.open) {
        fitScore();
        song.scrollIntoView({block: 'nearest'});
      } else if (current?.button === button) stop();
    });
    bindCourseOrientation(flip, value => {
      flipped = value;
      render();
    });

    bindPlayback(button, score, status, notes, positionMarker);
  }

  for (const exercise of document.querySelectorAll('.melody-step-score')) {
    const button = exercise.querySelector('[data-step-play]');
    const staff = exercise.querySelector('.step-staff');
    const notes = JSON.parse(button.dataset.events);
    const tonic = Number(button.dataset.tonic);
    const high = notes.some(([pitches]) => Math.max(...pitches) >= 67);
    addDegreeToggle(button, staff, notes.map(([pitches, , x]) => {
      const distance = pitches[0] - tonic;
      const degree = distance && distance % 12 === 0 ? 8 :
        [0, 2, 4, 5, 7, 9, 11].indexOf(distance % 12) + 1;
      return [degree, x];
    }), high ? '15%' : '23%');
    const viewport = exercise.querySelector('.score-image-wrap');
    bindPlayback(button, staff, exercise.querySelector('[role="status"]'), notes, (marker, index) => {
      const offset = notes[index][2] / 760;
      marker.style.left = (offset * 100) + '%';
      const x = staff.offsetWidth * offset;
      if (x < viewport.scrollLeft + 14 || x > viewport.scrollLeft + viewport.clientWidth - 14) {
        viewport.scrollLeft = Math.max(0, x - viewport.clientWidth / 2);
      }
    });
  }

  const chords = document.querySelector('[data-powerchord-score-player]');
  if (chords) {
    const play = chords.querySelector('[data-powerchord-score-play]');
    addTempoControls(play, chords.querySelector('[data-powerchord-score-status]'), 4);
    play.addEventListener('click', stop, true);
    // Place each degree beside the printed chord symbol.
    addDegreeToggle(chords.querySelector('[data-powerchord-score-play]'),
      chords.querySelector('.score-image-wrap'),
      [100, 185, 270, 355, 465, 550, 635].map((x, i) => [i + 1, x + 24]), '16.5%');
  }

  function addDegreeToggle(play, staff, positions, top) {
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'button';
    toggle.dataset.stepDegrees = '';
    toggle.textContent = 'Tonstufen';
    toggle.setAttribute('aria-pressed', 'false');
    play.before(toggle);
    const row = document.createElement('span');
    row.hidden = true;
    row.style.setProperty('--degree-top', top);
    for (const [degree, x] of positions) {
      const label = document.createElement('span');
      label.className = 'step-degree';
      label.style.left = (x / 760 * 100) + '%';
      label.textContent = degree;
      row.append(label);
    }
    staff.append(row);
    toggle.addEventListener('click', () => {
      row.hidden = !row.hidden;
      toggle.setAttribute('aria-pressed', String(!row.hidden));
    });
  }

  for (const button of document.querySelectorAll('[data-scale-play]')) {
    const pitches = {C: 48, D: 50, E: 52, F: 53, G: 55, A: 57, B: 59};
    const cells = [];
    let cell = button.parentElement.nextElementSibling;
    while (cell?.matches('span')) {
      if (!cell.classList.contains('gap')) cells.push(cell);
      cell = cell.nextElementSibling;
    }
    const notes = cells.map(cell => [pitches[cell.textContent], 2]);
    bindPlayback(button, button.closest('.scale-comparison'), document.querySelector('[data-scale-status]'),
      notes, (marker, index) => cells[index].append(marker));
  }

  function addTempoControls(button, status, beats, notes = []) {
    const [start, goal] = button.dataset.tempo.split(' ').map(Number);
    const guide = document.createElement('div');
    guide.className = 'tempo-guide';
    const range = document.createElement('span');
    range.className = 'tempo-range';
    range.textContent = 'Start ' + start + ' BPM · Ziel ' + goal + ' BPM';
    guide.append(range, ' · Nach 3 sicheren Durchgängen um 5 BPM erhöhen.');
    const song = button.hasAttribute('data-melody');
    const tip = document.createElement('span');
    tip.className = 'tempo-tip';
    if (button.hasAttribute('data-free-practice')) {
      guide.textContent = 'Übe zunächst ohne Metronom. Höre dir die Tonfolge bei Bedarf an.';
    } else if (button.dataset.meter === '6/8') {
      tip.textContent = '6/8-Takt · Zähle „1 2 3, 4 5 6“. Der Klick kommt auf 1 und 4. Die BPM-Zahl bezieht sich auf Viertel.';
    } else if (button.dataset.pickup) {
      tip.textContent = 'Auftakt · Zähle „1, 2“ und spiele das erste G auf 3. Zähle die Achtel mit „und“.';
    } else if (song) {
      const lengths = notes.map(note => note[1]);
      if (lengths.includes(3)) tip.textContent = 'Halte die punktierte Viertel drei Achtel lang. Zähle die Achtel mit „und“.';
      else if (lengths.includes(1)) tip.textContent = 'Spiele zwei Achtel pro Schlag. Übe schnelle Stellen erst einzeln.';
      else if (lengths.includes(6)) tip.textContent = 'Halte die punktierte Halbe drei Schläge lang.';
      else tip.textContent = 'Eine Viertel dauert einen Schlag, eine Halbe zwei.' + (lengths.includes(8) ? ' Eine Ganze dauert vier.' : '');
    } else if (notes.some(note => note[1] > 2)) {
      tip.textContent = notes.at(-1)[1] === 8 ? 'Halte den letzten Ton vier Schläge lang.' :
        notes.filter(note => note[1] === 4).length > 1 ? 'Halte jede halbe Note zwei Schläge lang.' : 'Halte den letzten Ton zwei Schläge lang.';
    }
    if (tip.textContent) guide.append(tip);
    const figure = button.closest('figure');
    if (song) button.closest('.song-tools').before(guide);
    else figure.before(guide);

    const tempo = document.createElement('select');
    tempo.className = 'melody-tempo';
    tempo.setAttribute('aria-label', 'Tempo in Viertelnoten pro Minute');
    for (let bpm = 30; bpm <= 180; bpm += 5) {
      tempo.add(new Option(bpm + ' BPM', bpm, bpm === start, bpm === start));
    }
    if (button.dataset.meter === '6/8') {
      const rate = document.createElement('span');
      const updateRate = () => {
        const clicks = (60 / pulseSeconds(button, tempo)).toLocaleString('de-DE', {maximumFractionDigits: 1});
        rate.textContent = ' Du hörst ' + clicks + ' Klicks pro Minute.';
      };
      tip.append(rate);
      updateRate();
      tempo.addEventListener('change', updateRate);
    }
    addMetronome(button, tempo, beats, status);
    tempo.addEventListener('change', () => {
      if (current?.button === button) stop();
    });
    return tempo;
  }

  function bindPlayback(button, score, status, notes, positionMarker) {
    const meter = button.dataset.meter || '4/4';
    const beats = meter === '6/8' ? 2 : Number(meter[0]);
    const tempo = button.hasAttribute('data-scale-play') ? {value: 60} :
      addTempoControls(button, status, beats, notes);

    button.addEventListener('click', async () => {
      const wasPlaying = current?.button === button;
      stop();
      if (wasPlaying) return;
      const marker = document.createElement('span');
      marker.className = 'playing-note';
      const run = { button, marker };
      current = run;
      status.textContent = '';
      button.textContent = '■ Stopp';
      try {
        audio ??= new AudioContext();
        await audio.resume();
        if (current !== run) return;
        const output = run.output = audio.createGain();
        output.gain.value = .23;
        output.connect(audio.destination);
        const eighth = 30 / Number(tempo.value);
        const countBeats = beats - Number(button.dataset.pickup || 0);
        const count = guitarCountIn(audio, output, countBeats, pulseSeconds(button, tempo));
        const start = count.end;
        let lastBeat = 0;
        let time = start;
        const ends = notes.map(([pitch, length]) => {
          const duration = length * eighth;
          const pitches = Array.isArray(pitch) ? pitch : [pitch];
          for (const tone of pitches) pluckGuitarString(audio, tone, time, output, duration);
          time += duration;
          return time;
        });

        let index = -1;
        function update() {
          if (!button.isConnected) return stop();
          const now = audio.currentTime;
          if (now >= time) return stop();
          if (now < start) {
            const beat = count.beat();
            if (beat !== lastBeat) {
              button.textContent = '■ ' + beat + ' / ' + countBeats;
              lastBeat = beat;
            }
            run.frame = requestAnimationFrame(update);
            return;
          }
          if (index === -1) button.textContent = '■ Stopp';
          const next = ends.findIndex(end => now < end);
          if (now >= start && next !== index) {
            index = next;
            run.index = index;
            positionMarker(marker, index);
            if (!marker.parentNode) score.append(marker);
          }
          run.frame = requestAnimationFrame(update);
        }
        update();
      } catch {
        if (current !== run) return;
        stop();
        status.textContent = 'Die Wiedergabe konnte nicht gestartet werden.';
      }
    });
  }
})();
