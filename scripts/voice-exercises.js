function formatVoiceTime(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

const warmupCheck = document.querySelector('[data-warmup-checklist]');
if (warmupCheck) {
  const checklist = warmupCheck.querySelector('.warmup-checklist');
  const status = warmupCheck.querySelector('[data-warmup-checklist-status]');
  const ready = warmupCheck.querySelector('[data-warmup-ready]');
  const reviewGroups = [...warmupCheck.querySelectorAll('[data-warmup-review]')];
  const options = [
    ['secure', 'Kann ich sicher'],
    ['practice', 'Braucht Übung'],
    ['cannot', 'Kann ich nicht']
  ];
  const entries = [];

  function answerOption(groupName, value, labelText) {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = groupName;
    input.value = value;
    label.append(input, labelText);
    return label;
  }

  function updateResult() {
    const remaining = entries.filter(entry => !entry.answer).length;
    reviewGroups.forEach(group => {
      const exercises = entries.filter(entry => entry.answer === group.dataset.warmupReview);
      group.querySelector('ul').replaceChildren(...exercises.map(({ link, chapterLabel, departmentClass }) => {
        const item = document.createElement('li');
        if (departmentClass) item.classList.add(departmentClass);
        const reviewLink = link.cloneNode(true);
        reviewLink.removeAttribute('id');
        item.append(chapterLabel + ' · ', reviewLink);
        return item;
      }));
      group.hidden = exercises.length === 0;
    });
    const allSecure = entries.length > 0 && entries.every(entry => entry.answer === 'secure');
    status.textContent = allSecure ? 'Alle Übungen sitzen. Wähle dein Warm-up.'
      : remaining === 1 ? 'Noch eine Übung einschätzen.'
      : remaining ? `Noch ${remaining} Übungen einschätzen.`
      : 'Geh die folgenden Übungen noch einmal durch.';
    ready.hidden = !allSecure;
  }

  document.querySelectorAll('#haltung, #gesangsfirma > .voice-department').forEach(department => {
    const group = document.createElement('fieldset');
    const departmentClass = [...department.classList].find(name => name.startsWith('anatomy-model--'));
    if (departmentClass) group.classList.add(departmentClass);
    const legend = document.createElement('legend');
    const isPosture = department.id === 'haltung';
    legend.textContent = department.querySelector(isPosture ? 'h2' : 'h3').textContent;
    const chapter = department.closest('[data-course-chapter]');
    const chapterNumber = Number(chapter.dataset.courseChapter);
    const departmentName = legend.textContent.trim().replace(/\.$/, '');
    const chapterLabel = `Kapitel ${chapterNumber} · ${departmentName}`;
    group.append(legend);
    const exerciseSelector = isPosture ? '#haltung-ausrichten > h3' : ':scope > .voice-lesson-card > :is(h4, h5):first-child';
    department.querySelectorAll(exerciseSelector).forEach(heading => {
      const name = isPosture ? 'Haltung ausrichten' : heading.textContent.trim();
      if (!isPosture && !name.startsWith('Übung ')) return;
      const row = document.createElement('div');
      const link = document.createElement('a');
      heading.id ||= 'warmup-uebung-' + (entries.length + 1);
      link.href = isPosture ? '#haltung-ausrichten' : '#' + heading.id;
      link.textContent = name;
      link.id = `warmup-check-name-${entries.length + 1}`;
      row.setAttribute('role', 'radiogroup');
      row.setAttribute('aria-labelledby', link.id);
      const entry = { link, chapterLabel, departmentClass, answer: '' };
      entries.push(entry);
      row.append(link, ...options.map(([value, label]) => answerOption(link.id, value, label)));
      row.addEventListener('change', event => {
        entry.answer = event.target.value;
        updateResult();
      });
      group.append(row);
    });
    checklist.append(group);
  });
  updateResult();
}

document.querySelectorAll('.voice-airflow').forEach(exercise => {
  const button = exercise.querySelector('[data-airflow-toggle]');
  const phaseLabel = exercise.querySelector('[data-airflow-phase]');
  const beatLabel = exercise.querySelector('[data-airflow-beat]');
  const beatStrip = exercise.querySelector('[data-airflow-beat-strip]');
  const beatSquares = Array.from(beatStrip?.children ?? []);
  const nextLabel = exercise.querySelector('[data-airflow-next]');
  const registerLabel = exercise.querySelector('[data-airflow-register]');
  const registers = ['Tief', 'Mittel', 'Hoch'];
  const metronome = exercise.dataset.airflowMetronome !== undefined;
  const progressBar = exercise.querySelector('[data-airflow-phase-progress]');
  const tutorialId = exercise.dataset.airflowTutorial;
  const tutorial = tutorialId ? document.getElementById(tutorialId) : null;
  let tutorialComplete = !tutorial;
  const phases = [
    { key: 'count', label: exercise.dataset.airflowCountLabel || 'Einzähler · 5/4', beats: 5 },
    { key: 'inhale', label: nextLabel ? '3s einatmen' : 'Entspannt einatmen', beats: 3 },
    { key: 'hold', label: nextLabel ? '2s halten' : 'Kurz halten', beats: 2 },
    { key: 'exhale', label: nextLabel ? '5s ausatmen S' : 'Auf S oder F ausatmen', beats: 5 },
    { key: 'recover', label: nextLabel ? '10s erholen' : 'Erholen · frei atmen', beats: 10 }
  ];
  const sounds = exercise.dataset.airflowSounds?.split(' ');
  let soundIndex = 0;
  const sequences = sounds?.map(sound => [
    { ...phases[0], sound, register: registers[0] },
    ...registers.flatMap((register, round) =>
      phases.slice(1, round === registers.length - 1 ? -1 : undefined).map(phase => ({
        ...phase,
        sound,
        register: phase.key === 'recover' ? registers[round + 1] : register,
        label: phase.key === 'exhale' ? `5s ausatmen ${sound}` : phase.label
      }))
    )
  ]);
  const duration = Number(exercise.dataset.airflowDuration);
  const timer = exercise.querySelector('[data-warmup-time]');
  const countOnce = Boolean(timer) || exercise.dataset.airflowCountOnce !== undefined;
  const countBeats = phases[0].beats;
  const breathingBeats = phases.slice(1).reduce((total, phase) => total + phase.beats, 0);
  const cycleBeats = countBeats + breathingBeats;
  let audio;
  let pendingBeat;
  let progressAnimation;

  function playClick(accent) {
    if (audio?.state !== 'running') return;
    const click = audio.createOscillator();
    const level = audio.createGain();
    const now = audio.currentTime;
    click.frequency.value = accent ? 990 : 740;
    level.gain.setValueAtTime(accent ? .145 : .08, now);
    level.gain.exponentialRampToValueAtTime(.001, now + .055);
    click.connect(level).connect(audio.destination);
    click.onended = () => {
      click.disconnect();
      level.disconnect();
    };
    click.start(now);
    click.stop(now + .06);
  }

  function stop(label) {
    clearTimeout(pendingBeat);
    pendingBeat = undefined;
    delete exercise.dataset.phase;
    progressAnimation?.cancel();
    if (progressBar) progressBar.style.clipPath = '';
    phaseLabel.textContent = label;
    if (nextLabel) nextLabel.textContent = '';
    if (registerLabel) registerLabel.textContent = '';
    beatLabel.hidden = true;
    button.textContent = 'Start';
  }

  function openTutorial() {
    tutorial.scrollIntoView({ block: 'start' });
    tutorial.querySelector('h5').focus({ preventScroll: true });
  }

  if (tutorial) {
    exercise.querySelector('[data-airflow-tutorial-link]')?.addEventListener('click', event => {
      event.preventDefault();
      openTutorial();
    });
  }

  tutorial?.querySelector('[data-airflow-tutorial-done]').addEventListener('click', () => {
    tutorialComplete = true;
    if (pendingBeat === undefined) {
      phaseLabel.textContent = exercise.dataset.airflowIdleLabel ?? 'Bereit';
      button.textContent = 'Start';
    }
    exercise.scrollIntoView({ block: 'start' });
    button.focus({ preventScroll: true });
  });

  button.addEventListener('click', () => {
    if (!tutorialComplete) {
      openTutorial();
      return;
    }
    if (pendingBeat !== undefined) {
      stop(sounds ? `Bereit für ${sounds[soundIndex]}` : exercise.dataset.airflowIdleLabel ?? 'Bereit');
      if (timer) timer.textContent = formatVoiceTime(duration);
      return;
    }

    if (window.AudioContext) {
      audio ??= new AudioContext();
      audio.resume().catch(() => {});
    }
    button.textContent = 'Stopp';
    beatLabel.hidden = false;
    const start = performance.now();
    const sequence = sequences?.[soundIndex];

    function advance() {
      const elapsed = performance.now() - start;
      const seconds = Math.floor(elapsed / 1000);
      const practiceSeconds = Math.max(0, seconds - countBeats);
      if (timer) {
        timer.textContent = formatVoiceTime(Math.max(0, duration - practiceSeconds));
        if (practiceSeconds >= duration) {
          stop('Fertig');
          return;
        }
      }
      const activePhases = sequence ?? phases;
      let beat = sequence ? seconds : countOnce && seconds >= countBeats
        ? countBeats + practiceSeconds % breathingBeats
        : seconds % cycleBeats;
      const phase = activePhases.find(entry => {
        if (beat < entry.beats) return true;
        beat -= entry.beats;
        return false;
      });
      if (!phase) {
        const finishedSound = sounds[soundIndex];
        soundIndex = (soundIndex + 1) % sounds.length;
        stop(soundIndex === 0 ? 'Fertig' : `${finishedSound} abgeschlossen. Drücke Start für ${sounds[soundIndex]}.`);
        return;
      }
      if (progressBar) {
        const inhaleEnd = phases[1].beats / countBeats;
        const from = phase.key === 'hold' ? inhaleEnd : 0;
        const to = phase.key === 'inhale' ? inhaleEnd : 1;
        const clip = fill => `inset(0 ${(1 - fill) * 100}% 0 0)`;

        if (phase.key === 'count') {
          progressAnimation?.cancel();
          progressAnimation = undefined;
          progressBar.style.clipPath = '';
        } else if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          progressBar.style.clipPath = clip(from + (to - from) * (beat + 1) / phase.beats);
        } else if (exercise.dataset.phase !== phase.key) {
          progressBar.style.clipPath = '';
          progressAnimation?.cancel();
          progressAnimation = progressBar.animate(
            [{ clipPath: clip(from) }, { clipPath: clip(to) }],
            { duration: phase.beats * 1000, fill: 'both' }
          );
          progressAnimation.currentTime = beat * 1000 + elapsed % 1000;
        }
      }
      const phaseChanged = exercise.dataset.phase !== phase.key;
      exercise.dataset.phase = phase.key;
      phaseLabel.textContent = timer && phase.key === 'exhale'
        ? `Auf ${Math.floor(practiceSeconds / breathingBeats) % 2 === 0 ? 'S' : 'F'} ausatmen`
        : phase.label;
      if (nextLabel) {
        const nextIndex = activePhases.indexOf(phase) + 1;
        const nextPhase = sequence
          ? sequence[nextIndex]
          : phases[nextIndex] ?? phases[countOnce ? 1 : 0];
        nextLabel.textContent = nextPhase && nextPhase.sound !== phase.sound
          ? `${nextPhase.label} · ${nextPhase.sound}`
          : nextPhase?.label ?? 'Fertig';
        if (phaseChanged && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          phaseLabel.animate?.([
            { opacity: .55, transform: 'perspective(240px) rotateX(-35deg)' },
            { opacity: 1, transform: 'perspective(240px) rotateX(0deg)' }
          ], { duration: 220, easing: 'ease-out' });
        }
      }
      if (registerLabel) {
        const round = Math.floor(practiceSeconds / breathingBeats);
        const nextRound = round + (phase.key === 'recover' ? 1 : 0);
        registerLabel.textContent = sequence
          ? `${phase.sound} · ${phase.register}`
          : registers[nextRound % registers.length];
      }
      const beatInBar = (beat + (phase.key === 'hold' ? phases[1].beats : 0)) % countBeats;
      if (beatSquares.length) {
        beatSquares.forEach((square, index) => {
          square.classList.toggle('is-filled', index <= beatInBar);
          square.classList.toggle('is-current', index === beatInBar);
        });
        beatLabel.textContent = `Gruppe ${beatInBar < 3 ? 1 : 2}, Zählzeit ${beatSquares[beatInBar].textContent}`;
      } else {
        beatLabel.textContent = `${beat + 1} / ${phase.beats}`;
      }
      if (phase.key === 'count' || metronome) playClick(beatSquares.length > 0 && (beatInBar === 0 || beatInBar === 3));
      pendingBeat = setTimeout(advance, Math.ceil(1000 - (elapsed % 1000)));
    }

    advance();
  });
});

document.querySelectorAll('[data-warmup-seconds]').forEach(timer => {
  const duration = Number(timer.dataset.warmupSeconds);
  const button = timer.querySelector('[data-warmup-toggle]');
  const time = timer.querySelector('[data-warmup-time]');
  const status = timer.querySelector('[data-warmup-status]');
  let pendingTick;

  button.addEventListener('click', () => {
    if (pendingTick !== undefined) {
      clearTimeout(pendingTick);
      pendingTick = undefined;
      time.textContent = formatVoiceTime(duration);
      button.textContent = 'Start';
      status.textContent = '';
      return;
    }
    const start = performance.now();
    button.textContent = 'Stopp';
    status.textContent = '';

    function tick() {
      const elapsed = performance.now() - start;
      const left = Math.max(0, duration - Math.floor(elapsed / 1000));
      time.textContent = formatVoiceTime(left);
      if (left === 0) {
        pendingTick = undefined;
        button.textContent = 'Start';
        status.textContent = 'Übungszeit beendet.';
        return;
      }
      pendingTick = setTimeout(tick, Math.ceil(1000 - (elapsed % 1000)));
    }

    tick();
  });
});

document.querySelectorAll('[data-voice-impulse-practice]').forEach(exercise => {
  const done = exercise.querySelector('[data-voice-impulse-done]');
  const next = document.getElementById(exercise.dataset.voiceImpulsePractice);
  done.addEventListener('click', () => {
    next.focus({ preventScroll: true });
    next.scrollIntoView({ block: 'center' });
    next.classList.add('is-highlighted');
  });
});

document.querySelectorAll('[data-voice-exercise-success]').forEach(button => {
  const card = document.getElementById(button.getAttribute('aria-controls'));
  button.hidden = false;
  button.addEventListener('click', () => {
    card.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    card.focus({ preventScroll: true });
    const centerCard = button.hasAttribute('data-center-success-card');
    const scrollTarget = centerCard ? card : button;
    scrollTarget.scrollIntoView({
      block: centerCard ? 'center' : 'start',
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
    });
  });
});
