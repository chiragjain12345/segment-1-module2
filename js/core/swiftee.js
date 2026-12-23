/* Swiftee, the course mascot: sprite sheets of 256 px cells, played at 20 frames a second.
   Swiftee(el, 'flapping', 'blinking') plays 'flapping' once, then loops 'blinking'.
   The element's width sets the size. Reduced motion: a still frame. Elements that leave the page stop by themselves. */
(function () {
  'use strict';
  const CLIPS = {
    reading: { cols: 6, frames: 30 },
    thinking: { cols: 7, frames: 47 },
    blinking: { cols: 7, frames: 40 },
    flapping: { cols: 6, frames: 27 },
    celebrating: { cols: 8, frames: 50 },
    happy: { cols: 7, frames: 40 }
  };
  const DIR = 'assets/swiftee/';
  const live = new Map();
  let timer = 0;

  function draw(el, p) {
    const c = CLIPS[p.clip]; if (!c) return;
    const size = el.clientWidth || 64;
    el.style.backgroundImage = `url("${DIR}swiftee_${p.clip}@1x.webp")`;
    el.style.backgroundRepeat = 'no-repeat';
    el.style.backgroundSize = `${c.cols * size}px auto`;
    el.style.backgroundPosition = `${-(p.f % c.cols) * size}px ${-Math.floor(p.f / c.cols) * size}px`;
  }
  function tick() {
    live.forEach((p, el) => {
      if (!el.isConnected) { live.delete(el); return; }
      const c = CLIPS[p.clip];
      if (++p.f >= c.frames) { p.f = 0; if (p.then) { p.clip = p.then; p.then = null; } }
      draw(el, p);
    });
    if (!live.size) { clearInterval(timer); timer = 0; }
  }
  function Swiftee(el, clip, then) {
    if (!el || !CLIPS[clip]) return el;
    el.classList.add('swiftee');
    el.setAttribute('aria-hidden', 'true');
    let p = live.get(el);
    if (!p) { p = { clip, then: then || null, f: 0 }; live.set(el, p); }
    else { if (p.clip !== clip) { p.clip = clip; p.f = 0; } p.then = then || null; }
    requestAnimationFrame(() => draw(el, p));
    draw(el, p);
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || /[?&]selftest=1/.test(location.search)) { live.delete(el); return el; }
    if (!timer) timer = setInterval(tick, 50);
    return el;
  }
  /** A new span playing a clip. */
  Swiftee.make = (clip, then, cls) => Swiftee(Object.assign(document.createElement('span'), { className: cls || '' }), clip, then);
  window.Swiftee = Swiftee;
})();
