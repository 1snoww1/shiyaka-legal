// Outflick, live: the rooms (1 January 2027). Each room says what it needs from the server and how it looks.
//   need(st) → [[what, args], …] (the first one is a must) · view(st) → the page, or {shell, parts} when parts change alone · after(st) → drawing.
// Honesty rules used everywhere: under 100 people we show people, never a percentage; "▲ ▼" only when the change is big enough to be real;
// unknown is a dash; nothing is ever made up.
(function () {
  'use strict';
  const OL = window.OL, { $, $$, h, slot, read, peek, N, plural, time, share, part, compare, ago, day, page, control, ph, hot, face, ic, bars, spark, put } = OL;
  const NEED = [['pages', {}, 36e5], ['names', {}, 36e5], ['pictures', {}, 36e5], ['state', {}, 6e4], ['live', {}, 2e4]];
  const on = (OL.on = {}), rooms = (OL.rooms = {});
  const title = (t, p, right) => h`<div class="rh"><div><h1>${t}</h1>${p ? h`<p>${p}</p>` : ''}</div>${right || ''}</div>`;
  const empty = (t, p, btn, pics) => h`<section class="card none big">${pics ? h`<div class="fan" aria-hidden="true">${pics.map((s) => ph(s, 'mini'))}</div>` : h`<span class="walk" aria-hidden="true"><i></i><i></i><i></i></span>`}<h2>${t}</h2>${p ? h`<p>${p}</p>` : ''}${btn || ''}</section>`;
  const seg = (name, list, cur, label) => h`<div class="seg" role="group" aria-label="${label}" data-keep="${name}">${list.map(([v, t, n]) => h`<button data-set="${name}" data-v="${v}" data-f="${name}${v}" class="${String(v) === String(cur) ? 'on' : ''}" aria-pressed="${String(v) === String(cur) ? 'true' : 'false'}">${t}${OL.isN(n) ? h` <small>${N(n)}</small>` : ''}</button>`)}</div>`;
  const search = (id, v, label) => h`<input type="search" id="${id}" data-type="${id}" value="${v || ''}" placeholder="${label}" aria-label="${label}" autocomplete="off" spellcheck="false">`;
  const user = (u) => (u ? `@${u}` : 'No username yet');
  const before = () => ({ 1: 'yesterday', 7: 'the week before', 30: 'the 30 days before', 90: 'the 90 days before' })[OL.view.days];
  const period = () => ({ 1: 'today', 7: 'this week', 30: 'the last 30 days', 90: 'the last 90 days' })[OL.view.days];
  const since = (OL.since = () => (peek('state') || {}).detailSince);
  /** The first morning: the server answers, and nobody has the new update yet. */
  const soon = (OL.soon = () => { const s = peek('state'); return !!s && !s.detailSince; });
  const many = (p) => (p ? (p.people || 0) + (p.guests || 0) : null);
  /** Arrow only when it is real; otherwise what it was. */
  function delta(p, bad, today) {
    if (!p || !OL.isN(p.before)) return '';
    if (today) return h`<small class="was">${N(p.before)} yesterday</small>`;
    const c = compare(p.now, p.before);
    return c.kind === 'up' || c.kind === 'down' ? h`<span class="ch ${(c.kind === 'up') === !bad ? 'ok' : 'no'}">${c.kind === 'up' ? '▲' : '▼'} ${Math.abs(c.pc)}%</span>` : h`<small class="was">was ${N(p.before)}</small>`;
  }
  /** Taps, looks and pieces can all come from one busy person, so they get no arrow: what it was, and by how many people it is now. */
  const plain = (p, who, today) => h`<small class="was">${[who && p && p.now ? `by ${plural(who, 'person', 'people')}` : '', p && OL.isN(p.before) ? (today ? `${N(p.before)} yesterday` : `was ${N(p.before)}`) : ''].filter(Boolean).join(', ')}</small>`;
  const PEOPLE = new Set(['newPeople', 'people', 'back2']);
  const change = (t, k, one) => (PEOPLE.has(k) ? delta(t[k], false, one) : plain(t[k], (t.who || {})[k], one));
  const more = (k, n, of) => (n < of ? h`<button class="btn light more" data-more="${k}">Show more <small>${N(of - n)} left</small></button>` : '');
  /** What will be here, told as short rows: [[when or name, words], …]. */
  const coming = (rows) => h`<ul class="com">${rows.map(([a, b]) => h`<li><b>${a}</b><span>${b}</span></li>`)}</ul>`;
  const thumb = (s) => h`<span class="th">${ph(s, 'mini')}</span>`;

  // ===================================================================================================================== Today
  const KEYS = [['newPeople', 'new people', 'New people'], ['piecesAdded', 'pieces added', 'Pieces added'], ['looksWorn', 'looks worn', 'Looks worn'], ['buyTaps', 'Buy taps', 'Buy taps']];
  const ONE = { newPeople: 'new person', piecesAdded: 'piece added', looksWorn: 'look worn', buyTaps: 'Buy tap' };
  const ALL = [['people', 'People'], ['back2', 'Came on 2 days or more'], ['visits', 'Visits'], ['secs', 'Time in one visit', time], ...KEYS.map((k) => [k[0], k[2]]), ['messages', 'Messages and comments'], ['listings', 'Pieces put up for sale']];
  const pathArgs = (p) => ({ steps: p.steps });
  /** The ready-made paths. Pages and actions are the app's own fixed names; `s` may be a list, when any of those pages is the step. */
  const PATHS = () => [
    { id: 'add', at: '/garment/batch', name: 'Adding clothes with the camera', steps: [{ s: ['/garment/new', '/garment/batch'] }, { a: 'photo_taken' }, { a: 'piece_added' }], labels: ['Opens the camera', 'Takes a photo', 'Piece is in the closet'], tips: { 1: 'Say in four words what to point at, and let a tap anywhere take the photo.', 2: 'Save the piece first and ask the questions later.' } },
    { id: 'buy', at: '/demo/shop-product', name: 'Buying from a shop', steps: [{ s: '/discover' }, { a: 'product_opened' }, { a: 'buy_tapped' }], labels: ['Opens the Market', 'Opens a piece', 'Taps Buy'], tips: { 1: 'Show bigger pieces higher up in the Market.', 2: 'Keep the price, the sizes and Buy in sight without scrolling.' } },
    { id: 'wear', at: '/demo/builder', name: 'Wearing a look', steps: [{ s: '/demo/builder' }, { a: 'look_worn' }], labels: ['Opens Make a look', 'Wears it'], tips: { 1: 'Keep “Wear it” in sight while pieces change.' } },
    { id: 'signup', at: '/', name: 'Signing up', steps: [{ a: 'welcome_viewed' }, { a: 'age_answered' }, { a: 'account_created' }, { a: 'onboarding_done' }], labels: ['Sees the welcome', 'Says their age', 'Makes an account', 'Finishes the welcome'], tips: { 1: 'Show what the app does before asking anything.', 2: 'Put the fastest way to sign up first.', 3: 'Let people skip what is not needed today.' } },
    { id: 'sell', at: '/demo/listing-form', name: 'Selling a piece', steps: [{ s: '/demo/listing-form' }, { a: 'listing_created' }], labels: ['Opens the sell page', 'Puts it up for sale'], tips: { 1: 'Ask for the photo and the price only; the rest can come later.' } },
  ];
  OL.PATHS = PATHS;

  /** Fix these first: reads the details of the busiest pages once the room is on screen, then finds the best three and a visit that shows each. */
  const fix = { key: '', list: null, watch: {}, lost: new Set() }; // lost: answers the connection swallowed, asked again after half a minute
  const later = () => { fix.at = Math.min(fix.at, Date.now() - 27e4); };
  async function findFixes() {
    const key = `${OL.view.days}${OL.view.who}`, old = fix.key === key && Date.now() - fix.at < 3e5 && !fix.stale; if (old || fix.busy === key) return; fix.busy = key;
    try {
      const m = await read('map'), top = [...(m.pages || [])].filter((p) => many(p) > 0).sort((a, b) => many(b) - many(a)).slice(0, 10), P = PATHS();
      let gaps = 0; const ok = (x) => x.then((v) => v, (e) => { if (e.kind === 'locked') throw e; gaps++; return null; });
      const [pgs, rs, health, buttons, today, done] = await Promise.all([Promise.all(top.map((p) => ok(read('page', { s: p.s }, 3e5)))), Promise.all(P.map((p) => ok(read('path', pathArgs(p), 3e5)))), ok(read('health', {}, 3e5)), ok(read('buttons', {}, 3e5)), ok(read('today')), ok(read('done', {}, 3e5))]);
      if (key !== `${OL.view.days}${OL.view.who}`) return;
      const d = { map: m, today, health, buttons: since() ? buttons : null, names: peek('names'), page, name: control, pages: Object.fromEntries(top.map((p, i) => [p.s, pgs[i]])), paths: P.map((p, i) => ({ ...p, r: rs[i] })), skip: (done || []).map((x) => x.k) };
      fix.list = OL.findings(d); fix.key = key; fix.at = Date.now(); fix.stale = false; if (gaps) later(); for (const k of fix.lost) delete fix.watch[k]; fix.lost.clear(); OL.render(); lookForVisits(key);
    } catch { if (fix.key !== key) { fix.list = null; fix.failed = key; OL.render(); } } finally { fix.busy = null; }
  }
  async function lookForVisits(key) {
    let gone = false; const miss = () => { gone = true; return null; }, vs = await read('visits', {}, 3e5).catch(miss);
    for (const f of fix.list || []) {
      if (!f.find || fix.watch[key + f.k] !== undefined) { if (!f.find) fix.watch[key + f.k] = null; continue; }
      const rank = (v) => (f.rule === 'leave' ? (v.end === f.s ? 0 : 9) : f.rule === 'dead' ? -(v.dead || 0) : f.rule === 'angry' ? -(v.angry || 0) : f.rule === 'err' || f.rule === 'slow' ? -(v.trouble || 0) : 0);
      let hit = null; if (vs) gone = false;
      for (const v of [...(vs || [])].sort((a, b) => rank(a) - rank(b)).slice(0, 10)) { const x = await read('visit', { v: v.v }, 36e5).catch(miss), at = x && OL.spot(x.events, f.find); if (at != null) { hit = { v: v.v, at }; break; } }
      fix.watch[key + f.k] = hit; if (!hit && gone) { fix.lost.add(key + f.k); later(); } if (key === fix.key) OL.render();
    }
    if (key === fix.key) OL.render();
  }
  function fixCards(n = 9) {
    const key = `${OL.view.days}${OL.view.who}`, head = (x) => h`<div class="hd2"><h2>${n === 1 ? 'Fix this first' : 'Fix these first'}</h2>${x || ''}</div>`;
    if (fix.failed === key && fix.key !== key) return h`${head()}<section class="card soft">This part did not load. <button class="lk" data-do="refix">Try again</button></section>`;
    if (fix.key !== key) return h`${head()}<div class="fx">${[0, 1, 2].map(() => h`<div class="card fix sk"><i></i><div><i></i><i></i><i></i></div></div>`)}</div>`;
    if (!fix.list.length) return h`${head()}<section class="card soft">${since() ? `Nothing stands out ${period()}. Something shows up here as soon as at least 3 people hit the same problem.` : 'This fills by itself when taps start to come in: where people stop, tap for nothing, or leave.'}</section>`;
    return h`${head()}<div class="fx">${fix.list.slice(0, n).map((f) => { const w = fix.watch[key + f.k];
      return h`<article class="card fix" data-k="${f.k}"><button class="shot" data-page="${f.s}" data-mode="${f.rule === 'dead' ? 'dead' : 'taps'}" aria-label="Open the heatmap of ${page(f.s)}">${ph(f.s, 'mini', f.rule === 'dead' ? h`<i class="mark" data-css="left:${f.x / 10}%;top:${f.y / 10}%"></i>` : '')}</button><div><p class="big">${f.big}<small>${f.sub}</small></p><h3>${f.title}</h3><p>${f.body}</p><p class="do"><b>Try this:</b> ${f.tip}</p>${f.sure ? '' : h`<p class="few">Early sign: only ${plural(f.people, 'person', 'people')} so far.</p>`}<div class="acts">${w === undefined ? h`<span class="btn light wait2">Looking for a visit…</span>` : w ? h`<button class="btn" data-visit="${w.v}" data-at="${w.at}">${ic('play', 1)}Watch it happen</button>` : ''}<button class="btn light" data-done="${f.k}" data-was="${f.was}">${ic('check')}Done</button></div></div></article>`; })}</div>${fix.list.length > n ? h`<button class="btn light more" data-act="p2fix">Show ${N(fix.list.length - n)} more</button>` : ''}`;
  }
  on.refix = () => { fix.failed = ''; fix.key = ''; findFixes(); OL.render(); };
  on.done = async (b) => { b.disabled = true; try { await OL.write('done', { k: b.dataset.done, was: OL.isN(+b.dataset.was) ? +b.dataset.was : null }); OL.forget('done'); await read('done'); fix.stale = true; OL.toast('Good. We will tell you whether it helped.'); findFixes(); OL.render(); } catch { b.disabled = false; OL.toast('That was not saved. Try again.'); } };
  on.undone = async (b) => { b.disabled = true; try { await OL.write('undone', { k: b.dataset.k }); OL.forget('done'); await read('done'); fix.stale = true; findFixes(); OL.render(); } catch { b.disabled = false; OL.toast('That was not saved. Try again.'); } };
  const did = {}; // what each ticked-off fix measures now, only days after the tick
  function fixedList() {
    const ds = peek('done') || []; if (!ds.length) return '';
    return h`<h2>What you fixed</h2><section class="card did">${ds.map((d) => { const m = OL.measure(d.k), t = OL.when(d.at), days = t == null ? 0 : Math.floor((Date.now() - t) / 864e5), key = d.k + days; if (!m) return '';
      const P = m.path && PATHS().find((p) => p.id === m.path), rule = d.k.split(':')[0], name = { dead: 'Taps for nothing', off: 'A button that could not be pressed', angry: 'Losing patience', leave: 'Leaving from here', slow: 'Opens slowly', unused: 'Nobody tapped it', stop: 'Stopping half way', err: 'Trouble', buy: 'Buy taps' }[rule];
      if (days >= 2 && did[key] === undefined) { did[key] = 'wait'; Promise.all(m.ask.map(([w, a]) => read(w, { ...(w === 'path' ? pathArgs(P || { steps: [] }) : a), days: Math.min(30, days) }, 36e5))).then((r) => { did[key] = { now: m.read(r) }; OL.render(); }, () => { did[key] = { now: null }; OL.render(); }); }
      const x = did[key], now = x && x !== 'wait' ? x.now : null, v = days < 2 ? 'soon' : OL.verdict(d.was, now, m.more), fmt = (n) => (rule === 'slow' && OL.isN(n) ? `${(n / 1000).toFixed(1)} s` : N(n)), unit = rule === 'slow' ? 'to open' : m.unit;
      return h`<div>${m.s || (P && P.at) ? thumb(m.s || P.at) : h`<span class="th"></span>`}<span class="nm"><b>${name}${m.s ? `, ${page(m.s)}` : P ? `, ${P.name.toLowerCase()}` : rule === 'err' ? `: ${OL.trouble(d.k.split(':')[1]).toLowerCase()}` : ''}</b><small>Ticked ${day(OL.cairo(t || Date.now()))}</small></span><span class="nowwas">${OL.isN(now) ? h`<b>${fmt(d.was)}</b><i>→</i><b>${fmt(now)}</b>` : h`<b>${fmt(d.was)}</b>`}<small>${unit}</small></span><span class="st ${{ better: 's1', worse: 's3', same: '', soon: '', wait: '' }[v]}">${{ better: 'It helped', worse: 'Worse now', same: 'No change yet', soon: 'Too early to tell', wait: 'Too few to tell yet' }[v]}</span><button class="btn light ico" data-act="undone" data-k="${d.k}" aria-label="Take the tick away">${ic('x')}</button></div>`; })}</section>`;
  }

  const liveRow = (r) => { const isAct = r.last && OL.ACT[r.last], what = isAct ? OL.act(r.last).toLowerCase() : r.last ? OL.does(control(r.last)) : 'is looking'; return h`<li><button ${r.user ? h`data-person="${r.user}"` : h`data-page="${r.page}"`}>${face(r.u)}<span><b>${r.u ? user(r.u) : 'Someone'}</b> ${what}<small>${page(r.page)}</small></span><small>${ago(r.at)}</small></button></li>`; };
  const WHEN = [['Within a minute', 'Someone opens the new update, and shows up here with the page they are on.'], ['After their visit', 'The map starts to move, and you can watch the visit again.'], ['After a few days', '“Fix these first” tells you where people stop, tap for nothing or leave.'], ['On Sunday', 'Your first written report.']];
  const quietNow = () => { const vs = peek('visits') || [], seen = (peek('state') || {}).lastSeen; return soon() ? h`<h4>What starts to appear, and when</h4>${coming(WHEN)}` : h`<p class="quiet">${seen ? `The last visit was ${ago(seen)}.` : 'People appear here within a minute of opening the app.'}</p>${vs.length ? h`<h4>The last visits</h4><div class="vs">${vs.slice().sort((a, b) => OL.when(b.at) - OL.when(a.at)).slice(0, 4).map((v) => visitRow(v, null, 1))}</div>` : ''}`; };
  const livePart = () => { const l = peek('live'); return h`<div class="hd"><h3><i class="puls${l && l.now ? '' : ' off'}"></i>${soon() ? 'Who is in the app now' : l ? (l.now ? `${N(l.now)} in the app now` : 'Nobody in the app right now') : 'In the app now'}</h3></div>${l && l.rows && l.rows.length ? h`<ul data-keep="live">${l.rows.slice(0, 6).map(liveRow)}</ul>` : quietNow()}`; };
  const mapOpt = {};
  const mapArgs = (st) => (st.day ? { day: st.day } : {});
  const dayBar = (st) => { const n = OL.view.days; if (n === 1) return h`<div class="days"><b>Today, hour by hour it fills up</b></div>`; const ds = OL.lastDays(n);
    if (n === 7) return h`<div class="days" role="group" aria-label="Day" data-keep="days"><button class="pl" data-act="playdays" aria-label="Play the days">${ic(st.playing ? 'pause' : 'play', !st.playing)}</button><button data-set="day" data-v="" data-f="day" class="${st.day ? '' : 'on'}" aria-pressed="${st.day ? 'false' : 'true'}">All week</button>${ds.map((d) => h`<button data-set="day" data-v="${d}" data-f="day${d}" class="${st.day === d ? 'on' : ''}" aria-pressed="${st.day === d ? 'true' : 'false'}">${OL.weekday(d)}</button>`)}</div>`;
    const i = st.day ? ds.indexOf(st.day) : -1; return h`<div class="days" role="group" aria-label="Day"><button class="pl" data-act="playdays" aria-label="Play the days">${ic(st.playing ? 'pause' : 'play', !st.playing)}</button><button data-set="day" data-v="" data-f="day" class="${st.day ? '' : 'on'}" aria-pressed="${st.day ? 'false' : 'true'}">All ${n} days</button><input type="range" id="dayr" min="0" max="${n - 1}" value="${i < 0 ? n - 1 : i}" aria-label="One day" aria-valuetext="${st.day ? day(st.day, 1) : 'All days'}"><b class="dlab">${st.day ? day(st.day, 1) : 'Slide to one day'}</b></div>`; };
  const ends = (p) => (OL.isN(p.left) && p.views < 100 ? (p.left ? `${plural(p.left, 'visit', 'visits')} ended here.` : 'Nobody left from here.') : OL.isN(p.leave) ? `${Math.round(p.leave)}% leave from here.` : '');
  function side(st) {
    const s = st.sel || '/', m = peek('map', mapArgs(st)) || peek('map') || {}, p = (m.pages || []).find((x) => x.s === s), pg = peek('page', { s }), w = (fix.key === `${OL.view.days}${OL.view.who}` && fix.list || []).find((f) => f.s === s), next = (m.edges || []).filter((e) => e.a === s && e.b !== s).sort((a, b) => b.n - a.n).slice(0, 3), cs = (st.day ? [] : (pg && pg.controls) || []).filter((c) => c.taps > 0).sort((a, b) => b.taps - a.taps).slice(0, 4);
    if (soon()) return h`${hot('side', s, pg, 'taps', 'tallp')}<div><h3>${page(s)}</h3><p>This card fills when people open the page:</p>${coming([['People', 'who opened it, and for how long'], ['Taps', 'the buttons they use most'], ['Next', 'the page they go to after'], ['Leaving', 'how many close the app here']])}<button class="btn" data-page="${s}">Open the heatmap</button></div>`;
    return h`${hot('side', s, st.day ? null : pg, 'taps')}<div><h3>${page(s)}</h3><p>${p ? h`${plural(p.people, 'person', 'people')}${p.guests ? h`, and ${plural(p.guests, 'visit', 'visits')} without a name` : ''}. ${OL.isN(p.secs) ? `${time(p.secs)} each. ` : ''}${ends(p)}` : !peek('map') ? 'The numbers of this page did not load.' : 'Nobody opened it in this time.'}</p>${w ? h`<p class="warn">${w.title}</p>` : ''}${cs.length ? h`<h4>Most tapped</h4><ol>${cs.map((c) => h`<li>${control(c.c)}<b>${N(c.taps)}</b></li>`)}</ol>` : ''}${next.length ? h`<h4>Where they go next</h4><ol>${next.map((e) => h`<li>${page(e.b)}<b>${N(e.n)}</b></li>`)}</ol>` : ''}<button class="btn" data-page="${s}">Open the heatmap</button></div>`;
  }
  /** When you last looked, in this browser. A new look starts after half an hour away. */
  const look = () => { const now = Date.now(), p = OL.prefs; if (p.seen && now - p.seen > 18e5) OL.setPref('look', p.seen); if (!p.seen || now - p.seen > 6e4) OL.setPref('seen', now); return p.look || 0; };
  const fresh = () => { const at = look(); return at && at > Date.now() - OL.view.days * 864e5 ? { at, ...OL.newVisits(peek('visits') || [], at) } : null; };
  const sinceLook = () => { const f = fresh(); if (!f || !f.list.length) return ''; const n = f.list.length; return h`<button class="card newv" data-act="newvisits"><span><b>Since you last looked</b><small>${ago(f.at)}</small></span><span class="nv">${n >= 60 ? '60 or more visits' : plural(n, 'visit', 'visits')} by ${plural(f.people, 'person', 'people')}${f.bad ? h`, <i class="red"></i>${N(f.bad)} ran into trouble` : ''}</span><em>Watch</em></button>`; };
  on.newvisits = () => { const f = fresh(); if (f && f.list.length) OL.go('replay', { vf: 'new', visit: f.list[0].v }); };
  const mapParts = (st) => ({ days: dayBar(st), side: st.day && !peek('map', mapArgs(st)) ? undefined : side(st),
    key: !peek('map') ? '' : mapOpt.empty ? h`<p class="lgd">${soon() ? 'People start walking here with the first visits.' : `Nobody opened a page ${period()}.`}</p>` : h`<p class="lgd"><i class="d"></i>people moving on<i class="d r"></i>people leaving<span>From recorded visits. One dot is ${mapOpt.per > 1 ? `about ${N(mapOpt.per)} moves` : 'one move'}</span></p>` });
  rooms.today = {
    name: 'Today',
    need: (st) => [['today', { days: 7 }, 2e4], ['today', {}, 2e4], ['map', {}, 6e4], ['live', {}, 1e4], ['visits', {}, 6e4], ['done', {}, 3e5], ['page', { s: st.sel || '/' }, 6e4], ...(st.day ? [['map', { day: st.day }, 6e4]] : [])],
    late: () => { findFixes(); },
    live: [['live', {}, 1], ['today', { days: 7 }, 15e3], ['today', {}, 15e3], ['map', {}, 6e4], ['visits', {}, 6e4], ['state', {}, 15e3]],
    view: (st) => {
      const w = peek('today', { days: 7 }) || {}, t = peek('today') || {}, one = OL.view.days === 1, b = w.back2 || {}, p = w.people || {};
      const head = !OL.isN(p.now) ? h`<h1>Your app, live</h1>` : !p.now ? h`<h1>Nobody opened the app in the last 7 days</h1>` : h`<h1><b>${share(b.now, p.now)}</b>${p.now < OL.MANY ? '' : ' of'} people opened the app on 2 days or more this week</h1>`;
      const was = OL.isN(b.before) && p.before ? h`<p class="hwas">${share(b.before, p.before)} the week before</p>` : '';
      const few = !one && (t.people || {}).now > 0 && t.people.now < 30;
      const rows = (one ? w : t).perDay || [], words = one || OL.view.days === 7 ? ['this week', 'the week before', 'the week before'] : [period(), before(), 'before'];
      return { shell: h`<div data-r="head"></div><div data-r="newv"></div><div class="mapw"><section class="mapc" aria-label="The map of your app"><div data-r="days"></div><div id="map" data-keep="map"></div><div data-r="key"></div></section><aside id="side" data-r="side" aria-label="The page you picked"></aside></div><div data-r="fixes"></div><div class="two"><section class="card" data-r="chart"></section><section class="card live" data-r="live" aria-live="off"></section></div><div data-r="nums"></div><div data-r="fixed"></div>`,
        parts: {
          head: h`<div class="mhd"><div>${head}${was}</div><div class="keys">${KEYS.map(([k, n]) => h`<span><b>${N((t[k] || {}).now)}</b> <i>${(t[k] || {}).now === 1 ? ONE[k] : n}</i> ${change(t, k, one)}</span>`)}${few ? h`<small class="kn">Small numbers: one busy person can move them.</small>` : ''}</div></div>`,
          newv: sinceLook(), ...mapParts(st), fixes: fixCards(),
          chart: h`<div class="hd"><h3>People each day</h3><p class="lg"><span><i class="a"></i>${words[0][0].toUpperCase() + words[0].slice(1)}</span><span><i class="b"></i>${words[1][0].toUpperCase() + words[1].slice(1)}</span></p></div>${rows.length ? h`<div class="chart" tabindex="0" ${slot('ppl', [rows, innerWidth], (e) => OL.people(e, rows, words))}></div><details class="tab"><summary>Show the numbers</summary><div class="tw"><table><thead><tr><th>Day</th><th>People</th><th>Before</th></tr></thead><tbody>${[...rows].reverse().map((r) => h`<tr><th>${day(r.d, 1)}</th><td>${N(r.people)}</td><td>${N(r.before)}</td></tr>`)}</tbody></table></div></details>` : h`<p class="quiet">No days to show yet.</p>`}`,
          live: livePart(),
          nums: h`<h2>All the numbers</h2><div class="tl five">${ALL.map(([k, n, f]) => { const x = t[k] || {}; return h`<section class="card tile"><p>${n}</p><b class="num">${(f || N)(x.now)}</b><span class="sub">${k === 'secs' ? (OL.isN(x.before) ? h`<small class="was">${one ? '' : 'was '}${time(x.before)}${one ? ' yesterday' : ''}</small>` : '') : change(t, k, one)}${soon() && !OL.isN(x.now) ? h`<small class="was">starts with the new update</small>` : ''}</span>${one ? '' : spark(x.days)}</section>`; })}</div>`,
          fixed: fixedList(),
        } };
    },
    after: (st) => { const el = $('#map'); if (!el || (st.day && !peek('map', mapArgs(st)))) return; const base = peek('map'); if (!base) { if (OL.failed('map')) { el.style.height = ''; el.classList.remove('tall'); put(el, h`<p class="lost">The map did not load. <button class="lk" data-act="again">Try again</button></p>`); } return; }
      const m = peek('map', mapArgs(st)) || base, per = mapOpt.per, e = mapOpt.empty; OL.map(el, m, base, st.sel || '/', mapOpt); OL.here((peek('live') || {}).rows); if (per !== mapOpt.per || e !== mapOpt.empty) OL.render(); },
  };
  let playT = 0;
  on.playdays = () => { const st = OL.st, ds = OL.lastDays(OL.view.days); clearTimeout(playT); if (st.playing) { st.playing = false; OL.render(); return; } st.playing = true; let i = 0; const go = async () => { if (!st.playing || OL.st !== st || st.room !== 'today') return; if (i >= ds.length) { st.playing = false; st.day = ''; OL.render(); return; } const d = ds[i++]; await read('map', { day: d }).catch(() => {}); if (!st.playing || OL.st !== st) return; st.day = d; OL.render(); playT = setTimeout(go, ds.length > 7 ? 450 : 1100); }; go(); };

  // ===================================================================================================================== Replay
  const story = (v) => (v.trouble ? 'Ran into trouble' : v.angry ? 'Tapped again and again' : v.dead >= 3 ? `${N(v.dead)} taps for nothing` : typeof v.end === 'string' && v.end ? `Left from ${page(v.end)}` : 'One visit');
  const visitRow = (v, cur, who) => h`<button class="pick${v.v === cur ? ' on' : ''}" data-visit="${v.v}" data-f="v${v.v}">${who ? face(v.u) : ''}<span><b>${story(v)}</b><small>${who ? `${user(v.u)} · ` : ''}${ago(v.at)} · ${time(v.secs)}</small><small>${plural(v.pages, 'page', 'pages')}, ${plural(v.taps, 'tap', 'taps')}</small></span>${v.trouble || v.angry ? h`<i class="red" title="Trouble"></i>` : ''}</button>`;
  OL.bits = { visitRow, mapParts, fixes: (n) => (fix.list && fix.list.length ? fixCards(n) : '') }; // for the phone page
  rooms.replay = {
    name: 'Replay',
    need: (st) => [['visits', {}, 6e4], ...(st.visit ? [['visit', { v: st.visit }, 36e5]] : [])],
    fix: (st) => { const vs = peek('visits') || []; if (!st.visit && vs.length) { st.visit = vs[0].v; return true; } return false; },
    view: (st) => {
      const vs = peek('visits') || [], x = st.visit && peek('visit', { v: st.visit }), nw = fresh(), f = st.vf === 'new' && !(nw && nw.list.length) ? 'all' : st.vf || 'all', list = vs.filter((v) => (f === 'bad' ? v.trouble || v.angry || v.dead >= 3 : f === 'long' ? v.secs >= 120 : f === 'new' ? nw.list.includes(v) : true));
      if (!vs.length && !st.visit) return h`${title('Replay', 'Watch one visit again, step by step, on your own pages.')}${empty('No visits to watch yet', since() ? `Nobody with an account opened the app ${period()}. Try a longer time.` : 'The first ones appear as people get the new update. You will see each page they opened, every tap, and where they got stuck.', '', ['/closet', '/', '/discover'])}`;
      return { shell: h`<div data-r="rt"></div><div class="rp"><div data-r="rlist" class="list"></div><div data-r="stage" class="stagew"></div><div data-r="steps" class="steps"></div></div>`, parts: {
        rt: title('Replay', 'Watch one visit again, step by step, on your own pages.'),
        rlist: h`${seg('vf', [['all', 'All'], ...(nw && nw.list.length ? [['new', 'New']] : []), ['bad', 'Trouble'], ['long', 'Long']], f, 'Which visits')}<div class="picks" data-keep="picks">${list.map((v) => visitRow(v, st.visit, 1))}${list.length ? '' : h`<p class="quiet">None like that.</p>`}</div>`,
        stage: x ? h`<div class="stage" ${slot('play', [st.visit, x.events && x.events.length], (e) => OL.player.open(e, x, st))}></div>` : h`<div class="stage"><div class="ph nopic"><span class="wire"><b>Loading…</b><i></i><i></i></span></div></div>`,
        steps: x ? h`<div ${slot('steps', [st.visit, x.events && x.events.length], (e) => OL.player.list(e, x))}></div>` : '',
      } };
    },
  };

  // =================================================================================================================== Heatmaps
  const known = () => { const m = (peek('map') || {}).pages || [], by = new Map(m.map((p) => [p.s, p])); for (const p of OL.pics()) if (!by.has(p.s)) by.set(p.s, { s: p.s }); return [...by.values()].filter((p) => p.s && !(p.s[0] === '~' && !many(p) && !OL.info(p.s))).sort((a, b) => (many(b) || 0) - (many(a) || 0) || (OL.info(b.s) ? 1 : 0) - (OL.info(a.s) ? 1 : 0)); };
  rooms.pages = {
    name: 'Heatmaps',
    need: (st) => [['map', {}, 6e4], ...(st.page ? [['page', { s: st.page }, 6e4]] : [])],
    fix: (st) => { if (!st.page) { const k = known(); st.page = k.length ? k[0].s : '/'; return true; } return false; },
    view: (st) => {
      const s = st.page || '/', p = peek('page', { s }), q = (st.hq || '').toLowerCase(), all = known(), list = all.filter((x) => !q || page(x.s).toLowerCase().includes(q)), mode = st.mode || 'taps', c = ((p && p.controls) || []).slice().sort((a, b) => b.taps - a.taps), dead = ((p && p.dead) || []).slice().sort((a, b) => b.n - a.n), sw = (p && p.swipes) || {}, swipes = [['l', 'Left'], ['r', 'Right'], ['u', 'Up'], ['d', 'Down']].filter(([k]) => sw[k]);
      const spots = (OL.info(s) && peek('pictures', { s }) || {}).spots || null, out = spots && c.filter((x) => x.taps && !spots[x.c]).length;
      const n = st.more_c || 12, bads = dead.filter(OL.repeats), stray = p && (dead.length > bads.length || (p.angry > 0 && p.angry < 5)), side = (d) => `${d.y < 250 ? 'near the top' : d.y > 750 ? 'near the bottom' : 'in the middle'}${d.x < 300 ? ', left' : d.x > 700 ? ', right' : ''}`;
      return { shell: h`<div data-r="ht"></div><div data-r="thumbs"></div><div class="pg"><div data-r="pic"></div><div class="card inf" data-r="inf"></div></div>`, parts: {
        ht: title('Heatmaps', `Every page, and what fingers do on it ${period()}.`, h`<div class="find1">${search('hq', st.hq, 'Find a page')}</div>`),
        thumbs: h`<div class="thumbs" data-keep="thumbs">${list.map((x) => h`<button data-page="${x.s}" data-f="t${x.s}" class="${x.s === s ? 'on' : ''}" aria-pressed="${x.s === s ? 'true' : 'false'}">${ph(x.s, 'mini')}<b>${page(x.s)}</b>${soon() ? '' : h`<small>${many(x) == null ? OL.DASH : N(many(x))}</small>`}</button>`)}${list.length ? '' : h`<p class="quiet">No page with that name.</p>`}</div>`,
        pic: h`${seg('mode', [['taps', 'Taps'], ['dead', 'For nothing'], ['down', 'How far down']], mode, 'What to show')}<div id="heatpic">${hot('heat', s, p, mode, '', true)}</div>${mode === 'taps' && p && p.views ? h`<p class="ramp">Few taps<i></i>Many</p><p class="nt">The warm spot covers the whole button, not the exact finger.</p>` : mode === 'dead' && p && p.dead && p.dead.length ? h`<p class="nt">Red is the place on the phone’s screen. If someone had scrolled, other things were there: watch their visit to be sure.</p>` : ''}`,
        inf: soon() ? h`<h2>${page(s)}</h2><p class="quiet">This page starts to fill as people get the new update:</p>${coming([['Taps', 'warm spots on the picture, and the buttons in order'], ['For nothing', 'red marks where people tap and nothing happens'], ['How far down', 'how much of the page people really see'], ['Time', 'how long they stay, and how many leave from here']])}` : h`<h2>${page(s)}</h2><div class="f4"><p><b class="num">${p ? N(p.people) : '–'}</b>people</p><p><b class="num">${p ? N(p.views) : '–'}</b>times opened</p><p><b class="num">${p ? time(p.secs) : '–'}</b>on the page</p><p class="${p && p.leave >= 50 && p.views >= 20 ? 'bad' : ''}"><b class="num">${!p ? '–' : p.views < 100 ? N(p.left) : OL.isN(p.leave) ? `${Math.round(p.leave)}%` : '–'}</b>${p && p.views < 100 ? 'visits ended here' : 'leave here'}</p><p class="${p && p.lag >= 1500 ? 'bad' : ''}"><b class="num">${p && OL.isN(p.lag) ? `${(p.lag / 1000).toFixed(1)} s` : '–'}</b>to open</p></div>
          ${p && p.guests ? h`<p class="quiet">Plus ${plural(p.guests, 'visit', 'visits')} without a name: under 18, or not signed in.</p>` : ''}
          ${bads.length || stray || (p && p.angry >= 5) ? h`<h3>Taps for nothing</h3>${bads.slice(0, 4).map((d) => h`<button class="warn${st.dead === `${d.x},${d.y}` ? ' on' : ''}" data-dead="${d.x},${d.y}" data-f="d${d.x},${d.y}" aria-pressed="${st.dead === `${d.x},${d.y}` ? 'true' : 'false'}"><span><b>${plural(d.n, 'tap', 'taps')}</b> by ${plural(d.people, 'person', 'people')}, ${side(d)}</span><small>Show the spot</small></button>`)}${p.angry >= 5 ? h`<p class="warn">Tapped again and again, fast: <b>${plural(p.angry, 'time', 'times')}</b></p>` : ''}${stray ? h`<p class="quiet">${bads.length ? 'Plus a few stray taps, nothing that repeats.' : 'A few stray taps, nothing that repeats.'}</p>` : ''}` : ''}
          <h3>Most tapped</h3>${c.length ? h`${bars(c.slice(0, n).map((x) => ({ n: control(x.c), v: x.taps, sub: `${plural(x.people, 'person', 'people')}${x.off >= 5 ? `, ${plural(x.off, 'tap', 'taps')} when it could not be pressed` : ''}`, attrs: h`data-spot="${x.c}" data-f="s${x.c}"` })))}${more('c', n, c.length)}${out ? h`<p class="quiet">${plural(out, 'button is', 'buttons are')} not on this picture, because it shows only sometimes.</p>` : ''}` : h`<p class="quiet">${!p ? (OL.failed('page', { s }) ? 'The details of this page did not load. Nothing is lost.' : 'Loading…') : since() ? 'No taps on this page in this time.' : 'Taps start to appear as people get the new update.'}</p>`}
          ${swipes.length ? h`<h3>Swipes</h3><div class="sws">${swipes.map(([k, t]) => h`<span><b>${N(sw[k])}</b> ${t.toLowerCase()}</span>`)}</div>` : ''}`,
      } };
    },
    after: (st) => { const b = $('#heatpic .ph'); if (!b || !st.spot) return; const go = () => OL.outline($('#heatpic'), st.page, st.spot); if (b.classList.contains('has')) go(); else b.addEventListener('pic', go); },
  };

  // ==================================================================================================================== Buttons
  rooms.buttons = {
    name: 'Buttons',
    need: () => [['buttons', {}, 6e4], ['map', {}, 6e4]],
    view: (st) => {
      const used = peek('buttons') || [], names = peek('names') || {}, by = new Map(), q = (st.bq || '').toLowerCase(), f = st.bf || (since() || used.length ? 'all' : 'none'), pf = st.bp || '';
      for (const b of used) { const k = `${b.c}|${b.s}`; by.set(k, { ...b, n: control(b.c), at: b.s }); }
      const tapped = new Set(used.map((b) => b.c)), never = []; for (const c in names) { const x = names[c]; if (OL.REAL.has(x.k) && !tapped.has(c)) never.push({ c, s: x.s, n: x.n, taps: 0, people: 0, before: null, f: x.f, at: x.s }); }
      const rows = [...by.values()], move = rows.map((b) => ({ ...b, m: b.people >= 5 ? compare(b.taps, b.before) : { kind: 'few' } })), up = move.filter((b) => b.m.kind === 'up').sort((a, b) => b.m.pc - a.m.pc), down = move.filter((b) => b.m.kind === 'down').sort((a, b) => a.m.pc - b.m.pc);
      const open = never.filter((b) => b.s && many(pageOf(b.s)) > 0), pict = never.filter((b) => b.s && OL.info(b.s));
      const big = [...new Set(OL.TREE.flat())], first = (s) => (big.includes(s) ? big.indexOf(s) : 99);
      never.sort((a, b) => (b.s ? 1 : 0) - (a.s ? 1 : 0) || (many(pageOf(b.s)) || 0) - (many(pageOf(a.s)) || 0) || (a.n < b.n ? -1 : 1));
      let list = { all: move.sort((a, b) => b.taps - a.taps), up, down, none: q || pf ? never : open.sort((a, b) => (many(pageOf(b.s)) || 0) - (many(pageOf(a.s)) || 0) || (a.n < b.n ? -1 : 1)) }[f]; const top = Math.max(1, ...move.map((b) => b.taps));
      const ps = [...new Set([...used.map((b) => b.s), ...never.map((b) => b.s)].filter(Boolean))].sort((a, b) => (page(a) < page(b) ? -1 : 1));
      if (pf) list = list.filter((b) => b.s === pf); if (q) list = list.filter((b) => `${b.n} ${b.s ? page(b.s) : OL.area(b.f)}`.toLowerCase().includes(q));
      const n = st.more_b || 60, tip = { up: 'Nothing is clearly going up yet.', down: 'Nothing is clearly going down.', none: 'Every button on the pages people opened was tapped.', all: since() ? 'No taps in this time.' : 'Taps start to appear as people get the new update.' }[f];
      const none = soon() && !used.length; if (none) list = (q || pf ? never : pict.sort((a, b) => first(a.s) - first(b.s) || page(a.s).localeCompare(page(b.s)) || a.n.localeCompare(b.n))).filter((b) => (!pf || b.s === pf) && (!q || `${b.n} ${b.s ? page(b.s) : OL.area(b.f)}`.toLowerCase().includes(q)));
      return h`${title('Buttons', !none ? `${N(rows.length)} buttons were tapped ${period()}. On the pages people opened, ${N(open.length)} were not.` : `The buttons on your pages. Soon you see which ones people use, and which ones nobody touches.`)}<div class="tools">${none ? '' : seg('bf', [['all', 'Most used', rows.length], ['up', 'Going up', up.length], ['down', 'Going down', down.length], ['none', 'Not tapped', open.length]], f, 'Which buttons')}${search('bq', st.bq, 'Find a button')}<select id="bp" data-type="bp" aria-label="On which page"><option value="">Every page</option>${ps.map((s) => h`<option value="${s}" ${s === pf ? h`selected` : ''}>${page(s)}</option>`)}</select></div>
      ${list.length ? h`<div class="card bt${none ? ' all' : ''}">${list.slice(0, n).map((b) => h`<button ${b.s ? h`data-page="${b.s}" data-spotc="${b.c}"` : h`data-nopage="1"`} data-f="b${b.c}${b.s}">${h`<span class="crop" data-crop="${b.s || ''}|${b.c}"></span>`}<span class="nm"><b>${b.n}</b><small>${b.s ? page(b.s) : OL.area(b.f || (names[b.c] || {}).f)}</small></span>${none ? '' : h`<i class="bar"><u data-css="width:${(b.taps / top) * 100}%"></u></i><span class="ct"><b>${N(b.taps)}</b><small>${b.taps ? plural(b.people, 'person', 'people') : 'people'}</small></span><span class="mv">${b.taps ? (b.people >= 5 ? delta({ now: b.taps, before: b.before }) : plain({ now: b.taps, before: b.before })) : ''}</span>`}</button>`)}</div>${n < list.length ? h`<div data-auto="b">${more('b', n, list.length)}</div>` : ''}` : h`<section class="card soft">${q || pf ? 'Nothing matches that.' : tip}</section>`}`;
    },
  };
  const pageOf = (s) => ((peek('map') || {}).pages || []).find((p) => p.s === s);

  // ===================================================================================================================== People
  const SORT = ['New', 'Regular', 'Slipping', 'Gone quiet', 'Now and then'], stc = (s) => `st ${['s0', 's1', 's2', 's3', ''][SORT.indexOf(s)]}`;
  const squares = (d) => { const n = (d || []).reduce((a, b) => a + (b ? 1 : 0), 0), ds = OL.lastDays(14); return h`<span class="sq" role="img" aria-label="${n} of the last 14 days">${(d || []).map((x, i) => h`<i class="${x ? 'f' : ''}" title="${day(ds[i], 1)}"></i>`)}</span>`; };
  const HEARD = { friend: 'A friend', instagram: 'Instagram', tiktok: 'TikTok', creator: 'A creator', poster: 'A poster', store: 'The App Store', other: 'Somewhere else' };
  rooms.people = {
    name: 'People',
    need: (st) => (st.person ? [['person', { user: st.person }, 6e4]] : [['people', {}, 6e4]]),
    view: (st) => (st.person ? person(st) : everyone(st)),
  };
  /** "In the app now" only for someone the live list has; the older numbers only know a moment of the day. */
  const seen = (p) => (((peek('live') || {}).rows || []).some((r) => r.user === p.user) ? 'In the app now' : ago(p.last) === 'now' ? 'Seen a moment ago' : `Last seen ${ago(p.last)}`);
  function everyone(st) {
    const all = (peek('people') || []).map((p) => ({ ...p, st: OL.status(p) })), q = (st.pq || '').toLowerCase().replace(/^@/, ''), f = st.pf || 'all', c = (s) => all.filter((p) => p.st === s).length;
    if (!all.length) return h`${title('People')}${empty('Nobody here yet', 'People appear here with their first visit.')}`;
    const list = all.filter((p) => (f === 'all' || p.st === f) && (!q || (p.u || '').toLowerCase().includes(q))).sort((a, b) => (OL.when(b.last) || 0) - (OL.when(a.last) || 0)), n = st.more_p || 60;
    return h`${title('People', 'Each square is a day, today on the right. Filled means they opened the app.')}<div class="tools">${seg('pf', [['all', 'Everyone', all.length], ...SORT.filter(c).map((s) => [s, s, c(s)])], f, 'Which people')}${search('pq', st.pq, 'Find a username')}</div>
      ${list.length ? h`<div class="card pp${soon() ? ' all' : ''}">${list.slice(0, n).map((p) => h`<button data-person="${p.user}" data-f="p${p.user}">${face(p.u)}<span class="nm"><b>${user(p.u)}${p.own ? h` <i class="own">You or a tester</i>` : ''}</b><small>${seen(p)}${p.page ? `, ${page(p.page)}` : ''}</small></span>${squares(p.days)}<span class="ct"><b>${N(p.pieces)}</b><small>${p.pieces === 1 ? 'piece' : 'pieces'}</small></span>${soon() ? '' : h`<span class="ct"><b>${N(p.visits)}</b><small>${p.visits === 1 ? 'visit' : 'visits'}</small></span>`}<span class="${stc(p.st)}">${p.st}</span></button>`)}</div>${n < list.length ? h`<div data-auto="p">${more('p', n, list.length)}</div>` : ''}` : h`<section class="card soft">Nobody matches that.</section>`}<p class="nt">Only people who told us they are 18 or older have a name here${OL.isN((peek('state') || {}).people) && peek('state').people > all.length ? `: ${N(all.length)} of ${N(peek('state').people)}` : ''}. The others are only in the totals.</p><p class="nt">New: joined in the last 7 days. Regular: 3 days or more this week. Slipping: clearly fewer days than the week before. Gone quiet: not once this week.</p>`;
  }
  function person(st) {
    const p = peek('person', { user: st.person }); if (!p) return h`${title('People')}${empty('This person is not here any more', 'They may have deleted their account, or turned the counting off.', h`<button class="btn light" data-act="allpeople">All people</button>`)}`;
    const row = (peek('people') || []).find((x) => x.user === p.user); // this answer holds the list of visits where the row has their count
    const s = OL.status(p), top = (p.top || []).filter((x) => x.secs > 0), vs = p.visits || [];
    return h`<button class="btn light backb" data-act="allpeople">${ic('back')}All people</button><section class="card who">${face(p.u, 'xl')}<div><h1>${user(p.u)}</h1><p>${p.joined ? `Joined ${day(OL.cairo(OL.when(p.joined)))}` : 'Joined: not known'}${p.heard ? `, heard about us from ${(HEARD[p.heard] || OL.pretty(p.heard)).replace(/^(A|The|Somewhere) /, (x) => x.toLowerCase())}` : ''}. ${seen(p)}.</p>${squares(p.days)}</div><span class="${stc(s)}">${s}</span></section>
      <div class="tl${soon() ? '' : ' six'}">${[...(soon() ? [['Days here, of the last 14', N((p.days || []).filter(Boolean).length)]] : [['Visits', N(row ? row.visits : vs.length || null)], ['Time in the app', time(p.secs)]]), ['Pieces', N(p.pieces)], ['Looks worn', N(p.worn)], ['Buy taps', N(p.buys)], ...(soon() ? [] : [['Trouble', N(p.trouble)]])].map(([a, b]) => h`<section class="card tile"><p>${a}</p><b class="num">${b}</b></section>`)}</div>
      <div class="two even"><section class="card"><h3>Where their time goes</h3>${top.length ? bars(top.slice(0, 8).map((x) => ({ n: page(x.s), v: x.secs, text: time(x.secs), attrs: h`data-page="${x.s}"` })), 'wide') : h`<p class="quiet">${soon() ? 'The pages they use most show up here once they have the new update.' : 'Shows up after their first counted visit.'}</p>`}</section><section class="card"><h3>Their visits</h3>${vs.length ? h`<div class="vs" data-keep="vs">${vs.map((v) => visitRow(v, null, 0))}</div>` : h`<p class="quiet">${soon() ? 'You can watch their visits here once they have the new update.' : `No visits to watch ${period()}.`}</p>`}</section></div>`;
  }
  on.allpeople = () => OL.go('people', { person: null });

  // ====================================================================================================================== Paths
  const mine = () => { try { return JSON.parse(OL.prefs.path || '[]'); } catch { return []; } };
  /** Where a step leads in Heatmaps: of several pages, the one most people open. */
  const stepPage = (x) => [...OL.pagesOf(x)].sort((a, b) => (many(pageOf(b)) || 0) - (many(pageOf(a)) || 0) || (OL.info(b) ? 1 : 0) - (OL.info(a) ? 1 : 0))[0];
  const stepName = (x) => (x.s ? OL.pagesOf(x).map(page).join(' or ') : x.c ? control(x.c) : OL.act(x.a));
  function pathCard(p, r) {
    const st = (r && r.steps) || [], first = (st[0] || {}).people, secs = (r && r.secs) || [];
    return h`<section class="card pth"><h2>${p.name}</h2>${soon() || first === 0 ? h`<ol class="way">${p.steps.map((x, i) => h`<li><small>${i + 1}</small><span>${p.labels ? p.labels[i] : stepName(x)}</span></li>`)}</ol>${soon() ? '' : h`<p class="quiet">Nobody started it ${period()}.</p>`}` : r === undefined ? h`<p class="quiet">Loading…</p>` : !r ? h`<p class="quiet">This one did not load.</p>` : h`<div class="pw">${p.steps.map((x, i) => { const n = (st[i] || {}).people, prev = i ? (st[i - 1] || {}).people : null, lost = OL.isN(n) && OL.isN(prev) ? prev - n : null, bad = prev >= 5 && lost / prev > 0.5;
      const inn = h`<div class="lv" data-css="--v:${first ? Math.max(n ? 2 : 0, ((n || 0) / first) * 100) : 0}%"><i></i></div><b class="num">${N(n)}</b><span>${p.labels ? p.labels[i] : stepName(x)}</span>${i ? h`<small class="${bad ? 'no' : ''}">${!prev ? OL.DASH : lost > 0 ? `${share(lost, prev)} stopped` : 'everyone went on'}${OL.isN(secs[i - 1]) && n ? h`<br><span class="sep">, </span>after ${time(secs[i - 1])}` : ''}</small>` : h`<small>started</small>`}`;
      return x.s ? h`<button data-page="${stepPage(x)}">${inn}</button>` : h`<div>${inn}</div>`; })}</div>`}</section>`;
  }
  rooms.paths = {
    name: 'Paths',
    need: () => [['path', pathArgs(PATHS()[0]), 6e4], ...PATHS().slice(1).map((p) => ['path', pathArgs(p), 6e4]), ['map', {}, 6e4], ['buttons', {}, 6e4], ...(mine().length > 1 ? [['path', { steps: mine() }, 6e4]] : [])],
    view: (st) => {
      const my = mine(), q = (st.yq || '').toLowerCase(), names = peek('names') || {}, kind = st.yk || 'pages';
      const pool = kind === 'pages' ? known().map((p) => ({ k: 's', v: p.s, n: page(p.s) })) : kind === 'acts' ? Object.keys(OL.ACT).map((a) => ({ k: 'a', v: a, n: OL.act(a) })) : (() => { const t = new Map((peek('buttons') || []).map((b) => [b.c, b.taps])); return [...new Set([...t.keys(), ...(q ? Object.keys(names).filter((c) => OL.REAL.has(names[c].k)) : [])])].map((c) => ({ k: 'c', v: c, n: control(c), t: t.get(c) || 0 })).sort((a, b) => b.t - a.t); })();
      const hits = pool.filter((x) => !q || x.n.toLowerCase().includes(q)).slice(0, 24);
      return h`${title('Paths', soon() ? 'These are the steps we follow. Soon each one shows how many people go on, and where they stop.' : `Where people go on, and where they stop, inside one visit ${period()}.`)}${PATHS().map((p) => pathCard(p, peek('path', pathArgs(p))))}
        <section class="card own"><h2>Make your own path</h2><p class="quiet">Tap 2 to 6 steps in the order you expect people to take.</p><ol class="chips">${my.map((x, i) => h`<li><button data-act="unstep" data-i="${i}" aria-label="Take ${stepName(x)} out"><small>${i + 1}</small>${stepName(x)}${ic('x')}</button></li>`)}${my.length < 6 ? h`<li class="next">${my.length ? 'Tap the next step' : 'Tap the first step'}</li>` : ''}</ol>
        ${my.length > 1 ? pathCard({ name: 'Your path', steps: my }, peek('path', { steps: my })) : ''}
        ${my.length < 6 ? h`<div class="tools">${seg('yk', [['pages', 'Pages'], ['btns', 'Buttons'], ['acts', 'Things done']], kind, 'Kind of step')}${search('yq', st.yq, 'Find a step')}</div><div class="pool">${hits.map((x) => h`<button data-act="step" data-k="${x.k}" data-v="${x.v}" data-f="y${x.v}">${ic('plus')}${x.n}</button>`)}${hits.length ? '' : h`<p class="quiet">${kind === 'btns' && !q ? 'Type the name of a button.' : 'Nothing with that name.'}</p>`}</div>` : ''}</section>`;
    },
  };
  const setMine = (a) => { OL.setPref('path', JSON.stringify(a)); OL.render(); if (a.length > 1) read('path', { steps: a }).then(() => OL.render(), () => {}); };
  on.step = (b) => { const a = mine(); if (a.length < 6) setMine([...a, { [b.dataset.k]: b.dataset.v }]); };
  on.unstep = (b) => setMine(mine().filter((_, i) => i !== +b.dataset.i));

  // ================================================================================================================ Coming back
  const STAY = { pieces5: 'Added 5 pieces', follow: 'Followed someone', wore: 'Wore a look', market: 'Opened the Market', post: 'Posted something' };
  const AFTER = [7, 19, 42]; // the server judges a week this many days after it began; an older week without a number was never counted
  rooms.back = {
    name: 'Coming back',
    need: () => [['back', {}, 3e5], ['today', { days: 7 }, 6e4]],
    view: () => {
      const b = peek('back') || {}, w = b.weeks || [], d = b.days || {}, tot = ['one', 'two', 'three', 'four'].reduce((a, k) => a + (d[k] || 0), 0), stay = (b.stay || []).filter((s) => s.yes && s.no);
      const rate = (x) => (x && x.n ? (x.back / x.n) * 100 : 0), tell = (s) => (OL.compareShare(s.yes.back, s.yes.n, s.no.back, s.no.n));
      const cell = (v, n, i, wk) => { if (!OL.isN(v)) return h`<td class="nx">${(Date.now() - new Date(`${wk}T12:00:00Z`)) / 864e5 > AFTER[i] + 1 ? OL.DASH : 'soon'}</td>`; const pc = n ? (v / n) * 100 : 0; return h`<td><span data-css="--a:${Math.min(1, pc / 50).toFixed(2)}" class="${pc > 32 ? 'w' : ''}">${n ? share(v, n) : OL.DASH}</span></td>`; };
      return h`${title('Coming back', 'Of the new people each week, how many opened the app again later.')}<div class="two"><section class="card co"><div class="tw" tabindex="0"><table><thead><tr><th>Week of</th><th>New</th><th>Next day</th><th>In the second week</th><th>In the fifth week</th></tr></thead><tbody>${w.map((c) => h`<tr><th>${day(c.week)}</th><td>${N(c.new)}</td>${c.new ? [c.d1, c.d7, c.d30].map((v, i) => cell(v, c.new, i, c.week)) : h`<td class="nx"></td><td class="nx"></td><td class="nx"></td>`}</tr>`)}</tbody></table></div>${w.length ? h`<p class="nt">“soon” means those days have not come yet. A dash means it was not counted back then.</p>` : h`<p class="quiet">The first week is not full yet.</p>`}</section>
        <section class="card"><h3>How many days people opened it this week</h3>${tot ? bars([['one', '1 day'], ['two', '2 days'], ['three', '3 days'], ['four', '4 days or more']].map(([k, n]) => ({ n, v: d[k], text: tot < 100 ? N(d[k]) : share(d[k], tot) })), 'wide') : h`<p class="quiet">Nobody opened the app this week.</p>`}</section></div>
        <h2>What the ones who stay did in their first 2 days</h2>${stay.length ? h`<div class="stay">${stay.map((s) => { const t = tell(s); return h`<section class="card sty"><h3>${STAY[s.k] || OL.pretty(s.k)}</h3><p><i data-css="width:${rate(s.yes)}%"></i>${s.yes.n ? h`<b>${share(s.yes.back, s.yes.n)}</b> came back a week later` : 'Nobody new did this yet'}</p><p class="n"><i data-css="width:${rate(s.no)}%"></i><b>${share(s.no.back, s.no.n)}</b> of those who did not</p><small class="tell ${t}">${{ few: 'Too few to tell yet', same: 'No clear difference', up: 'They stay more', down: 'They stay less' }[t]}</small></section>`; })}</div>` : h`<section class="card soft">This needs people who joined at least two weeks ago.</section>`}`;
    },
  };

  // ===================================================================================================================== Market
  rooms.market = {
    name: 'Market',
    need: () => [['market', {}, 6e4], ['today', {}, 6e4]],
    view: (st) => {
      const m = peek('market') || {}, t = peek('today') || {}, shops = (m.shops || []).slice(), L = m.listings || {}, pr = (m.products || []).slice().sort((a, b) => b.opens - a.opens), key = st.ms || 'opens', one = OL.view.days === 1; shops.sort((a, b) => (b[key] || 0) - (a[key] || 0));
      const sum = (k) => (m.shops ? shops.reduce((a, s) => a + (s[k] || 0), 0) : null), kinds = Array.isArray(m.kinds) ? m.kinds.map((x) => [x.k || x.kind, x.n ?? x.opens]) : Object.entries(m.kinds || {}), kv = kinds.filter((x) => OL.isN(x[1])), KN = { shop: 'From shops', listing: 'From people' }, n = st.more_m || 12, top = Math.max(1, ...shops.map((s) => s[key] || 0)), loose = OL.isN((t.buyTaps || {}).now) && OL.isN(sum('buys')) ? t.buyTaps.now - sum('buys') : 0;
      return h`${title('Market', `What people look at and what they go to buy, ${period()}.`)}<div class="tl six">${[['Pieces opened', N(sum('opens'))], ['Buy taps', N((t.buyTaps || {}).now), t.buyTaps], ['Saved', N(sum('saves'))], ['For sale by people now', N(L.live)], ['Put up for sale', N(L.new)], ['Messages to sellers', N(L.messages)]].map(([a, b, d]) => h`<section class="card tile"><p>${a}</p><b class="num">${b}</b>${d ? h`<span class="sub">${plain(d, (t.who || {}).buyTaps, one)}${loose > 0 ? h`<small class="was">${N(loose)} not tied to a shop</small>` : ''}</span>` : ''}</section>`)}</div>
        <h2>Shops</h2>${shops.length ? h`<div class="tools">${seg('ms', [['opens', 'Most opened'], ['buys', 'Most Buy taps'], ['saves', 'Most saved']], key, 'Order')}</div><div class="card tb sh"><div class="h"><span>Shop</span><span></span><span>Opened</span><span>Buy</span><span>Saved</span><span>People</span></div>${shops.slice(0, n).map((s) => h`<div><b dir="auto">${s.name || 'A shop'}</b><i class="bar"><u data-css="width:${((s[key] || 0) / top) * 100}%"></u></i><span data-l="Opened">${N(s.opens)}</span><span data-l="Buy">${N(s.buys)}</span><span data-l="Saved">${N(s.saves)}</span><span data-l="People">${N(s.people)}</span></div>`)}</div>${more('m', n, shops.length)}` : h`<section class="card soft">No shop has details for ${period()}.</section>`}
        <div class="two even"><section class="card"><h3>Pieces people open most</h3>${pr.length ? bars(pr.slice(0, 12).map((p) => ({ n: h`<bdi>${p.name || 'A piece'}</bdi>`, sub: h`<bdi>${p.shop || ''}</bdi>${p.buys ? `${p.shop ? ', ' : ''}${plural(p.buys, 'Buy tap', 'Buy taps')}` : ''}`, v: p.opens })), 'wide') : h`<p class="quiet">Nothing opened yet.</p>`}<p class="nt">A piece counts once a day for each person.</p></section><section class="card">${kv.length ? h`<h3>What kind of pieces</h3>${bars(kv.map(([k, v]) => ({ n: KN[k] || OL.pretty(k), v })), 'wide')}` : ''}<h3>Selling between people</h3>${bars([{ n: 'For sale now', v: L.live }, { n: `Put up ${period()}`, v: L.new }, { n: '“I want it”', v: L.wants }, { n: 'Messages', v: L.messages }], 'wide')}</section></div>`;
    },
  };

  // ======================================================================================================================== Ads
  const CUR = ['EGP', 'USD', 'EUR', 'SAR', 'AED'], money = (n, c) => (OL.isN(n) ? `${c || 'EGP'} ${N(Math.round(n * 100) / 100)}` : OL.DASH), heardBy = (l) => HEARD[l.heard] || 'this', linkOf = (c) => `https://shyaka.art/go.html?c=${encodeURIComponent(c)}`;
  rooms.ads = {
    name: 'Ads',
    need: () => [['ads', {}, 6e4]],
    view: () => {
      const a = peek('ads') || {}, ls = (a.links || []).slice(), hs = (a.heard || []).slice().sort((x, y) => y.joined - x.joined), twins = (l) => ls.filter((x) => x.heard === l.heard && (x.currency || 'EGP') === (l.currency || 'EGP')), both = (l) => twins(l).reduce((n, x) => n + (x.cost || 0), 0), cost = (l) => (l.cost > 0 && l.stayed > 0 ? both(l) / Math.max(...twins(l).map((x) => x.stayed || 0)) : null), tap = (l) => (l.cost > 0 && l.clicks > 0 ? l.cost / l.clicks : null), real = ls.filter((l, i) => cost(l) && l.stayed >= 10 && ls.findIndex((x) => x.heard === l.heard) === i).sort((x, y) => cost(x) - cost(y)), one = new Set(real.map((l) => l.currency || 'EGP')).size === 1, top = Math.max(1, ...ls.map((l) => cost(l) || 0));
      ls.sort((x, y) => (cost(x) ?? 1e12) - (cost(y) ?? 1e12) || y.clicks - x.clicks);
      return h`${title('Ads', 'What each ad really cost you, per person who stayed.', h`<button class="btn" data-act="newlink">${ic('plus')}New link</button>`)}
        ${real.length > 1 && one ? h`<p class="find">One person who stays costs ${money(Math.round(cost(real[0])), real[0].currency)} from ${heardBy(real[0])}, and ${money(Math.round(cost(real[real.length - 1])), real[0].currency)} from ${heardBy(real[real.length - 1])}.</p>` : ''}
        ${ls.length ? h`<div class="adg">${ls.map((l) => { const c = cost(l); return h`<section class="card adc"><div class="hd"><h3 dir="auto">${l.name}</h3><small>${day(OL.cairo(OL.when(l.at) || Date.now()))}</small></div><p class="cst"><b class="num">${c ? money(Math.round(c), l.currency) : l.cost > 0 ? OL.DASH : 'Free'}</b><small>${c ? (twins(l).length > 1 ? `for each person who stayed, your ${N(twins(l).length)} ${heardBy(l)} ads together` : 'for each person who stayed') : l.cost > 0 ? (l.stayed == null ? 'too early, this needs 2 weeks' : 'nobody stayed yet') : 'no cost written'}</small></p>${c ? h`<i class="bar"><u data-css="width:${one || ls.length === 1 ? (c / top) * 100 : 0}%"></u></i>` : ''}<div class="a4"><p><b>${money(l.cost, l.currency)}</b>spent</p><p><b>${N(l.clicks)}</b>opened the link${tap(l) ? h`<small class="was">${money(tap(l), l.currency)} each</small>` : ''}</p><p><b>${N(l.joined)}</b>joined</p><p><b>${N(l.stayed)}</b>stayed</p></div>${l.stayed != null && l.stayed < 5 && l.cost > 0 ? h`<p class="few">Too few to judge this ad yet.</p>` : ''}<div class="lkrow"><code>${linkOf(l.code).replace('https://', '')}</code><button class="btn light ico" data-act="copylink" data-c="${l.code}" aria-label="Copy the link">${ic('copy')}</button></div><div class="acts"><button class="btn light" data-act="editlink" data-c="${l.code}">Change</button><button class="btn light" data-act="droplink" data-c="${l.code}">Remove</button></div></section>`; })}</div>` : empty('Make one link for each ad', 'Put it in the ad. You will see how many opened it, joined and stayed, and what one person who stays cost you.', h`<button class="btn" data-act="newlink">${ic('plus')}New link</button>`)}
        <h2>“Where did you hear about us?”</h2>${hs.length ? h`<div class="card tb hr"><div class="h"><span>Answer</span><span></span><span>Joined</span><span>Stayed</span></div>${hs.map((x) => h`<div><b>${HEARD[x.k] || OL.pretty(x.k)}</b><i class="bar"><u data-css="width:${(x.joined / Math.max(1, hs[0].joined)) * 100}%"></u></i><span data-l="Joined">${N(x.joined)}</span><span data-l="Stayed">${N(x.stayed)}</span></div>`)}</div>` : h`<section class="card soft">No answers yet. New people are asked once.</section>`}<p class="nt">Joined and stayed are counted from what people answer, so ads with the same answer share their people, and people who found you there without an ad are counted too. What one opened link cost is the fairest way to compare two ads. Stayed means they were back a week later.</p>`;
    },
  };
  async function linkForm(l) {
    const v = await OL.ask(l ? 'Change this link' : 'New link', h`<label>Name of the ad<input name="name" required maxlength="60" value="${l ? l.name : ''}" data-bad="Give it a name, so you know it later." autocomplete="off"></label><div class="row"><label>What it cost<input name="cost" type="number" min="0" max="10000000" step="0.01" inputmode="decimal" value="${l && l.cost != null ? l.cost : ''}" placeholder="0" data-bad="Write the cost as a number."></label><label>Money<select name="currency">${CUR.map((c) => h`<option ${l && l.currency === c ? h`selected` : ''}>${c}</option>`)}</select></label></div><label>People from it will say they heard from<select name="heard">${Object.entries(HEARD).map(([k, n]) => h`<option value="${k}" ${(l ? l.heard : 'instagram') === k ? h`selected` : ''}>${n}</option>`)}</select></label>`, l ? 'Save' : 'Make the link');
    if (!v) return;
    try { const r = await OL.write('link_save', { ...(l ? { code: l.code } : {}), name: v.name.trim(), cost: v.cost === '' ? null : Number(v.cost), currency: v.currency, heard: v.heard }); OL.forget('ads'); await read('ads'); OL.render(); if (!l && r && r.code) { await OL.copy(linkOf(r.code)); OL.toast('Link made and copied. Paste it in your ad.'); } else OL.toast('Saved.'); } catch { OL.toast('That was not saved. Try again.'); }
  }
  const linkBy = (b) => ((peek('ads') || {}).links || []).find((l) => l.code === b.dataset.c);
  on.newlink = () => linkForm(null); on.editlink = (b) => linkForm(linkBy(b)); on.copylink = async (b) => { await OL.copy(linkOf(b.dataset.c)); OL.toast('Link copied.'); };
  on.droplink = async (b) => { const l = linkBy(b); if (!l || !(await OL.ask('Remove this link?', h`<p>“${l.name}” leaves this page, and people who tap it are no longer counted. They still reach your website.</p>`, 'Remove', 'Keep it', 1))) return; try { await OL.write('link_remove', { code: l.code }); OL.forget('ads'); await read('ads'); OL.render(); OL.toast('Removed.'); } catch { OL.toast('That was not saved. Try again.'); } };

  // ==================================================================================================================== Updates
  rooms.updates = {
    name: 'Updates',
    need: () => [['updates', {}, 6e4]],
    view: () => {
      const u = (peek('updates') || []).slice().sort((a, b) => (OL.when(b.first) || 0) - (OL.when(a.first) || 0)); if (!u.length) return h`${title('Updates', 'Before and after each app update.')}${empty('No updates counted yet', 'The first one appears when people open the new version.')}`;
      const M = [['secs', 'Time in one visit', time, 1], ['dead', 'Taps for nothing in 100 taps', N, 0], ['errors', 'Trouble in 100 visits', N, 0], ['buy', 'Buy taps in 100 visits', N, 1]];
      return h`${title('Updates', 'Before and after each app update, newest first.')}${u.map((x, i) => { const b = u[i + 1], early = (Date.now() - (OL.when(x.first) || 0)) / 864e5 < 7, ok = !early && b && x.people >= 30 && b.people >= 30;
        const sh = b && OL.compareShare(x.back2, x.people, b.back2, b.people);
        return h`<section class="card upd"><div class="hd"><div><h2>${x.id ? `Update of ${day(OL.cairo(OL.when(x.first) || Date.now()), 1)}` : 'App Store version'}</h2><small>${x.id ? '' : `${day(OL.cairo(OL.when(x.first) || Date.now()), 1)}, `}${!x.id && x.build ? `build ${x.build}` : ''}</small>${x.words ? h`<p class="wd">${x.words}</p>` : ''}</div>${i === 0 ? h`<span class="st s0">Newest</span>` : ''}</div><div class="u5"><p><b class="num">${N(x.people)}</b>people have used it</p><p><b class="num">${early ? OL.DASH : share(x.back2, x.people)}</b>opened it on 2 days or more${early ? h`<small>too early, after a week</small>` : b ? h`<small class="${ok && sh === 'up' ? 'ok' : ok && sh === 'down' ? 'no' : ''}">before: ${share(b.back2, b.people)}</small>` : ''}</p>${M.map(([k, n, f, good]) => { const v = x[k], w = b ? b[k] : null, big = ok && OL.isN(v) && OL.isN(w) && (k === 'secs' ? x.people >= 100 && b.people >= 100 && Math.abs(v - w) >= Math.max(5, w * 0.1) : OL.realRate(v, x.people, w, b.people)); return h`<p><b class="num">${f(v)}</b>${n}${b && OL.isN(w) ? h`<small class="${big ? ((v > w) === !!good ? 'ok' : 'no') : ''}">before: ${f(w)}</small>` : ''}</p>`; })}</div>${b && early ? h`<p class="few">Out for less than a week: too early to judge.</p>` : b && !ok ? h`<p class="few">Too few people to tell yet whether it helped.</p>` : ''}</section>`; })}<p class="nt">Green is better than the version before it, red is worse. Grey means no clear difference.</p>`;
    },
  };

  // ===================================================================================================================== Health
  rooms.health = {
    name: 'Health',
    need: () => [['health', {}, 6e4], ['state', {}, 3e4]],
    live: [['state', {}, 15e3]],
    view: () => {
      const x = peek('health') || {}, s = peek('state') || {}, er = (x.errors || []).slice().sort((a, b) => b.now - a.now), slow = (x.slow || []).filter((p) => p.lag > 0).sort((a, b) => b.lag - a.lag).slice(0, 8), used = s.sizeMb ?? x.sizeMb, lim = s.limitMb, si = x.signIn || {}, ad = x.adds || {}, one = OL.view.days === 1;
      const pair = (n, a, b, w) => h`<section class="card tile"><p>${n}</p><b class="num">${OL.isN(a) && a > 0 ? share(b, a) : OL.DASH}</b><small class="was">${OL.isN(a) ? (a > 0 ? w : soon() ? 'Not counted yet' : 'Nobody tried') : 'Not known yet'}</small></section>`;
      const isOn = s.on !== false;
      return h`${title('Health', `Is the app working well for people ${period()}?`)}<div class="tl">${pair('Sign-in that worked', si.tried, si.done, si.tried < 100 ? 'tries' : `of ${plural(si.tried, 'try', 'tries')}`)}${pair('People who added a piece', ad.opened, ad.done, 'after opening the camera')}<section class="card tile"><p>Trouble people ran into</p><b class="num">${x.errors && !(soon() && !er.length) ? N(er.reduce((a, e) => a + e.now, 0)) : OL.DASH}</b><small class="was">${!x.errors ? 'Not known yet' : er.length ? plural(er.length, 'kind', 'kinds') : soon() ? 'Not counted yet' : 'Nothing went wrong'}</small></section><section class="card tile"><p>Last visit seen</p><b class="num sm">${s.lastSeen ? ago(s.lastSeen) : OL.DASH}</b><small class="was">${isOn ? 'Counting is on' : 'Counting is off'}</small></section></div>
        <div class="two even cols"><div><section class="card"><h3>What went wrong</h3>${er.length ? h`<div class="tb er${one || er.some((e) => OL.isN(e.before)) ? '' : ' nod'}">${er.map((e) => h`<div><b>${OL.trouble(e.k)}</b><span>${N(e.now)}</span>${delta(e, 1, one)}</div>`)}</div>` : h`<p class="quiet">${!x.errors ? 'Not known yet.' : soon() ? 'Trouble people run into shows up here, with the page it happens on.' : 'Nothing went wrong in this time.'}</p>`}${(x.errorPages || []).length ? h`<h3>Where</h3>${bars(x.errorPages.slice(0, 6).map((p) => ({ n: page(p.s), v: p.n, attrs: h`data-page="${p.s}"` })), 'wide')}` : ''}</section><section class="card"><h3>Space used</h3>${OL.isN(used) && lim ? h`<p class="spc"><b class="num">${N(used)}</b> of ${N(lim)} MB</p><i class="bar meter${used / lim > 0.85 ? ' hotm' : ''}"><u data-css="width:${Math.min(100, (used / lim) * 100)}%"></u></i>` : h`<p class="quiet">Not known yet.</p>`}<p class="nt">${s.keepDays ? `Every tap is kept ${N(s.keepDays)} days, then only the totals. ` : ''}When space runs short the oldest days go first. It never costs money.</p>${x.refused ? h`<p class="nt">${plural(x.refused, 'message from a phone was', 'messages from phones were')} refused because something in them was not allowed.</p>` : ''}</section></div>
        <div><section class="card"><h3>Slowest pages to open</h3>${slow.length ? h`${bars(slow.map((p) => ({ n: page(p.s), v: p.lag, text: `${(p.lag / 1000).toFixed(1)} s`, sub: `slow ${plural(p.n, 'time', 'times')}`, attrs: h`data-page="${p.s}"` })), 'wide')}<p class="nt">Half of the time it takes longer than this. Under 1 second feels quick.</p>` : h`<p class="quiet">${soon() ? 'The pages people wait for show up here, slowest first.' : 'Not known yet.'}</p>`}</section><section class="card rec"><h3>Counting</h3><p>${isOn ? 'The app counts taps and pages from everyone who agreed.' : 'The app counts nothing right now. People are not affected.'}</p><button class="btn ${isOn ? 'light' : ''}" data-act="recording" role="switch" aria-checked="${isOn ? 'true' : 'false'}">${isOn ? 'Turn counting off' : 'Turn counting on'}</button></section></div></div>`;
    },
  };
  on.recording = async () => { const isOn = (peek('state') || {}).on !== false; if (!(await OL.ask(isOn ? 'Turn counting off for everyone?' : 'Turn counting on?', h`<p>${isOn ? 'Phones stop sending within one visit. What you have stays. You will have a gap in your numbers until you turn it on again.' : 'Phones start sending again the next time people open the app.'}</p>`, isOn ? 'Turn it off' : 'Turn it on', 'Cancel', isOn))) return; try { await OL.write('recording', { on: !isOn }); OL.forget('state'); await read('state', {}, 0); OL.render(); OL.toast(isOn ? 'Counting is off.' : 'Counting is on.'); } catch { OL.toast('That was not saved. Try again.'); } };

  // ==================================================================================================================== Reports
  const bold = (t) => String(t).split(/\*\*(.+?)\*\*/g).map((x, i) => (i % 2 ? h`<b>${x}</b>` : x));
  /** Questions for the owner's own Claude, which can read these numbers (there is no paid assistant behind this page). */
  const ASKS = ['Why do people stop using the app?', 'What should I fix first, and why?', 'Which buttons does nobody use?', 'Did the last update help?'];
  const askBox = () => h`<section class="card askc"><h3>Ask Claude</h3><p class="quiet">Tap a question to copy it, then paste it into Claude.</p>${ASKS.map((q, i) => h`<button data-act="askq" data-v="${i}"><span>${q}</span>${ic('copy')}</button>`)}</section>`;
  on.askq = async (b) => { await OL.copy(`Look at my Outflick analytics and answer with the real numbers, short and in plain words: ${ASKS[+b.dataset.v]}`); OL.toast('Copied. Paste it into Claude.'); };
  rooms.reports = {
    name: 'Reports',
    need: () => [['notes', {}, 6e4]],
    view: (st) => {
      const ns = peek('notes') || []; if (!ns.length) return h`${title('Reports', 'What happened each week, in plain words.')}${empty('The first report comes on Sunday', 'Every Sunday: what changed, why it may have changed, and what to do next.')}`;
      const n = ns.find((x) => String(x.id) === String(st.note)) || ns[0];
      return h`${title('Reports', 'What happened each week, in plain words.')}<div class="rep"><nav class="card nts" aria-label="All reports">${ns.map((x) => h`<button data-set="note" data-v="${x.id}" data-f="n${x.id}" class="${x === n ? 'on' : ''}" aria-pressed="${x === n ? 'true' : 'false'}"><b>${x.title}</b><small>${day(x.day)}</small></button>`)}</nav>${askBox()}<article class="card art"><small>${day(n.day, 1)}</small><h2>${n.title}</h2>${OL.blocks(n.body).map((b) => (b.k === 'ul' ? h`<ul>${b.items.map((i) => h`<li>${bold(i)}</li>`)}</ul>` : b.k === 'h' ? h`<h3>${bold(b.t)}</h3>` : h`<p>${bold(b.t)}</p>`))}</article></div>`;
    },
  };
  OL.NEED = NEED;
})();
