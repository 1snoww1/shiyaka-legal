// Outflick, live: opening the page, moving between rooms, and keeping it fresh (1 January 2027).
// Unlocking: #t=<ticket> from the owner's phone, or a six-letter code typed on the phone. Loaded last, after the other live-*.js files.
(function () {
  'use strict';
  const OL = window.OL, { $, $$, h, put, read, peek, rooms, on, ic, N } = OL;
  const ORDER = ['today', 'replay', 'pages', 'buttons', 'people', 'paths', 'back', 'market', 'ads', 'updates', 'health', 'reports'];
  const st = (OL.st = { room: 'today' });

  // ------------------------------------------------------------------------------------------------------------------- locked
  const WAIT = 'outflick-live-code'; let asking = 0, knock = null, shownKey = '';
  const lockView = (o) => put($('#lock'), h`<div class="lk1"><span class="walk" aria-hidden="true"><i></i><i></i><i></i></span><h1>${o.title}</h1>${o.code ? h`<p class="code" role="img" aria-label="The code is ${[...o.code].join(' ')}">${[...o.code].map((c) => h`<b>${c}</b>`)}</p>` : ''}<p class="how">${o.how}</p>${o.small ? h`<p class="quiet" role="status">${o.small}</p>` : ''}${o.btn || ''}</div>`);
  const way = (last) => h`<span>In the app on your phone</span><span class="crumbs"><b>Menu</b>${ic('next')}<b>Owner dashboard</b>${ic('next')}<b>${last}</b></span>`;
  const only = (id) => { for (const x of ['lock', 'app']) $(`#${x}`).hidden = x !== id; document.body.classList.toggle('locked', id === 'lock'); };
  function lock(why) {
    clearTimeout(asking); OL.player.stop(); only('lock'); put($('#main'), ''); put($('#nav'), ''); put($('#tools'), ''); shownKey = '';
    lockView({ title: 'Your numbers', how: 'Use the Google account you use in the app.', small: why, btn: h`<button class="btn goog" data-act="google">Continue with Google</button><button class="btn light" data-act="usecode">Use a code instead</button>` });
  }
  async function code(why) {
    clearTimeout(asking); lockView({ title: 'One moment', how: 'Getting a code for this computer.' });
    try { const k = JSON.parse(sessionStorage.getItem(WAIT) || 'null'); knock = k && Date.now() - k.at < 54e4 ? k : null; } catch { knock = null; }
    if (!knock) {
      try { const k = await OL.rpc('analytics_knock'); knock = { code: String(k.code), token: k.token, at: Date.now() }; try { sessionStorage.setItem(WAIT, JSON.stringify(knock)); } catch { /* private window */ } }
      catch (e) { knock = null; lockView({ title: e.kind === 'server' ? 'That did not work' : 'No internet', how: e.kind === 'server' ? 'There is no code right now. Wait a few minutes and try again.' : 'Check your connection, then try again.', btn: h`<button class="btn" data-act="usecode">Try again</button>` }); return; }
    }
    lockView({ title: 'Type this code on your phone', code: knock.code, how: way('Connect a computer'), small: why || 'This page opens by itself.' });
    const mine = knock;
    const poll = async () => {
      if (mine !== knock || OL.getToken()) return;
      if (Date.now() - mine.at > 57e4) { drop(); return code('The last code ran out, so here is a new one.'); }
      if (!document.hidden) { try { await OL.rpc('analytics_read', { token: mine.token, what: 'state', args: {} }); if (mine !== knock) return; drop(); return enter(mine.token); } catch { /* not allowed yet */ } }
      asking = setTimeout(poll, 3000);
    };
    clearTimeout(asking); asking = setTimeout(poll, 3000);
  }
  const drop = () => { knock = null; try { sessionStorage.removeItem(WAIT); } catch { /* fine */ } };
  on.usecode = () => code();
  on.google = async (b) => { b.disabled = true; try { await OL.google(); } catch { b.disabled = false; OL.toast('That did not work. Try again.'); } };
  function enter(token) { OL.setToken(token); clearTimeout(asking); start(); }
  /** ?code= or ?error=: back from Google. Taken out of the address at once. */
  async function fromGoogle() {
    const q = new URLSearchParams(location.search), code = q.get('code'), err = q.get('error') || new URLSearchParams(location.hash.slice(1)).get('error'); if (!code && !err) return false;
    history.replaceState(null, '', location.pathname); only('lock');
    if (!code) { if (OL.getToken()) start(); else lock('Nothing was opened. Try again when you are ready.'); return true; }
    lockView({ title: 'Opening', how: 'One moment.' });
    try { const r = await OL.rpc('analytics_enter', { ticket: await OL.back(code) }); if (!r || !r.token) throw new OL.Trouble('server'); enter(r.token); }
    catch (e) { if (OL.getToken()) start(); else lock(e.kind === 'owner' ? 'That account can not open this page. Choose the Google account you use in the app.' : e.kind === 'offline' || e.kind === 'network' ? 'There was no internet. Try again.' : 'That did not work. Try again.'); }
    return true;
  }
  /** #t=<ticket>: taken out of the address before anything else happens, then swapped for a token. */
  async function ticket() {
    if (!/^#t=/.test(location.hash)) return false; const t = location.hash.slice(3); history.replaceState(null, '', location.pathname + location.search);
    only('lock'); lockView({ title: 'Opening', how: 'One moment.' });
    try { const r = await OL.rpc('analytics_enter', { ticket: t }); if (!r || !r.token) throw new OL.Trouble('server'); enter(r.token); }
    catch (e) { if (OL.getToken()) start(); else lock(e.kind === 'offline' || e.kind === 'network' ? 'There was no internet. Open it from the app again.' : 'That link is too old or was already used. Open it from the app again.'); }
    return true;
  }
  OL.onLocked = () => { OL.setToken(null); drop(); const a = $('#ask'); if (a.open) a.close(); lock('This was locked. Sign in again to go on.'); };
  on.lock = async () => { if (!(await OL.ask('Lock this page?', h`<p>To open it again you sign in with Google, or use a code from the app.</p>`, 'Lock it', 'Cancel'))) return; await OL.write('sign_out').catch(() => {}); if (OL.getToken()) { OL.setToken(null); drop(); lock('Locked.'); } };

  // ---------------------------------------------------------------------------------------------------------------- drawing a room
  let round = 0, slowT = 0, partly = false;
  const keyOf = () => `${st.room}|${OL.view.days}|${OL.view.who}|${(st.room === 'people' && st.person) || ''}${(st.room === 'answer' && st.q) || ''}`;
  function top() {
    const ph = OL.phone(); document.body.classList.toggle('p2', ph); $('#bar').hidden = !ph;
    if (ph) { put($('#nav'), OL.phoneTop(st)); put($('#tools'), ''); put($('#bar'), OL.phoneBar(st)); return; }
    put($('#nav'), h`${ORDER.map((r) => h`<button data-room="${r}" data-f="room${r}" class="${r === st.room ? 'on' : ''}" ${r === st.room ? h`aria-current="page"` : ''}>${rooms[r].name}</button>`)}`);
    const n = $('#nav'), o = $('.on', n); if (o && n.dataset.at !== st.room) { n.dataset.at = st.room; n.scrollLeft = o.offsetLeft - n.offsetLeft - 60; }
    const l = navigator.onLine === false ? null : peek('live'); // never "now" from before the internet went
    put($('#tools'), h`${['back', 'updates', 'ads', 'reports'].includes(st.room) ? '' : h`<div class="seg" role="group" aria-label="Time">${[[1, 'Today'], [7, '7 days'], [30, '30 days'], [90, '90 days']].map(([d, t]) => h`<button data-days="${d}" data-f="d${d}" class="${d === OL.view.days ? 'on' : ''}" aria-pressed="${d === OL.view.days ? 'true' : 'false'}">${t}</button>`)}</div>`}<label class="sw2"><input type="checkbox" id="who" ${OL.view.who === 'all' ? h`checked` : ''}><i></i>Include me and testers</label><span class="sp1"></span>${l && !OL.soon() ? h`<button class="nowp" data-room="today"><i class="puls${l.now ? '' : ' off'}"></i>${N(l.now)} now</button>` : ''}<button class="btn light lockb" data-act="lock" aria-label="Lock this computer">${ic('lock')}<span>Lock this computer</span></button>`);
  }
  const bone = h`<div class="bones" aria-hidden="true"><i class="b1"></i><i class="b2"></i><div><i></i><i></i></div><div class="b3"><i></i><i></i><i></i></div></div><p class="sr" role="status">Loading</p>`;
  function banner() {
    const s = peek('state'), l = [];
    if (navigator.onLine === false) { if (shownKey) l.push('You are offline. These are the last numbers that were loaded.'); } else if (partly) l.push(h`Some parts did not load. <button class="lk" data-act="again">Try again</button>`);
    if (s && s.on === false && st.room !== 'health') l.push(h`Counting is switched off, so nothing new comes in. <button class="lk" data-room="health">Open Health</button>`);
    const upd = s && OL.isN(s.onNew) && s.people ? ` ${N(Math.min(s.onNew, s.people))} of ${OL.plural(s.people, 'person has', 'people have')} it so far.` : '', about = !['ads', 'reports', 'health', 'back', 'updates'].includes(st.room);
    if (s && s.detailSince === null && about) l.push(`Taps start to appear as people get the new update. Until then you see what we already knew.${upd}`);
    else if (s && s.detailSince && about && s.detailSince > OL.lastDays(OL.view.days)[0]) l.push(`Taps and visits are counted since ${OL.day(s.detailSince)}, from people with the new update.${upd} People, pieces and looks go back further.`);
    if (OL.phone()) l.splice(0, l.length, ...l.filter((x) => typeof x !== 'string' || !/new update/.test(x))); // said in one quiet line at the end of Today
    put($('#note'), h`${OL.phoneOffer()}${l.map((x) => h`<p class="note">${x}</p>`)}`);
  }
  function draw() {
    const r = rooms[st.room], main = $('#main'); if (!OL.getToken()) return;
    const v = r.view(st); main.classList.remove('wait');
    if (v.shell) { put(main, v.shell); for (const k in v.parts) if (v.parts[k] !== undefined) put($(`[data-r="${k}"]`, main), v.parts[k]); } else put(main, v);
    main.dataset.room = st.room; shownKey = keyOf(); if (r.after) r.after(st); top(); banner(); if (r.late) r.late(st); $$('[data-auto]').forEach((e) => moreSeen.observe(e));
  }
  const WORDS = { offline: ['You are offline', 'The numbers come back with the internet.'], network: ['We could not reach the server', 'It may be your internet. Nothing is lost.'], server: ['Something went wrong on our side', 'Nothing is lost. Try again in a minute.'] };
  async function render() {
    if (!OL.getToken()) return; if ((st.room === 'more' || st.room === 'answer') && !OL.phone()) st.room = 'today'; const r = rooms[st.room], need = [...OL.NEED, ...r.need(st)], mine = ++round, have = ([w, a]) => peek(w, a) !== undefined, main = $('#main');
    clearTimeout(slowT); top();
    if (need.every(have)) { if (r.fix && r.fix(st)) return render(); draw(); }
    else if (shownKey === keyOf()) slowT = setTimeout(() => { if (mine === round) draw(); }, 350); // same room, one more detail: no blink when it is quick
    else if (main.dataset.room === st.room && shownKey) main.classList.add('wait');
    else { main.dataset.room = ''; main.classList.remove('wait'); put(main, bone); }
    const first = need[OL.NEED.length], res = await Promise.allSettled(need.map(([w, a, age]) => read(w, a, age)));
    if (mine !== round || !OL.getToken()) return; clearTimeout(slowT);
    const bad = res.filter((x) => x.status === 'rejected').map((x) => x.reason.kind || 'server'); partly = bad.length > 0;
    if (!have(first)) { const [t, p] = WORDS[bad[0]] || WORDS.server; partly = false; main.classList.remove('wait'); main.dataset.room = ''; shownKey = ''; put(main, h`<section class="card none"><h2>${t}</h2><p>${p}</p><button class="btn" data-act="again">Try again</button></section>`); banner(); return; }
    if (r.fix && r.fix(st)) return render();
    draw();
  }
  let soon = 0; OL.render = () => { cancelAnimationFrame(soon); soon = requestAnimationFrame(() => render()); };
  on.again = () => { partly = false; render(); };

  // ------------------------------------------------------------------------------------------------------------- moving around
  const snap = () => ({ room: st.room, page: st.page, mode: st.mode, spot: st.spot, person: st.person, visit: st.visit, sel: st.sel, note: st.note, q: st.q });
  OL.go = (room, more = {}) => {
    const y = scrollY, stay = room === st.room && (room === 'pages' || room === 'replay'); history.replaceState({ ...snap(), y }, ''); st.playing = false; if (room !== 'replay') OL.player.stop();
    Object.assign(st, { room, spot: null, dead: null }, more); history.pushState(snap(), '', `#${room}`); if (!stay) scrollTo(0, 0); return render();
  };
  addEventListener('popstate', (e) => { if (!OL.getToken() || /^#t=/.test(location.hash)) return; const s = e.state, r = location.hash.slice(1); Object.assign(st, s || { room: rooms[r] ? r : 'today', person: null }); st.playing = false; if (st.room !== 'replay') OL.player.stop(); render().then(() => scrollTo(0, (s && s.y) || 0)); });
  addEventListener('hashchange', () => { ticket(); });

  // ------------------------------------------------------------------------------------------------------------- taps and typing
  const glide = (e, block) => e && e.scrollIntoView({ block, behavior: OL.still() ? 'auto' : 'smooth' }), fewer = () => { for (const k of ['more_b', 'more_p', 'more_c', 'more_m']) delete st[k]; };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || (b.form && b.type === 'submit')) return; const d = b.dataset;
    if (d.room) OL.go(d.room, d.room === 'people' ? { person: null } : {});
    else if (d.days) { OL.setPref('days', +d.days); st.day = ''; st.playing = false; render(); }
    else if (d.set) { if (d.set === 'day') st.playing = false; st[d.set] = d.v; if (d.set === 'mode') st.spot = st.dead = null; fewer(); render(); }
    else if (d.node) { st.sel = d.node; render(); if (innerWidth <= 1080) setTimeout(() => glide($('#side'), 'nearest'), 60); }
    else if (d.visit) { OL.go('replay', { visit: d.visit, at: +d.at || 0, ...(st.room === 'replay' ? {} : { vf: 'all' }) }); if (innerWidth <= 760 && d.f) glide($('[data-r=stage]'), 'start'); }
    else if (d.person) OL.go('people', { person: d.person });
    else if (d.page) OL.go('pages', { page: d.page, mode: d.mode || (st.room === 'pages' ? st.mode : 'taps'), spot: d.spotc || null, more_c: undefined });
    else if (d.spot) { st.spot = st.spot === d.spot ? null : d.spot; OL.outline($('#heatpic'), st.page, st.spot); if (innerWidth <= 760) glide($('#heatpic .ring'), 'center'); }
    else if (d.dead) { st.dead = st.dead === d.dead ? null : d.dead; if (st.dead) { st.mode = 'dead'; st.spot = null; } st.goDead = !!st.dead; render().then(OL.pickDead); }
    else if (d.more) { const k = `more_${d.more}`; st[k] = (st[k] || { c: 12, m: 12 }[d.more] || 60) + 60; render(); }
    else if (d.done) on.done(b); else if (d.do) on[d.do](b); else if (d.act) on[d.act](b);
    else if (d.nopage) OL.toast('We have no picture of the page this button is on.');
  });
  for (const w of ['pointerover', 'pointerout']) document.addEventListener(w, (e) => { const b = e.pointerType === 'mouse' && e.target.closest('[data-spot]'); if (b) OL.outline($('#heatpic'), st.page, w === 'pointerover' ? b.dataset.spot : st.spot); });
  let typeT = 0;
  document.addEventListener('input', (e) => { const t = e.target; if (t.dataset.type) { st[t.dataset.type] = t.value; fewer(); clearTimeout(typeT); typeT = setTimeout(draw, t.tagName === 'SELECT' ? 0 : 140); } else if (t.id === 'dayr') $('.dlab').textContent = OL.day(OL.lastDays(OL.view.days)[+t.value], 1); });
  document.addEventListener('change', (e) => { const t = e.target; if (t.id === 'who') { OL.setPref('who', t.checked ? 'all' : 'people'); render(); } else if (t.id === 'dayr') { st.playing = false; st.day = OL.lastDays(OL.view.days)[+t.value]; render(); } });
  const moreSeen = new IntersectionObserver((es) => { for (const x of es) if (x.isIntersecting) { moreSeen.unobserve(x.target); const b = $('[data-more]', x.target); if (b) b.click(); } }, { rootMargin: '300px' });
  let wide = innerWidth, sizeT = 0; addEventListener('resize', () => { if (innerWidth === wide) return; wide = innerWidth; clearTimeout(sizeT); sizeT = setTimeout(() => { if (OL.getToken() && shownKey) draw(); }, 120); });

  // ---------------------------------------------------------------------------------------------------- fresh every 20 seconds
  let beat = 0;
  async function fresh() {
    if (document.hidden || navigator.onLine === false || !OL.getToken() || !shownKey) return; const r = rooms[st.room], mine = round;
    await Promise.allSettled([['live', {}, 1], ...(r.live || [])].map(([w, a, age]) => read(w, a, age))); if (mine !== round || !shownKey || $('#ask').open || (document.activeElement && document.activeElement.id === 'dayr')) return;
    if (r.live) draw(); else top();
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) fresh(); });
  for (const w of ['online', 'offline']) addEventListener(w, () => { if (OL.getToken()) (w === 'online' ? render() : (top(), banner())); });

  function start() {
    only('app'); const r = location.hash.slice(1); if (rooms[r]) st.room = r;
    history.replaceState(snap(), '', `${location.pathname}${location.search}#${st.room}`); clearInterval(beat); beat = setInterval(fresh, 20000); render(); fresh();
  }
  fromGoogle().then((g) => g || ticket()).then((done) => { if (!done) { if (OL.getToken()) start(); else lock(); } });
})();
