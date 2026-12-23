/* Stage 1.7 · Report to reception and Stage 1.8 · Railway station warnings. */
(function () {
  const A = window.SEG1_ACTIVITIES = window.SEG1_ACTIVITIES || {};
  const { h, btn, icon } = window.U;
  const M = window.SEG1_MANIFEST, L = window.SEG1_LOGIC;

  /* Shared report workspace: floor plan + photo roll + voice. */
  function reportUI(ctx, opts) {
    const st = ctx.st;
    ctx.layout({ mode: 'scene', panel: 'right', caption: 'bottom-left', wide: true });
    ctx.frame('A06');
    st.pins = st.pins || [];
    const selected = new Set(st.substep['report-sel'] || []);
    let manual = false, manualSign = null;
    const mapHost = h('div', { class: 'map-host' });
    const rollHost = h('div', { class: 'report-roll', role: 'group', 'aria-label': 'Your sign photos' });
    const hint = h('p', { class: 'muted small manual-hint', hidden: true }, 'Select a photo, then tap the room where you saw it.');

    const entries = () => M.SIGN_ORDER.map(k => st.captures.find(c => c.key === k) || st.supplied.find(x => x.key === k)).filter(Boolean);
    function drawMap() {
      mapHost.innerHTML = '';
      mapHost.append(window.UI.mapView({ pins: st.pins, onRoom: manual ? onRoom : null }));
      mapHost.classList.toggle('manual', manual);
    }
    function drawRoll() {
      rollHost.innerHTML = '';
      const list = entries();
      (list.length ? list : M.SIGN_ORDER.map(k => ({ key: k, place: M.SIGNS[k].place, rect: window.Scene.signRect(k) }))).forEach(e => {
        const on = manual ? manualSign === e.key : selected.has(e.key);
        const pinned = st.pins.some(p => p.sign === e.key);
        rollHost.append(h('button', { type: 'button', class: 'photo-btn' + (on ? ' selected' : '') + (pinned ? ' pinned' : ''), 'aria-pressed': String(on), 'data-test': 'rep-' + e.key, 'aria-label': M.SIGNS[e.key].label + ' photo',
          onclick: () => {
            if (manual) { manualSign = manualSign === e.key ? null : e.key; }
            else if (selected.has(e.key)) selected.delete(e.key);
            else { if (selected.size >= 2) selected.delete([...selected][0]); selected.add(e.key); }
            st.substep['report-sel'] = [...selected]; ctx.save(); drawRoll();
          } }, window.Scene.photo(e)));
      });
    }
    function onRoom(place) {
      if (!manualSign) { ctx.feedback('Select a photo first.', 'hint'); return; }
      if (st.pins.some(p => p.sign === manualSign)) { ctx.feedback('That sign is already on the map.', 'info'); return; }
      if (M.SIGNS[manualSign].place !== place) { window.SFX.soft(); ctx.feedback(`That photo was not taken in the ${M.PLACES[place].name.toLowerCase()}. Look at the photo again.`, 'hint'); return; }
      st.pins.push({ sign: manualSign, place, how: 'manual', fresh: true }); manualSign = null; ctx.save(); window.SFX.pin();
      drawMap(); drawRoll(); opts.onPins && opts.onPins();
    }
    /** Add verified pins from a parsed report. Returns { added, wrong, signOnly } */
    function applyParse(parsed, how) {
      let added = 0; const wrong = [];
      parsed.pairs.forEach(p => {
        if (!p.valid) { wrong.push(p); return; }
        if (st.pins.some(x => x.sign === p.sign)) return;
        st.pins.push({ sign: p.sign, place: p.place, how, fresh: true }); added++;
      });
      ctx.save(); if (added) window.SFX.pin();
      drawMap(); drawRoll();
      return { added, wrong, signOnly: parsed.signOnly.filter(k => !st.pins.some(x => x.sign === k)) };
    }
    function setManual(on) { manual = on; hint.hidden = !on; drawMap(); drawRoll(); }
    const top = h('div', { class: 'report' }, h('p', { class: 'task-line' }, opts.title), mapHost, h('div', { class: 'roll-label muted small' }, 'Your photos'), rollHost, hint);
    drawMap(); drawRoll();
    return { top, drawMap, drawRoll, applyParse, setManual, get manual() { return manual; } };
  }
  const pinCount = st => new Set((st.pins || []).map(p => p.sign)).size;
  const wrongMsg = w => `Check your photo. Was the ${M.SIGNS[w.sign].label.toLowerCase()} really in the ${M.PLACES[w.place].name.toLowerCase()}?`;

  A.report = function (ctx) {
    const s = ctx.screen, st = ctx.st;
    const ui = reportUI(ctx, { title: s.text.q, onPins: sync });
    const v = ctx.voice({ placeholder: 'I saw … in the …', onSubmit: (t, m) => handle(t, m) });
    ctx.panel(ui.top, v.el);
    function handle(t, m) {
      ctx.attempt('report');
      st.responses.report = st.responses.report || [];
      if (!m.hasTranscript) {
        st.substep['report-last'] = { manual: true }; ctx.save();
        ui.setManual(true); ctx.feedback('Now place your photos on the map.', 'info'); sync(); return;
      }
      st.responses.report.push(t);
      const parsed = L.parseReport(t);
      const r = ui.applyParse(parsed, m.source);
      st.substep['report-last'] = { signOnly: r.signOnly, wrong: r.wrong.length };
      ctx.save();
      if (pinCount(st) >= 2) ctx.feedback(s.feedback.two, 'good');
      else if (r.wrong.length) ctx.feedback(wrongMsg(r.wrong[0]), 'hint');
      else ctx.feedback(null);
      sync(true);
    }
    function sync(attempted) {
      const tried = (st.attempts.report || 0) > 0;
      if (tried || attempted) { ctx.complete(); ctx.continueBtn(); } else ctx.primary('Continue', () => {}, { disabled: true });
    }
    if (pinCount(st) >= 2) ctx.feedback(s.feedback.two, 'good');
    sync();
    ctx.say(s.cues.intro);
  };

  A.reportFollow = function (ctx) {
    const s = ctx.screen, st = ctx.st;
    const ui = reportUI(ctx, { title: 'Tell the person in charge more.', onPins: () => maybeFinish() });
    const last = st.substep['report-last'] || {};
    let pending = (last.signOnly || [])[0] || null;
    let follow = st.attempts['report-follow'] || 0;
    const frame = h('p', { class: 'frame-hint' }, s.text.frame);
    const v = ctx.voice({ placeholder: 'The … is in the …', onSubmit: (t, m) => handle(t, m) });
    ctx.panel(ui.top, frame, v.el);

    async function ask() {
      if (pinCount(st) >= 2) return finish();
      if (follow >= 2) return manualFinish();
      if (last.manual || !window.Voice.srAvailable && st.speechConsent !== 'type' && !st.responses.report) ui.setManual(true);
      if (pending) await ctx.say(s.cues.where, { noReplay: true });
      else if (pinCount(st) === 1) await ctx.say(s.cues.more, { noReplay: true });
      else ctx.feedback(s.feedback.incomplete, 'hint');
    }
    async function handle(t, m) {
      follow = ctx.attempt('report-follow');
      if (!m.hasTranscript) { ui.setManual(true); ctx.feedback('Place your photos on the map.', 'info'); return; }
      st.responses.report = (st.responses.report || []).concat(t);
      let parsed = L.parseReport(t);
      if (pending && !parsed.pairs.length && parsed.placeOnly.length) parsed = { pairs: [{ sign: pending, place: parsed.placeOnly[0], valid: M.SIGNS[pending].place === parsed.placeOnly[0] }], signOnly: [], placeOnly: [] };
      const r = ui.applyParse(parsed, m.source);
      pending = r.signOnly[0] || null;
      if (r.wrong.length) ctx.feedback(wrongMsg(r.wrong[0]), 'hint');
      if (pinCount(st) >= 2) return finish();
      if (follow >= 2) return manualFinish();
      if (!r.wrong.length) ctx.feedback(s.feedback.incomplete, 'hint');
      ask();
    }
    function manualFinish() {
      ui.setManual(true);
      ctx.feedback(s.feedback.incomplete + ' Place two photos on the map: select a photo, then tap the room.', 'hint');
      playModel();
    }
    let modelPlayed = false;
    async function playModel() { if (modelPlayed) return; modelPlayed = true; frame.textContent = 'Model: “I saw a first-aid box in the pantry and a fire exit in the meeting room.”'; await ctx.say(s.cues.model, { noReplay: true }); }
    function maybeFinish() { if (pinCount(st) >= 2) finish(); }
    async function finish() {
      st.notes.map = true; ctx.save();
      ctx.feedback(s.feedback.two, 'good'); window.SFX.good();
      ctx.complete(); ctx.continueBtn();
      playModel();
    }
    if (ctx.isDone() && pinCount(st) >= 2) { st.notes.map = true; ctx.feedback(s.feedback.two, 'good'); ctx.continueBtn(); frame.textContent = 'Model: “I saw a first-aid box in the pantry and a fire exit in the meeting room.”'; }
    else { ctx.primary('Continue', () => {}, { disabled: true }); ask(); }
  };

  /* 1.8.1 / 1.8.2 Warn your cousin */
  A.warn = function (ctx) {
    const s = ctx.screen, st = ctx.st, staff = s.variant === 'staff';
    const R = st.responses[s.id] = st.responses[s.id] || { attempts: [] };
    ctx.layout({ mode: 'scene', panel: staff ? 'left-bottom' : 'bottom-center', caption: 'top-left' });
    const f = ctx.frame(staff ? 'A03' : 'A14');
    const pauseChip = h('span', { class: 'pause-chip' }, icon('pause'), 'Your cousin is waiting');
    f.place(pauseChip, staff ? [760, 120, 380, 70] : [690, 120, 380, 70]);
    const vocab = h('div', { class: 'hint-chips', hidden: true }, (s.text.hints || []).map(w => h('span', { class: 'fchip' }, w)));
    const result = h('div');
    const v = ctx.voice({ placeholder: staff ? 'Stop! …' : 'Careful! …', onSubmit: (t, m) => handle(t, m) });
    const selfHost = h('div');
    ctx.panel(h('p', { class: 'task-line' }, s.text.instruction), v.el, vocab, selfHost, result);
    let fails = 0;

    function handle(t, m) {
      R.attempts.push(m.hasTranscript ? t : '[recording]'); ctx.save();
      if (!m.hasTranscript) return selfCheck();
      const c = L.checkWarning(t, s.variant);
      judge(c);
    }
    async function judge(c) {
      if (c.ok) return success();
      fails++;
      if (staff) {
        if (!c.reason) { ctx.feedback('Your cousin needs a reason. What does the sign say?', 'hint'); await ctx.say(s.cues.why, { noReplay: true }); }
        else ctx.feedback('Tell your cousin what to do first. For example: “Stop!”', 'hint');
      } else {
        vocab.hidden = false;
        ctx.feedback(s.feedback.wrong, 'hint');
      }
      if (fails >= 2) offerSelf();
    }
    function offerSelf() {
      if (selfHost.childNodes.length) return;
      selfHost.append(btn('Check my warning myself', { kind: 'ghost', cls: 'small', icon: 'check', test: 'self-check-open', onClick: selfCheck }));
    }
    function selfCheck() {
      selfHost.innerHTML = '';
      const a = h('input', { type: 'checkbox', id: 'sc-a', 'data-test': 'sc-action' }), b = h('input', { type: 'checkbox', id: 'sc-b', 'data-test': 'sc-reason' });
      selfHost.append(h('fieldset', { class: 'self-check' }, h('legend', null, 'Did your warning include both?'),
        h('label', { for: 'sc-a' }, a, staff ? ' An action (for example: Stop! Don’t go in.)' : ' An action (for example: Careful! Step back.)'),
        h('label', { for: 'sc-b' }, b, staff ? ' A reason (for example: The sign says Staff Only.)' : ' A reason (for example: The train is coming.)'),
        btn('Done', { kind: 'primary', cls: 'small', test: 'sc-done', onClick: () => { R.selfCheck = { action: a.checked, reason: b.checked }; ctx.save(); selfHost.innerHTML = ''; judge({ action: a.checked, reason: b.checked, ok: a.checked && b.checked }); } })));
    }
    async function success() {
      R.ok = true; ctx.save();
      pauseChip.remove();
      ctx.feedback(s.feedback.right, 'good'); window.SFX.good();
      result.innerHTML = '';
      result.append(h('div', { class: 'model' }, h('span', { class: 'muted small' }, 'Model answer'), h('p', null, s.model)));
      if (!staff) {
        const f2 = ctx.frame('A20', { cls: 'fade-in' });
        f2.place(h('span', { class: 'scene-chip good' }, icon('check'), 'Safe behind the yellow line'), [60, 60, 600, 70]);
      }
      ctx.complete(); ctx.continueBtn();
      if (staff) await ctx.say(s.cues.thanks, { noReplay: true });
    }

    ctx.primary('Continue', () => {}, { disabled: true });
    if (R.ok) { success(); return; }
    (async () => {
      if (staff && !st.route.enableStage15) {
        const intro = h('div', { class: 'cousin-intro' }, window.Scene.cropBox('A09', M.REGIONS.A09.face, { cls: 'avatar', alt: 'Your cousin' }), h('div', null, h('strong', null, 'Your cousin'), h('span', { class: 'small muted' }, 'Visiting on Saturday. They cannot read English signs.')));
        ctx.hud.append(intro);
        await ctx.say(s.cues.introDirect, { noReplay: true });
        if (!ctx.scope.alive) return;
        ctx.scope.timeout(() => intro.classList.add('out'), 400);
      }
      await ctx.say(s.cues.intro);
    })();
  };
})();
