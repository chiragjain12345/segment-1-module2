/* Scene frames: the illustration keeps its natural aspect ratio (contain), and every hotspot is positioned
   in percentages of the natural size, so letterboxing and resizing never shift targets. */
(function () {
  const { h } = window.U;
  const M = window.SEG1_MANIFEST;

  const pct = (rect, a) => ({ left: (rect[0] / a.w * 100) + '%', top: (rect[1] / a.h * 100) + '%', width: (rect[2] / a.w * 100) + '%', height: (rect[3] / a.h * 100) + '%' });

  function img(key, cls, alt) {
    const a = M.ASSETS[key];
    const im = h('img', { src: a.src, alt: alt != null ? alt : a.alt, class: cls || '', draggable: 'false', decoding: 'async' });
    im.addEventListener('error', () => { im.classList.add('img-failed'); window.UI && window.UI.toast('An image could not load: ' + a.file, 'warn'); });
    return im;
  }

  /** CSS crop of an image region (no canvas, so it also works from file://). */
  function cropBox(key, rect, opts) {
    opts = opts || {};
    const a = M.ASSETS[key];
    const box = h('div', { class: 'crop ' + (opts.cls || ''), role: opts.alt ? 'img' : null, 'aria-label': opts.alt || null });
    box.style.aspectRatio = rect[2] + ' / ' + rect[3];
    const inner = h('div', { class: 'crop-inner' });
    inner.style.width = (a.w / rect[2] * 100) + '%';
    inner.style.left = (-rect[0] / rect[2] * 100) + '%';
    inner.style.top = (-rect[1] / rect[3] * 100) + '%';
    inner.style.aspectRatio = a.w + ' / ' + a.h;
    inner.append(h('img', { src: a.src, alt: '', draggable: 'false' }));
    (M.SCENE_LAYERS[key] || []).forEach(L => {
      const layer = cropBox(L.src, L.crop, { cls: 'scene-layer' });
      Object.assign(layer.style, pct(L.rect, a), { position: 'absolute' });
      inner.append(layer);
    });
    box.append(inner);
    return box;
  }

  /** A full scene frame. Returns { el, layer, asset, toNatural(clientX, clientY), place(el, rect) } */
  function frame(key, opts) {
    opts = opts || {};
    const a = M.ASSETS[key];
    const el = h('div', { class: 'frame' + (opts.cls ? ' ' + opts.cls : ''), 'data-asset': key });
    el.style.setProperty('--r', a.w / a.h);
    const art = h('div', { class: 'frame-art' }, img(key, 'frame-img', opts.alt));
    (M.SCENE_LAYERS[key] || []).forEach(L => {
      const layer = cropBox(L.src, L.crop, { cls: 'scene-layer', alt: M.SIGNS[L.sign] ? M.SIGNS[L.sign].label + ' sign' : '' });
      Object.assign(layer.style, pct(L.rect, a), { position: 'absolute' });
      art.append(layer);
    });
    const layer = h('div', { class: 'frame-layer' });
    el.append(art, layer);
    if (a.fallback) el.append(h('span', { class: 'fallback-tag', title: 'Fallback illustration: no meeting-room image was supplied' }, 'Illustration'));
    return {
      el, art, layer, asset: a,
      toNatural(cx, cy) { const r = el.getBoundingClientRect(); return [(cx - r.left) / r.width * a.w, (cy - r.top) / r.height * a.h]; },
      scale() { return el.getBoundingClientRect().width / a.w; },
      place(child, rect) { Object.assign(child.style, pct(rect, a)); child.classList.add('at'); layer.append(child); return child; },
      /** Zoom the art onto a rect (clue reveal). */
      zoomTo(rect, z) {
        const cx = (rect[0] + rect[2] / 2) / a.w * 100, cy = (rect[1] + rect[3] / 2) / a.h * 100;
        art.style.transformOrigin = cx + '% ' + cy + '%';
        art.style.transform = `scale(${z})`;
        layer.style.opacity = 0;
      },
      zoomOut() { art.style.transform = 'scale(1)'; layer.style.opacity = 1; }
    };
  }

  /** Thumbnail of a captured photo (or supplied sign) from scene coordinates. */
  function photo(entry, opts) {
    const asset = M.PLACES[entry.place].asset;
    // Sign photos are shown as a tight crop around the identified sign (the finder frame is kept as provenance).
    const rect = entry.key && M.SIGNS[entry.key] ? tightRect(entry.key) : entry.rect;
    const label = entry.key && M.SIGNS[entry.key] ? M.SIGNS[entry.key].label : (M.OTHERS[entry.key] ? M.OTHERS[entry.key].label : 'Photo');
    const fig = h('figure', { class: 'photo ' + (opts && opts.cls || ''), 'data-key': entry.key });
    const square = [rect[0], rect[1], rect[2], rect[2]];
    fig.append(cropBox(asset, rect[3] ? rect : square, { alt: label + ' photo' }));
    if (opts && opts.caption) fig.append(h('figcaption', null, label));
    if (entry.isNew) fig.append(h('span', { class: 'tag-new' }, 'New'));
    return fig;
  }

  function tightRect(key) {
    const s = M.SIGNS[key], a = M.ASSETS[M.PLACES[s.place].asset], p = Math.max(s.rect[2], s.rect[3]) * 0.1;
    const x = Math.max(0, s.rect[0] - p), y = Math.max(0, s.rect[1] - p);
    return [Math.round(x), Math.round(y), Math.round(Math.min(a.w - x, s.rect[2] + 2 * p)), Math.round(Math.min(a.h - y, s.rect[3] + 2 * p))];
  }
  /** Square crop around a catalogue sign, padded, clamped to the scene. */
  function signRect(key, pad) {
    const s = M.SIGNS[key], a = M.ASSETS[M.PLACES[s.place].asset];
    const side = Math.max(s.rect[2], s.rect[3]) * (1 + (pad == null ? 0.35 : pad));
    let x = s.rect[0] + s.rect[2] / 2 - side / 2, y = s.rect[1] + s.rect[3] / 2 - side / 2;
    x = Math.max(0, Math.min(a.w - side, x)); y = Math.max(0, Math.min(a.h - side, y));
    return [Math.round(x), Math.round(y), Math.round(side), Math.round(side)];
  }

  /** Preload images (active + next only). */
  const loaded = new Map();
  function preload(keys) {
    return Promise.all(keys.filter(k => M.ASSETS[k]).map(k => {
      const src = M.ASSETS[k].src;
      if (loaded.has(src)) return loaded.get(src);
      const p = new Promise(res => { const i = new Image(); i.onload = () => res({ k, ok: true, w: i.naturalWidth, h: i.naturalHeight }); i.onerror = () => res({ k, ok: false }); i.src = src; });
      loaded.set(src, p); return p;
    }));
  }

  window.Scene = { frame, cropBox, photo, signRect, pct, img, preload };
})();
