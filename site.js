/* Small helpers for every page (14 November 2026). Nothing here is needed to read or use the site: without it the pages
   still work. It adds a shadow under the top bar after scrolling, the gentle reveal of cards, the contents list closing on
   phones, the support questions search and the credits filter. No tracking, no outside requests. */
(function () {
  var d = document;

  var header = d.querySelector(".site-header");
  if (header) {
    var shadow = function () { header.classList.toggle("scrolled", window.scrollY > 4); };
    shadow();
    window.addEventListener("scroll", shadow, { passive: true });
  }

  var reveal = d.querySelectorAll(".reveal");
  if (reveal.length) {
    if ("IntersectionObserver" in window) {
      var seen = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add("is-in"); seen.unobserve(e.target); }
        });
      }, { rootMargin: "0px 0px -8% 0px" });
      reveal.forEach(function (el) { seen.observe(el); });
    } else {
      reveal.forEach(function (el) { el.classList.add("is-in"); });
    }
  }

  // Home pages, beta wording only (item a30): visitors on Android get "Shyaka is for iPhone" with Copy link and Share instead of the
  // TestFlight button. A plain check for Android; everyone else (iPhone, desktop with the QR code) sees the page as it is. The link is
  // this page's own address (no query, no fragment). Nothing is sent anywhere. Without scripts the normal button shows.
  var send = d.getElementById("send-link");
  if (send && /Android/i.test(navigator.userAgent || "")) {
    d.documentElement.classList.add("not-iphone");
    send.hidden = false;
    var link = location.origin + location.pathname, status = send.querySelector("[data-link-status]");
    var say = function (key) { if (status) status.textContent = send.getAttribute(key) || ""; };
    send.querySelector("[data-copy-link]").addEventListener("click", function () {
      var fallback = function () {
        var t = d.createElement("textarea");
        t.value = link; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0";
        d.body.appendChild(t); t.select();
        var ok = false;
        try { ok = d.execCommand("copy"); } catch (e) { ok = false; }
        d.body.removeChild(t);
        say(ok ? "data-copied" : "data-failed");
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(function () { say("data-copied"); }, fallback);
      else fallback();
    });
    if (navigator.share) {
      var share = send.querySelector("[data-share-link]");
      share.hidden = false;
      share.addEventListener("click", function () {
        navigator.share({ title: d.title, url: link }).catch(function () {});
      });
    }
  }

  var toc = d.querySelector("details.toc");
  if (toc && window.matchMedia("(max-width: 720px)").matches) toc.open = false;

  var search = d.getElementById("faq-q");
  if (search) {
    var items = [].slice.call(d.querySelectorAll("details.qa"));
    var none = d.getElementById("faq-none");
    var was = items.map(function (el) { return el.open; });
    search.addEventListener("input", function () {
      var q = search.value.trim().toLowerCase();
      var shown = 0;
      items.forEach(function (el, i) {
        var hit = !q || el.textContent.toLowerCase().indexOf(q) > -1;
        el.hidden = !hit;
        if (hit) shown++;
        el.open = q.length > 1 ? hit : was[i];
      });
      if (none) none.hidden = shown > 0;
    });
  }

  [].slice.call(d.querySelectorAll("input[data-filter]")).forEach(function (input) {
    var rows = [].slice.call(input.closest("details").querySelectorAll("tbody tr"));
    input.addEventListener("input", function () {
      var q = input.value.trim().toLowerCase();
      rows.forEach(function (tr) { tr.hidden = !!q && tr.textContent.toLowerCase().indexOf(q) < 0; });
    });
  });
})();
