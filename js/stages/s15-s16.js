/* Stage 1.5 · Optional reading (hidden by default) and Stage 1.6 · Read, understand and act. */
(function () {
  const A = window.SEG1_ACTIVITIES = window.SEG1_ACTIVITIES || {};
  const { h, btn, icon, reducedMotion } = window.U;
  const M = window.SEG1_MANIFEST, L = window.SEG1_LOGIC;
  const shake = el => { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); };

  /* Passage with glossary words as buttons. */
  function passage(s, opts) {
    opts = opts || {};
    const p = h('p', { class: 'passage' });
    s.passage.forEach((sent, i) => {
      const span = h('span', { class: 'sent', 'data-i': i });
      let rest = sent;
      Object.values(s.glossary || window.SEG1_SCREENS.GLOSSARY).forEach(g => {
        const at = rest.indexOf(g.match);
        if (at >= 0 && opts.glossary) {
          span.append(rest.slice(0, at));
          span.append(h('button', { type: 'button', class: 'gloss', 'data-word': g.word, onclick: e => { e.stopPropagation(); opts.onGloss(g, e.currentTarget); } }, g.match));
          rest = rest.slice(at + g.match.length);
        }
      });
      span.append(rest);
      p.append(span, ' ');
    });
    return p;
  }

  A.readR = function (ctx) {
    const s = ctx.screen;
    ctx.board('A15');
    ctx.layout({ mode: 'board', panel: 'center', caption: 'top', wide: true });
    const pop = h('div', { class: 'gloss-pop', role: 'dialog', hidden: true });
    const showGloss = (g, el) => {
      pop.innerHTML = '';
      pop.append(h('strong', null, g.word), h('span', { class: 'ipa' }, g.ipa), h('p', null, g.meaning), btn('Hear it', { icon: 'sound', cls: 'small', onClick: () => window.Audio_.say(g.word) }), btn('', { icon: 'close', kind: 'ghost', cls: 'small', aria: 'Close', onClick: () => { pop.hidden = true; el.focus(); } }));
      pop.hidden = false; window.Audio_.say(g.word);
      const r = el.getBoundingClientRect(), host = pop.parentElement.getBoundingClientRect();
      pop.style.left = (r.left - host.left) + 'px'; pop.style.top = (r.bottom - host.top + 8) + 'px';
    };
    ctx.panel(h('div', { class: 'reading-split' },
      h('article', { class: 'reading big' }, h('h2', null, s.text.title), passage(s, { glossary: true, onGloss: showGloss }), pop),
      h('aside', { class: 'code-side' }, h('h3', null, 'Colours and meanings'), window.UI.codeCard({ compact: true, checked: false }))));
    ctx.primary('Continue', () => { ctx.complete(); ctx.next(); }, { test: 'continue' });
    ctx.say(s.cues.intro);
  };

  A.highlight = function (ctx) {
    const s = ctx.screen, st = ctx.st;
    ctx.board('A15');
    ctx.layout({ mode: 'board', panel: 'center', caption: 'top' });
    let chosen = st.responses.highlight != null ? st.responses.highlight : null;
    const p = passage(s, {});
    p.classList.add('highlightable');
    const mark = () => p.querySelectorAll('.sent').forEach(x => { const on = +x.dataset.i === chosen; x.classList.toggle('hl', on); x.setAttribute('aria-pressed', String(on)); });
    p.querySelectorAll('.sent').forEach(x => {
      x.tabIndex = 0; x.setAttribute('role', 'button');
      x.addEventListener('click', () => { if (String(window.getSelection()).trim().length > 3) return; chosen = +x.dataset.i; mark(); });
      x.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); chosen = +x.dataset.i; mark(); } });
    });
    ctx.scope.on(document, 'mouseup', () => {
      const sel = window.getSelection(), txt = String(sel).trim();
      if (!txt || !sel.anchorNode || !p.contains(sel.anchorNode)) return;
      const hit = s.passage.findIndex(sent => L.selectionCoversSentence(txt, sent));
      chosen = hit >= 0 ? hit : -1;
      ctx.scope.selection = txt;
      mark();
    });
    ctx.panel(h('div', { class: 'card-narrow' }, h('p', { class: 'task-line' }, icon('highlight'), s.text.instruction), h('article', { class: 'reading big' }, p)));
    mark();
    ctx.primary('Submit', () => {
      ctx.attempt('highlight');
      st.responses.highlight = chosen; ctx.save();
      if (chosen === s.target) { ctx.feedback(s.feedback.right, 'good'); window.SFX.good(); ctx.complete(); ctx.continueBtn(); }
      else ctx.feedback(s.feedback.wrong, 'hint');
    }, { icon: 'check', test: 'submit' });
    if (ctx.isDone()) { ctx.feedback(s.feedback.right, 'good'); ctx.continueBtn(); }
    ctx.test = { choose: i => { chosen = i; mark(); } };
    window.__highlight = ctx.test;
    ctx.say(s.cues.intro);
  };

  A.tableTap = function (ctx) {
    const s = ctx.screen, st = ctx.st;
    ctx.board('A15');
    ctx.layout({ mode: 'board', panel: 'center', caption: 'top' });
    const sel = new Set(st.responses.tableTap || []);
    const card = window.UI.codeCard({ checked: false });
    card.querySelectorAll('.cc-row:not(.cc-head)').forEach(row => {
      row.tabIndex = 0; row.setAttribute('role', 'button'); row.setAttribute('data-test', 'row-' + row.dataset.group);
      const toggle = () => { const g = row.dataset.group; if (sel.has(g)) sel.delete(g); else { if (sel.size >= 2) sel.delete([...sel][0]); sel.add(g); } sync(); };
      row.addEventListener('click', toggle);
      row.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
    });
    function sync() { card.querySelectorAll('.cc-row:not(.cc-head)').forEach(r => { const on = sel.has(r.dataset.group); r.classList.toggle('picked', on); r.setAttribute('aria-pressed', String(on)); }); }
    ctx.panel(h('div', { class: 'card-narrow' }, h('p', { class: 'task-line' }, s.text.instruction), card));
    sync();
    ctx.primary('Check', () => {
      ctx.attempt('tableTap');
      st.responses.tableTap = [...sel]; ctx.save();
      if (sel.size === 2 && sel.has('prohibition') && sel.has('fire')) { ctx.feedback(s.feedback.right, 'good'); window.SFX.good(); ctx.complete(); ctx.continueBtn(); }
      else ctx.feedback(s.feedback.wrong, 'hint');
    }, { icon: 'check', test: 'check' });
    if (ctx.isDone()) { ctx.feedback(s.feedback.right, 'good'); ctx.continueBtn(); }
    ctx.say(s.cues.intro);
  };

  A.chat = function (ctx) {
    const s = ctx.screen, st = ctx.st;
    ctx.board('A15');
    ctx.layout({ mode: 'board', panel: 'center', caption: 'top' });
    const avatar = window.Scene.cropBox('A09', M.REGIONS.A09.face, { cls: 'avatar', alt: 'Your cousin' });
    const log = h('div', { class: 'chat-log', 'aria-live': 'polite' });
    const bubble = (who, ...kids) => { const b = h('div', { class: 'bubble ' + who }, kids); log.append(b); log.scrollTop = log.scrollHeight; return b; };
    const R = st.responses.chat;
    const v = ctx.voice({ label: 'Record', placeholder: 'Type a reply', submitLabel: 'Send', onSubmit: (t, m) => send(t, m) });
    const phone = h('div', { class: 'phone' }, h('div', { class: 'phone-head' }, avatar, h('div', null, h('strong', null, 'Cousin'), h('span', { class: 'muted small' }, 'online'))), log, h('div', { class: 'phone-input' }, h('p', { class: 'task-line small' }, s.text.instruction), v.el));
    ctx.panel(h('div', { class: 'chat' }, phone));
    const typing = bubble('in typing', h('span', { class: 'dots' }, h('i'), h('i'), h('i')));
    ctx.scope.timeout(() => { typing.remove(); bubble('in', s.cues.intro[0].text); if (R) replay(); }, window.Audio_.fast ? 5 : 700);
    async function send(t, m) {
      if (st.responses.chat) return;
      st.responses.chat = m.hasTranscript ? t : '[voice message]'; ctx.save();
      replay();
      await ctx.say(s.cues.thanks, { noReplay: true });
    }
    function replay() {
      const r = st.responses.chat;
      bubble('out', r === '[voice message]' ? [icon('mic'), ' Voice message'] : r);
      bubble('in', s.cues.thanks[0].text);
      log.append(h('div', { class: 'model' }, h('span', { class: 'muted small' }, 'Model answer'), h('p', null, s.model)));
      ctx.complete(); ctx.continueBtn();
    }
    ctx.primary('Continue', () => {}, { disabled: true });
    ctx.say(s.cues.intro);
  };

  /* ── 1.6 ─────────────────────────────────────── */
  function you(f, at) { const y = h('span', { class: 'you', 'aria-hidden': 'true' }, h('span', null, 'You')); f.place(y, at); return y; }
  function moveYou(y, f, to, slow) {
    y.classList.toggle('slow', !!slow);
    Object.assign(y.style, window.Scene.pct(to, f.asset));
  }

  A.exit = function (ctx) {
    const s = ctx.screen, st = ctx.st, R = M.REGIONS.A17;
    ctx.layout({ mode: 'scene', panel: 'bottom-right', caption: 'bottom-left' });
    const f = ctx.frame('A17');
    const y = you(f, [785, 800, 100, 100]);
    let done = ctx.isDone();
    const hot = (key, label, rect) => {
      const b = h('button', { type: 'button', class: 'hotspot', 'data-test': 'sign-' + key, 'aria-label': label + ' sign', onclick: () => choose(key, b) });
      f.place(b, rect); return b;
    };
    hot('exit', 'EXIT', R.exit); hot('noexit', 'NO EXIT', R.noexit); hot('alarm', 'FIRE ALARM', R.alarm);
    const choices = h('div', { class: 'options row' }, [['exit', 'EXIT'], ['noexit', 'NO EXIT'], ['alarm', 'FIRE ALARM']].map(([k, t]) => h('button', { type: 'button', class: 'option', 'data-test': 'choice-' + k, onclick: e => choose(k, e.currentTarget) }, t)));
    ctx.panel(h('p', { class: 'task-line' }, 'Which sign shows you the way out?'), choices);
    function choose(k, el) {
      if (done) return;
      ctx.attempt('exit');
      st.responses.exit = k; ctx.save();
      if (k === 'exit') { done = true; moveYou(y, f, [520, 560, 100, 100]); ctx.feedback(s.feedback.right, 'good'); window.SFX.good(); ctx.complete(); ctx.continueBtn(); }
      else { shake(el); ctx.feedback(s.feedback.wrong, 'hint'); }
    }
    if (done) { moveYou(y, f, [520, 560, 100, 100]); ctx.feedback(s.feedback.right, 'good'); ctx.continueBtn(); } else ctx.primary('Continue', () => {}, { disabled: true });
    ctx.say(s.cues.intro);
  };

  A.box = function (ctx) {
    const s = ctx.screen, R = M.REGIONS.A18;
    ctx.layout({ mode: 'scene', panel: 'bottom-right', caption: 'top-left' });
    const f = ctx.frame('A18');
    let done = ctx.isDone();
    const zone = (key, label, rect) => { const b = h('button', { type: 'button', class: 'hotspot zone', 'data-test': 'zone-' + key, 'aria-label': label, onclick: () => choose(key, b) }); f.place(b, rect); return b; };
    zone('store', 'STORE AREA', R.store); zone('keep', 'KEEP CLEAR', R.keep);
    const choices = h('div', { class: 'options row' }, [['store', 'STORE AREA'], ['keep', 'KEEP CLEAR']].map(([k, t]) => h('button', { type: 'button', class: 'option', 'data-test': 'choice-' + k, onclick: e => choose(k, e.currentTarget) }, t)));
    ctx.panel(h('p', { class: 'task-line' }, 'Where should you put the box?'), choices);
    function place() { const b = h('span', { class: 'placed-box' }, h('span', { class: 'flap' })); f.place(b, [420, 470, 180, 140]); }
    function choose(k, el) {
      if (done) return;
      ctx.attempt('box'); ctx.st.responses.box = k; ctx.save();
      if (k === 'store') { done = true; place(); ctx.feedback(s.feedback.right, 'good'); window.SFX.good(); ctx.complete(); ctx.continueBtn(); }
      else { shake(el); ctx.feedback(s.feedback.wrong, 'hint'); }
    }
    if (done) { place(); ctx.feedback(s.feedback.right, 'good'); ctx.continueBtn(); } else ctx.primary('Continue', () => {}, { disabled: true });
    ctx.say(s.cues.intro);
  };

  A.warning = function (ctx) {
    const s = ctx.screen;
    ctx.layout({ mode: 'scene', panel: 'bottom-right', caption: 'top-left' });
    const f = ctx.frame('A02');
    const y = you(f, [520, 820, 100, 100]);
    const stop = h('span', { class: 'stop-mark', hidden: true }, icon('pause'));
    f.place(stop, [660, 720, 90, 90]);
    let done = ctx.isDone();
    const opts = h('div', { class: 'options' }, s.options.map((o, i) => h('button', { type: 'button', class: 'option', 'data-test': 'act-' + 'abc'[i], onclick: e => choose(o, e.currentTarget) }, h('span', { class: 'letter' }, 'ABC'[i]), h('span', null, o.t))));
    ctx.panel(h('p', { class: 'task-line' }, 'What should you do?'), opts);
    function choose(o, el) {
      if (done) return;
      ctx.attempt('warning'); ctx.st.responses.warning = o.t; ctx.save();
      if (o.correct) {
        done = true; stop.hidden = true; el.classList.add('is-correct');
        y.classList.add('careful'); moveYou(y, f, [1150, 800, 100, 100], true);
        ctx.feedback(s.feedback.right, 'good'); window.SFX.good(); ctx.complete(); ctx.continueBtn();
      } else {
        el.classList.add('is-wrong'); shake(el);
        moveYou(y, f, [600, 810, 100, 100]); stop.hidden = false;
        ctx.feedback(s.feedback.wrong, 'hint');
        ctx.scope.timeout(() => { if (!done) moveYou(y, f, [520, 820, 100, 100]); }, 1400);
      }
    }
    if (done) { moveYou(y, f, [1150, 800, 100, 100]); ctx.feedback(s.feedback.right, 'good'); ctx.continueBtn(); } else ctx.primary('Continue', () => {}, { disabled: true });
    ctx.say(s.cues.intro);
  };

  /* Mystery reveals: masked close-up → learner guess → zoom out → keep/change → follow-up/model. */
  function mysteryBase(ctx, cfg) {
    const s = ctx.screen, st = ctx.st;
    const R = st.responses[s.id] = st.responses[s.id] || {};
    ctx.layout({ mode: 'scene', panel: 'left', caption: 'bottom-right' });
    const f = ctx.frame(s.region[0]);
    const rect = M.REGIONS[s.region[0]][s.region[1]];
    f.el.classList.add('zoomable');
    const zoomed = () => f.zoomTo(rect, s.zoom);
    let step = R.revised != null ? 'follow' : R.initial != null ? 'look' : 'guess';
    if (step === 'guess') zoomed();
    function go(n) { step = n; draw(); }
    function draw() {
      ctx.feedback(null);
      if (step === 'guess') return cfg.guess(R, () => { f.zoomOut(); ctx.save(); go('look'); });
      f.zoomOut();
      if (step === 'look') return look();
      cfg.after(R, f);
    }
    function look() {
      const yours = h('div', { class: 'yours' }, h('span', { class: 'muted small' }, 'Your guess'), h('p', null, cfg.show(R.initial)));
      const changeHost = h('div');
      ctx.panel(h('h2', null, s.text.look || 'Look at the place.'), yours,
        h('div', { class: 'row' },
          btn(s.text.keep || 'Keep my guess', { kind: 'secondary', test: 'keep', onClick: () => { R.revised = R.initial; R.kept = true; ctx.save(); go('follow'); } }),
          btn(s.text.change || 'Change it', { kind: 'secondary', test: 'change', onClick: () => { changeHost.innerHTML = ''; changeHost.append(cfg.reviseInput(R, () => { R.kept = false; ctx.save(); go('follow'); })); } })),
        changeHost);
      ctx.primary('Continue', () => {}, { disabled: true });
    }
    draw();
    return { f };
  }

  A.mystery = function (ctx) {
    const s = ctx.screen;
    mysteryBase(ctx, {
      show: v => 'I think this sign means ' + v,
      guess(R, next) {
        const v = ctx.voice({ stem: s.text.stem, placeholder: '…', onSubmit: (t, m) => { R.initial = m.hasTranscript ? t.replace(/^i think (this sign means )?/i, '') : '(spoken guess)'; next(); } });
        ctx.panel(h('h2', null, 'What do you think this sign means?'), v.el);
        ctx.primary('Continue', () => {}, { disabled: true });
        ctx.say(s.cues.intro);
      },
      reviseInput(R, done) {
        const v = ctx.voice({ stem: s.text.stem, placeholder: '…', onSubmit: (t, m) => { R.revised = m.hasTranscript ? t.replace(/^i think (this sign means )?/i, '') : '(spoken guess)'; done(); } });
        v.setValue(R.initial && R.initial[0] !== '(' ? R.initial : ''); v.showTyping(false);
        return v.el;
      },
      after(R) {
        const res = h('div');
        const v = ctx.voice({ placeholder: 'The colour, the picture, the place …', onSubmit: (t, m) => { R.clues = m.hasTranscript ? t : '(spoken answer)'; ctx.save(); model(); } });
        ctx.panel(h('div', { class: 'yours' }, h('span', { class: 'muted small' }, R.kept ? 'Your guess' : 'Your first guess → your new answer'), h('p', null, R.kept ? R.initial : `${R.initial} → ${R.revised}`)),
          h('h3', null, s.text.follow), v.el, res);
        ctx.primary('Continue', () => {}, { disabled: true });
        if (R.clues) model();
        function model() { res.innerHTML = ''; res.append(h('div', { class: 'model' }, h('span', { class: 'muted small' }, 'Model answer'), h('p', null, s.model))); ctx.complete(); ctx.continueBtn(); }
      }
    });
  };

  A.flammable = function (ctx) {
    const s = ctx.screen, st = ctx.st;
    const two = (R, key, done) => {
      const a = h('input', { class: 'field', placeholder: 'something that …', 'aria-label': 'Flammable means', 'data-test': 'flam-1', value: R[key] ? R[key].means : '' });
      const b = h('input', { class: 'field', placeholder: 'the picture, the place …', 'aria-label': 'because', 'data-test': 'flam-2', value: R[key] ? R[key].because : '' });
      const v = ctx.voice({ placeholder: 'Or say your whole answer', typing: 'later', onSubmit: (t, m) => { R[key] = { means: m.hasTranscript ? t : '(spoken answer)', because: '' }; ctx.save(); done(); } });
      const form = h('form', { class: 'blanks', onsubmit: e => { e.preventDefault(); if (!a.value.trim()) { a.focus(); return; } R[key] = { means: a.value.trim(), because: b.value.trim() }; ctx.save(); done(); } },
        h('label', null, h('span', { class: 'stem' }, s.text.stem1), a), h('label', null, h('span', { class: 'stem' }, s.text.stem2), b),
        btn('Submit', { kind: 'primary', cls: 'small', test: 'flam-submit' }));
      form.querySelector('button').type = 'submit';
      return h('div', null, form, h('p', { class: 'muted small' }, 'Or record your answer:'), v.el);
    };
    const show = v => v ? `I think flammable means ${v.means}${v.because ? ' because ' + v.because : ''}` : '';
    mysteryBase(ctx, {
      show: v => show(v).replace('I think flammable means ', ''),
      guess(R, next) {
        ctx.panel(h('h2', null, 'What do you think ‘flammable’ means?'), two(R, 'initial', next));
        ctx.primary('Continue', () => {}, { disabled: true });
        ctx.say(s.cues.intro);
      },
      reviseInput(R, done) { return two(R, 'revised', done); },
      after(R) {
        const W = s.word;
        if (!st.words.some(w => w.word === W.word)) { st.words.push(Object.assign({ id: 'flammable' }, W)); ctx.save(); window.UI.toast('Flammable saved to My Words.'); }
        ctx.panel(
          h('div', { class: 'yours' }, h('span', { class: 'muted small' }, 'Your answers'), h('p', null, show(R.initial)), R.kept ? null : h('p', null, '→ ' + show(R.revised))),
          h('div', { class: 'word-card' }, h('div', null, h('strong', { class: 'word' }, W.word), h('span', { class: 'ipa' }, W.ipa)), h('p', null, W.meaning), btn('Hear it', { icon: 'sound', cls: 'small', onClick: () => window.Audio_.say(W.word) })),
          h('div', { class: 'model' }, h('span', { class: 'muted small' }, 'Model answer'), h('p', null, s.model)));
        ctx.feedback(s.feedback.done, 'info');
        ctx.complete(); ctx.continueBtn();
      }
    });
  };
})();
