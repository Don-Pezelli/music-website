document.querySelectorAll('.mock-content :is(figure.notation, .pentatonic-intro-scale-diagram)').forEach(figure => {
  const image = figure.querySelector('img[src^="assets/gitarre/"]');
  if (!image || image.getAttribute('src').includes('klaviatur')
    || figure.querySelector('.fretboard-orientation')) return;

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'button fretboard-orientation';
  button.textContent = 'Saitenansicht umdrehen';
  // The octave diagram follows the course setting without a separate control.
  const controls = figure.querySelector('.degree-controls');
  if (controls) controls.append(button);
  else if (figure.hasAttribute('data-inline-orientation')) figure.prepend(button);
  else if (!figure.hasAttribute('data-inline-points')) figure.before(button);

  const overlay = figure.querySelector('.pentatonic-intro-overlay');
  const overlayNotes = [...(overlay?.querySelectorAll('[data-extra-note]') ?? [])].map(group => {
    const y = Number(group.querySelector('circle').getAttribute('cy'));
    return { group, shift: 515 - 2 * y };
  });
  let flipped = false;

  function updateImage() {
    const current = image.getAttribute('src');
    const original = current.replace('-saiten-gespiegelt.svg', '.svg');
    const source = flipped ? original.replace('.svg', '-saiten-gespiegelt.svg') : original;
    if (source !== current) image.setAttribute('src', source);
    const link = image.closest('a[href]');
    if (link?.getAttribute('href') === current && source !== current) link.setAttribute('href', source);
  }

  bindCourseOrientation(button, value => {
    flipped = value;
    updateImage();
    overlayNotes.forEach(({group, shift}) => {
      group.setAttribute('transform', 'translate(0 ' + (flipped ? shift : 0) + ')');
    });
  });
  new MutationObserver(updateImage).observe(image, { attributes: true, attributeFilter: ['src'] });
});
