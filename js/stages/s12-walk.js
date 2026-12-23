/* Stage 1.2 · Photography walk and recall. The camera is simulated inside the illustration (no device camera). */
(function () {
  const A = window.SEG1_ACTIVITIES = window.SEG1_ACTIVITIES || {};
  const { h, btn, icon, clamp, reducedMotion } = window.U;
  const M = window.SEG1_MANIFEST, L = window.SEG1_LOGIC;

  const distinct = st => new Set(st.captures.map(c => c.key));
  const missingSigns = st => { const d = distinct(st); return M.SIGN_ORDER.filter(k => !d.has(k)); };

  A.camera = function (ctx) {
    const s = ctx.screen, st = ctx.st, place = s.place, P = M.PLACES[place];
    ctx.layout({ mode: 'scene', panel: 'none', caption: 'top-left', camera: true });
    const f = ctx.frame(P.asset);
    const a = f.asset, size = P.finder;
    const memo = st.substep['finder-' + place];
    let pos = memo ? memo.slice() : [a.w * 0.62 - size / 2, a.h * 0.45 - size / 2];

    // Debug outlines for hotspot checks (dev panel → Show hotspots).
    M.SIGN_ORDER.filter(k => M.SIGNS[k].place === place).forEach(k => f.place(h('span', { class: 'hotspot-debug', title: k }), M.SIGNS[k].rect));
    Object.keys(M.OTHERS).filter(k => M.OTHERS[k].place === place).forEach(k => f.place(h('span', { class: 'hotspot-debug other', title: k }), M.OTHERS[k].rect));

    const finder = h('div', { class: 'finder', tabindex: '0', role: 'button', 'data-test': 'finder',
      'aria-label': 'Camera viewfinder. Use the arrow keys to move it. Press Space to take a photo.' },
      h('span', { class: 'fc tl' }), h('span', { class: 'fc tr' }), h('span', { class: 'fc bl' }), h('span', { class: 'fc br' }), h('span', { class: 'f-cross' }));
    f.layer.append(finder);
    const flash = h('div', { class: 'flash' }); f.el.append(flash);
    const setPos = (x, y, anim) => {
      pos = [clamp(x, 0, a.w - size), clamp(y, 0, a.h - size)];
      finder.classList.toggle('glide', !!anim);
      Object.assign(finder.style, window.Scene.pct([pos[0], pos[1], size, size], a));
      st.substep['finder-' + place] = pos.slice();
    };
    setPos(pos[0], pos[1]);

    /* Pointer: drag the finder, or tap the scene to move it there. */
    let drag = null;
    finder.addEventListener('pointerdown', e => {
      e.preventDefault(); finder.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, start: f.toNatural(e.clientX, e.clientY), pos: pos.slice() };
      finder.classList.add('dragging');
    });
    finder.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const p = f.toNatural(e.clientX, e.clientY);
      setPos(drag.pos[0] + p[0] - drag.start[0], drag.pos[1] + p[1] - drag.start[1]);
    });
    const endDrag = () => { if (drag) { drag = null; finder.classList.remove('dragging'); ctx.save(); } };
    finder.addEventListener('pointerup', endDrag); finder.addEventListener('pointercancel', endDrag);
    f.el.addEventListener('click', e => {
      if (e.target.closest('.finder')) return;
      const p = f.toNatural(e.clientX, e.clientY);
      setPos(p[0] - size / 2, p[1] - size / 2, true); finder.focus({ preventScroll: true });
    });
    finder.addEventListener('keydown', e => {
      const step = e.shiftKey ? 60 : 20;
      const k = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
      if (k) { e.preventDefault(); setPos(pos[0] + k[0], pos[1] + k[1]); }
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); shoot(); }
    });

    /* HUD: instruction (caption), count + mini-map, camera roll, shutter. */
    const countEl = h('span', { class: 'count-num', 'data-test': 'photo-count' });
    const mapEl = h('nav', { class: 'minimap', 'aria-label': 'Places on the walk' });
    const roll = h('button', { type: 'button', class: 'roll', 'aria-label': 'Open camera roll', 'data-test': 'roll', onclick: () => window.UI.openPanel('signs') });
    const shutter = h('button', { type: 'button', class: 'shutter', 'aria-label': 'Take photo', 'data-test': 'shutter', onclick: () => shoot() }, h('span'));
    const fb = h('div', { class: 'cam-fb', role: 'status', 'aria-live': 'polite' });
    ctx.hud.append(
      h('div', { class: 'cam-top' }, h('div', { class: 'cam-count' }, icon('camera'), h('span', null, 'Photos: '), countEl), mapEl),
      h('div', { class: 'cam-bottom' }, roll, h('div', { class: 'shutter-wrap' }, shutter, fb), h('div', { class: 'cam-spacer' })));

    function drawHud() {
      countEl.textContent = distinct(st).size;
      mapEl.innerHTML = '';
      M.PLACE_ORDER.forEach((p, i) => {
        const total = M.SIGN_ORDER.filter(k => M.SIGNS[k].place === p).length;
        const got = M.SIGN_ORDER.filter(k => M.SIGNS[k].place === p && distinct(st).has(k)).length;
        const target = M.PLACES[p].screen;
        const reachable = p === place || st.completed[target] || st.completed[s.id] || st.substep['finder-' + p];
        mapEl.append(h('button', { type: 'button', class: 'mm-room' + (p === place ? ' here' : ''), 'aria-current': p === place ? 'location' : null, disabled: reachable ? null : true,
          onclick: () => { if (p !== place) window.SEG1_APP.go(target, { push: true }); } },
          h('span', { class: 'mm-n' }, i + 1), h('span', { class: 'mm-name' }, M.PLACES[p].name), h('span', { class: 'mm-got' }, `${got}`)));
      });
      roll.innerHTML = '';
      const last = st.captures.concat(st.others).sort((x, y) => (y.t || 0) - (x.t || 0)).slice(0, 3);
      if (!last.length) roll.append(h('span', { class: 'roll-empty' }, icon('album')));
      last.reverse().forEach(e => roll.append(window.Scene.photo(e)));
    }
    drawHud();

    const say = (msg, type) => { fb.className = 'cam-fb ' + (type || ''); fb.textContent = msg; fb.classList.remove('show'); void fb.offsetWidth; fb.classList.add('show'); };

    function shoot() {
      flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go');
      window.SFX.shutter();
      const rect = [Math.round(pos[0]), Math.round(pos[1]), size, size];
      const res = L.evaluateShot(place, rect, distinct(st), new Set(st.others.map(o => o.key)));
      const late = st.guess != null;
      if (res.type === 'new') {
        const cap = { id: 'cap-' + (st.captures.length + 1) + '-' + Date.now().toString(36), key: res.key, place, rect, t: Date.now(), source: 'captured' };
        if (late) cap.late = true;
        st.captures.push(cap); ctx.save();
        flyToRoll(cap);
        say(s.feedback.saved, 'good'); window.SFX.good();
        onCapture(res.key);
      } else if (res.type === 'duplicate') say('You already have a photo of this sign.', 'info');
      else if (res.type === 'other') { const o = { id: 'oth-' + Date.now().toString(36), key: res.key, place, rect, t: Date.now() }; st.others.push(o); ctx.save(); flyToRoll(o); say('Photo saved.', 'good'); }
      else if (res.type === 'otherDuplicate') say('This photo is already saved.', 'info');
      else if (res.type === 'partial') say(s.feedback.partial || 'Get the whole sign in the picture.', 'hint');
      else say('No sign in the picture. Move the camera over a sign.', 'hint');
      drawHud();
    }
    function flyToRoll(entry) {
      const ph = window.Scene.photo(entry, { cls: 'fly' });
      const fr = finder.getBoundingClientRect(), rr = roll.getBoundingClientRect();
      Object.assign(ph.style, { position: 'fixed', left: fr.left + 'px', top: fr.top + 'px', width: fr.width + 'px', zIndex: 50 });
      document.body.append(ph);
      if (reducedMotion()) { ph.remove(); return; }
      requestAnimationFrame(() => {
        ph.style.transform = `translate(${rr.left - fr.left}px, ${rr.top - fr.top}px) scale(${Math.max(0.15, rr.height / fr.height)})`;
        ph.style.opacity = '0.4';
      });
      ctx.scope.timeout(() => ph.remove(), 520);
    }

    /* Navigation */
    const placeIdx = M.PLACE_ORDER.indexOf(place);
    function onCapture() {
      if (s.guided && !st.completed[s.id]) { ctx.complete(); ctx.continueBtn(); finder.classList.remove('guide'); }
    }
    if (s.guided) {
      if (st.completed[s.id]) ctx.continueBtn();
      else ctx.primary('Continue', () => {}, { disabled: true });
    } else {
      ctx.secondary(placeIdx > 0 ? btn('Back', { icon: 'back', test: 'place-back', onClick: () => { ctx.complete(); window.SEG1_APP.back(); } }) : null);
      ctx.primary(s.text.next, async () => {
        ctx.complete();
        if (place === 'meeting') {
          const miss = missingSigns(st);
          if (miss.length) {
            const c = await window.UI.ask({ title: 'Finish the walk?', body: s.feedback.missed, buttons: [{ id: 'look', label: 'Look again', kind: 'primary' }, { id: 'go', label: 'Continue' }] });
            if (c === 'look') { const first = M.SIGNS[miss[0]].place; window.SEG1_APP.go(M.PLACES[first].screen, { push: true }); return; }
            if (c !== 'go') return;
          }
        }
        ctx.next();
      }, { test: 'next-place', icon: place === 'meeting' ? 'check' : 'next' });
    }

    /* Intro and the one guided camera movement over the No Smoking sign (1.2.1). */
    ctx.say(s.cues.intro).then(() => {});
    if (s.guided && !st.completed[s.id]) {
      const t = M.SIGNS.E1.rect;
      setPos(a.w * 0.55, a.h * 0.35);
      ctx.scope.timeout(() => {
        finder.classList.add('guide');
        setPos(t[0] + t[2] / 2 - size / 2, t[1] + t[3] / 2 - size / 2, true);
        ctx.scope.timeout(() => { shutter.classList.add('pulse'); say('Now take the photo.', 'info'); }, reducedMotion() ? 0 : 1300);
      }, window.Audio_.fast ? 10 : 900);
    }
    ctx.test = { setPos, shoot, get pos() { return pos; }, size };
    window.__camera = ctx.test;
  };

  /* 1.2.6 Recall and reflect */
  A.recall = function (ctx) {
    const s = ctx.screen, st = ctx.st;
    ctx.board('A15');
    ctx.layout({ mode: 'board', panel: 'center', caption: 'top' });
    // Freeze the distinct count before the guess.
    if (st.guess == null) { st.frozenCount = distinct(st).size; ctx.save(); }
    let step = ctx.sub() || (st.guess == null ? 'guess' : (st.prediction ? 'done' : 'roll'));

    function go(next) { step = next; ctx.sub(next); draw(); }
    function draw() {
      ctx.feedback(null);
      if (step === 'guess') return guess();
      if (step === 'reveal') return reveal();
      if (step === 'roll') return rollView();
      return predict();
    }

    function guess() {
      let val = st.guess != null ? st.guess : null;
      const big = h('output', { class: 'dial-value', 'aria-live': 'polite' }, val == null ? '–' : val);
      const dial = h('div', { class: 'dial', role: 'radiogroup', 'aria-label': 'Number of signs' });
      for (let n = 0; n <= 20; n++) {
        const b = h('button', { type: 'button', role: 'radio', class: 'dial-n', 'aria-checked': String(val === n), tabindex: (val === n || (val == null && n === 0)) ? '0' : '-1', 'data-n': n, 'data-test': 'dial-' + n,
          onclick: () => pick(n) }, String(n));
        dial.append(b);
      }
      dial.addEventListener('keydown', e => {
        const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
        if (d) { e.preventDefault(); pick(clamp((val == null ? 0 : val) + d, 0, 20), true); }
      });
      function pick(n, focus) {
        val = n; big.textContent = n;
        dial.querySelectorAll('.dial-n').forEach(b => { const on = +b.dataset.n === n; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); if (on) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' }); });
        primary.disabled = false;
      }
      ctx.panel(h('div', { class: 'card-narrow center-text' }, h('h2', null, s.text.guess), big, dial));
      const primary = ctx.primary('Save my answer', async () => {
        st.guess = val; ctx.save();
        await ctx.say(s.cues.check, { noReplay: true });
        if (ctx.scope.alive) go('reveal');
      }, { disabled: val == null, test: 'save-guess', icon: 'check' });
      ctx.say(s.cues.guess);
    }

    function reveal() {
      if (!st.countRevealed) { st.countRevealed = true; ctx.save(); }
      const close = L.isCloseGuess(st.guess, st.frozenCount);
      ctx.panel(h('div', { class: 'card-narrow center-text' },
        h('p', { class: 'muted' }, `Your answer: ${st.guess}`),
        h('div', { class: 'count-reveal' }, h('span', { class: 'big-num', 'data-test': 'frozen-count' }, String(st.frozenCount)), h('span', null, st.frozenCount === 1 ? 'sign photographed' : 'signs photographed'))));
      ctx.feedback(close ? s.feedback.close : s.feedback.other, close ? 'good' : 'info');
      ctx.primary('Open camera roll', () => go('roll'), { icon: 'album', test: 'open-roll' });
    }

    function rollView() {
      // Supply missed signs only after the count is revealed. Provenance is kept.
      const miss = missingSigns(st).filter(k => !st.supplied.some(x => x.key === k));
      if (miss.length) { miss.forEach(k => st.supplied.push({ key: k, place: M.SIGNS[k].place, rect: window.Scene.signRect(k), source: 'supplied', isNew: true })); ctx.save(); }
      const body = h('div', { class: 'roll-view' });
      M.PLACE_ORDER.forEach(p => {
        const items = st.captures.filter(c => c.place === p).concat(st.supplied.filter(x => x.place === p));
        body.append(h('section', { class: 'roll-place' }, h('h3', null, M.PLACES[p].name), h('div', { class: 'album-grid' }, items.map(e => window.Scene.photo(e, { caption: true })))));
      });
      if (st.others.length) body.append(h('section', { class: 'roll-place' }, h('h3', null, 'Other Photos'), h('div', { class: 'album-grid' }, st.others.map(e => window.Scene.photo(e, { caption: true })))));
      ctx.panel(h('h2', null, 'Your camera roll'), st.supplied.length ? h('p', { class: 'muted' }, `Signs marked New were missed on the walk. You photographed ${st.frozenCount}.`) : null, body);
      ctx.primary('Continue', () => go('predict'), { test: 'roll-continue' });
    }

    function predict() {
      const note = h('div', { class: 'sticky big' }, h('h2', null, s.text.predict));
      const saved = h('p', { class: 'sticky-text' });
      const voice = ctx.voice({ placeholder: 'signs help us …', stem: s.text.stem, multiline: false, onSubmit: (t, m) => {
        st.prediction = m.hasTranscript ? t.replace(/^i think\s*/i, '') : '(spoken prediction)';
        st.notes.prediction = true; ctx.save();
        saved.textContent = 'I think ' + st.prediction;
        ctx.feedback(s.feedback.saved, 'good');
        ctx.complete(); ctx.continueBtn();
      } });
      if (st.prediction) { saved.textContent = 'I think ' + st.prediction; }
      note.append(saved);
      ctx.panel(h('div', { class: 'card-narrow' }, note, voice.el));
      if (st.prediction) { ctx.feedback(s.feedback.saved, 'good'); ctx.continueBtn(); } else ctx.primary('Continue', () => {}, { disabled: true });
      ctx.say(s.cues.predict);
    }
    draw();
  };
})();
