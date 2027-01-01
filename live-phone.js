// Outflick, live: simple answers (1 January 2027). The owner: "the ui ux of the dashboard is super confusing to me", and picked: answers with a color that says
// good or bad, three places (Overview, People, Screens), nothing empty, calm like Apple Health. OL.phone() says whether this look is on, on any screen size;
// it is chosen on the page itself and can be taken back.
(function () {
  'use strict';
  const OL = window.OL, { h, peek, N, plural, ic, rooms, on } = OL;
  OL.phone = () => OL.prefs.simple === true;
  const svg = (d, c = '') => h`<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const DAYS = { 1: 'Today', 7: '7 days', 30: '30 days', 90: '90 days' };
  const BAR = [['today', 'Overview', 'M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-3H4zM14 7h6V4h-6z', ['answer', 'more', 'back', 'market', 'ads', 'updates', 'health', 'reports']], ['people', 'People', 'M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 19.5c.4-3.3 3-5.2 6.5-5.2s6.1 1.9 6.5 5.2M16 11.3a3.2 3.2 0 0 0 0-6.2M18 14.7c2 .7 3.2 2.3 3.5 4.8', ['replay']], ['pages', 'Screens', 'M8 3h8a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM10.5 18h3', ['buttons', 'paths']]];
  const MORE = [['replay', 'Watch one visit, step by step'], ['buttons', 'Which buttons people tap, and which nobody does'], ['paths', 'Where people stop half way'], ['back', 'How many new people return later'], ['market', 'What people look at and go to buy'], ['ads', 'What each ad costs you'], ['updates', 'Did the last update help?'], ['health', 'Is the app working well?'], ['reports', 'Your Sunday report, in plain words']];

  OL.phoneTop = (st) => { const root = BAR.some(([r]) => r === st.room), up = ['answer', 'more'].includes(st.room) ? ['today', 'Overview'] : ['more', 'All details'], timed = !['today', 'answer', 'back', 'updates', 'ads', 'reports', 'more'].includes(st.room);
    return h`${root ? h`<p class="p2n">Outflick</p>` : h`<button class="p2b" data-room="${up[0]}">${ic('back')}${up[1]}</button>`}<button class="p2t" data-act="p2sheet" aria-label="Time and settings">${timed ? DAYS[OL.view.days] : 'Settings'}${svg('M7 10l5 5 5-5')}</button>`; };
  OL.phoneBar = (st) => h`${BAR.map(([r, n, d, sub]) => { const me = r === st.room || sub.includes(st.room); return h`<button data-room="${r}" data-f="room${r}" class="${me ? 'on' : ''}" ${me ? h`aria-current="page"` : ''}>${svg(d)}<span>${n}</span></button>`; })}`;
  on.p2sheet = async () => {
    const timed = !['today', 'answer', 'back', 'updates', 'ads', 'reports', 'more'].includes(OL.st.room);
    const r = await OL.ask(timed ? 'What to show' : 'Settings', h`${timed ? h`<div class="p2r" role="radiogroup" aria-label="Time">${Object.entries(DAYS).map(([d, n]) => h`<label><input type="radio" name="days" value="${d}" ${+d === OL.view.days ? h`checked` : ''}><span>${n}</span></label>`)}</div>` : ''}<label class="sw2"><input type="checkbox" name="who" ${OL.view.who === 'all' ? h`checked` : ''}><i></i>Include me and testers</label><button type="button" class="p2l" data-act="lock">${ic('lock')}Lock this page</button>`, timed ? 'Show' : 'Save');
    if (!r) return; if (timed) OL.setPref('days', +r.days || 7); OL.setPref('who', r.who ? 'all' : 'people'); OL.st.day = ''; OL.st.playing = false; OL.render();
  };
  const turn = (v) => { OL.setPref('simple', v); OL.st.room = 'today'; OL.go('today'); scrollTo(0, 0); };
  on.p2on = () => turn(true); on.p2off = () => turn(false); on.p2q = (b) => OL.go('answer', { q: b.dataset.q });
  /** On the old page: one button to try this one. */
  OL.phoneOffer = () => (!OL.prefs.simple ? h`<button class="p2o" data-act="p2on"><span><b>New: simple answers</b><small>How your app is doing, in five lines</small></span><em>Try it</em></button>` : '');

  // ===================================================================================================================== the answers
  // Every answer is judged by a rule the page can say out loud. "Back on 2 days a week" is the owner's own pass line (10 December 2026); where green and
  // orange begin is our choice and stands here once. Always the last 7 days, next to the 7 before.
  const MARK = { good: ['Good', 'M5.5 12.5l4.2 4.2 8.8-9.4'], watch: ['Watch', 'M6 12h12'], fix: ['Fix', 'M12 5.5v8M12 18.2v.1'], none: ['Not yet', 'M6 12h.01M12 12h.01M18 12h.01'] };
  const mark = (l) => h`<i class="lv l-${l}">${svg(MARK[l][1])}</i>`, pill = (l) => h`<span class="pl l-${l}">${MARK[l][0]}</span>`, half = (x, of) => (x / of >= 0.5 ? 'good' : x / of >= 0.25 ? 'watch' : 'fix');
  function answers() {
    const w = peek('today', { days: 7 }) || {}, all = (w.people || {}).now, was = (w.people || {}).before, v = (k) => w[k] || {}, days = (k) => (v(k).days || []).slice(-7), by = (k) => (OL.isN((w.who || {})[k]) ? w.who[k] : v(k).now ? 1 : 0);
    const some = OL.isN(all) && all > 0, b = v('back2').now || 0, n = v('newPeople').now, n0 = v('newPeople').before || 0, looks = by('looksWorn') >= by('piecesAdded'), u = Math.max(by('looksWorn'), by('piecesAdded')), t = v('buyTaps').now || 0, tb = by('buyTaps');
    const list = [
      { k: 'back', q: 'Do people come back?', l: some ? half(b, all) : 'none', yes: ['Yes.', 'Some.', b ? 'Not many.' : 'No.'], a: `${N(b)} of ${N(all)} came back`, days: (w.perDay || []).slice(-7).map((d) => d.people || 0), chart: 'People who opened it, each day',
        rule: ['Under a quarter', 'A quarter to half', 'Half or more'], at: some ? b / all : 0, how: 'Came back means they opened the app on 2 different days this week.', was: OL.isN(was) && was ? `${N(v('back2').before)} of ${N(was)}` : '', now: `${N(b)} of ${N(all)}`,
        job: 'Bring people back', todo: 'Watch where people stopped, then fix that screen.', go: ['replay', 'Watch their visits'], ok: 'They like it enough to return. Keep their screens calm and fast.' },
      { k: 'join', q: 'Are new people joining?', l: !OL.isN(n) ? 'none' : !n ? 'fix' : n < n0 ? 'watch' : 'good', yes: ['Yes.', 'Fewer.', 'No.'], a: n ? `${N(n)} new this week` : 'Nobody new', days: days('newPeople'), chart: 'New people, each day',
        rule: ['Nobody', 'Fewer than last week', 'Same or more'], at: !n ? 0.12 : n < n0 ? 0.5 : 0.85, how: 'New means they made an account this week.', was: N(n0), now: N(n),
        job: 'Get new people in', todo: 'Share your invite link, or run one small ad with its own link, so you see who it brings.', go: ['ads', 'Make a link'], ok: 'New people are coming in. See which ad or post brought them.' },
      { k: 'use', q: 'Do they use it?', l: some ? (u ? (half(u, all) === 'good' ? 'good' : 'watch') : 'fix') : 'none', yes: ['Yes.', 'A little.', 'No.'], a: u ? `${N(u)} of ${N(all)} ${looks ? 'wore a look' : 'added clothes'}` : 'Nobody added clothes or wore a look', days: days(looks ? 'looksWorn' : 'piecesAdded'), chart: looks ? 'Looks worn, each day' : 'Clothes added, each day',
        rule: ['Nobody', 'Less than half', 'Half or more'], at: !u || !some ? 0.12 : 0.34 + Math.min(0.64, u / all * 0.64), how: 'Using it means wearing a look or adding clothes, not only looking around.', was: N(v(looks ? 'looksWorn' : 'piecesAdded').before), now: N(v(looks ? 'looksWorn' : 'piecesAdded').now),
        job: 'Help people get started', todo: 'See at which step people give up when they add clothes or make a look.', go: ['paths', 'See where they stop'], ok: 'People do the main things. See which buttons they like most.' },
      { k: 'buy', q: 'Do they go to buy?', l: some ? (tb ? (tb / all >= 0.2 && tb > 1 ? 'good' : 'watch') : 'fix') : 'none', yes: ['Yes.', 'A little.', 'No.'], a: t ? `${N(tb)} of ${N(all)} tapped Buy` : 'Nobody tapped Buy', days: days('buyTaps'), chart: 'Buy taps, each day',
        rule: ['Nobody', 'One or a few', '1 in 5 or more'], at: !tb || !some ? 0.12 : tb / all >= 0.2 && tb > 1 ? 0.85 : 0.5, how: 'A Buy tap opens the shop. What they pay there, we can not see.', was: N(v('buyTaps').before), now: N(t),
        job: 'Show pieces people want', todo: 'See which pieces people open and then leave.', go: ['market', 'See the Market'], ok: 'People go to the shops. See which ones they pick.' },
    ];
    const ord = ['back', 'use', 'join', 'buy'].map((k) => list.find((x) => x.k === k)); return { list, all, first: ord.find((x) => x.l === 'fix') || ord.find((x) => x.l === 'watch') };
  }
  const bars = (d, c) => { const m = Math.max(1, ...d); return h`<span class="mb ${c || ''}" aria-hidden="true">${d.map((x, i) => h`<i class="${i === d.length - 1 ? 'on' : ''}" data-css="height:${x ? Math.round((x / m) * 30) + 6 : 4}px"></i>`)}</span>`; };
  const says = (x, all) => (x.l === 'none' ? (all === 0 ? 'Nobody opened it' : 'Not counted yet') : h`<b>${x.yes[['good', 'watch', 'fix'].indexOf(x.l)]}</b> ${x.a}`);
  function verdict({ list, all }) {
    const l = Object.fromEntries(list.map((x) => [x.k, x.l])), c = (k) => list.filter((x) => x.l === k).length;
    if (all === 0) return 'Nobody opened the app this week.'; if (l.back === 'none') return 'Your app this week'; if (c('good') === 4) return 'Your app is doing well.';
    if (l.back === 'good' && l.join === 'fix') return 'People stay, but nobody new is joining.'; if (l.back === 'fix') return 'People try it, but they do not come back.'; if (l.back === 'good') return 'People stay. Some things need work.'; return 'Your app needs some work.';
  }
  function today() {
    const A = answers(), f = A.first;
    return h`<section class="ov"><p class="p2k">Your app this week</p><h1>${verdict(A)}</h1><div class="aq">${A.list.map((x) => h`<button class="card" data-act="p2q" data-q="${x.k}" data-f="q${x.k}">${mark(x.l)}<span class="tx"><small>${x.q}</small><span>${says(x, A.all)}</span></span><span class="rt">${pill(x.l)}${bars(x.days)}</span></button>`)}</div>
      ${f ? h`<button class="card ff" data-act="p2q" data-q="${f.k}"><span class="tx"><small>${f.l === 'fix' ? 'Fix this first' : 'Work on this next'}</small><b>${f.job}</b></span>${ic('next')}</button>` : ''}
      <div class="p2e"><button data-room="more">All details</button><button data-act="p2off">Old page</button></div></section>`;
  }
  rooms.answer = { name: 'Answer', need: () => [['today', { days: 7 }, 6e4]], view: (st) => {
    const A = answers(), x = A.list.find((y) => y.k === st.q) || A.list[0], m = Math.max(1, ...x.days), i = ['fix', 'watch', 'good'].indexOf(x.l), names = OL.lastDays(7);
    return h`<section class="an"><p class="p2k">${x.q}</p><h1>${says(x, A.all)}</h1>${pill(x.l)}
      <div class="ag"><div class="card"><h3>${x.chart}</h3><ol class="p2w">${x.days.map((n, d) => h`<li class="${d === x.days.length - 1 ? 'on' : ''}"><b>${N(n)}</b><i data-css="height:${Math.round((n / m) * 84) + 4}px"></i><span>${d === x.days.length - 1 ? 'Today' : OL.weekday(names[d])}</span></li>`)}</ol><p class="wb"><span>This week <b>${x.now}</b></span>${x.was ? h`<span>Week before <b>${x.was}</b></span>` : ''}</p></div>
      <div class="card"><h3>${x.l === 'none' ? 'How we judge it' : `Why it says ${MARK[x.l][0]}`}</h3><ol class="sc">${['fix', 'watch', 'good'].map((l, k) => h`<li class="l-${l}${k === i ? ' me' : ''}"><i></i><b>${MARK[l][0]}</b><span>${x.rule[k]}</span></li>`)}</ol><p>${x.how}</p>${A.all && A.all < 20 ? h`<p>Only ${plural(A.all, 'person', 'people')} opened it this week, so one person can change the color.</p>` : ''}</div>
      <div class="card td"><h3>${x.l === 'good' ? 'What next' : 'What to do'}</h3><p>${x.l === 'good' ? x.ok : x.todo}</p><button class="btn" data-room="${x.go[0]}">${x.go[1]}</button></div></div></section>`;
  } };
  const T = rooms.today, was = T.view, after = T.after, needs = T.need;
  T.need = (st) => (OL.phone() ? [['today', { days: 7 }, 6e4], ['state', {}, 6e4]] : needs(st));
  T.view = (st) => (OL.phone() ? today() : was(st));
  T.after = (st) => { if (!OL.phone()) after(st); };
  rooms.more = { name: 'All details', need: () => [['state', {}, 6e4]], view: () => h`<div class="rh"><div><h1>All details</h1></div></div><section class="card p2more">${MORE.map(([r, q]) => h`<button data-room="${r}"><span><b>${rooms[r].name}</b><small>${q}</small></span>${ic('next')}</button>`)}</section>` };
})();
