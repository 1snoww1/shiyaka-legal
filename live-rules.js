// Outflick, live: the thinking part (1 January 2027). No page and no network in here, so tests/site-live.test.ts can run it alone.
// It holds: words for numbers, when a difference is big enough to call real, who is New / Regular / Slipping / Gone quiet, where pages sit on
// the map, how one visit becomes steps, and the clear rules behind "Fix these first". Every number comes from the server's answer.
(function (root) {
  'use strict';
  const OL = (root.OL = root.OL || {});
  const DASH = '–';
  const isN = (n) => typeof n === 'number' && Number.isFinite(n);
  const N = (n) => (isN(n) ? (Math.round(n * 10) / 10).toLocaleString('en-US') : DASH);
  const plural = (n, one, many) => `${N(n)} ${n === 1 ? one : many}`;
  /** 95 seconds → "1 min 35 s". */
  const time = (s) => {
    if (!isN(s)) return DASH;
    s = Math.round(s);
    if (s < 60) return `${s} s`;
    if (s < 3600) { const r = s % 60; return `${Math.floor(s / 60)} min${r && s < 600 ? ` ${r} s` : ''}`; }
    return `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min`;
  };
  // A name of three words or more that starts with one of these is something a person does: "Open your page" → "opens their page".
  const DO = /^(Tap|Open|Close|Use|Swipe|Drag|Hold|Scroll|Show|Hide|Pick|Choose|Turn|Move|Play)(?= \S+ \S)/, theirs = (s) => s.replace(/\byour\b/g, 'their').replace(/\byours\b/g, 'theirs');
  const isDoing = (name) => DO.test(String(name).trim());
  /** What someone did with a button, in the middle of a sentence. Short names and plain labels stay in quotes. */
  const does = (name) => { const t = String(name).trim(); return DO.test(t) ? theirs(t.replace(DO, (v) => `${v.toLowerCase()}s`)) : `taps “${t}”`; };
  const triesTo = (name) => { const t = String(name).trim(); return DO.test(t) ? `tries to ${theirs(t.replace(DO, (v) => v.toLowerCase()))}, but it cannot be pressed` : `taps “${t}”, but it cannot be pressed`; };
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  /** Taps for nothing on one spot: a problem only from 5 taps by 3 people. Anything less is a stray finger. */
  const repeats = (d) => !!d && d.n >= 5 && d.people >= 3;
  const MANY = 100; // below this many people the page shows people, never a percentage
  const share = (n, of) => (!isN(n) || !isN(of) || !of ? DASH : of < MANY ? `${N(n)} of ${N(of)}` : `${Math.round((n / of) * 100)}%`);
  /** A share the server already worked out (0..100) with the number of things it is a share of. */
  const part = (pc, of) => (!isN(pc) || !of ? DASH : of < MANY ? `${Math.round((pc / 100) * of)} of ${N(of)}` : `${Math.round(pc)}%`);

  /** Two counts: is the difference real? few = too few to tell, same = could be chance, up / down = real (about 9 in 10 sure). */
  function compare(now, before) {
    if (!isN(now) || !isN(before)) return { kind: 'none' };
    if (Math.max(now, before) < 20 || before < 5) return { kind: now === before ? 'same' : 'few', before };
    const z = (now - before) / Math.sqrt(now + before), pc = Math.round((now / before - 1) * 100);
    return Math.abs(z) < 1.64 || !pc ? { kind: 'same', before, pc } : { kind: z > 0 ? 'up' : 'down', before, pc };
  }
  /** Two shares (a of b): the same question. */
  function compareShare(a, b, c, d) {
    if (![a, b, c, d].every(isN) || b < 20 || d < 20) return 'few';
    const p = (a + c) / (b + d), se = Math.sqrt(p * (1 - p) * (1 / b + 1 / d)), z = se ? (a / b - c / d) / se : 0;
    return Math.abs(z) < 1.64 ? 'same' : z > 0 ? 'up' : 'down';
  }

  const DAY = 864e5;
  const when = (v) => { if (v == null || v === '') return null; const t = typeof v === 'number' ? v : Date.parse(/^\d{4}-\d\d-\d\d$/.test(v) ? `${v}T12:00:00Z` : v); return Number.isFinite(t) ? t : null; };
  function ago(v, now = Date.now()) {
    const t = when(v); if (t == null) return DASH;
    const s = Math.max(0, (now - t) / 1000);
    return s < 45 ? 'now' : s < 3600 ? `${Math.max(1, Math.round(s / 60))} min ago` : s < 86400 ? `${Math.round(s / 3600)} h ago` : s < 2 * 86400 ? 'yesterday' : `${Math.floor(s / 86400)} days ago`;
  }
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dayDate = (d) => { const p = String(d).split('-').map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2])); };
  const day = (d, week) => { if (!/^\d{4}-\d\d-\d\d/.test(String(d))) return DASH; const x = dayDate(String(d).slice(0, 10)); return `${week ? WD[x.getUTCDay()] + ' ' : ''}${x.getUTCDate()} ${MON[x.getUTCMonth()]}`; };
  const weekday = (d) => WD[dayDate(d).getUTCDay()];
  /** The Cairo day of a moment, as the server writes it. */
  const cairo = (t) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t));
  const lastDays = (n, now = Date.now()) => { const e = dayDate(cairo(now)).getTime(); return Array.from({ length: n }, (_, i) => new Date(e - (n - 1 - i) * DAY).toISOString().slice(0, 10)); };

  /** New: joined in the last 7 days. Gone quiet: not once in 7 days. Slipping: clearly fewer days than the week before. Regular: 3 days or more. */
  function status(p, now = Date.now()) {
    const d = Array.isArray(p.days) ? p.days : [], a = d.slice(0, 7).reduce((x, y) => x + y, 0), b = d.slice(7).reduce((x, y) => x + y, 0), j = when(p.joined);
    if (j != null && cairo(j) >= lastDays(7, now)[0]) return 'New';
    if (!b) return 'Gone quiet';
    if (a - b >= 2 && b <= 3) return 'Slipping';
    return b >= 3 ? 'Regular' : 'Now and then';
  }

  // ---------------------------------------------------------------------------------------------------------------- names
  const pretty = (s) => { const w = String(s || '').replace(/^~.*/, 'A sheet').replace(/\/\[[^\]]*\]/g, '').split('/').filter((x) => x && x !== 'demo').pop() || 'Home'; return (w[0].toUpperCase() + w.slice(1)).replace(/[-_]/g, ' '); };
  const AREA = { listings: 'Market', shops: 'Market', wardrobe: 'Closet', outfits: 'Looks', looks: 'Looks', home: 'Home', social: 'Friends', people: 'Friends', friends: 'Friends', account: 'You and settings', auth: 'Sign in', scanning: 'Add clothes', onboarding: 'Welcome', planning: 'Calendar', search: 'Search', notifications: 'Alerts', saved: 'Saved', wishlist: 'Saved', fitcheck: 'Fit check', business: 'For shops', owner: 'Owner pages', design: 'Small parts used everywhere', navigation: 'The bar', app: 'The app' };
  /** Where a button lives when it is on none of our pictures: from the folder its code is in. */
  const area = (f) => { const p = String(f || '').split('/'), i = p.indexOf('features'), w = i >= 0 ? p[i + 1] : p.find((x) => AREA[x]) || ''; return w ? AREA[w] || pretty(w.replace(/\.tsx?$/, '')) : 'The app'; };
  /** Names we can say "nobody taps this" about. `word`, `part` and `group` have no place of their own, so they count only once tapped. */
  const REAL = new Set(['button', 'gesture', 'box', 'sheet']);
  /** What people did, in words. An action without words here shows its own name with spaces. */
  const ACT = {
    app_opened: 'Opens the app', notification_opened: 'Comes from an alert', widget_tapped: 'Comes from the widget', welcome_viewed: 'Sees the welcome', age_answered: 'Says their age',
    account_created: 'Makes an account', onboarding_step_done: 'Finishes a welcome step', onboarding_done: 'Finishes the welcome', scan_started: 'Starts adding a piece', photo_taken: 'Takes a photo',
    cutout_accepted: 'Keeps the cut-out', cutout_retried: 'Tries the cut-out again', piece_added: 'Adds a piece', piece_deleted: 'Deletes a piece', closet_milestone: 'Reaches a closet milestone',
    home_viewed: 'Sees Home', look_shuffled: 'Shuffles a look', look_worn: 'Wears a look', look_saved: 'Saves a look', look_shared: 'Shares a look', look_planned: 'Plans a look', week_planned: 'Plans the week',
    fit_check_saved: 'Saves a fit check', market_viewed: 'Looks at the Market', product_opened: 'Opens a shop’s piece', product_saved: 'Saves a shop’s piece', buy_tapped: 'Taps Buy', listing_created: 'Puts a piece up for sale',
    profile_viewed: 'Opens a profile', person_followed: 'Follows someone', post_created: 'Posts', error_shown: 'Sees an error', permission_answered: 'Answers a permission question', scan_failed: 'The scan fails',
    usage_sharing_changed: 'Changes the sharing switch', recordings_changed: 'Changes the recording switch', language_changed: 'Changes the language', account_deleted: 'Deletes the account', listing_paid: 'Pays for a listing',
  };
  const act = (a) => ACT[a] || pretty(a);
  const TROUBLE = { crash: 'The app closed by itself', network: 'No internet', server: 'Our server did not answer', permission: 'The phone said no (camera, photos…)', validation: 'Something was filled in wrong', unknown: 'Something went wrong', slow: 'Slow to answer' };
  const trouble = (k) => TROUBLE[k] || pretty(k);

  // ------------------------------------------------------------------------------------------------------------------ map
  /** Where each page sits: column = how far from Home along the strongest walk, slot = 0..3 down the column. Same data, same places. */
  function layout(pages, edges, max = 12) {
    const size = (p) => (p.people || 0) + (p.guests || 0) + (p.views || 0) / 1e6, by = new Map(pages.map((p) => [p.s, p]));
    if (!pages.length) return { nodes: [], edges: [] };
    const start = by.get('/') || [...pages].sort((a, b) => size(b) - size(a))[0];
    const pool = new Set([...pages].filter((p) => p !== start).sort((a, b) => size(b) - size(a) || (a.s < b.s ? -1 : 1)).slice(0, max - 1).map((p) => p.s));
    const put = new Map([[start.s, { s: start.s, col: 0, slot: 1.5, from: null }]]), full = [1, 4, 4, 3], count = [1, 0, 0, 0];
    const sorted = [...edges].filter((e) => e.a !== e.b).sort((a, b) => b.n - a.n || (a.a + a.b < b.a + b.b ? -1 : 1));
    const place = (s, from) => { const d = put.get(from).col; let c = d + 1; if (d && c < 3 && count[c] >= full[c]) c++; if (c > 3 || count[c] >= full[c]) { pool.delete(s); return; } count[c]++; put.set(s, { s, col: c, slot: 0, from }); pool.delete(s); };
    for (;;) { const e = sorted.find((x) => put.has(x.a) && pool.has(x.b)); if (!e) break; place(e.b, e.a); }
    // a page nobody walked to from these stays off the map; it is still in Heatmaps
    for (let c = 1; c < 4; c++) {
      const col = [...put.values()].filter((n) => n.col === c), want = (n) => (n.from && c > 1 ? put.get(n.from).slot : 1.5);
      if (c > 1) col.sort((a, b) => want(a) - want(b) || size(by.get(b.s)) - size(by.get(a.s)));
      if (c === 1) { col.sort((a, b) => order(a.s) - order(b.s)); col.forEach((n, i) => { n.slot = i + (4 - col.length) / 2; }); continue; }
      let at = -1; col.forEach((n, i) => { n.slot = at = Math.max(at + 1, Math.min(want(n), 4 - (col.length - i))); });
    }
    return { nodes: [...put.values()], edges: sorted.filter((e) => put.has(e.a) && put.has(e.b) && put.get(e.b).col > put.get(e.a).col) };
  }
  const PLUS = '~kc7ghd'; // the sheet behind the plus in the bar ("Plus menu")
  const BAR = ['/closet', '/demo/closet', PLUS, '/discover', '/you'];
  const order = (s) => { const i = BAR.indexOf(s); return i >= 0 ? i : s[0] === '~' ? 2.2 : 9; };
  /** How the app itself is built, for the map before anybody was counted: [from, to]. Only pages that have a picture are drawn. */
  const TREE = [['/', '/closet'], ['/', PLUS], ['/', '/discover'], ['/', '/you'], ['/closet', '/demo/looks'], [PLUS, '/garment/batch'], [PLUS, '/garment/new'], ['/discover', '/demo/shop-product'], ['/you', '/demo/settings'], [PLUS, '/post'], ['/discover', '/demo/shop'], ['/demo/looks', '/demo/builder'], ['/discover', '/search']];

  /** The tree for the pages that exist: one camera page is enough (the one for many pieces first), and without the plus sheet its pages hang on Home. */
  const tree = (have) => TREE.filter(([, b]) => !(b === '/garment/new' && have.has('/garment/batch'))).map(([a, b]) => [a === PLUS && !have.has(PLUS) ? '/' : a, b]).filter(([a, b]) => have.has(a) && have.has(b));
  /** The pages of one step of a path: one page, or a list when any of them will do. */
  const pagesOf = (x) => (Array.isArray(x.s) ? x.s : x.s ? [x.s] : []);

  // --------------------------------------------------------------------------------------------------------- one visit as steps
  /** Steps of a visit: [{t (ms from the start), secs, k: look tap dead off swipe scroll act err away back leave, s, x, y, c, n, angry}]. */
  function steps(events) {
    const out = []; let s = null, last = null;
    const evs = (Array.isArray(events) ? events : []).filter((e) => Array.isArray(e) && isN(e[0])).slice().sort((a, b) => a[0] - b[0]);
    const add = (o) => { out.push((last = o)); };
    for (const e of evs) {
      const t = e[0];
      if (e[1] === 's') { s = e[2]; add({ t, k: 'look', s, open: e[3], n: 1 }); }
      else if (e[1] === 't') {
        const f = e[5] || 0, k = f & 2 ? 'off' : e[2] ? 'tap' : 'dead', same = last && last.k === k && last.s === s && last.c === e[2] && Math.abs(last.x - e[3]) < 60 && Math.abs(last.y - e[4]) < 60 && t - last.end < 2500;
        if (same) { last.n++; last.end = t; last.more.push([t, e[3], e[4]]); if (last.n >= 3 && k !== 'tap') last.angry = true; }
        else add({ t, end: t, k, s, c: e[2], x: e[3], y: e[4], held: !!(f & 1), box: !!(f & 4), n: 1, more: [[t, e[3], e[4]]] });
      } else if (e[1] === 'w') {
        if (last && last.k === 'swipe' && last.dir === e[5] && last.s === s && t - last.end < 2500) { last.n++; last.end = t; last.more.push([t, e[3], e[4], e[6]]); }
        else add({ t, end: t, k: 'swipe', s, c: e[2], x: e[3], y: e[4], dir: e[5], len: e[6], n: 1, more: [[t, e[3], e[4], e[6]]] });
      } else if (e[1] === 'd') { if (last && last.k === 'scroll' && last.s === s) { last.seen = Math.max(last.seen, e[2]); last.end = t; } else add({ t, end: t, k: 'scroll', s, seen: e[2], tall: e[3], n: 1 }); }
      else if (e[1] === 'a') add({ t, k: 'act', s, a: e[2], n: 1 });
      else if (e[1] === 'e') add({ t, k: 'err', s, e: e[2], n: 1 });
      else if (e[1] === 'b') add({ t, k: 'away', s, n: 1 });
      else if (e[1] === 'f') add({ t, k: 'back', s, n: 1 });
    }
    // the last "put the app away" is the end of the visit
    if (out.length) { const z = out[out.length - 1]; if (z.k === 'away') z.k = 'leave'; else out.push({ t: (z.end || z.t) + 1000, k: 'leave', s: z.s, n: 1 }); }
    out.forEach((o, i) => { o.secs = Math.max(0, Math.round(((out[i + 1] ? out[i + 1].t : o.t) - o.t) / 1000)); });
    return out;
  }
  /** Does this visit show the problem? Gives the moment to start watching, or null. */
  function spot(events, f) {
    const st = steps(events); let hit = null;
    const first = (fn) => { const x = st.find(fn); return x ? x.t : null; };
    if (f.type === 'dead') hit = first((x) => x.k === 'dead' && x.s === f.s && Math.abs(x.x - f.x) < 80 && Math.abs(x.y - f.y) < 60);
    else if (f.type === 'off') hit = first((x) => x.k === 'off' && x.c === f.c);
    else if (f.type === 'angry') hit = first((x) => (x.k === 'dead' || x.k === 'off') && x.angry && x.s === f.s);
    else if (f.type === 'leave') { const z = st[st.length - 1]; if (z && z.s === f.s) { const l = [...st].reverse().find((x) => x.k === 'look'); hit = l ? l.t : z.t; } }
    else if (f.type === 'slow') hit = first((x) => x.k === 'look' && x.s === f.s && x.open >= 1500);
    else if (f.type === 'err') hit = first((x) => x.k === 'err' && x.e === f.e);
    else if (f.type === 'stop') { let i = 0, at = null; for (const x of st) if (i < f.steps.length && same(x, f.steps[i])) { at = x.t; i++; } hit = i === f.at ? at : null; }
    return hit == null ? null : Math.max(0, hit - 2500);
  }
  const same = (x, p) => (p.s ? x.k === 'look' && pagesOf(p).includes(x.s) : p.c ? x.c === p.c : x.k === 'act' && x.a === p.a);

  // ------------------------------------------------------------------------------------------------------------- fix these first
  const near = (d, x, y) => Math.abs(d.x - x) < 80 && Math.abs(d.y - y) < 60;
  const per100 = (n, of) => (isN(n) && of ? Math.round((n / of) * 1000) / 10 : null);
  const LEAST = 3; // fewer people than this with the same problem is no finding
  /** d = {today, map, health, pages:{s: page answer}, paths:[{id,name,steps,labels,r}], buttons, names, page(s) → name, name(c) → name}. Best first. */
  function findings(d, most = 3) {
    const out = [], nm = d.page, big = (n, of) => share(n, of);
    const mp = (d.map && d.map.pages) || [], who = (s) => { const p = mp.find((x) => x.s === s) || {}; return (p.people || 0) + (p.guests || 0); };
    const add = (o) => out.push({ sure: o.people >= 30, ...o });
    for (const p of d.paths || []) {
      const st = (p.r && p.r.steps) || []; let worst = null;
      for (let i = 1; i < st.length; i++) { const a = st[i - 1].people, b = st[i].people, lost = a - b; if (isN(a) && isN(b) && a >= 5 && lost >= LEAST && lost / a >= 0.35 && (!worst || lost * (lost / a) > worst.w)) worst = { i, a, b, lost, w: lost * (lost / a) }; }
      if (worst) {
        const { i, a, b, lost } = worst, before = p.labels[i - 1], next = p.labels[i];
        add({ k: `stop:${p.id}:${i}`, rule: 'stop', s: (Array.isArray(p.steps[i - 1].s) ? p.at || p.steps[i - 1].s[0] : p.steps[i - 1].s) || p.at || '/', big: big(lost, a), sub: `stop before “${next}”`, title: `${p.name}: many people stop half way`, body: `${plural(a, 'person', 'people')} got to “${before}”. Only ${N(b)} went on to “${next}”.`,
          tip: p.tips && p.tips[i] ? p.tips[i] : `Make “${next}” the clearest thing on that page, and take away what is not needed before it.`, people: lost, score: lost * 1.3, was: Math.round((lost / a) * 100), find: { type: 'stop', steps: p.steps, at: i } });
      }
    }
    for (const [s, p] of Object.entries(d.pages || {})) {
      if (!p) continue;
      for (const x of (p.dead || []).slice(0, 4)) if (repeats(x))
        add({ k: `dead:${s}:${Math.round(x.x)}:${Math.round(x.y)}`, rule: 'dead', s, x: x.x, y: x.y, big: N(x.n), sub: 'taps for nothing', title: `On ${nm(s)}, people tap a spot that does nothing`, body: `${plural(x.n, 'tap', 'taps')} by ${plural(x.people, 'person', 'people')}. The red mark shows where.`, tip: 'Let this spot open what people expect, or make it look less like a button.', people: x.people, score: x.people + x.n * 0.08, was: per100(x.n, p.views), find: { type: 'dead', s, x: x.x, y: x.y } });
      for (const c of p.controls || []) if (c.off >= 5 && c.people >= LEAST)
        add({ k: `off:${s}:${c.c}`, rule: 'off', s, c: c.c, big: N(c.off), sub: 'taps when it could not be pressed', title: `People tap “${d.name(c.c)}” when it cannot be pressed`, body: `On ${nm(s)}, ${plural(c.off, 'tap', 'taps')} did nothing because the button was not ready.`, tip: 'Say next to the button what is still missing.', people: Math.min(c.people, c.off), score: c.off * 0.5, was: per100(c.off, p.views), find: { type: 'off', c: c.c } });
      if (p.angry >= 5) add({ k: `angry:${s}`, rule: 'angry', s, big: N(p.angry), sub: 'times someone tapped again and again', title: `People lose patience on ${nm(s)}`, body: `${plural(p.angry, 'time', 'times')} someone tapped the same spot three times or more, fast.`, tip: 'Show at once that the tap was felt, and check that the page answers quickly.', people: Math.min(p.angry, p.people || p.angry), score: p.angry * 0.8, was: per100(p.angry, p.views), find: { type: 'angry', s } });
    }
    for (const p of mp) {
      const n = (p.people || 0) + (p.guests || 0);
      if (p.s !== '/' && p.leave >= 35 && n >= 5 && (p.leave / 100) * n >= LEAST) add({ k: `leave:${p.s}`, rule: 'leave', s: p.s, big: p.views < MANY && isN(p.left) ? N(p.left) : `${Math.round(p.leave)}%`, sub: p.views < MANY && isN(p.left) ? 'visits ended here' : 'of visits end here', title: `Many people leave the app from ${nm(p.s)}`, body: `${plural(n, 'person', 'people')} opened it, and stayed ${time(p.secs)} on it.`, tip: 'Give this page one clear next step, so nobody is left wondering.', people: Math.round((p.leave / 100) * n), score: (p.leave / 100) * n * 0.7, was: Math.round(p.leave), find: { type: 'leave', s: p.s } });
      if (p.lag >= 1500 && n >= 5) add({ k: `slow:${p.s}`, rule: 'slow', s: p.s, big: `${(p.lag / 1000).toFixed(1)} s`, sub: 'to open', title: `${nm(p.s)} opens slowly`, body: `Half the time it takes longer than this. ${plural(n, 'person', 'people')} opened it.`, tip: 'Show the page at once and let the pictures come in after.', people: n, score: n * Math.min(1.2, p.lag / 4000), was: Math.round(p.lag), find: { type: 'slow', s: p.s } });
    }
    const visits = d.today && d.today.visits;
    for (const e of (d.health && d.health.errors) || []) { const c = compare(e.now, e.before); if (e.now >= 10 && (c.kind === 'up' || (!(e.before >= 5) && e.now >= 20))) { const w = ((d.health.errorPages || [])[0] || {}).s;
      add({ k: `err:${e.k}`, rule: 'err', s: w || '/', big: N(e.now), sub: isN(e.before) ? `times, was ${N(e.before)}` : 'times', title: `More trouble: ${trouble(e.k).toLowerCase()}`, body: w ? `Most of it happens on ${nm(w)}.` : 'It happens in more than one place.', tip: 'Open Health to see where, and compare with the last app update.', people: e.now - (e.before || 0), score: (e.now - (e.before || 0)) * 0.9, was: per100(e.now, visits && visits.now), find: { type: 'err', e: e.k } }); } }
    const b = d.today && d.today.buyTaps; if (b && compare(b.now, b.before).kind === 'down') { const s = (mp.find((p) => /product/.test(p.s)) || {}).s || '/discover';
      add({ k: 'buy', rule: 'buy', s, big: `−${Math.abs(compare(b.now, b.before).pc)}%`, sub: 'Buy taps', title: 'Fewer people tap Buy', body: `${plural(b.now, 'tap', 'taps')}, and ${N(b.before)} in the same time before.`, tip: 'Open the pieces people look at most and check the price, the sizes and that Buy is in sight.', people: b.before - b.now, score: (b.before - b.now) * 2, was: per100(b.now, visits && visits.now), find: null }); }
    if (d.names && d.buttons) { const used = new Set(d.buttons.map((x) => x.c)); let best = null;
      for (const [c, x] of Object.entries(d.names)) if (x.k === 'button' && x.s && !used.has(c)) { const n = who(x.s); if (n >= 30 && (!best || n > best.n)) best = { c, x, n }; }
      if (best) add({ k: `unused:${best.x.s}:${best.c}`, rule: 'unused', s: best.x.s, c: best.c, big: '0', sub: 'taps', title: `Nobody ${does(best.x.n)}`, body: `${plural(best.n, 'person', 'people')} saw ${nm(best.x.s)}, and not one tapped it.`, tip: 'Move it closer to the thumb, give it clearer words, or take it away.', people: best.n, score: best.n * 0.06, was: 0, find: null }); }
    out.sort((a, b2) => b2.score - a.score);
    const pick = [], skip = new Set(d.skip || []);
    for (const pass of [1, 2]) for (const o of out) if (pick.length < most && !skip.has(o.k) && !pick.includes(o) && (pass === 2 ? pick.filter((x) => x.rule === o.rule).length < 2 : !pick.some((x) => x.rule === o.rule)) && !pick.some((x) => x.s === o.s && ((x.rule === 'stop' && o.rule === 'leave') || (x.rule === 'leave' && o.rule === 'stop')))) pick.push(o);
    return pick;
  }
  /** What a ticked-off fix is measured by: what to ask the server, how to read it, and the words. Lower is better unless `more`. */
  function measure(k) {
    const [rule, s, a, b] = String(k).split(':');
    const page = (read, unit) => ({ ask: [['page', { s }]], unit, s, read: ([p]) => (p && p.views >= 20 ? read(p) : null) });
    if (rule === 'dead') return page((p) => per100((p.dead || []).filter((d) => near(d, +a, +b)).reduce((x, d) => x + d.n, 0), p.views), 'taps for nothing in 100 visits');
    if (rule === 'off') return page((p) => per100(((p.controls || []).find((c) => c.c === a) || { off: 0 }).off, p.views), 'taps when it could not be pressed, in 100 visits');
    if (rule === 'angry') return page((p) => per100(p.angry, p.views), 'angry moments in 100 visits');
    if (rule === 'leave') return page((p) => p.leave, 'in 100 leave the app here');
    if (rule === 'slow') return page((p) => p.lag, 'thousandths of a second to open');
    if (rule === 'unused') return { ...page((p) => ((p.controls || []).find((c) => c.c === a) || { taps: 0 }).taps, 'taps'), more: true };
    if (rule === 'stop') return { ask: [['path', { id: s }]], unit: 'in 100 stop here', s: null, path: s, read: ([r]) => { const x = r && r.steps; return x && x[+a] && x[a - 1].people >= 20 ? Math.round((1 - x[+a].people / x[a - 1].people) * 100) : null; } };
    if (rule === 'err') return { ask: [['health', {}], ['today', {}]], unit: 'in 100 visits', s: null, read: ([h, t]) => { const e = h && (h.errors || []).find((x) => x.k === s); return h && t && t.visits && t.visits.now >= 20 ? per100(e ? e.now : 0, t.visits.now) : null; } };
    if (rule === 'buy') return { ask: [['today', {}]], unit: 'Buy taps in 100 visits', more: true, s: null, read: ([t]) => (t && t.visits && t.visits.now >= 20 && t.buyTaps ? per100(t.buyTaps.now, t.visits.now) : null) };
    return null;
  }
  // two "in 100" numbers, each from at least this many people: is the gap bigger than luck?
  function realRate(a, n, b, m) { const p = Math.min(0.99, Math.max(0.01, (a + b) / 200)); return n > 0 && m > 0 && Math.abs(a - b) / 100 >= 1.64 * Math.sqrt(p * (1 - p) * (1 / n + 1 / m)); }
  function verdict(was, now, more) { if (!isN(was) || !isN(now)) return 'wait'; const gap = now - was, big = Math.max(Math.abs(was) * 0.2, 2); if (Math.abs(gap) < big) return 'same'; return gap < 0 === !more ? 'better' : 'worse'; }

  /** Weekly report text → blocks. Only headings, lists, bold; everything else stays plain words. */
  function blocks(text) {
    const out = []; let list = null;
    for (const raw of String(text || '').split(/\r?\n/)) {
      const l = raw.trim(), li = l.match(/^(?:[-*•]|\d+[.)])\s+(.*)/), h = l.match(/^#{1,4}\s+(.*)/);
      if (li) { if (!list) out.push((list = { k: 'ul', items: [] })); list.items.push(li[1]); continue; }
      list = null; if (!l) continue; out.push(h ? { k: 'h', t: h[1] } : { k: 'p', t: l });
    }
    return out;
  }

  /** The visits after `at` (ms), by how many people, and how many of those visits had trouble. */
  const newVisits = (vs, at) => { const list = vs.filter((v) => when(v.at) > at); return { list, people: new Set(list.map((v) => v.user)).size, bad: list.filter((v) => v.trouble || v.angry).length }; };

  Object.assign(OL, { newVisits, does, isDoing, triesTo, cap, repeats, DASH, MANY, N, isN, plural, time, share, part, compare, compareShare, when, ago, day, weekday, cairo, lastDays, status, pretty, area, REAL, act, ACT, trouble, layout, TREE, tree, pagesOf, steps, spot, findings, measure, verdict, realRate, blocks, per100 });
})(typeof window === 'undefined' ? globalThis : window);
