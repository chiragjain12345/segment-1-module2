/* App shell and data-driven router. */
(function () {
  const { h, $, btn, icon, fill, Scope } = window.U;
  const M = window.SEG1_MANIFEST, L = window.SEG1_LOGIC, Store = window.Store;
  const { SCREENS, STAGES } = window.SEG1_SCREENS;
  const CFG = window.SEG1_CONFIG;
  const params = new URLSearchParams(location.search);
  const Activities = window.SEG1_ACTIVITIES = window.SEG1_ACTIVITIES || {};

  const refs = {};
  let current = null, scope = null;

  let resolveReady;
  const App = {
    ready: new Promise(r => { resolveReady = r; }),
    screens: SCREENS,
    byId: id => SCREENS.find(s => s.id === id),
    visible() { return L.visibleScreens(SCREENS, Store.state.route.enableStage15); },
    screenBySign: signId => SCREENS.find(s => s.signId === signId),
    get current() { return current; },

    async init() {
      await Store.load();
      const st = Store.state;
      if (params.get('route') === 'expanded') st.route.enableStage15 = true;
      if (params.get('route') === 'default') st.route.enableStage15 = false;
      if (params.get('seed')) this.seedDemo(params.get('seed'));
      Object.assign(refs, {
        app: $('#app'), stage: $('#stage'), viewport: $('#viewport'), backdrop: $('#backdrop'), dock: $('#dock'),
        caption: $('#caption'), capSpeaker: $('#cap-speaker'), capText: $('#cap-text'), panel: $('#panel'), hud: $('#hud'),
        actions: $('#actions'), secondary: $('#secondary'), primary: $('#primary-slot'),
        stageLabel: $('#stage-label'), title: $('#screen-title'), bar: $('#progress-bar'), count: $('#progress-count'), progress: $('#progress')
      });
      this.bindHeader();
      Window_bindKeys();
      if (Store.memoryOnly) window.UI.toast('Your browser is not saving progress. It is kept in memory until you close this page.', 'warn');
      window.Audio_.setMuted(st.audioMuted);
      this.syncMute();
      const startId = params.get('screen') || st.screen;
      if (params.get('nostart') || params.get('selftest')) { window.Audio_.unlock(); this.go(this.valid(startId), { push: false }); }
      else this.showPath();
      if (params.get('dev')) $('#dev-btn').hidden = false;
      resolveReady();
    },

    valid(id) {
      const vis = this.visible();
      if (id && this.byId(id) && this.byId(id).stage === '1.5' && !Store.state.route.enableStage15) return '1.6.1';
      return vis.find(s => s.id === id) ? id : vis[0].id;
    },

    /** Learning path: the segment's stages on the left, the chosen stage on the right (Segment 5's look). */
    showPath(focusStage) {
      const st = Store.state, vis = this.visible();
      const old = document.querySelector('.path'); if (old) old.remove();
      const keys = [...new Set(vis.map(s => s.stage))];
      const at = vis.find(s => s.id === st.screen);
      const info = keys.map(k => {
        const scr = vis.filter(s => s.stage === k);
        const done = scr.filter(s => st.completed[s.id]).length;
        return { k, meta: STAGES[k], scr, done, all: done === scr.length };
      });
      const firstOpen = Math.max(0, info.findIndex(i => !i.all));
      const reach = Math.max(info.every(i => i.all) ? info.length - 1 : firstOpen, at ? keys.indexOf(at.stage) : 0);
      info.forEach((i, n) => { i.locked = n > reach && !i.all; i.current = n === reach; i.started = i.done > 0 || (at && at.stage === i.k && st.history.length > 0); });
      let chosen = keys.includes(focusStage) && !info[keys.indexOf(focusStage)].locked ? focusStage : keys[reach];
      const inLesson = !!current;
      const minutes = i => Math.max(2, Math.round(i.scr.length * 1.5));
      const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="${d}"/></svg>`;

      const ov = h('div', { class: 'path', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'road-seg' });
      const road = h('div', { class: 'road' });
      const list = h('ol', { class: 'road__list', id: 'nodes' });
      const card = h('aside', { class: 'road__card', 'aria-live': 'polite' });

      function label(i) {
        if (i.all) return 'Done';
        if (i.locked) return 'Locked';
        if (i.current) return i.started ? 'In progress' : 'Up next';
        return '';
      }
      function hero(i) {
        const startLabel = i.all ? 'Review' : (i.started ? 'Continue' : 'Start');
        const start = h('button', { type: 'button', class: 'road__start', 'data-test': 'start', onclick: () => open(i) },
          h('span', { class: 'road__disc', html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 5l12 7-12 7z"/></svg>' }), h('span', null, startLabel));
        const anyProgress = Object.keys(st.completed).length > 0 || st.history.length > 0;
        const art = h('div', { class: 'road__art' }, window.Scene.img(i.meta.art || 'A19', '', ''));
        const img = art.querySelector('img'); if (img) img.style.objectPosition = i.meta.pos || '50% 50%';
        return h('div', { class: 'road__hero' },
          h('p', { class: 'road__chip' + (i.all ? ' is-done' : '') }, i.all ? `Stage ${i.k} · Done` : `Stage ${i.k} · ${i.meta.kind || 'Practise'}`),
          h('h2', { class: 'road__name' }, i.meta.title),
          h('p', { class: 'road__desc' }, i.meta.desc || ''),
          h('ul', { class: 'road__facts' },
            h('li', null, h('b', null, String(i.scr.length)), h('span', null, i.scr.length === 1 ? 'screen' : 'screens')),
            h('li', null, h('b', null, `${minutes(i)} min`), h('span', null, 'about'))),
          h('div', { class: 'road__actions' }, start,
            anyProgress ? h('button', { type: 'button', class: 'road__link', 'data-test': 'start-over', onclick: startOver }, 'Start over') : null),
          i.done && !i.all ? h('p', { class: 'road__note' }, `${i.done} of ${i.scr.length} screens done.`) : null,
          art);
      }
      const draw = () => {
        list.innerHTML = '';
        info.forEach((i, n) => {
          const isChosen = i.k === chosen;
          const dot = h('span', { class: 'road__dot' });
          if (isChosen) dot.append(window.Swiftee.make('flapping', 'blinking'));
          else if (i.all) dot.append(icon('check'));
          else if (i.locked) dot.append(icon('lock'));
          const lab = label(i);
          const row = h('button', { type: 'button', class: 'road__row', 'aria-current': isChosen ? 'step' : null, 'aria-disabled': i.locked ? 'true' : null, 'data-test': 'path-' + i.k,
            onclick: () => { if (i.locked) { window.UI.toast('Finish the stage before this one first.'); return; } chosen = i.k; draw(); } },
            h('span', { class: 'road__num' }, String(n + 1)), dot,
            h('span', { class: 'road__text' }, h('strong', null, i.meta.title),
              h('small', null, `${i.meta.kind || 'Practise'} · ${minutes(i)} min`, lab ? ' · ' : '', lab ? h('span', { class: (i.all ? 'road__done' : (i.current && !i.locked ? 'road__next' : '')) }, lab) : null)));
          const li = h('li', { class: 'road__stop' + (isChosen ? ' is-chosen' : '') + (i.all ? ' is-done' : '') + (i.locked ? ' is-locked' : '') }, row);
          if (isChosen) li.append(h('div', { class: 'road__inline' }, hero(i)));
          list.append(li);
        });
        card.innerHTML = ''; card.append(hero(info[keys.indexOf(chosen)]));
      };
      let onKey = null;
      const close = resume => { document.removeEventListener('keydown', onKey); ov.remove(); refs.app.removeAttribute('aria-hidden'); if (resume) { window.Audio_.resume(); setTimeout(() => refs.title.focus({ preventScroll: true }), 0); } };
      const open = i => {
        const target = (at && at.stage === i.k && !i.all) ? at.id : i.scr[0].id;
        close(false); window.Audio_.unlock();
        if (current && current.id === target) { window.Audio_.resume(); return; }
        this.go(this.valid(target), { push: !!current });
      };
      const startOver = async () => {
        const c = await window.UI.ask({ title: 'Start over?', body: 'This clears your progress on this device.', buttons: [{ id: 'yes', label: 'Start over', kind: 'primary' }, { id: 'no', label: 'Cancel' }] });
        if (c !== 'yes') return;
        close(false); Store.reset(); Store.save(); this.teardown(); current = null; this.showPath();
      };
      const sound = h('button', { type: 'button', class: 'rbtn fab road__sound' });
      const paintSound = () => { const m = window.Audio_.muted; sound.innerHTML = ''; sound.append(icon(m ? 'mute' : 'sound')); sound.setAttribute('aria-pressed', String(m)); sound.setAttribute('aria-label', m ? 'Sound off · turn it on' : 'Sound on · turn it off'); };
      sound.addEventListener('click', () => { Store.state.audioMuted = !window.Audio_.muted; window.Audio_.setMuted(Store.state.audioMuted); Store.save(); paintSound(); this.syncMute(); });
      paintSound();
      const fs = h('button', { type: 'button', class: 'rbtn road__fs', 'aria-label': 'Full screen', html: svg('M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'), onclick: () => App.toggleFullscreen() });
      const back = inLesson ? h('button', { type: 'button', class: 'rbtn road__back', 'aria-label': 'Back to the lesson', 'data-test': 'path-back', html: svg('M14.5 5.5L8 12l6.5 6.5'), onclick: () => close(true) }) : null;
      road.append(
        h('section', { class: 'road__side', 'aria-labelledby': 'road-seg' },
          h('p', { class: 'road__crumb' }, 'Segment 1 · Workplace safety signs'),
          h('h1', { class: 'road__seg', id: 'road-seg' }, 'Your First Morning'),
          h('p', { class: 'road__lead' }, 'Monday, 9 AM. Meet the person in charge, get your badge and find the signs around your new workplace.'),
          list,
          h('div', { class: 'road__extras' },
            h('button', { type: 'button', class: 'path__extra', onclick: () => window.UI.openPanel('signs') }, icon('album'), 'My Signs'),
            h('button', { type: 'button', class: 'path__extra', onclick: () => window.UI.openPanel('notes') }, icon('notes'), 'My Notes'),
            h('button', { type: 'button', class: 'path__extra', onclick: () => window.UI.openPanel('words') }, icon('words'), 'My Words'))),
        card, fs, sound);
      if (back) road.append(back);
      ov.append(road);
      draw();
      document.body.append(ov);
      refs.app.setAttribute('aria-hidden', 'true');
      if (inLesson) window.Audio_.pause();
      onKey = e => { if (e.key === 'Escape' && inLesson) close(true); };
      document.addEventListener('keydown', onKey);
      setTimeout(() => { const b = ov.querySelector(window.innerWidth < 900 ? '.road__inline .road__start' : '.road__card .road__start'); if (b) b.focus(); }, 50);
    },
    /** Kept for links that still call it. */
    showStart() { this.showPath(); },
    toggleFullscreen() {
      if (document.fullscreenElement) { if (document.exitFullscreen) document.exitFullscreen(); }
      else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
    },

    bindHeader() {
      $('#btn-back').addEventListener('click', () => this.back());
      $('#btn-home').addEventListener('click', () => this.showPath(current && current.stage));
      $('#btn-fs').addEventListener('click', () => this.toggleFullscreen());
      document.addEventListener('fullscreenchange', () => $('#btn-fs').setAttribute('aria-pressed', String(!!document.fullscreenElement)));
      $('#btn-replay').addEventListener('click', () => this.replay());
      $('#btn-mute').addEventListener('click', () => { Store.state.audioMuted = !window.Audio_.muted; window.Audio_.setMuted(Store.state.audioMuted); Store.save(); this.syncMute(); });
      $('#btn-signs').addEventListener('click', () => window.UI.openPanel('signs'));
      $('#btn-notes').addEventListener('click', () => window.UI.openPanel('notes'));
      $('#btn-words').addEventListener('click', () => window.UI.openPanel('words'));
      $('#btn-menu').addEventListener('click', () => window.UI.openPanel('settings'));
      $('#dev-btn').addEventListener('click', () => window.UI.devPanel());
      // Bottom-left menu: Your stages, My Signs, My Notes, My Words, Settings.
      const more = $('#btn-more'), menu = $('#more-menu');
      const setMenu = open => { menu.hidden = !open; more.setAttribute('aria-expanded', String(open)); if (open) { const f = menu.querySelector('.mitem'); if (f) f.focus(); } };
      more.addEventListener('click', e => { e.stopPropagation(); setMenu(menu.hidden); });
      $('#btn-stages').addEventListener('click', () => this.showPath(current && current.stage));
      menu.addEventListener('click', e => { if (e.target.closest('.mitem')) setMenu(false); });
      document.addEventListener('click', e => { if (!menu.hidden && !e.target.closest('#more')) setMenu(false); });
      document.addEventListener('keydown', e => {
        if (menu.hidden) return;
        if (e.key === 'Escape') { setMenu(false); more.focus(); return; }
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault(); const its = [...menu.querySelectorAll('.mitem')]; const i = its.indexOf(document.activeElement);
          its[(i + (e.key === 'ArrowDown' ? 1 : its.length - 1)) % its.length].focus();
        }
      });
      let taps = 0, tt;
      $('#brand').addEventListener('click', () => { taps++; clearTimeout(tt); tt = setTimeout(() => taps = 0, 600); if (taps >= 3) { taps = 0; window.UI.devPanel(); } });
    },
    syncMute() {
      const b = $('#btn-mute'); const m = window.Audio_.muted;
      b.innerHTML = ''; b.append(icon(m ? 'mute' : 'sound'), h('span', { class: 'btn-label' }, m ? 'Sound off' : 'Sound on'));
      const ps = document.querySelector('.road__sound'); if (ps) { ps.innerHTML = ''; ps.append(icon(m ? 'mute' : 'sound')); }
      b.setAttribute('aria-pressed', String(!m)); b.setAttribute('aria-label', m ? 'Turn sound on' : 'Turn sound off');
    },

    go(id, opts) {
      opts = opts || {};
      const st = Store.state;
      const s = this.byId(id);
      if (!s) return;
      if (current && opts.push !== false && current.id !== id) st.history.push(current.id);
      this.teardown();
      current = s; st.screen = id; Store.save();
      this.render(s);
    },
    next() {
      const vis = this.visible();
      const i = vis.findIndex(s => s.id === current.id);
      if (i < vis.length - 1) this.go(vis[i + 1].id, { push: true });
    },
    back() {
      const st = Store.state;
      const vis = this.visible().map(s => s.id);
      let prev;
      while (st.history.length && !vis.includes(prev = st.history.pop())) prev = null;
      if (!prev) { const i = vis.indexOf(current.id); prev = i > 0 ? vis[i - 1] : null; }
      if (prev) this.go(prev, { push: false });
    },
    replay() { if (scope && scope.replay) scope.replay(); },

    teardown() {
      window.Audio_.stop();
      window.Voice.disposeAll();
      if (scope) scope.dispose();
      document.querySelectorAll('.overlay').forEach(o => o.remove());
      refs.viewport.innerHTML = ''; refs.panel.innerHTML = ''; refs.hud.innerHTML = '';
      refs.secondary.innerHTML = ''; refs.primary.innerHTML = '';
      refs.panel.hidden = true; refs.caption.hidden = true; refs.capText.textContent = ''; refs.capSpeaker.textContent = '';
      refs.backdrop.style.backgroundImage = '';
      refs.stage.className = 'stage';
      refs.stage.scrollTop = 0;
    },

    render(s) {
      const st = Store.state;
      const vis = this.visible();
      const idx = vis.findIndex(v => v.id === s.id);
      refs.stageLabel.textContent = `Stage ${s.stage} · ${STAGES[s.stage].title}`;
      refs.title.textContent = s.title;
      document.title = `${s.title} · Your First Morning`;
      refs.bar.style.width = ((idx + 1) / vis.length * 100) + '%';
      refs.count.textContent = `${idx + 1} / ${vis.length}`;
      this.drawDots(s);
      refs.progress.setAttribute('aria-valuenow', idx + 1); refs.progress.setAttribute('aria-valuemax', vis.length);
      refs.progress.setAttribute('aria-valuetext', `Screen ${idx + 1} of ${vis.length}`);
      $('#btn-back').disabled = idx <= 0;
      scope = Scope();
      const ctx = makeCtx(s, scope);
      // Preload this screen's and the next screen's essential images.
      const nxt = vis[idx + 1];
      window.Scene.preload(s.assets.concat(nxt ? nxt.assets : []));
      const fn = Activities[s.kind];
      try {
        if (!fn) throw new Error('No activity for kind ' + s.kind);
        fn(ctx);
      } catch (e) {
        console.error(e);
        ctx.layout({ mode: 'board', panel: 'center' });
        ctx.panel(h('h2', null, 'Something went wrong on this screen.'), h('p', null, String(e.message)));
        ctx.primary('Continue', () => this.next());
      }
      setTimeout(() => { const t = refs.title; t.setAttribute('tabindex', '-1'); if (!document.querySelector('.overlay, .sheet-wrap, .start')) t.focus({ preventScroll: true }); }, 0);
    },

    drawDots(s) {
      const st = Store.state, el = document.getElementById('progress-dots'); if (!el || !s) return;
      el.innerHTML = '';
      this.visible().filter(v => v.stage === s.stage).forEach(v => el.append(h('i', { class: v.id === s.id ? 'cur' : (st.completed[v.id] ? 'done' : '') })));
    },

    setStage15(on) {
      const st = Store.state;
      st.route.enableStage15 = !!on;
      st.history = st.history.filter(id => on || !id.startsWith('1.5'));
      Store.save();
      if (current && current.stage === '1.5' && !on) this.go('1.6.1', { push: false }); else if (current) this.render(current);
    },

    resetAll() {
      Store.reset(); Store.save();
      this.teardown(); current = null;
      this.go(this.visible()[0].id, { push: false });
      window.UI.toast('Progress reset.');
    },

    emitComplete() {
      const st = Store.state;
      if (st.completeEmitted) return false;
      st.segmentComplete = true; st.completeEmitted = true; Store.save();
      // Exclude private speech and badge data.
      const detail = {
        segment: CFG.segmentId, version: st.version, route: st.route.enableStage15 ? 'expanded' : 'default', completedAt: new Date().toISOString(),
        screensCompleted: Object.keys(st.completed).length,
        signsCaptured: st.captures.length, frozenCount: st.frozenCount, groupsCorrect: Object.keys(st.groups).length,
        repairs: st.repairs.length, approvedSigns: st.approvedSigns.slice(), pins: st.pins.map(p => ({ sign: p.sign, place: p.place })),
        words: st.words.map(w => w.word), codeChecked: st.codeChecked
      };
      window.dispatchEvent(new CustomEvent('segmentComplete', { detail }));
      try { if (window.parent !== window) window.parent.postMessage({ type: 'segmentComplete', detail }, '*'); } catch (e) { /* ignore */ }
      // Swift AI Academy player: mark the lesson complete (lets the player's Next button go on).
      try { if (window.SAA) window.SAA.complete(); } catch (e) { /* ignore */ }
      window.__seg1CompleteCount = (window.__seg1CompleteCount || 0) + 1;
      return true;
    },

    seedDemo(level) {
      const st = Store.state;
      st.badge = { name: 'Priya', job: 'Machine Operator' };
      st.captures = []; st.others = [];
      M.SIGN_ORDER.filter(k => k !== 'P2' && k !== 'M2').forEach((k, i) => st.captures.push({ id: 'cap-' + (i + 1), key: k, place: M.SIGNS[k].place, rect: window.Scene.signRect(k, 0.25), source: 'captured', t: Date.now() }));
      st.others.push({ id: 'oth-1', key: 'poster', place: 'corridor', rect: [40, 200, 250, 250], t: Date.now() });
      st.frozenCount = 10; st.guess = 9; st.countRevealed = true;
      st.supplied = ['P2', 'M2'].map(k => ({ key: k, place: M.SIGNS[k].place, rect: window.Scene.signRect(k, 0.35), source: 'supplied', isNew: true }));
      st.prediction = 'signs help us stay safe.'; st.notes.prediction = true;
      if (level === 'all' || level === '1') {
        M.SIGN_ORDER.forEach(k => st.groups[k] = M.SIGNS[k].group);
        M.GROUP_ORDER.forEach(g => st.codeSlots[g] = { colour: M.GROUPS[g].colour, shape: M.GROUPS[g].shape, meaning: M.GROUPS[g].meaning });
        st.repairs = [0, 1, 2, 3, 4]; st.explored = M.GROUP_ORDER.slice(); st.codeChecked = true; st.notes.codeCard = true;
        st.approvedSigns = ['glasses', 'forklift', 'alarm'];
      }
      Store.save();
    }
  };

  function Window_bindKeys() {
    document.addEventListener('keydown', e => {
      if (e.shiftKey && e.altKey && (e.key === 'D' || e.key === 'd' || e.code === 'KeyD')) { e.preventDefault(); window.UI.devPanel(); }
    });
  }

  /* ── Per-screen context given to activities ───── */
  function makeCtx(s, scope) {
    const st = Store.state;
    let fbEl = null;
    const ctx = {
      screen: s, st, scope, M, L, h, btn, icon, App,
      fill: t => fill(t, { pic: st.picName || CFG.picName }),
      /** mode: 'scene' | 'board'; panel: right|left|center|bottom|bottom-right|none; caption: bottom-left|bottom-right|top-left|top|none */
      layout(o) {
        o = Object.assign({ mode: 'scene', panel: 'right', caption: 'bottom-left' }, o);
        refs.stage.dataset.mode = o.mode; refs.stage.dataset.panel = o.panel; refs.stage.dataset.caption = o.caption;
        refs.stage.classList.toggle('wide', !!o.wide);
        refs.stage.classList.toggle('camera', !!o.camera);
      },
      frame(key, opts) {
        const f = window.Scene.frame(key, opts);
        refs.viewport.innerHTML = ''; refs.viewport.append(f.el);
        refs.backdrop.style.backgroundImage = `url("${M.ASSETS[key].src}")`;
        ctx.currentFrame = f;
        return f;
      },
      board(key) {
        refs.viewport.innerHTML = '';
        refs.backdrop.style.backgroundImage = key ? `url("${M.ASSETS[key].src}")` : '';
        ctx.layout({ mode: 'board', panel: 'center', caption: 'none' });
      },
      panel(...nodes) {
        refs.panel.innerHTML = ''; fbEl = null;
        refs.panel.append(...nodes.flat().filter(Boolean));
        refs.panel.hidden = !nodes.length;
        return refs.panel;
      },
      get panelEl() { return refs.panel; },
      hud: refs.hud,
      caption(c) {
        if (!c) { refs.caption.hidden = true; return; }
        refs.caption.hidden = false;
        refs.capSpeaker.textContent = c.speaker === 'PIC' ? (st.picName && st.history.length && st.completed['1.1.3'] ? st.picName : 'Person in charge') : c.speaker;
        refs.capSpeaker.dataset.speaker = c.speaker;
        refs.capText.textContent = ctx.fill(c.text);
      },
      /** Speak dialogue with captions. Returns true if it played to the end. */
      say(cues, opts) {
        opts = opts || {};
        cues = (cues || []).map(c => ({ speaker: c.speaker, text: ctx.fill(c.text) }));
        if (!opts.noReplay) scope.replay = () => ctx.say(cues, Object.assign({}, opts, { noReplay: true }));
        if (!cues.length) return Promise.resolve(true);
        return window.Audio_.play(cues, { screenId: s.id, offset: opts.offset || 0, onLine: c => scope.alive && ctx.caption(c) });
      },
      primary(label, fn, o) {
        o = o || {};
        refs.primary.innerHTML = '';
        if (!label) return null;
        const b = btn(label, { kind: 'primary', icon: o.icon || 'next', test: o.test || 'primary', disabled: o.disabled, cls: o.cls, onClick: () => { if (!b.disabled) fn(); } });
        refs.primary.append(b);
        return b;
      },
      secondary(...btns) { refs.secondary.innerHTML = ''; refs.secondary.append(...btns.flat().filter(Boolean)); },
      /** Live feedback kept next to the active task. type: good|bad|hint|info */
      feedback(msg, type, host) {
        const target = host || refs.panel;
        let el = host ? host.querySelector(':scope > .fb') : fbEl;
        if (!el || !target.contains(el)) {
          el = h('div', { class: 'fb', role: 'status', 'aria-live': 'polite' });
          target.append(el); if (!host) fbEl = el;
        }
        el.className = 'fb ' + (type || 'info');
        el.innerHTML = '';
        if (!msg) { el.hidden = true; return el; }
        el.hidden = false;
        el.append((type === 'hint' || type === 'bad') && window.Swiftee ? window.Swiftee.make('thinking', null, 'fb-sw') : icon(type === 'good' ? 'check' : 'info'), h('span', null, msg));
        return el;
      },
      complete() { if (!st.completed[s.id]) { st.completed[s.id] = true; } Store.save(); },
      isDone: () => !!st.completed[s.id],
      next: () => App.next(),
      save: () => Store.save(),
      voice: o => window.Voice.VoiceInput(o),
      sub(v) { if (v === undefined) return st.substep[s.id]; st.substep[s.id] = v; Store.save(); return v; },
      wait: ms => scope.wait(window.Audio_.fast ? Math.min(ms, 20) : ms),
      attempt(key) { st.attempts[key] = (st.attempts[key] || 0) + 1; Store.save(); return st.attempts[key]; },
      /** Standard Continue for finished screens. */
      continueBtn(label) { return ctx.primary(label || 'Continue', () => App.next(), { test: 'continue' }); }
    };
    return ctx;
  }

  App._refs = refs;
  window.SEG1_APP = App;
  document.addEventListener('DOMContentLoaded', () => App.init());
})();
