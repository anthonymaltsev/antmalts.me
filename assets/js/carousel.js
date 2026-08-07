// Carousel behaviour. Every query is scoped to its own root element, so any
// number of carousels can coexist on one page without interfering.
// Scrolling and swiping are handled natively by CSS scroll-snap; this only
// adds click zones, keyboard control and the counter.
(function () {
  document.querySelectorAll('[data-carousel]').forEach(init);

  function init(root) {
    const track = root.querySelector('[data-carousel-track]');
    if (!track) return;

    const slides = Array.from(track.children);
    if (slides.length < 2) return; // nothing to navigate

    const prev = root.querySelector('[data-carousel-prev]');
    const next = root.querySelector('[data-carousel-next]');
    const counter = root.querySelector('[data-carousel-counter]');
    const current = root.querySelector('[data-carousel-current]');
    let index = 0;

    function render() {
      if (current) current.textContent = String(index + 1);
      if (prev) prev.disabled = index === 0;
      if (next) next.disabled = index === slides.length - 1;
    }

    function go(to) {
      const i = Math.max(0, Math.min(to, slides.length - 1));
      // Commit the index synchronously. Smooth scrolling is asynchronous, so
      // waiting for the scroll handler would make a quick second click
      // recompute from a stale index and land on the same slide twice.
      index = i;
      render();
      // Measure the slide's true offset within the scroll container. Using
      // offsetLeft would depend on which ancestor happens to be positioned,
      // and i * clientWidth drifts because the rendered slide width isn't
      // exactly the track's client width.
      const left =
        slides[i].getBoundingClientRect().left -
        track.getBoundingClientRect().left +
        track.scrollLeft;
      track.scrollTo({
        left: left,
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'auto'
          : 'smooth',
      });
    }

    // Derive the active slide from scroll position, so native swiping and
    // trackpad scrolling keep the counter honest.
    let pending = false;
    track.addEventListener(
      'scroll',
      function () {
        if (pending) return;
        pending = true;
        requestAnimationFrame(function () {
          pending = false;
          // Whichever slide's centre is nearest the track's centre is the
          // active one. Dividing scrollLeft by clientWidth would accumulate
          // error, since a slide isn't exactly one client width wide.
          const trackRect = track.getBoundingClientRect();
          const centre = trackRect.left + trackRect.width / 2;
          let best = 0;
          let bestDist = Infinity;
          for (let i = 0; i < slides.length; i++) {
            const r = slides[i].getBoundingClientRect();
            const dist = Math.abs(r.left + r.width / 2 - centre);
            if (dist < bestDist) {
              bestDist = dist;
              best = i;
            }
          }
          if (best !== index) {
            index = best;
            render();
          }
        });
      },
      { passive: true }
    );

    if (prev) prev.addEventListener('click', () => go(index - 1));
    if (next) next.addEventListener('click', () => go(index + 1));

    root.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault(); // don't scroll the page while stepping through
      go(index + (e.key === 'ArrowRight' ? 1 : -1));
    });

    // Reveal the JS-only controls now that they actually do something.
    if (prev) prev.hidden = false;
    if (next) next.hidden = false;
    if (counter) counter.hidden = false;
    render();
  }
})();
