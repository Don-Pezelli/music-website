function formatVoiceTime(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

const reduceVoiceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function animateVoiceFlip(panels, direction, swap, complete) {
  const rotation = (degrees) => ({ transform: `perspective(1200px) rotateY(${degrees}deg)` });
  const turn = (from, to, options) => panels.map(panel => panel.animate([rotation(from), rotation(to)], options));
  let animations = turn(0, 90 * direction, { duration: 180, easing: 'ease-in' });

  animations[0].onfinish = () => {
    swap();
    animations = turn(-90 * direction, 0, { duration: 230, easing: 'ease-out' });
    animations[0].onfinish = complete;
  };
  return () => animations.forEach(animation => animation.cancel());
}

const exerciseFlip = document.querySelector('[data-voice-exercise-flip]');
if (exerciseFlip) {
  const button = exerciseFlip.querySelector('.voice-exercise-flip-button');
  const sovtButton = exerciseFlip.querySelector('.voice-sovt-category');
  const sovtExplanation = exerciseFlip.querySelector('.voice-sovt-explanation');
  const placeSovtExplanation = () => {
    const bounds = sovtButton.getBoundingClientRect();
    const viewportWidth = document.documentElement.clientWidth;
    const panelWidth = Math.min(360, viewportWidth - 24);
    const left = Math.max(12, Math.min(bounds.left, viewportWidth - panelWidth - 12));
    sovtExplanation.style.left = `${left + window.scrollX}px`;
    sovtExplanation.style.top = `${bounds.bottom + window.scrollY + 8}px`;
  };
  sovtExplanation.addEventListener('beforetoggle', event => {
    if (event.newState === 'open') placeSovtExplanation();
  });
  window.addEventListener('resize', () => {
    if (sovtExplanation.matches(':popover-open')) placeSovtExplanation();
  });
  const front = exerciseFlip.querySelector('[data-voice-exercise-front]');
  const back = document.getElementById(button.getAttribute('aria-controls'));
  const lipRollHeading = exerciseFlip.querySelector('h4');
  const lipRollTitle = lipRollHeading.textContent.trim();
  lipRollHeading.dataset.warmupExerciseTitle = lipRollTitle;
  let cancelFlip;

  const showFace = (showAlternative) => {
    lipRollHeading.textContent = showAlternative ? 'Übung 8 · Strohhalmphonation' : lipRollTitle;
    front.hidden = showAlternative;
    back.hidden = !showAlternative;
    button.textContent = showAlternative ? 'Zurück zu Lip Rolls' : 'Alternative';
    button.setAttribute('aria-expanded', String(showAlternative));
  };

  const showLinkedFace = () => {
    const target = location.hash.slice(1);
    if (target !== back.id && target !== lipRollHeading.id) return;
    cancelFlip?.();
    cancelFlip = undefined;
    showFace(target === back.id);
    requestAnimationFrame(() => document.getElementById(target).scrollIntoView());
  };

  button.hidden = false;
  showFace(false);
  showLinkedFace();
  window.addEventListener('hashchange', showLinkedFace);

  button.addEventListener('click', () => {
    if (cancelFlip) return;
    const showAlternative = back.hidden;
    if (!showAlternative && location.hash === '#' + back.id) {
      history.replaceState(history.state, '', '#' + lipRollHeading.id);
    }
    if (reduceVoiceMotion.matches || !exerciseFlip.animate) {
      showFace(showAlternative);
      return;
    }
    cancelFlip = animateVoiceFlip([exerciseFlip], showAlternative ? 1 : -1,
      () => showFace(showAlternative), () => { cancelFlip = undefined; });
  });
}

const vowelComparison = document.querySelector('.voice-sovt-vowel');
if (vowelComparison) {
  const layout = vowelComparison.closest('.voice-sovt-pressure-comparison');
  const panels = [...layout.querySelectorAll('.voice-sovt-departments, .voice-sovt-pressure-graph, .voice-subglottal-anatomy')];
  let turning = false;

  vowelComparison.querySelector('summary').addEventListener('click', event => {
    if (reduceVoiceMotion.matches || !panels[0].animate) return;
    event.preventDefault();
    if (turning) return;
    turning = true;
    const showVowel = !vowelComparison.open;
    animateVoiceFlip(panels, showVowel ? 1 : -1,
      () => { vowelComparison.open = showVowel; }, () => { turning = false; });
  });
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
    const exerciseSelector = isPosture ? '#haltung-ausrichten > h3' : ':scope > .voice-lesson-card > :is(h4, h5):first-child, :scope > .voice-exercise-flip .voice-exercise-flip-title > h4';
    department.querySelectorAll(exerciseSelector).forEach(heading => {
      const name = isPosture ? 'Haltung ausrichten' : (heading.dataset.warmupExerciseTitle || heading.textContent.trim());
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

const airflowLesson = document.getElementById('pumpe-luftstrom-animation');
const lungOutline = airflowLesson?.querySelector('.voice-airflow-lungs');
if (lungOutline) {
  const lungFill = lungOutline.cloneNode();
  lungFill.classList.replace('voice-diagram-shape', 'voice-airflow-lung-fill');
  lungOutline.after(lungFill);
}
document.querySelectorAll('[data-warmup-airflow]').forEach(placeholder => {
  const exercise = airflowLesson.cloneNode(true);
  exercise.removeAttribute('id');
  delete exercise.dataset.airflowTutorial;
  exercise.querySelector('[data-airflow-tutorial-link]').remove();
  exercise.querySelector('[data-airflow-toggle]').textContent = 'Start';
  placeholder.replaceWith(exercise);
});

document.querySelectorAll('.voice-airflow--tutorial').forEach((exercise, index) => {
  exercise.classList.add('voice-airflow--breathalizer');
  const button = exercise.querySelector('[data-airflow-toggle]');
  const info = exercise.querySelector('.voice-airflow-info');
  const controls = document.createElement('div');
  controls.className = 'voice-airflow-controls';
  const title = document.createElement('span');
  title.className = 'voice-airflow-device-name';
  title.textContent = 'Breathalizer SF';
  const logo = document.getElementById('warmup-airflow-logo').content.cloneNode(true);
  const powerControl = document.getElementById('warmup-airflow-power').content.cloneNode(true);
  button.disabled = !exercise.dataset.airflowTutorial;
  controls.append(title, info, logo, button, powerControl);
  exercise.prepend(controls);
  const display = document.createElement('div');
  display.className = 'voice-airflow-display';
  display.append(...exercise.querySelectorAll(
    '.voice-airflow-instructions, .voice-airflow-beat-strip, .voice-airflow-timer'
  ));
  display.append(document.getElementById('warmup-airflow-meters').content.cloneNode(true));
  controls.after(display);
  info.querySelector('dl').remove();
  const help = document.createElement('div');
  help.className = 'voice-airflow-help';
  help.hidden = true;
  exercise.append(help);
  const items = [
    ['.voice-airflow-device-name', 'Breathalizer SF', 'Hier übst du einen gleichmäßigen Luftstrom auf S und F bei verschiedenen Druckstufen.'],
    ['.radio-tree-logo', 'Baumlogo', 'Das Baumlogo leuchtet, solange das Gerät eingeschaltet ist.'],
    ['[data-airflow-power]', 'ON', 'Schaltet das Gerät ein oder aus. Ausschalten beendet einen laufenden Durchgang.'],
    ['[data-airflow-toggle]', 'Übungsknopf', exercise.dataset.airflowTutorial
      ? 'Tutorial führt zuerst zur Erklärung. Danach startest oder stoppst du hier den Durchgang.'
      : 'Startet oder stoppt den aktuellen Durchgang.'],
    ['[data-airflow-phase]', 'Phasenanzeige', 'Zeigt, was du gerade tun sollst. In Kapitel 2 führt „Erklärung lesen!“ vor dem ersten Start zur Anleitung.'],
    ['[data-airflow-register]', 'Tonlage', 'Zeigt den Laut und die Tonlage, die du dir beim Durchgang vorstellst.'],
    ['[data-airflow-next]', 'Nächste Phase', 'Zeigt, was als Nächstes kommt.'],
    ['[data-airflow-beat-strip]', 'Zählkästchen', 'Zeigen den Metronompuls in zwei Gruppen: 1–2–3 und 1–2.'],
    ['.voice-airflow-timer', 'Fortschrittsbalken', 'Zeigt, wie weit du in der Phase bist. Einatmen und Halten teilen sich den Balken.'],
    ['[data-airflow-pressure]', 'Luftdruck', 'Zeigt den vorgesehenen Ausatemdruck im Modell. Er steigt von Tief über Mittel zu Hoch.'],
    ['[data-flow-output]', 'Luftstrom', 'Die blauen LEDs zeigen den Luftstrom im Modell. Beim Ausatmen bleibt er gleichmäßig.'],
    ['.voice-airflow-illustration', 'Atemfigur', 'Der Pfeil zeigt die Atemrichtung. Die Lungen füllen sich beim Einatmen und leeren sich beim Ausatmen.']
  ].map(([selector, label, explanation], itemIndex) => {
    const target = exercise.querySelector(selector);
    const marker = document.createElement('div');
    marker.className = 'voice-airflow-help-marker';
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.textContent = 'i';
    trigger.setAttribute('aria-label', label);
    trigger.setAttribute('aria-pressed', 'false');
    const tip = document.createElement('span');
    tip.id = `breathalizer-help-${index}-${itemIndex}`;
    tip.setAttribute('role', 'tooltip');
    tip.textContent = explanation;
    trigger.setAttribute('aria-describedby', tip.id);
    marker.append(trigger, tip);
    help.append(marker);
    return { target, marker, trigger, tip };
  });

  function positionHelp() {
    if (help.hidden) return;
    const frame = help.getBoundingClientRect();
    for (const { target, marker, tip } of items) {
      marker.hidden = getComputedStyle(target).visibility === 'hidden';
      if (marker.hidden) continue;
      const bounds = target.getBoundingClientRect();
      const left = Math.max(12, Math.min(frame.width - 12, bounds.right - frame.left));
      marker.style.left = `${left}px`;
      marker.style.top = `${bounds.top - frame.top + 2}px`;
      const tipLeft = Math.max(6, Math.min(left - 20, frame.width - tip.offsetWidth - 6));
      tip.style.left = `${tipLeft - left}px`;
    }
  }

  for (const { trigger } of items) {
    trigger.addEventListener('click', () => {
      const pin = trigger.getAttribute('aria-pressed') !== 'true';
      for (const item of items) item.trigger.setAttribute('aria-pressed', String(pin && item.trigger === trigger));
    });
  }
  info.addEventListener('toggle', () => {
    help.hidden = !info.open;
    if (info.open) positionHelp();
    else for (const { trigger } of items) trigger.setAttribute('aria-pressed', 'false');
  });
  exercise.addEventListener('keydown', event => {
    if (event.key === 'Escape' && info.open) {
      info.open = false;
      info.querySelector('summary').focus();
    }
  });
  new ResizeObserver(positionHelp).observe(exercise);
  new MutationObserver(positionHelp).observe(exercise, { attributes: true, attributeFilter: ['data-phase'] });
});

document.querySelectorAll('.voice-airflow').forEach(exercise => {
  const button = exercise.querySelector('[data-airflow-toggle]');
  const isWarmup = exercise.classList.contains('voice-airflow--breathalizer') && !exercise.dataset.airflowTutorial;
  const pressureMeter = exercise.querySelector('[data-airflow-pressure]');
  const flowMeter = exercise.querySelector('[data-flow-output]');
  const pressureByRegister = { Tief: 25, Mittel: 45, Hoch: 65 };

  function updateMeters(phase) {
    if (!pressureMeter || !flowMeter) return;
    const exhale = phase?.key === 'exhale';
    const pressure = exhale ? pressureByRegister[phase.register] : 0;
    const flow = exhale || phase?.key === 'inhale' ? 50 : 0;
    pressureMeter.style.setProperty('--meter-level', pressure + '%');
    pressureMeter.setAttribute('aria-valuenow', pressure);
    flowMeter.setAttribute('aria-valuenow', flow);
    const litCount = Math.round(flow * flowMeter.children.length / 100);
    [...flowMeter.children].forEach((lamp, index) => lamp.classList.toggle('is-lit', index < litCount));
  }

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

  const airflowTail = exercise.querySelector('[data-airflow-tail]');
  const airflowArrow = exercise.querySelector('[data-airflow-arrow]');
  let airflowFrame;

  function animateAirflow(phase, start, duration) {
    const outward = phase === 'exhale';
    const trackPhase = outward ? 'inhale' : phase;
    const track = exercise.querySelector(`[data-airflow-track="${trackPhase}"]`);
    if (!track || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const length = track.getTotalLength();
    const tailLength = 26;

    function draw(now) {
      const progress = Math.min(1, Math.max(0, (now - start) / duration));
      const travelled = tailLength + (length - tailLength) * progress;
      const distance = outward ? length - travelled : travelled;
      const point = track.getPointAtLength(distance);
      const before = track.getPointAtLength(distance - 1);
      const after = track.getPointAtLength(Math.min(length, distance + 1));
      const angle = Math.atan2(after.y - before.y, after.x - before.x) * 180 / Math.PI + (outward ? 180 : 0);
      airflowArrow.setAttribute('transform', `translate(${point.x} ${point.y}) rotate(${angle})`);

      const points = Array.from({ length: 14 }, (_, index) => {
        const offset = tailLength * index / 13;
        const sample = track.getPointAtLength(distance + (outward ? offset : -offset));
        return `${sample.x},${sample.y}`;
      });
      airflowTail.setAttribute('d', 'M' + points.join(' L'));
      if (progress < 1) airflowFrame = requestAnimationFrame(draw);
    }

    draw(performance.now());
  }

  let readyCue;

  function speakReadyCue() {
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
    const cue = new SpeechSynthesisUtterance('Get ready.');
    cue.lang = 'en-US';
    const voices = window.speechSynthesis.getVoices();
    const announcers = [/Guy.*Natural/i, /Ryan.*Natural/i, /Google UK English Male/i, /^(Daniel|Alex|Lee)$/i];
    for (const name of announcers) {
      const voice = voices.find(voice => /^en\b/i.test(voice.lang) && name.test(voice.name));
      if (!voice) continue;
      cue.voice = voice;
      cue.lang = voice.lang;
      break;
    }
    cue.rate = .94;
    cue.pitch = .86;
    cue.onend = cue.onerror = () => {
      if (readyCue === cue) readyCue = undefined;
    };
    readyCue = cue;
    window.speechSynthesis.speak(cue);
  }

  function stop(label) {
    cancelAnimationFrame(airflowFrame);
    if (readyCue) {
      window.speechSynthesis.cancel();
      readyCue = undefined;
    }
    clearTimeout(pendingBeat);
    pendingBeat = undefined;
    delete exercise.dataset.phase;
    updateMeters();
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

  const powerControl = exercise.querySelector('[data-airflow-power]');
  tutorial?.querySelector('[data-airflow-tutorial-done]').addEventListener('click', () => {
    tutorialComplete = true;
    if (pendingBeat === undefined) {
      phaseLabel.textContent = exercise.dataset.airflowIdleLabel ?? 'Bereit';
      button.textContent = 'Start';
    }
    exercise.scrollIntoView({ block: 'start' });
    button.disabled = Boolean(powerControl && !exercise.hasAttribute('data-airflow-powered'));
    (button.disabled ? powerControl : button).focus({ preventScroll: true });
  });
  powerControl?.addEventListener('click', () => {
    const powered = powerControl.getAttribute('aria-pressed') !== 'true';
    powerControl.setAttribute('aria-pressed', String(powered));
    exercise.toggleAttribute('data-airflow-powered', powered);
    button.disabled = tutorialComplete && !powered;
    if (!powered && tutorialComplete) stop(exercise.dataset.airflowIdleLabel ?? '');
  });

  button.addEventListener('click', () => {
    if (!tutorialComplete) {
      openTutorial();
      return;
    }
    if (pendingBeat !== undefined) {
      const idleLabel = exercise.dataset.airflowIdleLabel ?? 'Bereit';
      stop(sounds && !isWarmup ? `Bereit für ${sounds[soundIndex]}` : idleLabel);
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
        const nextSound = sounds[soundIndex];
        stop(soundIndex === 0 ? 'Fertig' : isWarmup ? `Als Nächstes: ${nextSound}`
          : `${finishedSound} abgeschlossen. Drücke Start für ${nextSound}.`);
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
      if (phaseChanged) {
        updateMeters(phase);
        cancelAnimationFrame(airflowFrame);
        if (phase.key === 'inhale' || phase.key === 'exhale' || phase.key === 'recover') {
          animateAirflow(phase.key, start + (seconds - beat) * 1000, phase.beats * 1000);
        }
      }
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
      if (phaseChanged && phase.key === 'count' && exercise.hasAttribute('data-airflow-ready-cue')) {
        speakReadyCue();
      }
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
