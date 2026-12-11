document.querySelectorAll('[data-cockpit-dial]').forEach(dial => {
  const input = dial.querySelector('input');
  const update = () => dial.style.setProperty('--knob-angle', `${input.valueAsNumber * 2.7 - 135}deg`);
  const knob = dial.querySelector('.cockpit-knob');
  let drag;

  knob.addEventListener('pointerdown', event => {
    if (input.disabled || event.button !== 0 || drag) return;
    event.preventDefault();
    drag = { id: event.pointerId, y: event.clientY, value: input.valueAsNumber };
    input.focus({ preventScroll: true });
    knob.setPointerCapture(event.pointerId);
  });

  knob.addEventListener('pointermove', event => {
    if (input.disabled || !drag || drag.id !== event.pointerId) return;
    const change = (drag.y - event.clientY) / 1.5;
    drag.y = event.clientY;
    drag.value = Math.min(100, Math.max(0, drag.value + change));
    const nextValue = Math.round(drag.value);
    if (input.valueAsNumber === nextValue) return;
    input.valueAsNumber = nextValue;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });

  knob.addEventListener('lostpointercapture', () => {
    drag = undefined;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
  input.addEventListener('input', update);
  update();
});

document.querySelectorAll('[data-volume-ramp]').forEach(ramp => {
  const input = ramp.closest('[data-cockpit-dial]').querySelector('input');
  const updateVolume = () => ramp.style.setProperty('--volume-position', `${input.valueAsNumber}%`);
  input.addEventListener('input', updateVolume);
  updateVolume();
});

function modeledVoiceVolume(impulse, closure) {
  const closed = closure / 100;
  return Math.round(impulse * 4 * closed * (1 - closed));
}

const closureDemo = document.querySelector('[data-closure-demo]');
if (closureDemo) {
  const diagram = closureDemo.closest('.voice-lesson-card');
  const impulseDemo = diagram.querySelector('[data-closure-demo-impulse]');
  const wave = diagram.querySelector('[data-closure-wave]');
  const airflow = [...diagram.querySelectorAll('[data-closure-air]')];
  const coordinate = /-?\d+(?:\.\d+)?/g;
  const folds = [...diagram.querySelectorAll('[data-closure-closed-path]')].map(path => ({
    path,
    open: path.getAttribute('d'),
    closed: path.dataset.closureClosedPath.match(coordinate).map(Number)
  }));
  const updateClosureDemo = () => {
    const closure = closureDemo.valueAsNumber;
    const impulse = impulseDemo.valueAsNumber;
    const gain = modeledVoiceVolume(impulse, closure) / 100;
    wave.setAttribute('transform', `translate(0 147) scale(1 ${gain}) translate(0 -147)`);
    wave.style.opacity = gain;
    const opening = 1 - closure / 100;
    airflow.forEach(arrow => {
      const threshold = Number(arrow.dataset.closureAir);
      arrow.style.opacity = impulse / 100 * Math.min(1, Math.max(0, (opening - threshold) / 0.18));
    });
    folds.forEach(({ path, open, closed }) => {
      let index = 0;
      const shape = open.replace(coordinate, value => {
        const start = Number(value);
        return (start + (closed[index++] - start) * closure / 100).toFixed(2);
      });
      path.setAttribute('d', shape);
    });
    closureDemo.setAttribute('aria-valuetext', `${closure} % Stimmlippenschluss`);
  };
  closureDemo.addEventListener('input', updateClosureDemo);
  impulseDemo.addEventListener('input', updateClosureDemo);
  const info = diagram.querySelector('.voice-closure-info');
  info.addEventListener('toggle', () => {
    if (!info.open) diagram.querySelectorAll('.voice-closure-tip:popover-open').forEach(tip => tip.hidePopover());
  });
  updateClosureDemo();
}

document.querySelectorAll('.cockpit-vocal-folds').forEach(graphic => {
  const dial = graphic.closest('[data-cockpit-dial]');
  const input = dial.querySelector('input');
  const left = graphic.querySelector('[data-pressure-fold="left"]');
  const right = graphic.querySelector('[data-pressure-fold="right"]');
  const lamps = Array.from(dial.querySelector('[data-pressure-meter]')?.children ?? []);
  const cockpit = input.closest('.voice-cockpit');
  const exhale = cockpit.querySelector('[data-display-exhale]');
  const pressureOutput = cockpit.querySelector('[data-pressure-output]');
  const flowOutput = cockpit.querySelectorAll('[data-flow-output] > span');
  const volumeOutput = cockpit.querySelector('[data-volume-output]');

  function setLamps(lamps, level) {
    const litCount = Math.ceil(level / 100 * lamps.length);
    lamps.forEach((lamp, index) => lamp.classList.toggle('is-lit', index < litCount));
  }

  function updatePressure() {
    const closure = input.valueAsNumber;
    const impulse = exhale?.valueAsNumber ?? 100;
    const pressure = Math.round(impulse * closure / 100);
    setLamps(lamps, pressure);
    pressureOutput?.style.setProperty('--meter-level', `${pressure}%`);
    setLamps(flowOutput, impulse - pressure);
    volumeOutput?.style.setProperty('--meter-level', `${modeledVoiceVolume(impulse, closure)}%`);

    const opening = 13 * (1 - closure / 100);
    left.setAttribute('d', `M40 9Q29 13 23 31Q22 38 ${40 - opening} 39L40 9Z`);
    right.setAttribute('d', `M40 9Q51 13 57 31Q58 38 ${40 + opening} 39L40 9Z`);
    input.setAttribute('aria-valuetext', exhale
      ? `${closure} % Stimmlippenschluss`
      : `${100 - pressure} % Luftstrom, ${pressure} % Luftdruck`);
  }

  input.addEventListener('input', updatePressure);
  exhale?.addEventListener('input', updatePressure);
  updatePressure();
});

document.querySelectorAll('[data-cockpit-power]').forEach(power => {
  const cockpit = power.closest('.voice-cockpit');
  const inputs = cockpit.querySelectorAll('.cockpit-controls input:not(:disabled)');
  const mode = cockpit.querySelector('[data-cockpit-mode]');

  function setPowered(on) {
    cockpit.classList.toggle('is-powered', on);
    power.setAttribute('aria-checked', String(on));
    inputs.forEach(input => { input.disabled = !on; });
    if (mode) mode.disabled = !on;
  }

  mode?.addEventListener('click', () => {
    const automatic = mode.getAttribute('aria-checked') !== 'true';
    mode.setAttribute('aria-checked', String(automatic));
  });

  setPowered(power.getAttribute('aria-checked') === 'true');
  power.addEventListener('click', () => {
    const on = power.getAttribute('aria-checked') !== 'true';
    cockpit.classList.toggle('is-starting-screen', on);
    setPowered(on);
  });
});


function setupCockpitFeedback(cockpit, feedback) {
  const screen = feedback.closest('.cockpit-screen');
  screen.removeAttribute('role');
  screen.removeAttribute('aria-live');
  screen.removeAttribute('aria-atomic');
  feedback.removeAttribute('role');
  feedback.setAttribute('aria-hidden', 'true');
  feedback.setAttribute('data-cockpit-typed', '');
  const status = document.createElement('span');
  status.className = 'sr-only';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-atomic', 'true');
  screen.after(status);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let displayedMessage = feedback.textContent.replace(/\s+/g, ' ').trim();
  let typingTimer;

  function showMessage(message, startup = false) {
    if (displayedMessage === message && !startup) return;
    displayedMessage = message;
    window.clearTimeout(typingTimer);
    if (!cockpit.classList.contains('is-powered')) return;
    status.textContent = message;
    if (reducedMotion.matches) {
      feedback.textContent = message;
      return;
    }

    feedback.textContent = '';
    let length = 0;
    function typeNext() {
      feedback.textContent = message.slice(0, ++length);
      if (length < message.length) typingTimer = window.setTimeout(typeNext, 14);
    }
    typingTimer = window.setTimeout(typeNext, startup ? 1240 : 280);
  }

  cockpit.querySelector('[data-cockpit-power]').addEventListener('click', event => {
    if (event.currentTarget.getAttribute('aria-checked') === 'true') {
      showMessage(displayedMessage, true);
    } else {
      window.clearTimeout(typingTimer);
      status.textContent = '';
    }
  });
  return showMessage;
}

document.querySelectorAll('[data-cockpit-airflow-task], [data-cockpit-pressure-task]').forEach(cockpit => {
  const pressureTask = cockpit.hasAttribute('data-cockpit-pressure-task');
  const exhale = cockpit.querySelector('[data-display-exhale]');
  const closure = cockpit.querySelector('[data-display-closure]');
  const feedback = cockpit.querySelector('[data-cockpit-feedback]');
  const prompt = feedback.textContent.replace(/\s+/g, ' ').trim();
  const showMessage = setupCockpitFeedback(cockpit, feedback);
  const help = cockpit.querySelector('[data-cockpit-help]');
  const hint = help && document.getElementById(help.getAttribute('aria-controls'));
  let adjusted = false;

  function checkSettings() {
    const powered = cockpit.classList.contains('is-powered');
    const impulse = exhale.valueAsNumber;
    const impulseFits = impulse > 0 && (!pressureTask || impulse <= 40);
    const closureFits = closure.valueAsNumber === (pressureTask ? 100 : 0);
    const correct = powered && adjusted && impulseFits && closureFits;
    cockpit.classList.toggle('is-correct', correct);
    if (!powered || !adjusted) return;
    const airflowSuccess = impulse >= 50
      ? 'Korrekt! Du atmest aktiv und kräftig aus. Beim ruhigen Atmen ist der Ausatemimpuls sehr leicht.'
      : 'Wir atmen!';
    const message = correct ? (pressureTask ? 'Korrekt!' : airflowSuccess)
      : impulseFits || closureFits ? 'Guter Anfang. Jetzt den anderen Regler.'
      : prompt;
    showMessage(message);
  }

  [exhale, closure].forEach(input => input.addEventListener('input', () => {
    adjusted = true;
    checkSettings();
  }));
  cockpit.querySelector('[data-cockpit-power]').addEventListener('click', checkSettings);
  help?.addEventListener('click', () => {
    hint.hidden = !hint.hidden;
    help.setAttribute('aria-expanded', String(!hint.hidden));
  });
});

document.querySelectorAll('[data-cockpit-soft-onset-task]').forEach(cockpit => {
  const exhale = cockpit.querySelector('[data-display-exhale]');
  const closure = cockpit.querySelector('[data-display-closure]');
  const feedback = cockpit.querySelector('[data-cockpit-feedback]');
  let prompt = feedback.textContent.replace(/\s+/g, ' ').trim();
  let stage = 'breath';
  const showMessage = setupCockpitFeedback(cockpit, feedback);

  function checkSettings() {
    if (stage === 'transition' || stage === 'done') return;
    const impulseFits = exhale.valueAsNumber >= 10 && exhale.valueAsNumber <= 40;
    const closed = closure.valueAsNumber;
    const closureFits = stage === 'breath' ? closed === 0 : closed > 0 && closed <= 35;

    if (!impulseFits || !closureFits) {
      const message = impulseFits || closureFits ? 'Guter Anfang. Jetzt den anderen Regler.' : prompt;
      showMessage(message);
      return;
    }

    cockpit.classList.add('is-correct');
    if (stage === 'breath') {
      stage = 'transition';
      showMessage('Glückwunsch! Du hast den Hauch eingestellt.');
      window.setTimeout(() => {
        stage = 'tone';
        cockpit.classList.remove('is-correct');
        prompt = 'Aufgabe 2 · Jetzt kommt der Ton dazu. Behalte den sanften Ausatemimpuls bei und nähere die Stimmlippen etwas an.';
        showMessage(prompt);
      }, 2300);
    } else {
      stage = 'done';
      showMessage('Geschafft! Aus dem Hauch wird ein leiser Ton. Luftstrom und Druck bringen die Stimmlippen zum Schwingen.');
    }
  }

  [exhale, closure].forEach(input => input.addEventListener('change', checkSettings));
});

document.querySelectorAll('[data-cockpit-staccato-task]').forEach(cockpit => {
  const impulse = cockpit.querySelector('[data-display-exhale]');
  const closure = cockpit.querySelector('[data-display-closure]');
  const showMessage = setupCockpitFeedback(cockpit, cockpit.querySelector('[data-staccato-feedback]'));
  const pressureOutput = cockpit.querySelector('[data-pressure-output]');
  const next = cockpit.querySelector('[data-staccato-next]');
  const phases = Object.fromEntries([...cockpit.querySelectorAll('[data-staccato-phase]')]
    .map(phase => [phase.dataset.staccatoPhase, phase]));
  const folds = cockpit.querySelector('.cockpit-vocal-folds');
  let phase = 'prepare';
  let closureSetFirst = false;
  let impulseReducedFirst = false;

  cockpit.classList.add('is-awaiting-closure');

  function setPhase(next) {
    phase = next;
    Object.entries(phases).forEach(([key, element]) => {
      const phaseOrder = ['prepare', 'tone', 'release'];
      element.classList.toggle('is-current', key === phase);
      element.classList.toggle('is-complete', phase === 'done' || phaseOrder.indexOf(key) < phaseOrder.indexOf(phase));
    });
  }

  function isModerate(value) {
    return value >= 30 && value <= 60;
  }

  function updateFeedback() {
    const currentImpulse = impulse.valueAsNumber;
    const currentClosure = closure.valueAsNumber;

    if (phase === 'prepare') {
      if (currentClosure >= 90 && closureSetFirst && isModerate(currentImpulse)) {
        phase = 'prepare-complete';
        showMessage('Korrekt. Druck aufgebaut.');
        pressureOutput.classList.add('is-pulsing');
        next.hidden = false;
      } else if (currentClosure >= 90 && closureSetFirst) {
        showMessage('Guter Anfang. Jetzt einen moderaten Ausatemimpuls.');
      } else if (isModerate(currentImpulse)) {
        showMessage('Guter Anfang. Schließe jetzt die Stimmlippen und gib den Impuls danach erneut.');
      }
      return;
    }

    if (phase === 'tone') {
      if (currentClosure >= 20 && currentClosure <= 80) {
        phase = 'tone-complete';
        cockpit.classList.add('is-vibrating');
        folds.setAttribute('aria-label', 'Stimmlippen schwingen');
        showMessage('Korrekt. Der Druck ist aufgebaut. Luft strömt durch die schwingenden Stimmlippen und der Ton entsteht.');
        next.hidden = false;
      }
      return;
    }

    if (phase === 'release') {
      if (currentImpulse <= 10 && impulseReducedFirst && currentClosure <= 10) {
        cockpit.classList.remove('is-vibrating');
        cockpit.classList.add('is-correct', 'is-staccato-complete');
        folds.setAttribute('aria-label', 'Stimmlippen in Atemposition');
        setPhase('done');
        showMessage('Geschafft! Druck, Schwingung und Lautstärke fallen ab. Die Stimmlippen kehren in die Atemposition zurück.');
      } else if (currentImpulse <= 10 && impulseReducedFirst) {
        showMessage('Jetzt den Stimmlippenschluss lösen.');
      } else if (currentClosure <= 10) {
        showMessage('Nimm zuerst den Ausatemimpuls zurück. Löse danach den Stimmlippenschluss.');
      }
    }
  }

  next.addEventListener('click', () => {
    next.hidden = true;
    if (phase === 'prepare-complete') {
      pressureOutput.classList.remove('is-pulsing');
      setPhase('tone');
      impulse.disabled = true;
      showMessage('Phase 2 · Löse den vollständigen Schluss zu einer schwingungsfähigen Anpressung.');
      updateFeedback();
    } else if (phase === 'tone-complete') {
      setPhase('release');
      impulse.disabled = false;
      showMessage('Phase 3 · Nimm erst den Ausatemimpuls zurück und löse dann den Schluss.');
    }
  });

  closure.addEventListener('change', () => {
    if (phase === 'prepare' && closure.valueAsNumber >= 90 && impulse.valueAsNumber < 10) {
      closureSetFirst = true;
      impulse.disabled = false;
      cockpit.classList.remove('is-awaiting-closure');
    }
    if (phase === 'release' && closure.valueAsNumber <= 10 && impulse.valueAsNumber > 10) impulseReducedFirst = false;
    updateFeedback();
  });
  impulse.addEventListener('change', () => {
    if (phase === 'release' && impulse.valueAsNumber <= 10) {
      impulseReducedFirst = true;
      cockpit.classList.remove('is-vibrating');
      folds.setAttribute('aria-label', 'Stimmlippen geschlossen, ohne Schwingung');
    }
    updateFeedback();
  });

});

document.querySelectorAll('[data-cockpit-live-display]').forEach(screen => {
  const cockpit = screen.closest('.voice-cockpit');
  const status = screen.querySelector('[role="status"]');
  const exhale = cockpit.querySelector('[data-display-exhale]');
  const closure = cockpit.querySelector('[data-display-closure]');

  cockpit.querySelector('.cockpit-controls').addEventListener('input', ({ target: input }) => {
    let message;
    let meter;

    if (input.hasAttribute('data-display-on')) {
      message = input.checked ? input.dataset.displayOn : input.dataset.displayOff;
    } else if (input === exhale || input === closure) {
      const impulse = exhale.valueAsNumber;
      const closed = closure.valueAsNumber;
      const pressure = Math.round(impulse * closed / 100);
      message = `Modell · Luftstrom ${impulse - pressure} % · Luftdruck ${pressure} % · Lautstärke ${modeledVoiceVolume(impulse, closed)} %`;
    } else if (input.hasAttribute('data-display-pressure')) {
      meter = 'pressure';
      const pressure = input.valueAsNumber;
      message = `Luftstrom ${100 - pressure} % · Luftdruck ${pressure} %`;
    } else if (input.closest('[data-cockpit-dial]')?.querySelector('[data-volume-ramp]')) {
      meter = 'volume';
      message = `Lautstärke ${input.valueAsNumber} %`;
    }

    if (!message) return;
    if (meter) {
      screen.dataset.meter = meter;
      screen.style.setProperty('--screen-level', `${input.valueAsNumber}%`);
    } else {
      delete screen.dataset.meter;
    }
    if (status.textContent !== message) status.textContent = message;
  });
});

const cockpitInfoSource = document.querySelector('.voice-cockpit:has([data-cockpit-info-toggle])');

if (cockpitInfoSource) {
  const markers = new Map([...cockpitInfoSource.querySelectorAll('.cockpit-info-point')].map(marker => [
    marker.querySelector('template').dataset.cockpitMarker
      ?? marker.querySelector('template').content.querySelector('strong').textContent, marker
  ]));

  document.querySelectorAll('.voice-cockpit:not([data-cockpit-soft-onset-task]):not([data-cockpit-staccato-task]):not(:has([data-cockpit-info-toggle]))').forEach(cockpit => {
    const header = cockpit.querySelector('.cockpit-header');
    const title = header.querySelector('h5');
    const infoId = title.id + '-info';
    const heading = document.createElement('div');
    heading.className = 'cockpit-heading';
    title.before(heading);
    heading.append(cockpitInfoSource.querySelector('[data-cockpit-info-toggle]').cloneNode(true), title);

    const card = cockpitInfoSource.querySelector('.cockpit-info-card').cloneNode(false);
    card.id = infoId;
    cockpit.append(cockpitInfoSource.querySelector('.cockpit-info-sweep').cloneNode(false), card);

    function addMarker(anchor, name, description) {
      const marker = markers.get(name === 'Ausatemimpuls' ? 'Lautstärke'
        : name === 'Stimmlippenschluss' ? 'Luftstrom und Luftdruck' : name).cloneNode(true);
      const button = marker.querySelector('button');
      button.setAttribute('aria-controls', infoId);
      button.setAttribute('aria-label', `Info: ${name}`);
      const content = marker.querySelector('template').content;
      content.querySelector('strong').textContent = name;
      if (description) content.querySelector('p').textContent = description;
      if (name === 'Lautstärke') {
        content.querySelector('p').textContent = 'Der Regler steht dafür, wie leise oder laut du einen Ton singst.';
        const link = content.querySelector('a');
        link.href = 'kurs-gesang-fortfuehrung.html#klang';
        link.textContent = 'Zum Kapitel Klang ↗';
      }
      anchor.append(marker);
    }

    function wrapControl(control, className) {
      const wrapper = document.createElement('div');
      wrapper.className = className;
      control.before(wrapper);
      wrapper.append(control);
      return wrapper;
    }

    const power = cockpit.querySelector('[data-cockpit-power]');
    addMarker(wrapControl(power, 'cockpit-info-anchor'), 'Hauptschalter',
      power.disabled ? 'Diese Übung zeigt eine vorbereitete Einstellung. Das Mischpult ist dafür bereits eingeschaltet.' : null);
    addMarker(cockpit.querySelector('.cockpit-screen'), 'Display');

    cockpit.querySelectorAll('.cockpit-switch, .cockpit-dial').forEach(control => {
      const name = control.classList.contains('cockpit-switch') ? control.lastElementChild.textContent.trim()
        : control.firstElementChild.textContent.trim().replace('Luftstrom / Luftdruck', 'Luftstrom und Luftdruck');
      const wrapper = wrapControl(control, 'cockpit-info-slot');
      addMarker(wrapper, name, name === 'Luftstrom und Luftdruck'
        ? 'Drehst du Richtung Luftstrom, öffnet sich die dargestellte Stimmritze. Richtung Luftdruck schließen sich die Stimmlippen.' : null);
    });
  });
}

document.querySelectorAll('[data-cockpit-info-toggle]').forEach(button => {
  const cockpit = button.closest('.voice-cockpit, [data-cockpit-info-panel]');
  const points = cockpit.querySelectorAll('[data-cockpit-info-point]');
  const card = cockpit.querySelector('.cockpit-info-card');
  const sweep = cockpit.querySelector('.cockpit-info-sweep');
  let activePoint = null;
  let pinned = false;
  let hoverTimer;

  function closeCard() {
    window.clearTimeout(hoverTimer);
    activePoint?.setAttribute('aria-expanded', 'false');
    activePoint = null;
    pinned = false;
    card.hidden = true;
  }

  function scheduleClose() {
    if (pinned || card.contains(document.activeElement)) return;
    window.clearTimeout(hoverTimer);
    hoverTimer = window.setTimeout(closeCard, 220);
  }

  button.addEventListener('click', () => {
    const show = button.getAttribute('aria-pressed') !== 'true';
    button.setAttribute('aria-pressed', String(show));
    closeCard();
    sweep.hidden = !show;
    if (!show) {
      points.forEach(point => { point.parentElement.hidden = true; });
      return;
    }

    const buttonBounds = button.getBoundingClientRect();
    const originX = buttonBounds.left + buttonBounds.width / 2;
    const originY = buttonBounds.top + buttonBounds.height / 2;
    const panel = sweep.getBoundingClientRect();
    const x = originX - panel.left;
    const y = originY - panel.top;
    const radius = Math.hypot(Math.max(x, panel.width - x), Math.max(y, panel.height - y));
    const millisecondsPerPixel = 1.15;
    sweep.style.setProperty('--sweep-x', `${x}px`);
    sweep.style.setProperty('--sweep-y', `${y}px`);
    sweep.style.setProperty('--sweep-diameter', `${2 * radius}px`);
    sweep.style.setProperty('--sweep-time', `${radius * millisecondsPerPixel}ms`);

    points.forEach(point => {
      const marker = point.parentElement;
      marker.hidden = false;
      const target = point.getBoundingClientRect();
      const distance = Math.hypot(target.left - 15 - originX, target.top + 29 - originY);
      marker.style.setProperty('--cockpit-info-delay', `${distance * millisecondsPerPixel}ms`);
    });
  });

  function openCard(point) {
    closeCard();
    activePoint = point;
    point.setAttribute('aria-expanded', 'true');
    card.replaceChildren(point.nextElementSibling.content.cloneNode(true));
    card.hidden = false;
    const panel = cockpit.getBoundingClientRect();
    const marker = point.getBoundingClientRect();
    const x = marker.left + marker.width / 2 - panel.left - cockpit.clientLeft;
    const y = marker.top + marker.height / 2 - panel.top - cockpit.clientTop;
    const gap = 7;
    const maxLeft = cockpit.clientWidth - card.offsetWidth - gap;
    const right = x + gap;
    const left = x - card.offsetWidth - gap;
    const beside = right <= maxLeft || left >= gap;
    const cardLeft = right <= maxLeft ? right : Math.max(gap, Math.min(left, maxLeft));
    const cardTop = beside ? y - 12 : y + gap;
    card.style.setProperty('--cockpit-info-left', `${cardLeft}px`);
    card.style.setProperty('--cockpit-info-top', `${cardTop}px`);
  }

  points.forEach(point => {
    point.addEventListener('pointerenter', event => {
      if (event.pointerType === 'touch' || pinned) return;
      window.clearTimeout(hoverTimer);
      if (activePoint !== point) openCard(point);
    });
    point.addEventListener('pointerleave', () => {
      if (activePoint === point) scheduleClose();
    });
    point.addEventListener('click', () => {
      if (activePoint === point && pinned) {
        closeCard();
        return;
      }
      window.clearTimeout(hoverTimer);
      if (activePoint !== point) openCard(point);
      pinned = true;
      card.focus({ preventScroll: true });
    });
  });
  card.addEventListener('pointerenter', () => window.clearTimeout(hoverTimer));
  card.addEventListener('pointerleave', scheduleClose);

  cockpit.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !activePoint) return;
    activePoint.focus();
    closeCard();
    event.stopPropagation();
  });

  card.addEventListener('click', event => {
    if (!event.target.closest('a')) return;
    closeCard();
  });
});
