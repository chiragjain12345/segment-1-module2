/* Pure, testable lesson logic (no DOM). */
(function () {
  const M = window.SEG1_MANIFEST;

  /* ── Route ───────────────────────────────────────── */
  function visibleScreens(screens, enable15) {
    return screens.filter(s => enable15 || s.stage !== '1.5');
  }

  /* ── Camera capture ──────────────────────────────── */
  const area = r => r[2] * r[3];
  function intersect(a, b) {
    const x = Math.max(a[0], b[0]), y = Math.max(a[1], b[1]);
    const x2 = Math.min(a[0] + a[2], b[0] + b[2]), y2 = Math.min(a[1] + a[3], b[1] + b[3]);
    return x2 > x && y2 > y ? (x2 - x) * (y2 - y) : 0;
  }
  const inside = (r, f) => r[0] >= f[0] && r[1] >= f[1] && r[0] + r[2] <= f[0] + f[2] && r[1] + r[3] <= f[1] + f[3];
  const centre = r => [r[0] + r[2] / 2, r[1] + r[3] / 2];
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

  /**
   * Evaluate a shot. finder = [x, y, size, size] in natural px.
   * collected = Set of sign keys already captured; othersCollected = Set of distractor keys.
   * Returns { type: 'new'|'duplicate'|'other'|'otherDuplicate'|'partial'|'empty', key }
   */
  function evaluateShot(place, finder, collected, othersCollected) {
    const fc = centre(finder);
    const signs = M.SIGN_ORDER.filter(k => M.SIGNS[k].place === place);
    const full = signs.filter(k => inside(M.SIGNS[k].rect, finder));
    const byNear = (a, b) => dist(centre(M.SIGNS[a].rect), fc) - dist(centre(M.SIGNS[b].rect), fc);
    const fresh = full.filter(k => !collected.has(k)).sort(byNear);
    if (fresh.length) return { type: 'new', key: fresh[0] };
    if (full.length) return { type: 'duplicate', key: full.sort(byNear)[0] };
    const others = Object.keys(M.OTHERS).filter(k => M.OTHERS[k].place === place);
    // A distractor counts when its inner half is in the frame (the poster is taller than the finder).
    const otherIn = others.filter(k => {
      const r = M.OTHERS[k].rect;
      return inside([r[0] + r[2] / 4, r[1] + r[3] / 4, r[2] / 2, r[3] / 2], finder);
    });
    const otherNew = otherIn.filter(k => !othersCollected.has(k));
    if (otherNew.length) return { type: 'other', key: otherNew[0] };
    const partial = signs.filter(k => intersect(M.SIGNS[k].rect, finder) / area(M.SIGNS[k].rect) >= 0.2).sort(byNear);
    if (partial.length) return { type: 'partial', key: partial[0] };
    if (otherIn.length) return { type: 'otherDuplicate', key: otherIn[0] };
    return { type: 'empty' };
  }

  /* ── Text helpers ────────────────────────────────── */
  const norm = s => (' ' + String(s || '').toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9' -]+/g, ' ').replace(/\s+/g, ' ') + ' ');
  const has = (text, words) => words.some(w => norm(text).includes(' ' + w + ' ') || norm(text).includes(' ' + w));
  const titleCase = s => s.replace(/\b([a-z])/g, m => m.toUpperCase());
  const cleanField = s => s.replace(/^(a|an|the)\s+/i, '').replace(/\b(and|but|so|here|today|please)\b.*$/i, '').replace(/[.,!?]+$/g, '').trim();

  /* ── Badge: name and job ─────────────────────────── */
  const JOB_WORDS = ['engineer', 'technician', 'operator', 'assistant', 'cleaner', 'manager', 'driver', 'electrician', 'welder', 'packer',
    'supervisor', 'trainee', 'apprentice', 'intern', 'clerk', 'cook', 'chef', 'guard', 'mechanic', 'designer', 'developer', 'accountant',
    'receptionist', 'helper', 'worker', 'storekeeper', 'fitter', 'machinist', 'inspector', 'nurse', 'teacher', 'painter', 'plumber', 'carpenter', 'tailor', 'officer', 'executive', 'analyst', 'administrator', 'labourer', 'loader'];
  const NOT_NAMES = ['new', 'here', 'fine', 'good', 'happy', 'ready', 'from', 'a', 'an', 'the', 'working', 'going', 'very', 'so', 'not', 'glad', 'pleased'];

  function parseIntro(text) {
    const t = ' ' + String(text || '').replace(/[’]/g, "'").replace(/\s+/g, ' ') + ' ';
    let name = null, job = null, m;
    const nameRes = [/my name is ([a-z][a-z'-]*(?: [a-z][a-z'-]*)?)/i, /(?:call me|this is|name's) ([a-z][a-z'-]*)/i, /\b(?:i am|i'm|im) ([a-z][a-z'-]*)/i];
    for (const re of nameRes) {
      if ((m = t.match(re))) {
        const parts = m[1].split(' ').filter(w => !NOT_NAMES.includes(w.toLowerCase()) && !JOB_WORDS.includes(w.toLowerCase()) && !/^(and|i|my|will|work|the|a)$/i.test(w));
        if (parts.length && !NOT_NAMES.includes(m[1].split(' ')[0].toLowerCase())) { name = titleCase(parts.slice(0, 2).join(' ').toLowerCase()); break; }
      }
    }
    const jobRes = [/(?:i work as|working as|i'll be working as|i will be working as|i will work as|my job is|my role is|i'm here as|i am here as|joining as|i'm joining as|i am joining as) (?:an? |the )?([a-z][a-z -]{1,40})/i,
      /(?:i am|i'm|im) (?:an?|the new|the) ([a-z][a-z -]{1,40})/i, /i will be (?:an? |the )?([a-z][a-z -]{1,40})/i, /i'll be (?:an? |the )?([a-z][a-z -]{1,40})/i, /(?:i do|i'll do|i will do) ([a-z][a-z -]{1,40})/i];
    for (const re of jobRes) {
      if ((m = t.match(re))) {
        const j = cleanField(m[1]);
        if (j && j.split(' ').length <= 4 && !/^(new|here|fine|happy|ready)$/i.test(j)) { job = titleCase(j.toLowerCase()); break; }
      }
    }
    if (!job) {
      const w = JOB_WORDS.find(j => norm(t).includes(' ' + j));
      if (w) { const mm = norm(t).match(new RegExp('((?:[a-z]+ )?' + w + '[a-z]*)')); job = titleCase(cleanField(mm ? mm[1] : w)); }
    }
    // A single short answer to "what is your name?" (e.g. "Priya") is a name.
    if (!name && !job) {
      const words = String(text || '').trim().replace(/[.!?]+$/, '').split(/\s+/);
      if (words.length >= 1 && words.length <= 2 && /^[a-z'-]+$/i.test(words.join(''))) name = titleCase(words.join(' ').toLowerCase());
    }
    return { name, job };
  }
  /** Interpret an answer to a follow-up that asked only for one field. */
  function parseFollowUp(text, field) {
    const p = parseIntro(text);
    if (field === 'name' && !p.name) {
      const s = String(text || '').trim().replace(/[.!?]+$/, '').replace(/^(it's|it is|my name is|i am|i'm)\s+/i, '');
      if (s && s.split(/\s+/).length <= 3) p.name = titleCase(s.toLowerCase());
    }
    if (field === 'job' && !p.job) {
      const s = cleanField(String(text || '').trim().replace(/^(i will be|i'll be|i am|i'm|i work as|as)\s+(an?\s+|the\s+)?/i, ''));
      if (s && s.split(/\s+/).length <= 4) p.job = titleCase(s.toLowerCase());
    }
    return p;
  }

  /* ── Asking a name ───────────────────────────────── */
  const asksName = text => has(text, ['name', 'who are you', 'call you', 'your name']);

  /* ── Report: sign–place pairs ────────────────────── */
  const SIGN_SYNONYMS = {
    E1: ['no smoking', 'smoking'], E2: ['assembly point', 'assembly'],
    C1: ['no entry', 'staff only', 'staff-only', 'store room door', 'store-room door'], C2: ['wear gloves', 'gloves', 'glove'],
    C3: ['electrical hazard', 'electrical', 'electric', 'electricity', 'fuse box', 'high voltage'], C4: ['fire extinguisher', 'extinguisher'],
    P1: ['wash your hands', 'wash hands', 'hand washing', 'handwashing', 'wash'], P2: ['hot water', 'water dispenser', 'water cooler'],
    P3: ['wet floor', 'slippery floor', 'slippery'], P4: ['first aid box', 'first-aid box', 'first aid kit', 'first-aid kit', 'first aid', 'first-aid'],
    M1: ['fire exit', 'emergency exit', 'exit sign'], M2: ['keep fire door shut', 'fire door', 'door shut', 'keep the door shut']
  };
  const PLACE_SYNONYMS = {
    entrance: ['entrance', 'reception', 'front door', 'lobby', 'entry door', 'main door', 'glass door', 'outside'],
    corridor: ['corridor', 'hallway', 'hall way', 'hall', 'passage', 'passageway'],
    pantry: ['pantry', 'kitchen', 'break room', 'breakroom', 'canteen', 'staff room'],
    meeting: ['meeting room', 'conference room', 'meeting', 'boardroom', 'board room']
  };
  function findAll(clause, dict) {
    const out = [];
    const n = norm(clause.replace(/-/g, ' '));
    Object.keys(dict).forEach(k => {
      for (const w of dict[k]) {
        const ww = ' ' + w.replace(/-/g, ' ');
        const i = n.indexOf(ww);
        if (i >= 0) { out.push({ k, i, len: ww.length }); break; }
      }
    });
    // Drop matches contained in longer matches (e.g. "exit" inside "fire exit"; "fire door" vs "fire exit").
    return out.filter(a => !out.some(b => b !== a && b.i <= a.i && b.i + b.len >= a.i + a.len && b.len > a.len)).sort((a, b) => a.i - b.i);
  }
  /**
   * Returns { pairs: [{sign, place, valid}], signOnly: [sign], placeOnly: [place] }
   * valid = the sign really is in that place.
   */
  function parseReport(text) {
    const clauses = String(text || '').split(/[.;!?]|,|\band\b|\balso\b|\bthen\b|\bplus\b/i).map(s => s.trim()).filter(Boolean);
    const pairs = [], signOnly = [], placeOnly = [];
    let pending = null;
    clauses.forEach(cl => {
      const ss = findAll(cl, SIGN_SYNONYMS), ps = findAll(cl, PLACE_SYNONYMS);
      if (ss.length && ps.length) {
        ss.forEach((s, i) => { const p = ps[Math.min(i, ps.length - 1)]; pairs.push({ sign: s.k, place: p.k }); });
        pending = null;
      } else if (ss.length) {
        ss.forEach(s => signOnly.push(s.k)); pending = ss[ss.length - 1].k;
      } else if (ps.length) {
        if (pending) { pairs.push({ sign: pending, place: ps[0].k }); signOnly.splice(signOnly.lastIndexOf(pending), 1); pending = null; }
        else placeOnly.push(ps[0].k);
      }
    });
    pairs.forEach(p => { p.valid = M.SIGNS[p.sign].place === p.place; });
    return { pairs, signOnly, placeOnly };
  }

  /* ── Warnings ────────────────────────────────────── */
  const WARN = {
    staff: {
      action: ['stop', 'wait', "don't", 'dont', 'do not', 'no ', 'not go', "can't", 'cannot', 'come back', 'go back', 'hold on', 'not this way', 'this way', 'not allowed', "mustn't", 'must not', "shouldn't", 'should not', 'never'],
      reason: ['staff', 'sign', 'no entry', 'only', 'private', 'entry', 'restricted', 'says', 'workers', 'employees']
    },
    platform: {
      action: ['careful', 'step back', 'move back', 'stand back', 'get back', 'come back', 'go back', 'back', 'behind', 'stop', 'watch out', 'danger', 'away from'],
      reason: ['train', 'line', 'yellow', 'edge', 'coming', 'dangerous', 'danger', 'fall', 'platform', 'sign', 'track']
    }
  };
  function checkWarning(text, variant) {
    const n = norm(text);
    const w = WARN[variant];
    const esc = s => s.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const hit = list => list.some(x => new RegExp("(^|[^a-z'])" + esc(x) + "($|[^a-z'])").test(n));
    let action = hit(w.action), reason = hit(w.reason);
    if (variant === 'platform' && /\b(back|behind)\b/.test(n) && /\b(line|edge|train)\b/.test(n)) { action = true; reason = true; }
    return { action, reason, ok: action && reason };
  }

  /* ── Close guess ─────────────────────────────────── */
  const isCloseGuess = (guess, count) => Math.abs(Number(guess) - Number(count)) <= 1;

  /* ── Sorting / code / editor ─────────────────────── */
  const checkGroup = (signKey, group) => M.SIGNS[signKey].group === group;
  const checkSlot = (group, slot, value) => M.GROUPS[group][slot] === value;
  const checkEditor = (current, target) => current.colour === target.colour && current.shape === target.shape;
  const article = word => /^[aeiou]/i.test(word) ? 'an' : 'a';

  /* ── Highlighting (1.5.2) ────────────────────────── */
  function selectionCoversSentence(selected, sentence) {
    const a = norm(selected).trim(), s = norm(sentence).trim();
    if (!a) return false;
    if (a.includes(s)) return true;
    // Accept a selection that covers at least 85 % of the sentence's words and nothing from elsewhere dominates.
    const sw = s.split(' '), aw = new Set(a.split(' '));
    return sw.filter(w => aw.has(w)).length / sw.length >= 0.85 && a.length <= s.length * 1.6;
  }

  window.SEG1_LOGIC = {
    visibleScreens, evaluateShot, intersect, inside, parseIntro, parseFollowUp, asksName,
    parseReport, checkWarning, isCloseGuess, checkGroup, checkSlot, checkEditor, article, selectionCoversSentence, norm
  };
})();
