/* Automated self-test: open index.html?selftest=1 (uses a separate, temporary state). Results appear on the page
   and in document.title as "SELFTEST PASS n/n" or "SELFTEST FAIL f/n". */
(function () {
  if (!/[?&]selftest=1/.test(location.search)) return;
  const results = [];
  const ok = (name, cond, info) => results.push({ name, pass: !!cond, info: info == null ? '' : String(info) });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  async function until(fn, ms) { const t = Date.now(); while (Date.now() - t < (ms || 3000)) { try { if (fn()) return true; } catch (e) { /* retry */ } await sleep(25); } return false; }
  const $ = s => document.querySelector(s), $$ = s => Array.from(document.querySelectorAll(s));
  const click = sel => { const el = typeof sel === 'string' ? $(sel) : sel; if (!el) throw new Error('missing ' + sel); el.click(); return el; };
  async function typeAnswer(text) {
    const tg = $('#panel [data-test="type-toggle"]'); if (tg && !tg.hidden) tg.click();
    const inp = $('#panel [data-test="type-input"]'); inp.value = text; click('#panel [data-test="type-submit"]'); await sleep(80);
  }

  window.addEventListener('load', () => setTimeout(run, 300));

  async function run() {
    const App = window.SEG1_APP, L = window.SEG1_LOGIC, M = window.SEG1_MANIFEST, S = window.SEG1_SCREENS.SCREENS, Store = window.Store;
    const errors = [];
    window.addEventListener('error', e => errors.push(e.message));
    const go = async id => { App.go(id, { push: true }); await sleep(60); };
    await App.ready;
    const fresh = () => { Store.reset(); Store.state.speechConsent = 'type'; Store.save(); };
    try {
      /* ── Route ── */
      ok('38 screen records', S.length === 38, S.length);
      ok('Default route has 34 visible screens', L.visibleScreens(S, false).length === 34);
      ok('Expanded route has 38 visible screens', L.visibleScreens(S, true).length === 38);
      const def = L.visibleScreens(S, false).map(s => s.id);
      ok('Default route jumps 1.4.5 → 1.6.1', def[def.indexOf('1.4.5') + 1] === '1.6.1');
      ok('Unique screen ids', new Set(S.map(s => s.id)).size === 38);
      ok('All screen kinds have activities', S.every(s => window.SEG1_ACTIVITIES[s.kind]), S.filter(s => !window.SEG1_ACTIVITIES[s.kind]).map(s => s.kind).join(','));

      /* ── Assets ── */
      const res = await window.Scene.preload(Object.keys(M.ASSETS));
      ok('All 21 supplied images + fallback load', res.every(r => r.ok), res.filter(r => !r.ok).map(r => r.k).join(','));
      ok('Natural sizes match manifest', res.filter(r => r.k !== 'MEET').every(r => r.w === M.ASSETS[r.k].w && r.h === M.ASSETS[r.k].h), res.filter(r => r.k !== 'MEET' && (r.w !== M.ASSETS[r.k].w || r.h !== M.ASSETS[r.k].h)).map(r => r.k + ':' + r.w + 'x' + r.h).join(' '));
      const pictos = await Promise.all(['glasses', 'forklift', 'alarm', 'cigarette', 'wetfloor', 'exit', 'extinguisher', 'gloves', 'ear'].map(n => new Promise(r => { const i = new Image(); i.onload = () => r(true); i.onerror = () => r(false); i.src = M.PICTO(n).white; })));
      ok('Derived pictograms load', pictos.every(Boolean));
      /* Recorded voice: every dialogue line (with the default person-in-charge name) has a file, and every file is served. */
      const lines = []; const walkCues = o => { if (!o || typeof o !== 'object') return; if (Array.isArray(o)) return o.forEach(walkCues); if (typeof o.speaker === 'string' && typeof o.text === 'string') { lines.push(o.speaker + '|' + U.fill(o.text, { pic: window.SEG1_CONFIG.picName })); return; } Object.values(o).forEach(walkCues); };
      walkCues(window.SEG1_SCREENS.SCREENS);
      const recMap = window.SEG1_AUDIO || {};
      const missingRec = [...new Set(lines)].filter(k => !recMap[k]);
      ok('Every dialogue line has a recording', missingRec.length === 0, missingRec.slice(0, 5).join(' / '));
      const recRes = await Promise.all(Object.values(recMap).map(u => fetch(u, { method: 'HEAD' }).then(r => r.ok, () => false)));
      ok('All recordings are served', recRes.length > 0 && recRes.every(Boolean), recRes.filter(x => !x).length + ' missing');

      /* ── Capture logic ── */
      const sq = (k, size) => { const r = M.SIGNS[k].rect; return [r[0] + r[2] / 2 - size / 2, r[1] + r[3] / 2 - size / 2, size, size]; };
      M.SIGN_ORDER.forEach(k => { const p = M.SIGNS[k].place; const r = L.evaluateShot(p, sq(k, M.PLACES[p].finder), new Set(), new Set()); ok(`Finder can capture ${k} fully`, r.type === 'new' && r.key === k, JSON.stringify(r)); });
      const e1 = M.SIGNS.E1.rect;
      ok('Partial shot gives hint', L.evaluateShot('entrance', [e1[0] + 70, e1[1] - 20, 230, 230], new Set(), new Set()).type === 'partial');
      ok('Duplicate shot detected', L.evaluateShot('entrance', sq('E1', 230), new Set(['E1']), new Set()).type === 'duplicate');
      ok('Empty shot', L.evaluateShot('entrance', [1300, 650, 230, 230], new Set(), new Set()).type === 'empty');
      const po = M.OTHERS.poster.rect, mn = M.OTHERS.menu.rect;
      ok('Poster → Other Photos', L.evaluateShot('corridor', [po[0] + po[2] / 2 - 125, po[1] + po[3] / 2 - 125, 250, 250], new Set(), new Set()).type === 'other');
      ok('Menu → Other Photos', L.evaluateShot('pantry', [mn[0] + mn[2] / 2 - 120, mn[1] + mn[3] / 2 - 170, 340, 340], new Set(), new Set()).key === 'menu');
      const both = [1086, 255, 250, 250];
      const r1 = L.evaluateShot('corridor', both, new Set(), new Set()), r2 = L.evaluateShot('corridor', both, new Set([r1.key]), new Set());
      ok('Overlapping targets pick nearest uncollected', r1.type === 'new' && r2.type === 'new' && r1.key !== r2.key, r1.key + ',' + r2.key);

      /* ── Language parsing ── */
      let p = L.parseIntro('Hello, my name is Priya and I am a machine operator.');
      ok('Badge: name + job', p.name === 'Priya' && /Machine Operator/.test(p.job), JSON.stringify(p));
      p = L.parseIntro("I'm Ravi. I work as an electrician.");
      ok('Badge: I\'m X / work as', p.name === 'Ravi' && p.job === 'Electrician', JSON.stringify(p));
      p = L.parseIntro('Good morning, my name is Ana.');
      ok('Badge: job missing detected', p.name === 'Ana' && !p.job, JSON.stringify(p));
      p = L.parseFollowUp('I will be a packer', 'job');
      ok('Badge follow-up job', p.job === 'Packer', JSON.stringify(p));
      ok('Asking a name detected', L.asksName('May I know your name?') && !L.asksName('Thank you'));
      let rp = L.parseReport('I saw a first-aid box in the pantry and a fire exit in the meeting room.');
      ok('Report: model gives two valid pairs', rp.pairs.length === 2 && rp.pairs.every(x => x.valid) && rp.pairs[0].sign === 'P4' && rp.pairs[1].sign === 'M1', JSON.stringify(rp.pairs));
      rp = L.parseReport('I saw a fire extinguisher.');
      ok('Report: place missing', rp.pairs.length === 0 && rp.signOnly[0] === 'C4');
      rp = L.parseReport('There is a fire extinguisher in the pantry.');
      ok('Report: wrong place is not valid', rp.pairs.length === 1 && !rp.pairs[0].valid);
      rp = L.parseReport('I saw the wet floor sign. It was in the kitchen.');
      ok('Report: synonym + split clause', rp.pairs.length === 1 && rp.pairs[0].sign === 'P3' && rp.pairs[0].valid, JSON.stringify(rp));
      ok('Warning staff: action + reason', L.checkWarning("Stop! Don't go in there. The sign says Staff Only.", 'staff').ok);
      ok('Warning staff: reason missing', (w => w.action && !w.reason)(L.checkWarning('Stop!', 'staff')));
      ok('Warning platform: ok', L.checkWarning('Careful! Step back behind the yellow line. The train is coming.', 'platform').ok);
      ok('Warning platform: unclear', !L.checkWarning('Hello there', 'platform').ok);
      ok('Highlight accepts sentence 2', L.selectionCoversSentence('Pictures help people understand signs even if they cannot read the language.', window.SEG1_APP.byId('1.5.2').passage[1]));

      /* ── Answer keys ── */
      const tot = {}; M.SIGN_ORDER.forEach(k => tot[M.SIGNS[k].group] = (tot[M.SIGNS[k].group] || 0) + 1);
      ok('Group totals 2/3/3/3/1', tot.prohibition === 2 && tot.caution === 3 && tot.mandatory === 3 && tot.emergency === 3 && tot.fire === 1, JSON.stringify(tot));
      ok('Reading answers B/B/B', App.byId('1.3.2').questions.every(q => q.options[1].correct));
      ok('15 code slots valid, red used twice', M.GROUP_ORDER.every(g => ['colour', 'shape', 'meaning'].every(sl => L.checkSlot(g, sl, M.GROUPS[g][sl]))) && M.GROUP_ORDER.filter(g => M.GROUPS[g].colour === 'red').length === 2);
      ok('Red questions answer No', App.byId('1.3.5a').question.options.find(o => o.correct).t === 'No' && App.byId('1.3.5b').q1.options.find(o => o.correct).t === 'No');
      ok('Ear protection is B', App.byId('1.3.5b').q2.options[1].correct);
      ok('Workshop targets', L.checkEditor({ colour: 'blue', shape: 'circle' }, App.byId('1.4.2').sign.target) && L.checkEditor({ colour: 'yellow', shape: 'triangle' }, App.byId('1.4.3').sign.target) && L.checkEditor(App.byId('1.4.4').sign.start, App.byId('1.4.4').sign.target));
      ok('Walk carefully is correct', App.byId('1.6.3').options.find(o => o.correct).t === 'Walk carefully');

      /* ── DOM flows ── */
      fresh();
      await go('1.1.2');
      await typeAnswer('Good morning, my name is Priya.');
      await until(() => $('[data-test="badge-name"]').value === 'Priya');
      ok('Badge: name filled, PIC asks for job', $('[data-test="badge-name"]').value === 'Priya' && $('[data-test="confirm-badge"]').disabled);
      await until(() => !window.Audio_ || true, 50); await sleep(200);
      await typeAnswer('I will be a technician');
      await until(() => $('[data-test="badge-job"]').value === 'Technician');
      ok('Badge: job filled from follow-up', $('[data-test="badge-job"]').value === 'Technician' && !$('[data-test="confirm-badge"]').disabled, $('[data-test="badge-job"]').value);

      await go('1.2.1');
      const cam = window.__camera;
      cam.setPos(e1[0] + 70, e1[1] - 20); cam.shoot();
      ok('Camera partial: no capture', Store.state.captures.length === 0 && /whole sign/i.test($('.cam-fb').textContent), $('.cam-fb').textContent);
      cam.setPos(e1[0] + e1[2] / 2 - cam.size / 2, e1[1] + e1[3] / 2 - cam.size / 2); cam.shoot();
      ok('Camera capture saved', Store.state.captures.length === 1 && Store.state.captures[0].key === 'E1');
      cam.shoot();
      ok('Recapture does not increase count', Store.state.captures.length === 1 && $('[data-test="photo-count"]').textContent === '1');
      ok('Guided screen completes after first photo', !!Store.state.completed['1.2.1'] && !$('[data-test="continue"]').disabled);
      await go('1.2.3');
      window.__camera.setPos(po[0] + po[2] / 2 - 125, po[1] + po[3] / 2 - 125); window.__camera.shoot();
      await go('1.2.4');
      window.__camera.setPos(mn[0] + mn[2] / 2 - 170, mn[1] + mn[3] / 2 - 170); window.__camera.shoot();
      ok('Both distractors in Other Photos only', Store.state.others.length === 2 && Store.state.captures.length === 1, Store.state.others.map(o => o.key));
      await go('1.2.6');
      ok('Count frozen before guess (incomplete walk)', Store.state.frozenCount === 1);
      click('[data-test="dial-3"]'); click('[data-test="save-guess"]');
      await until(() => $('[data-test="frozen-count"]'));
      ok('Reveal shows frozen count', $('[data-test="frozen-count"]').textContent === '1');
      click('[data-test="open-roll"]'); await sleep(50);
      ok('Missed signs supplied with New tags after reveal', Store.state.supplied.length === 11 && $$('#panel .tag-new').length === 11);
      ok('Original count survives album completion', Store.state.frozenCount === 1 && Store.state.captures.length === 1);
      click('[data-test="roll-continue"]'); await sleep(40);
      await typeAnswer('signs help us stay safe');
      ok('Prediction saved', Store.state.prediction === 'signs help us stay safe' && Store.state.completed['1.2.6']);

      // Second walk: all 12 signs.
      fresh();
      for (const pl of M.PLACE_ORDER) {
        await go(M.PLACES[pl].screen);
        for (const k of M.SIGN_ORDER.filter(x => M.SIGNS[x].place === pl)) { const r = sq(k, window.__camera.size); window.__camera.setPos(r[0], r[1]); window.__camera.shoot(); }
      }
      ok('All 12 captured', new Set(Store.state.captures.map(c => c.key)).size === 12, Store.state.captures.map(c => c.key).join(','));
      await go('1.2.6');
      ok('Frozen count 12', Store.state.frozenCount === 12);

      // Sorting with one wrong attempt.
      await go('1.3.3');
      click('[data-test="sort-E1"]'); click('[data-test="group-caution"]'); await sleep(20);
      ok('Wrong group returns photo', !Store.state.groups.E1 && /not allowed|Read what this group means/i.test($('#panel .fb').textContent));
      for (let i = 0; i < 14; i++) {
        const b = $('#panel .photo-btn'); if (!b) break;
        const k = b.dataset.key; b.click(); click(`[data-test="group-${M.SIGNS[k].group}"]`); await sleep(10);
      }
      ok('12 classifications locked', Object.keys(Store.state.groups).length === 12 && Store.state.completed['1.3.3']);

      await go('1.3.4a');
      for (const g of M.GROUP_ORDER) {
        for (const sl of ['colour', 'shape', 'meaning']) click(`[data-test="opt-${sl}-${M.GROUPS[g][sl]}"]`);
        const n = $('[data-test="next-group"]'); if (n) n.click(); await sleep(10);
      }
      ok('Five code rows complete', M.GROUP_ORDER.every(g => Object.keys(Store.state.codeSlots[g] || {}).length === 3) && Store.state.completed['1.3.4a']);

      await go('1.3.4b');
      for (let i = 0; i < 5; i++) {
        const it = App.byId('1.3.4b').items[i];
        const wrong = it.options.findIndex(o => !o.correct); click(`[data-test="repair-opt-${wrong}"]`);
        click(`[data-test="repair-opt-${it.options.findIndex(o => o.correct)}"]`); await sleep(10);
        click('[data-test="next-sign"]'); await sleep(10);
      }
      ok('Five repairs', Store.state.repairs.length === 5 && Store.state.completed['1.3.4b'] && $$('.ref-sign').length === 5);

      await go('1.3.4c');
      for (const g of M.GROUP_ORDER) { click(`[data-test="explore-${g}"]`); await until(() => Store.state.explored.includes(g), 4000); }
      ok('Five reveals, code card saved', Store.state.explored.length === 5 && Store.state.notes.codeCard && Store.state.completed['1.3.4c']);

      await go('1.3.5a');
      click('[data-test="check-yes"]');
      ok('Yes on red question is a retry', !Store.state.codeChecked);
      click('[data-test="check-no"]');
      ok('No checks the code card', Store.state.codeChecked && $('.stamp'));

      await go('1.4.2');
      click('[data-test="approve"]');
      ok('Unchanged glasses sign not approved', !Store.state.approvedSigns.includes('glasses'));
      click('[data-test="ed-colour-blue"]'); click('[data-test="ed-shape-circle"]'); click('[data-test="approve"]'); await sleep(20);
      ok('Blue circle approved', Store.state.approvedSigns.includes('glasses') && $$('.cover-plate:not(.lift)').length === 2);
      await go('1.4.3');
      click('[data-test="ed-colour-red"]'); click('[data-test="ed-reset"]'); await sleep(10);
      ok('Reset restores active sign only', Store.state.editor.forklift.colour === 'blue' && Store.state.editor.glasses.colour === 'blue');
      click('[data-test="ed-colour-yellow"]'); click('[data-test="ed-shape-triangle"]'); click('[data-test="approve"]'); await sleep(10);
      await go('1.4.4'); click('[data-test="approve"]'); await sleep(10);
      await go('1.4.4');
      const again = $('[data-test="approve"]'); if (again) again.click();
      ok('Three unique approvals (repeat approval safe)', Store.state.approvedSigns.length === 3, Store.state.approvedSigns.join(','));

      await go('1.6.1'); click('[data-test="choice-noexit"]'); ok('NO EXIT rejected', !Store.state.completed['1.6.1']); click('[data-test="choice-exit"]'); ok('EXIT accepted', Store.state.completed['1.6.1']);
      await go('1.6.2'); click('[data-test="choice-store"]'); ok('STORE AREA accepted', Store.state.completed['1.6.2']);
      await go('1.6.3'); click('[data-test="act-a"]'); click('[data-test="act-c"]'); ok('Walk carefully accepted', Store.state.completed['1.6.3']);

      await go('1.6.4');
      await typeAnswer('be careful of the machine'); await sleep(30);
      click('[data-test="change"]'); await sleep(20);
      const ins = $$('#panel [data-test="type-input"]'); ins[ins.length - 1].value = 'keep your hands away'; $$('#panel [data-test="type-submit"]').pop().click(); await sleep(40);
      await typeAnswer('the yellow triangle and the hand picture'); await sleep(30);
      const R4 = Store.state.responses['1.6.4'];
      ok('Initial and revised mystery answers kept', R4 && R4.initial === 'be careful of the machine' && R4.revised === 'keep your hands away' && $('.model'), JSON.stringify(R4));

      await go('1.6.5');
      $('[data-test="flam-1"]').value = 'it can burn'; $('[data-test="flam-2"]').value = 'there is a flame'; click('[data-test="flam-submit"]'); await sleep(30);
      click('[data-test="keep"]'); await sleep(30);
      ok('Flammable saved to My Words', Store.state.words.some(w => w.word === 'Flammable') && Store.state.completed['1.6.5']);

      await go('1.7.2');
      await typeAnswer('I saw a fire extinguisher.'); await sleep(30);
      ok('Report: no pin without place', Store.state.pins.length === 0);
      await go('1.7.3');
      await typeAnswer('in the corridor'); await sleep(60);
      ok('Follow-up adds the missing place', Store.state.pins.length === 1 && Store.state.pins[0].sign === 'C4', JSON.stringify(Store.state.pins));
      await typeAnswer('the fire extinguisher is in the pantry'); await sleep(60);
      ok('Two follow-ups then manual placement', $('.map-host.manual') && Store.state.pins.length === 1);
      click('[data-test="rep-P4"]'); click('.room-hit[data-place="meeting"]'); await sleep(10);
      ok('Manual pin in wrong room refused', Store.state.pins.length === 1);
      click('.room-hit[data-place="pantry"]'); await sleep(40);
      ok('Manual pin verified, map saved', Store.state.pins.length === 2 && Store.state.notes.map && Store.state.completed['1.7.3']);

      await go('1.8.1');
      await typeAnswer('Stop!'); await sleep(60);
      ok('Warning without reason: cousin asks why, no model', !$('.model') && !Store.state.completed['1.8.1']);
      await typeAnswer("Stop! Don't go in. The sign says staff only."); await sleep(60);
      ok('Warning with action + reason shows model', $('.model') && Store.state.completed['1.8.1']);
      await go('1.8.2');
      await typeAnswer('Careful! Step back behind the yellow line. The train is coming.'); await sleep(60);
      ok('Platform warning moves cousin to safety (A20)', Store.state.completed['1.8.2'] && $('.frame[data-asset="A20"]'));

      window.__seg1CompleteCount = 0;
      const events = []; window.addEventListener('segmentComplete', e => events.push(e.detail));
      await go('1.8.3'); await until(() => Store.state.segmentComplete, 4000); await sleep(50);
      await go('1.8.3'); await sleep(100);
      ok('segmentComplete emitted exactly once', events.length === 1 && window.__seg1CompleteCount === 1, events.length);
      ok('Event excludes badge and speech data', events[0] && !JSON.stringify(events[0]).includes('Priya') && !('badge' in events[0]) && !('responses' in events[0]));

      /* Back history and route toggling */
      App.setStage15(false); await go('1.4.5'); App.next(); await sleep(40);
      ok('Default: Continue from 1.4.5 → 1.6.1', App.current.id === '1.6.1');
      App.back(); await sleep(40);
      ok('Back returns to 1.4.5', App.current.id === '1.4.5');
      App.setStage15(true); App.next(); await sleep(40);
      ok('Expanded: 1.4.5 → 1.5.1', App.current.id === '1.5.1');
      await go('1.5.2'); window.__highlight.choose(0); click('[data-test="submit"]'); ok('Wrong sentence rejected', !Store.state.completed['1.5.2']);
      window.__highlight.choose(1); click('[data-test="submit"]'); ok('Highlight sentence 2 accepted', Store.state.completed['1.5.2']);
      await go('1.5.3'); click('[data-test="row-prohibition"]'); click('[data-test="row-fire"]'); click('[data-test="check"]'); ok('Two red rows accepted', Store.state.completed['1.5.3']);
      await go('1.5.4'); await sleep(60); await typeAnswer('Look at the pictures and colours.'); await sleep(60); ok('Chat finishes with model', Store.state.completed['1.5.4'] && $('.model'));
      App.setStage15(false); await sleep(30);
      ok('Hidden route removes 1.5 from history', !Store.state.history.some(h => h.startsWith('1.5')));

      /* Render every screen on both routes */
      for (const route of [false, true]) {
        App.setStage15(route);
        for (const s of L.visibleScreens(S, route)) {
          await go(s.id);
          const broken = $('#panel h2') && /Something went wrong/.test($('#panel h2').textContent);
          const brokenImg = $$('img.img-failed').length;
          ok(`[${route ? 'expanded' : 'default'}] ${s.id} renders`, !broken && !brokenImg && $('#screen-title').textContent === s.title, broken ? $('#panel').textContent : '');
        }
      }
      /* Panels: open My Signs on a camera screen and return */
      await go('1.2.3'); const before = document.activeElement;
      window.UI.openPanel('signs'); await sleep(30);
      ok('My Signs opens album', $('.sheet[data-kind="signs"]') && $$('.sheet .photo').length >= 12);
      window.UI.closePanel(); await sleep(20);
      ok('Return from My Signs keeps screen', App.current.id === '1.2.3' && !$('.sheet'));
      ok('No uncaught errors', errors.length === 0, errors.join(' | '));
    } catch (e) {
      ok('Test run crashed', false, (e.stack || e.message) + ' REFS ' + Object.entries(App._refs).filter(([k,v]) => !v).map(([k]) => k).join(','));
    }
    const fails = results.filter(r => !r.pass);
    const pre = document.createElement('pre');
    pre.id = 'selftest-results';
    pre.textContent = results.map(r => (r.pass ? 'PASS ' : 'FAIL ') + r.name + (r.info && !r.pass ? '  → ' + r.info : '')).join('\n');
    pre.style.cssText = 'position:fixed;inset:auto 0 0 0;max-height:40vh;overflow:auto;background:#111;color:#0f0;font:12px monospace;z-index:999;margin:0;padding:8px';
    document.body.append(pre);
    document.title = fails.length ? `SELFTEST FAIL ${fails.length}/${results.length}` : `SELFTEST PASS ${results.length}/${results.length}`;
    window.Store.reset();
  }
})();
