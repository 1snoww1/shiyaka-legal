// Outflick, live: what the owner sees (1 January 2027). Two looks were "super confusing" to them; then they picked from five drawings: one thing at a time
// (Overview), your people (People), and an assistant (Ask). One big sentence, faces instead of charts, and a question for everything else.
// The older rooms stay whole behind More. OL.phone() is this look, on every screen size; "Old page" in More goes back.
(function () {
  'use strict';
  const OL = window.OL, { h, peek, N, plural, ic, rooms, on, page, control, $ } = OL;
  OL.phone = () => OL.prefs.old !== true;
  const svg = (d, c = '') => h`<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const WEEK = { days: 7 }, DAYS = { 1: 'Today', 7: '7 days', 30: '30 days', 90: '90 days' }, PLACES = ['today', 'people', 'ask'];
  const BAR = [['today', 'Overview', 'M4 11l8-6.5 8 6.5v8a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z'], ['people', 'People', 'M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 19.5c.4-3.3 3-5.2 6.5-5.2s6.1 1.9 6.5 5.2M16 11.3a3.2 3.2 0 0 0 0-6.2M18 14.7c2 .7 3.2 2.3 3.5 4.8'], ['ask', 'Ask', 'M12 4.5c4.7 0 8.5 3.1 8.5 7s-3.8 7-8.5 7c-1 0-2-.1-2.900-.4L4.500 20l1.200-3.600C4.300 15.100 3.500 13.400 3.500 11.500c0-3.900 3.800-7 8.500-7z']];
  const MORE = [['pages', 'Your screens, and where people tap on them'], ['replay', 'Watch one visit, step by step'], ['buttons', 'Which buttons people tap, and which nobody does'], ['paths', 'Where people stop half way'], ['back', 'How many new people return later'], ['market', 'What people look at and go to buy'], ['ads', 'Make a link for each ad or post'], ['updates', 'Did the last update help?'], ['health', 'Is the app working well?'], ['reports', 'Your Sunday report, in plain words']];
  const NAMES = { pages: 'Screens' }, timed = (r) => ['pages', 'replay', 'buttons', 'paths', 'market', 'health'].includes(r);

  OL.phoneTop = (st) => (PLACES.includes(st.room) && !(st.room === 'people' && st.person) ? h`<p class="p2n">Outflick</p><button class="p2t" data-room="more" aria-label="All details and settings">More</button>`
    : h`<button class="p2b" data-room="${st.room === 'people' ? 'people' : st.room === 'more' ? 'today' : 'more'}">${ic('back')}${st.room === 'people' ? 'People' : st.room === 'more' ? 'Overview' : 'More'}</button>${timed(st.room) ? h`<button class="p2t" data-act="p2sheet" aria-label="Time">${DAYS[OL.view.days]}${svg('M7 10l5 5 5-5')}</button>` : ''}`);
  OL.phoneBar = (st) => h`${BAR.map(([r, n, d]) => { const me = r === st.room; return h`<button data-room="${r}" data-f="room${r}" class="${me ? 'on' : ''}" ${me ? h`aria-current="page"` : ''}>${svg(d)}<span>${n}</span></button>`; })}`;
  on.p2sheet = async () => {
    const r = await OL.ask('What to show', h`<div class="p2r" role="radiogroup" aria-label="Time">${Object.entries(DAYS).map(([d, n]) => h`<label><input type="radio" name="days" value="${d}" ${+d === OL.view.days ? h`checked` : ''}><span>${n}</span></label>`)}</div>`, 'Show');
    if (!r) return; OL.setPref('days', +r.days || 7); OL.st.day = ''; OL.st.playing = false; OL.render();
  };
  on.p2old = () => { OL.setPref('old', OL.phone()); OL.go('today'); scrollTo(0, 0); };
  /** On the old page: the way back. */
  OL.phoneOffer = () => (OL.phone() ? '' : h`<button class="p2o" data-act="p2old"><span><b>This is the old page</b></span><em>New page</em></button>`);
  rooms.more = { name: 'More', need: () => [['state', {}, 6e4]], view: () => h`<div class="rh"><div><h1>More</h1></div></div><section class="card p2more">${MORE.map(([r, q]) => h`<button data-room="${r}"><span><b>${NAMES[r] || rooms[r].name}</b><small>${q}</small></span>${ic('next')}</button>`)}</section>
    <section class="card p2set"><label class="sw2"><input type="checkbox" id="who" ${OL.view.who === 'all' ? h`checked` : ''}><i></i>Count me and testers too</label><button class="p2l" data-act="lock">${ic('lock')}Lock this page</button><button class="p2l" data-act="p2old">Old page</button></section>` };

  // ===================================================================================================================== one thing at a time
  // Each sentence is judged by a rule that stands here once. "Back on 2 days a week" is the owner's own pass line (10 December 2026); where orange and green
  // begin is our choice. Always the last 7 days. The worst thing comes first.
  const half = (x, of) => (x / of >= 0.5 ? 'good' : x / of >= 0.25 ? 'watch' : 'fix');
  function slides() {
    const w = peek('today', WEEK) || {}, all = (w.people || {}).now, v = (k) => w[k] || {}, by = (k) => (OL.isN((w.who || {})[k]) ? w.who[k] : v(k).now ? 1 : 0), c = (l, t) => h`<em class="l-${l}">${t}</em>`;
    if (!OL.isN(all)) return []; if (!all) return [{ k: 'none', l: 'fix', big: h`${c('fix', 'Nobody')} opened the app this week`, sub: 'Invite a few people, then look here again tomorrow.', ask: 'How do I get people to open the app?', btn: 'What should I do?' }];
    const b = v('back2').now || 0, n = v('newPeople').now || 0, n0 = v('newPeople').before || 0, looks = by('looksWorn') >= by('piecesAdded'), u = Math.min(all, Math.max(by('looksWorn'), by('piecesAdded'))), tb = Math.min(all, by('buyTaps')), only = (x) => (x / all < 0.5 ? 'Only ' : '');
    const lb = half(b, all), lj = !n ? 'fix' : n < n0 ? 'watch' : 'good', lu = !u ? 'fix' : half(u, all) === 'good' ? 'good' : 'watch', lt = !tb ? 'fix' : tb > 1 && tb / all >= 0.2 ? 'good' : 'watch', did = looks ? 'wore a look' : 'added clothes', of = (x) => `${N(x)} of ${N(all)}`;
    const list = [
      { k: 'back', l: lb, big: b ? h`${only(b)}${of(b)} people ${c(lb, 'came back')}` : h`Nobody ${c('fix', 'came back')} this week`, sub: 'They opened the app on two different days.', dots: b, btn: lb === 'good' ? 'See who came back' : 'How do I bring them back?', ask: lb === 'good' ? '' : 'How do I bring people back?', go: 'people' },
      { k: 'use', l: lu, big: u ? h`${only(u)}${of(u)} ${c(lu, did)}` : h`Nobody ${c('fix', 'used it')} this week`, sub: u ? '' : 'They opened the app, but added no clothes and wore no look.', steps: [['/', `${N(all)} opened the app`, all], ['/demo/builder', looks || !u ? `${N(by('looksWorn'))} wore a look` : `${N(by('piecesAdded'))} added clothes`, looks || !u ? by('looksWorn') : by('piecesAdded')], ['/demo/shop-product', `${N(tb)} tapped Buy`, tb]].map((x) => (x[0] === '/demo/builder' && !looks && u ? ['/closet', x[1], x[2]] : x)), btn: 'Why do they stop?', ask: 'Where do people stop, and why?' },
      { k: 'join', l: lj, big: n ? h`${lj === 'watch' ? 'Only ' : ''}${c(lj, `${N(n)} new`)} ${n === 1 ? 'person' : 'people'} joined this week` : h`Nobody ${c('fix', 'new')} joined this week`, sub: n ? (n0 ? `The week before, it was ${N(n0)}.` : 'The week before, nobody did.') : `${plural(all, 'person', 'people')} opened the app. All of them had it before.`, btn: 'Get new people in', ask: 'How do I get new people in?' },
      { k: 'buy', l: lt, big: tb ? h`${lt === 'watch' ? 'Only ' : ''}${of(tb)} ${c(lt, 'tapped Buy')}` : h`Nobody ${c('fix', 'tapped Buy')} this week`, sub: 'Buy opens the shop. What they pay there, we cannot see.', dots: tb, btn: lt === 'good' ? 'What do they want to buy?' : 'How do I get more?', ask: lt === 'good' ? 'What do people want to buy?' : 'How do I get more people to tap Buy?' },
    ].map((x) => ({ all, ...x })), R = { fix: 0, watch: 1, good: 2 }, ord = ['join', 'back', 'use', 'buy'];
    return list.sort((x, y) => R[x.l] - R[y.l] || ord.indexOf(x.k) - ord.indexOf(y.k));
  }
  const dots = (n, of) => (of > 24 ? h`<span class="dt bar" role="img" aria-label="${N(n)} of ${N(of)}"><u data-css="width:${(n / of) * 100}%"></u></span>` : h`<span class="dt" role="img" aria-label="${N(n)} of ${N(of)}">${Array.from({ length: of }, (_, i) => h`<i class="${i < n ? 'on' : ''}"></i>`)}</span>`);
  function today(st) {
    const L = slides(); if (!L.length) return h`<section class="sy"><div class="sm"><h1>Nothing counted yet</h1></div></section>`; const i = Math.min(st.sl || 0, L.length - 1), x = L[i], last = i === L.length - 1;
    return h`<section class="sy${st.slb ? ' bk' : ''}" aria-roledescription="carousel" aria-label="Your app this week">${L.length > 1 ? h`<div class="sb" role="img" aria-label="${i + 1} of ${L.length}">${L.map((_, j) => h`<i class="${j <= i ? 'on' : ''}"></i>`)}</div><button class="slp" data-act="slprev" aria-label="Back one" ${i ? '' : h`disabled`}></button><button class="sln" data-act="slnext" aria-label="${last ? 'Back to the first' : 'Next'}"></button>` : ''}
      <div class="sm s-${x.k}"><h1>${x.big}</h1>${x.sub ? h`<p>${x.sub}</p>` : ''}${x.dots !== undefined ? dots(x.dots, x.all) : ''}${x.steps ? h`<ol class="ss">${x.steps.map(([s, t, n]) => h`<li><span class="st1">${OL.ph(s)}</span><span><b>${t}</b>${dots(Math.min(n, x.all), x.all)}</span></li>`)}</ol>` : ''}</div>
      <button class="sg" ${x.ask ? h`data-act="askq" data-q="${x.ask}"` : h`data-room="${x.go}"`}>${x.btn}</button>${L.length > 1 ? h`<p class="sh" aria-hidden="true">${last ? 'Tap to start again' : 'Tap for the next one'}</p>` : ''}</section>`;
  }
  const move = (d) => { const n = slides().length, i = Math.min(OL.st.sl || 0, n - 1); if (d < 0 && !i) return; OL.st.sl = (i + d + n) % n; OL.st.slb = d < 0; OL.render(); };
  on.slnext = () => move(1); on.slprev = () => move(-1);
  let x0 = null, y0 = 0; document.addEventListener('touchstart', (e) => { x0 = e.touches.length === 1 && e.target.closest('.sy') ? e.touches[0].clientX : null; y0 = e.touches[0].clientY; }, { passive: true });
  document.addEventListener('touchend', (e) => { if (x0 === null) return; const t = e.changedTouches[0], dx = t.clientX - x0; x0 = null; if (Math.abs(dx) > 48 && Math.abs(dx) > 1.6 * Math.abs(t.clientY - y0)) { e.preventDefault(); move(dx < 0 ? 1 : -1); } }, { passive: false });
  document.addEventListener('keydown', (e) => { if (OL.phone() && OL.st.room === 'today' && /^Arrow(Left|Right)$/.test(e.key) && $('.sy') && !$('#ask').open) move(e.key === 'ArrowRight' ? 1 : -1); });

  // ===================================================================================================================== your people
  const user = (u) => (u ? `@${u}` : 'No name yet'), week = (p) => (p.days || []).slice(-7).reduce((a, b) => a + (b ? 1 : 0), 0), fresh = (p) => OL.status(p) === 'New';
  const faces = (l, more = 0, cls = '') => h`<div class="fc ${cls}">${l.map((p) => h`<button data-person="${p.user}" data-f="p${p.user}">${OL.face(p.u)}<span>${p.u || 'No name yet'}</span></button>`)}${more > 0 ? h`<div><i class="face xx">+${N(more)}</i><span>no name</span></div>` : ''}</div>`;
  function everyone(st) {
    const w = peek('today', WEEK) || {}, v = (k) => (w[k] || {}).now || 0, all = v('people'), rows = (peek('people', WEEK) || []).slice().sort((a, b) => week(b) - week(a) || (OL.when(b.last) || 0) - (OL.when(a.last) || 0));
    const back = rows.filter((p) => week(p) > 1), once = rows.filter((p) => week(p) === 1), none = rows.filter((p) => !week(p)), nw = rows.filter(fresh), b = v('back2'), o = Math.max(0, all - b), n = v('newPeople');
    return h`<section class="pe"><h1>${all ? h`${plural(all, 'person', 'people')} opened Outflick this week` : 'Nobody opened Outflick this week'}</h1>
      ${b ? h`<h2>${N(b)} came back</h2>${faces(back, b - back.length, 'up')}` : ''}${o ? h`<h2>${N(o)} came only once</h2>${faces(once, o - once.length)}` : ''}
      ${n ? h`<h2>${N(n)} new</h2>${faces(nw, n - nw.length, 'up')}` : h`<h2 class="no">Nobody new</h2><div class="fc ee"><button data-act="askq" data-q="How do I get new people in?"><i class="face">+</i><span>Get people</span></button></div>`}
      ${none.length ? (st.away ? h`<h2>${N(none.length)} did not open it</h2>${faces(none)}` : h`<button class="p2m" data-act="p2away">${N(none.length)} did not open it this week${ic('next')}</button>`) : ''}</section>`;
  }
  on.p2away = () => { OL.st.away = true; OL.render(); };
  function person(st) {
    const p = peek('person', { user: st.person, ...WEEK }); if (!p) return h`<section class="pe"><h1>This person is not here any more</h1><p>They deleted their account, or turned the counting off.</p></section>`;
    const n = week(p), vs = (p.visits || []).slice(0, 12), top = (p.top || []).filter((x) => x.secs > 0).slice(0, 3), did = [[p.pieces, 'piece in the closet', 'pieces in the closet'], [p.worn, 'look worn', 'looks worn'], [p.buys, 'Buy tap', 'Buy taps']].filter(([x]) => OL.isN(x));
    return h`<section class="pe one">${OL.face(p.u, 'xl')}<h1>${user(p.u)}</h1><p>${n ? `Opened the app on ${plural(n, 'day', 'days')} this week.` : 'Did not open the app this week.'} ${p.last ? `${OL.ago(p.last) === 'now' ? 'Here a moment ago' : `Last here ${OL.ago(p.last)}`}${p.page ? `, on ${page(p.page)}` : ''}.` : ''}</p>
      <ol class="card dd">${did.map(([x, a, b]) => h`<li><b>${N(x)}</b><span>${x === 1 ? a : b}</span></li>`)}</ol>${top.length ? h`<h2>Most time on</h2><ol class="card tt">${top.map((x) => h`<li><span>${page(x.s)}</span><b>${OL.time(x.secs)}</b></li>`)}</ol>` : ''}
      <h2>${vs.length ? 'Watch a visit' : 'No visits to watch'}</h2>${vs.length ? h`<div class="card vv">${vs.map((x) => h`<button data-visit="${x.v}"><span><b>${OL.ago(x.at)}</b><small>${OL.time(x.secs)}${x.end ? `, left from ${page(x.end)}` : ''}</small></span>${svg('M8 5.5v13l10.500-6.500z', 'fill')}</button>`)}</div>` : h`<p>You can watch them once they have the newest app.</p>`}</section>`;
  }
  const T = rooms.today, P = rooms.people, old = { tv: T.view, ta: T.after, tn: T.need, tl: T.late, pv: P.view, pn: P.need };
  T.need = (st) => (OL.phone() ? [['today', WEEK, 6e4], ['state', {}, 6e4]] : old.tn(st)); T.view = (st) => (OL.phone() ? today(st) : old.tv(st)); T.after = (st) => { if (!OL.phone() && old.ta) old.ta(st); }; if (old.tl) T.late = (st) => { if (!OL.phone()) old.tl(st); };
  P.need = (st) => (!OL.phone() ? old.pn(st) : st.person ? [['person', { user: st.person, ...WEEK }, 6e4]] : [['people', WEEK, 6e4], ['today', WEEK, 6e4]]); P.view = (st) => (!OL.phone() ? old.pv(st) : st.person ? person(st) : everyone(st));

  // ===================================================================================================================== ask
  // Everybody is promised that what they tap is shared with no other company. So only totals leave this page for the assistant, and every question about
  // a person (a username in it, or "who ...") is answered right here by about(). Those answers never go along with the next question. The talk stays in this tab's memory.
  const talk = []; let busy = false, draft = '', shown = -1;
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), called = (p) => (p.u ? `@${p.u}` : 'someone without a name');
  const list = (l) => { const a = l.slice(0, 3).map(called), m = l.length - a.length; if (m) a.push(`${N(m)} more`); return a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}` : a[0]; };
  const asked = (q, p) => p.u && [p.u, p.u.split(/[._\d]/)[0]].some((u, i) => u.length > (i ? 3 : 2) && new RegExp(`(?<![\\p{L}\\d_.])@?${esc(u)}(?![\\p{L}\\d_])`, 'iu').test(q));
  const about = OL.about = (q, rows) => {
    const seen = (p) => (p.last ? `${OL.ago(p.last) === 'now' ? 'here a moment ago' : `last here ${OL.ago(p.last)}`}${p.page ? `, on ${page(p.page)}` : ''}` : 'not seen yet'), next = ['Who should I bring back?', 'Who came back most?'], say = (a, todo = null, n = next) => ({ a, todo, next: n.filter((x) => x.toLowerCase() !== q.toLowerCase()) });
    const named = rows.filter((p) => asked(q, p)).slice(0, 3); if (named.length) return say(named.map((p) => `${called(p)} ${week(p) ? `opened the app on ${plural(week(p), 'day', 'days')} this week` : 'did not open the app this week'}, ${seen(p)}. ${[[p.pieces, 'piece in the closet', 'pieces in the closet'], [p.worn, 'look worn', 'looks worn'], [p.buys, 'Buy tap', 'Buy taps']].filter(([x]) => OL.isN(x)).map(([x, a, b]) => plural(x, a, b)).join(', ')}.`).join(' ') + (/\bwhy\b/i.test(q) ? ' Why is not something I can see.' : ''), /\bwhy\b/i.test(q) ? `Ask ${called(named[0])} in a short message. Their last visits are in People.` : null);
    if (!/^\s*(so |and |ok |but )?(who|whom|which (people|person|one of them))\b/i.test(q)) return null;
    const on7 = rows.filter(week).sort((a, b) => week(b) - week(a)), away = rows.filter((p) => !week(p)).sort((a, b) => (b.pieces || 0) - (a.pieces || 0) || (OL.when(b.last) || 0) - (OL.when(a.last) || 0)), some = (l, yes, no, todo) => (l.length ? say(`${list(l)} ${yes}.`, todo) : say(no));
    if (/only once|one time|just once/i.test(q)) return some(on7.filter((p) => week(p) === 1), 'opened the app on only one day this week', 'Nobody came only once this week.');
    if (/came back|come back|comes back|most|favou?rite|best/i.test(q) && !/should/i.test(q)) return some(on7.filter((p) => week(p) > 1), 'came back this week, the one with the most days first', 'Nobody came back on a second day this week.');
    if (/bring|invite|back|away|left|leave|stopp?|miss|gone|lost|disappear|didn.?t|did not/i.test(q)) { const p = away[0]; return p ? say(`${called(p)} first. They have ${plural(p.pieces || 0, 'piece', 'pieces')} in the closet, but did not open the app this week (${seen(p)}).${away.length > 1 ? ` After that: ${list(away.slice(1))}.` : ''}`, `Send ${called(p)} a short personal message and ask what would bring them back.`, ['Who came only once?', 'How do I get new people in?']) : say('Nobody is missing. Everybody opened the app this week.'); }
    if (/buy|bought|shop/i.test(q)) return some(rows.filter((p) => p.buys).sort((a, b) => b.buys - a.buys), 'tapped Buy', 'Nobody tapped Buy.');
    if (/wor[en]|wear|look/i.test(q)) return some(rows.filter((p) => p.worn).sort((a, b) => b.worn - a.worn), 'wore a look', 'Nobody wore a look.');
    if (/add|cloth|piece|closet/i.test(q)) return some(rows.filter((p) => p.pieces).sort((a, b) => b.pieces - a.pieces), 'have clothes in the closet, the fullest first', 'Nobody has clothes in the closet yet.');
    if (/new|join/i.test(q)) return some(rows.filter(fresh), 'joined this week', 'Nobody new joined this week.', null);
    return some(on7, 'opened the app this week, the one with the most days first', 'Nobody opened the app this week.');
  };
  /** The numbers, in words, without anybody's name. Names of shops and their products are public; names of people's own pieces are never here. */
  OL.facts = async () => {
    const get = (w, a) => OL.read(w, a, 6e4).catch(() => null), [t, p, m, b, k, r, a, u, e, s] = await Promise.all([get('today', WEEK), get('people', WEEK), get('map', WEEK), get('buttons', WEEK), get('back', WEEK), get('market', WEEK), get('ads', WEEK), get('updates', {}), get('health', WEEK), get('state', {}), get('names', {}), get('pages', {})]);
    const d = (x) => (x ? OL.day(OL.cairo(OL.when(x)), 1) : null), M = { people: 'peopleWhoOpenedIt', back2: 'peopleWhoCameBackOn2OrMoreDays', newPeople: 'newPeople', piecesAdded: 'clothesAdded', looksWorn: 'looksWorn', buyTaps: 'buyTaps', messages: 'messagesSent', listings: 'ownPiecesPutForSale', visits: 'visits', secs: 'usualSecondsPerVisit' }, out = { today: OL.day(OL.cairo(Date.now()), 1), period: 'the last 7 days, today included, next to the 7 days before' };
    if (t) { out.week = {}; for (const x in M) if (t[x]) out.week[M[x]] = { thisWeek: t[x].now, weekBefore: t[x].before, ...(x !== 'back2' && x !== 'secs' ? { eachDay: t[x].days } : {}) }; out.week.eachDayEndsToday = OL.lastDays(7).map((x) => OL.weekday(x)); out.differentPeopleThisWeek = { addedClothes: (t.who || {}).piecesAdded || 0, woreALook: (t.who || {}).looksWorn || 0, tappedBuy: (t.who || {}).buyTaps || 0 }; }
    if (p) { const gone = p.filter((x) => !week(x)); out.peopleAway = { didNotOpenThisWeek: gone.length, ofThemOpenedItTheWeekBefore: gone.filter((x) => (x.days || []).slice(0, -7).some(Boolean)).length, ofThemWithClothesInTheCloset: gone.filter((x) => x.pieces).length }; }
    if (s) out.detail = { screensAndTapsAreCountedSince: d(s.detailSince), peopleWithTheNewestAppWhoseTapsAreCounted: s.onNew, everybodyWithAnAccount: s.people };
    if (m && m.pages) { out.screens = m.pages.slice(0, 25).map((x) => ({ screen: page(x.s), people: x.people, opened: x.views, usualSeconds: x.secs, visitsThatEndedHere: x.left })); out.fromScreenToScreen = (m.edges || []).slice(0, 20).map((x) => `${page(x.a)} to ${page(x.b)}: ${x.n} times, ${x.people} people`); }
    if (b) { out.buttonsTapped = b.slice(0, 40).map((x) => `${control(x.c)} (on ${x.s ? page(x.s) : 'several screens'}): ${x.taps} taps by ${x.people} people`); const names = peek('names') || {}, hit = new Set(b.map((x) => x.c)), open = new Set(((m || {}).pages || []).slice(0, 12).map((x) => x.s)); out.buttonsNobodyTappedOnOpenedScreens = Object.keys(names).filter((c) => names[c].s && open.has(names[c].s) && !hit.has(c) && OL.REAL.has(names[c].k)).slice(0, 40).map((c) => `${control(c)} (on ${page(names[c].s)})`); }
    if (k) out.newPeopleByWeekAndHowManyReturned = (k.weeks || []).slice(-8).map((x) => ({ weekStarting: x.week, joined: x.new, cameBackNextDay: x.d1, cameBackAfter7Days: x.d7, cameBackAfter30Days: x.d30 }));
    if (r) out.market = { openedSavedAndBought: r.kinds, shops: (r.shops || []).slice(0, 15).map(({ name, opens, buys, saves }) => ({ name, opens, buyTaps: buys, saves })), shopPieces: (r.products || []).slice(0, 15).map(({ name, shop, opens, buys }) => ({ name, shop, opens, buyTaps: buys })), peoplesOwnPieces: r.listings };
    if (a) out.adsAndLinks = { links: (a.links || []).slice(0, 20), whereNewPeopleHeardAboutIt: a.heard };
    if (u) out.updates = u.slice(0, 4).map((x) => ({ what: x.words, firstSeen: x.first, people: x.people, visits: x.visits, usualSeconds: x.secs, errorsPer100Visits: x.errors }));
    if (e) out.health = { addingClothes: e.adds && { opened: e.adds.opened, finished: e.adds.done }, signingIn: e.signIn && { tried: e.signIn.tried, finished: e.signIn.done }, errors: (e.errors || []).map((x) => ({ kind: OL.trouble(x.k), times: x.now })), slowScreens: (e.slow || []).slice(0, 5).map((x) => ({ screen: page(x.s), usualMsToOpen: x.lag })) };
    return JSON.stringify(out); // totals only: no line about one person, ever (tests/site-live.test.ts)
  };
  const SORRY = { month: 'You used this month\'s $5 for questions. It starts again on the 1st.', day: 'That was a lot of questions for one day. Try again tomorrow.', off: 'The assistant is switched off right now.', offline: 'You are offline. Ask again when the internet is back.' };
  async function send(q) {
    q = String(q || '').replace(/\s+/g, ' ').trim().slice(0, 400); if (!q) return; if (busy) { if (OL.st.room !== 'ask') OL.go('ask'); return; } busy = true; draft = ''; const me = { q }; talk.push(me); if (OL.st.room !== 'ask') OL.go('ask'); else OL.render();
    try {
      const own = about(q, await OL.read('people', WEEK, 6e4)); // without the list of people a name in the question could not be seen, so then nothing is sent
      if (own) Object.assign(me, own, { own: true });
      else { const facts = await OL.facts(), past = talk.filter((x) => x.a && !x.own).slice(-4).map((x) => ({ q: x.q, a: x.a })), r = await OL.send('functions/v1/numbers', { token: OL.getToken(), question: q, facts, past }, null, 6e4); me.a = r.answer; me.todo = r.todo; me.next = r.next || []; }
    }
    catch (e) { if (e.kind === 'locked') { talk.length = 0; busy = false; return OL.onLocked && OL.onLocked(); } me.bad = SORRY[e.code] || SORRY[e.kind] || 'No answer came. Nothing is lost.'; me.again = !['month', 'day', 'off'].includes(e.code); }
    busy = false; if (OL.st.room === 'ask') OL.render();
  }
  on.askq = (b) => send(b.dataset.q); on.askagain = () => { const x = talk.pop(); if (x) send(x.q); };
  on.asknew = () => { talk.length = 0; shown = -1; OL.render(); };
  const FIRST = ['How is my app doing?', 'What should I fix first?', 'Who should I bring back?', 'Where do people stop?'], chips = (l) => h`<div class="qs">${l.map((q) => h`<button data-act="askq" data-q="${q}" ${busy ? h`disabled` : ''}>${q}</button>`)}</div>`;
  rooms.ask = { name: 'Ask', need: () => [['today', WEEK, 6e4]], view: () => { const last = talk[talk.length - 1];
    return h`<section class="ak${talk.length ? '' : ' nw'}">${talk.length ? h`<div class="am" role="log">${talk.map((x) => h`<p class="me" dir="auto">${x.q}</p>${x.a ? h`<div class="it" dir="auto"><p>${x.a}</p>${x.todo ? h`<p class="td1"><b>Do this</b>${x.todo}</p>` : ''}</div>` : x.bad ? h`<div class="it"><p>${x.bad}</p>${x.again && x === last ? h`<button class="btn light" data-act="askagain">Try again</button>` : ''}</div>` : h`<div class="it wt" role="status"><i></i><i></i><i></i><span class="sr">Looking at your numbers</span></div>`}`)}${last.a ? chips(last.next && last.next.length ? last.next : FIRST.slice(0, 2)) : ''}</div>` : h`<h1>Ask anything about your app</h1>${chips(FIRST)}`}
      <form class="af" id="askform"><input id="askin" dir="auto" maxlength="400" autocomplete="off" enterkeyhint="send" aria-label="Your question" placeholder="Ask about your app"><button type="submit" aria-label="Send" ${busy ? h`disabled` : ''}>${svg('M12 19V5.500M6 11.500L12 5.500l6 6')}</button></form></section>`; },
  after: () => { const i = $('#askin'); if (i && i.value !== draft) i.value = draft; const n = talk.length * 2 + (busy ? 0 : 1); if (talk.length && n !== shown) { shown = n; const e = [...document.querySelectorAll('.am .me')].pop(); if (e) e.scrollIntoView({ block: 'start', behavior: OL.still() ? 'auto' : 'smooth' }); } } };
  document.addEventListener('input', (e) => { if (e.target.id === 'askin') draft = e.target.value; });
  document.addEventListener('submit', (e) => { if (e.target.id !== 'askform') return; e.preventDefault(); const i = $('#askin'), q = i.value; if (busy || !q.trim()) return; i.value = ''; i.blur(); send(q); });
  for (const w of ['focusin', 'focusout']) document.addEventListener(w, (e) => { if (e.target.id === 'askin') document.body.classList.toggle('typing', w === 'focusin'); });
  OL.forgetTalk = () => { talk.length = 0; draft = ''; shown = -1; };
})();
