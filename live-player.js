// Outflick, live: watching one visit again (1 January 2027). Nothing was filmed: the phone only said "this page, a tap here", and this file
// plays that on our own page pictures. Long quiet moments are cut short unless the switch says otherwise.
(function () {
  'use strict';
  const OL = window.OL, { $, $$, h, N, page, control, ic, put } = OL;
  let P = null; // the visit that is open: {steps, mom: [{i, t, x, y}], at, on, box, side}
  let seenNow = 0;
  const times = (n) => (n > 1 ? `, ${n} times` : '');
  function say(x, i, all) {
    if (x.k === 'look') { const was = all.slice(0, i).filter((y) => y.k === 'look'), two = was[was.length - 2]; return `${two && two.s === x.s ? 'Back on' : 'Opens'} ${page(x.s)}${x.open >= 1500 ? `, and waits ${(x.open / 1000).toFixed(1)} s` : ''}`; }
    if (x.k === 'tap') return x.box ? `Starts typing in “${control(x.c)}”` : `${x.held && !/^Hold /.test(control(x.c)) ? `Holds “${control(x.c)}”` : OL.cap(OL.does(control(x.c)))}${times(x.n)}`;
    if (x.k === 'dead') return x.n > 1 ? `Taps ${N(x.n)} times, nothing happens` : 'Taps here, nothing happens';
    if (x.k === 'off') return `${OL.cap(OL.triesTo(control(x.c)))}${times(x.n)}`;
    if (x.k === 'swipe') return `Swipes ${{ u: 'up', d: 'down', l: 'left', r: 'right' }[x.dir] || ''}${times(x.n)}`;
    if (x.k === 'scroll') return `Scrolls, sees ${Math.round(x.seen)}% of the page`;
    return { act: () => OL.act(x.a), err: () => OL.trouble(x.e), away: () => 'Puts the app away', back: () => 'Comes back', leave: () => 'Leaves the app' }[x.k]();
  }
  const bad = (x) => x.k === 'dead' || x.k === 'off' || x.k === 'err';
  function build(v) {
    const steps = OL.steps(v.events), mom = [];
    steps.forEach((x, i) => (x.more || [[x.t, x.x, x.y]]).forEach(([t, a, b, len]) => mom.push({ i, t, x: a, y: b, len })));
    return { v: v.v, steps, mom, at: 0, on: false, play: 0 };
  }
  const gap = (m, n) => { const g = n.t - m.t, quick = m.i === n.i; return OL.prefs.slow ? Math.max(120, g) : Math.max(quick ? 260 : 650, Math.min(g, quick ? 900 : 1900)); };
  /** How the phone looks at moment n: the page, how far it was scrolled, and the finger. */
  function show(n, calm) {
    if (!P || !P.box || !P.mom.length) return; n = Math.max(0, Math.min(P.mom.length - 1, n)); P.at = n;
    const m = P.mom[n], x = P.steps[m.i], s = x.s || '/', b = P.box; seenNow = 0;
    for (let i = m.i; i >= 0; i--) { const y = P.steps[i]; if (y.k === 'scroll' && !seenNow) seenNow = y.seen; if (y.k === 'look') break; }
    if (b.dataset.s !== s) { b.dataset.s = s; const k = $('.scr', b); put(k, OL.ph(s, 'play')); if (!calm) { k.classList.remove('sw'); void k.offsetWidth; k.classList.add('sw'); } $('.ph', k).addEventListener('pic', roll); }
    roll();
    const f = $('.fing', b), t = $('.trail', b), c = $('.cap', b), hand = ['tap', 'dead', 'off', 'swipe'].includes(x.k);
    f.className = `fing${hand ? '' : ' hid'}${bad(x) ? ' bad' : ''}`; t.replaceChildren(); t.classList.remove('go');
    if (hand) {
      f.style.left = `${m.x / 10}%`; f.style.top = `${m.y / 10}%`;
      if (x.k === 'swipe') { const d = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] }[x.dir] || [0, 0], len = m.len || x.len || 200, ex = Math.max(20, Math.min(980, m.x + d[0] * len)), ey = Math.max(20, Math.min(980, m.y + d[1] * len)); t.innerHTML = `<line x1="${+m.x}" y1="${+m.y}" x2="${+ex}" y2="${+ey}" vector-effect="non-scaling-stroke"/>`; if (!calm) { f.style.left = `${ex / 10}%`; f.style.top = `${ey / 10}%`; t.classList.add('go'); } }
      if (!calm) { void f.offsetWidth; f.classList.add('go'); }
    }
    b.classList.toggle('gone', x.k === 'leave' || x.k === 'away');
    const word = ['act', 'err', 'leave', 'away', 'back'].includes(x.k) ? say(x, m.i, P.steps) : x.k === 'dead' ? 'Nothing happens' : x.k === 'off' ? 'It cannot be pressed' : ''; c.textContent = word; c.className = `cap${word ? '' : ' hid'}${bad(x) ? ' bad' : ''}`;
    mark();
  }
  /** The picture moves up as far as the person had scrolled. */
  function roll() { const im = P && P.box && $('.scr img', P.box), p = im && OL.info(P.box.dataset.s); if (!p) return; const fold = p.fold || p.h, top = Math.max(0, Math.min(p.h - fold, (seenNow / 100) * p.h - fold)); im.style.transform = seenNow ? `translateY(${(-top / p.h) * 100}%)` : ''; }
  function mark() {
    const s = P.side; if (!s) return; const i = P.mom[P.at].i;
    for (const e of $$('[data-stepi]', s)) { const on = +e.dataset.stepi === i, o = e.closest('ol'); e.classList.toggle('on', on); if (!o) continue; if (!on) { e.removeAttribute('aria-current'); continue; } e.setAttribute('aria-current', 'step'); const y = e.offsetTop - o.offsetTop; if (y < o.scrollTop || y + 48 > o.scrollTop + o.clientHeight) o.scrollTop = y - o.clientHeight / 3; }
    put($('.pp', s), h`${ic(P.on ? 'pause' : 'play', !P.on)}${P.on ? 'Pause' : P.at >= P.mom.length - 1 ? 'Watch again' : 'Play'}`);
  }
  function tick() {
    clearTimeout(P.play); if (!P.on) return; if (P.at >= P.mom.length - 1) { P.on = false; mark(); return; } const me = P;
    P.play = setTimeout(() => { if (P !== me || !P.on) return; if (!document.contains(P.box) || document.hidden) { P.on = false; mark(); return; } show(P.at + 1); tick(); }, gap(P.mom[P.at], P.mom[P.at + 1]) / (OL.prefs.speed || 1));
  }
  const to = (step) => { const n = P.mom.findIndex((m) => m.i === step); show(n < 0 ? 0 : n); tick(); };
  function open(el, v, st) {
    if (P) { clearTimeout(P.play); P.on = false; } const side = P && P.v === v.v ? P.side : null; P = build(v); P.box = el; P.side = side;
    delete el.dataset.s; el.innerHTML = '<div class="frame"><div class="scr"></div><svg class="trail" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true"></svg><i class="fing hid"></i><p class="cap hid" role="status"></p></div>';
    if (!P.mom.length) { put($('.scr', el), h`<div class="ph nopic"><span class="wire"><b>Nothing was counted in this visit</b></span></div>`); return; }
    const from = st.at ? P.mom.findIndex((m) => m.t >= st.at) : 0; st.at = 0;
    new Set(P.steps.map((x) => x.s).filter(Boolean)).forEach((s) => OL.picture(s));
    show(Math.max(0, from), true); P.on = !OL.still(); tick();
  }
  function list(el, v) {
    if (!P || P.v !== v.v) P = build(v); P.side = el; const st = P.steps, secs = st.length ? (st[st.length - 1].t - st[0].t) / 1000 : 0, sp = OL.prefs.speed || 1;
    el.innerHTML = String(h`<button class="whoh" ${v.user ? h`data-person="${v.user}"` : ''}>${OL.face(v.u)}<span><b>${v.u ? `@${v.u}` : 'No username yet'}</b><small>${OL.ago(v.at)}, ${OL.time(secs)} in the app</small></span></button>
      <div class="ctl"><button class="btn pp" data-play="1"></button><span class="sps">${[1, 2, 4].map((s) => h`<button class="sp${s === sp ? ' on' : ''}" data-speed="${s}" aria-pressed="${s === sp ? 'true' : 'false'}" aria-label="${s} times as fast">${s}×</button>`)}</span><label class="sw2"><input type="checkbox" data-quiet="1" ${OL.prefs.slow ? '' : h`checked`}><i></i>Skip quiet time</label></div>
      ${v.lang === 'ar' ? h`<p class="nt">They use the app in Arabic. The pictures are in English, so a dot can sit on the other side.</p>` : ''}
      <div class="tlb" aria-hidden="true">${st.map((x, i) => h`<button tabindex="-1" data-stepi="${i}" class="${bad(x) ? 'bad' : x.k === 'act' ? 'good' : ''}" data-css="flex:${Math.max(1, Math.min(x.secs, 20))} 1 0"></button>`)}</div>
      <ol>${st.map((x, i) => h`<li><button data-stepi="${i}" class="${bad(x) ? 'bad' : ''}"><span>${say(x, i, st)}</span><small>${x.secs ? `${N(x.secs)} s` : ''}</small></button></li>`)}</ol>`);
    OL.hydrate(el);
    el.onclick = (e) => {
      const b = e.target.closest('button'); if (!b || !P.mom.length) return; const d = b.dataset;
      if (d.stepi) to(+d.stepi);
      else if (d.play) { P.on = !P.on; if (P.on && P.at >= P.mom.length - 1) show(0); mark(); tick(); }
      else if (d.speed) { OL.setPref('speed', +d.speed); $$('.sp', el).forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); tick(); }
    };
    $('[data-quiet]', el).onchange = (e) => { OL.setPref('slow', !e.target.checked); tick(); };
    if (P.mom.length) mark();
  }
  OL.player = { open, list, say, stop: () => { if (P) { clearTimeout(P.play); P.on = false; } } };
})();
