/*
 * The page catalogue. Every page builder returns an array of screens
 * (subpages). Pages draw only rows 1..24; the header is the app's.
 */
(() => {
  'use strict';

  const TT = (window.TT = window.TT || {});
  const { Screen } = TT;
  const { wrap, clip, pad, clean, stripHtml, paragraphs } = TT.text;
  const D = TT.data;

  const TOP = 5; // first content row
  const BOTTOM = 20; // last content row
  const PER = BOTTOM - TOP + 1;

  /* ---------- formatting helpers ---------------------------------- */

  const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MONTH_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August',
    'September', 'October', 'November', 'December'];

  const hhmm = (d = new Date()) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const group = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  function ago(ms) {
    const m = Math.max(1, Math.round((Date.now() - ms) / 60000));
    if (m < 60) return `${m} min ago`;
    const h = Math.round(m / 60);
    if (h < 48) return `${h} hour${h === 1 ? '' : 's'} ago`;
    return `${Math.round(h / 24)} days ago`;
  }

  function money(v) {
    if (v == null || Number.isNaN(v)) return '-';
    if (v >= 1000) return group(v);
    if (v >= 100) return v.toFixed(1);
    if (v >= 1) return v.toFixed(2);
    return v.toFixed(4);
  }

  function tempColour(t) {
    if (t == null) return 'w';
    if (t <= 0) return 'c';
    if (t < 10) return 'w';
    if (t < 20) return 'y';
    if (t < 28) return 'g';
    return 'r';
  }

  const WX = {
    0: ['Sunny', 'y'], 1: ['Bright', 'y'], 2: ['Sunny spells', 'y'], 3: ['Cloudy', 'w'],
    45: ['Fog', 'm'], 48: ['Icy fog', 'm'],
    51: ['Drizzle', 'c'], 53: ['Drizzle', 'c'], 55: ['Drizzle', 'c'], 56: ['Icy drizzle', 'c'], 57: ['Icy drizzle', 'c'],
    61: ['Light rain', 'c'], 63: ['Rain', 'c'], 65: ['Heavy rain', 'c'], 66: ['Icy rain', 'c'], 67: ['Icy rain', 'c'],
    71: ['Light snow', 'w'], 73: ['Snow', 'w'], 75: ['Heavy snow', 'w'], 77: ['Snow grains', 'w'],
    80: ['Showers', 'c'], 81: ['Showers', 'c'], 82: ['Downpours', 'c'], 85: ['Snow showers', 'w'], 86: ['Snow showers', 'w'],
    95: ['Thunder', 'r'], 96: ['Thunder, hail', 'r'], 99: ['Thunder, hail', 'r'],
  };
  const WX_SHORT = {
    0: 'Sunny', 1: 'Bright', 2: 'Sun+cloud', 3: 'Cloudy', 45: 'Fog', 48: 'Icy fog',
    51: 'Drizzle', 53: 'Drizzle', 55: 'Drizzle', 56: 'Drizzle', 57: 'Drizzle',
    61: 'Lt rain', 63: 'Rain', 65: 'Hvy rain', 66: 'Icy rain', 67: 'Icy rain',
    71: 'Lt snow', 73: 'Snow', 75: 'Hvy snow', 77: 'Snow', 80: 'Showers', 81: 'Showers', 82: 'Showers',
    85: 'Snow shw', 86: 'Snow shw', 95: 'Thunder', 96: 'Thunder', 99: 'Thunder',
  };

  function weather(code, isDay = 1) {
    const [word, fg] = WX[code] || ['Unknown', 'w'];
    if (!isDay && (code === 0 || code === 1)) return ['Clear', 'w'];
    if (!isDay && code === 2) return ['Some cloud', 'w'];
    return [word, fg];
  }

  /* ---------- page chrome ----------------------------------------- */

  const SECTIONS = {
    news: { word: 'NEWS', band: 'r', ink: 'w', label: 'y', heading: 'r' },
    markets: { word: 'MARKETS', band: 'g', ink: 'b', label: 'b', heading: 'g' },
    wiki: { word: 'WIKIPEDIA', band: 'w', ink: 'b', label: 'b', heading: 'w' },
    weather: { word: 'WEATHER', band: 'c', ink: 'b', label: 'b', heading: 'c' },
    fun: { word: 'FUN', band: 'm', ink: 'y', label: 'w', heading: 'm' },
    about: { word: 'ABOUT', band: 'b', ink: 'w', label: 'y', heading: 'y' },
    test: { word: 'TEST', band: 'w', ink: 'r', label: 'b', heading: 'w' },
    games: { word: 'GAMES', band: 'y', ink: 'b', label: 'b', heading: 'y' },
    imprint: { word: 'IMPRESSUM', band: 'b', ink: 'w', label: 'y', heading: 'w' },
  };

  /** Rows 1-3: a colour band with mosaic lettering and a label on the right. */
  function banner(S, key, line1 = '', line2 = '') {
    const s = SECTIONS[key];
    S.band(1, 3, s.band);
    const end = S.letters(2, 4, s.word, s.ink);
    const col = Math.max(Math.ceil(end / 2) + 1, 23);
    const width = 40 - col - 1;
    if (line1) S.print(2, col, pad(clip(line1, width), width, 'right'), s.label);
    if (line2) S.print(3, col, pad(clip(line2, width), width, 'right'), s.label);
    S.section = key;
  }

  function subpageMark(S, i, n) {
    if (n < 2) return;
    const s = SECTIONS[S.section] || SECTIONS.about;
    const mark = `${i + 1}/${n}`;
    S.print(1, 39 - mark.length, mark, s.label);
  }

  /** Row 22: a blue information band. Parts are [text, colour, opts]. */
  function footer(S, parts) {
    S.fill(22, 'b');
    S.segs(22, 1, parts.map(([t, fg, o]) => [t, fg, { ...(o || {}), bg: 'b' }]));
  }

  /** Blue dot leaders between a label and its page number. */
  function leader(S, r, from, to) {
    if (to - from >= 2) S.print(r, from, '.'.repeat(to - from), 'b');
  }

  /** Row 24: Fastext. Four [label, page] pairs in red, green, yellow, cyan. */
  const FAST = ['r', 'g', 'y', 'c'];
  function fastext(S, items) {
    items.forEach((it, i) => {
      if (!it) return;
      const [label, page] = it;
      const text = clip(label, 9);
      S.print(24, i * 10, text, FAST[i], { link: page });
      S.fast[i] = page;
    });
  }

  /* ---------- layout: blocks into subpages ------------------------ */

  // A line is { col, parts: [[text, fg, opts]] }; a block is an array of lines.
  const line = (parts, col = 1) => ({ col, parts });

  function paraBlock(text, fg = 'w', width = 38, col = 1) {
    return wrap(text, width).map((t) => line([[t, fg]], col));
  }

  function pack(blocks, per = PER) {
    const pages = [[]];
    for (const block of blocks) {
      if (!block || !block.length) continue;
      let page = pages[pages.length - 1];
      const gap = page.length ? 1 : 0;
      const room = per - page.length - gap;
      // Short blocks stay whole; long ones flow on when there is real room left.
      const breakHere = page.length && block.length > room && (block.length <= per / 2 || room < 3);
      if (breakHere) {
        page = [];
        pages.push(page);
      }
      if (page.length) page.push(null);
      for (const l of block) {
        if (page.length >= per) { page = []; pages.push(page); }
        page.push(l);
      }
    }
    return pages.filter((p) => p.length);
  }

  /** Turn blocks into subpage screens. `chrome(S, i, n)` draws the frame. */
  function compose(blocks, chrome, { top = TOP, bottom = BOTTOM, max = 8, marks = true } = {}) {
    const pages = pack(blocks, bottom - top + 1).slice(0, max);
    if (!pages.length) pages.push([]);
    return pages.map((lines, i) => {
      const S = new Screen();
      chrome(S, i, pages.length);
      lines.forEach((l, j) => { if (l) S.segs(top + j, l.col, l.parts); });
      if (marks) subpageMark(S, i, pages.length);
      return S;
    });
  }

  /* ---------- failure and not-found screens ----------------------- */

  function failure(section, title, source, page) {
    const S = new Screen();
    banner(S, section, title, 'OFF AIR');
    S.print(6, 1, 'SERVICE INTERRUPTED', 'r', { flash: true });
    S.segs(8, 1, [['This page could not be fetched from', 'w']]);
    S.print(9, 1, source, 'c');
    S.print(11, 1, 'The source may be busy. Try again in a', 'w');
    S.print(12, 1, 'minute, or pick another page.', 'w');
    S.segs(15, 1, [['Try again ', 'w'], [String(page), 'y', { link: page }]]);
    S.segs(16, 1, [['Main index ', 'w'], ['100', 'y', { link: 100 }]]);
    fastext(S, [['Retry', page], ['News', 101], ['Wiki', 300], ['Index', 100]]);
    return [S];
  }

  function notFound(n) {
    const S = new Screen();
    const digits = String(n);
    const w = Screen.lettersWidth(digits, 3, 1);
    S.centre(4, 'PAGE', 'w');
    S.letters(Math.floor((80 - w) / 2), 17, digits, 'r', 3, 1);
    S.centre(14, 'is not being transmitted.', 'w');
    S.centre(17, 'Pages run from 100 to 899.', 'c');
    S.segs(19, 11, [['Main index is on ', 'w'], ['100', 'y', { link: 100 }]]);
    fastext(S, [['News', 101], ['Wiki', 300], ['Weather', 401], ['Index', 100]]);
    return [S];
  }

  /* ---------- 100: index ------------------------------------------ */

  const INDEX_LEFT = [
    ['HACKER NEWS', 101, 'news'], ['Top stories', 101], ['More stories', 102], ['Ask HN', 103], ['Show HN', 104],
    ['MARKETS', 200, 'markets'], ['Currencies', 201], ['Crypto', 202],
    ['FUN', 500, 'fun'], ['Useless fact', 501], ['Joke', 502],
    ['GAMES', 600, 'games'], ['Rally, Zap, Run', 600],
  ];
  const INDEX_RIGHT = [
    ['WIKIPEDIA', 300, 'wiki'], ["Today's article", 301], ['Did you know', 302], ['In the news', 303],
    ['On this day', 304], ['Most read', 305], ['Picture of day', 306], ['Random article', 307],
    ['WEATHER', 400, 'weather'], ['Germany map', 401], ['Europe', 402], ['Forecast', 403],
  ];

  // Section headings sit on a band in the section's colour.
  function indexColumn(S, list, col) {
    list.forEach((item, i) => {
      if (!item) return;
      const [label, page, section] = item;
      const r = 9 + i;
      if (section) {
        const s = SECTIONS[section];
        S.fill(r, s.band, col - 1, col + 19);
        S.print(r, col, pad(label, 15), s.ink, { link: page });
        S.print(r, col + 15, ` ${page}`, s.ink, { link: page });
        return;
      }
      S.print(r, col, label, 'w', { link: page });
      leader(S, r, col + label.length + 1, col + 15);
      S.print(r, col + 16, String(page), 'y', { link: page });
      S.link(r, col, col + 19, page);
    });
  }

  async function pageIndex() {
    const S = new Screen();
    S.band(1, 6, 'b');
    const word = 'ALICAN';
    const w = Screen.lettersWidth(word, 2, 2, true);
    const x = Math.floor((80 - w) / 2);
    S.letters(x + 1, 6, word, 'r', 2, 2, true); // drop shadow
    S.letters(x, 5, word, 'y', 2, 2, true);
    S.centre(7, 'Teletext from the live web. Type a page.', 'c');
    indexColumn(S, INDEX_LEFT, 1);
    indexColumn(S, INDEX_RIGHT, 21);

    let top = null;
    try {
      top = await Promise.race([D.hnFront(), new Promise((r) => setTimeout(() => r(null), 2500))]);
    } catch { top = null; }
    S.fill(22, 'r');
    const story = top && top[0];
    const target = story ? 110 : 101;
    S.print(22, 1, 'TOP', 'y', { flash: true });
    S.print(22, 5, story ? clip(story.title, 30) : 'Headlines from Hacker News', 'w');
    S.print(22, 36, String(target), 'y');
    S.link(22, 0, 40, target);
    S.segs(23, 26, [['Impressum ', 'w'], ['899', 'y']], { link: 899 });
    fastext(S, [['News', 101], ['Wiki', 300], ['Weather', 400], ['Games', 600]]);
    S.title = 'Index';
    return [S];
  }

  /* ---------- 1xx: Hacker News ------------------------------------ */

  const HN_LISTS = {
    101: { src: 'front', from: 0, to: 15, base: 110, label: 'Top stories' },
    102: { src: 'front', from: 15, to: 30, base: 110, label: 'More stories' },
    103: { src: 'ask_hn', from: 0, to: 10, base: 140, label: 'Ask HN' },
    104: { src: 'show_hn', from: 0, to: 10, base: 150, label: 'Show HN' },
  };

  const hnSource = (src) => (src === 'front' ? D.hnFront() : D.hnTag(src));

  async function hnList(num) {
    const cfg = HN_LISTS[num];
    let stories;
    try { stories = await hnSource(cfg.src); } catch { return failure('news', cfg.label, 'hn.algolia.com', num); }
    const S = new Screen();
    banner(S, 'news', 'Hacker News', cfg.label);
    const slice = stories.slice(cfg.from, cfg.to);
    const spacing = slice.length <= 8 ? 1 : 0;
    slice.forEach((st, i) => {
      const page = cfg.base + cfg.from + i;
      const r = TOP + i * (spacing + 1);
      const title = clip(st.title, 33);
      S.print(r, 1, title, i % 2 ? 'c' : 'w');
      leader(S, r, 2 + [...title].length, 35);
      S.print(r, 36, String(page), 'y');
      S.link(r, 0, 40, page);
      if (spacing) S.print(r + 1, 1, `${st.points} points  ${st.comments} comments`, 'g', { link: page });
    });
    if (!slice.length) S.print(TOP, 1, 'No stories right now.', 'w');
    footer(S, [['Hacker News', 'y'], [` via Algolia, updated ${hhmm()}`, 'w']]);
    const fast = {
      101: [['More', 102], ['Ask HN', 103], ['Show HN', 104], ['Index', 100]],
      102: [['Top', 101], ['Ask HN', 103], ['Show HN', 104], ['Index', 100]],
      103: [['Top', 101], ['More', 102], ['Show HN', 104], ['Index', 100]],
      104: [['Top', 101], ['Ask HN', 103], ['More', 102], ['Index', 100]],
    };
    fastext(S, fast[num]);
    S.title = `Hacker News, ${cfg.label}`;
    return [S];
  }

  function hnDetailRange(num) {
    if (num >= 110 && num <= 139) return { src: 'front', i: num - 110, list: num < 125 ? 101 : 102, lo: 110, hi: 139 };
    if (num >= 140 && num <= 149) return { src: 'ask_hn', i: num - 140, list: 103, lo: 140, hi: 149 };
    if (num >= 150 && num <= 159) return { src: 'show_hn', i: num - 150, list: 104, lo: 150, hi: 159 };
    return null;
  }

  async function hnDetail(num) {
    const cfg = hnDetailRange(num);
    let stories;
    try { stories = await hnSource(cfg.src); } catch { return failure('news', 'Hacker News', 'hn.algolia.com', num); }
    const st = stories[cfg.i];
    const label = HN_LISTS[cfg.list].label;
    if (!st) {
      const S = new Screen();
      banner(S, 'news', 'Hacker News', label);
      S.print(TOP + 1, 1, 'No story on this page right now.', 'w');
      S.segs(TOP + 3, 1, [['Headlines are on ', 'w'], [String(cfg.list), 'y', { link: cfg.list }]]);
      fastext(S, [null, null, ['Headlines', cfg.list], ['Index', 100]]);
      return [S];
    }

    let comment = null;
    if (!st.text) {
      try { comment = await Promise.race([D.hnTopComment(st.id), new Promise((r) => setTimeout(() => r(null), 3500))]); } catch { comment = null; }
    }

    const blocks = [];
    blocks.push([
      ...wrap(st.title, 38).map((t) => line([[t, 'y']])),
      line([[`${st.points} points`, 'g'], ['  ', 'w'], [`${st.comments} comments`, 'g']]),
      line([[`by ${st.by}, ${ago(st.time)}`, 'c']]),
      ...(st.host ? [line([[clip(st.host, 38), 'w']])] : []),
    ]);
    if (st.text) {
      paragraphs(stripHtml(st.text)).forEach((p) => blocks.push(paraBlock(p, 'w')));
    } else if (comment) {
      const paras = paragraphs(stripHtml(comment.text));
      blocks.push([line([['TOP COMMENT', 'm'], [` from ${clip(comment.by, 24)}`, 'm']]), ...paraBlock(paras[0] || '', 'w')]);
      paras.slice(1).forEach((p) => blocks.push(paraBlock(p, 'w')));
    }

    const prev = num > cfg.lo ? num - 1 : null;
    const next = num < cfg.hi ? num + 1 : null;
    return compose(blocks, (S) => {
      banner(S, 'news', 'Hacker News', `Story ${cfg.i + 1}`);
      S.fill(22, 'b');
      S.print(22, 1, 'Read online', 'y', { bg: 'b', href: st.url });
      S.print(22, 13, clip(st.host || 'news.ycombinator.com', 14), 'w', { bg: 'b', href: st.url });
      S.print(22, 29, 'Discussion', 'c', { bg: 'b', href: `https://news.ycombinator.com/item?id=${st.id}` });
      fastext(S, [prev ? ['Previous', prev] : null, next ? ['Next', next] : null, ['Headlines', cfg.list], ['Index', 100]]);
      S.title = clean(st.title);
    }, { max: 6 });
  }

  /* ---------- 2xx: markets ---------------------------------------- */

  const FX_NAMES = {
    USD: 'US dollar', GBP: 'Pound sterling', CHF: 'Swiss franc', JPY: 'Japanese yen', CNY: 'Chinese yuan',
    TRY: 'Turkish lira', PLN: 'Polish zloty', CZK: 'Czech koruna', SEK: 'Swedish krona', NOK: 'Norwegian krone',
    DKK: 'Danish krone', HUF: 'Forint', CAD: 'Canadian dollar', AUD: 'Aussie dollar', INR: 'Indian rupee',
  };

  function change(now, before) {
    if (before == null || !now) return ['', 'w'];
    const pct = ((now - before) / before) * 100;
    if (Math.abs(pct) < 0.005) return ['=  0.00%', 'w'];
    return [`${pct > 0 ? '▲' : '▼'}${pad(Math.abs(pct).toFixed(2), 6, 'right')}%`, pct > 0 ? 'g' : 'r'];
  }

  async function pageMarkets() {
    const [fx, coins] = await Promise.allSettled([D.fx(), D.crypto()]);
    const S = new Screen();
    banner(S, 'markets', 'Markets', hhmm());
    let r = TOP;
    const big = (label, value, ch) => {
      S.double(r);
      S.print(r, 1, label, 'c');
      S.print(r, 16, pad(value, 12, 'right'), 'w');
      if (ch) S.print(r, 30, ch[0], ch[1]);
      r += 3;
    };
    if (fx.status === 'fulfilled') {
      const usd = fx.value.rows.find((x) => x.code === 'USD');
      const gbp = fx.value.rows.find((x) => x.code === 'GBP');
      big('EUR/USD', usd.rate.toFixed(4), change(usd.rate, usd.prev));
      big('EUR/GBP', gbp.rate.toFixed(4), change(gbp.rate, gbp.prev));
    }
    if (coins.status === 'fulfilled') {
      for (const c of coins.value.slice(0, 2)) {
        big(c.name.toUpperCase(), `€${group(c.eur)}`, change(c.eur, c.eur / (1 + c.change / 100)));
      }
    }
    if (r === TOP) S.print(TOP, 1, 'Markets are not reachable right now.', 'w');
    S.segs(18, 1, [['Currencies ', 'w'], ['201', 'y', { link: 201 }], ['     Crypto ', 'w'], ['202', 'y', { link: 202 }]]);
    footer(S, [['ECB', 'y'], [' reference rates, ', 'w'], ['CoinGecko', 'y'], [' prices', 'w']]);
    fastext(S, [['Currency', 201], ['Crypto', 202], ['News', 101], ['Index', 100]]);
    S.title = 'Markets';
    return [S];
  }

  async function pageFx() {
    let data;
    try { data = await D.fx(); } catch { return failure('markets', 'Currencies', 'api.frankfurter.dev (ECB)', 201); }
    const S = new Screen();
    banner(S, 'markets', 'Currencies', '1 EUR buys');
    S.segs(TOP, 1, [['CURRENCY', 'c'], [pad('RATE', 21, 'right'), 'c'], [pad('DAY', 9, 'right'), 'c']]);
    data.rows.forEach((x, i) => {
      const r = TOP + 1 + i;
      S.print(r, 1, x.code, 'y');
      S.print(r, 5, FX_NAMES[x.code] || '', i % 2 ? 'c' : 'w');
      S.print(r, 21, pad(x.rate >= 100 ? x.rate.toFixed(2) : x.rate.toFixed(4), 9, 'right'), 'w');
      const [txt, fg] = change(x.rate, x.prev);
      S.print(r, 31, pad(txt, 8, 'right'), fg);
    });
    const d = new Date(data.date);
    footer(S, [['ECB', 'y'], [` reference rates, ${d.getDate()} ${MONTH[d.getMonth()]} ${d.getFullYear()}`, 'w']]);
    fastext(S, [['Crypto', 202], ['Markets', 200], ['News', 101], ['Index', 100]]);
    S.title = 'Currencies';
    return [S];
  }

  async function pageCrypto() {
    let coins;
    try { coins = await D.crypto(); } catch { return failure('markets', 'Crypto', 'api.coingecko.com', 202); }
    const S = new Screen();
    banner(S, 'markets', 'Crypto', 'in euro');
    S.segs(TOP, 1, [['COIN', 'c'], [pad('PRICE', 25, 'right'), 'c'], [pad('24H', 9, 'right'), 'c']]);
    coins.forEach((c, i) => {
      const r = TOP + 2 + i * 1;
      S.print(r, 1, pad(c.sym, 5), 'y');
      S.print(r, 6, c.name, i % 2 ? 'c' : 'w');
      S.print(r, 18, pad(`€${money(c.eur)}`, 12, 'right'), 'w');
      const sign = c.change >= 0 ? '▲' : '▼';
      S.print(r, 31, pad(`${sign}${Math.abs(c.change).toFixed(2)}%`, 8, 'right'), c.change >= 0 ? 'g' : 'r');
    });
    footer(S, [['CoinGecko', 'y'], [`, updated ${hhmm()}. Not advice.`, 'w']]);
    fastext(S, [['Currency', 201], ['Markets', 200], ['News', 101], ['Index', 100]]);
    S.title = 'Crypto prices';
    return [S];
  }

  /* ---------- 3xx: Wikipedia -------------------------------------- */

  const WIKI_FOOT = [['Wikipedia', 'y'], [', CC BY-SA 4.0', 'w']];

  function wikiFooter(S, url) {
    S.fill(22, 'b');
    S.print(22, 1, 'Wikipedia', 'y', { bg: 'b' });
    S.print(22, 10, ', CC BY-SA', 'w', { bg: 'b' });
    if (url) S.print(22, 28, 'Read online', 'c', { bg: 'b', href: url });
  }

  async function wikiIndex() {
    let feed = null;
    try { feed = await D.wikiFeed(); } catch { feed = null; }
    const S = new Screen();
    const d = new Date();
    banner(S, 'wiki', 'Index', `${d.getDate()} ${MONTH[d.getMonth()]}`);
    const rows = [
      [301, "Today's featured article", feed && feed.tfa && feed.tfa.normalizedtitle],
      [302, 'Did you know...', feed && feed.dyk && feed.dyk[0] && feed.dyk[0].text.replace(/^\.\.\.\s*/, '...')],
      [303, 'In the news', feed && feed.news && feed.news[0] && stripHtml(feed.news[0].story)],
      [304, `On this day: ${d.getDate()} ${MONTH_LONG[d.getMonth()]}`, null],
      [305, 'Most read yesterday', feed && feed.mostread && feed.mostread.articles[0] && feed.mostread.articles[0].normalizedtitle],
      [306, 'Picture of the day', null],
      [307, 'Random article', null],
    ];
    let r = TOP;
    for (const [page, label, teaser] of rows) {
      S.print(r, 1, String(page), 'y', { link: page });
      S.print(r, 5, label, 'w', { link: page });
      r++;
      if (teaser) { S.print(r, 5, clip(teaser, 34), 'c', { link: page }); r++; }
      r++;
      if (r > 21) break;
    }
    if (!feed) S.print(21, 1, 'Live feed unavailable, try again soon.', 'r');
    wikiFooter(S, null);
    fastext(S, [['Article', 301], ['History', 304], ['Random', 307], ['Index', 100]]);
    S.title = 'Wikipedia';
    return [S];
  }

  function articleBlocks(sum) {
    const blocks = [];
    const title = clean(sum.normalizedtitle || sum.title || '').replace(/_/g, ' ');
    const head = [];
    if ([...title].length <= 38) head.push({ col: 1, parts: [[title, 'y']], dh: true });
    else wrap(title, 38).forEach((t) => head.push(line([[t, 'y']])));
    if (sum.description) wrap(sum.description, 38).forEach((t) => head.push(line([[t, 'c']])));
    blocks.push(head);
    paragraphs((sum.extract || '').replace(/\n/g, '\n\n')).forEach((p) => blocks.push(paraBlock(p, 'w')));
    return blocks;
  }

  // Double-height lines occupy two rows; expand them before packing.
  function expandDouble(blocks) {
    return blocks.map((b) => b.flatMap((l) => (l && l.dh ? [l, { spacer: true }] : [l])));
  }

  function composeArticle(blocks, chrome) {
    const pages = pack(expandDouble(blocks), PER).slice(0, 8);
    return pages.map((lines, i) => {
      const S = new Screen();
      chrome(S, i, pages.length);
      lines.forEach((l, j) => {
        if (!l || l.spacer) return;
        if (l.dh) S.double(TOP + j);
        S.segs(TOP + j, l.col, l.parts);
      });
      subpageMark(S, i, pages.length);
      return S;
    });
  }

  async function wikiArticle() {
    let feed;
    try { feed = await D.wikiFeed(); } catch { return failure('wiki', 'Featured', 'api.wikimedia.org', 301); }
    const tfa = feed.tfa;
    if (!tfa) return failure('wiki', 'Featured', 'api.wikimedia.org', 301);
    const url = tfa.content_urls && tfa.content_urls.desktop.page;
    return composeArticle(articleBlocks(tfa), (S) => {
      banner(S, 'wiki', 'Featured', 'article');
      wikiFooter(S, url);
      fastext(S, [['Trivia', 302], ['History', 304], ['Random', 307], ['Wikipedia', 300]]);
      S.title = `Featured article: ${clean(tfa.normalizedtitle)}`;
    });
  }

  async function wikiDyk() {
    let feed;
    try { feed = await D.wikiFeed(); } catch { return failure('wiki', 'Did you know', 'api.wikimedia.org', 302); }
    const facts = (feed.dyk || []).map((f) => f.text);
    if (!facts.length) return failure('wiki', 'Did you know', 'api.wikimedia.org', 302);
    const blocks = facts.map((t, i) => paraBlock(t, i % 2 ? 'c' : 'w'));
    return compose(blocks, (S) => {
      banner(S, 'wiki', 'Did you', 'know?');
      wikiFooter(S, 'https://en.wikipedia.org/wiki/Main_Page');
      fastext(S, [['World', 303], ['History', 304], ['Article', 301], ['Wikipedia', 300]]);
      S.title = 'Did you know';
    });
  }

  async function wikiNews() {
    let feed;
    try { feed = await D.wikiFeed(); } catch { return failure('wiki', 'In the news', 'api.wikimedia.org', 303); }
    const items = (feed.news || []).map((n) => stripHtml(n.story).replace(/^\s*<!--.*?-->\s*/, ''));
    if (!items.length) return failure('wiki', 'In the news', 'api.wikimedia.org', 303);
    const blocks = items.map((t, i) => paraBlock(t, i % 2 ? 'c' : 'w'));
    return compose(blocks, (S) => {
      banner(S, 'wiki', 'In the', 'news');
      wikiFooter(S, 'https://en.wikipedia.org/wiki/Portal:Current_events');
      fastext(S, [['Trivia', 302], ['Popular', 305], ['HN', 101], ['Wikipedia', 300]]);
      S.title = 'In the news';
    });
  }

  async function wikiOnThisDay() {
    let feed;
    try { feed = await D.wikiFeed(); } catch { return failure('wiki', 'On this day', 'api.wikimedia.org', 304); }
    const events = (feed.onthisday || []).slice().sort((a, b) => b.year - a.year);
    if (!events.length) return failure('wiki', 'On this day', 'api.wikimedia.org', 304);
    const d = new Date();
    const blocks = events.map((e) => {
      const lines = wrap(e.text, 33);
      return lines.map((t, i) => ({ col: 1, parts: i === 0 ? [[pad(String(e.year), 4, 'right'), 'y'], [' ', 'w'], [t, 'w']] : [['     ', 'w'], [t, 'w']] }));
    });
    return compose(blocks, (S) => {
      banner(S, 'wiki', 'On this', `day, ${d.getDate()} ${MONTH[d.getMonth()]}`);
      wikiFooter(S, `https://en.wikipedia.org/wiki/${MONTH_LONG[d.getMonth()]}_${d.getDate()}`);
      fastext(S, [['Trivia', 302], ['Article', 301], ['Random', 307], ['Wikipedia', 300]]);
      S.title = 'On this day';
    });
  }

  async function wikiMostRead() {
    let feed;
    try { feed = await D.wikiFeed(); } catch { return failure('wiki', 'Most read', 'api.wikimedia.org', 305); }
    const arts = ((feed.mostread && feed.mostread.articles) || []).filter((a) => !a.namespace || a.namespace.id === 0).slice(0, 15);
    if (!arts.length) return failure('wiki', 'Most read', 'api.wikimedia.org', 305);
    const S = new Screen();
    banner(S, 'wiki', 'Most read', 'yesterday');
    S.segs(TOP, 1, [['#', 'c'], ['  ARTICLE', 'c']]);
    S.print(TOP, 34, 'VIEWS', 'c');
    arts.forEach((a, i) => {
      const r = TOP + 1 + i;
      const url = a.content_urls && a.content_urls.desktop.page;
      S.print(r, 1, pad(String(i + 1), 2, 'right'), 'y');
      S.print(r, 4, clip(a.normalizedtitle, 26), i % 2 ? 'c' : 'w', url ? { href: url } : {});
      S.print(r, 31, pad(group(a.views), 8, 'right'), 'g');
    });
    wikiFooter(S, null);
    fastext(S, [['World', 303], ['Article', 301], ['Random', 307], ['Wikipedia', 300]]);
    S.title = 'Most read';
    return [S];
  }

  async function wikiRandom() {
    let sum;
    try { sum = await D.wikiRandom({ force: true }); } catch { return failure('wiki', 'Random', 'en.wikipedia.org', 307); }
    const url = sum.content_urls && sum.content_urls.desktop.page;
    return composeArticle(articleBlocks(sum), (S) => {
      banner(S, 'wiki', 'Random', 'article');
      wikiFooter(S, url);
      fastext(S, [['Another', 307], ['Article', 301], ['History', 304], ['Wikipedia', 300]]);
      S.title = `Random article: ${clean(sum.title)}`;
    });
  }

  /* picture of the day, drawn in block mosaic ----------------------- */

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.decoding = 'async';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('image failed'));
      img.src = src;
    });
  }

  const PAL8 = 'krgybmcw'.split('').map((k) => TT.screen.RGB[k]);
  function dist(a, b) {
    const dr = a[0] - b[0]; const dg = a[1] - b[1]; const db = a[2] - b[2];
    return 3 * dr * dr + 4 * dg * dg + 2 * db * db;
  }

  /**
   * Quantise an image into teletext mosaics: Floyd-Steinberg to the eight
   * colours, then each 2x3 cell keeps its two most-used colours, like a
   * real level-1 page.
   */
  function mosaicImage(S, img, c0, r0, cols, rows) {
    const view = TT.view || { sx: 1.25, sy: 1 };
    const sixelAspect = (6 * view.sx) / ((20 / 3) * view.sy);
    const aspect = img.naturalWidth / img.naturalHeight;
    let w = cols * 2;
    let h = Math.round((w * sixelAspect) / aspect);
    if (h > rows * 3) { h = rows * 3; w = Math.round((h * aspect) / sixelAspect); }
    w = Math.max(2, w - (w % 2));
    h = Math.max(3, h - (h % 3));

    // step down for a cleaner average
    const mid = document.createElement('canvas');
    mid.width = w * 4; mid.height = h * 4;
    const mctx = mid.getContext('2d');
    mctx.imageSmoothingQuality = 'high';
    mctx.drawImage(img, 0, 0, mid.width, mid.height);
    const can = document.createElement('canvas');
    can.width = w; can.height = h;
    const ctx = can.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(mid, 0, 0, w, h);
    const src = ctx.getImageData(0, 0, w, h).data;

    // boost: teletext colours are fully saturated, so push the photo there
    const px = new Float32Array(w * h * 3);
    for (let i = 0; i < w * h; i++) {
      let r = src[i * 4]; let g = src[i * 4 + 1]; let b = src[i * 4 + 2];
      const m = (r + g + b) / 3;
      r = m + (r - m) * 1.7; g = m + (g - m) * 1.7; b = m + (b - m) * 1.7;
      px[i * 3] = (r - 128) * 1.2 + 128; px[i * 3 + 1] = (g - 128) * 1.2 + 128; px[i * 3 + 2] = (b - 128) * 1.2 + 128;
    }
    const idx = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const p = [px[i * 3], px[i * 3 + 1], px[i * 3 + 2]];
        let best = 0; let bd = Infinity;
        for (let k = 0; k < 8; k++) { const dd = dist(p, PAL8[k]); if (dd < bd) { bd = dd; best = k; } }
        idx[i] = best;
        const e = [p[0] - PAL8[best][0], p[1] - PAL8[best][1], p[2] - PAL8[best][2]];
        const spread = (xx, yy, f) => {
          if (xx < 0 || xx >= w || yy >= h) return;
          const j = (yy * w + xx) * 3;
          px[j] += e[0] * f; px[j + 1] += e[1] * f; px[j + 2] += e[2] * f;
        };
        spread(x + 1, y, 7 / 16 * 0.8); spread(x - 1, y + 1, 3 / 16 * 0.8);
        spread(x, y + 1, 5 / 16 * 0.8); spread(x + 1, y + 1, 1 / 16 * 0.8);
      }
    }
    // two colours per cell
    const x0 = c0 * 2 + Math.floor((cols * 2 - w) / 4) * 2;
    const y0 = r0 * 3 + Math.floor((rows * 3 - h) / 6) * 3;
    const keys = 'krgybmcw';
    for (let cy = 0; cy < h; cy += 3) {
      for (let cx = 0; cx < w; cx += 2) {
        const counts = new Array(8).fill(0);
        const cell = [];
        for (let yy = cy; yy < cy + 3; yy++) for (let xx = cx; xx < cx + 2; xx++) { const k = idx[yy * w + xx]; counts[k]++; cell.push([xx, yy, k]); }
        const order = counts.map((n, k) => [n, k]).sort((a, b) => b[0] - a[0]);
        const a = order[0][1]; const b = order[1][0] ? order[1][1] : a;
        for (const [xx, yy, k] of cell) {
          const pick = k === a || k === b ? k : (dist(PAL8[k], PAL8[a]) <= dist(PAL8[k], PAL8[b]) ? a : b);
          S.pix(x0 + xx, y0 + yy, keys[pick]);
        }
      }
    }
    return { cols: Math.ceil(w / 2), rows: Math.ceil(h / 3), x0, y0 };
  }

  async function wikiPicture() {
    let feed;
    try { feed = await D.wikiFeed(); } catch { return failure('wiki', 'Picture', 'api.wikimedia.org', 306); }
    const pic = feed.image;
    if (!pic || !pic.thumbnail) return failure('wiki', 'Picture', 'commons.wikimedia.org', 306);
    let img;
    try { img = await loadImage(pic.thumbnail.source); } catch { return failure('wiki', 'Picture', 'upload.wikimedia.org', 306); }
    const S = new Screen();
    banner(S, 'wiki', 'Picture', 'of the day');
    const desc = clean(stripHtml((pic.description && (pic.description.html || pic.description.text)) || ''));
    const artist = clean(stripHtml((pic.artist && (pic.artist.text || pic.artist.html)) || ''));
    const portrait = img.naturalWidth / img.naturalHeight < 1.1;
    if (portrait) {
      const box = mosaicImage(S, img, 0, 4, 22, 17);
      const col = Math.ceil((box.x0 + box.cols * 2) / 2) + 1;
      const width = 39 - col;
      const lines = wrap(desc, width).slice(0, 13);
      lines.forEach((t, i) => S.print(TOP + i, col, t, 'w'));
      if (artist) wrap(`Photo: ${artist}`, width).slice(0, 2).forEach((t, i) => S.print(TOP + lines.length + 1 + i, col, t, 'c'));
    } else {
      mosaicImage(S, img, 0, 4, 40, 13);
      const lines = wrap(desc, 38).slice(0, 3);
      lines.forEach((t, i) => S.print(18 + i, 1, t, 'w'));
      if (artist && lines.length < 3) S.print(18 + lines.length, 1, clip(`Photo: ${artist}`, 38), 'c');
    }
    S.fill(22, 'b');
    S.print(22, 1, 'Wikimedia Commons', 'y', { bg: 'b' });
    if (pic.file_page) S.print(22, 28, 'View image', 'c', { bg: 'b', href: pic.file_page });
    fastext(S, [['Article', 301], ['Trivia', 302], ['Random', 307], ['Wikipedia', 300]]);
    S.title = 'Picture of the day';
    return [S];
  }

  /* ---------- 4xx: weather ---------------------------------------- */

  // A rough outline of Germany, [lon, lat], drawn at teletext resolution.
  const GERMANY_OUTLINE = [
    [8.66, 54.91], [9.42, 54.83], [9.95, 54.78], [10.03, 54.55], [10.18, 54.43], [10.75, 54.31], [11.05, 54.4],
    [10.85, 53.99], [11.45, 54.02], [12.1, 54.18], [12.55, 54.42], [13.1, 54.55], [13.42, 54.68], [13.68, 54.4],
    [13.85, 54.1], [14.23, 53.93], [14.4, 53.3], [14.15, 52.85], [14.6, 52.55], [14.7, 52.1], [14.75, 51.55],
    [15.02, 51.15], [14.82, 50.87], [14.4, 50.9], [14.0, 50.8], [13.5, 50.6], [12.95, 50.4], [12.35, 50.25],
    [12.1, 50.3], [12.2, 50.1], [12.5, 49.8], [12.9, 49.35], [13.55, 48.95], [13.83, 48.77], [13.45, 48.56],
    [13.03, 48.26], [12.93, 47.94], [13.05, 47.5], [12.75, 47.68], [12.2, 47.6], [11.26, 47.44], [10.98, 47.42],
    [10.45, 47.55], [10.18, 47.27], [9.95, 47.55], [9.6, 47.55], [9.17, 47.66], [8.55, 47.65], [8.2, 47.6],
    [7.6, 47.58], [7.58, 48.03], [7.8, 48.55], [8.23, 48.97], [7.94, 49.04], [7.5, 49.15], [7.05, 49.12],
    [6.73, 49.17], [6.36, 49.46], [6.51, 49.81], [6.13, 50.13], [6.4, 50.33], [6.02, 50.75], [5.87, 51.05],
    [6.2, 51.4], [6.1, 51.85], [6.6, 51.87], [7.05, 52.24], [6.7, 52.45], [7.05, 52.65], [7.2, 53.25],
    [7.1, 53.6], [7.6, 53.7], [8.0, 53.7], [8.25, 53.4], [8.5, 53.55], [8.6, 53.88], [8.95, 54.05],
    [8.6, 54.3], [8.85, 54.48], [8.6, 54.7],
  ];

  function inside(lon, lat, poly) {
    let hit = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i]; const [xj, yj] = poly[j];
      if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) hit = !hit;
    }
    return hit;
  }

  async function weatherMap() {
    let places;
    try { places = await D.meteo('de', D.GERMANY); } catch { return failure('weather', 'Germany', 'api.open-meteo.com', 401); }
    const S = new Screen();
    banner(S, 'weather', 'Germany', `now, ${hhmm()}`);

    // map box: cols 0..21, rows 4..21  ->  sixels x 0..43, y 12..65
    const X0 = 1; const X1 = 43; const Y0 = 13; const Y1 = 65;
    const LON0 = 5.4; const LON1 = 15.5; const LAT0 = 47.1; const LAT1 = 55.2;
    const toX = (lon) => X0 + ((lon - LON0) / (LON1 - LON0)) * (X1 - X0);
    const toY = (lat) => Y0 + ((LAT1 - lat) / (LAT1 - LAT0)) * (Y1 - Y0);
    for (let y = Y0; y <= Y1; y++) {
      for (let x = X0; x <= X1; x++) {
        const lon = LON0 + ((x + 0.5 - X0) / (X1 - X0)) * (LON1 - LON0);
        const lat = LAT1 - ((y + 0.5 - Y0) / (Y1 - Y0)) * (LAT1 - LAT0);
        if (inside(lon, lat, GERMANY_OUTLINE)) S.pix(x, y, 'g');
      }
    }

    // temperatures on the map, nudged apart when they collide
    const taken = new Set();
    for (const p of places) {
      const t = p.current ? Math.round(p.current.temperature_2m) : null;
      if (t == null) continue;
      const label = `${t}`;
      let col = Math.floor(toX(p.lon) / 2);
      let row = Math.floor(toY(p.lat) / 3);
      const fits = (c, r) => {
        for (let k = c; k < c + label.length; k++) if (taken.has(`${r}:${k}`)) return false;
        return true;
      };
      for (const [dc, dr] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [1, 1], [-1, 1]]) {
        if (fits(col + dc, row + dr)) { col += dc; row += dr; break; }
      }
      col = Math.max(0, Math.min(22 - label.length, col));
      S.print(row, col, label, tempColour(t), { bg: 'k' });
      for (let k = -1; k <= label.length; k++) taken.add(`${row}:${col + k}`);
    }

    // table on the right
    S.print(TOP, 24, 'CITY', 'c');
    S.print(TOP, 36, ' °C', 'c');
    places.forEach((p, i) => {
      const r = TOP + 1 + i;
      if (r > 20) return;
      const t = p.current ? Math.round(p.current.temperature_2m) : null;
      S.print(r, 24, pad(p.name, 11), i % 2 ? 'c' : 'w');
      S.print(r, 36, pad(t == null ? '-' : String(t), 3, 'right'), tempColour(t));
    });
    S.fill(22, 'b');
    S.print(22, 1, 'Open-Meteo', 'y', { bg: 'b' });
    S.print(22, 11, '.com, temperatures in °C', 'w', { bg: 'b' });
    fastext(S, [['Europe', 402], ['Forecast', 403], ['Weather', 400], ['Index', 100]]);
    S.title = 'Weather map, Germany';
    return [S];
  }

  async function weatherEurope() {
    let places;
    try { places = await D.meteo('eu', D.EUROPE); } catch { return failure('weather', 'Europe', 'api.open-meteo.com', 402); }
    const S = new Screen();
    banner(S, 'weather', 'Europe', `now, ${hhmm()}`);
    S.segs(TOP, 1, [['CITY', 'c'], [pad('°C', 12, 'right'), 'c'], ['   CONDITIONS', 'c'], [pad('WIND', 10, 'right'), 'c']]);
    places.slice(0, 15).forEach((p, i) => {
      const r = TOP + 1 + i;
      const cur = p.current || {};
      const t = cur.temperature_2m != null ? Math.round(cur.temperature_2m) : null;
      const [word, fg] = weather(cur.weather_code, cur.is_day);
      S.print(r, 1, pad(p.name, 11), i % 2 ? 'c' : 'w');
      S.print(r, 12, pad(t == null ? '-' : String(t), 3, 'right'), tempColour(t));
      S.print(r, 17, clip(word, 13), fg);
      if (cur.wind_speed_10m != null) S.print(r, 31, pad(`${Math.round(cur.wind_speed_10m)} km/h`, 8, 'right'), 'g');
    });
    S.fill(22, 'b');
    S.print(22, 1, 'Open-Meteo', 'y', { bg: 'b' });
    S.print(22, 11, '.com, local conditions now', 'w', { bg: 'b' });
    fastext(S, [['Germany', 401], ['Forecast', 403], ['Weather', 400], ['Index', 100]]);
    S.title = 'European weather';
    return [S];
  }

  const FORECAST_CITIES = ['HH', 'B', 'K', 'F', 'L', 'M'];

  async function weatherForecast() {
    let places;
    try { places = await D.meteo('de', D.GERMANY); } catch { return failure('weather', 'Forecast', 'api.open-meteo.com', 403); }
    const S = new Screen();
    banner(S, 'weather', 'Forecast', '3 days');
    const sample = places.find((p) => p.daily);
    if (!sample) return failure('weather', 'Forecast', 'api.open-meteo.com', 403);
    const days = sample.daily.time.slice(0, 3).map((iso, i) => (i === 0 ? 'TODAY' : WEEKDAY[new Date(`${iso}T12:00`).getDay()].toUpperCase()));
    days.forEach((dname, i) => S.print(TOP, 12 + i * 9, pad(dname, 8), 'c'));
    let r = TOP + 2;
    for (const id of FORECAST_CITIES) {
      const p = places.find((x) => x.id === id);
      if (!p || !p.daily) continue;
      S.print(r, 1, p.name, 'y');
      for (let i = 0; i < 3; i++) {
        const hi = Math.round(p.daily.temperature_2m_max[i]);
        const lo = Math.round(p.daily.temperature_2m_min[i]);
        const [, fg] = weather(p.daily.weather_code[i], 1);
        const word = WX_SHORT[p.daily.weather_code[i]] || '?';
        const col = 12 + i * 9;
        const end = S.print(r, col, String(hi), tempColour(hi));
        S.print(r, end, `/${lo}`, tempColour(lo));
        S.print(r + 1, col, word, fg);
      }
      r += 2;
      if (r > 20) break;
    }
    S.print(20, 1, 'Highest/lowest in °C.', 'w');
    S.fill(22, 'b');
    S.print(22, 1, 'Open-Meteo', 'y', { bg: 'b' });
    S.print(22, 11, `.com, issued ${hhmm()}`, 'w', { bg: 'b' });
    fastext(S, [['Germany', 401], ['Europe', 402], ['Weather', 400], ['Index', 100]]);
    S.title = 'Three day forecast';
    return [S];
  }

  async function weatherIndex() {
    let places = null;
    try { places = await D.meteo('de', D.GERMANY); } catch { places = null; }
    const S = new Screen();
    banner(S, 'weather', 'Germany', 'and Europe');
    const b = places && places.find((p) => p.id === 'B');
    if (b && b.current) {
      const t = Math.round(b.current.temperature_2m);
      const [word, fg] = weather(b.current.weather_code, b.current.is_day);
      S.double(TOP);
      S.print(TOP, 1, 'BERLIN', 'w');
      S.print(TOP, 9, `${t}°C`, tempColour(t));
      S.print(TOP, 16, word, fg);
    }
    const rows = [[401, 'Map of Germany, temperatures now'], [402, 'Europe, conditions and wind'], [403, 'Three day forecast, six cities']];
    rows.forEach(([page, label], i) => {
      S.print(TOP + 4 + i * 2, 1, String(page), 'y', { link: page });
      S.print(TOP + 4 + i * 2, 5, label, 'w', { link: page });
    });
    S.fill(22, 'b');
    S.print(22, 1, 'Open-Meteo', 'y', { bg: 'b' });
    S.print(22, 11, '.com, free weather data', 'w', { bg: 'b' });
    fastext(S, [['Map', 401], ['Europe', 402], ['Forecast', 403], ['Index', 100]]);
    S.title = 'Weather';
    return [S];
  }

  /* ---------- 5xx: fun -------------------------------------------- */

  /** Large type: double height when it fits, single height otherwise. */
  function bigText(S, text, fg, top, bottom, opts = {}) {
    const lines = wrap(text, 38);
    const room = bottom - top + 1;
    if (lines.length * 2 <= room) {
      lines.forEach((t, i) => { S.double(top + i * 2); S.print(top + i * 2, 1, t, fg, opts); });
      return top + lines.length * 2;
    }
    lines.slice(0, room).forEach((t, i) => S.print(top + i, 1, t, fg, opts));
    return top + Math.min(lines.length, room);
  }

  async function funIndex() {
    const S = new Screen();
    banner(S, 'fun', 'Fun & games', 'useless, mostly');
    const rows = [
      [501, 'Useless fact', 'a new one every time'],
      [502, 'Joke', 'press REVEAL for the punchline'],
      [503, 'Fact of the day', 'same for everyone today'],
      [888, 'Subtitles', 'for the programme you are watching'],
      [898, 'Engineering test page', 'all colours, all glyphs'],
      [600, 'Games', 'Rally, Telly Zap and Byte Run'],
    ];
    rows.forEach(([page, label, note], i) => {
      const r = TOP + i * 3;
      S.print(r, 1, String(page), 'y', { link: page });
      S.print(r, 5, label, 'w', { link: page });
      S.print(r + 1, 5, note, 'c', { link: page });
    });
    footer(S, [['uselessfacts.jsph.pl', 'y'], [' and ', 'w'], ['JokeAPI', 'y']]);
    fastext(S, [['Fact', 501], ['Joke', 502], ['Games', 600], ['Index', 100]]);
    S.title = 'Fun and games';
    return [S];
  }

  async function funFact(today) {
    const num = today ? 503 : 501;
    let f;
    try { f = today ? await D.factToday() : await D.fact({ force: true }); } catch { return failure('fun', 'Useless fact', 'uselessfacts.jsph.pl', num); }
    const S = new Screen();
    banner(S, 'fun', today ? 'Fact of the day' : 'Useless fact', today ? 'today' : 'at random');
    bigText(S, f.text, 'y', TOP + 1, 20);
    footer(S, [['uselessfacts.jsph.pl', 'y'], [', unverified', 'w']]);
    fastext(S, [today ? ['Random', 501] : ['Another', 501], ['Joke', 502], ['Fun', 500], ['Index', 100]]);
    S.title = today ? 'Fact of the day' : 'Useless fact';
    return [S];
  }

  async function funJoke() {
    let j;
    try { j = await D.joke({ force: true }); } catch { return failure('fun', 'Joke', 'v2.jokeapi.dev', 502); }
    const S = new Screen();
    banner(S, 'fun', 'Joke', 'press REVEAL');
    const setup = j.type === 'twopart' ? j.setup : j.joke;
    const end = bigText(S, setup, 'w', TOP, 12);
    if (j.type === 'twopart') {
      S.print(Math.max(end + 1, 14), 1, 'Punchline hidden. Press REVEAL.', 'c', { flash: true });
      bigText(S, j.delivery, 'y', Math.max(end + 3, 16), 20, { conceal: true });
    }
    footer(S, [['JokeAPI', 'y'], [', safe mode', 'w']]);
    fastext(S, [['Another', 502], ['Fact', 501], ['Fun', 500], ['Index', 100]]);
    S.title = 'Joke';
    S.hasConcealed = j.type === 'twopart';
    return [S];
  }

  /* ---------- 8xx: about, subtitles, test page -------------------- */

  async function about() {
    const blocks = [
      [line([['ALICAN.DE TELETEXT', 'y']]), ...paraBlock('A teletext service for the web. Nothing here is written by us: every page is pulled live from a public source when you tune in.', 'w')],
      [line([['HOW TO USE', 'c']]),
        line([['0-9', 'y'], ['    type a three-digit page', 'w']]),
        line([['Up/Down', 'y'], [' next or previous page', 'w']]),
        line([['Left/Right', 'y'], [' subpages', 'w']]),
        line([['R G Y B', 'y'], [' the coloured Fastext links', 'w']]),
        line([['I', 'y'], ['      index    ', 'w'], ['H', 'y'], [' hold    ', 'w'], ['X', 'y'], [' reveal', 'w']]),
        line([['C', 'y'], ['      tube effects on/off  ', 'w'], ['P', 'y'], [' power', 'w']]),
        line([['Games', 'y'], ['  arrows/WASD, SPACE, ESC quits', 'w']]),
        line([['Or tap any page number on screen.', 'w']])],
      [line([['SOURCES', 'c']]),
        line([['News', 'y'], ['      Hacker News via Algolia', 'w']]),
        line([['Encyc.', 'y'], ['    Wikipedia, CC BY-SA 4.0', 'w']]),
        line([['Weather', 'y'], ['   Open-Meteo.com, CC BY 4.0', 'w']]),
        line([['Rates', 'y'], ['     ECB via Frankfurter', 'w']]),
        line([['Crypto', 'y'], ['    CoinGecko', 'w']]),
        line([['Facts', 'y'], ['     uselessfacts.jsph.pl', 'w']]),
        line([['Jokes', 'y'], ['     JokeAPI', 'w']]),
        line([['Type', 'y'], ['      Bedstead by Ben Harris', 'w']])],
      [line([['ENGINEERING', 'c']]), ...paraBlock('40 columns, 25 rows, 8 colours and 2x3 block mosaics: the limits of a 1976 standard, kept on purpose.', 'w')],
    ];
    return compose(blocks, (S) => {
      banner(S, 'about', 'This service', 'ALICAN.DE');
      footer(S, [['Index ', 'w'], ['100', 'y', { link: 100 }], ['   Impressum ', 'w'], ['899', 'y', { link: 899 }]]);
      fastext(S, [['News', 101], ['Wiki', 300], ['Test page', 898], ['Index', 100]]);
      S.title = 'About this service';
    });
  }

  const CAPTIONS = [
    ['[TELETEXT SUBTITLES 888]', 'w'],
    ['[STATIC HISSES]', 'y'],
    ['Is this thing on?', 'w'],
    ['[DRAMATIC MUSIC]', 'y'],
    ['Somebody please adjust', 'c', 'the aerial.'],
    ['[KETTLE BOILS IN THE DISTANCE]', 'y'],
    ['That is not a page number,', 'w', 'Brian. That is a postcode.'],
    ['[INDISTINCT CHATTER]', 'y'],
    ['[DOG BARKS TWICE]', 'y'],
    ['Press 100 to go back', 'c', 'to the index.'],
    ['[APPLAUSE]', 'y'],
  ];

  async function subtitles() {
    return CAPTIONS.map(([a, fg, b]) => {
      const S = new Screen();
      const lines = b ? [a, b] : [a];
      lines.forEach((t, i) => {
        const r = 19 + i * 2;
        const c = Math.floor((40 - t.length - 2) / 2);
        S.double(r);
        S.print(r, c, ` ${t} `, fg, { bg: 'k' });
      });
      S.title = 'Subtitles';
      return S;
    });
  }

  async function testPage() {
    const S = new Screen();
    banner(S, 'test', 'Engineering', 'test page');
    const bars = ['w', 'y', 'c', 'g', 'm', 'r', 'b', 'k'];
    bars.forEach((c, i) => S.band(5, 10, c, i * 5, i * 5 + 5));
    // all 64 mosaic characters, two rows of 32
    for (let n = 0; n < 64; n++) {
      const cx = (4 + (n % 32)) * 2;
      const cy = (11 + Math.floor(n / 32)) * 3 + 0;
      for (let b = 0; b < 6; b++) if (n & (1 << b)) S.pix(cx + (b % 2), cy + Math.floor(b / 2), n < 32 ? 'c' : 'y');
    }
    S.double(14);
    S.centre(14, 'ALICAN.DE  LEVEL 1', 'w');
    S.segs(16, 0, [['RED ', 'r'], ['GREEN ', 'g'], ['YELLOW ', 'y'], ['BLUE ', 'b'], ['MAGENTA ', 'm'], ['CYAN ', 'c'], ['WHITE', 'w']]);
    S.print(17, 1, ' !"#$%&\'()*+,-./0123456789:;<=>?@[]', 'w');
    S.print(18, 1, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ £€°½¼¾÷', 'c');
    S.print(19, 1, 'abcdefghijklmnopqrstuvwxyz äöüß éèñç', 'y');
    S.print(20, 1, 'FLASH', 'r', { flash: true });
    S.print(20, 8, 'CONCEALED:', 'w');
    S.print(20, 19, 'you found it', 'g', { conceal: true });
    S.fill(22, 'b');
    S.print(22, 1, 'If you can read this, your set is fine.', 'w', { bg: 'b' });
    fastext(S, [['Subtitles', 888], ['About', 800], ['Fun', 500], ['Index', 100]]);
    S.title = 'Engineering test page';
    S.hasConcealed = true;
    return [S];
  }

  /* ---------- 6xx: games --------------------------------------------- */

  const GAMES = [
    [601, 'rally', 'RALLY', 'Bat and ball against the set.', 'W S or up/down moves your bat.'],
    [602, 'zap', 'TELLY ZAP', 'Zap the tellies before they land.', 'Left/right moves, SPACE zaps.'],
    [603, 'byte', 'BYTE RUN', 'Eat every byte, dodge the bugs.', 'Steer with the arrows or WASD.'],
  ];
  const HI_KEY = { rally: 'rally', zap: 'zap', byte: 'byte' };

  async function gamesIndex() {
    const S = new Screen();
    banner(S, 'games', 'Arcade', 'on the telly');
    GAMES.forEach(([page, id, name, what, how], i) => {
      const r = TOP + i * 4;
      const hi = TT.games ? TT.games.best.get(HI_KEY[id]) : 0;
      S.print(r, 1, String(page), 'y', { link: page });
      S.print(r, 5, name, 'w', { link: page });
      if (hi) S.print(r, 25, pad(`best ${hi}`, 14, 'right'), 'm');
      S.print(r + 1, 5, what, 'c');
      S.print(r + 2, 5, how, 'g');
      S.link(r, 0, 40, page);
    });
    S.print(18, 1, 'SPACE starts and pauses. ESC quits.', 'w');
    S.print(19, 1, 'On a phone: tap and swipe the screen.', 'w');
    footer(S, [['Made for this service, in block mosaic', 'w']]);
    fastext(S, [['Rally', 601], ['Telly Zap', 602], ['Byte Run', 603], ['Index', 100]]);
    S.title = 'Games';
    return [S];
  }

  function gamePage(page, id, hint) {
    return async () => {
      const S = new Screen();
      S.fill(1, 'b');
      S.print(23, 0, pad(hint, 40), 'c');
      fastext(S, [['Rally', 601], ['Telly Zap', 602], ['Byte Run', 603], ['Games', 600]]);
      S.title = GAMES.find((g) => g[0] === page)[2];
      return [S];
    };
  }

  /* ---------- 899: Impressum ------------------------------------------ */

  // Contact details are kept out of the page source and the DOM: they are
  // stored scrambled, decoded on demand, and only ever drawn as pixels.
  const OWNER_DATA = 'D0cCBBkAWk4PeVVQFwQCRSAKCAZMUxsVVhYYFxEADFYXGm5cBhEECBEMFRFfGGpNBktMVENHVFZOUU1AVl9OU0RQQU0NfktYGg4KEAYRWlgPW1ZMGhEeHFZfWjBITU1KFw0ABBoBWlgPVVhQGEdWRx0LHhttWVVQFwQCSxAAWgk=';
  let ownerCache = null;
  function owner() {
    if (ownerCache) return ownerCache;
    const key = 'teletext-899';
    const bytes = Uint8Array.from(atob(OWNER_DATA), (ch, i) => ch.charCodeAt(0) ^ key.charCodeAt(i % key.length));
    ownerCache = JSON.parse(new TextDecoder().decode(bytes));
    return ownerCache;
  }

  const LIABILITY = [
    ['Haftung für Inhalte', [
      'Als Diensteanbieter bin ich gemäß § 7 Abs.1 TMG für eigene Inhalte auf diesen Seiten nach den allgemeinen Gesetzen verantwortlich. Nach §§ 8 bis 10 TMG bin ich jedoch nicht verpflichtet, übermittelte oder gespeicherte fremde Informationen zu überwachen oder nach Umständen zu forschen, die auf eine rechtswidrige Tätigkeit hinweisen.',
      'Verpflichtungen zur Entfernung oder Sperrung der Nutzung von Informationen nach den allgemeinen Gesetzen bleiben hiervon unberührt. Eine diesbezügliche Haftung ist jedoch erst ab dem Zeitpunkt der Kenntnis einer konkreten Rechtsverletzung möglich. Bei Bekanntwerden von entsprechenden Rechtsverletzungen werde ich diese Inhalte umgehend entfernen.',
    ]],
    ['Haftung für Links', [
      'Mein Angebot enthält Links zu externen Webseiten Dritter, auf deren Inhalte ich keinen Einfluss habe. Deshalb kann ich für diese fremden Inhalte auch keine Gewähr übernehmen. Für die Inhalte der verlinkten Seiten ist stets der jeweilige Anbieter oder Betreiber der Seiten verantwortlich.',
      'Die verlinkten Seiten wurden zum Zeitpunkt der Verlinkung auf mögliche Rechtsverstöße überprüft. Rechtswidrige Inhalte waren zum Zeitpunkt der Verlinkung nicht erkennbar. Eine permanente inhaltliche Kontrolle der verlinkten Seiten ist jedoch ohne konkrete Anhaltspunkte einer Rechtsverletzung nicht zumutbar. Bei Bekanntwerden von Rechtsverletzungen werde ich derartige Links umgehend entfernen.',
    ]],
    ['Urheberrecht', [
      'Die durch mich erstellten Inhalte und Werke auf diesen Seiten unterliegen dem deutschen Urheberrecht. Die Vervielfältigung, Bearbeitung, Verbreitung und jede Art der Verwertung außerhalb der Grenzen des Urheberrechts bedürfen der schriftlichen Zustimmung des jeweiligen Autors bzw. Erstellers.',
      'Soweit die Inhalte auf dieser Seite nicht von mir erstellt wurden, werden die Urheberrechte Dritter beachtet. Insbesondere werden Inhalte Dritter als solche gekennzeichnet. Solltest du trotzdem auf eine Urheberrechtsverletzung aufmerksam werden, bitte ich um einen entsprechenden Hinweis. Bei Bekanntwerden von Rechtsverletzungen werde ich derartige Inhalte umgehend entfernen.',
    ]],
  ];

  async function imprint() {
    const who = owner();
    const chrome = (S) => {
      banner(S, 'imprint', 'Angaben', '§ 5 TMG');
      footer(S, [['Impressum', 'y'], ['  Kontakt und Haftung', 'w']]);
      fastext(S, [['About', 800], ['Index', 100], null, ['Games', 600]]);
      S.title = 'Impressum';
    };

    const first = new Screen();
    chrome(first);
    first.print(TOP, 1, 'Angaben gemäß § 5 TMG', 'c');
    first.inkText(TOP + 2, 1, who.name, 'w');
    first.inkText(TOP + 3, 1, who.street, 'w');
    first.inkText(TOP + 4, 1, who.city, 'w');
    first.inkText(TOP + 5, 1, who.country, 'w');
    first.print(TOP + 7, 1, 'E-Mail', 'y');
    first.inkText(TOP + 7, 9, who.mail, 'w');
    first.print(TOP + 9, 1, 'Mail schreiben', 'c', { action: 'mail' });
    first.print(TOP + 12, 1, 'Haftung und Urheberrecht folgen', 'w');
    first.print(TOP + 13, 1, 'auf den nächsten Unterseiten.', 'w');

    const blocks = [];
    LIABILITY.forEach(([title, paras]) => {
      blocks.push([line([[title, 'y']]), ...paraBlock(paras[0], 'w')]);
      paras.slice(1).forEach((p) => blocks.push(paraBlock(p, 'w')));
    });
    const rest = compose(blocks, chrome, { marks: false });
    const all = [first, ...rest];
    all.forEach((S, i) => subpageMark(S, i, all.length));
    return all;
  }

  /** Actions behind on-screen links that are not page numbers. */
  function action(name) {
    if (name === 'mail') window.location.href = `mailto:${owner().mail}`;
  }

  /* ---------- registry -------------------------------------------- */

  const REG = new Map([
    [100, { build: pageIndex }],
    [101, { build: () => hnList(101) }], [102, { build: () => hnList(102) }],
    [103, { build: () => hnList(103) }], [104, { build: () => hnList(104) }],
    [200, { build: pageMarkets }], [201, { build: pageFx }], [202, { build: pageCrypto }],
    [300, { build: wikiIndex }], [301, { build: wikiArticle }], [302, { build: wikiDyk }],
    [303, { build: wikiNews }], [304, { build: wikiOnThisDay }], [305, { build: wikiMostRead }],
    [306, { build: wikiPicture }], [307, { build: wikiRandom }],
    [400, { build: weatherIndex }], [401, { build: weatherMap }], [402, { build: weatherEurope }], [403, { build: weatherForecast }],
    [500, { build: funIndex }], [501, { build: () => funFact(false) }], [502, { build: funJoke }], [503, { build: () => funFact(true) }],
    [600, { build: gamesIndex }],
    [601, { build: gamePage(601, 'rally', ' W/S or ↑↓ move  SPACE serve  ESC exit'), game: 'rally' }],
    [602, { build: gamePage(602, 'zap', ' ←→ move  SPACE zap  ESC exit'), game: 'zap' }],
    [603, { build: gamePage(603, 'byte', ' Arrows or WASD steer  SPACE pause  ESC'), game: 'byte' }],
    [800, { build: about }],
    [888, { build: subtitles, mix: true, rotate: 2600 }],
    [898, { build: testPage }],
    [899, { build: imprint, still: true }],
  ]);

  function lookup(n) {
    if (REG.has(n)) return REG.get(n);
    if (hnDetailRange(n)) return { build: () => hnDetail(n) };
    return null;
  }

  TT.pages = {
    exists: (n) => !!lookup(n),
    meta: (n) => lookup(n),
    async build(n) {
      const entry = lookup(n);
      if (!entry) return null;
      return entry.build();
    },
    notFound,
    failure,
    action,
    /** Sorted list of numbers that P+/P- step through. */
    sequence() {
      const all = [...REG.keys()];
      for (let n = 110; n <= 159; n++) all.push(n);
      return all.sort((a, b) => a - b);
    },
  };
})();
