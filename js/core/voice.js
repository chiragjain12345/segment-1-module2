/* Voice input: record (MediaRecorder, local + temporary), optional consented speech-to-text, typing fallback.
   Microphone is requested only when the learner presses Record, and only on HTTPS or localhost. */
(function () {
  const { h, btn, icon } = window.U;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  const micPossible = () => !!(window.isSecureContext && navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  const active = new Set();

  async function ensureConsent() {
    const st = window.Store.state;
    if (st.speechConsent) return st.speechConsent;
    const choice = await window.UI.ask({
      title: 'Speak or type?',
      body: SR
        ? 'You can record your voice to practise. To turn your speech into text, your browser may send the audio to its speech service. Your recordings are not saved and are deleted when you leave the screen.'
        : 'You can record your voice to practise and play it back. This browser cannot turn speech into text, so you will also type what you said. Recordings are not saved.',
      buttons: SR
        ? [{ id: 'allow', label: 'Use speech-to-text', kind: 'primary' }, { id: 'record', label: 'Record only' }, { id: 'type', label: 'Type instead' }]
        : [{ id: 'record', label: 'Record', kind: 'primary' }, { id: 'type', label: 'Type instead' }]
    });
    st.speechConsent = choice || 'type'; window.Store.save();
    return st.speechConsent;
  }

  /**
   * opts: { maxSeconds, onSubmit(text, meta), typing: 'always'|'later', placeholder, label, multiline, submitLabel, stem }
   * meta: { source: 'speech'|'recording'|'typed', hasTranscript }
   */
  function VoiceInput(opts) {
    opts = Object.assign({ maxSeconds: window.SEG1_CONFIG.speech.maxSeconds, typing: 'always', label: 'Record', placeholder: 'Type your answer', submitLabel: 'Submit' }, opts);
    let stream = null, rec = null, chunks = [], blobUrl = null, recog = null, transcript = '', timer = null, t0 = 0, recording = false;
    const el = h('div', { class: 'voice' });
    const micBtn = h('button', { type: 'button', class: 'mic', 'data-test': 'mic', 'aria-label': opts.label }, icon('mic'), h('span', { class: 'mic-label' }, opts.label));
    const ring = h('div', { class: 'mic-time', 'aria-live': 'off' });
    const status = h('p', { class: 'voice-status', role: 'status', 'aria-live': 'polite' });
    const replay = btn('Replay', { icon: 'play', cls: 'small', onClick: () => { if (blobUrl) new Audio(blobUrl).play(); } });
    const again = btn('Record again', { icon: 'replay', cls: 'small', onClick: () => start() });
    replay.hidden = again.hidden = true;
    const controls = h('div', { class: 'voice-controls' }, micBtn, h('div', { class: 'voice-after' }, replay, again));
    const typeToggleSlot = h('span', { class: 'type-slot' });
    controls.append(typeToggleSlot);
    const input = opts.multiline
      ? h('textarea', { class: 'field', rows: 2, placeholder: opts.placeholder, 'aria-label': opts.placeholder, 'data-test': 'type-input' })
      : h('input', { class: 'field', type: 'text', placeholder: opts.placeholder, 'aria-label': opts.placeholder, 'data-test': 'type-input' });
    const sendBtn = btn(opts.submitLabel, { kind: 'primary', cls: 'small', test: 'type-submit', onClick: () => submitTyped() });
    const typeRow = h('form', { class: 'type-row', onsubmit: e => { e.preventDefault(); submitTyped(); } }, opts.stem ? h('span', { class: 'stem' }, opts.stem) : null, input, sendBtn);
    const typeToggle = btn('Type instead', { icon: 'keyboard', kind: 'ghost', cls: 'small', test: 'type-toggle', onClick: () => showTyping(true) });
    typeToggleSlot.append(typeToggle);
    el.append(controls, ring, status, typeRow);
    typeRow.hidden = true;

    let typingAllowed = opts.typing === 'always';
    function syncTyping() { typeToggle.hidden = !typingAllowed || !typeRow.hidden; }
    function showTyping(focus) { typingAllowed = true; typeRow.hidden = false; syncTyping(); if (focus) input.focus(); }
    syncTyping();

    if (!micPossible()) {
      status.textContent = window.isSecureContext ? 'Recording is not available in this browser. Type your answer.' : 'The microphone works on HTTPS or localhost. Type your answer.';
      micBtn.disabled = true; showTyping(false);
    }

    function submitTyped() {
      const v = input.value.trim();
      if (!v) { status.textContent = 'Type a few words first.'; input.focus(); return; }
      opts.onSubmit && opts.onSubmit(v, { source: 'typed', hasTranscript: true });
    }

    async function start() {
      if (recording) return stop();
      const consent = await ensureConsent();
      if (consent === 'type') { status.textContent = 'Type your answer below.'; showTyping(true); return; }
      window.Audio_.stop();
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
      catch (e) {
        status.textContent = 'Microphone not available or not allowed. You can type instead.';
        showTyping(true); return;
      }
      cleanupBlob();
      chunks = []; transcript = '';
      rec = new MediaRecorder(stream);
      rec.ondataavailable = e => e.data.size && chunks.push(e.data);
      rec.onstop = finish;
      rec.start();
      if (consent === 'allow' && SR) {
        try {
          recog = new SR(); recog.lang = window.SEG1_CONFIG.speech.lang; recog.continuous = true; recog.interimResults = true;
          recog.onresult = ev => {
            let s = '';
            for (let i = 0; i < ev.results.length; i++) s += ev.results[i][0].transcript + ' ';
            transcript = s.trim(); status.textContent = '“' + transcript + '”';
          };
          recog.onerror = () => {};
          recog.start();
        } catch (e) { recog = null; }
      }
      recording = true; el.classList.add('is-recording');
      micBtn.querySelector('.mic-label').textContent = 'Stop'; micBtn.setAttribute('aria-label', 'Stop recording');
      status.textContent = 'Listening…';
      t0 = Date.now();
      timer = setInterval(() => {
        const s = Math.floor((Date.now() - t0) / 1000);
        ring.textContent = `${s}s / ${opts.maxSeconds}s`;
        if (s >= opts.maxSeconds) stop();
      }, 250);
    }
    function stop() {
      if (!recording) return;
      recording = false; clearInterval(timer); el.classList.remove('is-recording');
      micBtn.querySelector('.mic-label').textContent = opts.label; micBtn.setAttribute('aria-label', opts.label);
      if (recog) { try { recog.stop(); } catch (e) { /* ignore */ } }
      if (rec && rec.state !== 'inactive') rec.stop();
      stopTracks();
    }
    function finish() {
      blobUrl = URL.createObjectURL(new Blob(chunks, { type: (rec && rec.mimeType) || 'audio/webm' }));
      replay.hidden = again.hidden = false;
      ring.textContent = '';
      // Give recognition a moment to deliver its final result.
      setTimeout(() => {
        const t = transcript.trim();
        if (!t && window.Store.state.speechConsent === 'allow' && SR) status.textContent = 'I did not catch that.';
        else if (!t) status.textContent = 'Recording saved for replay.';
        if (!t && (window.Store.state.speechConsent !== 'allow' || !SR)) showTyping(false);
        opts.onSubmit && opts.onSubmit(t, { source: t ? 'speech' : 'recording', hasTranscript: !!t });
      }, recog ? 600 : 50);
    }
    function stopTracks() { if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; } }
    function cleanupBlob() { if (blobUrl) { URL.revokeObjectURL(blobUrl); blobUrl = null; } }

    micBtn.addEventListener('click', start);
    const api = {
      el,
      allowTyping() { typingAllowed = true; showTyping(false); },
      showTyping,
      setStatus(t) { status.textContent = t; },
      setValue(v) { input.value = v; },
      clearInput() { input.value = ''; },
      focus() { (micBtn.disabled ? input : micBtn).focus(); },
      dispose() { if (recording) { recording = false; clearInterval(timer); try { rec && rec.state !== 'inactive' && rec.stop(); } catch (e) { /* ignore */ } } if (recog) try { recog.abort(); } catch (e) { /* ignore */ } stopTracks(); cleanupBlob(); active.delete(api); }
    };
    active.add(api);
    return api;
  }

  window.Voice = { VoiceInput, disposeAll() { active.forEach(a => a.dispose()); }, srAvailable: !!SR, micPossible };
})();
