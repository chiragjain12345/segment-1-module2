/* Shell UI: dialogs, toasts, side panels (My Signs, My Notes, My Words, Settings) and the hidden dev panel. */
(function () {
  const { h, $, $$, btn, icon } = window.U;
  const M = window.SEG1_MANIFEST;

  let lastFocus = null, openSheet = null;

  function trapFocus(root, e) {
    if (e.key !== 'Tab') return;
    const f = $$('button:not([disabled]), [href], input, textarea, select, [tabindex]:not([tabindex="-1"])', root).filter(x => x.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  const UI = {
    toast(msg, type) {
      const host = $('#toasts');
      const t = h('div', { class: 'toast ' + (type || 'info'), role: 'status' }, icon(type === 'warn' ? 'info' : 'check'), h('span', null, msg));
      host.append(t);
      setTimeout(() => t.classList.add('out'), 3600);
      setTimeout(() => t.remove(), 4000);
    },

    /** Modal question. Resolves with the chosen button id. */
    ask({ title, body, buttons, content }) {
      return new Promise(resolve => {
        const prev = document.activeElement;
        window.Audio_.pause();
        const close = id => { ov.remove(); window.Audio_.resume(); if (prev && prev.focus) prev.focus(); resolve(id); };
        const card = h('div', { class: 'dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'dlg-t' },
          h('h2', { id: 'dlg-t' }, title), body ? h('p', null, body) : null, content || null,
          h('div', { class: 'dialog-actions' }, buttons.map(b => btn(b.label, { kind: b.kind || 'secondary', test: 'dlg-' + b.id, onClick: () => close(b.id) }))));
        const ov = h('div', { class: 'overlay', onkeydown: e => { trapFocus(card, e); if (e.key === 'Escape') close(null); } }, card);
        document.body.append(ov);
        setTimeout(() => { const f = card.querySelector('.btn.primary') || card.querySelector('button'); f && f.focus(); }, 30);
      });
    },

    /* ── Side panels ─────────────────────────────── */
    openPanel(kind) {
      if (openSheet) this.closePanel();
      lastFocus = document.activeElement;
      window.Audio_.pause();
      document.dispatchEvent(new CustomEvent('seg1:panel', { detail: { open: true } }));
      const titles = { signs: 'My Signs', notes: 'My Notes', words: 'My Words', settings: 'Settings' };
      const body = h('div', { class: 'sheet-body' });
      const sheet = h('aside', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'sheet-t', 'data-kind': kind },
        h('div', { class: 'sheet-head' }, h('h2', { id: 'sheet-t' }, titles[kind]),
          btn('', { icon: 'close', kind: 'ghost', aria: 'Close ' + titles[kind], test: 'sheet-close', onClick: () => this.closePanel() })), body);
      const scrim = h('div', { class: 'scrim', onclick: () => this.closePanel() });
      const wrap = h('div', { class: 'sheet-wrap', onkeydown: e => { trapFocus(sheet, e); if (e.key === 'Escape') this.closePanel(); } }, scrim, sheet);
      ({ signs: renderSigns, notes: renderNotes, words: renderWords, settings: renderSettings })[kind](body);
      document.body.append(wrap);
      openSheet = wrap;
      $('#app').setAttribute('aria-hidden', 'true');
      setTimeout(() => sheet.querySelector('button').focus(), 30);
    },
    closePanel() {
      if (!openSheet) return;
      openSheet.remove(); openSheet = null;
      $('#app').removeAttribute('aria-hidden');
      window.Audio_.resume();
      document.dispatchEvent(new CustomEvent('seg1:panel', { detail: { open: false } }));
      if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
    },
    get panelOpen() { return !!openSheet; },

    codeCard(opts) { return codeCard(opts || {}); },
    mapView(opts) { return mapView(opts || {}); }
  };

  /* My Signs: album by place and by category. */
  function renderSigns(body) {
    const st = window.Store.state;
    const entries = st.captures.map(c => Object.assign({}, c)).concat(st.supplied.map(s => Object.assign({}, s)));
    let mode = 'place';
    const tabs = h('div', { class: 'seg-tabs', role: 'tablist' });
    const content = h('div');
    const mk = (id, label) => {
      const b = h('button', { type: 'button', role: 'tab', class: 'seg-tab', 'aria-selected': String(mode === id), onclick: () => { mode = id; $$('.seg-tab', tabs).forEach(x => x.setAttribute('aria-selected', String(x === b))); draw(); } }, label);
      return b;
    };
    tabs.append(mk('place', 'By place'), mk('category', 'By category'));
    function draw() {
      content.innerHTML = '';
      if (!entries.length && !st.approvedSigns.length && !st.others.length) { content.append(h('p', { class: 'muted' }, 'No photos yet. Take photos of signs on your walk.')); return; }
      if (mode === 'place') {
        M.PLACE_ORDER.forEach(p => {
          const list = entries.filter(e => e.place === p);
          if (!list.length) return;
          content.append(h('h3', null, M.PLACES[p].name), h('div', { class: 'album-grid' }, list.map(e => window.Scene.photo(e, { caption: true }))));
        });
      } else {
        M.GROUP_ORDER.forEach(g => {
          const list = entries.filter(e => M.SIGNS[e.key].group === g);
          if (!list.length) return;
          content.append(h('h3', null, M.GROUPS[g].name + ' · ' + M.GROUPS[g].short), h('div', { class: 'album-grid' }, list.map(e => window.Scene.photo(e, { caption: true }))));
        });
      }
      if (st.approvedSigns.length && st.notes.workshopSaved) {
        content.append(h('h3', null, 'Workshop'), h('div', { class: 'album-grid' }, st.approvedSigns.map(id => {
          const s = window.SEG1_APP.screenBySign(id).sign;
          return h('figure', { class: 'photo sign-photo' }, window.Signs.render({ shape: s.target.shape, colour: s.target.colour, picto: s.picto, label: s.label }), h('figcaption', null, s.label.replace(/\b\w+/g, w => w[0] + w.slice(1).toLowerCase())), h('span', { class: 'tag-place' }, 'Workshop'));
        })));
      }
      if (st.others.length) content.append(h('h3', null, 'Other Photos'), h('div', { class: 'album-grid' }, st.others.map(e => window.Scene.photo(e, { caption: true }))));
    }
    draw();
    body.append(tabs, content);
  }

  /* My Notes: prediction, code card, map. */
  function renderNotes(body) {
    const st = window.Store.state;
    let any = false;
    if (st.prediction) { any = true; body.append(h('h3', null, 'My prediction'), h('div', { class: 'sticky' }, h('p', null, 'I think ' + st.prediction.replace(/^i think\s*/i, '')))); }
    if (st.notes.codeCard) { any = true; body.append(h('h3', null, 'My code card'), codeCard({ checked: st.codeChecked })); }
    if (st.notes.map) { any = true; body.append(h('h3', null, 'My map'), mapView({ pins: st.pins, readonly: true })); }
    if (!any) body.append(h('p', { class: 'muted' }, 'Your prediction, code card and map will appear here.'));
  }

  /* My Words */
  function renderWords(body) {
    const st = window.Store.state;
    if (!st.words.length) { body.append(h('p', { class: 'muted' }, 'New words you learn will appear here.')); return; }
    st.words.forEach(w => body.append(h('div', { class: 'word-card' },
      h('div', null, h('strong', { class: 'word' }, w.word), h('span', { class: 'ipa' }, w.ipa)),
      h('p', null, w.meaning),
      btn('Hear it', { icon: 'sound', cls: 'small', onClick: () => window.Audio_.say(w.word) }))));
  }

  /* Settings */
  function renderSettings(body) {
    const st = window.Store.state;
    const pic = h('input', { class: 'field', id: 'pic-name', value: st.picName, maxlength: 30 });
    pic.addEventListener('change', () => { st.picName = pic.value.trim() || window.SEG1_CONFIG.picName; window.Store.save(); UI.toast('Name saved.'); });
    body.append(
      h('label', { class: 'set-row', for: 'pic-name' }, h('span', null, 'Person in charge’s name'), pic),
      h('div', { class: 'set-row' }, h('span', null, 'Speech-to-text'), h('span', { class: 'muted' }, st.speechConsent ? ({ allow: 'On', record: 'Record only', type: 'Typing' })[st.speechConsent] : 'Ask me'),
        btn('Ask again', { cls: 'small', onClick: () => { st.speechConsent = null; window.Store.save(); UI.toast('You will be asked next time you record.'); } })),
      h('div', { class: 'set-row' }, h('span', null, 'Keyboard'), h('span', { class: 'muted' }, 'Arrow keys move the camera. Space takes a photo. Tab moves between controls.')),
      h('div', { class: 'set-row danger' }, h('span', null, 'Reset progress'), btn('Reset', { icon: 'reset', cls: 'small', test: 'reset', onClick: async () => {
        const c = await UI.ask({ title: 'Reset your progress?', body: 'This clears your badge, photos, notes and answers on this device.', buttons: [{ id: 'yes', label: 'Reset', kind: 'primary' }, { id: 'no', label: 'Cancel' }] });
        if (c === 'yes') { UI.closePanel(); window.SEG1_APP.resetAll(); }
      } }))
    );
    if (window.Store.memoryOnly) body.append(h('p', { class: 'notice' }, 'Progress is kept in memory only on this browser and will be lost when you close the page.'));
  }

  /* Code card (five rows). opts.rows: subset of groups to show; opts.checked */
  function codeCard(opts) {
    const st = window.Store.state;
    const rows = opts.rows || M.GROUP_ORDER;
    const table = h('div', { class: 'code-card' + (opts.compact ? ' compact' : ''), role: 'table', 'aria-label': 'Sign code card' },
      h('div', { class: 'cc-row cc-head', role: 'row' }, ['Group', 'Colour', 'Shape', 'Meaning'].map(t => h('span', { role: 'columnheader' }, t))));
    rows.forEach(g => {
      const G = M.GROUPS[g];
      table.append(h('div', { class: 'cc-row', role: 'row', 'data-group': g },
        h('span', { role: 'cell', class: 'cc-g' }, G.name),
        h('span', { role: 'cell' }, window.Signs.swatch(G.colour), M.COLOURS[G.colour].name),
        h('span', { role: 'cell' }, window.Signs.shapeIcon(G.shape, G.colour), M.SHAPES[G.shape].name),
        h('span', { role: 'cell' }, G.meaning)));
    });
    const wrap = h('div', { class: 'code-wrap' }, table);
    if (opts.checked || (opts.checked == null && st.codeChecked)) wrap.append(h('span', { class: 'stamp' }, icon('check'), 'Checked'));
    return wrap;
  }

  /* Floor plan with pins. opts: { pins, onRoom(place), readonly } */
  function mapView(opts) {
    const a = M.ASSETS.A04;
    const f = window.Scene.frame('A04', { cls: 'plan' });
    M.PLACE_ORDER.forEach(p => {
      const room = h('button', { type: 'button', class: 'room-hit', 'data-place': p, 'aria-label': M.PLACES[p].name, disabled: opts.readonly || !opts.onRoom ? true : null, onclick: () => opts.onRoom && opts.onRoom(p) });
      f.place(room, M.PLACES[p].plan);
    });
    const counts = {};
    (opts.pins || []).forEach(pin => {
      const r = M.PLACES[pin.place].plan; const n = counts[pin.place] = (counts[pin.place] || 0) + 1;
      const x = r[0] + r[2] * (0.25 + 0.22 * (n - 1)), y = r[1] + r[3] * 0.62;
      const el = h('span', { class: 'pin' + (pin.fresh ? ' drop' : ''), title: M.SIGNS[pin.sign].label }, icon('pin'), h('span', { class: 'pin-label' }, M.SIGNS[pin.sign].label));
      f.place(el, [x - 40, y - 80, 80, 80]);
      pin.fresh = false;
    });
    return f.el;
  }

  /* ── Dev panel (Shift + Alt + D, or ?dev=1) ───── */
  UI.devPanel = function () {
    const app = window.SEG1_APP, st = window.Store.state;
    const existing = $('.devpanel'); if (existing) { existing.remove(); return; }
    const list = h('div', { class: 'dev-list' });
    window.SEG1_SCREENS.SCREENS.forEach(s => {
      const hidden = s.stage === '1.5' && !st.route.enableStage15;
      list.append(h('button', { type: 'button', class: 'dev-item' + (hidden ? ' is-hidden' : '') + (st.completed[s.id] ? ' is-done' : ''), onclick: () => { if (hidden) { st.route.enableStage15 = true; } app.go(s.id, { push: true }); panel.remove(); } },
        h('b', null, s.id), ' ', s.title, hidden ? ' (hidden)' : ''));
    });
    const panel = h('div', { class: 'devpanel', role: 'dialog', 'aria-label': 'Developer navigation' },
      h('div', { class: 'dev-head' }, h('strong', null, 'Developer navigation'), btn('', { icon: 'close', kind: 'ghost', aria: 'Close', onClick: () => panel.remove() })),
      h('label', { class: 'dev-toggle' }, h('input', { type: 'checkbox', checked: st.route.enableStage15 || null, onchange: e => { app.setStage15(e.target.checked); panel.remove(); UI.devPanel(); } }), ' enableStage15 (show 1.5)'),
      h('label', { class: 'dev-toggle' }, h('input', { type: 'checkbox', checked: document.body.classList.contains('show-hotspots') || null, onchange: e => document.body.classList.toggle('show-hotspots', e.target.checked) }), ' Show hotspots'),
      h('div', { class: 'dev-row' }, btn('Seed demo state', { cls: 'small', onClick: () => { app.seedDemo(); UI.toast('Demo state seeded'); } }), btn('Reset', { cls: 'small', onClick: () => { panel.remove(); app.resetAll(); } })),
      h('p', { class: 'muted small' }, `Visible screens: ${app.visible().length}. Route: ${st.route.enableStage15 ? 'expanded' : 'default'}.`),
      list);
    document.body.append(panel);
  };

  window.UI = UI;
})();
