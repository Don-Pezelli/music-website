(() => {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  const eighth = 60 / 90 / 2;
  let audio;
  let current;

  function stop() {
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

  function bindPlayback(button, score, status, notes, positionMarker) {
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
        const start = audio.currentTime + .08;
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
