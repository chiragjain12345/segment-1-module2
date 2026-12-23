/* Stage 1.4 · Sign maker's workshop. */
(function () {
  const A = window.SEG1_ACTIVITIES = window.SEG1_ACTIVITIES || {};
  const { h, btn, icon } = window.U;
  const M = window.SEG1_MANIFEST, L = window.SEG1_LOGIC, Signs = window.Signs;
  const SIGN_IDS = ['glasses', 'forklift', 'alarm'];

  /** A12 with blank plates over signs that are not approved yet, so answers stay hidden. */
  function workshopScene(ctx, revealId) {
    const st = ctx.st;
    const f = ctx.frame('A12');
    SIGN_IDS.forEach(id => {
      const r = M.REGIONS.A12[id];
      const approved = st.approvedSigns.includes(id);
      if (!approved) f.place(h('span', { class: 'cover-plate', 'aria-hidden': 'true' }, h('span', null, '?')), r);
      else if (id === revealId) {
        f.place(h('span', { class: 'cover-plate lift', 'aria-hidden': 'true' }), r);
        f.place(h('span', { class: 'reveal-ring' }), [r[0] - 14, r[1] - 14, r[2] + 28, r[3] + 28]);
      }
    });
    return f;
  }

  A.workshopIntro = function (ctx) {
    const s = ctx.screen;
    ctx.layout({ mode: 'scene', panel: 'center-small', caption: 'bottom-left' });
    ctx.frame('A05');
    ctx.panel(h('div', { class: 'task-card' }, h('h2', null, s.text.title), h('p', null, 'Three new signs. Check each one with your code card.')));
    ctx.primary(s.text.start, () => { ctx.complete(); ctx.next(); }, { icon: 'play', test: 'start-game' });
    ctx.say(s.cues.intro);
  };

  A.editor = function (ctx) {
    const s = ctx.screen, st = ctx.st, def = s.sign, id = s.signId;
    st.editor = st.editor || {};
    const cur = () => st.editor[id] = st.editor[id] || Object.assign({}, def.start);

    function counter(n) { return h('span', { class: 'counter', 'data-test': 'ws-counter' }, `${n}/3`); }

    function edit() {
      ctx.board('A05');
      ctx.layout({ mode: 'board', panel: 'center', caption: 'top', wide: true });
      const c = cur();
      const signHost = h('div', { class: 'ed-sign' });
      const drawSign = () => { signHost.innerHTML = ''; signHost.append(Signs.render({ shape: c.shape, colour: c.colour, picto: def.picto, label: def.label })); syncPressed(); };
      const colours = h('div', { class: 'ed-col', role: 'group', 'aria-label': 'Colour' }, h('span', { class: 'tray-label' }, 'Colour'),
        Object.keys(M.COLOURS).map(k => h('button', { type: 'button', class: 'ed-opt', 'data-colour': k, 'data-test': 'ed-colour-' + k, 'aria-label': M.COLOURS[k].name, onclick: () => { c.colour = k; ctx.save(); ctx.feedback(null); drawSign(); } }, Signs.swatch(k), h('span', null, M.COLOURS[k].name))));
      const shapes = h('div', { class: 'ed-col', role: 'group', 'aria-label': 'Shape' }, h('span', { class: 'tray-label' }, 'Shape'),
        ['circle', 'circle-bar', 'triangle', 'square'].map(k => h('button', { type: 'button', class: 'ed-opt', 'data-shape': k, 'data-test': 'ed-shape-' + k, 'aria-label': M.SHAPES[k].name, onclick: () => { c.shape = k; ctx.save(); ctx.feedback(null); drawSign(); } }, Signs.shapeIcon(k), h('span', null, M.SHAPES[k].name))));
      function syncPressed() {
        colours.querySelectorAll('.ed-opt').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.colour === c.colour)));
        shapes.querySelectorAll('.ed-opt').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.shape === c.shape)));
      }
      ctx.panel(h('div', { class: 'editor' },
        h('div', { class: 'ed-top' }, h('div', null, h('span', { class: 'q-count' }, 'Sign editor'), h('h2', null, def.label)), counter(st.approvedSigns.filter(x => x !== id).length),
          h('details', { class: 'ed-code' }, h('summary', null, icon('notes'), 'Code card'), window.UI.codeCard({ compact: true, checked: false }))),
        h('div', { class: 'ed-body' }, colours, signHost, shapes)));
      drawSign();
      ctx.secondary(btn('Reset', { icon: 'reset', test: 'ed-reset', onClick: () => { st.editor[id] = Object.assign({}, def.start); ctx.save(); ctx.feedback('This sign is back to how it arrived.', 'info'); edit(); } }));
      ctx.primary('Approve', () => {
        ctx.attempt('editor-' + id);
        if (L.checkEditor(cur(), def.target)) {
          if (!st.approvedSigns.includes(id)) st.approvedSigns.push(id);
          ctx.save(); window.SFX.chime();
          placed(true);
        } else { window.SFX.soft(); ctx.feedback(s.feedback.wrong, 'hint'); }
      }, { icon: 'check', test: 'approve' });
    }

    function placed(fresh) {
      ctx.secondary();
      ctx.layout({ mode: 'scene', panel: 'bottom-right', caption: 'bottom-left' });
      workshopScene(ctx, id);
      ctx.panel(h('div', { class: 'placed' }, h('div', { class: 'row' }, h('strong', null, `Sign approved for ${def.place}.`), counter(st.approvedSigns.length))));
      ctx.feedback(s.feedback.right, 'good');
      ctx.complete();
      ctx.continueBtn();
      if (!fresh) ctx.secondary(btn('Edit again', { icon: 'reset', onClick: () => { edit(); } }));
    }

    if (st.approvedSigns.includes(id)) placed(false); else edit();
    ctx.say(s.cues.intro);
  };

  A.workshopDone = function (ctx) {
    const s = ctx.screen, st = ctx.st;
    const missing = SIGN_IDS.filter(x => !st.approvedSigns.includes(x));
    ctx.layout({ mode: 'scene', panel: 'bottom-right', caption: 'bottom-left' });
    const f = workshopScene(ctx);
    if (missing.length) {
      ctx.panel(h('p', null, 'Approve all three signs first.'));
      const target = window.SEG1_APP.screenBySign(missing[0]);
      ctx.primary('Go to ' + target.title, () => window.SEG1_APP.go(target.id, { push: true }));
      return;
    }
    SIGN_IDS.forEach((x, i) => { const r = M.REGIONS.A12[x]; const p = h('span', { class: 'ws-pin', style: { animationDelay: (i * 160) + 'ms' } }, icon('check')); f.place(p, [r[0] + r[2] / 2 - 28, r[1] - 70, 56, 56]); });
    const saveBtn = btn(s.text.save, { icon: 'album', test: 'save-signs', onClick: () => {
      st.notes.workshopSaved = true; ctx.save(); window.UI.toast('Three workshop signs saved to My Signs.');
      saveBtn.disabled = true; ctx.complete(); ctx.continueBtn();
    } });
    ctx.panel(h('div', { class: 'placed' }, h('div', { class: 'row' }, h('strong', null, s.text.done), h('span', { class: 'counter' }, '3/3')), saveBtn));
    if (st.notes.workshopSaved) { saveBtn.disabled = true; ctx.continueBtn(); }
    else { ctx.primary('Continue', () => {}, { disabled: true }); if (!st.substep['1.4.5-chime']) { st.substep['1.4.5-chime'] = true; ctx.save(); window.SFX.chime(); } }
    ctx.say(s.cues.intro);
  };
})();
