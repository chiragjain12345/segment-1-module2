/* Versioned segment record. Recordings are never stored.
   - Inside the Swift AI Academy player (framed): no browser storage. Progress lives in memory and is saved to the
     platform with SAA.saveState; SAA.onContext gives it back (resume). The badge name is left out of that state.
   - Opened on its own (not framed): localStorage first, mirrored to IndexedDB, in-memory fallback with notice. */
(function () {
  const CFG = window.SEG1_CONFIG;
  const KEY = 'seg1.' + CFG.segmentId + '.v' + CFG.stateVersion + (/[?&]selftest=1/.test(location.search) ? '.selftest' : '');

  function fresh() {
    return {
      version: CFG.stateVersion,
      segment: CFG.segmentId,
      route: { enableStage15: !!CFG.enableStage15 },
      screen: null, substep: {}, history: [],
      picName: CFG.picName,
      badge: { name: '', job: '' },
      captures: [],          // [{ id, key, place, rect, t, source:'captured' }]
      others: [],            // [{ id, key, place, rect, t }]
      frozenCount: null, guess: null, countRevealed: false, supplied: [],
      prediction: '',
      mcq: {}, groups: {}, codeSlots: {}, repairs: [], explored: [], codeChecked: false,
      approvedSigns: [], editor: {},
      attempts: {}, responses: {}, notes: {}, words: [], pins: [],
      speechConsent: null, audioMuted: false,
      completed: {}, segmentComplete: false, completeEmitted: false,
      updatedAt: null
    };
  }

  const selftest = /[?&]selftest=1/.test(location.search);
  const inPlayer = !selftest && window.parent !== window && !!window.SAA;
  let storageOk = true, memoryOnly = false;
  if (inPlayer) storageOk = false; else try { const t = '__seg1_t'; localStorage.setItem(t, '1'); localStorage.removeItem(t); } catch (e) { storageOk = false; memoryOnly = true; }

  /* IndexedDB mirror (best effort). */
  let dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      if (!('indexedDB' in window)) return rej(new Error('no idb'));
      const r = indexedDB.open('seg1-store', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('records');
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
    dbp.catch(() => {});
    return dbp;
  }
  function platformState(st) { const o = Object.assign({}, st); delete o.badge; return o; }
  function idbPut(rec) {
    if (inPlayer) return;
    db().then(d => { const tx = d.transaction('records', 'readwrite'); tx.objectStore('records').put(rec, KEY); }).catch(() => {});
  }
  function idbGet() {
    if (inPlayer) return new Promise(res => window.SAA.onContext(c => res(c && c.state && c.state.version ? c.state : null)));
    return db().then(d => new Promise(res => {
      const q = d.transaction('records').objectStore('records').get(KEY);
      q.onsuccess = () => res(q.result || null); q.onerror = () => res(null);
    })).catch(() => null);
  }

  const Store = {
    KEY,
    state: fresh(),
    inPlayer,
    get memoryOnly() { return memoryOnly; },
    async load() {
      let rec = null;
      if (storageOk) { try { rec = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { rec = null; } }
      if (!rec) rec = await Promise.race([idbGet(), new Promise(r => setTimeout(() => r(null), 1500))]);
      if (rec && rec.version === CFG.stateVersion) this.state = Object.assign(fresh(), rec);
      return this.state;
    },
    save() {
      this.state.updatedAt = new Date().toISOString();
      const json = JSON.stringify(this.state);
      if (storageOk) { try { localStorage.setItem(KEY, json); } catch (e) { memoryOnly = true; } }
      if (inPlayer) { const ps = JSON.stringify(platformState(this.state)); if (ps.length < 60000) window.SAA.saveState(JSON.parse(ps)); return; }
      idbPut(JSON.parse(json));
    },
    reset() {
      this.state = fresh();
      if (inPlayer) { window.SAA.saveState(platformState(this.state)); return; }
      if (storageOk) try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
      db().then(d => d.transaction('records', 'readwrite').objectStore('records').delete(KEY)).catch(() => {});
    },
    fresh
  };
  window.Store = Store;
})();
