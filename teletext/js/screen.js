/*
 * Teletext screen model and renderer.
 *
 * A page is a 40 x 25 grid of character cells plus an 80 x 75 grid of
 * 2 x 3 mosaic "sixels" behind it, the same resolution as real teletext.
 * Row 0 belongs to the header, which the app draws on its own.
 */
(() => {
  'use strict';

  const TT = (window.TT = window.TT || {});

  const COLS = 40;
  const ROWS = 25;
  const CW = 12; // virtual cell width  (Bedstead advance at 20px)
  const CH = 20; // virtual cell height (Bedstead line box at 20px)
  const PW = COLS * 2; // mosaic pixels across
  const PH = ROWS * 3; // mosaic pixels down

  const PALETTE = {
    k: '#000000', r: '#ff0000', g: '#00ff00', y: '#ffff00',
    b: '#0000ff', m: '#ff00ff', c: '#00ffff', w: '#ffffff',
  };
  const RGB = {
    k: [0, 0, 0], r: [255, 0, 0], g: [0, 255, 0], y: [255, 255, 0],
    b: [0, 0, 255], m: [255, 0, 255], c: [0, 255, 255], w: [255, 255, 255],
  };

  /* ---------- text hygiene ------------------------------------------- */

  // Code points the Bedstead face actually draws (start,end pairs, hex).
  const FONT_RANGES = ('20,7e,a0,101,104,113,116,11d,120,123,126,12b,12e,138,13b,14d,152,15b,15e,167,16a,16b,16e,16f,172,180,'
    + '218,21b,250,27e,2b0,2b0,2c6,2d1,2d8,2dd,374,374,37f,37f,384,386,388,38a,38c,38c,38e,3a1,3a3,3ce,400,45f,490,493,5d0,5ea,'
    + '1e02,1e13,1e18,1e19,1e1e,1e29,1e32,1e37,1e3a,1e49,1e54,1e5f,1e62,1e63,1e6a,1e73,1e76,1e77,1e7a,1e7b,1e7e,1e85,1e88,1e97,'
    + '1e9e,1e9e,1ea0,1ea1,1eb8,1eb9,1eca,1ecd,1ee4,1ee5,1ef2,1ef5,2010,2011,2013,2014,2016,2022,2026,2026,2030,2030,2032,2033,'
    + '2039,203a,2070,2071,2074,208e,20a0,20a0,20a3,20a4,20a7,20a7,20aa,20aa,20ac,20ac,2150,215e,2190,2199,2500,2507,250a,2570,'
    + '2574,2580,2588,2588,258c,258c,2590,2593,25a0,25a1,25b2,25b2,25b6,25b7,25bc,25bc,25c0,25c1,25cf,25cf,2660,2667')
    .split(',').map((h) => parseInt(h, 16));

  function inFont(cp) {
    for (let i = 0; i < FONT_RANGES.length; i += 2) {
      if (cp < FONT_RANGES[i]) return false;
      if (cp <= FONT_RANGES[i + 1]) return true;
    }
    return false;
  }

  const fontCache = new Map();
  function fontSafe(ch) {
    if (ch.length === 1 && ch.charCodeAt(0) < 0x7f) return ch;
    if (fontCache.has(ch)) return fontCache.get(ch);
    let out = '?';
    if (inFont(ch.codePointAt(0))) out = ch;
    else {
      const base = ch.normalize('NFD').replace(/[̀-ͯ]/g, '');
      if (base && [...base].every((c) => inFont(c.codePointAt(0)))) out = base;
    }
    fontCache.set(ch, out);
    return out;
  }

  /** Normalise external text so every character lands on the grid. */
  function clean(input) {
    const s = String(input == null ? '' : input)
      .normalize('NFC')
      .replace(/[­​-‏⁠﻿]/g, '')
      .replace(/[  -   　]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    let out = '';
    for (const ch of s) out += fontSafe(ch);
    return out;
  }

  /** Strip HTML to plain text (used for Wikipedia and HN bodies). */
  function stripHtml(html) {
    if (!html) return '';
    const doc = new DOMParser().parseFromString(
      String(html).replace(/<p>/gi, '\n\n').replace(/<br\s*\/?>/gi, '\n'),
      'text/html',
    );
    doc.querySelectorAll('style, script, sup.reference').forEach((n) => n.remove());
    return doc.body.textContent || '';
  }

  /** Split into paragraphs, each normalised. */
  function paragraphs(text) {
    return String(text || '')
      .split(/\n\s*\n+/)
      .map(clean)
      .filter(Boolean);
  }

  /** Word-wrap to a fixed width. Overlong words are hard-broken. */
  function wrap(text, width) {
    const words = clean(text).split(' ').filter(Boolean);
    const lines = [];
    let line = '';
    for (let w of words) {
      while ([...w].length > width) {
        if (line) { lines.push(line); line = ''; }
        const chars = [...w];
        lines.push(chars.slice(0, width).join(''));
        w = chars.slice(width).join('');
      }
      if (!line) line = w;
      else if ([...line].length + 1 + [...w].length <= width) line += ' ' + w;
      else { lines.push(line); line = w; }
    }
    if (line) lines.push(line);
    return lines;
  }

  /** Truncate on a word boundary, ending with an ellipsis. */
  function clip(text, width) {
    const t = clean(text);
    const chars = [...t];
    if (chars.length <= width) return t;
    const cut = chars.slice(0, width - 1).join('');
    const sp = cut.lastIndexOf(' ');
    const head = sp > width * 0.55 ? cut.slice(0, sp) : cut;
    return head.replace(/[\s,.;:–-]+$/, '') + '…';
  }

  function pad(text, width, align = 'left') {
    const chars = [...String(text)];
    if (chars.length >= width) return chars.slice(0, width).join('');
    const gap = ' '.repeat(width - chars.length);
    return align === 'right' ? gap + text : text + gap;
  }

  /* ---------- 5 x 7 mosaic lettering -------------------------------- */

  const GLYPHS = {
    A: '01110100011000111111100011000110001', B: '11110100011000111110100011000111110',
    C: '01110100011000010000100001000101110', D: '11100100101000110001100011001011100',
    E: '11111100001000011110100001000011111', F: '11111100001000011110100001000010000',
    G: '01110100011000010111100011000101111', H: '10001100011000111111100011000110001',
    I: '01110001000010000100001000010001110', J: '00111000100001000010000101001001100',
    K: '10001100101010011000101001001010001', L: '10000100001000010000100001000011111',
    M: '10001110111010110101100011000110001', N: '10001100011100110101100111000110001',
    O: '01110100011000110001100011000101110', P: '11110100011000111110100001000010000',
    Q: '01110100011000110001101011001001101', R: '11110100011000111110101001001010001',
    S: '01111100001000001110000010000111110', T: '11111001000010000100001000010000100',
    U: '10001100011000110001100011000101110', V: '10001100011000110001100010101000100',
    W: '10001100011000110101101011010101010', X: '10001100010101000100010101000110001',
    Y: '10001100011000101010001000010000100', Z: '11111000010001000100010001000011111',
    0: '01110100011001110101110011000101110', 1: '00100011000010000100001000010001110',
    2: '01110100010000100010001000100011111', 3: '11111000100010000010000011000101110',
    4: '00010001100101010010111110001000010', 5: '11111100001111000001000011000101110',
    6: '00110010001000011110100011000101110', 7: '11111000010001000100010000100001000',
    8: '01110100011000101110100011000101110', 9: '01110100011000101111000010001001100',
    '.': '00000000000000000000000000110001100', '-': '00000000000000011111000000000000000',
    '?': '01110100010000100010001000000000100', '!': '00100001000010000100001000000000100',
    '&': '01100100101010001000101011001001101', ' ': '00000000000000000000000000000000000',
    '/': '00001000010001000100010001000010000', ':': '00000011000110000000011000110000000',
  };

  function inkColumns(g) {
    let c0 = 4; let c1 = 0;
    for (let i = 0; i < 35; i++) {
      if (g[i] === '1') { c0 = Math.min(c0, i % 5); c1 = Math.max(c1, i % 5); }
    }
    return c0 > c1 ? [0, 2] : [c0, c1];
  }

  /* ---------- the screen ------------------------------------------- */

  function blankCell() {
    return { ch: ' ', fg: 'w', bg: null, link: null, href: null, action: null, flash: false, conceal: false };
  }

  class Screen {
    constructor() {
      this.cells = [];
      for (let r = 0; r < ROWS; r++) {
        const row = [];
        for (let c = 0; c < COLS; c++) row.push(blankCell());
        this.cells.push(row);
      }
      this.dh = new Array(ROWS).fill(false);
      this.px = new Int8Array(PW * PH).fill(-1);
      this.fast = [null, null, null, null];
      this.title = '';
      this.ink = []; // text drawn as pixels only, never put in the DOM
    }

    /** Print text at row/col. Options: fg, bg, link, href, flash, conceal. Returns next col. */
    print(r, c, text, fg = 'w', opts = {}) {
      if (r < 0 || r >= ROWS) return c;
      let col = c;
      for (const ch of String(text)) {
        if (col >= COLS) break;
        if (col >= 0) {
          const cell = this.cells[r][col];
          cell.ch = fontSafe(ch);
          cell.fg = fg;
          if (opts.bg !== undefined) cell.bg = opts.bg;
          if (opts.link) cell.link = opts.link;
          if (opts.href) cell.href = opts.href;
          if (opts.action) cell.action = opts.action;
          cell.flash = !!opts.flash;
          cell.conceal = !!opts.conceal;
        }
        col++;
      }
      return col;
    }

    /** Print a run of [text, colour] segments. */
    segs(r, c, parts, opts = {}) {
      let col = c;
      for (const [text, fg, extra] of parts) col = this.print(r, col, text, fg, { ...opts, ...(extra || {}) });
      return col;
    }

    centre(r, text, fg = 'w', opts = {}) {
      const len = [...String(text)].length;
      return this.print(r, Math.max(0, Math.floor((COLS - len) / 2)), text, fg, opts);
    }

    /** Set the background of cells [c0, c1) in a row. */
    fill(r, bg, c0 = 0, c1 = COLS) {
      if (r < 0 || r >= ROWS) return;
      for (let c = Math.max(0, c0); c < Math.min(COLS, c1); c++) this.cells[r][c].bg = bg;
    }

    /** Make cells [c0,c1) a link to a page number. */
    link(r, c0, c1, page) {
      for (let c = Math.max(0, c0); c < Math.min(COLS, c1); c++) this.cells[r][c].link = page;
    }

    double(r) { this.dh[r] = true; }

    /**
     * Text that is painted onto a canvas instead of the DOM: it looks like
     * every other row but there is nothing for a scraper to read.
     */
    inkText(r, c, text, fg = 'w') {
      this.ink.push({ r, c, text: String(text), fg });
    }

    /* mosaic layer --------------------------------------------------- */

    pix(x, y, colour) {
      if (x < 0 || y < 0 || x >= PW || y >= PH) return;
      this.px[y * PW + x] = colour == null ? -1 : 'krgybmcw'.indexOf(colour);
    }

    rect(x, y, w, h, colour) {
      for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) this.pix(xx, yy, colour);
    }

    /** Fill whole character rows [r0, r1] with a mosaic colour band. */
    band(r0, r1, colour, c0 = 0, c1 = COLS) {
      this.rect(c0 * 2, r0 * 3, (c1 - c0) * 2, (r1 - r0 + 1) * 3, colour);
    }

    /**
     * Draw 5x7 mosaic lettering. With `prop`, narrow glyphs such as I
     * keep only their inked columns. Returns the x after the last glyph.
     */
    letters(x, y, text, colour, scale = 1, gap = 1, prop = false) {
      let cx = x;
      for (const ch of String(text).toUpperCase()) {
        const g = GLYPHS[ch] || GLYPHS['?'];
        const [c0, c1] = prop ? inkColumns(g) : [0, 4];
        for (let i = 0; i < 35; i++) {
          const col = i % 5;
          if (g[i] === '1') this.rect(cx + (col - c0) * scale, y + Math.floor(i / 5) * scale, scale, scale, colour);
        }
        cx += (c1 - c0 + 1) * scale + gap * scale;
      }
      return cx - gap * scale;
    }

    static lettersWidth(text, scale = 1, gap = 1, prop = false) {
      let w = 0;
      for (const ch of String(text).toUpperCase()) {
        const g = GLYPHS[ch] || GLYPHS['?'];
        const [c0, c1] = prop ? inkColumns(g) : [0, 4];
        w += (c1 - c0 + 1) * scale + gap * scale;
      }
      return Math.max(0, w - gap * scale);
    }
  }

  /* ---------- rendering -------------------------------------------- */

  let paintToken = 0;

  function runsForRow(cells) {
    const runs = [];
    let cur = null;
    for (let c = 0; c < COLS; c++) {
      const k = cells[c];
      const key = `${k.fg}|${k.bg}|${k.link}|${k.href}|${k.action}|${k.flash}|${k.conceal}`;
      if (cur && cur.key === key) cur.text += k.ch;
      else {
        cur = { key, c, text: k.ch, fg: k.fg, bg: k.bg, link: k.link, href: k.href, action: k.action, flash: k.flash, conceal: k.conceal };
        runs.push(cur);
      }
    }
    return runs.filter((r) => r.bg || r.link || r.href || r.action || r.text.trim());
  }

  function runElement(run) {
    let el;
    if (run.href) {
      el = document.createElement('a');
      el.href = run.href;
      el.target = '_blank';
      el.rel = 'noopener noreferrer';
    } else if (run.link) {
      el = document.createElement('a');
      el.href = `#${run.link}`;
      el.dataset.page = run.link;
    } else if (run.action) {
      el = document.createElement('a');
      el.href = '#';
      el.dataset.action = run.action;
    } else {
      el = document.createElement('span');
    }
    el.className = `run f-${run.fg}${run.bg ? ` b-${run.bg}` : ''}${run.flash ? ' flash' : ''}${run.conceal ? ' conceal' : ''}`;
    el.style.left = `${run.c * CW}px`;
    // backgrounds overlap the next run by a hair so no seam shows when scaled
    el.style.width = `${[...run.text].length * CW + (run.bg ? 1 : 0)}px`;
    el.textContent = run.text;
    return el;
  }

  function drawMosaicRows(ctx, S, r0, r1) {
    ctx.clearRect(0, r0 * 3, PW, (r1 - r0 + 1) * 3);
    const keys = 'krgybmcw';
    for (let y = r0 * 3; y < (r1 + 1) * 3; y++) {
      for (let x = 0; x < PW; x++) {
        const v = S.px[y * PW + x];
        if (v < 0) continue;
        ctx.fillStyle = PALETTE[keys[v]];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  /* ink: canvas text at the screen's real resolution ------------------ */

  let inkScreen = null;

  function sizeInk(ink) {
    const view = TT.view || { sx: 1, sy: 1 };
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const w = Math.max(1, Math.round(COLS * CW * view.sx * dpr));
    const h = Math.max(1, Math.round(ROWS * CH * view.sy * dpr));
    if (ink.width !== w || ink.height !== h) { ink.width = w; ink.height = h; }
    const ctx = ink.getContext('2d');
    ctx.setTransform(w / (COLS * CW), 0, 0, h / (ROWS * CH), 0, 0);
    return ctx;
  }

  function drawInkRows(ink, S, r0, r1) {
    if (!ink || !S.ink.length) return;
    const ctx = sizeInk(ink);
    ctx.font = `${CH}px Bedstead, "Courier New", monospace`;
    ctx.textBaseline = 'alphabetic';
    // match the DOM text: colour fringes and bloom when the tube effects are on
    const tube = !!document.querySelector('.crt.tubefx');
    const k = ink.width / (COLS * CW);
    for (const item of S.ink) {
      if (item.r < r0 || item.r > r1) continue;
      const colour = PALETTE[item.fg] || PALETTE.w;
      const y = item.r * CH + 16;
      [...item.text].forEach((ch, i) => {
        const x = (item.c + i) * CW;
        if (tube) {
          ctx.shadowBlur = 0;
          ctx.fillStyle = 'rgba(255, 40, 40, 0.35)';
          ctx.fillText(ch, x - 0.6, y);
          ctx.fillStyle = 'rgba(40, 140, 255, 0.35)';
          ctx.fillText(ch, x + 0.6, y);
          ctx.shadowColor = `${colour}66`;
          ctx.shadowBlur = 5 * k;
        }
        ctx.fillStyle = colour;
        ctx.fillText(ch, x, y);
      });
      ctx.shadowBlur = 0;
    }
  }

  function clearInk(ink) {
    if (!ink) return;
    const ctx = sizeInk(ink);
    ctx.clearRect(0, 0, COLS * CW, ROWS * CH);
  }

  /** Redraw the ink layer, e.g. after the screen was resized. */
  function redrawInk(ink) {
    if (!ink) return;
    clearInk(ink);
    if (inkScreen) drawInkRows(ink, inkScreen, 0, ROWS - 1);
  }

  /**
   * Paint a screen. Rows 1..24 arrive top to bottom, the way a decoder
   * fills a page as the packets come in.
   */
  function paint(S, { textLayer, canvas, ink, animate = true, onDone } = {}) {
    const token = ++paintToken;
    const ctx = canvas.getContext('2d');
    clearInk(ink);
    inkScreen = S;
    if (S.ink.length && document.fonts && !document.fonts.check(`${CH}px Bedstead`)) {
      document.fonts.load(`${CH}px Bedstead`).then(() => { if (inkScreen === S) redrawInk(ink); }, () => null);
    }
    const rows = [];
    for (let r = 1; r < ROWS; r++) {
      if (S.dh[r - 1]) { rows.push(null); continue; }
      const row = document.createElement('div');
      row.className = `row${S.dh[r] ? ' dh' : ''}`;
      row.style.top = `${r * CH}px`;
      for (const run of runsForRow(S.cells[r])) row.appendChild(runElement(run));
      rows.push(row);
    }

    const commit = (i) => {
      const r = i + 1;
      drawMosaicRows(ctx, S, r, r);
      drawInkRows(ink, S, r, r);
      const old = textLayer.querySelector(`[data-row="${r}"]`);
      if (old) old.remove();
      if (rows[i]) {
        rows[i].dataset.row = r;
        textLayer.appendChild(rows[i]);
      }
    };

    if (!animate) {
      textLayer.textContent = '';
      ctx.clearRect(0, 3, PW, PH - 3);
      for (let i = 0; i < rows.length; i++) commit(i);
      if (onDone) onDone();
      return;
    }

    let i = 0;
    const step = () => {
      if (token !== paintToken) return;
      // two rows per frame: a full page lands in ~200ms
      for (let n = 0; n < 2 && i < rows.length; n++, i++) commit(i);
      if (i < rows.length) requestAnimationFrame(step);
      else if (onDone) onDone();
    };
    requestAnimationFrame(step);
  }

  /** Re-render one row of a painted screen in place (game scoreboards). */
  function repaintRow(S, r, textLayer) {
    const old = textLayer.querySelector(`[data-row="${r}"]`);
    const row = document.createElement('div');
    row.className = `row${S.dh[r] ? ' dh' : ''}`;
    row.style.top = `${r * CH}px`;
    row.dataset.row = r;
    for (const run of runsForRow(S.cells[r])) row.appendChild(runElement(run));
    if (old) old.replaceWith(row);
    else textLayer.appendChild(row);
  }

  /** Render a single row of cells into a container (used for the header). */
  function paintRow(container, cells) {
    container.textContent = '';
    for (const run of runsForRow(cells)) container.appendChild(runElement(run));
  }

  function rowCells() {
    const row = [];
    for (let c = 0; c < COLS; c++) row.push(blankCell());
    return row;
  }

  TT.Screen = Screen;
  TT.screen = { COLS, ROWS, CW, CH, PW, PH, PALETTE, RGB, paint, paintRow, repaintRow, redrawInk, rowCells, GLYPHS };
  TT.text = { clean, stripHtml, paragraphs, wrap, clip, pad };
})();
