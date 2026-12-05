/* ======================================================================
   Juri Star Trading — site behaviour (no framework)
   Navbar · mega menu · drawer · filters/search · quote form → WhatsApp/email
   · lightbox · print · Google Analytics / Ads conversion events
   ====================================================================== */
(function () {
  var d = document;
  var $ = function (s, r) { return (r || d).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
  var AR = d.documentElement.lang === 'ar';
  var WA = '97451153838';
  var EMAIL = 'info@juristartrading.com';

  /* ---- Conversion tracking (only active when gtag is configured in content.js) ---- */
  function track(kind, extra) {
    if (typeof window.gtag !== 'function') return;
    var events = { call: 'click_call', whatsapp: 'click_whatsapp', lead: 'generate_lead', quote: 'click_quote' };
    window.gtag('event', events[kind] || kind, extra || {});
    var ads = window.__ADS;
    if (ads && ads.id && ads.labels && ads.labels[kind]) {
      window.gtag('event', 'conversion', { send_to: ads.id + '/' + ads.labels[kind] });
    }
  }
  d.addEventListener('click', function (e) {
    var a = e.target.closest('[data-track]');
    if (a) track(a.getAttribute('data-track'), { link_url: a.href || '' });
  });

  /* ---- Navbar shadow on scroll ---- */
  var nav = $('[data-nav]');
  var onScroll = function () { if (nav) nav.classList.toggle('scrolled', window.scrollY > 10); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---- Header dropdowns (LoanTube-style): click or hover, categories switch on hover ---- */
  var openDD = null, openedAt = 0;
  var setDD = function (name) {
    if (name && name !== openDD) openedAt = Date.now();
    openDD = name;
    $$('[data-dd]').forEach(function (b) { b.setAttribute('aria-expanded', b.getAttribute('data-dd') === name ? 'true' : 'false'); });
    $$('[data-panel]').forEach(function (p) { p.classList.toggle('open', p.getAttribute('data-panel') === name); });
  };
  var ddTimer;
  $$('[data-dd]').forEach(function (b) {
    var name = b.getAttribute('data-dd');
    b.addEventListener('click', function (e) { e.stopPropagation(); setDD(openDD === name && Date.now() - openedAt > 500 ? null : name); }); // a click right after hover-open keeps it open
    b.addEventListener('mouseenter', function () { clearTimeout(ddTimer); setDD(name); });
  });
  $$('[data-panel]').forEach(function (panel) {
    panel.addEventListener('mouseenter', function () { clearTimeout(ddTimer); });
    var cats = $$('[data-cat]', panel);
    var pick = function (i) {
      cats.forEach(function (c) { c.classList.toggle('active', c.getAttribute('data-cat') === i); });
      $$('[data-pane]', panel).forEach(function (el) { el.hidden = el.getAttribute('data-pane') !== i; });
    };
    cats.forEach(function (c) {
      ['mouseenter', 'focus', 'click'].forEach(function (ev) { c.addEventListener(ev, function () { pick(c.getAttribute('data-cat')); }); });
    });
  });
  var hdr = $('[data-nav]');
  if (hdr) hdr.addEventListener('mouseleave', function () { ddTimer = setTimeout(function () { setDD(null); }, 250); });
  d.addEventListener('click', function (e) { if (openDD && !e.target.closest('[data-panel]')) setDD(null); });

  /* ---- Mobile side menu: segments + slide-in sub-lists ---- */
  var drawer = $('[data-drawer]');
  var backdrop = $('.drawer-backdrop');
  var toggleDrawer = function (open) {
    if (!drawer) return;
    drawer.classList.toggle('open', open);
    backdrop.classList.toggle('open', open);
    d.body.style.overflow = open ? 'hidden' : '';
    if (!open) $$('.drw-sub.open').forEach(function (s) { s.classList.remove('open'); });
  };
  $$('[data-drawer-open]').forEach(function (b) { b.addEventListener('click', function () { toggleDrawer(true); }); });
  $$('[data-drawer-close]').forEach(function (b) { b.addEventListener('click', function () { toggleDrawer(false); }); });
  $$('[data-seg]').forEach(function (b) {
    b.addEventListener('click', function () {
      var seg = b.getAttribute('data-seg');
      $$('[data-seg]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      $$('[data-seg-pane]').forEach(function (p) { p.hidden = p.getAttribute('data-seg-pane') !== seg; });
    });
  });
  $$('[data-sub]').forEach(function (b) {
    b.addEventListener('click', function () { var s = $('[data-subpanel="' + b.getAttribute('data-sub') + '"]'); if (s) s.classList.add('open'); });
  });
  $$('[data-sub-back]').forEach(function (b) { b.addEventListener('click', function () { b.closest('.drw-sub').classList.remove('open'); }); });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape') { toggleDrawer(false); setDD(null); closeLightbox(); } });

  /* ---- Filter pills + search (projects, shop) ---- */
  $$('[data-filter-scope]').forEach(function (scope) {
    var pills = $$('[data-filter]', scope);
    var items = $$('[data-filter-item]', scope);
    var search = $('[data-search-input]', scope);
    var empty = $('[data-filter-empty]', scope);
    var current = 'all';
    var apply = function () {
      var q = search ? search.value.trim().toLowerCase() : '';
      var shown = 0;
      items.forEach(function (el) {
        var ok = (current === 'all' || el.getAttribute('data-filter-item') === current) &&
          (!q || (el.getAttribute('data-search') || el.textContent).toLowerCase().indexOf(q) > -1 || el.textContent.toLowerCase().indexOf(q) > -1);
        el.hidden = !ok;
        if (ok) { shown++; el.style.opacity = 1; el.style.transform = 'none'; }
      });
      if (empty) empty.classList.toggle('hidden', shown > 0);
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    };
    pills.forEach(function (p) {
      p.addEventListener('click', function () {
        current = p.getAttribute('data-filter');
        pills.forEach(function (x) { x.classList.toggle('active', x === p); });
        apply();
      });
    });
    if (search) search.addEventListener('input', apply);
    // Deep links: /projects/?service=epoxy-flooring  ·  /shop/?category=flooring
    var params = new URLSearchParams(location.search);
    var pre = params.get('service') || params.get('category');
    var match = pre && pills.filter(function (p) { return p.getAttribute('data-filter') === pre; })[0];
    if (match) match.click();
  });

  /* ---- Service pages: level picker with a meaningful visual per service ---- */
  var LV = {
    size: { n: [1, 3, 5, 7, 10] },
    press: { f: [1, 2, 3, 4, 4] },
    style: { pal: [['#f4f4f1', '#d5dad8', '#2b2f2e', '#9aa6a1'], ['#f3e7cf', '#c9a14a', '#7a1f2b', '#3b2a20'], ['#f4f1ec', '#d9d4cc', '#b8964c', '#1d1d1d'], ['#f1e4d3', '#b07a4f', '#6b4a2f', '#8e9a6b'], ['#ffffff', '#efe9e1', '#d9d2c7', '#bfb6aa']] },
    plan: { m: [[5], [3], [0, 3, 6, 9], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], [4, 5, 6, 7]] }
  };
  $$('[data-svlv]').forEach(function (box) {
    var btns = $$('[data-lv]', box), stage = box.querySelector('.sv-lv-stage'), kind = stage.getAttribute('data-kind');
    var v = box.querySelector('[data-lv-v]'), l = box.querySelector('[data-lv-l]'), dd = box.querySelector('[data-lv-d]');
    var cur = 2, timer = null, user = false, n = btns.length;
    function go(i) {
      cur = i;
      btns.forEach(function (b, k) { b.classList.toggle('is-on', k === i); b.setAttribute('aria-selected', k === i); });
      var b = btns[i];
      stage.setAttribute('data-i', i);
      stage.style.setProperty('--k', (i / (n - 1)).toFixed(2));
      v.textContent = b.textContent; l.textContent = b.getAttribute('data-l'); dd.textContent = b.getAttribute('data-d');
      if (kind === 'size') $$('.lvv-baths span', stage).forEach(function (sp, k) { sp.classList.toggle('on', k < LV.size.n[i]); });
      if (kind === 'press') $$('.lvv-bld span', stage).forEach(function (sp) { sp.classList.toggle('on', +sp.getAttribute('data-f') <= LV.press.f[i]); });
      if (kind === 'style') LV.style.pal[i].forEach(function (c, k) { stage.style.setProperty('--c' + (k + 1), c); });
      if (kind === 'plan') $$('.lvv-plan span', stage).forEach(function (sp, k) { sp.classList.toggle('on', LV.plan.m[i].indexOf(k) > -1); });
      stage.classList.remove('is-pop'); void stage.offsetWidth; stage.classList.add('is-pop');
    }
    go(2);
    btns.forEach(function (b, i) { b.addEventListener('click', function () { user = true; clearInterval(timer); go(i); }); });
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (es) {
      clearInterval(timer);
      if (es[0].isIntersecting && !user) { go(0); timer = setInterval(function () { go((cur + 1) % n); }, 2400); }
    }, { threshold: 0.4 }).observe(box);
  });

  /* ---- Service pages: "what to know" tabs ---- */
  $$('[data-svk]').forEach(function (box) {
    var tabs = $$('[data-svk-tab]', box), panels = $$('[data-svk-panel]', box);
    function go(i, focus) {
      tabs.forEach(function (t, k) { var on = k === i; t.classList.toggle('is-on', on); t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); });
      panels.forEach(function (p, k) { p.hidden = k !== i; if (k === i) { p.classList.remove('is-in'); void p.offsetWidth; p.classList.add('is-in'); } });
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { go(i); });
      t.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (document.documentElement.dir === 'rtl') d = -d;
        if (d) { e.preventDefault(); go((i + d + tabs.length) % tabs.length, true); }
      });
    });
  });

  /* ---- Contact page: preselect the service from ?service=slug ---- */
  (function () {
    var sel = document.getElementById('c-service'), sv = new URLSearchParams(location.search).get('service');
    if (!sel || !sv) return;
    var o = sel.querySelector('option[data-slug="' + sv + '"]');
    if (o) o.selected = true;
  })();

  /* ---- Quote form: build a message and open WhatsApp (or email) ---- */
  var params = new URLSearchParams(location.search);
  $$('[data-quote-form]').forEach(function (form) {
    var svc = params.get('service');
    if (svc && form.service) {
      var opt = form.service.querySelector('option[value="' + svc + '"]');
      if (opt) opt.selected = true;
    }
    var via = 'whatsapp';
    $$('button[type=submit]', form).forEach(function (b) {
      b.addEventListener('click', function () { via = b.getAttribute('data-via') || 'whatsapp'; });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var err = $('[data-form-error]', form);
      var done = $('[data-form-done]', form);
      if (form.company && form.company.value) return; // honeypot
      var name = form.name.value.trim();
      var phone = form.phone.value.trim();
      if (!name || !/^[0-9+\-\s()]{7,}$/.test(phone)) {
        err.classList.remove('hidden');
        (name ? form.phone : form.name).focus();
        return;
      }
      err.classList.add('hidden');
      var service = form.service.options[form.service.selectedIndex].text;
      var area = form.area.value;
      var msg = form.message.value.trim();
      var lines = AR
        ? ['مرحباً جوري ستار للتجارة، أرغب في عرض سعر.', '', 'الاسم: ' + name, 'الهاتف: ' + phone, 'الخدمة: ' + service]
        : ['Hello Juri Star Trading, I would like a quote.', '', 'Name: ' + name, 'Phone: ' + phone, 'Service: ' + service];
      if (area) lines.push((AR ? 'المنطقة: ' : 'Area: ') + area);
      if (msg) lines.push((AR ? 'التفاصيل: ' : 'Details: ') + msg);
      lines.push('', (AR ? 'الصفحة: ' : 'Page: ') + location.href);
      var text = lines.join('\n');

      track('lead', { method: via, service: service, form: form.getAttribute('data-source') });
      if (via === 'email') {
        // Send straight to the inbox through the server; fall back to the email app if that fails
        var fd = new FormData();
        fd.append('name', name); fd.append('phone', phone); fd.append('service', service);
        fd.append('area', area); fd.append('message', msg); fd.append('page', location.href);
        fd.append('lang', AR ? 'ar' : 'en');
        sendMail(fd).then(function () {
          done.textContent = AR ? 'شكراً لك. تم إرسال طلبك وسنعود إليك اليوم.' : 'Thank you. Your request has been sent and we will get back to you today.';
          done.classList.remove('hidden');
          form.reset();
        }).catch(function () {
          location.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent((AR ? 'طلب عرض سعر: ' : 'Quote request: ') + service) + '&body=' + encodeURIComponent(text);
          done.classList.remove('hidden');
        });
        return;
      }
      window.open('https://wa.me/' + WA + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
      done.classList.remove('hidden');
    });
  });

  /* ---- Contact page form: sent to the inbox by /api/contact.php ---- */
  function sendMail(fd) {
    return fetch('/api/contact.php', { method: 'POST', body: fd, headers: { 'X-Requested-With': 'fetch' } })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
      .then(function (j) { return j && j.ok ? j : Promise.reject('fail'); });
  }
  $$('[data-contact-form]').forEach(function (form) {
    var started = Math.floor(Date.now() / 1000);
    var err = $('[data-ct-error]', form), fail = $('[data-ct-fail]', form), ok = $('[data-ct-ok]', form);
    var btn = $('button[type=submit]', form);
    if (params.get('sent') === '1') ok.hidden = false;
    if (params.get('error') === '1') fail.hidden = false;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      err.hidden = fail.hidden = ok.hidden = true;
      if (form.company.value) return;
      var name = form.name.value.trim(), phone = form.phone.value.trim();
      if (!name || !/^[0-9+\-\s()]{7,}$/.test(phone)) { err.hidden = false; (name ? form.phone : form.name).focus(); return; }
      form.t.value = started;
      var label = btn.innerHTML;
      btn.disabled = true; btn.textContent = AR ? 'جارٍ الإرسال…' : 'Sending…';
      sendMail(new FormData(form)).then(function () {
        track('lead', { method: 'form', form: 'contact' });
        form.reset(); ok.hidden = false;
      }).catch(function () { fail.hidden = false; })
        .then(function () { btn.disabled = false; btn.innerHTML = label; });
    });
  });

  /* ---- Scroll animations (AOS) ---- */
  window.addEventListener('DOMContentLoaded', function () {
    if (window.AOS && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      window.AOS.init({ duration: 900, easing: 'ease-out-cubic', once: true, offset: 60 });
      window.addEventListener('load', function () { window.AOS.refresh(); });
    } else {
      $$('[data-aos]').forEach(function (el) { el.removeAttribute('data-aos'); });
    }
  });

  /* ---- Home hero slider: text + image change together, progress bars, swipe ---- */
  $$('[data-jx-slider]').forEach(function (root) {
    var n = $$('.jx-hero-text', root).length, cur = 0, timer;
    var ms = parseInt(root.getAttribute('data-ms'), 10) || 4500;
    var dots = $$('[data-jx-dot]', root), count = $('[data-jx-count]', root);
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function show(i) {
      cur = (i + n) % n;
      $$('[data-jx-i]', root).forEach(function (el) {
        var on = +el.getAttribute('data-jx-i') === cur;
        el.classList.toggle('is-on', on);
        if (el.classList.contains('jx-hero-text')) el.setAttribute('aria-hidden', on ? 'false' : 'true');
      });
      dots.forEach(function (d, k) {
        d.classList.remove('is-on');
        d.classList.toggle('is-done', k < cur);
        d.setAttribute('aria-selected', k === cur ? 'true' : 'false');
      });
      void root.offsetWidth; // restart the progress bar animation
      dots[cur].classList.add('is-on');
      if (count) count.textContent = '0' + (cur + 1);
    }
    function play() { clearInterval(timer); root.classList.remove('is-paused'); if (!reduce) timer = setInterval(function () { show(cur + 1); }, ms); }
    function pause() { clearInterval(timer); root.classList.add('is-paused'); }
    dots.forEach(function (d, k) { d.addEventListener('click', function () { show(k); play(); }); });
    var nx = $('[data-jx-next]', root), pv = $('[data-jx-prev]', root);
    if (nx) nx.addEventListener('click', function () { show(cur + 1); play(); });
    if (pv) pv.addEventListener('click', function () { show(cur - 1); play(); });
    var stage = $('.jx-hero-stage', root);
    if (stage) { stage.addEventListener('mouseenter', pause); stage.addEventListener('mouseleave', play); }
    // swipe on touch screens
    var x0 = null;
    root.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    root.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) < 45) return;
      var fwd = dx < 0; if (d.documentElement.dir === 'rtl') fwd = !fwd;
      show(cur + (fwd ? 1 : -1)); play();
    }, { passive: true });
    document.addEventListener('visibilitychange', function () { if (document.hidden) pause(); else play(); });
    show(0); play();
  });

  /* ---- Home products carousel: centre card is lifted, side cards tilt ---- */
  $$('[data-jx-car]').forEach(function (car) {
    var track = $('[data-jx-track]', car), cards = $$('[data-jx-card]', car), raf;
    function mark() {
      var r = track.getBoundingClientRect(), mid = r.left + r.width / 2, best = 0, bd = 1e9;
      cards.forEach(function (c, i) { var b = c.getBoundingClientRect(), d = Math.abs(b.left + b.width / 2 - mid); if (d < bd) { bd = d; best = i; } });
      cards.forEach(function (c, i) {
        c.classList.toggle('is-center', i === best);
        var before = (i < best) !== (d.documentElement.dir === 'rtl');
        c.classList.toggle('is-left', i !== best && before);
        c.classList.toggle('is-right', i !== best && !before);
      });
      return best;
    }
    function offset(c) { var r = track.getBoundingClientRect(), b = c.getBoundingClientRect(); return (b.left + b.width / 2) - (r.left + r.width / 2); }
    function go(i, instant) {
      var c = cards[Math.max(0, Math.min(cards.length - 1, i))];
      track.scrollTo({ left: track.scrollLeft + offset(c), behavior: instant ? 'auto' : 'smooth' });
    }
    track.addEventListener('scroll', function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(mark); }, { passive: true });
    $('[data-jx-car-prev]', car).addEventListener('click', function () { go(mark() - 1); });
    $('[data-jx-car-next]', car).addEventListener('click', function () { go(mark() + 1); });
    // start with the water heater in the middle, like the design
    var start = cards.findIndex(function (c) { return c.classList.contains('is-center'); });
    go(start, true);
    mark();
    window.addEventListener('resize', mark);
  });

  /* ---- Footer back-to-top ---- */
  $$('.fw-top').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }); });

  /* ---- Lightbox for project photos ---- */
  var lb = $('[data-lightbox]');
  function closeLightbox() { if (lb) lb.classList.remove('open'); }
  d.addEventListener('click', function (e) {
    var trg = e.target.closest('[data-lightbox-src]');
    if (trg && lb) { lb.querySelector('img').src = trg.getAttribute('data-lightbox-src'); lb.classList.add('open'); return; }
    if (lb && (e.target === lb || e.target.closest('[data-lightbox-close]'))) closeLightbox();
  });

  /* ---- Projects gallery: full-screen viewer with prev / next, keys and swipe ---- */
  $$('[data-gal]').forEach(function (grid) {
    var lbx = $('[data-gal-lb]'); if (!lbx) return;
    var btns = $$('[data-gal-i]', grid), img = $('[data-gal-img]', lbx), cap = $('[data-gal-cap]', lbx), sub = $('[data-gal-sub]', lbx), num = $('[data-gal-n]', lbx);
    var cur = 0, x0 = null, last = null;
    function show(i) {
      cur = (i + btns.length) % btns.length;
      var b = btns[cur];
      lbx.classList.remove('is-in'); void lbx.offsetWidth;
      img.src = b.getAttribute('data-src'); img.alt = b.getAttribute('data-cap');
      cap.textContent = b.getAttribute('data-cap'); sub.textContent = b.getAttribute('data-sub');
      num.textContent = (cur + 1) + ' / ' + btns.length;
      lbx.classList.add('is-in');
    }
    function open(i) { last = d.activeElement; lbx.hidden = false; d.documentElement.style.overflow = 'hidden'; requestAnimationFrame(function () { lbx.classList.add('open'); }); show(i); $('[data-gal-close]', lbx).focus(); }
    function close() { lbx.classList.remove('open'); d.documentElement.style.overflow = ''; setTimeout(function () { lbx.hidden = true; }, 250); if (last) last.focus(); }
    btns.forEach(function (b, i) { b.addEventListener('click', function () { open(i); }); });
    $('[data-gal-close]', lbx).addEventListener('click', close);
    $('[data-gal-prev]', lbx).addEventListener('click', function () { show(cur + (AR ? 1 : -1)); });
    $('[data-gal-next]', lbx).addEventListener('click', function () { show(cur + (AR ? -1 : 1)); });
    lbx.addEventListener('click', function (e) { if (e.target === lbx) close(); });
    d.addEventListener('keydown', function (e) {
      if (lbx.hidden) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') show(cur + (AR ? -1 : 1));
      if (e.key === 'ArrowLeft') show(cur + (AR ? 1 : -1));
    });
    lbx.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    lbx.addEventListener('touchend', function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) show(cur + ((dx < 0) !== AR ? 1 : -1)); x0 = null; });
  });

  /* ---- Print data sheet ---- */
  $$('[data-print]').forEach(function (b) { b.addEventListener('click', function () { window.print(); }); });

  /* ---- "How it works": pinned while scrolling — each scroll moves one step, then the page continues ---- */
  $$('[data-process]').forEach(function (root) {
    var steps = $$('.proc-step', root), segs = $$('.proc-seg', root);
    var stage = $('[data-scene="process"]', root), hudNo = $('[data-proc-no]', root), hudT = $('[data-proc-title]', root), now = $('.proc-now', root);
    var list = $('.proc-steps', root), n = steps.length, cur = -1;
    var track = root.closest('[data-proc-scroll]');
    function show(i) {
      if (i === cur) return;
      cur = i;
      steps.forEach(function (s, k) { s.classList.toggle('is-on', k === i); s.classList.toggle('is-done', k < i); s.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
      if (list) list.style.setProperty('--proc-prog', n > 1 ? i / (n - 1) : 0);
      if (now) { now.classList.add('is-swap'); setTimeout(function () { hudNo.textContent = '0' + (cur + 1); hudT.textContent = steps[cur].getAttribute('data-title'); now.classList.remove('is-swap'); }, 200); }
      if (stage) { stage.setAttribute('data-step', i); if (stage.__setStep) stage.__setStep(i); }
    }
    // progress 0..1 through the pinned track → step + fill of each bar segment
    function update() {
      if (!track) return;
      var pin = track.firstElementChild, stick = parseFloat(getComputedStyle(pin).top) || 0;
      var r = track.getBoundingClientRect(), total = track.offsetHeight - pin.offsetHeight;
      var p = total > 0 ? Math.min(0.9999, Math.max(0, (stick - r.top) / total)) : 0;
      var f = p * n, i = Math.floor(f);
      show(i);
    }
    // centre the pinned block in the space under the fixed header, so the gap above and below is even
    function place() {
      if (!track) return;
      var pin = track.firstElementChild, nav = $('[data-nav]');
      var head = nav ? Math.max(0, nav.getBoundingClientRect().bottom) : 0, room = window.innerHeight - head;
      if (window.innerWidth < 1024) { pin.style.top = head + 'px'; pin.style.height = room + 'px'; return; } // phones: fill the screen
      pin.style.height = '';
      pin.style.top = Math.max(head, head + (room - pin.offsetHeight) / 2) + 'px';
    }
    window.addEventListener('resize', place);
    place();
    var ticking = false;
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; update(); }); } }, { passive: true });
    window.addEventListener('resize', update);
    // clicking a step scrolls to that step's position
    $$('[data-proc-go]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        var i = +b.getAttribute('data-proc-go');
        if (!track) return show(i);
        var pin = track.firstElementChild, stick = parseFloat(getComputedStyle(pin).top) || 0;
        var top = track.getBoundingClientRect().top + window.scrollY, total = track.offsetHeight - pin.offsetHeight;
        window.scrollTo({ top: top - stick + total * ((i + 0.5) / n), behavior: 'smooth' });
      });
    });
    // the 3D scene mounts lazily: sync it to the current step once it exists
    if (stage) new MutationObserver(function () { if (stage.__setStep) stage.__setStep(cur); }).observe(stage, { childList: true });
    update();
    if (cur < 0) show(0);
  });

  /* ---- Phones: services row slides by itself (like Exotic Tint); a touch pauses it ---- */
  $$('.bento').forEach(function (rail) {
    var mq = window.matchMedia('(max-width: 767px)');
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var tiles = $$('.bento-tile', rail), inView = false, holdUntil = 0;
    function centreOf(el) { var r = el.getBoundingClientRect(); return r.left + r.width / 2; }
    function current() {
      var rr = rail.getBoundingClientRect(), c = rr.left + rr.width / 2, best = 0, bd = 1e9;
      tiles.forEach(function (t, i) { var dd = Math.abs(centreOf(t) - c); if (dd < bd) { bd = dd; best = i; } });
      return best;
    }
    function goTo(i) {
      var t = tiles[i], rr = rail.getBoundingClientRect(), tr2 = t.getBoundingClientRect();
      rail.scrollTo({ left: rail.scrollLeft + (tr2.left - rr.left) - (rr.width - tr2.width) / 2, behavior: 'smooth' });
    }
    ['pointerdown', 'touchstart', 'wheel'].forEach(function (ev) { rail.addEventListener(ev, function () { holdUntil = Date.now() + 7000; }, { passive: true }); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { inView = e[0].isIntersecting; }, { threshold: 0.5 }).observe(rail);
    setInterval(function () {
      if (!mq.matches || !inView || Date.now() < holdUntil || document.hidden) return;
      var i = current();
      goTo(i >= tiles.length - 1 ? 0 : i + 1);
    }, 3200);
  });

  /* ---- Services showcase: click a service, the stage on the right switches (only the visible 3D runs) ---- */
  $$('[data-shx]').forEach(function (root) {
    var tabs = $$('[data-shx-go]', root), panes = $$('[data-shx-pane]', root);
    tabs.forEach(function (b) {
      b.addEventListener('click', function (e) {
        if (e.target.closest('a')) return;
        var i = +b.getAttribute('data-shx-go');
        tabs.forEach(function (x, k) { x.classList.toggle('is-on', k === i); x.setAttribute('aria-selected', k === i ? 'true' : 'false'); });
        panes.forEach(function (p, k) { p.classList.toggle('is-on', k === i); });
      });
    });
  });

  /* ---- Water comfort: scroll-pinned steps (3 scrolls = 3 steps) driving water3d.js via `wc:stage` ---- */
  $$('[data-wc]').forEach(function (wc) {
    if (wc.hasAttribute('data-wc-fixed')) return;   // service-page hero: water3d.js shows one fixed system
    var pin = wc.closest('[data-wc-pin]');
    var tabs = $$('[data-wc-tab]', wc), imgs = $$('[data-wc-i]', wc), dots = $$('[data-wc-dot]', wc);
    var val = wc.querySelector('[data-wc-val]'), unit = wc.querySelector('[data-wc-unit]'), lab = wc.querySelector('[data-wc-lab]');
    var more = wc.querySelector('[data-wc-more]');
    var cur = -1, raf = null, ticking = false, n = tabs.length;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var hdr = d.querySelector('.site-header');
    function setHdr() { if (hdr) d.documentElement.style.setProperty('--hdr', hdr.offsetHeight + 'px'); }
    setHdr();
    function count(to, dec) {
      cancelAnimationFrame(raf);
      var from = parseFloat(val.textContent) || 0, t0 = performance.now(), dur = reduce ? 1 : 1100;
      (function step(now) {
        var k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        val.textContent = (from + (to - from) * e).toFixed(dec);
        if (k < 1) raf = requestAnimationFrame(step);
      })(t0);
    }
    function go(i) {
      if (i === cur) return;
      cur = i;
      tabs.forEach(function (t, j) { t.classList.toggle('is-on', j === cur); t.classList.toggle('is-done', j < cur); t.setAttribute('aria-selected', j === cur); });
      imgs.forEach(function (im, j) { im.classList.toggle('is-on', j === cur); });
      dots.forEach(function (dd, j) { dd.classList.toggle('is-on', j === cur); });
      var t = tabs[cur], v = parseFloat(t.getAttribute('data-val'));
      count(v, String(v).indexOf('.') > -1 ? 1 : 0);
      unit.textContent = t.getAttribute('data-unit');
      lab.textContent = t.getAttribute('data-label');
      if (more) more.setAttribute('href', t.getAttribute('data-href'));
      wc.__wc = { active: cur };
      wc.dispatchEvent(new CustomEvent('wc:stage', { detail: { active: cur } }));
    }
    // progress through the pinned section: 0 → 1 over (section height − viewport)
    function range() {
      var r = pin.getBoundingClientRect(), top = r.top + window.pageYOffset, len = pin.offsetHeight - window.innerHeight;
      return { top: top, len: Math.max(1, len) };
    }
    function update() {
      ticking = false;
      if (!pin || reduce) return;
      var R = range(), p = (window.pageYOffset - R.top) / R.len;
      p = Math.max(0, Math.min(1, p));
      var f = p * n * 1.02, i = Math.min(n - 1, Math.floor(f));   // small tail so step 3 reads as complete before release
      go(i);
      wc.style.setProperty('--wc-p', Math.min(1, f - i).toFixed(3));
      if (p >= .999) tabs[n - 1].classList.add('is-done');
      else if (cur === n - 1) tabs[n - 1].classList.remove('is-done');
    }
    // magnet: when a scroll gesture ends inside the pinned range, glide to the nearest step so each scroll lands on one complete step
    var idle = null, snapping = false, lastY = window.pageYOffset, dir = 1;
    function magnet() {
      if (snapping) { snapping = false; return; }
      var R = range(), p = (window.pageYOffset - R.top) / R.len;
      if (p <= 0.001 || p >= 0.999) return;
      var pts = [], j;
      for (j = 0; j < n; j++) pts.push((j + 0.92) / (n * 1.02));   // each step shown fully (bar ~full)
      pts.unshift(0); pts.push(1);
      var best = pts[0], bd = 9;
      pts.forEach(function (q) { var dd = Math.abs(q - p) + ((q - p) * dir < 0 ? 0.08 : 0); if (dd < bd) { bd = dd; best = q; } });
      if (Math.abs(best - p) * R.len < 8) return;
      snapping = true;
      window.scrollTo({ top: R.top + best * R.len, behavior: 'smooth' });
    }
    function onScroll() {
      var y = window.pageYOffset; if (y !== lastY) { dir = y > lastY ? 1 : -1; lastY = y; }
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
      clearTimeout(idle); idle = setTimeout(magnet, 140);
    }
    tabs.forEach(function (t, j) {
      t.addEventListener('click', function () {
        if (!pin || reduce) { go(j); return; }
        var R = range();
        window.scrollTo({ top: R.top + R.len * ((j + .15) / n), behavior: 'smooth' });
      });
    });
    wc.__wc = { active: 0 };
    go(0);
    if (reduce || !pin) { wc.style.setProperty('--wc-p', 1); return; }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', function () { setHdr(); onScroll(); });
    update();
  });

  /* ---- Footer year ---- */
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
