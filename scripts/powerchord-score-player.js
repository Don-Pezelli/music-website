function pluckGuitarString(audio, pitch, time, output, duration = .84) {
  const frequency = 440 * 2 ** ((pitch - 69) / 12);
  const delay = Math.round(audio.sampleRate / frequency - .5);
  const string = Float32Array.from({length: delay}, () => Math.random() * 2 - 1);
  const buffer = audio.createBuffer(1, Math.round(audio.sampleRate * duration), audio.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let index = 0; index < samples.length; index++) {
    const position = index % delay;
    const sample = string[position];
    string[position] = .497 * (sample + string[(position + 1) % delay]);
    samples[index] = sample * Math.min(1, (samples.length - index) / (audio.sampleRate * .08));
  }

  const source = audio.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = frequency * (delay + .5) / audio.sampleRate;
  const body = audio.createBiquadFilter();
  body.type = 'peaking';
  body.frequency.value = 230;
  body.Q.value = 1.1;
  body.gain.value = 4;
  source.connect(body).connect(output);
  source.start(time);
}

function guitarBeat(audio, time, accent, output) {
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.frequency.value = accent ? 1320 : 940;
  gain.gain.setValueAtTime(accent ? .24 : .15, time);
  gain.gain.exponentialRampToValueAtTime(.001, time + .035);
  oscillator.connect(gain).connect(output);
  oscillator.start(time);
  oscillator.stop(time + .04);
}

function guitarCountIn(audio, output, beats, beatSeconds) {
  const start = audio.currentTime + .08;
  for (let i = 0; i < beats; i++) {
    guitarBeat(audio, start + i * beatSeconds, i === 0, output);
  }
  return {
    end: start + beats * beatSeconds,
    beat: () => Math.floor((audio.currentTime - start) / beatSeconds) + 1
  };
}

(() => {
  const player = document.querySelector('[data-powerchord-score-player]');
  if (!player) return;

  const button = player.querySelector('[data-powerchord-score-play]');
  const status = player.querySelector('[data-powerchord-score-status]');
  const overlay = player.querySelector('.powerchord-score-highlight');
  const image = player.querySelector('img');
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  const countIn = 4;
  const score = [
    {label: 'C5', x: 100, pitches: [48, 55], staff: [140, 120], tab: [290, 275]},
    {label: 'D5', x: 185, pitches: [50, 57], staff: [135, 115], tab: [290, 275]},
    {label: 'E5', x: 270, pitches: [52, 59], staff: [130, 110], tab: [275, 260]},
    {label: 'F5', x: 355, pitches: [53, 60], staff: [125, 105], tab: [275, 260]},
    {label: 'G5', x: 465, pitches: [55, 62], staff: [120, 100], tab: [275, 260]},
    {label: 'A5', x: 550, pitches: [57, 64], staff: [115, 95], tab: [260, 245]},
    {label: 'B–F', x: 635, pitches: [59, 65], staff: [110, 90], tab: [260, 245]},
    {label: 'Viertelpause'}
  ];
  let audio;
  let playback;

  function highlight(chord, mirrored) {
    overlay.replaceChildren();
    if (!chord?.pitches) return;
    const tabRows = chord.tab.map(y => mirrored ? 505 - y : y);
    for (const [coordinates, radiusX] of [[chord.staff, 9], [tabRows, 14]]) {
      coordinates.forEach(y => {
        const ring = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
        ring.setAttribute('cx', chord.x);
        ring.setAttribute('cy', y);
        ring.setAttribute('rx', radiusX);
        ring.setAttribute('ry', '7');
        overlay.append(ring);
      });
    }
  }

  function stop(message) {
    if (playback) {
      cancelAnimationFrame(playback.frame);
      playback.output?.disconnect();
      playback = undefined;
    }
    overlay.replaceChildren();
    button.textContent = '▶ Abspielen';
    status.textContent = message;
  }

  // Only the Dur course contains this interactive score.
  document.addEventListener('click', event => {
    if (playback && event.target.closest('.metronome-toggle, [data-step-play], [data-melody], [data-scale-play]')) {
      stop('4 Schläge Einzähler');
    }
  }, true);
  player.addEventListener('change', event => {
    if (event.target.matches('.melody-tempo') && playback) stop('4 Schläge Einzähler');
  });

  button.addEventListener('click', async () => {
    if (playback) {
      stop('Wiedergabe gestoppt.');
      return;
    }
    const run = {};
    playback = run;
    button.textContent = 'Stopp';
    try {
      audio ??= new AudioContext();
      await audio.resume();
      if (playback !== run) return;
      run.output = audio.createGain();
      run.output.gain.value = .23;
      run.output.connect(audio.destination);
      const start = audio.currentTime + .08;
      const beatSeconds = 60 / Number(player.querySelector('.melody-tempo')?.value || 60);
      const total = countIn + score.length;
      for (let beat = 0; beat < total; beat++) {
        const time = start + beat * beatSeconds;
        guitarBeat(audio, time, beat % 4 === 0, run.output);
        score[beat - countIn]?.pitches?.forEach((pitch, string) => {
          pluckGuitarString(audio, pitch, time + string * .017, run.output, Math.min(.84, beatSeconds - .02));
        });
      }

      let previousBeat;
      let previousMirror;
      function update() {
        const beat = Math.floor((audio.currentTime - start) / beatSeconds);
        if (beat >= total) {
          stop('Wiedergabe beendet.');
          return;
        }
        if (beat >= 0) {
          const chord = score[beat - countIn];
          const mirrored = image.getAttribute('src').includes('-saiten-gespiegelt');
          if (beat !== previousBeat) status.textContent = chord?.label ?? `Einzähler ${beat + 1} von ${countIn}`;
          if (beat !== previousBeat || mirrored !== previousMirror) highlight(chord, mirrored);
          previousBeat = beat;
          previousMirror = mirrored;
        }
        run.frame = requestAnimationFrame(update);
      }
      update();
    } catch {
      if (playback === run) stop('Die Audiowiedergabe konnte nicht gestartet werden.');
    }
  });
})();
