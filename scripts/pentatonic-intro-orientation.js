document.querySelectorAll('.mock-content :is(figure.notation, .pentatonic-intro-scale-diagram)').forEach(figure => {
  const image = figure.querySelector('img[src^="assets/gitarre/"]');
  if (!image || image.getAttribute('src').includes('klaviatur')
    || figure.querySelector('.fretboard-orientation')) return;

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'button fretboard-orientation';
  button.textContent = 'Saitenansicht umdrehen';
  button.setAttribute('aria-pressed', 'false');
  figure.before(button);

  const overlay = figure.querySelector('.pentatonic-intro-overlay');
  const overlayNotes = [...(overlay?.querySelectorAll('circle, text[data-letter]') ?? [])].map(note => {
    const attribute = note.localName === 'circle' ? 'cy' : 'y';
    const position = Number(note.getAttribute(attribute));
    const baseline = attribute === 'y' ? 5 : 0;
    return { note, attribute, position, mirroredPosition: 515 - position + 2 * baseline };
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

  button.addEventListener('click', () => {
    flipped = !flipped;
    button.setAttribute('aria-pressed', String(flipped));
    updateImage();
    overlayNotes.forEach(({note, attribute, position, mirroredPosition}) => {
      note.setAttribute(attribute, flipped ? mirroredPosition : position);
    });
  });
  new MutationObserver(updateImage).observe(image, { attributes: true, attributeFilter: ['src'] });
});
