/*
 * Switching on: a burst of interference, the picture rolling into
 * vertical hold, a test card, and then the teletext page.
 */
(() => {
  'use strict';

  const TT = (window.TT = window.TT || {});

  const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const two = (n) => String(n).padStart(2, '0');

  /* ---------- the test card -------------------------------------------- */

  function geometry(w, h) {
    const r = h * 0.42;
    return { w, h, cx: w / 2, cy: h / 2, r, top: h / 2 - r, span: 2 * r };
  }

  // Bands inside the circle, as fractions of its height.
  const BAND = { ident: [0, 0.16], bars: [0.16, 0.38], steps: [0.38, 0.5], burst: [0.5, 0.62], clock: [0.62, 0.78], name: [0.78, 1] };

  function bandRect(g, [a, b]) {
    return { x: g.cx - g.r, y: g.top + a * g.span, w: g.r * 2, h: (b - a) * g.span };
  }

  function drawCard(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    const g = geometry(w, h);
    const cell = h / 12;
    const line = Math.max(1, Math.round(h / 300));

    ctx.fillStyle = '#6b6b6b';
    ctx.fillRect(0, 0, w, h);

    // grid, laid out from the centre
    ctx.strokeStyle = '#ececec';
    ctx.lineWidth = line;
    ctx.beginPath();
    for (let x = g.cx % cell; x < w; x += cell) { ctx.moveTo(Math.round(x) + 0.5, 0); ctx.lineTo(Math.round(x) + 0.5, h); }
    for (let y = g.cy % cell; y < h; y += cell) { ctx.moveTo(0, Math.round(y) + 0.5); ctx.lineTo(w, Math.round(y) + 0.5); }
    ctx.stroke();

    // castellated border
    const edge = cell * 0.42;
    let i = 0;
    for (let y = (g.cy % cell) - cell; y < h; y += cell, i++) {
      ctx.fillStyle = i % 2 ? '#f2f2f2' : '#000';
      ctx.fillRect(0, y, edge, cell);
      ctx.fillStyle = i % 2 ? '#000' : '#f2f2f2';
      ctx.fillRect(w - edge, y, edge, cell);
    }
    i = 0;
    for (let x = (g.cx % cell) - cell; x < w; x += cell, i++) {
      ctx.fillStyle = i % 2 ? '#000' : '#f2f2f2';
      ctx.fillRect(x, 0, cell, edge * 0.8);
      ctx.fillStyle = i % 2 ? '#f2f2f2' : '#000';
      ctx.fillRect(x, h - edge * 0.8, cell, edge * 0.8);
    }

    // convergence squares in the corners
    [['#ff0000', 1, 1], ['#00ff00', -1, 1], ['#0000ff', 1, -1], ['#ffffff', -1, -1]].forEach(([col, sx, sy]) => {
      const x = sx > 0 ? edge + cell * 0.6 : w - edge - cell * 1.6;
      const y = sy > 0 ? edge + cell * 0.4 : h - edge - cell * 1.4;
      ctx.fillStyle = col;
      ctx.fillRect(x, y, cell, cell);
    });

    // the circle and its bands
    ctx.save();
    ctx.beginPath();
    ctx.arc(g.cx, g.cy, g.r, 0, Math.PI * 2);
    ctx.clip();

    let b = bandRect(g, BAND.ident);
    ctx.fillStyle = '#000';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    text(ctx, 'ALICAN.DE', g.cx, b.y + b.h * 0.62, g.r * 0.13, '#fff');

    b = bandRect(g, BAND.bars);
    ['#ffffff', '#ffff00', '#00ffff', '#00ff00', '#ff00ff', '#ff0000', '#0000ff', '#000000'].forEach((col, k) => {
      ctx.fillStyle = col;
      ctx.fillRect(b.x + (b.w / 8) * k, b.y, b.w / 8 + 1, b.h);
    });

    b = bandRect(g, BAND.steps);
    for (let k = 0; k < 6; k++) {
      const v = Math.round((k / 5) * 255);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(b.x + (b.w / 6) * k, b.y, b.w / 6 + 1, b.h);
    }

    b = bandRect(g, BAND.burst);
    ctx.fillStyle = '#000';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    const widths = [0.06, 0.04, 0.027, 0.018, 0.012];
    widths.forEach((sw, k) => {
      const x0 = b.x + (b.w / 5) * k;
      const stripe = Math.max(1, g.r * sw);
      ctx.fillStyle = '#f2f2f2';
      for (let x = x0; x < x0 + b.w / 5; x += stripe * 2) ctx.fillRect(Math.round(x), b.y, Math.max(1, Math.round(stripe)), b.h);
    });

    b = bandRect(g, BAND.clock);
    ctx.fillStyle = '#000';
    ctx.fillRect(b.x, b.y, b.w, b.h);

    b = bandRect(g, BAND.name);
    ctx.fillStyle = '#f2f2f2';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    text(ctx, 'SIGNAL TEST', g.cx, b.y + b.h * 0.45, g.r * 0.11, '#000');

    // centre cross
    ctx.strokeStyle = '#ff0000';
    ctx.lineWidth = Math.max(2, line * 2);
    ctx.beginPath();
    ctx.moveTo(g.cx - g.r * 0.18, g.cy); ctx.lineTo(g.cx + g.r * 0.18, g.cy);
    ctx.moveTo(g.cx, g.cy - g.r * 0.1); ctx.lineTo(g.cx, g.cy + g.r * 0.1);
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = '#f2f2f2';
    ctx.lineWidth = Math.max(2, line * 2);
    ctx.beginPath();
    ctx.arc(g.cx, g.cy, g.r, 0, Math.PI * 2);
    ctx.stroke();
    return c;
  }

  function text(ctx, str, x, y, size, colour) {
    ctx.font = `${Math.round(size)}px Bedstead, "Courier New", monospace`;
    ctx.fillStyle = colour;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  function drawClock(ctx, w, h) {
    const g = geometry(w, h);
    const b = bandRect(g, BAND.clock);
    const d = new Date();
    const stamp = `${DAYS[d.getDay()]} ${two(d.getDate())} ${MONTHS[d.getMonth()]}  ${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`;
    text(ctx, stamp, g.cx, b.y + b.h / 2, g.r * 0.1, '#ffffff');
  }

  /* ---------- interference ---------------------------------------------- */

  function makeNoise(w, h) {
    const nw = 240;
    const nh = Math.max(60, Math.round((nw * h) / w));
    const c = document.createElement('canvas');
    c.width = nw; c.height = nh;
    const ctx = c.getContext('2d');
    return { c, ctx, img: ctx.createImageData(nw, nh), nw, nh, roll: Math.random() * nh };
  }

  function drawNoise(n, t) {
    const d = n.img.data;
    n.roll = (n.roll + 1.7) % n.nh;
    // a few tearing bands per frame
    const tears = [];
    for (let k = 0; k < 3; k++) {
      if (Math.random() < 0.55) tears.push([Math.random() * n.nh, 2 + Math.random() * 10, (Math.random() - 0.5) * 60]);
    }
    for (let y = 0; y < n.nh; y++) {
      let shift = 0;
      for (const [y0, hh, s] of tears) if (y >= y0 && y < y0 + hh) shift = s;
      const dy = Math.abs(((y - n.roll + n.nh) % n.nh) - n.nh * 0.15);
      const gain = dy < n.nh * 0.12 ? 0.45 : 1; // the rolling dark bar
      const lift = Math.sin(y * 0.9 + t * 0.02) * 10;
      for (let x = 0; x < n.nw; x++) {
        const i = (y * n.nw + x) * 4;
        const v = (35 + Math.random() * 175 + lift) * gain;
        d[i] = d[i + 1] = d[i + 2] = v;
        d[i + 3] = 255;
      }
      if (shift) {
        // shear the row sideways
        const row = d.slice(y * n.nw * 4, (y + 1) * n.nw * 4);
        const off = Math.round(shift) * 4;
        for (let x = 0; x < n.nw * 4; x++) d[y * n.nw * 4 + x] = row[(x - off + row.length) % row.length];
      }
    }
    n.ctx.putImageData(n.img, 0, 0);
    return n.c;
  }

  /* ---------- the sequence ----------------------------------------------- */

  /**
   * Run the switch-on sequence on a canvas. Returns { done, skip }.
   * `short` is used when the set is switched on again with the power key.
   */
  function run(canvas, { short = false, reduced = false } = {}) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(2, Math.round(canvas.clientWidth * dpr));
    const h = Math.max(2, Math.round(canvas.clientHeight * dpr));
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;

    const STATIC = reduced ? 0 : short ? 450 : 1150;
    const ROLL = reduced ? 0 : short ? 350 : 700;
    const CARD = reduced ? 1400 : short ? 900 : 2100;
    const noise = makeNoise(w, h);
    let card = null;
    const fontReady = document.fonts && document.fonts.load
      ? document.fonts.load('20px Bedstead').catch(() => null)
      : Promise.resolve();

    let finish;
    const done = new Promise((resolve) => { finish = resolve; });
    let skipped = false;
    let start = 0;
    let frame = 0;

    const step = async (now) => {
      if (skipped) return;
      if (!start) start = now;
      const e = now - start;

      if (e >= STATIC && !card) {
        await fontReady;
        card = drawCard(w, h);
      }

      if (e < STATIC) {
        ctx.drawImage(drawNoise(noise, now), 0, 0, w, h);
      } else if (e < STATIC + ROLL) {
        // vertical hold catching the picture
        const p = (e - STATIC) / ROLL;
        const off = Math.round((1 - p) * (1 - p) * h * 1.4) % h;
        ctx.drawImage(card, 0, off);
        ctx.drawImage(card, 0, off - h);
        ctx.fillStyle = '#000';
        ctx.fillRect(0, off - h * 0.04, w, h * 0.04);
        drawClock(ctx, w, h);
        ctx.globalAlpha = Math.max(0, 0.85 * (1 - p));
        ctx.drawImage(drawNoise(noise, now), 0, 0, w, h);
        ctx.globalAlpha = 1;
      } else if (e < STATIC + ROLL + CARD) {
        if (frame++ % 6 === 0 || e - STATIC - ROLL < 40) {
          ctx.drawImage(card, 0, 0);
          drawClock(ctx, w, h);
        }
      } else {
        finish();
        return;
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);

    return {
      done,
      skip() {
        if (skipped) return;
        skipped = true;
        finish();
      },
    };
  }

  TT.boot = { run };
})();
