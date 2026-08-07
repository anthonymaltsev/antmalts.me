// Client-side tag filter for /posts/. Progressive enhancement: the chip bar
// ships hidden and is only revealed once this runs, so a no-JS reader never
// sees buttons that do nothing.
(function () {
  const bar = document.querySelector('[data-tag-filter]');
  const list = document.querySelector('[data-post-list]');
  if (!bar || !list) return;

  const empty = document.querySelector('[data-filter-empty]');
  const chips = Array.from(bar.querySelectorAll('.tag-chip'));
  const cards = Array.from(list.querySelectorAll('.post-card'));

  function apply(tag) {
    let shown = 0;
    for (const card of cards) {
      const match = tag === 'all' || card.dataset.tags.split(' ').includes(tag);
      card.hidden = !match;
      if (match) shown++;
    }
    for (const chip of chips) {
      chip.setAttribute('aria-pressed', String(chip.dataset.tag === tag));
    }
    if (empty) empty.hidden = shown > 0;
  }

  bar.addEventListener('click', function (e) {
    const chip = e.target.closest('.tag-chip');
    if (!chip) return;
    const tag = chip.dataset.tag;
    // replaceState, not pushState: filtering is a view toggle, not a navigation
    // step — it shouldn't take over the back button.
    history.replaceState(null, '', tag === 'all' ? location.pathname : '#' + tag);
    apply(tag);
  });

  // Read the shareable state out of the URL hash on load.
  const known = new Set(chips.map((c) => c.dataset.tag));
  const fromHash = decodeURIComponent(location.hash.slice(1));
  apply(known.has(fromHash) ? fromHash : 'all');
  bar.hidden = false;
})();
