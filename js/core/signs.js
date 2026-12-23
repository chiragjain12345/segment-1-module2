/* Layered sign renderer: colour, outline, pictogram and word layers stay separate so repairs and the
   workshop editor can change one property at a time. Pictograms are extracted from the supplied sign sheet. */
(function () {
  const { h } = window.U;
  const M = window.SEG1_MANIFEST;
  const DARK = '#263441', GREY = '#D5DADF', NS = 'http://www.w3.org/2000/svg';

  const HELMET = c => `<svg viewBox="0 0 100 100" xmlns="${NS}"><path fill="${c}" d="M14 66c0-22 15-40 36-40s36 18 36 40z"/><rect fill="${c}" x="6" y="64" width="88" height="11" rx="5"/><rect fill="${c === DARK ? '#FFD401' : '#0A6FB8'}" x="45" y="27" width="10" height="26" rx="4" opacity=".45"/></svg>`;

  function shapeSvg(shape, colour, opts) {
    const fill = colour === 'none' ? GREY : M.COLOURS[colour].hex;
    const dashed = colour === 'none' ? ' stroke-dasharray="7 6"' : '';
    let body = '';
    if (shape === 'circle') body = `<circle class="sg-fill" cx="100" cy="100" r="88" fill="${fill}"/><circle class="sg-outline" cx="100" cy="100" r="88" fill="none" stroke="${colour === 'none' ? '#8A949C' : 'transparent'}" stroke-width="4"${dashed}/>`;
    else if (shape === 'circle-bar') body = `<circle class="sg-fill" cx="100" cy="100" r="74" fill="#FFFFFF"/><circle class="sg-outline" cx="100" cy="100" r="78" fill="none" stroke="${fill}" stroke-width="20"${dashed}/>`;
    else if (shape === 'triangle') body = `<path class="sg-fill" d="M100 16 L188 176 L12 176 Z" fill="${fill}"/><path class="sg-outline" d="M100 16 L188 176 L12 176 Z" fill="none" stroke="${colour === 'yellow' ? DARK : (colour === 'none' ? '#8A949C' : 'rgba(0,0,0,.18)')}" stroke-width="12" stroke-linejoin="round"${dashed}/>`;
    else if (shape === 'square') body = `<rect class="sg-fill" x="14" y="14" width="172" height="172" rx="10" fill="${fill}"/><rect class="sg-outline" x="14" y="14" width="172" height="172" rx="10" fill="none" stroke="${colour === 'none' ? '#8A949C' : 'transparent'}" stroke-width="4"${dashed}/>`;
    else body = `<rect class="sg-outline missing" x="20" y="20" width="160" height="160" rx="80" fill="none" stroke="#8A949C" stroke-width="4" stroke-dasharray="8 8"/><text x="100" y="40" text-anchor="middle" font-size="22" fill="#5B6670" font-family="sans-serif">?</text>`;
    const bar = shape === 'circle-bar' ? `<line class="sg-bar" x1="46" y1="46" x2="154" y2="154" stroke="${fill}" stroke-width="18"/>` : '';
    return { body, bar };
  }

  function pictoColour(shape, colour) {
    if (colour === 'none') return 'dark';
    if (shape === 'circle-bar' || colour === 'yellow' || shape === 'none') return 'dark';
    return 'white';
  }

  /**
   * render({ shape, colour, picto, label, hideLabel, size, labelMask })
   */
  function render(o) {
    const shape = o.shape || 'none', colour = o.colour || 'none';
    const el = h('div', { class: 'sg', 'data-shape': shape, 'data-colour': colour, role: 'img', 'aria-label': o.aria || ((o.label || 'Sign') + ` — ${colour === 'none' ? 'no colour' : M.COLOURS[colour].name.toLowerCase()} ${shape === 'none' ? 'no shape' : M.SHAPES[shape].name.toLowerCase()}`) });
    const sv = shapeSvg(shape, colour);
    const pc = pictoColour(shape, colour);
    const shapeLayer = h('div', { class: 'sg-layer sg-shape', html: `<svg viewBox="0 0 200 200" xmlns="${NS}">${sv.body}</svg>` });
    let pict;
    if (o.picto === 'helmet') pict = h('div', { class: 'sg-layer sg-picto', html: HELMET(pc === 'dark' ? DARK : '#FFFFFF') });
    else if (o.picto) pict = h('div', { class: 'sg-layer sg-picto' }, h('img', { src: M.PICTO(o.picto)[pc], alt: '', draggable: 'false' }));
    const barLayer = h('div', { class: 'sg-layer sg-barl', html: sv.bar ? `<svg viewBox="0 0 200 200" xmlns="${NS}">${sv.bar}</svg>` : '' });
    const art = h('div', { class: 'sg-art' }, shapeLayer, pict, barLayer);
    el.append(art);
    if (o.label != null) {
      const band = h('div', { class: 'sg-word' + (o.hideLabel ? ' masked' : '') });
      band.style.background = colour === 'none' ? GREY : M.COLOURS[colour].hex;
      band.style.color = (colour === 'yellow' || colour === 'none') ? DARK : '#fff';
      band.append(h('span', null, o.hideLabel ? (o.labelMask || '?') : o.label));
      el.append(band);
    }
    return el;
  }

  /** Small swatch / shape icons for option trays. */
  function shapeIcon(shape, colour) {
    const sv = shapeSvg(shape, colour || 'none');
    const fillCol = colour ? M.COLOURS[colour].hex : '#5B6670';
    let body = sv.body + sv.bar;
    if (!colour) body = body.replace(new RegExp(GREY, 'g'), '#E8ECEF');
    return h('span', { class: 'shape-ico', 'aria-hidden': 'true', html: `<svg viewBox="0 0 200 200" xmlns="${NS}">${body}</svg>`, style: { color: fillCol } });
  }
  function swatch(colour) { return h('span', { class: 'swatch', 'aria-hidden': 'true', style: { background: M.COLOURS[colour].hex } }); }

  /** Catalogue sign as rendered layers (for exploration). */
  function catalogue(key, o) {
    const s = M.SIGNS[key], g = M.GROUPS[s.group];
    return render(Object.assign({ shape: g.shape, colour: g.colour, picto: s.picto, label: s.label.toUpperCase() }, o || {}));
  }

  window.Signs = { render, shapeIcon, swatch, catalogue };
})();
