// Outflick, live: talking to the server and putting things on the page (1 January 2027).
// This file holds no data and no secret. The key below is the app's public one (it is inside every copy of the app); without a token that the
// owner allowed from their own phone the server answers nothing. Everything the server sends is treated as untrusted text: `h` escapes it.
(function () {
  'use strict';
  const OL = window.OL;
  const HOME = 'https://yxxryttfcwgirxhhrdjc.supabase.co', KEY = 'sb_publishable_QxfKSbKCdKKRZgPyYocPJg_GW2TEl_9';
  // Only on this laptop (tests) may another address be used.
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), API = (local && document.documentElement.dataset.api) || HOME;
  const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];

  // ------------------------------------------------------------------------------------------------ text → page, always escaped
  class Html { constructor(s) { this.s = s; } toString() { return this.s; } }
  const esc = (v) => String(v).replace(/[&<>"'`]/g, (c) => `&#${c.charCodeAt(0)};`);
  const str = (v) => (v == null || v === false || v === true ? '' : v instanceof Html ? v.s : Array.isArray(v) ? v.map(str).join('') : esc(v));
  /** h`<b>${name}</b>`: every value is escaped unless it was itself made by h. */
  const h = (t, ...v) => new Html(t.reduce((a, s, i) => a + s + (i < v.length ? str(v[i]) : ''), ''));
  // The page's rules forbid style="…" in text, so places and sizes travel as data-css and are set one by one. Numbers and fixed words only.
  const hang = new Map();
  /** An element that a function fills after it is on the page (a chart, a heatmap). Redrawn only when `data` changed. */
  const slot = (name, data, fn) => { hang.set(name, fn); return h`data-slot="${name}" data-sig="${sign(data)}"`; };
  const sign = (d) => { const s = JSON.stringify(d) || ''; let a = 5381; for (let i = 0; i < s.length; i++) a = ((a * 33) ^ s.charCodeAt(i)) >>> 0; return a.toString(36) + s.length.toString(36); };
  function hydrate(root) {
    for (const e of $$('[data-css]', root)) { e.style.cssText = e.dataset.css; e.removeAttribute('data-css'); }
    for (const e of $$('[data-slot]', root)) { const fn = hang.get(e.dataset.slot); if (fn) fn(e); }
    OL.pictures && OL.pictures.fill(root);
  }
  const shown = new WeakMap();
  /** Put new content in a box only when it is different; keeps what is focused and how far lists inside were scrolled. */
  function put(el, html) {
    if (!el) return false;
    const s = str(html); if (shown.get(el) === s) return false;
    const keep = $$('[data-keep]', el).map((e) => [e.dataset.keep, e.scrollLeft, e.scrollTop]), f = document.activeElement, fk = f && el.contains(f) ? f.dataset.f || f.id : null, sel = f && fk && f.matches('input[type=search]') ? f.selectionStart : null;
    el.innerHTML = s; shown.set(el, s); hydrate(el);
    for (const [k, l, t] of keep) { const e = $$('[data-keep]', el).find((x) => x.dataset.keep === k); if (e) { e.scrollLeft = l; e.scrollTop = t; } }
    if (fk) { const e = $$('[data-f],[id]', el).find((x) => (x.dataset.f || x.id) === fk); if (e) { e.focus({ preventScroll: true }); if (sel != null) e.setSelectionRange(sel, sel); } }
    return true;
  }

  // ------------------------------------------------------------------------------------------------------------------- the server
  class Trouble extends Error { constructor(kind, msg) { super(msg || kind); this.kind = kind; } }
  async function rpc(name, body, who) { return send(`rest/v1/rpc/${name}`, body, who); }
  async function send(path, body, who, most = 25000) {
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), most);
    let r, j = null;
    try { r = await fetch(`${API}/${path}`, { method: 'POST', headers: { apikey: KEY, 'content-type': 'application/json', ...(who ? { authorization: `Bearer ${who}` } : {}) }, body: JSON.stringify(body || {}), signal: stop.signal, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' }); const t = await r.text(); j = t ? JSON.parse(t) : null; }
    catch (e) { throw new Trouble(navigator.onLine === false ? 'offline' : r ? 'server' : 'network'); }
    finally { clearTimeout(timer); }
    if (!r.ok) { const t = new Trouble(j && j.code === '42501' && (r.status === 401 && !j.message || /locked/i.test(j.message || '')) ? 'locked' : 'server', j && j.message); t.code = j && j.code; throw t; }
    return j;
  }
  // Signing in with Google, in this browser alone (the owner, 1 January 2027: "why can't I open it from a browser by itself"). The browser proves with a secret
  // it keeps for this one trip (PKCE) that the answer is for it. The account is used once, to ask for a ticket (the server gives one to app owners only),
  // and is signed out again at once: what stays in the browser is the same page-only key as before, which can read these numbers and nothing else.
  const TRIP = 'outflick-live-trip', b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  async function google() {
    const v = b64(crypto.getRandomValues(new Uint8Array(48))), c = b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)));
    sessionStorage.setItem(TRIP, v);
    location.assign(`${API}/auth/v1/authorize?${new URLSearchParams({ provider: 'google', redirect_to: location.origin + location.pathname, code_challenge: c, code_challenge_method: 's256', prompt: 'select_account' })}`);
  }
  /** Back from Google with a code: → the ticket that opens the page. Throws 'owner' when it is another account. */
  async function back(code) {
    const v = sessionStorage.getItem(TRIP); sessionStorage.removeItem(TRIP); if (!v) throw new Trouble('server');
    const s = await send('auth/v1/token?grant_type=pkce', { auth_code: code, code_verifier: v }), who = s && s.access_token; if (!who) throw new Trouble('server');
    try { return await rpc('analytics_ticket', {}, who); } catch (e) { throw e.code === '42501' ? new Trouble('owner') : e; } finally { send('auth/v1/logout?scope=local', {}, who).catch(() => {}); }
  }
  const SAVE = 'outflick-live', store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* private window: lasts until the tab closes */ } } };
  let token = store.get(SAVE); const prefs = (() => { try { return JSON.parse(store.get(SAVE + '-view')) || {}; } catch { return {}; } })();
  const setToken = (t) => { token = t; store.set(SAVE, t); if (!t) { cache.clear(); OL.pictures && OL.pictures.clear(); } };
  const setPref = (k, v) => { prefs[k] = v; store.set(SAVE + '-view', JSON.stringify(prefs)); };
  const view = { get days() { return [1, 7, 30, 90].includes(prefs.days) ? prefs.days : 7; }, get who() { return prefs.who === 'all' ? 'all' : 'people'; } };

  const cache = new Map(); // key → {d: answer, at, p: promise on its way, err}
  const PLAIN = new Set(['names', 'pages', 'pictures', 'notes', 'done', 'state', 'visit']);
  const full = (what, args = {}) => (PLAIN.has(what) ? args : { days: view.days, who: view.who, ...args });
  const key = (what, args) => what + JSON.stringify(full(what, args));
  let waiting = 0; const line = []; // at most six questions at a time
  const turn = () => new Promise((ok) => { if (waiting < 6) { waiting++; ok(); } else line.push(ok); }), free = () => { const n = line.shift(); if (n) n(); else waiting--; };
  /** Ask the server, or use the answer we have when it is younger than `age` ms. */
  function read(what, args, age = 60000) {
    const k = key(what, args), c = cache.get(k) || {};
    if (c.p) return c.p;
    if ('d' in c && Date.now() - c.at < age) return Promise.resolve(c.d);
    const mine = token, a = full(what, args);
    c.p = (async () => { await turn(); try { if (mine !== token) throw new Trouble('locked'); return await rpc('analytics_read', { token: mine, what, args: a }); } finally { free(); } })()
      .then((d) => { if (mine === token) { c.d = d; c.at = Date.now(); c.err = null; } return d; }, (e) => { c.err = e; if (e.kind === 'locked' && mine === token && token) OL.onLocked && OL.onLocked(); throw e; })
      .finally(() => { c.p = null; });
    cache.set(k, c); return c.p;
  }
  const peek = (what, args) => { const c = cache.get(key(what, args)); return c && 'd' in c ? c.d : undefined; };
  const failed = (what, args) => { const c = cache.get(key(what, args)); return !!c && !!c.err && !('d' in c); };
  const forget = (what) => { for (const [k, c] of cache) if (k.startsWith(what + '{')) c.at = 0; };
  async function write(what, args) { try { return await rpc('analytics_do', { token, what, args: args || {} }); } catch (e) { if (e.kind === 'locked') OL.onLocked && OL.onLocked(); throw e; } }

  // ------------------------------------------------------------------------------------------------------------ names of things
  const page = (s) => { if (!s) return 'The app'; const p = (peek('pages') || {})[s]; if (p && p.n) return p.n; if (s[0] === '~') { const x = (peek('names') || {})[s.slice(1)]; if (x && x.n) return x.n; } return OL.pretty(s); };
  const control = (c) => { const x = c && (peek('names') || {})[c]; return (x && x.n) || (c ? `Button ${c}` : 'Nothing there'); };

  // ------------------------------------------------------------------------------------------------------- small messages, questions
  let toastT = 0;
  function toast(text) { const t = $('#toast'); t.textContent = text; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 4200); }
  /** A question with two buttons, or a small form. Resolves with the form's values, or null. */
  function ask(title, body, yes, no = 'Cancel', danger) {
    const d = $('#ask'); put(d, h`<form class="askf" novalidate><h2>${title}</h2><div class="askb">${body}</div><p class="askerr" role="alert"></p><div class="askbtns"><button type="button" class="btn light" data-no>${no}</button><button type="submit" class="btn${danger ? ' red' : ''}">${yes}</button></div></form>`);
    shown.delete(d); d.showModal();
    return new Promise((ok) => {
      const f = $('form', d), end = (v) => { d.onclose = null; if (d.open) d.close(); ok(v); };
      $('[data-no]', d).onclick = () => end(null); d.onclose = () => ok(null); d.onclick = (e) => { if (e.target === d) end(null); };
      f.onsubmit = (e) => { e.preventDefault(); const bad = $$('input,select', f).find((x) => !x.checkValidity()); if (bad) { $('.askerr', d).textContent = bad.dataset.bad || 'Please fill this in.'; bad.focus(); return; } end(Object.fromEntries(new FormData(f))); };
    });
  }
  async function copy(text) { try { await navigator.clipboard.writeText(text); } catch { const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); try { document.execCommand('copy'); } finally { t.remove(); } } }

  Object.assign(OL, { $, $$, h, Html, esc, slot, put, hydrate, rpc, send, google, back, read, peek, failed, forget, write, setToken, getToken: () => token, setPref, prefs, view, page, control, toast, ask, copy, Trouble, local, still: () => matchMedia('(prefers-reduced-motion:reduce)').matches });
})();
