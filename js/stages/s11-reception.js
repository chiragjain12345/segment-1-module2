/* Stage 1.1 · Reception and badge (+ shared captioned scene sequences). */
(function () {
  const A = window.SEG1_ACTIVITIES = window.SEG1_ACTIVITIES || {};
  const { h, btn, icon } = window.U;
  const M = window.SEG1_MANIFEST;

  /* Staff badge built on A10: the art stays untouched; fields are HTML on top. */
  function badgeCard(st, opts) {
    opts = opts || {};
    const R = M.REGIONS.A10, card = R.card;
    const rel = r => ({ left: ((r[0] - card[0]) / card[2] * 100) + '%', top: ((r[1] - card[1]) / card[3] * 100) + '%', width: (r[2] / card[2] * 100) + '%', height: (r[3] / card[3] * 100) + '%' });
    const wrap = h('div', { class: 'badge' + (opts.mini ? ' mini' : '') });
    const crop = window.Scene.cropBox('A10', card, { cls: 'badge-art', alt: 'Staff badge on a green lanyard' });
    const mk = (field, label) => {
      const inp = h('input', { class: 'badge-field', 'aria-label': label, placeholder: label, value: st.badge[field] || '', readonly: opts.editable ? null : true, 'data-test': 'badge-' + field, maxlength: 40 });
      Object.assign(inp.style, rel(R[field]));
      inp.addEventListener('input', () => { st.badge[field] = inp.value.trim(); window.Store.save(); opts.onEdit && opts.onEdit(); });
      return inp;
    };
    const name = mk('name', 'Name'), job = mk('job', 'Job');
    const company = h('span', { class: 'badge-head' }, 'STAFF');
    Object.assign(company.style, rel([425, 645, 405, 73]));
    wrap.append(crop, company, name, job);
    return {
      el: wrap, name, job,
      set(field, v) { const i = field === 'name' ? name : job; i.value = v || ''; if (v) { i.classList.remove('pop'); void i.offsetWidth; i.classList.add('pop'); } },
      editable(on) { name.readOnly = job.readOnly = !on; wrap.classList.toggle('editable', on); }
    };
  }
  A._badgeCard = badgeCard;

  /* Captioned scene sequence ("video" screens). */
  A.video = async function (ctx) {
    const s = ctx.screen, st = ctx.st;
    for (let i = 0; i < s.shots.length; i++) {
      const shot = s.shots[i];
      ctx.layout({ mode: 'scene', panel: 'none', caption: shot.caption || 'bottom-left' });
      const f = ctx.frame(shot.asset, { cls: i ? 'fade-in' : '' });
      if (shot.label) f.layer.append(h('span', { class: 'scene-chip' }, shot.label));
      if (shot.badge) { const b = badgeCard(st, { mini: true }); b.el.classList.add('badge-float'); ctx.hud.innerHTML = ''; ctx.hud.append(b.el); }
      if (ctx.isDone()) ctx.continueBtn();
      if (shot.hold) await ctx.wait(shot.hold);
      if (!ctx.scope.alive) return;
      await ctx.say(shot.cues, { offset: i * 10, noReplay: false });
      if (!ctx.scope.alive) return;
    }
    // Replay plays the whole sequence's dialogue again.
    ctx.scope.replay = () => ctx.say(s.shots.flatMap(x => x.cues), { noReplay: true });
    ctx.complete();
    ctx.continueBtn();
  };

  /* 1.1.2 Introduce yourself */
  A.badge = function (ctx) {
    const s = ctx.screen, st = ctx.st, cfg = window.SEG1_CONFIG.speech;
    ctx.layout({ mode: 'scene', panel: 'right', caption: 'bottom-left' });
    ctx.frame('A06');
    const card = badgeCard(st, { onEdit: sync });
    const sub = ctx.sub() || {};
    let expecting = sub.expecting || null;
    const voice = ctx.voice({
      maxSeconds: cfg.badgeMaxSeconds, typing: 'later', label: 'Record', placeholder: 'Type your introduction', multiline: false,
      onSubmit: (text, meta) => handle(text, meta)
    });
    const prompt = h('p', { class: 'task-line' }, s.text.instruction);
    ctx.panel(h('div', { class: 'badge-stage' }, card.el), prompt, voice.el);
    const unsuccessful = () => st.attempts['1.1.2-fail'] || 0;
    if (unsuccessful() >= cfg.badgeTypingAfter || st.speechConsent === 'type' || !window.Voice.micPossible()) { voice.allowTyping(); card.editable(true); }

    function missingField() { return !st.badge.name ? 'name' : !st.badge.job ? 'job' : null; }
    function sync() {
      const done = !!(st.badge.name && st.badge.job);
      const b = ctx.primary('Confirm badge', () => { ctx.complete(); ctx.next(); }, { disabled: !done, icon: 'check', test: 'confirm-badge' });
      return done && b;
    }
    async function handle(text, meta) {
      if (!meta.hasTranscript) {
        // No speech-to-text: offer typing immediately.
        voice.allowTyping(); card.editable(true);
        ctx.feedback('Now type what you said, or fill in your badge.', 'info');
        return;
      }
      const parsed = expecting ? window.SEG1_LOGIC.parseFollowUp(text, expecting) : window.SEG1_LOGIC.parseIntro(text);
      let gained = false;
      ['name', 'job'].forEach(f => { if (parsed[f] && (!st.badge[f] || expecting === f)) { st.badge[f] = parsed[f]; card.set(f, parsed[f]); gained = true; } });
      ctx.save();
      if (!gained) {
        const n = ctx.attempt('1.1.2-fail');
        if (n >= cfg.badgeTypingAfter) { voice.allowTyping(); card.editable(true); ctx.feedback('You can type your answer or fill in the badge yourself.', 'hint'); }
      }
      voice.clearInput();
      const miss = missingField();
      if (!miss) {
        expecting = null; ctx.sub({ expecting: null });
        card.editable(true);
        ctx.feedback(s.feedback.complete + ' Check the details. You can correct them.', 'good');
        window.SFX.good();
        sync();
        return;
      }
      expecting = miss; ctx.sub({ expecting: miss });
      ctx.feedback(null);
      await ctx.say(miss === 'name' ? s.cues.askName : s.cues.askJob, { noReplay: true });
      voice.setStatus(miss === 'name' ? 'Say your name.' : 'Say your job.');
    }
    sync();
    if (st.badge.name && st.badge.job) { card.editable(true); ctx.feedback(s.feedback.complete, 'good'); }
    ctx.say(s.cues.intro);
  };

  /* 1.1.3 Ask the person's name */
  A.askName = function (ctx) {
    const s = ctx.screen, st = ctx.st;
    ctx.layout({ mode: 'scene', panel: 'bottom-right', caption: 'bottom-left' });
    const f = ctx.frame('A07');
    const bubble = h('div', { class: 'help-bubble', hidden: true, role: 'note' }, icon('hint'), h('span', null, '“' + s.text.help + '”'));
    f.place(bubble, [930, 150, 520, 120]);
    let tries = 0, answered = !!st.completed[s.id];
    const voice = ctx.voice({ label: 'Record', placeholder: 'Type your question', onSubmit: (t, m) => handle(t, m) });
    ctx.panel(h('p', { class: 'task-line' }, s.text.instruction), voice.el);
    const showHelp = () => { bubble.hidden = false; };
    async function respond() {
      answered = true; bubble.hidden = true;
      await ctx.say(s.cues.reply, { noReplay: true });
      ctx.feedback(s.feedback.done, 'good'); window.SFX.good();
      ctx.complete(); ctx.continueBtn();
    }
    async function handle(text, meta) {
      if (answered) return;
      tries++;
      st.responses.askName = meta.hasTranscript ? text : '[recording]'; ctx.save();
      if (!meta.hasTranscript || window.SEG1_LOGIC.asksName(text) || tries >= 2) return respond();
      showHelp(); ctx.feedback('Try asking with the words in the bubble.', 'hint');
    }
    if (answered) { ctx.feedback(s.feedback.done, 'good'); ctx.continueBtn(); }
    ctx.say(s.cues.intro).then(ok => { if (ok && !answered) ctx.scope.timeout(() => { if (!answered && !tries) showHelp(); }, 9000); });
  };

  /* 1.1.4 Receive your first task */
  A.task = async function (ctx) {
    const s = ctx.screen, st = ctx.st;
    ctx.layout({ mode: 'scene', panel: 'none', caption: 'bottom-right' });
    ctx.frame('A08');
    const b = badgeCard(st, { mini: true }); b.el.classList.add('badge-float');
    ctx.hud.append(b.el);
    ctx.scope.timeout(() => b.el.classList.add('out'), 2600);
    const phone = h('div', { class: 'phone-chip', role: 'img', 'aria-label': 'Phone camera' }, icon('phone'), h('span', null, 'Camera'));
    ctx.scope.timeout(() => ctx.hud.append(phone), 1800);
    if (ctx.isDone()) showTask();
    const ok = await ctx.say(s.cues.intro);
    if (!ctx.scope.alive) return;
    if (ok || ctx.isDone()) showTask();
    function showTask() {
      if (ctx.currentFrame.asset.key !== 'A15') { ctx.frame('A15', { cls: 'fade-in' }); }
      ctx.layout({ mode: 'scene', panel: 'center-small', caption: 'none' });
      ctx.panel(h('div', { class: 'task-card' }, icon('camera', 'big'), h('h2', null, 'Your task'), h('p', null, 'Explore the workplace. Take photos of signs.')));
      st.notes.badgeSaved = true; ctx.complete(); ctx.continueBtn('Start the walk');
    }
  };

  /* 1.8.3 Bridge: sequence, save once, continue to Segment 2 or local completed state. */
  A.bridge = async function (ctx) {
    const s = ctx.screen, st = ctx.st, cfg = window.SEG1_CONFIG;
    if (st.segmentComplete && ctx.sub() === 'done') return finished();
    for (let i = 0; i < s.shots.length; i++) {
      const shot = s.shots[i];
      ctx.layout({ mode: 'scene', panel: 'none', caption: shot.caption });
      const f = ctx.frame(shot.asset, { cls: i ? 'fade-in' : '' });
      if (shot.label) f.layer.append(h('span', { class: 'scene-chip' }, shot.label));
      await ctx.say(shot.cues, { offset: i * 10 });
      if (!ctx.scope.alive) return;
    }
    ctx.scope.replay = () => ctx.say(s.shots.flatMap(x => x.cues), { noReplay: true });
    ctx.complete();
    window.SEG1_APP.emitComplete();
    ctx.sub('done');
    window.SFX.chime();
    finished();

    function finished() {
      ctx.layout({ mode: 'scene', panel: 'center-small', caption: 'none' });
      if (!ctx.currentFrame) ctx.frame('A08');
      const counts = { signs: st.captures.length + st.supplied.length, approved: st.approvedSigns.length, words: st.words.length };
      ctx.panel(h('div', { class: 'task-card done-card' },
        h('span', { class: 'done-badge' }, icon('check')),
        h('h2', null, 'Segment 1 complete'),
        h('p', null, s.text.next),
        h('ul', { class: 'summary' },
          h('li', null, `${counts.signs} workplace signs in My Signs`),
          h('li', null, 'Your code card and map in My Notes'),
          h('li', null, `${counts.words} new word${counts.words === 1 ? '' : 's'} in My Words`)),
        h('div', { class: 'row' },
          btn('Review My Signs', { icon: 'album', onClick: () => window.UI.openPanel('signs') }),
          btn('Review My Notes', { icon: 'notes', onClick: () => window.UI.openPanel('notes') }))));
      if (cfg.segment2Url) ctx.primary('Continue to Segment 2', () => { location.href = cfg.segment2Url; }, { test: 'to-seg2' });
      else ctx.primary('Segment 2 coming next', () => window.UI.toast('Segment 2 is not linked yet. Your progress is saved.'), { icon: 'check', test: 'to-seg2' });
    }
  };
})();
