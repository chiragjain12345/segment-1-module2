/* Stage 1.3 · Read, classify and decode. */
(function () {
  const A = window.SEG1_ACTIVITIES = window.SEG1_ACTIVITIES || {};
  const { h, btn, icon, reducedMotion } = window.U;
  const M = window.SEG1_MANIFEST, L = window.SEG1_LOGIC, Signs = window.Signs;
  const CFG = window.SEG1_CONFIG;

  /* ── Shared helpers ─────────────────────────────── */
  function readingCard(r) {
    return h('article', { class: 'reading' },
      h('p', null, r.intro), h('p', null, r.listLead),
      h('ul', null, r.list.map(li => h('li', null, li))),
      h('p', null, r.outro));
  }
  A._readingCard = readingCard;

  function articleButton(ctx, which, label) {
    const url = CFG.articleUrls[which];
    if (!url) return null;
    return btn(label, { icon: 'link', test: 'open-article', onClick: () => {
      ctx.save();
      const w = window.open(url, '_blank', 'noopener');
      if (!w) ctx.feedback('The article could not open. Use the reading card here.', 'hint');
    } });
  }

  /** Pointer drag with drop targets, plus the caller provides tap/keyboard alternatives. */
  function draggable(ctx, el, payload, onDrop) {
    el.addEventListener('pointerdown', e => {
      if (e.button !== 0 || el.classList.contains('locked')) return;
      const r = el.getBoundingClientRect();
      const start = [e.clientX, e.clientY];
      let ghost = null;
      const move = ev => {
        if (!ghost && Math.hypot(ev.clientX - start[0], ev.clientY - start[1]) < 8) return;
        if (!ghost) {
          ghost = el.cloneNode(true); ghost.classList.add('drag-ghost');
          Object.assign(ghost.style, { width: r.width + 'px', height: r.height + 'px', left: r.left + 'px', top: r.top + 'px' });
          document.body.append(ghost); el.classList.add('dragging-src');
        }
        ghost.style.transform = `translate(${ev.clientX - start[0]}px, ${ev.clientY - start[1]}px)`;
        document.querySelectorAll('.drop.over').forEach(d => d.classList.remove('over'));
        const t = dropAt(ev.clientX, ev.clientY); if (t) t.classList.add('over');
      };
      const up = ev => {
        window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
        document.querySelectorAll('.drop.over').forEach(d => d.classList.remove('over'));
        if (ghost) {
          ghost.remove(); el.classList.remove('dragging-src');
          el.dataset.dragged = '1'; setTimeout(() => delete el.dataset.dragged, 50);
          const t = dropAt(ev.clientX, ev.clientY);
          if (t) onDrop(payload, t);
        }
      };
      window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
      ctx.scope.add(() => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); ghost && ghost.remove(); });
    });
  }
  function dropAt(x, y) { const t = document.elementFromPoint(x, y); return t && t.closest('.drop'); }
  const shake = el => { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); };

  /** Album entry for a sign key: the learner's first capture, else the supplied photo. */
  function entryFor(st, key) {
    const c = st.captures.find(x => x.key === key);
    if (c) return c;
    let s = st.supplied.find(x => x.key === key);
    if (!s) { s = { key, place: M.SIGNS[key].place, rect: window.Scene.signRect(key), source: 'supplied', isNew: true }; st.supplied.push(s); }
    return s;
  }

  /* ── 1.3.1 Reading ──────────────────────────────── */
  A.reading = function (ctx) {
    const s = ctx.screen, st = ctx.st;
    ctx.board('A15');
    ctx.layout({ mode: 'board', panel: 'center', caption: 'top' });
    const note = st.prediction ? h('div', { class: 'sticky small' }, h('span', { class: 'muted' }, 'My prediction'), h('p', null, 'I think ' + st.prediction)) : null;
    ctx.panel(h('div', { class: 'card-read' },
      note,
      h('div', { class: 'read-prompt' }, h('h2', null, 'Read to find out:'), h('ul', null, s.reading.prompt.map(q => h('li', null, q)))),
      articleButton(ctx, s.article, s.articleLabel),
      readingCard(s.reading)));
    ctx.primary('Continue', () => { ctx.complete(); ctx.next(); }, { test: 'continue' });
    ctx.say(s.cues.intro);
  };

  /* ── 1.3.2 MCQ ──────────────────────────────────── */
  A.mcq = function (ctx) {
    const s = ctx.screen, st = ctx.st;
    ctx.board('A15');
    ctx.layout({ mode: 'board', panel: 'center', caption: 'top' });
    st.mcq = st.mcq || {};
    let qi = s.questions.findIndex((q, i) => !(st.mcq[i] && st.mcq[i].done));
    if (qi < 0) qi = s.questions.length - 1;
    const readAgain = btn('Read again', { icon: 'notes', cls: 'small', test: 'read-again', onClick: () => {
      const r = window.SEG1_APP.byId('1.3.1').reading;
      window.UI.ask({ title: 'Reading', content: readingCard(r), buttons: [{ id: 'ok', label: 'Close', kind: 'primary' }] });
    } });
    function draw() {
      const q = s.questions[qi], rec = st.mcq[qi] = st.mcq[qi] || { tries: 0, done: false, wrong: [] };
      const opts = h('div', { class: 'options', role: 'group', 'aria-label': 'Answers' });
      q.options.forEach((o, oi) => {
        const letter = 'ABC'[oi];
        const b = h('button', { type: 'button', class: 'option' + (rec.done && o.correct ? ' is-correct' : '') + (rec.wrong.includes(oi) ? ' is-wrong' : ''), 'data-test': 'opt-' + letter, disabled: rec.done || null,
          onclick: () => choose(oi, b) }, h('span', { class: 'letter' }, letter), h('span', null, o.t));
        opts.append(b);
      });
      ctx.panel(h('div', { class: 'card-narrow' },
        h('div', { class: 'q-head' }, h('span', { class: 'q-count' }, `Question ${qi + 1} of ${s.questions.length}`), readAgain),
        h('h2', null, q.q), opts));
      if (rec.done) ctx.feedback(q.right, 'good');
      sync();
    }
    function choose(oi, b) {
      const q = s.questions[qi], rec = st.mcq[qi];
      rec.tries++;
      if (q.options[oi].correct) {
        rec.done = true; rec.answer = oi; ctx.save(); window.SFX.good();
        draw();
      } else {
        if (!rec.wrong.includes(oi)) rec.wrong.push(oi);
        ctx.save(); b.classList.add('is-wrong'); shake(b); window.SFX.soft();
        ctx.feedback(q.wrong, 'hint');
      }
    }
    function sync() {
      const done = st.mcq[qi] && st.mcq[qi].done;
      if (!done) { ctx.primary('Next', () => {}, { disabled: true }); return; }
      if (qi < s.questions.length - 1) ctx.primary('Next question', () => { qi++; draw(); }, { test: 'next-q' });
      else { ctx.complete(); ctx.continueBtn(); }
    }
    draw();
    ctx.say(s.cues.intro);
  };

  /* ── 1.3.3 Sort photographs into five groups ────── */
  A.sort = function (ctx) {
    const s = ctx.screen, st = ctx.st;
    ctx.board('A15');
    ctx.layout({ mode: 'board', panel: 'center', caption: 'top', wide: true });
    let selected = null, showOthers = false;
    const groupsEl = h('div', { class: 'groups' });
    const tray = h('div', { class: 'tray', 'aria-label': 'Photos to sort' });
    const trayHead = h('div', { class: 'tray-head' });
    const left = () => M.SIGN_ORDER.filter(k => !st.groups[k]);

    function drawGroups() {
      groupsEl.innerHTML = '';
      M.GROUP_ORDER.forEach(g => {
        const G = M.GROUPS[g];
        const placed = M.SIGN_ORDER.filter(k => st.groups[k] === g);
        const zone = h('button', { type: 'button', class: 'group drop', 'data-group': g, 'data-test': 'group-' + g, 'aria-label': `${G.name}: ${G.short}. ${placed.length} photos.`,
          onclick: () => { if (selected) drop(selected, g); } },
          h('span', { class: 'group-name' }, G.name), h('span', { class: 'group-def' }, G.short),
          h('span', { class: 'group-items' }, placed.map(k => window.Scene.photo(entryFor(st, k), { cls: 'mini locked' }))));
        groupsEl.append(zone);
      });
    }
    function drawTray() {
      tray.innerHTML = ''; trayHead.innerHTML = '';
      const rest = left();
      const tabs = h('div', { class: 'seg-tabs small' },
        h('button', { type: 'button', class: 'seg-tab', 'aria-selected': String(!showOthers), onclick: () => { showOthers = false; drawTray(); } }, `To sort (${rest.length})`),
        h('button', { type: 'button', class: 'seg-tab', 'aria-selected': String(showOthers), onclick: () => { showOthers = true; drawTray(); } }, `Other Photos (${st.others.length})`));
      trayHead.append(tabs);
      if (showOthers) {
        if (!st.others.length) tray.append(h('p', { class: 'muted' }, 'No other photos.'));
        st.others.forEach(o => tray.append(window.Scene.photo(o, { caption: true, cls: 'locked' })));
        return;
      }
      rest.slice(0, 4).forEach(k => {
        const ph = window.Scene.photo(entryFor(st, k), { cls: 'sortable' });
        const b = h('button', { type: 'button', class: 'photo-btn' + (selected === k ? ' selected' : ''), 'data-key': k, 'data-test': 'sort-' + k, 'aria-pressed': String(selected === k), 'aria-label': M.SIGNS[k].label + ' photo. Select, then choose a group.',
          onclick: () => { if (b.dataset.dragged) return; selected = selected === k ? null : k; drawTray(); if (selected) ctx.feedback('Now choose a group.', 'info'); } }, ph);
        draggable(ctx, b, k, (key, target) => drop(key, target.dataset.group));
        tray.append(b);
      });
      if (!rest.length) tray.append(h('p', { class: 'muted' }, 'All photos are sorted.'));
    }
    function drop(key, g) {
      const G = M.GROUPS[g];
      selected = null;
      ctx.attempt('sort-' + key);
      if (L.checkGroup(key, g)) {
        st.groups[key] = g; ctx.save(); window.SFX.good();
        ctx.feedback(window.U.fill(s.feedback.right, { article: L.article(G.name), group: G.name.toLowerCase(), explain: M.SIGNS[key].explain }), 'good');
        drawGroups(); drawTray();
        const z = groupsEl.querySelector(`[data-group="${g}"] .group-items .photo:last-child`); if (z) z.classList.add('settle');
        sync();
      } else {
        window.SFX.soft();
        ctx.feedback(window.U.fill(s.feedback.wrong, { ask: G.ask }), 'hint');
        drawTray();
        const b = tray.querySelector(`[data-key="${key}"]`); if (b) shake(b);
      }
    }
    function sync() {
      if (left().length) { ctx.primary('Continue', () => {}, { disabled: true }); return; }
      ctx.complete(); ctx.continueBtn();
    }
    ctx.panel(h('div', { class: 'sort' }, groupsEl, h('div', { class: 'tray-wrap' }, trayHead, tray)));
    drawGroups(); drawTray(); sync();
    if (!left().length) ctx.feedback('All 12 photos are in their groups.', 'good');
    ctx.say(s.cues.intro);
  };

  /* ── 1.3.4a Colour, shape and meaning slots ─────── */
  A.code = function (ctx) {
    const s = ctx.screen, st = ctx.st;
    ctx.board('A15');
    ctx.layout({ mode: 'board', panel: 'center', caption: 'top', wide: true });
    const done = g => { const c = st.codeSlots[g] || {}; return c.colour && c.shape && c.meaning; };
    let gi = M.GROUP_ORDER.findIndex(g => !done(g)); if (gi < 0) gi = M.GROUP_ORDER.length - 1;
    const meaningsOrder = ['Fire equipment', 'You must do it', 'Not allowed', 'Safety or help', 'Possible danger'];

    function draw() {
      const g = M.GROUP_ORDER[gi], G = M.GROUPS[g];
      const slots = st.codeSlots[g] = st.codeSlots[g] || {};
      const photos = M.SIGN_ORDER.filter(k => M.SIGNS[k].group === g).map(k => window.Scene.photo(entryFor(st, k), { cls: 'mini' }));
      const slot = (type, label) => {
        const v = slots[type];
        let content = h('span', { class: 'slot-empty' }, '—');
        if (v && type === 'colour') content = h('span', null, Signs.swatch(v), M.COLOURS[v].name);
        if (v && type === 'shape') content = h('span', null, Signs.shapeIcon(v, slots.colour), M.SHAPES[v].name);
        if (v && type === 'meaning') content = h('span', null, v);
        return h('div', { class: 'slot drop' + (v ? ' filled' : ''), 'data-slot': type, 'data-test': 'slot-' + type }, h('span', { class: 'slot-label' }, label), content, v ? icon('check', 'slot-ok') : null);
      };
      const item = (type, value, content, label) => {
        const used = slots[type] === value;
        const b = h('button', { type: 'button', class: 'chip-opt' + (used ? ' used' : ''), 'data-type': type, 'data-value': value, 'data-test': `opt-${type}-${value}`, disabled: slots[type] ? true : null, 'aria-label': label,
          onclick: () => { if (!b.dataset.dragged) place(type, value, b); } }, content);
        draggable(ctx, b, { type, value }, (p, target) => { if (target.dataset.slot === p.type) place(p.type, p.value, b); else { ctx.feedback(s.feedback[target.dataset.slot] || 'That goes in another slot.', 'hint'); shake(b); } });
        return b;
      };
      const tray = h('div', { class: 'code-tray' },
        h('div', { class: 'tray-row' }, h('span', { class: 'tray-label' }, 'Colour'), Object.keys(M.COLOURS).map(c => item('colour', c, h('span', null, Signs.swatch(c), M.COLOURS[c].name), M.COLOURS[c].name))),
        h('div', { class: 'tray-row' }, h('span', { class: 'tray-label' }, 'Shape'), ['circle', 'circle-bar', 'triangle', 'square'].map(sh => item('shape', sh, h('span', null, Signs.shapeIcon(sh), M.SHAPES[sh].name), M.SHAPES[sh].name))),
        h('div', { class: 'tray-row' }, h('span', { class: 'tray-label' }, 'Meaning'), meaningsOrder.map(m => item('meaning', m, h('span', null, m), m))));
      const finished = M.GROUP_ORDER.filter(done);
      ctx.panel(h('div', { class: 'code' },
        h('div', { class: 'code-main' },
          h('div', { class: 'code-group' },
            h('div', { class: 'q-head' }, h('span', { class: 'q-count' }, `Group ${gi + 1} of 5`)),
            h('h2', null, G.name), h('div', { class: 'group-photos' }, photos)),
          h('div', { class: 'slots' }, slot('colour', 'Colour'), slot('shape', 'Shape'), slot('meaning', 'Meaning')),
          tray),
        h('aside', { class: 'code-side' }, h('h3', null, 'Your code card'), finished.length ? window.UI.codeCard({ rows: finished, compact: true, checked: false }) : h('p', { class: 'muted' }, 'Completed groups appear here.'))));
      sync();
    }
    function place(type, value, b) {
      const g = M.GROUP_ORDER[gi];
      ctx.attempt('code-' + g + '-' + type);
      if (L.checkSlot(g, type, value)) {
        st.codeSlots[g][type] = value; ctx.save(); window.SFX.good();
        draw();
        if (done(g)) ctx.feedback(`${M.GROUPS[g].name}: ${M.COLOURS[M.GROUPS[g].colour].name.toLowerCase()} ${M.SHAPES[M.GROUPS[g].shape].name.toLowerCase()} – ${M.GROUPS[g].meaning}.`, 'good');
      } else { shake(b); window.SFX.soft(); ctx.feedback(s.feedback[type], 'hint'); }
    }
    function sync() {
      const g = M.GROUP_ORDER[gi];
      if (!done(g)) { ctx.primary('Next group', () => {}, { disabled: true }); return; }
      if (gi < 4) ctx.primary('Next group', () => { gi = M.GROUP_ORDER.findIndex(x => !done(x)); if (gi < 0) gi = 4; ctx.feedback(null); draw(); }, { test: 'next-group' });
      else { ctx.complete(); ctx.continueBtn(); }
    }
    draw();
    ctx.say(s.cues.intro);
  };

  /* ── 1.3.4b Sign Repair Challenge ───────────────── */
  A.repair = function (ctx) {
    const s = ctx.screen, st = ctx.st;
    ctx.board('A15');
    ctx.layout({ mode: 'board', panel: 'center', caption: 'top' });
    const n = () => st.repairs.length;
    function header() {
      return h('div', { class: 'repair-head' },
        h('div', { class: 'meter', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 5, 'aria-valuenow': n(), 'aria-label': 'Signs repaired' }, h('span', { style: { width: (n() / 5 * 100) + '%' } })),
        h('span', { class: 'repair-count', 'data-test': 'repair-count' }, `${n()}/5 repaired`));
    }
    function draw() {
      if (n() >= 5) return finale();
      const it = s.items[n()];
      const broken = Object.assign({}, it.sign);
      if (it.type === 'colour') broken.colour = 'none';
      if (it.type === 'shape') broken.shape = 'none';
      if (it.type === 'meaning') { broken.hideLabel = true; }
      const signHost = h('div', { class: 'repair-sign' }, Signs.render(broken));
      const opts = h('div', { class: 'options visual' });
      it.options.forEach((o, oi) => {
        let content;
        if (it.type === 'colour') content = [Signs.swatch(o.v), h('span', null, M.COLOURS[o.v].name)];
        else if (it.type === 'shape') content = [Signs.shapeIcon(o.v === 'square' ? 'square' : o.v), h('span', null, o.t || M.SHAPES[o.v].name.split(' ')[0])];
        else content = [h('span', null, o.v)];
        const b = h('button', { type: 'button', class: 'option vis', 'data-test': 'repair-opt-' + oi, onclick: () => choose(o, b, signHost, it) }, content);
        opts.append(b);
      });
      ctx.panel(h('div', { class: 'card-narrow' }, header(), h('h2', null, it.q), signHost, opts));
      ctx.primary('Next sign', () => {}, { disabled: true });
    }
    function choose(o, b, host, it) {
      ctx.attempt('repair-' + n());
      if (o.correct) {
        host.innerHTML = ''; const fixed = Signs.render(it.sign); fixed.classList.add('repaired'); host.append(fixed);
        st.repairs.push(n()); ctx.save(); window.SFX.chime();
        host.closest('.card-narrow').querySelectorAll('.option').forEach(x => x.disabled = true);
        b.classList.add('is-correct');
        const hd = host.closest('.card-narrow').querySelector('.repair-head'); hd.replaceWith(header());
        ctx.feedback(s.feedback.right + ' ' + it.explain, 'good');
        if (n() >= 5) ctx.primary('See all signs', () => { ctx.feedback(null); finale(); }, { test: 'next-sign' });
        else ctx.primary('Next sign', () => { ctx.feedback(null); draw(); }, { test: 'next-sign' });
      } else { b.classList.add('is-wrong'); shake(b); window.SFX.soft(); ctx.feedback(s.feedback[it.type], 'hint'); }
    }
    function finale() {
      ctx.panel(h('div', { class: 'card-wide' }, header(), h('h2', null, 'Safety sign reference card'),
        h('div', { class: 'ref-signs' }, s.items.map(it => h('div', { class: 'ref-sign' }, Signs.render(it.sign))))));
      ctx.feedback(s.feedback.done, 'good');
      ctx.complete(); ctx.continueBtn();
    }
    draw();
    ctx.say(s.cues.intro);
  };

  /* ── 1.3.4c Crack the Sign Code (explore) ──────── */
  A.explore = function (ctx) {
    const s = ctx.screen, st = ctx.st;
    ctx.board('A15');
    ctx.layout({ mode: 'board', panel: 'center', caption: 'top', wide: true });
    const grid = h('div', { class: 'explore-grid' });
    const side = h('aside', { class: 'code-side' });
    let busy = false;
    function drawSide() {
      side.innerHTML = ''; side.append(h('h3', null, 'Code card'));
      const rows = M.GROUP_ORDER.filter(g => st.explored.includes(g));
      side.append(rows.length ? window.UI.codeCard({ rows, compact: true, checked: false }) : h('p', { class: 'muted' }, 'Tap a sign to start.'));
    }
    M.GROUP_ORDER.forEach(g => {
      const key = s.reps[g], G = M.GROUPS[g];
      const done = st.explored.includes(g);
      const sg = Signs.catalogue(key, { hideLabel: !done, labelMask: '· · ·' });
      const chips = h('div', { class: 'feature-chips', 'aria-live': 'polite' });
      const tile = h('button', { type: 'button', class: 'explore-tile' + (done ? ' done' : ''), 'data-group': g, 'data-test': 'explore-' + g, 'aria-label': done ? `${M.SIGNS[key].label}: ${G.meaning}` : 'Sign with hidden words. Tap to explore.' }, sg, chips);
      if (done) fillChips(chips, key, g, true);
      tile.addEventListener('click', () => explore(tile, sg, chips, key, g));
      grid.append(tile);
    });
    function fillChips(chips, key, g, all) {
      const G = M.GROUPS[g];
      chips.innerHTML = '';
      const list = [['colour', 'Colour: ' + M.COLOURS[G.colour].name], ['shape', 'Shape: ' + M.SHAPES[G.shape].name.toLowerCase()], ['picto', 'Picture: ' + s.pictureNames[key]], ['meaning', G.meaning]];
      (all ? list : list.slice(0, all)).forEach(([k, t]) => chips.append(h('span', { class: 'fchip ' + k }, t)));
    }
    async function explore(tile, sg, chips, key, g) {
      if (busy || st.explored.includes(g)) return;
      busy = true;
      const G = M.GROUPS[g];
      const steps = [['colour', 'Colour: ' + M.COLOURS[G.colour].name], ['shape', 'Shape: ' + M.SHAPES[G.shape].name.toLowerCase()], ['picto', 'Picture: ' + s.pictureNames[key]]];
      chips.innerHTML = '';
      for (const [k, t] of steps) {
        sg.className = 'sg hl-' + k; sg.dataset.shape = G.shape; sg.dataset.colour = G.colour;
        chips.append(h('span', { class: 'fchip ' + k }, t));
        await ctx.wait(reducedMotion() ? 150 : 750);
        if (!ctx.scope.alive) return;
      }
      sg.className = 'sg';
      const word = sg.querySelector('.sg-word'); word.classList.remove('masked'); word.querySelector('span').textContent = M.SIGNS[key].label.toUpperCase();
      chips.append(h('span', { class: 'fchip meaning' }, G.meaning));
      tile.classList.add('done');
      st.explored.push(g); ctx.save(); window.SFX.good();
      drawSide(); busy = false; sync();
    }
    function sync() {
      if (st.explored.length < 5) { ctx.primary('Continue', () => {}, { disabled: true }); return; }
      st.notes.codeCard = true; ctx.save();
      ctx.feedback(s.feedback.done, 'info');
      ctx.complete(); ctx.continueBtn();
    }
    ctx.panel(h('div', { class: 'explore' }, h('div', null, h('h2', null, 'Tap each sign. Look at its colour, shape and picture.'), grid), side));
    drawSide(); sync();
    ctx.say(s.cues.intro);
  };

  /* ── 1.3.5a Check your code ─────────────────────── */
  A.checkCode = function (ctx) {
    const s = ctx.screen, st = ctx.st;
    ctx.board('A15');
    ctx.layout({ mode: 'board', panel: 'center', caption: 'top' });
    const ref = h('details', { class: 'ref-card' }, h('summary', null, 'Read: colours and shapes of safety signs'),
      h('ul', null, M.GROUP_ORDER.map(g => { const G = M.GROUPS[g]; return h('li', null, h('strong', null, G.name + ' signs '), `are ${M.COLOURS[G.colour].name.toLowerCase()} ${M.SHAPES[G.shape].name.toLowerCase()}s. They mean: ${G.meaning.toLowerCase()}.`); })),
      h('p', null, 'Prohibition and fire safety signs are both red. The shape tells you which one it is.'));
    const cardHost = h('div');
    const drawCard = () => { cardHost.innerHTML = ''; cardHost.append(window.UI.codeCard({ checked: st.codeChecked })); };
    const opts = h('div', { class: 'options row' });
    s.question.options.forEach((o, i) => {
      const b = h('button', { type: 'button', class: 'option' + (st.codeChecked && o.correct ? ' is-correct' : ''), 'data-test': 'check-' + o.t.toLowerCase(), disabled: st.codeChecked || null, onclick: () => {
        ctx.attempt('codecheck');
        if (o.correct) { st.codeChecked = true; st.notes.codeCard = true; ctx.save(); drawCard(); b.classList.add('is-correct'); opts.querySelectorAll('button').forEach(x => x.disabled = true); ctx.feedback(s.feedback.any, 'good'); window.SFX.good(); ctx.complete(); ctx.continueBtn(); }
        else { b.classList.add('is-wrong'); shake(b); ctx.feedback(s.feedback.any + ' Try again.', 'hint'); }
      } }, h('span', null, o.t));
      opts.append(b);
    });
    drawCard();
    ctx.panel(h('div', { class: 'card-narrow' }, h('h2', null, 'Check your code'), cardHost, articleButton(ctx, s.article, s.articleLabel), ref, h('h3', null, s.question.q), opts));
    if (st.codeChecked) { ctx.feedback(s.feedback.any, 'good'); ctx.continueBtn(); } else ctx.primary('Continue', () => {}, { disabled: true });
    ctx.say(s.cues.intro);
  };

  /* ── 1.3.5b Think and decode ────────────────────── */
  A.decode = function (ctx) {
    const s = ctx.screen, st = ctx.st;
    ctx.board('A15');
    ctx.layout({ mode: 'board', panel: 'center', caption: 'top' });
    const R = st.responses.decode = st.responses.decode || {};
    let step = ctx.sub() || 'q1';
    const go = n => { step = n; ctx.sub(n); ctx.feedback(null); draw(); };
    function draw() { ({ q1, q2, q3 })[step.startsWith('q2') ? 'q2' : step](); }

    function q1() {
      const signs = h('div', { class: 'pair' }, Signs.catalogue('E1'), Signs.catalogue('C4'));
      const opts = h('div', { class: 'options row' });
      const explain = ctx.voice({ placeholder: 'Explain your answer', multiline: false, submitLabel: 'Save', onSubmit: (t, m) => { R.q1Explain = m.hasTranscript ? t : '[recording]'; ctx.save(); explain.setStatus('Saved.'); } });
      s.q1.options.forEach(o => {
        const b = h('button', { type: 'button', class: 'option', 'data-test': 'q1-' + o.t.toLowerCase(), disabled: R.q1 ? true : null, onclick: () => {
          ctx.attempt('decode-q1');
          if (o.correct) { R.q1 = 'No'; ctx.save(); b.classList.add('is-correct'); opts.querySelectorAll('button').forEach(x => x.disabled = true); ctx.feedback(s.q1.no + ' ' + s.q1.general, 'good'); window.SFX.good(); ctx.primary('Next', () => go('q2'), { test: 'next' }); }
          else { b.classList.add('is-wrong'); shake(b); ctx.feedback(s.q1.yes, 'hint'); }
        } }, h('span', null, o.t));
        if (R.q1 && o.correct) b.classList.add('is-correct');
        opts.append(b);
      });
      ctx.panel(h('div', { class: 'card-narrow' }, h('span', { class: 'q-count' }, 'Question 1 of 3'), h('h2', null, s.q1.q), signs, opts, h('div', { class: 'explain' }, h('p', { class: 'muted small' }, 'Explain your answer (say or type it).'), explain.el)));
      if (R.q1) { ctx.feedback(s.q1.no + ' ' + s.q1.general, 'good'); ctx.primary('Next', () => go('q2'), { test: 'next' }); } else ctx.primary('Next', () => {}, { disabled: true });
      ctx.say(s.cues.q1);
    }

    function q2() {
      const reveal = !!R.q2;
      const ear = h('div', { class: 'ear-sign' }, window.Scene.cropBox('A16', M.A16_CARDS.ear, { alt: 'Blue circle sign showing a head wearing ear protectors' }),
        h('div', { class: 'ear-word' + (reveal ? ' shown' : '') }, reveal ? 'WEAR EAR PROTECTION' : ''));
      const opts = h('div', { class: 'options' });
      s.q2.options.forEach((o, i) => {
        const b = h('button', { type: 'button', class: 'option' + (reveal && o.correct ? ' is-correct' : ''), 'data-test': 'q2-' + 'abc'[i], disabled: reveal || null, onclick: () => {
          ctx.attempt('decode-q2');
          if (o.correct) {
            R.q2 = 'B'; ctx.save(); window.SFX.good();
            b.classList.add('is-correct'); opts.querySelectorAll('button').forEach(x => x.disabled = true);
            const w = ear.querySelector('.ear-word'); w.textContent = 'WEAR EAR PROTECTION'; w.classList.add('shown');
            ctx.feedback(s.q2.right, 'good'); follow();
          } else { b.classList.add('is-wrong'); shake(b); ctx.feedback(s.q2.wrong, 'hint'); }
        } }, h('span', { class: 'letter' }, 'ABC'[i]), h('span', null, o.t));
        opts.append(b);
      });
      const followHost = h('div', { class: 'follow' });
      ctx.panel(h('div', { class: 'card-narrow' }, h('span', { class: 'q-count' }, 'Question 2 of 3'), h('h2', null, s.q2.q), ear, opts, followHost));
      ctx.primary('Next', () => {}, { disabled: true });
      if (reveal) { ctx.feedback(s.q2.right, 'good'); follow(); }
      ctx.say(s.cues.q2);

      function follow() {
        followHost.innerHTML = '';
        const hint = h('p', { class: 'hint-text', hidden: true }, s.q2.followHint);
        const result = h('div');
        const v = ctx.voice({ placeholder: 'The blue circle …', onSubmit: (t, m) => { R.follow = m.hasTranscript ? t : '[recording]'; ctx.save(); showModel(); } });
        followHost.append(h('h3', null, s.q2.follow), v.el, btn('Hint', { icon: 'hint', kind: 'ghost', cls: 'small', onClick: () => hint.hidden = false }), hint, result);
        if (R.follow) showModel();
        function showModel() {
          result.innerHTML = '';
          if (R.follow && R.follow !== '[recording]') result.append(h('div', { class: 'yours' }, h('span', { class: 'muted small' }, 'Your answer'), h('p', null, R.follow)));
          result.append(h('div', { class: 'model' }, h('span', { class: 'muted small' }, 'Model answer'), h('p', null, s.q2.model)));
          ctx.feedback(s.q2.final, 'good', followHost);
          ctx.primary('Next', () => go('q3'), { test: 'next' });
        }
      }
    }

    function q3() {
      const hints = h('div', { class: 'hint-chips', hidden: true }, s.q3.hints.map(w => h('span', { class: 'fchip' }, w)));
      const out = h('p', { class: 'sticky-text' }, R.q3 ? 'I think ' + R.q3 : '');
      const v = ctx.voice({ stem: s.q3.stem, placeholder: '…', onSubmit: (t, m) => {
        R.q3 = m.hasTranscript ? t.replace(/^i think\s*/i, '') : '(spoken answer)'; ctx.save();
        out.textContent = 'I think ' + R.q3; done();
      } });
      ctx.panel(h('div', { class: 'card-narrow' }, h('span', { class: 'q-count' }, 'Question 3 of 3'),
        h('div', { class: 'sticky big' }, h('h2', null, s.q3.q), out), v.el,
        btn('Show word hints', { icon: 'hint', kind: 'ghost', cls: 'small', onClick: () => hints.hidden = false }), hints));
      ctx.primary('Continue', () => {}, { disabled: true });
      if (R.q3) done();
      function done() { ctx.feedback(s.q3.feedback, 'good'); ctx.complete(); ctx.continueBtn(); }
    }
    draw();
  };

  A._draggable = draggable;
  A._shake = shake;
})();
