(() => {
  const groups = new Map();
  for (const card of document.querySelectorAll('[data-practice]')) {
    const key = card.dataset.practice;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(card);
  }
  const rules = createRulesDialog();
  let crownIndex = 0;
  for (const cards of groups.values()) setupPractice(cards);
  for (const panel of document.querySelectorAll('.practice-note:not([data-practice])')) {
    panel.append(createCrown());
  }

  function createRulesDialog() {
    const source = document.querySelector('aside.music-principles');
    const dialog = document.createElement('dialog');
    dialog.className = 'music-principles';
    dialog.id = 'practice-rules';
    dialog.innerHTML = source.innerHTML;
    dialog.querySelector('p').id = 'practice-rules-title';
    dialog.setAttribute('aria-labelledby', 'practice-rules-title');
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'principles-close';
    close.textContent = 'Zurück zur Übung';
    close.onclick = () => dialog.close();
    dialog.append(close);
    document.querySelector('.mock-content').append(dialog);
    return dialog;
  }

  function createCrown() {
    const id = 'practice-crown-' + ++crownIndex;

    const crown = document.createElement('button');
    crown.type = 'button';
    crown.className = 'principles-trigger';
    crown.title = 'Prinzipien des Übens anzeigen';
    crown.setAttribute('aria-label', crown.title);
    crown.setAttribute('aria-haspopup', 'dialog');
    crown.setAttribute('aria-controls', rules.id);
    crown.innerHTML = `<svg width="44" height="44" viewBox="0 0 56 60" aria-hidden="true">
      <defs><linearGradient id="${id}-gold" x2="0.35" y2="1">
        <stop stop-color="#fff5aa"/><stop offset=".48" stop-color="#ffc944"/>
        <stop offset="1" stop-color="#c18111"/></linearGradient></defs>
      <defs>
        <linearGradient id="${id}-parchment">
          <stop stop-color="#dfad52"/><stop offset=".18" stop-color="#fff0bd"/>
          <stop offset=".65" stop-color="#fff8d8"/><stop offset="1" stop-color="#ebc376"/>
        </linearGradient>
      </defs>
      <g stroke="#895713" stroke-width="1.6" stroke-linejoin="round">
        <path d="M12 17H48Q55 17 53 26H43V51Q43 57 37 57H9L12 25Z" fill="#cc8c2c"/>
        <path d="M8 23Q8 17 14 17H48Q43 17 43 23V51L39 56H8Q13 55 13 49V23Z" fill="url(#${id}-parchment)"/>
        <path d="M8 23H13V29H8Q3 29 3 23Q3 17 10 17H15Q8 17 8 23Z" fill="#ffe59a"/>
        <path d="M4 47H36Q34 56 40 56H10Q3 56 4 47Z" fill="url(#${id}-gold)"/>
      </g>
      <path d="M19 30H37M19 35H37M19 40H31" stroke="#996521" stroke-width="2.2" stroke-linecap="round"/>
      <g transform="translate(11 -1) scale(.7)">
      <g fill="url(#${id}-gold)" stroke="#98600e" stroke-width="1.5" stroke-linejoin="round">
        <path d="M5 15 16 22 24 8 32 22 43 15 38 33H10Z"/>
        <rect x="10" y="34" width="28" height="5" rx="2"/>
        <circle cx="5" cy="14" r="2.5"/><circle cx="24" cy="7" r="3"/><circle cx="43" cy="14" r="2.5"/>
      </g>
      <path d="M24 18 28 24 24 30 20 24Z" fill="#227254" stroke="#fff1a7" stroke-width="1.5"/>
      <path d="M11 23 14 30H18M37 23 34 30H30" fill="none" stroke="#ffe997" stroke-width="2"/>
      </g>
    </svg>`;
    crown.onclick = () => rules.showModal();
    return crown;
  }

  function setupPractice(cards) {
    const panel = cards[0];
    const solution = panel.dataset.reveal && document.getElementById(panel.dataset.reveal);
    const diagram = solution || (panel.dataset.practice === 'octave' && document.querySelector('[data-inline-points]'));
    const heading = panel.querySelector('h3');
    const crown = createCrown();
    const steps = cards.map(card => [...card.children].filter(node => node !== heading));
    cards.slice(1).forEach(card => card.remove());

    const actions = document.createElement('div');
    actions.className = 'octave-actions';
    const progress = document.createElement('span');
    progress.setAttribute('role', 'status');
    const button = document.createElement('button');
    button.type = 'button';
    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'practice-back';
    back.textContent = '← Zurück';
    const buttons = document.createElement('div');
    buttons.append(back, button);
    actions.append(progress, buttons);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const smoothReveal = panel.hasAttribute('data-smooth-reveal') && solution && panel.animate;
    let index = 0;
    let busy = false;

    function render() {
      const complete = index === steps.length;
      const badge = document.createElement('strong');
      badge.className = 'practice-letter';
      badge.textContent = '✓';
      const message = document.createElement('p');
      message.textContent = 'Geschafft! Du hast alle Aufgaben dieser Übung abgeschlossen.';
      panel.replaceChildren(heading, ...(complete ? [badge, message] : steps[index]), actions);
      panel.append(crown);
      progress.textContent = complete ? steps.length + ' von ' + steps.length + ' erledigt' : 'Aufgabe ' + (index + 1) + ' von ' + steps.length;
      back.disabled = index === 0;
      button.textContent = complete ? 'Wiederholen' : '✓ Erledigt';
      if (diagram) diagram.hidden = index === 0;
    }

    function celebrate() {
      if (reduce.matches || !button.animate) return;
      for (let i = 0; i < 14; i++) {
        const piece = document.createElement('i');
        piece.style.background = ['#1b8352', '#71cc71', '#36aa7d'][i % 3];
        button.append(piece);
        const x = (i - 6.5) * 9;
        const y = -55 - (i * 13 % 40);
        piece.animate([
          {transform: 'translateY(0)', opacity: 0},
          {transform: 'translate(' + x + 'px,' + y + 'px) rotate(140deg)', opacity: 1, offset: .55},
          {transform: 'translate(' + x + 'px,' + (y + 28) + 'px) rotate(280deg)', opacity: 0}
        ], {duration: 520, easing: 'ease-out'}).onfinish = () => piece.remove();
      }
      panel.animate([{backgroundColor: '#c4efd2'}, {backgroundColor: '#f0f7f1'}], 520);
    }

    button.addEventListener('click', async () => {
      if (busy) return;
      busy = true;
      if (index < steps.length) {
        celebrate();
        const reveal = smoothReveal && index === 0 && !reduce.matches;
        await new Promise(resolve => setTimeout(resolve, reduce.matches ? 180 : reveal ? 320 : 540));
        if (reveal) {
          await panel.animate([{opacity: 1}, {opacity: 0}], {duration: 160, easing: 'ease-in'}).finished;
        }
        index++;
      } else index = 0;
      await showStep();
      busy = false;
    });
    back.addEventListener('click', () => {
      if (busy || index === 0) return;
      index--;
      showStep();
    });

    function showStep() {
      const reveal = smoothReveal && solution.hidden && index === 1 && !reduce.matches;
      render();
      const first = panel.querySelector('p, .practice-steps');
      first.tabIndex = -1;
      first.focus({preventScroll: true});
      if (reveal) {
        const top = solution.getBoundingClientRect().top;
        if (top > 36 || top < 12) solution.scrollIntoView({block: 'start', behavior: 'smooth'});
        const easing = 'cubic-bezier(.22, 1, .36, 1)';
        solution.animate([
          {opacity: 0, transform: 'translateY(12px)'},
          {opacity: 1, transform: 'translateY(0)'}
        ], {duration: 400, easing});
        const next = panel.animate([
          {opacity: 0, transform: 'translateY(16px)'},
          {opacity: 1, transform: 'translateY(0)'}
        ], {duration: 380, delay: 100, fill: 'backwards', easing});
        return next.finished;
      }
      if (panel.dataset.practice === 'major-scale' || panel.dataset.practice === 'fill') return;
      const start = solution && !solution.hidden ? solution : panel;
      if (start.getBoundingClientRect().top < 0) start.scrollIntoView({block: 'start', behavior: 'instant'});
    }
    render();
  }
})();
