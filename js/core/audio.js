/* Dialogue playback: recorded line (data/audio.js or config.audioCues) if there is one, else English speech synthesis, else silent captions.
   Only dialogue is spoken. Every play() can be cancelled by stop() (navigation) or paused by a panel. */
(function () {
  const CFG = window.SEG1_CONFIG;
  const synth = window.speechSynthesis || null;
  let unlocked = false, muted = false, token = 0, paused = false, currentAudio = null;
  let fast = /[?&](selftest|fast)=1/.test(location.search);
  let voices = [];
  const pickVoices = () => { voices = synth ? synth.getVoices().filter(v => /^en/i.test(v.lang)) : []; };
  if (synth) { pickVoices(); synth.onvoiceschanged = pickVoices; }

  const PROFILE = { Narrator: { pitch: 1, rate: 0.95, idx: 0 }, PIC: { pitch: 0.9, rate: 0.95, idx: 1 }, Cousin: { pitch: 1.15, rate: 1.0, idx: 2 } };
  function voiceFor(speaker) {
    if (!voices.length) return null;
    const pref = voices.filter(v => v.lang.replace('_', '-').toLowerCase().startsWith(CFG.speech.lang.toLowerCase()));
    const pool = pref.length >= 2 ? pref : voices;
    return pool[(PROFILE[speaker] || PROFILE.Narrator).idx % pool.length];
  }
  /** Pre-recorded line for this speaker and exact text (data/audio.js), if any. */
  const recorded = (speaker, text) => { const m = window.SEG1_AUDIO; return m ? (m[speaker + '|' + text] || null) : null; };
  const readTime = text => fast ? 30 : Math.min(7000, Math.max(1400, text.length * 55));

  function speakOne(c, my, screenId, idx) {
    return new Promise(resolve => {
      if (my !== token) return resolve();
      const key = `${screenId}/${c.speaker}/${idx}`;
      const url = CFG.audioCues[key] || recorded(c.speaker, c.text);
      let done = false;
      const finish = () => { if (!done) { done = true; resolve(); } };
      const guard = setTimeout(finish, readTime(c.text) * 2.2 + 1500);
      const end = () => { clearTimeout(guard); finish(); };
      if (muted || !unlocked || fast) { setTimeout(end, readTime(c.text)); return; }
      if (url) {
        currentAudio = new Audio(url);
        currentAudio.onended = end; currentAudio.onerror = () => speakSynth();
        currentAudio.play().catch(() => speakSynth());
        return;
      }
      speakSynth();
      function speakSynth() {
        if (!synth) { setTimeout(end, readTime(c.text)); return; }
        const u = new SpeechSynthesisUtterance(c.text);
        const p = PROFILE[c.speaker] || PROFILE.Narrator;
        u.lang = CFG.speech.lang; u.pitch = p.pitch; u.rate = p.rate;
        const v = voiceFor(c.speaker); if (v) u.voice = v;
        u.onend = end; u.onerror = end;
        synth.speak(u);
      }
    });
  }

  const Audio_ = {
    get unlocked() { return unlocked; },
    get muted() { return muted; },
    get fast() { return fast; },
    unlock() {
      unlocked = true;
      if (synth) { try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); } catch (e) { /* ignore */ } }
      sfx.ctx();
    },
    setMuted(m) { muted = !!m; if (muted) this.stop(false); },
    /** Play cues in order; onLine(cue, i) is called before each line so captions show. */
    async play(cues, opts) {
      opts = opts || {};
      const my = ++token;
      if (synth) synth.cancel();
      for (let i = 0; i < cues.length; i++) {
        if (my !== token) return false;
        while (paused && my === token) await new Promise(r => setTimeout(r, 150));
        if (opts.onLine) opts.onLine(cues[i], i);
        await speakOne(cues[i], my, opts.screenId || 'x', (opts.offset || 0) + i);
        if (my !== token) return false;
        await new Promise(r => setTimeout(r, fast ? 5 : 250));
      }
      return my === token;
    },
    say(word) { // pronunciation (My Words, glossary)
      if (muted) return;
      const rec = recorded('Word', word) || recorded('Word', String(word).toLowerCase()) || recorded('Word', String(word).charAt(0).toUpperCase() + String(word).slice(1));
      if (rec) { if (synth) synth.cancel(); const a = new Audio(rec); a.play().catch(() => {}); return; }
      if (!synth) return;
      synth.cancel(); const u = new SpeechSynthesisUtterance(word); u.lang = CFG.speech.lang; u.rate = 0.85; synth.speak(u);
    },
    stop(bump = true) {
      if (bump) token++;
      if (synth) synth.cancel();
      if (currentAudio) { try { currentAudio.pause(); } catch (e) { /* ignore */ } currentAudio = null; }
    },
    pause() { paused = true; if (synth && synth.speaking) synth.pause(); if (currentAudio) currentAudio.pause(); },
    resume() { paused = false; if (synth) synth.resume(); if (currentAudio) currentAudio.play().catch(() => {}); }
  };

  /* Short, quiet feedback sounds (generated, no files). */
  const sfx = {
    _c: null,
    ctx() { if (!this._c) { try { this._c = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this._c = null; } } return this._c; },
    tone(freqs, dur, type, gap) {
      if (muted || !unlocked || fast) return;
      const c = this.ctx(); if (!c) return;
      freqs.forEach((f, i) => {
        const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + i * (gap || 0.09);
        o.type = type || 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
      });
    },
    shutter() { this.tone([1800, 900], 0.06, 'square', 0.04); },
    good() { this.tone([660, 880], 0.18); },
    soft() { this.tone([330], 0.15, 'triangle'); },
    chime() { this.tone([523, 659, 784, 1046], 0.35, 'sine', 0.12); },
    pin() { this.tone([980], 0.12); }
  };

  window.Audio_ = Audio_;
  window.SFX = sfx;
})();
