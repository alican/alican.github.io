/*
 * Live data sources. Every source is public, keyless and CORS-enabled,
 * so the whole service runs from static files.
 */
(() => {
  'use strict';

  const TT = (window.TT = window.TT || {});
  const cache = new Map();

  async function json(url, { timeout = 9000 } = {}) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeout);
    try {
      const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  /** Memoise a loader for `ttl` ms; concurrent callers share one request. */
  function cached(key, ttl, loader, { force = false } = {}) {
    const hit = cache.get(key);
    const now = Date.now();
    if (!force && hit && (hit.pending || now - hit.at < ttl)) return hit.promise;
    const entry = { at: now, pending: true, promise: null };
    entry.promise = loader().then(
      (v) => { entry.pending = false; entry.at = Date.now(); return v; },
      (e) => { cache.delete(key); throw e; },
    );
    cache.set(key, entry);
    return entry.promise;
  }

  const MIN = 60 * 1000;
  const pad2 = (n) => String(n).padStart(2, '0');

  /* ---------- Hacker News ------------------------------------------ */

  // Approximates the HN front-page order from points and age.
  function hnRank(hit, nowSec) {
    const hours = Math.max(0, (nowSec - hit.created_at_i) / 3600);
    return (Math.max(1, hit.points || 1) - 1) / Math.pow(hours + 2, 1.8);
  }

  function hnStory(hit) {
    let host = '';
    try { host = hit.url ? new URL(hit.url).hostname.replace(/^www\./, '') : ''; } catch { host = ''; }
    return {
      id: hit.objectID,
      title: hit.title || '(untitled)',
      url: hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`,
      host,
      points: hit.points || 0,
      comments: hit.num_comments || 0,
      by: hit.author || 'unknown',
      time: (hit.created_at_i || 0) * 1000,
      text: hit.story_text || '',
    };
  }

  function hnFront(opts) {
    return cached('hn:front', 5 * MIN, async () => {
      const data = await json('https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=40');
      const now = Date.now() / 1000;
      return data.hits
        .filter((h) => h.title)
        .sort((a, b) => hnRank(b, now) - hnRank(a, now))
        .slice(0, 30)
        .map(hnStory);
    }, opts);
  }

  function hnTag(tag, opts) {
    return cached(`hn:${tag}`, 10 * MIN, async () => {
      const since = Math.floor(Date.now() / 1000) - 3 * 24 * 3600;
      const data = await json(
        `https://hn.algolia.com/api/v1/search?tags=${tag}&numericFilters=created_at_i>${since}&hitsPerPage=10`,
      );
      return data.hits.filter((h) => h.title).sort((a, b) => b.points - a.points).map(hnStory);
    }, opts);
  }

  /** The highest-ranked live top-level comment on a story. */
  function hnTopComment(id) {
    return cached(`hn:c:${id}`, 10 * MIN, async () => {
      const item = await json(`https://hacker-news.firebaseio.com/v0/item/${id}.json`);
      for (const kid of (item && item.kids ? item.kids.slice(0, 4) : [])) {
        const c = await json(`https://hacker-news.firebaseio.com/v0/item/${kid}.json`);
        if (c && !c.deleted && !c.dead && c.text) return { by: c.by, text: c.text, time: c.time * 1000 };
      }
      return null;
    });
  }

  /* ---------- Wikipedia -------------------------------------------- */

  function wikiFeed(opts) {
    const d = new Date();
    const key = `${d.getFullYear()}/${pad2(d.getMonth() + 1)}/${pad2(d.getDate())}`;
    return cached(`wiki:${key}`, 30 * MIN, async () => {
      try {
        return await json(`https://api.wikimedia.org/feed/v1/wikipedia/en/featured/${key}`);
      } catch (e) {
        const y = new Date(d.getTime() - 24 * 3600 * 1000);
        return json(`https://api.wikimedia.org/feed/v1/wikipedia/en/featured/${y.getFullYear()}/${pad2(y.getMonth() + 1)}/${pad2(y.getDate())}`);
      }
    }, opts);
  }

  function wikiRandom(opts) {
    return cached('wiki:random', 0, () => json('https://en.wikipedia.org/api/rest_v1/page/random/summary'), opts);
  }

  /* ---------- Weather (Open-Meteo) --------------------------------- */

  const GERMANY = [
    { id: 'HH', name: 'Hamburg', lat: 53.55, lon: 9.99 },
    { id: 'KI', name: 'Kiel', lat: 54.32, lon: 10.13 },
    { id: 'HRO', name: 'Rostock', lat: 54.09, lon: 12.1 },
    { id: 'B', name: 'Berlin', lat: 52.52, lon: 13.4 },
    { id: 'H', name: 'Hanover', lat: 52.37, lon: 9.73 },
    { id: 'MS', name: 'Münster', lat: 51.96, lon: 7.63 },
    { id: 'L', name: 'Leipzig', lat: 51.34, lon: 12.37 },
    { id: 'DD', name: 'Dresden', lat: 51.05, lon: 13.74 },
    { id: 'K', name: 'Cologne', lat: 50.94, lon: 6.96 },
    { id: 'F', name: 'Frankfurt', lat: 50.11, lon: 8.68 },
    { id: 'N', name: 'Nuremberg', lat: 49.45, lon: 11.08 },
    { id: 'S', name: 'Stuttgart', lat: 48.78, lon: 9.18 },
    { id: 'FR', name: 'Freiburg', lat: 47.99, lon: 7.85 },
    { id: 'M', name: 'Munich', lat: 48.14, lon: 11.58 },
  ];

  const EUROPE = [
    { name: 'Reykjavik', lat: 64.15, lon: -21.94 }, { name: 'Oslo', lat: 59.91, lon: 10.75 },
    { name: 'Stockholm', lat: 59.33, lon: 18.07 }, { name: 'Helsinki', lat: 60.17, lon: 24.94 },
    { name: 'Dublin', lat: 53.35, lon: -6.26 }, { name: 'London', lat: 51.51, lon: -0.13 },
    { name: 'Amsterdam', lat: 52.37, lon: 4.9 }, { name: 'Brussels', lat: 50.85, lon: 4.35 },
    { name: 'Paris', lat: 48.86, lon: 2.35 }, { name: 'Berlin', lat: 52.52, lon: 13.4 },
    { name: 'Copenhagen', lat: 55.68, lon: 12.57 }, { name: 'Warsaw', lat: 52.23, lon: 21.01 },
    { name: 'Prague', lat: 50.08, lon: 14.44 }, { name: 'Vienna', lat: 48.21, lon: 16.37 },
    { name: 'Zurich', lat: 47.38, lon: 8.54 }, { name: 'Madrid', lat: 40.42, lon: -3.7 },
    { name: 'Lisbon', lat: 38.72, lon: -9.14 }, { name: 'Rome', lat: 41.9, lon: 12.5 },
    { name: 'Athens', lat: 37.98, lon: 23.73 }, { name: 'Istanbul', lat: 41.01, lon: 28.98 },
  ];

  function meteo(key, places, opts) {
    return cached(`wx:${key}`, 15 * MIN, async () => {
      const lat = places.map((p) => p.lat).join(',');
      const lon = places.map((p) => p.lon).join(',');
      const data = await json(
        'https://api.open-meteo.com/v1/forecast'
        + `?latitude=${lat}&longitude=${lon}`
        + '&current=temperature_2m,weather_code,wind_speed_10m,is_day'
        + '&daily=weather_code,temperature_2m_max,temperature_2m_min'
        + '&timezone=auto&forecast_days=4',
      );
      const list = Array.isArray(data) ? data : [data];
      return places.map((p, i) => ({ ...p, ...list[i] }));
    }, opts);
  }

  /* ---------- Markets ---------------------------------------------- */

  const FX = ['USD', 'GBP', 'CHF', 'JPY', 'CNY', 'TRY', 'PLN', 'CZK', 'SEK', 'NOK', 'DKK', 'HUF', 'CAD', 'AUD', 'INR'];

  function fx(opts) {
    return cached('fx', 60 * MIN, async () => {
      const start = new Date(Date.now() - 10 * 24 * 3600 * 1000);
      const from = `${start.getFullYear()}-${pad2(start.getMonth() + 1)}-${pad2(start.getDate())}`;
      const data = await json(`https://api.frankfurter.dev/v1/${from}..?base=EUR&symbols=${FX.join(',')}`);
      const days = Object.keys(data.rates).sort();
      const last = days[days.length - 1];
      const prev = days[days.length - 2];
      return {
        date: last,
        rows: FX.map((code) => ({
          code,
          rate: data.rates[last][code],
          prev: prev ? data.rates[prev][code] : null,
          series: days.map((d) => data.rates[d][code]),
        })),
      };
    }, opts);
  }

  const COINS = [
    ['bitcoin', 'BTC', 'Bitcoin'], ['ethereum', 'ETH', 'Ethereum'], ['solana', 'SOL', 'Solana'],
    ['ripple', 'XRP', 'XRP'], ['cardano', 'ADA', 'Cardano'], ['dogecoin', 'DOGE', 'Dogecoin'],
    ['litecoin', 'LTC', 'Litecoin'], ['polkadot', 'DOT', 'Polkadot'], ['chainlink', 'LINK', 'Chainlink'],
    ['monero', 'XMR', 'Monero'],
  ];

  function crypto(opts) {
    return cached('crypto', 5 * MIN, async () => {
      const ids = COINS.map((c) => c[0]).join(',');
      const data = await json(
        `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=eur&include_24hr_change=true`,
      );
      return COINS.filter(([id]) => data[id]).map(([id, sym, name]) => ({
        sym, name, eur: data[id].eur, change: data[id].eur_24h_change,
      }));
    }, opts);
  }

  /* ---------- Fun -------------------------------------------------- */

  function fact(opts) {
    return cached('fact', 0, () => json('https://uselessfacts.jsph.pl/api/v2/facts/random?language=en'), opts);
  }

  function factToday(opts) {
    return cached('fact:today', 60 * MIN, () => json('https://uselessfacts.jsph.pl/api/v2/facts/today?language=en'), opts);
  }

  function joke(opts) {
    return cached('joke', 0, () => json('https://v2.jokeapi.dev/joke/Programming,Misc,Pun?safe-mode&type=twopart'), opts);
  }

  TT.data = {
    hnFront, hnTag, hnTopComment, wikiFeed, wikiRandom, meteo, fx, crypto, fact, factToday, joke,
    GERMANY, EUROPE,
  };
})();
