(() => {
  function revealLinkedFaculty(fragment = window.location.hash, openBranch = false) {
    const hash = fragment.slice(1);
    if (!hash) return;
    let id;
    try {
      id = decodeURIComponent(hash);
    } catch {
      return;
    }

    const target = document.getElementById(id);
    const branch = target?.closest('.catalog-branch');
    if (!branch || (target === branch && !openBranch)) return;

    const faculty = branch.querySelector(':scope > .catalog-faculty');
    if (!faculty || faculty.open) return;

    faculty.open = true;
    target.scrollIntoView();
  }

  document.querySelectorAll('.branch-navigation a[href^="#"]').forEach(link => {
    link.addEventListener('click', () => revealLinkedFaculty(link.hash, true));
  });
  window.addEventListener('hashchange', () => revealLinkedFaculty());
  revealLinkedFaculty();
})();
