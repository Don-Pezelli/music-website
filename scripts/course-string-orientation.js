// One orientation for all diagrams, the animated hand and every song in this course.
const bindCourseOrientation = (() => {
  const key = document.documentElement.dataset.orientationKey || (document.querySelector('[data-spider]') ? 'gitarre-grundlagen:saiten-gespiegelt' : 'pentatonik-einstieg:saiten-gespiegelt');
  const views = new Map();
  let flipped = !document.querySelector('[data-spider]');
  try {
    const saved = localStorage.getItem(key);
    if (saved !== null) flipped = saved === 'true';
  } catch {}

  function toggle() {
    flipped = !flipped;
    try { localStorage.setItem(key, String(flipped)); } catch {}
    for (const [button, update] of views) {
      button.setAttribute('aria-pressed', String(flipped));
      update(flipped);
    }
  }

  return (button, update) => {
    views.set(button, update);
    button.title = 'Saitenansicht für den gesamten Kurs umdrehen';
    button.setAttribute('aria-pressed', String(flipped));
    button.addEventListener('click', toggle);
    update(flipped);
  };
})();

