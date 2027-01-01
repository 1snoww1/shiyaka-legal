// Outflick, live: everything that is drawn (1 January 2027): our own page pictures, heatmaps, the map with people walking, and the charts.
(function () {
  'use strict';
  const OL = window.OL, { $, $$, h, slot, hydrate, read, peek, N, page } = OL;

  // -------------------------------------------------------------------------------------------------------------- page pictures
  // A picture is asked for only when it is about to be seen, and stays in this tab's memory only.
  const got = new Map(), ask = new Map();
  const list = () => peek('pictures') || [], info = (s) => list().find((p) => p.s === s);
  function picture(s) {
    if (got.has(s)) return Promise.resolve(got.get(s));
    if (!info(s)) return Promise.resolve(null);
    if (!ask.has(s)) ask.set(s, read('pictures', { s }, 36e5).then((p) => { const ok = p && /^data:image\/(jpeg|png|webp);base64,/.test(p.jpg || '') ? p : null; if (ok) got.set(s, ok); return ok; }, () => null).finally(() => ask.delete(s)));
    return ask.get(s);
  }
  const pictures = {
    clear() { got.clear(); ask.clear(); },
    fill(root) {
      for (const e of $$('[data-pic]', root)) { const s = e.dataset.pic, have = got.get(s); if (have) { set(e, have); continue; } if (!info(s)) { e.classList.add('nopic'); continue; } seen.observe(e); }
      for (const e of $$('[data-crop]', root)) { const [s, c] = e.dataset.crop.split('|'), have = got.get(s); if (have) crop(e, have, c); else if (info(s)) seen.observe(e); else e.classList.add('nospot'); }
    },
  };
  const seen = new IntersectionObserver((es) => { for (const x of es) if (x.isIntersecting) { seen.unobserve(x.target); const e = x.target; if (e.dataset.pic) picture(e.dataset.pic).then((p) => (p ? set(e, p) : e.classList.add('nopic'))); else { const [s, c] = e.dataset.crop.split('|'); picture(s).then((p) => (p ? crop(e, p, c) : e.classList.add('nospot'))); } } }, { rootMargin: '250px' });
  function set(e, p) { const i = $('img', e); if (i && i.src !== p.jpg) { i.src = p.jpg; i.hidden = false; } e.classList.add('has'); e.dispatchEvent(new CustomEvent('pic', { detail: p })); }
  function crop(e, p, c) {
    const b = p.spots && p.spots[c]; if (!b) { e.classList.add('nospot'); return; }
    const [x, y, w, ht] = b, W = 92, H = 54, k = Math.min(W / w, H / ht, 1.1), f = document.createElement('i'), i = new Image(); // the button itself, cut out of its page
    f.style.cssText = `width:${w * k}px;height:${ht * k}px`; i.alt = ''; i.src = p.jpg; i.style.cssText = `width:${p.w * k}px;height:${p.h * k}px;left:${-x * k}px;top:${-y * k}px`; f.append(i); e.replaceChildren(f);
  }
  /** One of our pages as a phone screen. `whole`: as tall as the page itself. */
  const ph = (s, cls = '', inner = '', whole = false) => { const p = info(s), w = (p && p.w) || 393, hh = p ? (whole ? p.h : p.fold || Math.min(p.h, w * 2.17)) : 852; return h`<div class="ph ${cls}" data-pic="${s}" data-css="aspect-ratio:${Number(w)}/${Number(hh)}"><img alt="${page(s)}" width="${w}" height="${(p && p.h) || 852}" hidden><span class="wire" aria-hidden="true"><b>${page(s)}</b><i></i><i></i><i></i></span>${inner}</div>`; };

  // ------------------------------------------------------------------------------------------------------------------- heatmaps
  const RAMP = [[255, 226, 120], [255, 150, 40], [226, 45, 30], [150, 8, 30]];
  /** Draws on a .ph: taps (soft spots at each button's place), dead (numbered red marks), down (how many saw each part). */
  function heat(box, pg, mode, p) {
    $$('canvas,.dead,.band,.hotn,.nomark', box).forEach((e) => e.remove()); if (!pg || !p) return;
    const fold = p.fold || p.h, whole = box.classList.contains('whole') ? p.h : Math.min(fold, p.h), at = (html) => { const t = document.createElement('template'); t.innerHTML = String(html); hydrate(t.content); box.append(t.content); };
    const dead = (pg.dead || []).filter((d) => d.n > 0), none = (t) => at(h`<p class="nomark">${t}</p>`);
    if (OL.since && !OL.since()) return none('Taps will show here');
    if (mode === 'down') {
      const v = (pg.seen || []).slice(); if (!v.length || !v.some(OL.isN)) return none('Nothing scrolled yet');
      for (let i = 0; i * 10 < (fold / p.h) * 100 && i < v.length; i++) v[i] = 100; // the first screen is seen by everyone who opened the page
      let was = 101;
      for (let i = 0; i < 10; i++) { const a = v[i + 1] ?? v[i], lab = Math.round(v[i]), show = i === 0 || was - lab >= 7; at(h`<div class="band" data-css="top:${i * 10}%;height:10%;background:rgba(20,18,23,${((1 - (a || 0) / 100) * 0.72).toFixed(3)})">${show ? h`<span><u><b>${OL.part(v[i], pg.views)}</b> ${i ? 'got this far' : 'saw the top'}</u></span>` : ''}</div>`); if (show) was = lab; }
      return;
    }
    if (mode === 'dead') {
      if (!dead.length) return none('No taps for nothing here');
      if (!dead.some(OL.repeats)) none('A few stray taps, nothing that repeats');
      dead.slice(0, 20).forEach((d) => at(h`<div class="dead${OL.repeats(d) ? '' : ' stray'}" data-at="${d.x},${d.y}" data-css="left:${Math.min(94, Math.max(6, d.x / 10))}%;top:${(d.y / 1000) * (fold / whole) * 100}%"><b>${N(d.n)}</b></div>`)); pickDead(); return;
    }
    const spots = p.spots || {}, all = (pg.controls || []).filter((c) => c.taps > 0 && spots[c.c] && spots[c.c][1] < whole).map((c) => ({ b: spots[c.c], t: c.taps })).concat(dead.map((d) => ({ b: [(d.x / 1000) * p.w - 22, (d.y / 1000) * fold - 22, 44, 44], t: d.n })));
    if (!all.length) return none(pg.views ? 'No taps on this page yet' : 'Nobody opened this page yet');
    const k = 0.5, W = Math.round(p.w * k), H = Math.round(whole * k), c = document.createElement('canvas'); c.width = W; c.height = H; c.setAttribute('aria-hidden', 'true');
    const g = c.getContext('2d', { willReadFrequently: true }), top = Math.max(...all.map((x) => x.t)); let z = 7; const rnd = () => (z = (z * 16807) % 2147483647) / 2147483647;
    for (const x of all) { const [l, t, w, hh] = x.b, n = Math.max(2, Math.round((13 * x.t) / top)); for (let i = 0; i < n; i++) { const px = (l + w / 2 + (rnd() - 0.5) * w * 0.55) * k, py = (t + hh / 2 + (rnd() - 0.5) * hh * 0.5) * k, r = 13 + Math.min(w, hh, 300) / 14, q = g.createRadialGradient(px, py, 0, px, py, r); q.addColorStop(0, `rgba(0,0,0,${0.16 + (0.34 * x.t) / top})`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(px - r, py - r, 2 * r, 2 * r); } }
    const im = g.getImageData(0, 0, W, H), d = im.data;
    for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] / 255; if (a < 0.03) { d[i + 3] = 0; continue; } const t = Math.min(2.999, a * 3.1), j = t | 0, f = t - j; for (let q = 0; q < 3; q++) d[i + q] = RAMP[j][q] + (RAMP[j + 1][q] - RAMP[j][q]) * f; d[i + 3] = Math.min(225, 70 + a * 210); }
    g.putImageData(im, 0, 0); box.append(c);
    if (box.classList.contains('whole')) all.sort((a, b) => b.t - a.t).slice(0, 6).forEach((x) => at(h`<span class="hotn" data-css="left:${Math.min(88, Math.max(12, ((x.b[0] + x.b[2] / 2) / p.w) * 100))}%;top:${Math.min(97, ((x.b[1] + x.b[3] / 2) / whole) * 100)}%">${N(x.t)}</span>`));
  }
  /** The one spot that was picked in the list stands out from the others, and comes into view once (the picture may still be loading then). */
  const pickDead = () => { const a = OL.st && OL.st.dead; $$('.dead').forEach((e) => { e.classList.toggle('me', !!a && e.dataset.at === a); e.classList.toggle('dim', !!a && e.dataset.at !== a); }); const me = a && OL.st.goDead && $('#heatpic .dead.me'); if (!me) return; OL.st.goDead = false; setTimeout(() => { const e = $('#heatpic .dead.me'); if (e) e.scrollIntoView({ block: 'center', behavior: OL.still() ? 'auto' : 'smooth' }); }, 80); };
  /** A page picture with its heat, drawn as soon as the picture is there. */
  const hot = (name, s, pg, mode, cls = '', whole = false) => h`<div class="hotbox" ${slot(name, [s, mode, pg, whole], (e) => { const b = $('.ph', e); b.addEventListener('pic', (x) => heat(b, pg, mode, x.detail)); const p = got.get(s); if (p) heat(b, pg, mode, p); else if (!info(s)) blank(b, pg, mode); })}>${ph(s, `${cls}${whole ? ' whole' : ''}`, '', whole)}</div>`;
  // no picture of this page: taps for nothing still have their place
  const blank = (b, pg, mode) => pg && mode !== 'down' && heat(b, { ...pg, controls: [] }, mode, { w: 393, h: 852, fold: 852, spots: {} });
  function outline(box, s, c) { $$('.ring', box).forEach((e) => e.remove()); const p = got.get(s), b = p && c && p.spots && p.spots[c], k = $('.ph', box); if (!b || !k) return; const r = document.createElement('i'), W = k.classList.contains('whole') ? p.h : p.fold || p.h; r.className = 'ring'; r.style.cssText = `left:${(b[0] / p.w) * 100}%;top:${(b[1] / W) * 100}%;width:${(b[2] / p.w) * 100}%;height:${(b[3] / W) * 100}%`; k.append(r); }

  // ------------------------------------------------------------------------------------------------------------------- the map
  const OUT = [['worn', 'Wore a look', /builder/], ['added', 'Added a piece', /garment\/new|garment\/batch/], ['buy', 'Tapped Buy', /product/], ['left', 'Left the app', null]];
  /** m = the map's answer for the chosen time, base = for the whole period (places come from it, so nothing jumps between days). */
  function map(el, m, base, sel, opt) {
    const W = el.clientWidth, tall = W < 720, empty = !(base.pages || []).some((p) => p.people || p.guests || p.views);
    let L;
    if (empty) { const have = new Set(list().map((p) => p.s)), e = OL.tree(have).map(([a, b], i) => ({ a, b, n: 99 - i })), s = new Set(e.flatMap((x) => [x.a, x.b])); L = OL.layout([...s].map((x, i) => ({ s: x, people: 99 - i })), e, 99); }
    else L = OL.layout(base.pages.filter((p) => p.s && p.s !== '/demo/owner' && (p.people || p.guests || p.views)), base.edges || []);
    if (!L.nodes.length) { el.replaceChildren(); return L; }
    const cols = Math.max(...L.nodes.map((n) => n.col)), nw = tall ? Math.min(74, W / 4 - 10) : 88, nh = tall ? nw * 1.27 : 112, bw = tall ? 96 : 124, bh = tall ? 150 : 210, step = tall ? nh + 92 : 190, H = tall ? bh + 92 + cols * step + 66 : 780;
    const XY = new Map(L.nodes.map((n) => { const big = n.col === 0; return [n.s, tall ? { x: big ? W / 2 : (n.slot + 0.5) * (W / 4), y: big ? bh / 2 + 8 : bh + 92 + (n.col - 1) * step + nh / 2, big } : { x: [0.085, 0.31, 0.535, 0.745][n.col] * W, y: big ? 385 : 100 + n.slot * 190, big }]; }));
    const src = OUT.map(([, , re]) => (re ? L.nodes.find((n) => re.test(n.s)) : null)), outXY = OUT.map((_, i) => (tall ? { x: (i + 0.5) * (W / 4), y: H - 62 } : { x: W - 96, y: 100 + i * 190 }));
    const pg = new Map((m.pages || []).map((p) => [p.s, p])), en = new Map((m.edges || []).map((e) => [e.a + ' ' + e.b, e.n])), num = (e) => (empty ? 0 : en.get(e.a + ' ' + e.b) || 0);
    const P = (p, out) => (tall ? { x: p.x, y: p.y + (out ? 1 : -1) * ((p.big ? bh : nh) / 2) + (out ? 40 : 0) } : { x: p.x + (out ? 1 : -1) * ((p.big ? bw : nw) / 2), y: p.y });
    const draw = L.edges.map((e) => ({ a: P(XY.get(e.a), 1), b: P(XY.get(e.b), 0), n: num(e), on: e.a === sel || e.b === sel }));
    if (!empty) {
      OUT.forEach(([k], i) => { if (src[i] && m.outs && m.outs[k]) draw.push({ a: P(XY.get(src[i].s), 1), b: outXY[i], n: m.outs[k], on: src[i].s === sel }); });
      L.nodes.map((n) => ({ n, p: pg.get(n.s) })).filter((x) => x.p && x.p.left > 0).map((x) => ({ s: x.n.s, v: x.p.left })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v).slice(0, 3).forEach((x) => draw.push({ a: P(XY.get(x.s), 1), b: outXY[3], n: x.v, bad: true, on: x.s === sel }));
    }
    const top = Math.max(1, ...draw.map((d) => d.n)), per = Math.max(1, Math.ceil(top / 8)), still = OL.still(), wide = tall ? 20 : 34;
    const path = (a, b) => { const r = (v) => Math.round(v * 10) / 10; return tall ? `M${r(a.x)},${r(a.y)}C${r(a.x)},${r((a.y + b.y) / 2)} ${r(b.x)},${r((a.y + b.y) / 2)} ${r(b.x)},${r(b.y)}` : `M${r(a.x)},${r(a.y)}C${r((a.x + b.x) / 2)},${r(a.y)} ${r((a.x + b.x) / 2)},${r(b.y)} ${r(b.x)},${r(b.y)}`; };
    const svg = draw.map((e, i) => { const d = path(e.a, e.b), w = empty || !e.n ? 2 : Math.max(2, (e.n / top) * wide), dur = 4.5 + (i % 4) * 0.7, k = empty || !e.n ? 0 : Math.max(1, Math.round(e.n / per)); return h`<path d="${d}" class="ed${e.bad ? ' bad' : ''}${e.on ? ' on' : ''}" stroke-width="${w.toFixed(1)}"/>${Array.from({ length: k }, (_, j) => h`<circle r="${tall ? 3 : 3.6}" class="${e.bad ? 'bad' : ''}"><animateMotion ${still ? h`dur="1s" fill="freeze" calcMode="linear" keyTimes="0;1" keyPoints="${((j + 0.5) / k).toFixed(3)};${((j + 0.5) / k).toFixed(3)}"` : h`dur="${dur}s" begin="${(-(j / k) * dur - i * 0.31).toFixed(2)}s" repeatCount="indefinite"`} path="${d}"/></circle>`)}`; });
    const nodes = L.nodes.map((n) => { const p = pg.get(n.s) || {}, q = XY.get(n.s), many = (p.people || 0) + (p.guests || 0), bad = p.leave >= 50 && p.views >= 5 && n.s !== '/';
      return h`<button class="nd${q.big ? ' big' : ''}${n.s === sel ? ' on' : ''}" data-node="${n.s}" data-f="nd${n.s}" aria-pressed="${n.s === sel ? 'true' : 'false'}" data-css="left:${q.x}px;top:${q.y}px;--w:${q.big ? bw : nw}px;--h:${q.big ? bh : nh}px"><span class="nds">${ph(n.s, 'mini')}</span><b>${page(n.s)}</b>${empty ? '' : h`<small>${N(many)}</small>`}${bad ? h`<em>${p.views < OL.MANY && OL.isN(p.left) ? N(p.left) : `${Math.round(p.leave)}%`} leave here</em>` : ''}<span class="here" data-here="${n.s}"></span></button>`; });
    const outs = OUT.map(([k, t], i) => h`<div class="out ${k}${empty ? ' calm' : ''}" data-css="left:${outXY[i].x}px;top:${outXY[i].y}px">${empty ? '' : h`<b>${m.outs ? N(m.outs[k]) : OL.DASH}</b>`}${t}</div>`);
    const html = h`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${svg}</svg>${nodes}${outs}`;
    el.classList.toggle('tall', tall); el.style.height = `${H}px`; OL.put(el, html); if (opt) { opt.per = per; opt.empty = empty; } return L;
  }
  /** Small round faces on the pages where people are right now. Changes alone, so the map itself never blinks. */
  function here(rows) { const by = {}; for (const r of rows || []) (by[r.page] = by[r.page] || []).push(r); for (const e of $$('[data-here]')) { const a = by[e.dataset.here] || []; OL.put(e, h`${a.slice(0, 3).map((r) => OL.face(r.u, 'xs'))}${a.length > 3 ? h`<i class="face xs">+${a.length - 3}</i>` : ''}`); } }

  // ------------------------------------------------------------------------------------------------------------------- charts
  const nice = (m) => { if (m <= 4) return { top: Math.max(1, m), step: 1 }; const p = 10 ** Math.floor(Math.log10(m / 3)), step = [1, 2, 5, 10].map((x) => x * p).find((x) => m / x <= 4) || p * 10; return { top: Math.ceil(m / step) * step, step }; };
  const tip = (x, y, html) => { const t = $('#tip'); if (!html) { t.hidden = true; return; } OL.put(t, html); t.hidden = false; const r = t.getBoundingClientRect(); t.style.left = `${Math.max(8, Math.min(innerWidth - r.width - 8, x + 14))}px`; t.style.top = `${Math.max(8, y - r.height - 12)}px`; };
  /** People each day: this period against the one before, one scale. rows = [{d, people, before}]. */
  function people(el, rows, words) {
    const W = Math.max(260, el.clientWidth), H = innerWidth > 1080 ? 300 : 220, l = 38, r = 46, b = 26, n = rows.length, now = rows.map((x) => x.people), was = rows.map((x) => x.before), { top, step } = nice(Math.max(1, ...now.filter(OL.isN), ...was.filter(OL.isN)));
    const x = (i) => l + (n < 2 ? 0.5 : i / (n - 1)) * (W - l - r), y = (v) => 10 + (H - b - 10) * (1 - v / top), ln = (v) => { let on = false; return v.map((q, i) => { if (!OL.isN(q)) { on = false; return ''; } const s = `${on ? 'L' : 'M'}${x(i).toFixed(1)},${y(q).toFixed(1)}`; on = true; return s; }).join(''); };
    const ticks = []; for (let v = 0; v <= top; v += step) ticks.push(v);
    const gap = Math.max(1, Math.ceil(n / Math.max(3, Math.floor((W - l - r) / 62)))), a = now[n - 1], c = was[n - 1], ya = OL.isN(a) ? y(a) : 0, yc = OL.isN(c) ? y(c) : 0, push = OL.isN(a) && OL.isN(c) && Math.abs(ya - yc) < 16 ? (ya <= yc ? 1 : -1) * (8 - Math.abs(ya - yc) / 2) : 0, firstN = now.findIndex(OL.isN), lastN = now.findLastIndex(OL.isN);
    OL.put(el, h`<svg width="${W}" height="${H}" role="img" aria-label="People each day, ${words[0]} against ${words[1]}">${ticks.map((v) => h`<line x1="${l}" x2="${W - r}" y1="${y(v)}" y2="${y(v)}" class="gr"/><text x="0" y="${y(v) + 4}">${N(v)}</text>`)}${rows.map((q, i) => ((n - 1 - i) % gap ? '' : h`<text x="${x(i)}" y="${H - 4}" text-anchor="middle">${n <= 7 ? OL.weekday(q.d) : OL.day(q.d)}</text>`))}<path class="was" d="${ln(was)}"/>${firstN >= 0 && !now.slice(firstN, lastN + 1).some((v) => !OL.isN(v)) ? h`<path class="area" d="${ln(now)}L${x(lastN)},${y(0)}L${x(firstN)},${y(0)}Z"/>` : ''}<path class="now" d="${ln(now)}"/>${OL.isN(a) ? h`<circle class="pt" cx="${x(n - 1)}" cy="${ya}" r="5"/><text class="v" x="${x(n - 1) + 10}" y="${ya + 4 - push}">${N(a)}</text>` : ''}${OL.isN(c) ? h`<text x="${x(n - 1) + 10}" y="${yc + 4 + push}">${N(c)}</text>` : ''}<line class="cur" y1="8" y2="${H - b}" x1="-9" x2="-9"/></svg>`);
    const cur = $('.cur', el); let at = n - 1;
    const go = (i, cx, cy) => { at = Math.max(0, Math.min(n - 1, i)); cur.setAttribute('x1', x(at)); cur.setAttribute('x2', x(at)); const bx = el.getBoundingClientRect(), q = rows[at]; tip(cx ?? bx.left + x(at), cy ?? bx.top + 40, h`<b>${N(q.people)} people</b><br>${OL.day(q.d, 1)}<br><small>${N(q.before)} ${words[2]}</small>`); }, out = () => { tip(); cur.setAttribute('x1', -9); cur.setAttribute('x2', -9); };
    el.onpointermove = (e) => { const bx = el.getBoundingClientRect(); go(Math.round(((e.clientX - bx.left - l) / (W - l - r)) * (n - 1)), e.clientX, e.clientY); }; el.onpointerleave = out; el.onfocus = () => go(at); el.onblur = out; el.onkeydown = (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); go(at + d); } };
  }
  const spark = (v) => { const a = (v || []).filter(OL.isN); if (a.length < 2) return h`<svg class="spark" viewBox="0 0 100 34" aria-hidden="true"></svg>`; const hi = Math.max(1, ...a), n = v.length; let on = false; const d = v.map((y, i) => { if (!OL.isN(y)) { on = false; return ''; } const s = `${on ? 'L' : 'M'}${((i / (n - 1)) * 96 + 2).toFixed(1)},${(31 - (y / hi) * 28).toFixed(1)}`; on = true; return s; }).join(''); return h`<svg class="spark" viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/></svg>`; };
  /** Names with one bar each. rows = [{n, v, text, attrs, sub}] */
  const bars = (rows, cls = '') => { const top = Math.max(1, ...rows.map((r) => r.v || 0)); return h`<ol class="bars ${cls}">${rows.map((r) => { const in_ = h`<span>${r.n}${r.sub ? h`<small>${r.sub}</small>` : ''}</span><i><u data-css="width:${((r.v || 0) / top) * 100}%"></u></i><b>${r.text ?? N(r.v)}</b>`; return r.attrs ? h`<li><button class="barb" ${r.attrs}>${in_}</button></li>` : h`<li class="barb">${in_}</li>`; })}</ol>`; };

  const face = (u, cls = '') => { const s = String(u || '?'); return h`<i class="face ${cls}" data-css="--hu:${[...s].reduce((a, c) => a + c.charCodeAt(0) * 7, 0) % 5}" aria-hidden="true">${(s.match(/[\p{L}\p{N}]/u) || ['?'])[0].toUpperCase()}</i>`; };
  const I = { play: 'M8 5l11 7-11 7z', pause: 'M8 5v14M16 5v14', lock: 'M6 11h12v9H6zM9 11V8a3 3 0 016 0v3', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', check: 'M5 13l4 4L19 7', plus: 'M12 5v14M5 12h14', copy: 'M9 9h11v11H9zM5 15H4V4h11v1', x: 'M6 6l12 12M18 6L6 18' };
  const ic = (k, fill) => h`<svg class="ic${fill ? ' fill' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[k]}"/></svg>`;
  Object.assign(OL, { pickDead, pictures, picture, info, ph, hot, heat, outline, map, here, people, spark, bars, face, ic, tip, pics: list });
})();
