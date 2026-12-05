(function () {
  'use strict';

  var root = document.documentElement;
  var body = document.body;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  var scrollLocks = 0;
  function lockScroll() {
    if (scrollLocks++ === 0) {
      root.style.setProperty('--sbw', Math.max(0, window.innerWidth - root.clientWidth) + 'px');
      root.classList.add('is-locked');
      body.classList.add('is-locked');
    }
  }
  function unlockScroll() {
    if (scrollLocks > 0 && --scrollLocks === 0) {
      root.classList.remove('is-locked');
      body.classList.remove('is-locked');
      root.style.removeProperty('--sbw');
    }
  }

  (function ready() {
    var done = false;
    function go() {
      if (done) return;
      done = true;
      root.classList.add('is-ready');
    }
    function soon() { requestAnimationFrame(function () { requestAnimationFrame(go); }); }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(soon); else soon();
    setTimeout(go, 600);
  })();

  (function lazyPictures() {
    var imgs = [].slice.call(document.querySelectorAll('img[data-src]'));
    if (!imgs.length) return;
    function load(img) {
      var src = img.parentElement.querySelector('source[data-srcset]');
      if (src) { src.srcset = src.getAttribute('data-srcset'); src.removeAttribute('data-srcset'); }
      img.src = img.getAttribute('data-src'); img.removeAttribute('data-src');
    }
    if (!('IntersectionObserver' in window)) { imgs.forEach(load); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { load(e.target); io.unobserve(e.target); } });
    }, { rootMargin: '150% 150%' });
    imgs.forEach(function (img) { io.observe(img); });
  })();

  document.querySelectorAll('img.fade-img').forEach(function (img) {
    function ok() { img.classList.add('is-loaded'); }
    if (img.complete && img.naturalWidth > 0) ok();
    else img.addEventListener('load', ok, { once: true });
  });

  var header = document.querySelector('[data-header]');
  var toTop = document.querySelector('[data-to-top]');
  var darkZones = [].slice.call(document.querySelectorAll('[data-theme="dark"]'));

  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (header) header.classList.toggle('is-scrolled', y > 24);

    if (toTop) {
      toTop.classList.toggle('is-visible', y > 600);
      var r = toTop.getBoundingClientRect();
      var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var onDark = darkZones.some(function (z) {
        var zr = z.getBoundingClientRect();
        return cy >= zr.top && cy <= zr.bottom && cx >= zr.left && cx <= zr.right;
      });
      toTop.classList.toggle('is-on-dark', onDark);
    }
  }
  var scrollTick = false;
  window.addEventListener('scroll', function () {
    if (scrollTick) return;
    scrollTick = true;
    requestAnimationFrame(function () { onScroll(); scrollTick = false; });
  }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
      var target = document.querySelector('.brand') || body;
      setTimeout(function () { target.focus({ preventScroll: true }); }, reduceMotion.matches ? 0 : 600);
    });
  }

  (function mobileMenu() {
    var burger = document.querySelector('[data-burger]');
    var menu = document.querySelector('[data-mobile-menu]');
    if (!burger || !menu) return;
    var isOpen = false;
    var closeTimer;

    function focusables() {
      return [].slice.call(menu.querySelectorAll('a[href]')).concat(burger);
    }

    function open() {
      if (isOpen) return;
      isOpen = true;
      clearTimeout(closeTimer);
      menu.hidden = false;
      void menu.offsetWidth;
      menu.classList.add('is-open');
      header.classList.add('is-menu-open');
      burger.setAttribute('aria-expanded', 'true');
      burger.setAttribute('aria-label', 'Zamknij menu');
      lockScroll();
    }

    function close(returnFocus) {
      if (!isOpen) return;
      isOpen = false;
      menu.classList.remove('is-open');
      header.classList.remove('is-menu-open');
      burger.setAttribute('aria-expanded', 'false');
      burger.setAttribute('aria-label', 'Otwórz menu');
      unlockScroll();
      closeTimer = setTimeout(function () { menu.hidden = true; }, reduceMotion.matches ? 0 : 300);
      if (returnFocus) burger.focus();
    }

    burger.addEventListener('click', function () { isOpen ? close(false) : open(); });

    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) close(false);
    });

    document.addEventListener('keydown', function (e) {
      if (!isOpen) return;
      if (e.key === 'Escape') { e.preventDefault(); close(true); return; }
      if (e.key === 'Tab') {
        var f = focusables();
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    window.matchMedia('(min-width: 900px)').addEventListener('change', function (mq) {
      if (mq.matches) close(false);
    });
  })();

  (function parallax() {
    var heroImg = document.querySelector('.hero__img');
    if (!heroImg) return;
    var ticking = false;

    function apply() {
      ticking = false;
      if (reduceMotion.matches) { heroImg.style.translate = ''; return; }
      var y = window.scrollY || window.pageYOffset;
      if (y < window.innerHeight * 1.2) heroImg.style.translate = '0 ' + (y * 0.3).toFixed(1) + 'px';
    }
    function request() { if (!ticking) { ticking = true; requestAnimationFrame(apply); } }
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    reduceMotion.addEventListener('change', request);
    apply();
  })();

  (function reveal() {
    var items = [].slice.call(document.querySelectorAll('.reveal, .reveal-stagger, .gallery__viewport'));
    if (!items.length) return;
    [].forEach.call(document.querySelectorAll('.reveal-stagger'), function (g) {
      [].forEach.call(g.children, function (c, i) { c.style.setProperty('--n', i); });
    });
    if (!('IntersectionObserver' in window) || reduceMotion.matches) {
      items.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    var show = new IntersectionObserver(function (entries) {
      var parents = [], counts = [];
      entries.forEach(function (entry) {
        var el = entry.target;
        if (!entry.isIntersecting || el.classList.contains('is-visible')) return;
        var i = parents.indexOf(el.parentElement);
        if (i < 0) { parents.push(el.parentElement); counts.push(0); i = parents.length - 1; }
        if (!el.parentElement.closest('.reveal-stagger')) el.style.setProperty('--k', Math.min(counts[i]++, 5));
        el.classList.add('is-visible');
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0 });
    var hide = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { if (!entry.isIntersecting) entry.target.classList.remove('is-visible'); });
    }, { threshold: 0 });
    items.forEach(function (el) { show.observe(el); hide.observe(el); });
  })();

  (function sameHeight() {
    var band = document.querySelector('.band'), gal = document.querySelector('.gallery');
    if (!band || !gal) return;
    var wide = window.matchMedia('(min-width: 900px)');
    function sync() {
      band.style.minHeight = gal.style.minHeight = '';
      if (!wide.matches) return;
      band.style.minHeight = gal.style.minHeight = Math.max(band.offsetHeight, gal.offsetHeight) + 'px';
    }
    window.addEventListener('resize', sync);
    window.addEventListener('load', sync);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(sync);
    sync();
  })();

  var gallery = document.querySelector('[data-gallery]');
  if (gallery) initGallery(gallery);

  function initGallery(vp) {
    var prev = document.querySelector('[data-gallery-prev]');
    var next = document.querySelector('[data-gallery-next]');
    var bar = document.querySelector('[data-gallery-progress]');
    var counter = document.querySelector('[data-gallery-current]');
    var items = [].slice.call(vp.querySelectorAll('.gallery__item'));
    var behavior = function () { return reduceMotion.matches ? 'auto' : 'smooth'; };

    function maxScroll() { return vp.scrollWidth - vp.clientWidth; }

    function update() {
      var max = maxScroll();
      var p = max > 0 ? vp.scrollLeft / max : 0;
      var ratio = Math.min(1, vp.clientWidth / vp.scrollWidth);
      if (bar) {
        bar.style.width = (ratio * 100) + '%';
        bar.style.transform = 'translateX(' + (p * (1 / ratio - 1) * 100) + '%)';
      }
      if (prev) prev.disabled = vp.scrollLeft <= 2;
      if (next) next.disabled = vp.scrollLeft >= max - 2;
      if (counter) {
        var pad = parseFloat(getComputedStyle(vp).paddingLeft) || 0;
        var idx = 0;
        if (vp.scrollLeft >= max - 2) idx = items.length - 1;
        else items.forEach(function (it, i) { if (it.offsetLeft - pad <= vp.scrollLeft + 40) idx = i; });
        counter.textContent = (idx < 9 ? '0' : '') + (idx + 1);
      }
    }

    function step(dir) {
      var pad = parseFloat(getComputedStyle(vp).paddingLeft) || 0;
      var x = vp.scrollLeft;
      var target = null;
      if (dir > 0) {
        for (var i = 0; i < items.length; i++) {
          var l = items[i].offsetLeft - pad;
          if (l > x + 4) { target = l; break; }
        }
        if (target === null) target = maxScroll();
      } else {
        for (var j = items.length - 1; j >= 0; j--) {
          var lj = items[j].offsetLeft - pad;
          if (lj < x - 4) { target = lj; break; }
        }
        if (target === null) target = 0;
      }
      vp.scrollTo({ left: target, behavior: behavior() });
    }

    if (prev) prev.addEventListener('click', function () { step(-1); });
    if (next) next.addEventListener('click', function () { step(1); });

    vp.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
      else if (e.key === 'Home') { e.preventDefault(); vp.scrollTo({ left: 0, behavior: behavior() }); }
      else if (e.key === 'End') { e.preventDefault(); vp.scrollTo({ left: maxScroll(), behavior: behavior() }); }
    });

    var glideTo = null, glideRaf = null;
    function glide() {
      if (glideTo === null) { glideRaf = null; return; }
      var cur = vp.scrollLeft;
      var diff = glideTo - cur;
      if (Math.abs(diff) < 0.6) { vp.scrollLeft = glideTo; glideTo = null; glideRaf = null; return; }
      vp.scrollLeft = cur + diff * 0.18;
      glideRaf = requestAnimationFrame(glide);
    }

    var drag = null;
    vp.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      glideTo = null;
      drag = { x: e.clientX, left: vp.scrollLeft, moved: false, id: e.pointerId, lastX: e.clientX, lastT: performance.now(), v: 0 };
    });
    vp.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) > 5) {
        drag.moved = true;
        vp.classList.add('is-dragging');
        try { vp.setPointerCapture(e.pointerId); } catch (err) {}
      }
      if (drag.moved) {
        var now = performance.now();
        drag.v = (e.clientX - drag.lastX) / Math.max(1, now - drag.lastT);
        drag.lastX = e.clientX; drag.lastT = now;
        vp.scrollLeft = drag.left - dx;
      }
    });
    function endDrag(e) {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      var wasMoved = drag.moved;
      var v = drag.v;
      drag = null;
      vp.classList.remove('is-dragging');
      if (wasMoved) {
        vp.addEventListener('click', swallow, { capture: true, once: true });
        setTimeout(function () { vp.removeEventListener('click', swallow, true); }, 50);
        if (!reduceMotion.matches && Math.abs(v) > 0.2) {
          glideTo = Math.max(0, Math.min(maxScroll(), vp.scrollLeft - v * 160));
          if (!glideRaf) glideRaf = requestAnimationFrame(glide);
        }
      }
    }
    function swallow(e) { e.stopPropagation(); e.preventDefault(); }
    vp.addEventListener('pointerup', endDrag);
    vp.addEventListener('pointercancel', endDrag);
    vp.addEventListener('dragstart', function (e) { e.preventDefault(); });

    vp.addEventListener('scroll', function () { requestAnimationFrame(update); }, { passive: true });
    window.addEventListener('resize', update);
    vp.querySelectorAll('img').forEach(function (img) { img.addEventListener('load', update, { once: true }); });
    update();

    initLightbox(vp);
  }

  function initLightbox(vp) {
    var dlg = document.querySelector('[data-lightbox]');
    if (!dlg || typeof dlg.showModal !== 'function') return;
    var img = dlg.querySelector('[data-lightbox-img]');
    var cur = dlg.querySelector('[data-lightbox-current]');
    var total = dlg.querySelector('[data-lightbox-total]');
    var triggers = [].slice.call(vp.querySelectorAll('.gallery__open'));
    var sources = triggers.map(function (t) {
      var i = t.querySelector('img');
      return { src: i.getAttribute('src') || i.getAttribute('data-src'), alt: i.getAttribute('alt'), w: i.getAttribute('width'), h: i.getAttribute('height') };
    });
    var index = 0;
    var opener = null;
    total.textContent = sources.length;

    function show(i, animate) {
      index = (i + sources.length) % sources.length;
      var s = sources[index];
      function apply() {
        img.src = s.src;
        img.alt = s.alt;
        img.width = s.w;
        img.height = s.h;
        cur.textContent = index + 1;
        img.classList.remove('is-switching');
      }
      if (animate && !reduceMotion.matches) {
        img.classList.add('is-switching');
        setTimeout(apply, 180);
      } else apply();
    }

    function open(i) {
      opener = document.activeElement;
      show(i, false);
      dlg.showModal();
      lockScroll();
    }

    function close() { if (dlg.open) dlg.close(); }

    dlg.addEventListener('close', function () {
      unlockScroll();
      if (opener && opener.focus) opener.focus({ preventScroll: true });
    });

    triggers.forEach(function (t, i) {
      t.addEventListener('click', function () { open(i); });
    });

    dlg.querySelector('[data-lightbox-close]').addEventListener('click', close);
    dlg.querySelector('[data-lightbox-prev]').addEventListener('click', function () { show(index - 1, true); });
    dlg.querySelector('[data-lightbox-next]').addEventListener('click', function () { show(index + 1, true); });

    dlg.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); show(index + 1, true); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); show(index - 1, true); }
    });

    dlg.addEventListener('click', function (e) {
      if (e.target === dlg || e.target.classList.contains('lightbox__inner') || e.target.classList.contains('lightbox__figure')) close();
    });

    var tx = null, ty = null;
    dlg.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) return;
      tx = e.touches[0].clientX; ty = e.touches[0].clientY;
    }, { passive: true });
    dlg.addEventListener('touchend', function (e) {
      if (tx === null) return;
      var dx = e.changedTouches[0].clientX - tx;
      var dy = e.changedTouches[0].clientY - ty;
      tx = ty = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) show(index + (dx < 0 ? 1 : -1), true);
    }, { passive: true });
  }

  (function booking() {
    var openers = document.querySelectorAll('[data-booking-open]');
    if (!openers.length || typeof window.HTMLDialogElement !== 'function') return;
    document.body.insertAdjacentHTML('beforeend', cardHTML());
    var dlg = document.querySelector('[data-booking]');
    var title = dlg.querySelector('#rez-tytul');
    var scroller = dlg.querySelector('.booking__scroll');
    var opener = null;
    var closeTimer = null;

    function open(from) {
      if (dlg.open) return;
      opener = from;
      clearTimeout(closeTimer);
      dlg.classList.remove('is-closing');
      dlg.showModal();
      lockScroll();
      scroller.scrollTop = 0;
      title.focus({ preventScroll: true });
    }
    function close() {
      if (!dlg.open || dlg.classList.contains('is-closing')) return;
      dlg.classList.add('is-closing');
      closeTimer = setTimeout(function () { dlg.close(); }, reduceMotion.matches ? 0 : 200);
    }

    dlg.addEventListener('close', function () {
      clearTimeout(closeTimer);
      dlg.classList.remove('is-closing');
      unlockScroll();
      var target = opener && opener.offsetParent ? opener : document.querySelector('[data-burger]');
      if (target && target.offsetParent) target.focus({ preventScroll: true });
    });
    dlg.addEventListener('cancel', function (e) { e.preventDefault(); close(); });
    dlg.querySelectorAll('[data-booking-close]').forEach(function (b) { b.addEventListener('click', close); });

    var pressOnBackdrop = false;
    dlg.addEventListener('pointerdown', function (e) { pressOnBackdrop = e.target === dlg; });
    dlg.addEventListener('click', function (e) {
      if (e.target === dlg && pressOnBackdrop) close();
      pressOnBackdrop = false;
    });

    openers.forEach(function (a) {
      a.addEventListener('click', function (e) { e.preventDefault(); open(a); });
    });

    if (location.hash === '#rezerwacja') {
      var openNow = function () { setTimeout(function () { open(openers[0]); }, 60); };
      if (document.readyState === 'complete') openNow();
      else window.addEventListener('load', openNow, { once: true });
    }

    function cardHTML() {
      return `
<dialog class="booking" id="rezerwacja" aria-labelledby="rez-tytul" data-theme="dark" data-booking>
  <button class="btn btn--icon btn--on-dark booking__close" type="button" aria-label="Zamknij kartę rezerwacji" data-booking-close>
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>
  </button>

  <div class="booking__scroll">
    <div class="booking__card">
      <div class="booking__main">
        <h2 class="booking__title" id="rez-tytul" tabindex="-1">Rezerwacja stolików</h2>
        <p class="booking__intro">Stolik zarezerwujesz przez telefon.</p>
        <a class="booking__tel link-u" href="tel:600096912">600 096 912</a>
        <a class="btn btn--light booking__call" href="tel:600096912">Zadzwoń <span class="btn__arrow" aria-hidden="true">→</span></a>
      </div>

      <div class="booking__side">
        <div class="booking__need">
          <svg class="booking__alert" viewBox="0 0 60 60" width="60" height="60" aria-hidden="true"><path d="M31,7 C 45,6 55,17 54,31 C 53,45 42,55 28,54 C 15,53 6,43 7,29 C 8,17 18,8 33,8"/><path d="M30,16 C 30.6,23 29.4,29 30.4,36"/><path d="M30.2,44.2 L 30.6,44.9"/></svg>
          <div>
            <h3 class="booking__need-title">Przy rezerwacji podaj:</h3>
            <ul>
              <li>dzień</li>
              <li>godzinę</li>
              <li>liczbę osób</li>
            </ul>
          </div>
        </div>
        <p class="booking__info">
          <svg class="booking__info-icon" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="9.3" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M12 10.8v5.9" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="12" cy="7.6" r="1.1" fill="currentColor"/></svg>
          <span>Większe przyjęcie, urodziny albo spotkanie towarzyskie? <a class="link-u booking__more" href="uslugi.html">Zobacz imprezy okolicznościowe →</a></span>
        </p>
      </div>

      <img class="deco booking__art" src="images/icons/telefon-postac.png?v=3" width="961" height="647" alt="" aria-hidden="true">
    </div>
  </div>
</dialog>
`;
    }
  })();

  (function menuTabs() {
    var nav = document.querySelector('[data-menu-tabs]');
    if (!nav) return;
    var page = nav.closest('.menu-page');
    var secs = [].slice.call(document.querySelectorAll('.menu-sec'));
    var lists = [].slice.call(nav.querySelectorAll('[data-subs]'));
    var groups = [].slice.call(nav.querySelectorAll('[data-group]'));
    var subs = [].slice.call(nav.querySelectorAll('[data-sec]'));
    var current = null, ticking = false;

    function center(link) {
      var row = link.closest('ul');
      var left = link.offsetLeft - (row.clientWidth - link.offsetWidth) / 2;
      row.scrollTo({ left: Math.max(0, left), behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    }
    function measure() { page.style.setProperty('--tabs-h', nav.offsetHeight + 'px'); }
    function update() {
      ticking = false;
      var shown = secs.filter(function (s) { return !s.hidden && !s.parentElement.hidden; });
      if (!shown.length) return;
      var line = nav.getBoundingClientRect().bottom + 24, cur = shown[0];
      for (var i = 0; i < shown.length; i++) {
        var first = shown[i].parentElement.querySelector('.menu-sec:not([hidden])') === shown[i];
        var top = (first ? shown[i].parentElement : shown[i]).getBoundingClientRect().top;
        if (top <= line) cur = shown[i]; else break;
      }
      if (cur === current) return;
      current = cur;
      var g = cur.closest('.menu-group').id;
      lists.forEach(function (ul) { ul.hidden = ul.getAttribute('data-subs') !== g; });
      groups.forEach(function (a) {
        var on = a.getAttribute('data-group') === g;
        a.classList.toggle('is-active', on);
        if (on) { a.setAttribute('aria-current', 'location'); center(a); } else a.removeAttribute('aria-current');
      });
      subs.forEach(function (a) {
        var on = a.getAttribute('data-sec') === cur.id;
        a.classList.toggle('is-active', on);
        if (on) { a.setAttribute('aria-current', 'location'); center(a); } else a.removeAttribute('aria-current');
      });
      measure();
    }
    function request() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
    window.addEventListener('scroll', request, { passive: true });
    document.addEventListener('menu:filtered', function () { current = null; request(); });
    window.addEventListener('resize', function () { measure(); request(); });
    update(); measure();
  })();

  (function tabRows() {
    var rows = [].slice.call(document.querySelectorAll('.menu-tabs__groups, .menu-tabs__subs'));
    if (!rows.length) return;
    function swallow(e) { e.stopPropagation(); e.preventDefault(); }
    rows.forEach(function (ul) {
      var drag = null;
      ul.addEventListener('pointerdown', function (e) {
        if (e.pointerType !== 'mouse' || e.button !== 0) return;
        drag = { x: e.clientX, left: ul.scrollLeft, moved: false, id: e.pointerId };
      });
      ul.addEventListener('pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        var dx = e.clientX - drag.x;
        if (!drag.moved && Math.abs(dx) > 5) {
          drag.moved = true;
          ul.classList.add('is-dragging');
          try { ul.setPointerCapture(e.pointerId); } catch (err) {}
        }
        if (drag.moved) ul.scrollLeft = drag.left - dx;
      });
      function end() {
        if (!drag) return;
        if (drag.moved) {
          ul.addEventListener('click', swallow, { capture: true, once: true });
          setTimeout(function () { ul.removeEventListener('click', swallow, true); }, 50);
        }
        drag = null;
        ul.classList.remove('is-dragging');
      }
      ul.addEventListener('pointerup', end);
      ul.addEventListener('pointercancel', end);
      ul.addEventListener('dragstart', function (e) { e.preventDefault(); });
    });
  })();

  (function menuSearch() {
    var box = document.querySelector('[data-menu-search]');
    if (!box) return;
    var input = box.querySelector('input'), info = box.querySelector('.menu-search__info'), clear = box.querySelector('.menu-search__clear');
    var nav = document.querySelector('[data-menu-tabs]');
    var groups = [].slice.call(document.querySelectorAll('.menu-group'));
    function foldChar(ch) {
      var f = ch.toLowerCase().replace('ł', 'l').normalize('NFD').replace(/[̀-ͯ]/g, '');
      return f.length === 1 ? f : ch.toLowerCase().charAt(0);
    }
    function fold(str) { return str.split('').map(foldChar).join(''); }
    var items = null;
    function index() { items = [].slice.call(document.querySelectorAll('.dish')).map(function (d) {
      var sec = d.closest('.menu-sec'), grp = d.closest('.menu-group');
      var parts = [d.querySelector('.dish__name'), d.querySelector('.dish__desc')].filter(Boolean);
      return {
        el: d, parts: parts, html: parts.map(function (p) { return p.innerHTML; }),
        hay: fold(d.textContent + ' ' + sec.querySelector('.menu-sec__title').textContent + ' ' + grp.querySelector('.menu-group__title').textContent)
      };
    }); }

    function mark(el, words) {
      var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [], n;
      while ((n = walker.nextNode())) nodes.push(n);
      nodes.forEach(function (node) {
        var text = node.nodeValue, low = fold(text), hits = [];
        words.forEach(function (w) {
          for (var i = low.indexOf(w); i > -1; i = low.indexOf(w, i + w.length)) hits.push([i, i + w.length]);
        });
        if (!hits.length) return;
        hits.sort(function (a, b) { return a[0] - b[0]; });
        var frag = document.createDocumentFragment(), pos = 0;
        hits.forEach(function (hit) {
          var from = Math.max(hit[0], pos);
          if (hit[1] <= from) return;
          if (from > pos) frag.appendChild(document.createTextNode(text.slice(pos, from)));
          var m = document.createElement('mark');
          m.className = 'menu-hit';
          m.textContent = text.slice(from, hit[1]);
          frag.appendChild(m);
          pos = hit[1];
        });
        if (pos < text.length) frag.appendChild(document.createTextNode(text.slice(pos)));
        node.parentNode.replaceChild(frag, node);
      });
    }
    function plural(n) {
      if (n === 1) return 'pozycję';
      return (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? 'pozycje' : 'pozycji';
    }

    var last = null;
    function run() {
      if (!items) index();
      var q = fold(input.value.trim()), words = q.split(/\s+/).filter(Boolean);
      clear.hidden = !input.value;
      if (q === last) return;
      last = q;
      var found = 0;
      items.forEach(function (it) {
        it.parts.forEach(function (p, i) { p.innerHTML = it.html[i]; });
        var hit = words.every(function (w) { return it.hay.indexOf(w) > -1; });
        it.el.hidden = !hit;
        if (hit) {
          found++;
          if (words.length) it.parts.forEach(function (p) { mark(p, words); });
        }
      });
      groups.forEach(function (g) {
        var any = false;
        [].forEach.call(g.querySelectorAll('.menu-sec'), function (s) {
          var vis = !!s.querySelector('.dish:not([hidden])');
          s.hidden = !vis;
          any = any || vis;
          var link = nav && nav.querySelector('[data-sec="' + s.id + '"]');
          if (link) link.parentElement.hidden = !vis;
        });
        g.hidden = !any;
        var gl = nav && nav.querySelector('[data-group="' + g.id + '"]');
        if (gl) gl.parentElement.hidden = !any;
      });
      info.textContent = !words.length ? '' : found
        ? 'Znaleziono ' + found + ' ' + plural(found) + '.'
        : 'Nic nie znaleziono dla „' + input.value.trim() + '”. Spróbuj innego słowa albo zapytaj obsługę.';
      document.dispatchEvent(new CustomEvent('menu:filtered'));
    }
    input.addEventListener('input', run);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && input.value) { e.preventDefault(); input.value = ''; run(); }
      if (e.key === 'Enter') {
        e.preventDefault();
        var first = document.querySelector('.dish:not([hidden])');
        if (first && input.value.trim()) first.closest('.menu-sec').scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
      }
    });
    clear.addEventListener('click', function () { input.value = ''; run(); input.focus(); });
  })();

  (function lazyFrames() {
    var frames = [].slice.call(document.querySelectorAll('iframe[data-src]'));
    if (!frames.length) return;
    function load(f) { if (f.hasAttribute('data-src')) { f.src = f.getAttribute('data-src'); f.removeAttribute('data-src'); } }
    if (!('IntersectionObserver' in window)) { frames.forEach(load); return; }
    var early = frames.filter(function (f) { return f.getAttribute('data-load') === 'idle'; });
    if (early.length) {
      var go = function () { early.forEach(load); };
      var later = function () { setTimeout(function () { (window.requestIdleCallback || function (cb) { setTimeout(cb, 1); })(go, { timeout: 1500 }); }, 300); };
      if (document.readyState === 'complete') later(); else window.addEventListener('load', later, { once: true });
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { load(e.target); io.unobserve(e.target); } });
    }, { rootMargin: '400px 0px' });
    frames.forEach(function (f) { io.observe(f); });
  })();

  var year = document.querySelector('[data-year]');
  if (year) year.textContent = new Date().getFullYear();
})();
