// Hero film: one outfit changed piece by piece, rendered from the studio's own 3D preview.
// It plays muted, inline and on a loop, unless the visitor prefers reduced motion (then the
// poster stays as a still with a Play button). The captions are HTML, timed to the film, and
// the film pauses while it is off screen or the tab is hidden. The pause control is always shown.
(function () {
  const root = document.querySelector('.film');
  if (!root) return;
  const video = root.querySelector('video');
  const caption = root.querySelector('.film-caption');
  const toggle = root.querySelector('.film-toggle');
  const start = root.querySelector('.film-start');
  if (!video || !caption || !toggle || !start) return;
  video.removeAttribute('controls'); // the native controls are the no-script fallback only

  // [from, to, step, text] in seconds (one loop is 14 s); the text breaks where the \n is
  const CUES = [
    [0, 1.3, '', 'Four pieces,\none outfit'],
    [1.3, 3.5, '1 of 4', 'Unzip\na sleeve'],
    [3.5, 6.0, '2 of 4', 'Zip on\nanother'],
    [6.0, 9.7, '3 of 4', 'Change\nthe length'],
    [9.7, 12.95, '4 of 4', 'Turn it\ninside out'],
    [13.4, 99, '', 'Four pieces,\none outfit'],
  ];
  // which face is out: side 2 from the middle of the turn until the light sweep back to the start.
  // 0 hides the label while the far sleeve passes under it and while the light sweep crosses.
  const sideAt = (t) => ((t >= 3.55 && t < 4.4) || (t >= 13.0 && t < 13.75) ? 0 : t >= 10.85 && t < 13.0 ? 2 : 1);
  const SIDES = { 1: 'Side 1 · statement', 2: 'Side 2 · matte' };

  const reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  let wanted = !reduce.matches; // the visitor's own choice wins once they make one
  let onScreen = true;
  const stepEl = caption.querySelector('.film-step');
  const lineEl = caption.querySelector('.film-line');
  const sideEl = root.querySelector('.film-side');
  let shown = CUES[0]; // already in the markup
  let side = 1;
  let swap = 0;

  // one caption fades out before the next fades in; never a crossfade
  function show(cue) {
    const same = cue && shown && cue[2] === shown[2] && cue[3] === shown[3]; // e.g. across the loop
    if (cue === shown || same) { shown = cue; return; }
    shown = cue;
    clearTimeout(swap);
    caption.classList.add('is-out');
    if (!cue) return;
    const put = () => { stepEl.textContent = cue[2]; lineEl.textContent = cue[3]; caption.classList.remove('is-out'); };
    if (reduce.matches) put(); else swap = setTimeout(put, 320);
  }
  function showSide(s) {
    if (s === side || !sideEl) return;
    side = s;
    sideEl.classList.toggle('is-out', !s);
    if (!s) return;
    sideEl.textContent = SIDES[s];
    sideEl.dataset.side = String(s);
  }
  const cueAt = (t) => CUES.find((c) => t >= c[0] && t < c[1]) || null;
  let raf = 0;
  function tick() { const t = video.currentTime; show(cueAt(t)); showSide(sideAt(t)); raf = requestAnimationFrame(tick); }

  function setState(s) {
    root.dataset.state = s;
    toggle.setAttribute('aria-label', s === 'playing' ? 'Pause the film' : 'Play the film');
  }
  function sync() {
    const go = wanted && onScreen && !document.hidden;
    if (go) {
      const p = video.play();
      // autoplay refused (for example in Low Power Mode): back to the still with its Play button
      if (p && p.catch) p.catch(() => { wanted = false; setState('still'); });
    } else if (!video.paused) video.pause();
  }
  video.addEventListener('play', () => { setState('playing'); cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); });
  // while paused, the caption still matches the frame on screen (after a pause or a seek)
  function settle() { const t = video.currentTime; show(cueAt(t) || CUES[0]); showSide(sideAt(t)); }
  video.addEventListener('pause', () => {
    cancelAnimationFrame(raf);
    if (!wanted) setState(root.dataset.state === 'still' ? 'still' : 'paused');
    settle();
  });
  video.addEventListener('seeked', () => { if (video.paused) settle(); });
  toggle.addEventListener('click', () => { wanted = video.paused; if (!wanted) setState('paused'); sync(); });
  start.addEventListener('click', () => { wanted = true; setState('playing'); toggle.focus(); sync(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((es) => { onScreen = es[es.length - 1].isIntersecting; sync(); }, { threshold: 0.15 }).observe(root);
  }
  document.addEventListener('visibilitychange', sync);
  if (reduce.addEventListener) {
    reduce.addEventListener('change', () => { if (reduce.matches) { wanted = false; video.pause(); setState('still'); } });
  }
  root.classList.add('is-ready');
  setState(wanted ? 'paused' : 'still');
  sync();
})();
