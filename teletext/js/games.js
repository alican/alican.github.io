/*
 * Three small games drawn in teletext block mosaics: RALLY (bat and
 * ball), TELLY ZAP (fixed shooter) and BYTE RUN (maze chase).
 *
 * The play field is rows 2-22 of the screen: 80 x 63 sixels, starting
 * at sixel row 6. Row 1 is the scoreboard; rows 12-14 carry messages.
 */
(() => {
  'use strict';

  const TT = (window.TT = window.TT || {});
  const PAL = TT.screen.PALETTE;
  const KEYS = 'krgybmcw';

  const FX = 0; // field x
  const FY = 6; // field y (sixel row of text row 2)
  const FW = 80;
  const FH = 63;

  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pad5 = (n) => String(Math.max(0, Math.floor(n))).padStart(5, '0');

  const best = {
    get(id) { try { return parseInt(localStorage.getItem(`tt-hi-${id}`), 10) || 0; } catch { return 0; } },
    set(id, v) { try { if (v > best.get(id)) localStorage.setItem(`tt-hi-${id}`, String(Math.floor(v))); } catch { /* ignore */ } },
  };

  /* ---------- drawing on the mosaic canvas -------------------------- */

  function painter(ctx) {
    return {
      clear() { ctx.clearRect(FX, FY, FW, FH); },
      rect(x, y, w, h, c) {
        if (!c) return;
        ctx.fillStyle = PAL[c] || c;
        ctx.fillRect(Math.round(x), Math.round(y), w, h);
      },
      /** Rows of chars: '.' blank, '#' the given colour, a palette letter, '?' a random colour. */
      sprite(x, y, rows, colour) {
        const x0 = Math.round(x);
        const y0 = Math.round(y);
        rows.forEach((row, j) => {
          for (let i = 0; i < row.length; i++) {
            const ch = row[i];
            if (ch === '.') continue;
            const c = ch === '#' ? colour : ch === '?' ? KEYS[1 + Math.floor(Math.random() * 7)] : ch;
            if (y0 + j < FY || y0 + j >= FY + FH) continue;
            ctx.fillStyle = PAL[c];
            ctx.fillRect(x0 + i, y0 + j, 1, 1);
          }
        });
      },
    };
  }

  /* ---------- RALLY: bat and ball ------------------------------------- */

  function rally() {
    const TOP = FY + 1;
    const BOT = FY + FH - 2; // last open row
    const BAT = 9;
    const WIN = 7;
    const st = {
      py: 32, cy: 32, pv: 0, bx: 39, by: 37, vx: 0, vy: 0,
      you: 0, cpu: 0, rally: 0, longest: best.get('rally'),
      state: 'ready', timer: 0, err: 0, held: { up: false, down: false }, target: null, paused: false,
    };

    function serve(dir) {
      st.bx = 39; st.by = rand(TOP + 12, BOT - 12);
      st.vx = dir * 36; st.vy = rand(-18, 18);
      st.rally = 0;
      st.state = 'play';
    }

    function point(winner) {
      if (winner === 'you') st.you++; else st.cpu++;
      st.longest = Math.max(st.longest, st.rally);
      best.set('rally', st.longest);
      st.state = st.you >= WIN || st.cpu >= WIN ? 'over' : 'point';
      st.timer = 1;
      st.next = winner === 'you' ? 1 : -1;
    }

    return {
      key(k, down) {
        if (k === 'up' || k === 'down') { st.held[k] = down; st.target = null; return; }
        if (k !== 'fire' || !down) return;
        if (st.state === 'ready') serve(Math.random() < 0.5 ? -1 : 1);
        else if (st.state === 'over') { st.you = 0; st.cpu = 0; serve(1); }
        else if (st.state === 'play') st.paused = !st.paused;
      },
      pointer(type, x, y) {
        if (type === 'down' && (st.state === 'ready' || st.state === 'over')) this.key('fire', true);
        if (type !== 'up') st.target = y;
      },
      update(dt) {
        if (st.paused) return;
        let dy = ((st.held.down ? 1 : 0) - (st.held.up ? 1 : 0)) * 72;
        if (st.target != null) dy = clamp((st.target - (st.py + BAT / 2)) * 9, -90, 90);
        st.pv = dy;
        st.py = clamp(st.py + dy * dt, TOP, BOT - BAT + 1);

        if (st.state === 'point' || st.state === 'over') {
          st.timer -= dt;
          if (st.state === 'point' && st.timer <= 0) serve(st.next);
          return;
        }
        if (st.state !== 'play') return;

        // the set's bat: quick, but not perfect
        const aim = (st.vx > 0 ? st.by + 1 : TOP + (BOT - TOP) / 2) + st.err;
        const speed = 40 + st.you * 4;
        st.cy = clamp(st.cy + clamp(aim - (st.cy + BAT / 2), -speed * dt, speed * dt), TOP, BOT - BAT + 1);

        st.bx += st.vx * dt;
        st.by += st.vy * dt;
        if (st.by < TOP) { st.by = TOP; st.vy = Math.abs(st.vy); }
        if (st.by + 2 > BOT + 1) { st.by = BOT - 1; st.vy = -Math.abs(st.vy); }

        if (st.vx < 0 && st.bx <= 5 && st.bx >= 1 && st.by + 2 > st.py && st.by < st.py + BAT) {
          st.bx = 5;
          st.vx = Math.min(-st.vx * 1.07, 115);
          st.vy = clamp(st.vy + (st.by + 1 - (st.py + BAT / 2)) * 5 + st.pv * 0.25, -62, 62);
          st.rally++;
        }
        if (st.vx > 0 && st.bx + 2 >= 75 && st.bx + 2 <= 79 && st.by + 2 > st.cy && st.by < st.cy + BAT) {
          st.bx = 73;
          st.vx = -Math.min(st.vx * 1.07, 115);
          st.vy = clamp(st.vy + (st.by + 1 - (st.cy + BAT / 2)) * 5, -62, 62);
          st.err = rand(-6, 6);
          st.rally++;
        }
        if (st.bx < -3) point('set');
        if (st.bx > 81) point('you');
      },
      draw(g) {
        g.clear();
        g.rect(0, FY, FW, 1, 'm');
        g.rect(0, FY + FH - 1, FW, 1, 'm');
        for (let y = TOP + 1; y < BOT; y += 4) g.rect(39, y, 2, 2, 'b');
        g.rect(3, st.py, 2, BAT, 'y');
        g.rect(75, st.cy, 2, BAT, 'c');
        if (st.state === 'play') g.rect(st.bx, st.by, 2, 2, 'w');
      },
      hud() {
        return [[' RALLY ', 'y'], ['YOU ', 'w'], [String(st.you), 'y'], ['  SET ', 'w'], [String(st.cpu), 'c'],
          ['  HITS ', 'w'], [String(st.rally).padStart(2, ' '), 'g'], ['  BEST ', 'w'], [String(st.longest), 'm']];
      },
      message() {
        if (st.paused) return ['PAUSED', 'SPACE to carry on'];
        if (st.state === 'ready') return ['RALLY: first to 7', 'SPACE to serve'];
        if (st.state === 'over') return [st.you > st.cpu ? `YOU WIN ${st.you}-${st.cpu}` : `THE SET WINS ${st.cpu}-${st.you}`, 'SPACE to play again'];
        return null;
      },
    };
  }

  /* ---------- TELLY ZAP: zap the descending tellies ------------------- */

  const TELLY = ['.w..w.', '######', '#????#', '######'];
  const REMOTE = ['..r..', '.ccc.', 'ccccc', '.ccc.'];

  function tellyZap() {
    const GROUND = FY + FH - 1;
    const PY = GROUND - 4;
    const st = {
      px: 37, held: { left: false, right: false }, target: null,
      beams: [], sparks: [], booms: [], tellies: [],
      score: 0, hi: best.get('zap'), lives: 3, wave: 1, t: 0, diveIn: 2,
      state: 'ready', timer: 0, cool: 0,
    };

    function setup() {
      st.tellies = [];
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 7; col++) st.tellies.push({ row, col, alive: true, dive: null, x: 0, y: 0, colour: ['m', 'r', 'g'][row] });
      }
      st.t = 0;
      st.beams = [];
      st.sparks = [];
      st.diveIn = 2.5;
    }

    function place(tl, dt) {
      const sway = Math.sin(st.t * (0.8 + st.wave * 0.12)) * 6;
      const drop = st.t * (0.3 + st.wave * 0.07);
      const hx = 7 + sway + tl.col * 10;
      const hy = FY + 3 + drop + tl.row * 7;
      if (!tl.dive) { tl.x = hx; tl.y = hy; return; }
      const d = tl.dive;
      d.t += dt;
      tl.x = d.x0 + Math.sin(d.t * 2.6) * 12 + (st.px - d.x0) * Math.min(1, d.t * 0.35);
      tl.y = d.y0 + d.t * (26 + st.wave * 3);
      if (tl.y > GROUND + 4) tl.dive = null;
    }

    function hit() {
      st.lives--;
      st.booms.push({ x: st.px, y: PY, t: 0.6 });
      st.sparks = [];
      st.state = st.lives > 0 ? 'dead' : 'over';
      st.timer = 1.3;
      best.set('zap', st.score);
      st.hi = Math.max(st.hi, st.score);
    }

    return {
      key(k, down) {
        if (k === 'left' || k === 'right') { st.held[k] = down; st.target = null; return; }
        if (k !== 'fire' || !down) return;
        if (st.state === 'ready' || st.state === 'over') {
          if (st.state === 'over') { st.score = 0; st.lives = 3; st.wave = 1; }
          setup();
          st.state = 'play';
          return;
        }
        if (st.state === 'play' && st.beams.length < 2 && st.cool <= 0) {
          st.beams.push({ x: Math.round(st.px) + 2, y: PY - 2 });
          st.cool = 0.18;
        }
      },
      pointer(type, x) {
        if (type === 'down') this.key('fire', true);
        if (type !== 'up') st.target = x - 2;
        else st.target = null;
      },
      update(dt) {
        st.cool -= dt;
        st.booms.forEach((b) => { b.t -= dt; });
        st.booms = st.booms.filter((b) => b.t > 0);
        if (st.state === 'dead' || st.state === 'wave') {
          st.timer -= dt;
          if (st.timer <= 0) {
            if (st.state === 'wave') setup();
            st.state = 'play';
          }
          return;
        }
        if (st.state !== 'play') return;

        let dx = ((st.held.right ? 1 : 0) - (st.held.left ? 1 : 0)) * 50;
        if (st.target != null) dx = clamp((st.target - st.px) * 8, -60, 60);
        st.px = clamp(st.px + dx * dt, 0, FW - 5);

        st.t += dt;
        const alive = st.tellies.filter((t) => t.alive);
        alive.forEach((tl) => place(tl, dt));

        st.diveIn -= dt;
        if (st.diveIn <= 0 && alive.length) {
          const pick = alive[Math.floor(Math.random() * alive.length)];
          if (!pick.dive) pick.dive = { t: 0, x0: pick.x, y0: pick.y };
          st.diveIn = Math.max(0.8, 2.6 - st.wave * 0.25);
        }
        alive.forEach((t) => {
          if (Math.random() < dt * (0.05 + st.wave * 0.015)) st.sparks.push({ x: t.x + 3, y: t.y + 4, v: 24 + st.wave * 3 });
        });

        st.beams.forEach((b) => { b.y -= 90 * dt; });
        st.beams = st.beams.filter((b) => b.y > FY);
        st.sparks.forEach((s) => { s.y += s.v * dt; });
        st.sparks = st.sparks.filter((s) => s.y < GROUND);

        for (const b of st.beams) {
          for (const t of alive) {
            if (t.alive && b.x >= t.x && b.x < t.x + 6 && b.y >= t.y && b.y < t.y + 4) {
              t.alive = false;
              b.y = -99;
              st.score += (3 - t.row) * 10 + 10 + (t.dive ? 40 : 0);
              st.booms.push({ x: t.x, y: t.y, t: 0.35 });
            }
          }
        }

        const px = st.px;
        for (const s of st.sparks) {
          if (s.x >= px && s.x < px + 5 && s.y >= PY && s.y < PY + 4) { hit(); return; }
        }
        for (const t of alive) {
          if (t.alive && t.x < px + 5 && t.x + 6 > px && t.y + 4 > PY) { t.alive = false; hit(); return; }
        }
        if (alive.some((t) => !t.dive && t.y + 4 >= PY)) { st.lives = 0; hit(); return; }
        if (!st.tellies.some((t) => t.alive)) {
          st.wave++;
          st.state = 'wave';
          st.timer = 1.4;
          best.set('zap', st.score);
        }
      },
      draw(g) {
        g.clear();
        g.rect(0, GROUND, FW, 1, 'g');
        st.tellies.forEach((t) => { if (t.alive) g.sprite(t.x, t.y, TELLY, t.colour); });
        st.beams.forEach((b) => g.rect(b.x, b.y, 1, 2, 'y'));
        st.sparks.forEach((s, i) => g.rect(s.x, s.y, 1, 1, i % 2 ? 'w' : 'm'));
        st.booms.forEach((b) => {
          for (let k = 0; k < 8; k++) g.rect(b.x + rand(-1, 6), b.y + rand(-1, 4), 1, 1, KEYS[1 + Math.floor(Math.random() * 7)]);
        });
        if (st.state !== 'dead' && st.state !== 'over') g.sprite(st.px, PY, REMOTE, 'c');
      },
      hud() {
        return [[' TELLY ZAP ', 'y'], ['SCORE ', 'w'], [pad5(st.score), 'g'], [`  W${st.wave} `, 'c'],
          ['♥'.repeat(Math.max(0, st.lives)).padEnd(3, ' '), 'r'], ['  HI ', 'w'], [pad5(Math.max(st.hi, st.score)), 'm']];
      },
      message() {
        if (st.state === 'ready') return ['Zap the tellies before they land', 'SPACE to start'];
        if (st.state === 'wave') return [`WAVE ${st.wave}`, 'here they come'];
        if (st.state === 'over') return [`GAME OVER  ${st.score} POINTS`, 'SPACE to play again'];
        return null;
      },
    };
  }

  /* ---------- BYTE RUN: eat the bytes, dodge the bugs ------------------- */

  const MAZE = [
    '####################',
    '#o.......##.......o#',
    '#.##.###.##.###.##.#',
    '#..................#',
    '#.##.#.######.#.##.#',
    '#....#...##...#....#',
    '####.###.##.###.####',
    '#.......B..B.......#',
    '#.###.##.##.##.###.#',
    '#.#...#......#...#.#',
    '#.#.#.#.####.#.#.#.#',
    '#...#..........#...#',
    '###.####.##.####.###',
    '#........##........#',
    '#.##.###.##.###.##.#',
    '#o.#............#.o#',
    '##.#.#.######.#.#.##',
    '#....#...##...#....#',
    '#.######.##.######.#',
    '#........P.........#',
    '####################',
  ];
  const TW = 4; // tile width in sixels
  const TH = 3; // tile height in sixels
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const PLAYER = ['.##.', '####', '.##.'];
  const BUG = [['#..#', '.##.', '#..#'], ['.##.', '####', '#..#']];

  function byteRun() {
    const st = {
      grid: [], dots: 0, score: 0, hi: best.get('byte'), lives: 3, level: 1,
      p: { x: 9, y: 19, dir: null, want: null }, bugs: [], hold: 0,
      state: 'ready', timer: 0, pAcc: 0, bAcc: 0, frame: 0, swipe: null,
    };

    function fill() {
      st.grid = MAZE.map((r) => r.replace(/[PB]/g, '.').split(''));
      st.dots = st.grid.flat().filter((c) => c === '.' || c === 'o').length;
    }

    function reset() {
      st.p = { x: 9, y: 19, dir: null, want: st.p.want };
      st.bugs = [
        { x: 8, y: 7, home: [8, 7], dir: 'left', colour: 'r', mode: 'chase' },
        { x: 11, y: 7, home: [11, 7], dir: 'right', colour: 'm', mode: 'ahead' },
        { x: 9, y: 3, home: [9, 3], dir: 'left', colour: 'w', mode: 'shy' },
      ];
      st.hold = 0;
    }

    const open = (x, y) => y >= 0 && y < MAZE.length && x >= 0 && x < 20 && st.grid[y][x] !== '#';
    const reverse = { up: 'down', down: 'up', left: 'right', right: 'left' };

    function stepPlayer() {
      const p = st.p;
      if (p.want) {
        const [dx, dy] = DIRS[p.want];
        if (open(p.x + dx, p.y + dy)) p.dir = p.want;
      }
      if (!p.dir) return;
      const [dx, dy] = DIRS[p.dir];
      if (!open(p.x + dx, p.y + dy)) return;
      p.x += dx; p.y += dy;
      const c = st.grid[p.y][p.x];
      if (c === '.') { st.score += 10; st.dots--; st.grid[p.y][p.x] = ' '; }
      if (c === 'o') { st.score += 50; st.dots--; st.grid[p.y][p.x] = ' '; st.hold = 5; }
    }

    function stepBug(b) {
      const p = st.p;
      let tx = p.x;
      let ty = p.y;
      if (b.mode === 'ahead' && p.dir) { tx += DIRS[p.dir][0] * 4; ty += DIRS[p.dir][1] * 4; }
      if (b.mode === 'shy' && Math.hypot(b.x - p.x, b.y - p.y) < 6) [tx, ty] = [b.home[0], b.home[1] - 2];
      let options = Object.keys(DIRS).filter((d) => d !== reverse[b.dir] && open(b.x + DIRS[d][0], b.y + DIRS[d][1]));
      if (!options.length) options = [reverse[b.dir]];
      let pick;
      if (Math.random() < 0.78) {
        pick = options.reduce((bestDir, d) => {
          const dist = Math.hypot(b.x + DIRS[d][0] - tx, b.y + DIRS[d][1] - ty);
          return !bestDir || dist < bestDir[1] ? [d, dist] : bestDir;
        }, null)[0];
      } else pick = options[Math.floor(Math.random() * options.length)];
      b.dir = pick;
      b.x += DIRS[pick][0];
      b.y += DIRS[pick][1];
    }

    function collide() {
      for (const b of st.bugs) {
        if (b.x !== st.p.x || b.y !== st.p.y) continue;
        if (st.hold > 0) {
          st.score += 200;
          [b.x, b.y] = b.home;
        } else {
          st.lives--;
          best.set('byte', st.score);
          st.hi = Math.max(st.hi, st.score);
          st.state = st.lives > 0 ? 'dead' : 'over';
          st.timer = 1.4;
          return;
        }
      }
    }

    fill();
    reset();

    return {
      key(k, down) {
        if (!down) return;
        if (DIRS[k]) { st.p.want = k; return; }
        if (k !== 'fire') return;
        if (st.state === 'ready') { st.state = 'play'; return; }
        if (st.state === 'over') { st.score = 0; st.lives = 3; st.level = 1; fill(); reset(); st.state = 'play'; return; }
        if (st.state === 'play') st.state = 'paused';
        else if (st.state === 'paused') st.state = 'play';
      },
      pointer(type, x, y) {
        if (type === 'down') {
          st.swipe = [x, y];
          if (st.state === 'ready' || st.state === 'over') this.key('fire', true);
          return;
        }
        if (!st.swipe) return;
        const dx = x - st.swipe[0];
        const dy = (y - st.swipe[1]) * 1.3;
        if (Math.max(Math.abs(dx), Math.abs(dy)) > 4) {
          st.p.want = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
          st.swipe = [x, y];
        }
        if (type === 'up') st.swipe = null;
      },
      update(dt) {
        if (st.state === 'dead' || st.state === 'clear') {
          st.timer -= dt;
          if (st.timer <= 0) {
            if (st.state === 'clear') fill();
            reset();
            st.state = 'play';
          }
          return;
        }
        if (st.state !== 'play') return;
        st.hold = Math.max(0, st.hold - dt);
        st.pAcc += dt;
        st.bAcc += dt;
        const pStep = 0.115;
        const bStep = Math.max(0.1, 0.17 - st.level * 0.012);
        if (st.hold > 0) st.bAcc = 0; // frozen bugs stay put
        while (st.pAcc >= pStep) { st.pAcc -= pStep; stepPlayer(); collide(); if (st.state !== 'play') return; }
        while (st.bAcc >= bStep) {
          st.bAcc -= bStep;
          st.frame++;
          st.bugs.forEach(stepBug);
          collide();
          if (st.state !== 'play') return;
        }
        if (st.dots <= 0) {
          st.level++;
          st.state = 'clear';
          st.timer = 1.6;
          best.set('byte', st.score);
        }
      },
      draw(g) {
        g.clear();
        const blink = Math.floor(performance.now() / 250) % 2;
        for (let y = 0; y < MAZE.length; y++) {
          for (let x = 0; x < 20; x++) {
            const c = st.grid[y][x];
            const sx = FX + x * TW;
            const sy = FY + y * TH;
            if (c === '#') {
              // walls stand back one sixel from the corridors, so they read as lines
              let x0 = sx; let y0 = sy; let w = TW; let h = TH;
              if (y > 0 && st.grid[y - 1][x] !== '#') { y0 += 1; h -= 1; }
              if (y < MAZE.length - 1 && st.grid[y + 1][x] !== '#') h -= 1;
              if (x > 0 && st.grid[y][x - 1] !== '#') { x0 += 1; w -= 1; }
              if (x < 19 && st.grid[y][x + 1] !== '#') w -= 1;
              g.rect(x0, y0, w, h, 'g');
            }
            else if (c === '.') g.rect(sx + 1, sy + 1, 2, 1, 'w');
            else if (c === 'o' && blink) g.rect(sx + 1, sy, 2, 3, 'y');
          }
        }
        st.bugs.forEach((b) => {
          const frozen = st.hold > 0;
          const colour = frozen ? (st.hold < 1.5 && blink ? 'w' : 'b') : b.colour;
          g.sprite(FX + b.x * TW, FY + b.y * TH, BUG[st.frame % 2], colour);
        });
        if (st.state !== 'dead' || blink) g.sprite(FX + st.p.x * TW, FY + st.p.y * TH, PLAYER, 'c');
      },
      hud() {
        return [[' BYTE RUN ', 'y'], ['SCORE ', 'w'], [pad5(st.score), 'g'], [`  L${st.level} `, 'c'],
          ['♥'.repeat(Math.max(0, st.lives)).padEnd(3, ' '), 'r'], ['  HI ', 'w'], [pad5(Math.max(st.hi, st.score)), 'm']];
      },
      message() {
        if (st.state === 'ready') return ['Eat every byte. Dodge the bugs.', 'SPACE to start'];
        if (st.state === 'paused') return ['PAUSED', 'SPACE to carry on'];
        if (st.state === 'clear') return [`LEVEL ${st.level}`, 'the bugs are faster now'];
        if (st.state === 'over') return [`GAME OVER  ${st.score} POINTS`, 'SPACE to play again'];
        return null;
      },
    };
  }

  /* ---------- the engine ---------------------------------------------- */

  const FACTORIES = { rally, zap: tellyZap, byte: byteRun };

  /**
   * Run a game on the painted screen S. Returns a controller with
   * key(name, down), pointer(type, x, y) and stop().
   */
  function start(id, { canvas, S, textLayer }) {
    const game = FACTORIES[id]();
    const g = painter(canvas.getContext('2d'));
    let raf = 0;
    let last = 0;
    let drawn = 0;
    let lastHud = '';
    let lastMsg = '';
    let running = true;

    const writeRow = (r, parts, centre = false) => {
      for (let c = 0; c < 40; c++) Object.assign(S.cells[r][c], { ch: ' ', fg: 'w', bg: null, link: null, href: null, flash: false, conceal: false });
      if (parts) {
        const len = parts.reduce((n, [t]) => n + [...t].length, 0);
        const col = centre ? Math.max(0, Math.floor((40 - len) / 2)) : 0;
        S.segs(r, col, parts.map(([t, fg]) => [t, fg, { bg: 'k' }]));
      }
      TT.screen.repaintRow(S, r, textLayer);
    };

    const sync = () => {
      const hud = game.hud();
      const key = JSON.stringify(hud);
      if (key !== lastHud) {
        lastHud = key;
        S.fill(1, 'b');
        for (let c = 0; c < 40; c++) Object.assign(S.cells[1][c], { ch: ' ', fg: 'w', bg: 'b' });
        S.segs(1, 0, hud.map(([t, fg]) => [t, fg, { bg: 'b' }]));
        TT.screen.repaintRow(S, 1, textLayer);
      }
      const msg = game.message();
      const mkey = JSON.stringify(msg);
      if (mkey !== lastMsg) {
        lastMsg = mkey;
        writeRow(12, msg ? [[` ${msg[0]} `, 'y']] : null, true);
        writeRow(14, msg && msg[1] ? [[` ${msg[1]} `, 'c']] : null, true);
      }
    };

    const loop = (now) => {
      if (!running) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      // fixed small steps keep fast balls from tunnelling through bats
      let left = dt;
      while (left > 0) {
        const step = Math.min(left, 1 / 120);
        game.update(step);
        left -= step;
      }
      if (now - drawn >= 1000 / 30) {
        drawn = now;
        game.draw(g);
        sync();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return {
      key: (k, down) => game.key(k, down),
      pointer: (type, x, y) => game.pointer && game.pointer(type, x, y),
      stop() {
        running = false;
        cancelAnimationFrame(raf);
      },
    };
  }

  TT.games = { start, best };
})();
