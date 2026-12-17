(() => {
  const sources = new Map();

  function plainSource(source) {
    if (!sources.has(source)) {
      const request = fetch(source).then(response => {
        if (!response.ok) throw new Error('Griffbrett nicht verfügbar');
        return response.text();
      }).then(markup => {
        const svg = new DOMParser().parseFromString(markup, 'image/svg+xml').documentElement;
        if (svg.localName !== 'svg') throw new Error('Ungültiges Griffbrett');
        svg.querySelectorAll('circle').forEach(circle => {
          const fill = circle.getAttribute('fill');
          if (Number(circle.getAttribute('r')) >= 12 && fill && fill !== 'none') {
            circle.setAttribute('fill', '#000');
            circle.setAttribute('stroke', '#000');
          }
        });
        svg.querySelectorAll('text').forEach(text => {
          const x = Number(text.getAttribute('x'));
          const y = Number(text.getAttribute('y'));
          if (x >= 140 && y >= 104 && y <= 429 && !/Position/.test(text.textContent)) {
            text.remove();
          }
        });
        svg.querySelector('[mask="url(#finger-clearance)"]')?.removeAttribute('mask');
        return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
      }).catch(error => {
        sources.delete(source);
        throw error;
      });
      sources.set(source, request);
    }
    return sources.get(source);
  }

  document.querySelectorAll('.mock-content img[src^="assets/gitarre/"]').forEach(image => {
    if (image.hasAttribute('data-no-plain-toggle')) return;
    const file = image.getAttribute('src').split('/').pop();
    if (!/^(?:pentatonik-|[acg]-dur-tonleiter-|powerchords?-)/.test(file) || /-score(?:[.-])/.test(file)) return;

    const frame = image.parentElement;
    const figure = image.closest('figure') || frame;
    const preview = document.createElement('img');
    preview.className = 'plain-fretboard-preview';
    preview.hidden = true;
    frame.classList.add('plain-fretboard-frame');
    image.after(preview);

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'button plain-fretboard-toggle';
    button.textContent = 'Nur schwarze Punkte';
    button.setAttribute('aria-pressed', 'false');
    const controls = figure.querySelector('.degree-controls');
    if (controls) {
      button.title = 'Zwischen schwarzen Punkten und farbigen Beschriftungen wechseln';
      controls.append(button);
    }
    else if (figure.hasAttribute('data-inline-points')) figure.prepend(button);
    else figure.before(button);

    let revision = 0;
    async function update() {
      const current = ++revision;
      const enabled = button.getAttribute('aria-pressed') === 'true';
      if (!enabled) {
        preview.hidden = true;
        frame.classList.remove('is-plain-fretboard');
        return;
      }
      try {
        const source = await plainSource(image.src);
        if (current !== revision) return;
        preview.alt = image.alt;
        preview.src = source;
        preview.hidden = false;
        frame.classList.add('is-plain-fretboard');
      } catch {
        if (current !== revision) return;
        preview.hidden = true;
        frame.classList.remove('is-plain-fretboard');
        button.setAttribute('aria-pressed', 'false');
        button.textContent = 'Schwarz-Weiß-Ansicht erneut laden';
      }
    }

    button.addEventListener('click', () => {
      const enabled = button.getAttribute('aria-pressed') !== 'true';
      button.setAttribute('aria-pressed', String(enabled));
      button.textContent = enabled ? 'Farben und Beschriftung anzeigen' : 'Nur schwarze Punkte';
      update();
    });
    new MutationObserver(update).observe(image, { attributes: true, attributeFilter: ['src', 'alt'] });
  });
})();
