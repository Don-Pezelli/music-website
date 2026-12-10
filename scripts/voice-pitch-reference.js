(() => {
  const Audio = window.AudioContext || window.webkitAudioContext;
  const svgNamespace = 'http://www.w3.org/2000/svg';
  const pitchNames = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const noteName = (midi) => pitchNames[midi % 12] + (Math.floor(midi / 12) - 1);
  const frequency = (midi) => 440 * 2 ** ((midi - 69) / 12);
  const numbers = (value) => value.split(' ').map(Number);

  let context;
  let activePlayback;

  function svgElement(tag, attributes, label) {
    const node = document.createElementNS(svgNamespace, tag);
    Object.entries(attributes).forEach(([name, value]) => node.setAttribute(name, value));
    if (label) node.textContent = label;
    return node;
  }

  function playTone(start, length, pitches) {
    const oscillator = context.createOscillator();
    const volume = context.createGain();
    oscillator.frequency.setValueAtTime(frequency(pitches[0]), start);
    pitches.slice(1).forEach((pitch, index) => {
      const offset = (index + 1) * length / (pitches.length - 1);
      oscillator.frequency.exponentialRampToValueAtTime(frequency(pitch), start + offset);
    });
    volume.gain.setValueAtTime(0.0001, start);
    volume.gain.exponentialRampToValueAtTime(0.12, start + 0.045);
    volume.gain.setValueAtTime(0.12, start + length - 0.07);
    volume.gain.exponentialRampToValueAtTime(0.0001, start + length);
    oscillator.connect(volume);
    volume.connect(context.destination);
    oscillator.addEventListener('ended', () => {
      oscillator.disconnect();
      volume.disconnect();
    }, { once: true });
    oscillator.start(start);
    oscillator.stop(start + length);
    return oscillator;
  }

  document.querySelectorAll('.voice-pitch-reference').forEach((reference) => {
    const svg = reference.querySelector('svg');
    const select = reference.querySelector('[data-pitch-root]');
    const play = reference.querySelector('[data-pitch-play]');
    const stop = reference.querySelector('[data-pitch-stop]');
    const short = reference.querySelector('[data-pitch-short]');
    const status = reference.querySelector('[data-pitch-status]');
    const notes = numbers(reference.dataset.pitchNotes);
    const durations = reference.dataset.pitchDurations ? numbers(reference.dataset.pitchDurations) : notes.map(() => 1);
    const degrees = reference.dataset.pitchDegrees ? numbers(reference.dataset.pitchDegrees) : [];
    const glide = reference.hasAttribute('data-pitch-glide');
    const startOnly = reference.hasAttribute('data-pitch-start-only');
    const total = durations.reduce((sum, duration) => sum + duration, 0);
    const low = Math.min(-1, ...notes);
    const high = Math.max(2, ...notes);
    const y = (note) => 19 + (high - note) * 55 / (high - low);
    const timelineX = (beat) => 54 + beat * 430 / total;
    const segments = [];
    let marker;

    for (let midi = 45; midi <= 69; midi += 1) {
      select.add(new Option(noteName(midi), midi, false, midi === Number(reference.dataset.pitchRootDefault || 55)));
    }

    function draw() {
      const root = Number(select.value);
      let beat = 0;
      svg.replaceChildren(
        svgElement('path', { d: 'M42 14V89H502m-5-4 5 4-5 4', class: 'voice-pitch-axis' }),
        svgElement('text', { x: 7, y: 17, class: 'voice-pitch-label' }, 'hoch'),
        svgElement('text', { x: 8, y: 87, class: 'voice-pitch-label' }, 'tief'),
        svgElement('text', { x: 471, y: 115, class: 'voice-pitch-label' }, 'Zeit')
      );
      notes.forEach((note, index) => {
        const begin = timelineX(beat);
        beat += durations[index];
        const end = timelineX(beat);
        const pointX = glide ? 54 + index * 430 / (notes.length - 1) : begin + (end - begin) / 2;
        segments[index] = { x: pointX, y: y(note), begin, end };
        if (!glide) svg.append(svgElement('line', { x1: begin + 4, x2: end - 4, y1: y(note), y2: y(note), class: 'voice-pitch-line' }));
        if (degrees.length) {
          const label = noteName(root + note);
          svg.append(svgElement('text', { x: pointX, y: 109, 'text-anchor': 'middle', class: 'voice-pitch-note' }, label));
          svg.append(svgElement('text', { x: pointX, y: y(note) - 7, 'text-anchor': 'middle', class: 'voice-pitch-degree' }, String(degrees[index])));
        }
      });
      if (glide) {
        const points = segments.map((segment) => `${segment.x},${segment.y}`).join(' ');
        svg.append(svgElement('polyline', { points, class: 'voice-pitch-line' }));
      }
      marker = svgElement('circle', { r: 5, class: 'voice-pitch-marker', visibility: 'hidden' });
      svg.append(marker);
      const chartLabel = degrees.length
        ? `Tonfolge: ${notes.map((note) => noteName(root + note)).join(', ')}`
        : `Tonhöhenverlauf ab ${noteName(root)}. ${glide ? 'Gleitende Bewegung.' : 'Ein gehaltener Ton.'}`;
      svg.setAttribute('aria-label', chartLabel);
    }

    async function start(shortVersion = false) {
      activePlayback?.finish(true);
      const oscillators = [];
      let frame;
      const request = {
        finish(cancelled) {
          cancelAnimationFrame(frame);
          if (cancelled) oscillators.forEach((oscillator) => oscillator.stop());
          marker.setAttribute('visibility', 'hidden');
          stop.disabled = true;
          if (activePlayback === request) activePlayback = null;
        }
      };
      activePlayback = request;
      stop.disabled = false;
      try {
        context ||= new Audio();
        await context.resume();
        if (activePlayback !== request) return;
        const root = Number(select.value);
        const pitches = startOnly ? [root] : notes.slice(0, shortVersion ? 3 : notes.length).map((note) => root + note);
        status.textContent = startOnly ? `Startton ${noteName(root)}.` : 'Die Referenz spielt.';
        const startTime = context.currentTime + 0.05;
        const ends = [];
        let elapsed = 0;
        if (glide && !startOnly) {
          elapsed = 2.8;
          oscillators.push(playTone(startTime, elapsed, pitches));
        } else {
          pitches.forEach((pitch, index) => {
            const length = startOnly || !degrees.length ? 1.4 : 0.55 * durations[index];
            oscillators.push(playTone(startTime + elapsed, length - 0.04, [pitch]));
            elapsed += length;
            ends.push(elapsed);
          });
        }

        function update() {
          const time = Math.max(0, context.currentTime - startTime);
          if (time >= elapsed) {
            request.finish(false);
            status.textContent = 'Referenz beendet.';
            return;
          }
          let position;
          if (glide && !startOnly) {
            const progress = time / elapsed * (segments.length - 1);
            const index = Math.floor(progress);
            const part = progress - index;
            const from = segments[index];
            const to = segments[index + 1];
            position = { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part };
          } else {
            const index = ends.findIndex((end) => time < end);
            position = segments[index];
          }
          marker.setAttribute('cx', position.x);
          marker.setAttribute('cy', position.y);
          marker.setAttribute('visibility', 'visible');
          frame = requestAnimationFrame(update);
        }
        frame = requestAnimationFrame(update);
      } catch {
        if (activePlayback !== request) return;
        request.finish(true);
        status.textContent = 'Die Tonreferenz konnte nicht abgespielt werden.';
      }
    }

    draw();
    if (!Audio) return;
    reference.querySelector('.voice-pitch-controls').hidden = false;
    select.addEventListener('change', () => {
      activePlayback?.finish(true);
      draw();
    });
    play.addEventListener('click', () => start());
    short?.addEventListener('click', () => start(true));
    stop.addEventListener('click', () => {
      activePlayback?.finish(true);
      status.textContent = 'Referenz gestoppt.';
    });
  });
})();
