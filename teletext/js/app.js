/*
 * The decoder: header, page search, subpage rotation, remote control
 * and keyboard. Pages come from TT.pages, drawing from TT.screen.
 */
(() => {
  'use strict';

  const TT = (window.TT = window.TT || {});
  const { COLS } = TT.screen;

  const $ = (sel) => document.querySelector(sel);
  const crt = $('#crt');
  const screenEl = $('#screen');
  const textLayer = $('#text');
  const canvas = $('#mosaic');
  const headerEl = $('#header');
  const statusEl = $('#status');
  const picture = $('#picture');
  const led = $('#led');

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const state = {
    current: null, // page on screen
    target: 100, // page being searched for
    entry: '100', // what the header's P-field shows
    typing: false,
    rolling: null, // interval id while searching
    rollNum: 100,
    subs: [],
    sub: 0,
    meta: {},
    hold: false,
    reveal: false,
    power: true,
    nav: 0,
  };

  let typingTimer = 0;
  let rotateTimer = 0;
  let noiseFrame = 0;
  let powerTimer = 0;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ---------- fit the 480x500 virtual screen to its box ------------ */

  const tube = $('.tube');
  const inkEl = $('#ink');

  /* ---------- tube effects: flicker, snow, hum bar, bloom, curvature ---- */

  const fx = { on: true, w: 0, h: 0, timer: 0 };
  try { fx.on = localStorage.getItem('tt-crt') !== '0'; } catch { fx.on = true; }
  // Safari draws SVG filters on HTML unreliably; it keeps the rest of the effect.
  const canBend = !/^((?!chrome|chromium|android|crios|fxios).)*safari/i.test(navigator.userAgent);
  const INSET = 0.955; // room at the edges so the curve never swallows a row
  const BEND = 0.045; // barrel strength

  /** Draw a displacement map: each pixel says where to sample from. */
  function bendMap(w, h) {
    const mw = Math.max(2, Math.round(w / 2));
    const mh = Math.max(2, Math.round(h / 2));
    const c = document.createElement('canvas');
    c.width = mw; c.height = mh;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(mw, mh);
    const norm = 1 / (1 + BEND); // edge midpoints stay put
    const scale = Math.max(w, h) * 0.2;
    for (let y = 0; y < mh; y++) {
      const v = ((y + 0.5) / mh) * 2 - 1;
      for (let x = 0; x < mw; x++) {
        const u = ((x + 0.5) / mw) * 2 - 1;
        const f = (1 + BEND * (u * u + v * v)) * norm - 1;
        const dx = u * f * (w / 2);
        const dy = v * f * (h / 2);
        const i = (y * mw + x) * 4;
        img.data[i] = Math.max(0, Math.min(255, Math.round(128 + (dx / scale) * 255)));
        img.data[i + 1] = Math.max(0, Math.min(255, Math.round(128 + (dy / scale) * 255)));
        img.data[i + 2] = 128;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return { url: c.toDataURL('image/png'), scale };
  }

  // The map reaches the filter through feImage, which loads it on its own
  // schedule. Until it has, the filter would show an unbent or shifted
  // picture, so a fresh map is only ever shown once it is in place.
  let bendKey = '';
  let bendJob = 0;
  const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));

  function prepareBend(width, height) {
    const w = Math.round(width);
    const h = Math.round(height);
    if (!canBend || !w || !h) return Promise.resolve(false);
    const key = `${w}x${h}`;
    if (key === bendKey) return Promise.resolve(true);
    const job = ++bendJob;
    const { url, scale } = bendMap(w, h);
    const probe = new Image();
    probe.src = url;
    const decoded = probe.decode ? probe.decode().catch(() => null) : Promise.resolve();
    return decoded.then(() => new Promise((resolve) => {
      if (job !== bendJob) { resolve(false); return; }
      const filter = $('#barrel');
      const map = $('#barrel-map');
      for (const [k, v] of [['x', 0], ['y', 0], ['width', w], ['height', h]]) {
        filter.setAttribute(k, v);
        map.setAttribute(k, v);
      }
      $('#barrel-shift').setAttribute('scale', scale.toFixed(1));
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        bendKey = key;
        nextFrame().then(nextFrame).then(() => resolve(true));
      };
      map.addEventListener('load', done, { once: true });
      map.setAttribute('href', url);
      setTimeout(done, 260); // not every engine reports feImage loads
    }));
  }

  // Layout size, not the transformed box: the power-on animation scales the tube.
  function fit(entries) {
    const rect = entries && entries[0] ? entries[0].contentRect : { width: tube.clientWidth, height: tube.clientHeight };
    if (!rect.width || !rect.height) return;
    const k = fx.on ? INSET : 1;
    const sx = (rect.width / 480) * k;
    const sy = (rect.height / 500) * k;
    const tx = (rect.width * (1 - k)) / 2;
    const ty = (rect.height * (1 - k)) / 2;
    screenEl.style.transform = `translate(${tx}px, ${ty}px) scale(${sx}, ${sy})`;
    TT.view = { sx, sy };
    TT.screen.redrawInk(inkEl);
    if (rect.width !== fx.w || rect.height !== fx.h) {
      fx.w = rect.width;
      fx.h = rect.height;
      clearTimeout(fx.timer);
      if (fx.on) fx.timer = setTimeout(() => prepareBend(fx.w, fx.h), 120);
    }
  }

  /**
   * Switch the tube effects. The first time the bend is needed the tube
   * stays dark for a moment while its map loads, so it never appears late.
   * With reveal = false the caller lifts the dark itself.
   */
  async function setCrt(on, save = true, reveal = true) {
    fx.on = on;
    $('[data-key="crt"]').setAttribute('aria-pressed', String(on));
    if (save) { try { localStorage.setItem('tt-crt', on ? '1' : '0'); } catch { /* private mode */ } }
    const bend = on && canBend;
    const fresh = bend && !bendKey;
    if (fresh) crt.classList.add('warming');
    crt.classList.toggle('tubefx', on);
    crt.classList.toggle('bent', bend); // applied while dark, so the map gets fetched
    fit();
    if (bend) await prepareBend(tube.clientWidth, tube.clientHeight);
    if (fresh && reveal && fx.on === on) crt.classList.remove('warming');
  }

  new ResizeObserver(fit).observe(tube);
  const warmedUp = setCrt(fx.on, false, false);

  // If Bedstead is unavailable the fallback face gets spaced onto the grid.
  function calibrateFont() {
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.font = '20px Bedstead, "Courier New", monospace';
    const w = ctx.measureText('MMMMMMMMMM').width / 10;
    screenEl.style.letterSpacing = Math.abs(w - 12) > 0.2 ? `${(12 - w).toFixed(2)}px` : '0px';
  }
  if (document.fonts && document.fonts.load) {
    document.fonts.load('20px Bedstead').then(calibrateFont, calibrateFont);
  } else {
    calibrateFont();
  }

  /* ---------- header row ------------------------------------------ */

  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const two = (n) => String(n).padStart(2, '0');

  function renderHeader() {
    const cells = TT.screen.rowCells();
    const put = (c, text, fg, opts = {}) => {
      [...text].forEach((ch, i) => {
        const cell = cells[c + i];
        if (!cell) return;
        cell.ch = ch;
        cell.fg = fg;
        if (opts.bg) cell.bg = opts.bg;
        if (opts.flash) cell.flash = true;
      });
    };
    const now = new Date();
    if (state.hold) put(0, 'HOLD', 'y', { bg: 'r' });
    else put(0, `P${(state.entry + '---').slice(0, 3)}`, state.typing ? 'g' : 'w');
    put(7, 'ALICAN.DE', 'y');
    const shown = state.rolling ? state.rollNum : (state.current || state.target);
    put(17, String(shown).padStart(3, '0').slice(0, 3), 'w');
    put(21, `${DAYS[now.getDay()]} ${two(now.getDate())} ${MONTHS[now.getMonth()]}`, 'w');
    put(32, `${two(now.getHours())}:${two(now.getMinutes())}/${two(now.getSeconds())}`, 'y');
    TT.screen.paintRow(headerEl, cells.slice(0, COLS));
  }

  function tickClock() {
    renderHeader();
    setTimeout(tickClock, 1000 - (Date.now() % 1000) + 5);
  }

  /* ---------- page search ------------------------------------------ */

  function startRolling(n) {
    stopRolling();
    const mag = Math.floor(n / 100);
    const base = mag >= 1 && mag <= 8 ? mag * 100 : 100;
    state.rollNum = base + Math.floor(Math.random() * 100);
    state.rolling = setInterval(() => {
      state.rollNum = base + ((state.rollNum - base + 1) % 100);
      renderHeader();
    }, 45);
  }

  function stopRolling() {
    clearInterval(state.rolling);
    state.rolling = null;
  }

  async function goTo(n, { push = true } = {}) {
    if (!Number.isFinite(n)) return;
    const nav = ++state.nav;
    stopGame();
    clearTimeout(typingTimer);
    clearTimeout(rotateTimer);
    state.typing = false;
    state.target = n;
    state.entry = String(n).padStart(3, '0');
    if (push) setHash(n);
    startRolling(n);
    renderHeader();

    const started = performance.now();
    const meta = TT.pages.meta(n);
    let screens = null;
    if (meta) {
      try {
        screens = await TT.pages.build(n);
      } catch (err) {
        console.error(err);
        screens = TT.pages.failure('about', 'Page ' + n, 'this decoder', n);
      }
    }
    // A missing page keeps the counter rolling for a while, as on a real set.
    const minimum = meta ? 260 + Math.random() * 240 : 2400;
    const elapsed = performance.now() - started;
    if (elapsed < minimum) await sleep(minimum - elapsed);
    if (nav !== state.nav) return;
    if (!screens || !screens.length) screens = TT.pages.notFound(n);
    stopRolling();
    show(n, screens, meta || {});
  }

  function show(n, screens, meta) {
    state.current = n;
    state.subs = screens;
    state.sub = 0;
    state.meta = meta;
    setReveal(false);
    setMix(!!meta.mix);
    paintSub(true, meta.game ? startGame : null);
    const title = screens[0].title ? `, ${screens[0].title}` : '';
    const subs = screens.length > 1 ? `, ${screens.length} subpages` : '';
    statusEl.textContent = `Page ${n}${title}${subs}`;
    document.title = `${n} ${screens[0].title || 'ALICAN.DE'} | Teletext`;
    scheduleRotate();
  }

  function paintSub(animate, onDone) {
    const S = state.subs[state.sub];
    if (!S) return;
    TT.screen.paint(S, {
      textLayer, canvas, ink: inkEl, animate: animate && !reducedMotion.matches, onDone,
    });
    renderHeader();
    labelFastext(S);
  }

  function scheduleRotate() {
    clearTimeout(rotateTimer);
    if (!state.power || state.hold || state.meta.still || state.subs.length < 2) return;
    rotateTimer = setTimeout(() => {
      state.sub = (state.sub + 1) % state.subs.length;
      paintSub(!state.meta.mix);
      scheduleRotate();
    }, state.meta.rotate || 16000);
  }

  /* ---------- controls --------------------------------------------- */

  function blink() {
    led.classList.add('on');
    clearTimeout(blink.t);
    blink.t = setTimeout(() => led.classList.remove('on'), 140);
  }

  function digit(d) {
    if (!state.typing) {
      state.typing = true;
      state.entry = '';
    }
    state.entry += d;
    clearTimeout(typingTimer);
    if (state.entry.length === 3) {
      goTo(parseInt(state.entry, 10));
      return;
    }
    renderHeader();
    typingTimer = setTimeout(() => {
      state.typing = false;
      state.entry = String(state.current || state.target);
      renderHeader();
    }, 6000);
  }

  function backspace() {
    if (!state.typing) return;
    state.entry = state.entry.slice(0, -1);
    if (!state.entry) {
      state.typing = false;
      state.entry = String(state.current || state.target);
    }
    renderHeader();
  }

  function pageStep(dir) {
    const seq = TT.pages.sequence();
    const cur = state.target || state.current || 100;
    let next;
    if (dir > 0) next = seq.find((x) => x > cur) || seq[0];
    else next = [...seq].reverse().find((x) => x < cur) || seq[seq.length - 1];
    goTo(next);
  }

  function subStep(dir) {
    if (state.subs.length < 2) return;
    state.sub = (state.sub + dir + state.subs.length) % state.subs.length;
    paintSub(false);
    scheduleRotate();
  }

  function fastext(i) {
    const S = state.subs[state.sub];
    const page = S && S.fast[i];
    if (page) goTo(page);
  }

  function toggleHold() {
    state.hold = !state.hold;
    $('[data-key="hold"]').setAttribute('aria-pressed', String(state.hold));
    renderHeader();
    scheduleRotate();
  }

  function setReveal(on) {
    state.reveal = on;
    screenEl.classList.toggle('revealed', on);
    $('[data-key="reveal"]').setAttribute('aria-pressed', String(on));
  }

  function labelFastext(S) {
    const names = ['Red', 'Green', 'Yellow', 'Blue'];
    document.querySelectorAll('.remote .fx').forEach((btn, i) => {
      const page = S.fast[i];
      const label = S.cells[24].slice(i * 10, i * 10 + 10).map((c) => c.ch).join('').trim();
      btn.disabled = !page;
      btn.setAttribute('aria-label', page ? `${names[i]}: ${label}, page ${page}` : `${names[i]}: not used on this page`);
      btn.title = page ? `${label} (${page})` : '';
    });
  }

  /* ---------- power ----------------------------------------------- */

  function setPower(on) {
    if (on === state.power) return;
    state.power = on;
    $('[data-key="power"]').setAttribute('aria-pressed', String(on));
    clearTimeout(powerTimer);
    crt.classList.remove('power-on', 'power-off', 'is-off');
    if (!on) {
      clearTimeout(rotateTimer);
      cancelAnimationFrame(noiseFrame);
      stopGame();
      if (bootRun) bootRun.skip();
      if (reducedMotion.matches) crt.classList.add('is-off');
      else {
        crt.classList.add('power-off');
        powerTimer = setTimeout(() => {
          crt.classList.remove('power-off');
          crt.classList.add('is-off');
        }, 470);
      }
      statusEl.textContent = 'Television off';
      return;
    }
    if (!reducedMotion.matches) {
      void crt.offsetWidth; // restart the animation
      crt.classList.add('power-on');
      powerTimer = setTimeout(() => crt.classList.remove('power-on'), 900);
    }
    statusEl.textContent = `Television on, page ${state.current || state.target}`;
    boot(true).then(() => {
      if (!state.power) return;
      if (state.meta.mix) setMix(true);
      if (state.meta.game) startGame();
      scheduleRotate();
    });
  }

  /* ---------- switching on: interference, test card, teletext ------ */

  const bootCanvas = $('#boot');
  let bootRun = null;

  function boot(short) {
    state.booting = true;
    crt.classList.add('booting');
    bootRun = TT.boot.run(bootCanvas, { short, reduced: reducedMotion.matches });
    return bootRun.done.then(() => {
      crt.classList.remove('booting');
      state.booting = false;
      bootRun = null;
    });
  }

  crt.addEventListener('pointerdown', () => { if (bootRun) bootRun.skip(); });

  /* ---------- games ------------------------------------------------- */

  let game = null;

  function stopGame() {
    if (!game) return;
    game.stop();
    game = null;
    crt.classList.remove('gaming');
  }

  function startGame() {
    stopGame();
    const S = state.subs[0];
    if (!state.meta.game || !state.power || state.booting || !S) return;
    game = TT.games.start(state.meta.game, { canvas, S, textLayer });
    crt.classList.add('gaming');
  }

  const GAME_KEYS = {
    ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
    w: 'up', s: 'down', a: 'left', d: 'right', ' ': 'fire', Enter: 'fire', Escape: 'exit',
  };
  const REMOTE_GAME = { subprev: 'left', subnext: 'right', pup: 'up', pdown: 'down', reveal: 'fire', hold: 'fire' };
  const gameKey = (k) => GAME_KEYS[k.length === 1 ? k.toLowerCase() : k];

  document.addEventListener('keyup', (e) => {
    if (!game) return;
    const gk = gameKey(e.key);
    if (gk && gk !== 'exit') game.key(gk, false);
  });
  window.addEventListener('blur', () => {
    if (game) ['up', 'down', 'left', 'right'].forEach((k) => game.key(k, false));
  });

  // touch and mouse on the screen steer the games
  ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach((type) => {
    screenEl.addEventListener(type, (e) => {
      if (!game) return;
      const r = screenEl.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 80;
      const y = ((e.clientY - r.top) / r.height) * 75;
      const kind = type === 'pointerdown' ? 'down' : type === 'pointermove' ? 'move' : 'up';
      if (kind === 'move' && e.pointerType !== 'mouse' && !e.buttons) return;
      game.pointer(kind, x, y);
    });
  });

  // On a set in standby, number and programme keys switch it on first.
  const WAKES = /^(\d|pup|pdown|index)$/;
  function powerGate(key) {
    if (key === 'power') { setPower(!state.power); return false; }
    if (state.power) return true;
    if (WAKES.test(key)) { setPower(true); return true; }
    return false;
  }

  const actions = {
    pup: () => pageStep(1),
    pdown: () => pageStep(-1),
    subprev: () => subStep(-1),
    subnext: () => subStep(1),
    red: () => fastext(0),
    green: () => fastext(1),
    yellow: () => fastext(2),
    blue: () => fastext(3),
    index: () => goTo(100),
    hold: toggleHold,
    reveal: () => setReveal(!state.reveal),
    crt: () => {
      setCrt(!fx.on);
      statusEl.textContent = fx.on ? 'Tube effects on' : 'Tube effects off';
    },
  };

  document.querySelector('.remote').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-key]');
    if (!btn) return;
    blink();
    const key = btn.dataset.key;
    if (bootRun && key !== 'power') { bootRun.skip(); return; }
    if (!powerGate(key)) return;
    if (game && REMOTE_GAME[key]) {
      const gk = REMOTE_GAME[key];
      game.key(gk, true);
      setTimeout(() => { if (game) game.key(gk, false); }, 160);
      return;
    }
    if (/^\d$/.test(key)) digit(key);
    else if (actions[key]) actions[key]();
  });

  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (bootRun) {
      if (k !== 'Tab') { e.preventDefault(); bootRun.skip(); }
      return;
    }
    if (game && state.power) {
      const gk = gameKey(k);
      if (gk) {
        e.preventDefault();
        if (gk === 'exit') goTo(600);
        else if (!e.repeat) game.key(gk, true);
        return;
      }
    }
    const KEYMAP = {
      arrowup: 'pup', pageup: 'pup', '+': 'pup', arrowdown: 'pdown', pagedown: 'pdown', '-': 'pdown',
      arrowright: 'subnext', arrowleft: 'subprev', r: 'red', g: 'green', y: 'yellow', b: 'blue',
      i: 'index', home: 'index', h: 'hold', x: 'reveal', '?': 'reveal', p: 'power', c: 'crt',
    };
    const name = /^\d$/.test(k) ? k : KEYMAP[k.toLowerCase()];
    if (name) {
      e.preventDefault();
      blink();
      if (!powerGate(name)) return;
    }
    let handled = true;
    if (/^\d$/.test(k)) digit(k);
    else {
      switch (k.toLowerCase()) {
        case 'arrowup': case 'pageup': case '+': pageStep(1); break;
        case 'arrowdown': case 'pagedown': case '-': pageStep(-1); break;
        case 'arrowright': subStep(1); break;
        case 'arrowleft': subStep(-1); break;
        case 'r': fastext(0); break;
        case 'g': fastext(1); break;
        case 'y': fastext(2); break;
        case 'b': fastext(3); break;
        case 'i': case 'home': goTo(100); break;
        case 'h': toggleHold(); break;
        case 'x': case '?': setReveal(!state.reveal); break;
        case 'c': actions.crt(); break;
        case 'backspace': backspace(); break;
        default: handled = false;
      }
    }
    if (handled && !name) e.preventDefault();
  });

  // page numbers on screen are links
  textLayer.addEventListener('click', (e) => {
    const act = e.target.closest('a[data-action]');
    if (act) {
      e.preventDefault();
      TT.pages.action(act.dataset.action);
      return;
    }
    const a = e.target.closest('a[data-page]');
    if (!a) return;
    e.preventDefault();
    goTo(parseInt(a.dataset.page, 10));
  });

  /* ---------- history ---------------------------------------------- */

  function setHash(n) {
    if (location.hash !== `#${n}`) history.pushState(null, '', `#${n}`);
  }

  function fromHash() {
    const n = parseInt(location.hash.slice(1), 10);
    return Number.isFinite(n) ? n : 100;
  }

  window.addEventListener('popstate', () => {
    const n = fromHash();
    if (n !== state.target) goTo(n, { push: false });
  });

  /* ---------- mix mode: teletext over a snowy picture ------------- */

  function setMix(on) {
    document.body.classList.toggle('mix', on);
    cancelAnimationFrame(noiseFrame);
    if (!on) return;
    const ctx = picture.getContext('2d');
    const { width: w, height: h } = picture;
    const img = ctx.createImageData(w, h);
    let last = 0;
    const draw = (t) => {
      if (t - last > 70) {
        last = t;
        const d = img.data;
        for (let i = 0; i < d.length; i += 4) {
          const v = Math.random() * 200;
          d[i] = d[i + 1] = d[i + 2] = v;
          d[i + 3] = 255;
        }
        ctx.putImageData(img, 0, 0);
      }
      if (!reducedMotion.matches) noiseFrame = requestAnimationFrame(draw);
    };
    noiseFrame = requestAnimationFrame(draw);
  }

  /* ---------- start ------------------------------------------------ */

  const first = fromHash();
  history.replaceState(null, '', `#${first}`);
  tickClock();
  TT.pages.build(first).catch(() => null); // warm the caches while the set warms up
  crt.classList.add('warming');
  Promise.race([warmedUp, sleep(800)]).then(() => {
    if (!reducedMotion.matches) {
      crt.classList.add('power-on');
      setTimeout(() => crt.classList.remove('power-on'), 900);
    }
    const booted = boot(false);
    crt.classList.remove('warming'); // same frame as the switch-on, so nothing flashes
    booted.then(() => goTo(first, { push: false }));
  });
})();
