// Outflick, live: the page on a phone (1 January 2027; the owner: "the dashboard looks confusing on mobile view").
// One thing at a time: four places and "More" at the bottom, time and lock behind one button, Today as a short list, and nothing empty is shown.
// The laptop page is untouched. OL.phone() says whether this look is on; it is chosen on the page itself and can be taken back.
(function () {
  'use strict';
  const OL = window.OL, { h, peek, N, plural, time, page, ph, ic, rooms, on, bits } = OL;
  OL.phone = () => innerWidth <= 760 && OL.prefs.simple === true;
  const DAYS = { 1: 'Today', 7: '7 days', 30: '30 days', 90: '90 days' };
  const BAR = [['today', 'Today', 'M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-3H4zM14 7h6V4h-6z'], ['replay', 'Replay', 'M8 5.5v13l10.5-6.5z'], ['pages', 'Heatmaps', 'M7 3h10a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 17 21H7a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 7 3zM12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z'], ['people', 'People', 'M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 19.5c.4-3.3 3-5.2 6.5-5.2s6.1 1.9 6.5 5.2M16 11.3a3.2 3.2 0 0 0 0-6.2M18 14.7c2 .7 3.2 2.3 3.5 4.8'], ['more', 'More', 'M5 12h.01M12 12h.01M19 12h.01']];
  const MORE = [['buttons', 'Which buttons people tap, and which nobody does'], ['paths', 'Where people stop half way'], ['back', 'How many new people return later'], ['market', 'What people look at and go to buy'], ['ads', 'What each ad costs you'], ['updates', 'Did the last update help?'], ['health', 'Is the app working well?'], ['reports', 'Your Sunday report, in plain words']];
  const svg = (d) => h`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;

  OL.phoneTop = (st) => { const inMore = MORE.some(([r]) => r === st.room), timed = !['back', 'updates', 'ads', 'reports', 'more'].includes(st.room);
    return h`${inMore ? h`<button class="p2b" data-room="more">${ic('back')}More</button>` : h`<p class="p2n">Outflick</p>`}<button class="p2t" data-act="p2sheet" aria-label="Time and settings">${timed ? DAYS[OL.view.days] : 'Settings'}${svg('M7 10l5 5 5-5')}</button>`; };
  OL.phoneBar = (st) => h`${BAR.map(([r, n, d]) => { const me = r === st.room || (r === 'more' && MORE.some(([x]) => x === st.room)); return h`<button data-room="${r}" data-f="room${r}" class="${me ? 'on' : ''}" ${me ? h`aria-current="page"` : ''}>${svg(d)}<span>${n}</span></button>`; })}`;
  on.p2sheet = async () => {
    const r = await OL.ask('What to show', h`<div class="p2r" role="radiogroup" aria-label="Time">${Object.entries(DAYS).map(([d, n]) => h`<label><input type="radio" name="days" value="${d}" ${+d === OL.view.days ? h`checked` : ''}><span>${n}</span></label>`)}</div><label class="sw2"><input type="checkbox" name="who" ${OL.view.who === 'all' ? h`checked` : ''}><i></i>Include me and testers</label><button type="button" class="p2l" data-act="lock">${ic('lock')}Lock this page</button>`, 'Show');
    if (!r) return; OL.setPref('days', +r.days || 7); OL.setPref('who', r.who ? 'all' : 'people'); OL.st.day = ''; OL.st.playing = false; OL.render();
  };
  const turn = (v) => { OL.setPref('simple', v); OL.st.map = false; OL.st.room = 'today'; OL.go('today'); scrollTo(0, 0); };
  on.p2on = () => turn(true); on.p2off = () => turn(false); on.p2map = () => { OL.st.map = !OL.st.map; OL.render(); }; on.p2fix = () => { OL.st.allfix = true; OL.render(); };
  /** On the old phone page: one button to try this one. */
  OL.phoneOffer = () => (innerWidth <= 760 && !OL.prefs.simple ? h`<button class="p2o" data-act="p2on"><span><b>Simpler phone view</b><small>Same numbers, one thing at a time</small></span><em>Try it</em></button>` : '');

  // ===================================================================================================================== Today
  const WORD = { 1: 'Today', 7: 'This week', 30: 'The last 30 days', 90: 'The last 90 days' };
  const ROWS = [['newPeople', 'New people'], ['piecesAdded', 'Pieces added'], ['looksWorn', 'Looks worn'], ['buyTaps', 'Buy taps']];
  const ALL = [['people', 'People'], ['back2', 'On 2 days or more'], ['visits', 'Visits'], ['secs', 'Time in one visit', time], ...ROWS, ['messages', 'Messages and comments'], ['listings', 'Put up for sale']];
  function today(st) {
    const w = peek('today', { days: 7 }) || {}, t = peek('today') || {}, m = peek('map') || {}, s = peek('state') || {}, live = peek('live') || {}, b = w.back2 || {}, p = w.people || {}, vs = (peek('visits') || []).slice().sort((x, y) => OL.when(y.at) - OL.when(x.at));
    const week = (w.perDay || []).slice(-7), top = Math.max(1, ...week.map((d) => d.people || 0)), seen = (x) => (x.people || 0) + (x.guests || 0), pages = (m.pages || []).filter((x) => seen(x) > 0).sort((x, y) => seen(y) - seen(x)).slice(0, 5), most = pages.length ? seen(pages[0]) : 1;
    const few = s.people && OL.isN(s.onNew) && s.onNew < s.people;
    return { shell: h`<div data-r="a"></div><div data-r="b"></div><div data-r="c"></div><div data-r="d"></div><div data-r="e"></div>${st.map ? h`<div class="mapw p2m"><section class="mapc" aria-label="The map of your app"><div data-r="days"></div><div id="map" data-keep="map"></div><div data-r="key"></div></section><aside id="side" data-r="side" aria-label="The page you picked"></aside></div>` : ''}<div data-r="z"></div>`, parts: {
      a: h`<section class="card p2h"><p class="p2k">Came back this week</p>${OL.isN(p.now) ? (p.now ? h`<h1><b>${N(b.now)}</b> of ${N(p.now)} people</h1><p class="p2s">opened the app on 2 days or more.${OL.isN(b.before) && p.before ? ` Last week it was ${N(b.before)} of ${N(p.before)}.` : ''}</p>` : h`<h1>Nobody yet</h1><p class="p2s">No one opened the app in the last 7 days.</p>`) : h`<h1>–</h1>`}${week.length ? h`<ol class="p2w" aria-label="People each day">${week.map((d, i) => h`<li class="${i === week.length - 1 ? 'on' : ''}"><b>${N(d.people)}</b><i data-css="height:${Math.round(((d.people || 0) / top) * 64) + 4}px"></i><span>${i === week.length - 1 ? 'Today' : OL.weekday(d.d)}</span></li>`)}</ol>` : ''}</section>`,
      b: h`<h2>${WORD[OL.view.days]}</h2><section class="card p2l4">${ROWS.map(([k, n]) => { const x = t[k] || {}, by = (t.who || {})[k]; return h`<div><span>${n}${x.now > 1 && by ? h`<small>by ${plural(by, 'person', 'people')}</small>` : ''}</span><b>${N(x.now)}</b></div>`; })}<details><summary>Compare with before</summary><table><thead><tr><th></th><th>Now</th><th>Before</th></tr></thead><tbody>${ALL.map(([k, n, f]) => h`<tr><th>${n}</th><td>${(f || N)((t[k] || {}).now)}</td><td>${(f || N)((t[k] || {}).before)}</td></tr>`)}</tbody></table></details></section>`,
      c: bits.fixes(st.allfix ? 9 : 1),
      d: vs.length || live.now ? h`<div class="hd2"><h2>Who opened it</h2>${live.now ? h`<span class="p2live"><i class="puls"></i>${N(live.now)} now</span>` : ''}</div><section class="card p2v">${vs.slice(0, 3).map((v) => bits.visitRow(v, null, 1))}${vs.length > 3 ? h`<button class="p2a" data-room="replay">See all visits</button>` : ''}</section>` : '',
      e: pages.length ? h`<h2>Most opened pages</h2><section class="card p2g">${pages.map((x) => h`<button data-page="${x.s}"><span class="th">${ph(x.s, 'mini')}</span><span><b>${page(x.s)}</b><i class="p2r2"><i data-css="width:${Math.round((seen(x) / most) * 100)}%"></i></i></span><em>${N(seen(x))}</em></button>`)}<button class="p2a" data-act="p2map">${st.map ? 'Hide the map' : 'Show how people move, as a map'}</button></section>` : '',
      ...(st.map ? bits.mapParts(st) : {}),
      z: h`<p class="p2f">${few ? h`Taps and visits come from people with the new version: ${N(s.onNew)} of ${N(s.people)} so far.` : ''}</p><button class="p2u" data-act="p2off">Back to the old phone view</button>`,
    } };
  }
  const T = rooms.today, was = T.view, after = T.after;
  T.view = (st) => (OL.phone() ? today(st) : was(st));
  T.after = (st) => { if (!OL.phone() || st.map) after(st); };
  rooms.more = { name: 'More', need: () => [['state', {}, 6e4]], view: () => h`<div class="rh"><div><h1>More</h1></div></div><section class="card p2more">${MORE.map(([r, q]) => h`<button data-room="${r}"><span><b>${rooms[r].name}</b><small>${q}</small></span>${ic('next')}</button>`)}</section><p class="p2f">The big map and all sections side by side are on your laptop.</p>` };
})();
