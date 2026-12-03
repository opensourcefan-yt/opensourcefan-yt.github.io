/*
 * OpenSource Fan - shared behaviour. Plain JS, copied as-is to /assets/site.js, loaded with <script defer> on every page.
 * Each block is independent and does nothing if its elements are not on the page.
 * Blocks: 1 logo typewriter · 2 header on scroll (home) · 3 robot eyes · 4 subscribers counter · 5 language switcher
 *         6 theme toggle · 7 Disqus comments · 8 code copy buttons.
 * The pre-paint theme script stays inline in <head> (Base.astro) on purpose: see README-STRUTTURA.md.
 */
(function () {
  'use strict';

  /* ---------------------------------------------------------------- 1. Logo typewriter */
  /* FUN -> FAN -> FUN loop. Purely decorative: the link has a fixed aria-label, the letters are aria-hidden,
     and without JS the logo stays a static "FUN"; with prefers-reduced-motion it is static too, randomly FAN or FUN per page load. */
  (function logoTypewriter() {
    var live = document.getElementById('logo-live');
    if (!live) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      /* No animation: show FAN or FUN at random (50/50) on each page load, static. */
      live.textContent = Math.random() < 0.5 ? 'FAN' : 'FUN';
      return;
    }
    var logo = live.closest('.site-logo');
    logo.classList.add('is-typing');
    var HOLD = 1800; /* pause on a finished word */
    var ERASE = 70; /* ms per deleted letter */
    var TYPE_MIN = 90; /* ms per typed letter: 90-120 */
    var TYPE_MAX = 120;
    var word = 'FUN';
    var timer = null;
    function later(fn, ms) {
      timer = setTimeout(fn, ms);
    }
    function busy(on) {
      logo.classList.toggle('is-busy', on); /* caret solid while typing/deleting, blinking while paused */
    }
    /* The live text is rewritten one letter at a time, so the caret (attached to its end) moves back and forth. */
    function erase(to, done) {
      var cur = live.textContent;
      if (cur.length > to.length) {
        live.textContent = cur.slice(0, -1);
        later(function () {
          erase(to, done);
        }, ERASE);
      } else done();
    }
    function type(full, done) {
      var cur = live.textContent;
      if (cur.length < full.length) {
        live.textContent = full.slice(0, cur.length + 1);
        later(function () {
          type(full, done);
        }, TYPE_MIN + Math.random() * (TYPE_MAX - TYPE_MIN));
      } else done();
    }
    function cycle() {
      var next = word === 'FUN' ? 'FAN' : 'FUN';
      busy(true);
      /* delete the last two letters backwards (e.g. FUN -> F), then write the other two (F -> FAN) */
      later(function () {
        erase('F', function () {
          later(function () {
            type(next, function () {
              word = next;
              busy(false);
              later(cycle, HOLD);
            });
          }, 220);
        });
      }, ERASE);
    }
    function start() {
      later(cycle, HOLD);
    }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        clearTimeout(timer);
        timer = null;
      } else if (timer === null) {
        live.textContent = word;
        busy(false);
        start();
      }
    });
    start();
  })();

  /* ---------------------------------------------------------------- 2. Header: compact bar after scrolling (home only) */
  (function headerScroll() {
    var h = document.querySelector('.site-header');
    if (!h || h.getAttribute('data-home') !== 'true') return;
    var ticking = false;
    function update() {
      ticking = false;
      h.classList.toggle('is-scrolled', window.scrollY > 24);
    }
    update();
    window.addEventListener(
      'scroll',
      function () {
        if (!ticking) {
          ticking = true;
          window.requestAnimationFrame(update);
        }
      },
      { passive: true }
    );
  })();

  /* ---------------------------------------------------------------- 3. Robot eyes */
  (function robotEyes() {
    var root = document.querySelector('[data-robot]');
    if (!root) return;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduce.matches) return; // eyes stay centred, no animation at all
    var pupils = root.querySelectorAll('[data-pupil]');
    var eyes = root.querySelectorAll('[data-eye]');
    var MAX_X = 5, MAX_Y = 6; // pupil travel inside the socket (svg units)
    var cx = 0, cy = 0, tx = 0, ty = 0, raf = 0, timers = [], visible = true;
    var fine = window.matchMedia('(hover: hover) and (pointer: fine)');

    function draw() {
      var t = 'translate(' + cx.toFixed(2) + 'px,' + cy.toFixed(2) + 'px)';
      for (var i = 0; i < pupils.length; i++) pupils[i].style.transform = t;
    }
    function tick() {
      raf = 0;
      cx += (tx - cx) * 0.18;
      cy += (ty - cy) * 0.18;
      if (Math.abs(tx - cx) < 0.02 && Math.abs(ty - cy) < 0.02) {
        cx = tx; cy = ty; draw();
        return;
      }
      draw();
      raf = requestAnimationFrame(tick);
    }
    function go() { if (!raf && visible) raf = requestAnimationFrame(tick); }
    function later(fn, ms) { var id = setTimeout(fn, ms); timers.push(id); return id; }
    function rnd(a, b) { return a + Math.random() * (b - a); }

    function blinkLoop() {
      later(function () {
        if (visible && !document.hidden) {
          for (var i = 0; i < eyes.length; i++) eyes[i].classList.add('is-blink');
          later(function () {
            for (var i = 0; i < eyes.length; i++) eyes[i].classList.remove('is-blink');
          }, 130);
        }
        blinkLoop();
      }, rnd(2500, 6500));
    }

    var dirs = [[0, -1], [0, 1], [1, 0], [-1, 0], [0, 0]];
    var last = 4;
    function wander() {
      if (visible && !document.hidden) {
        var n;
        do { n = Math.floor(Math.random() * dirs.length); } while (n === last);
        last = n;
        tx = dirs[n][0] * MAX_X; ty = dirs[n][1] * MAX_Y;
        go();
      }
      later(wander, rnd(800, 2500));
    }

    var onMove = function (e) {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      var r = root.getBoundingClientRect();
      var dx = e.clientX - (r.left + r.width / 2);
      var dy = e.clientY - (r.top + r.height / 2);
      var d = Math.sqrt(dx * dx + dy * dy) || 1;
      var k = Math.min(1, d / 160); // closer pointer = smaller offset
      tx = (dx / d) * MAX_X * k;
      ty = (dy / d) * MAX_Y * k;
      go();
    };

    function start() {
      if (fine.matches) {
        document.addEventListener('pointermove', onMove, { passive: true });
      } else {
        later(wander, rnd(400, 1200));
      }
      blinkLoop();
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        visible = en[0].isIntersecting;
        if (visible) go();
      }).observe(root);
    }
    reduce.addEventListener && reduce.addEventListener('change', function () {
      if (reduce.matches) {
        timers.forEach(clearTimeout); timers = [];
        document.removeEventListener('pointermove', onMove);
        tx = ty = cx = cy = 0; draw();
        for (var i = 0; i < eyes.length; i++) eyes[i].classList.remove('is-blink');
      }
    });
    start();
  })();

  /* ---------------------------------------------------------------- 4. Subscribers counter (data in /assets/config.js) */
  (function subscribers() {
    var el = document.querySelector('[data-subs]');
    if (!el) return;
    var num = el.querySelector('[data-subs-num]');
    var cfg = (window.OSFO_CONFIG && window.OSFO_CONFIG.youtube) || {};
    var key = cfg.apiKey;
    if (!key || !num) return; // no key configured: keep the static 0, no request
    var ch = cfg.channelId;
    var ttl = (parseFloat(cfg.cacheMinutes) || 10) * 60000;
    var dur = parseFloat(cfg.countUpMs) || 900;
    var STORE = 'osfo-subs-v1';
    var fmt;
    try { fmt = new Intl.NumberFormat(document.documentElement.lang || undefined, { notation: 'compact', maximumFractionDigits: 1 }); }
    catch (e) { return; }
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function show(n) {
      if (reduce || n <= 0) { num.textContent = fmt.format(n); return; }
      var t0 = null;
      function step(ts) {
        if (t0 === null) t0 = ts;
        var p = Math.min(1, (ts - t0) / dur);
        var e = 1 - Math.pow(1 - p, 3);
        num.textContent = fmt.format(Math.round(n * e));
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }

    try {
      var c = JSON.parse(sessionStorage.getItem(STORE) || 'null');
      if (c && c.ch === ch && typeof c.n === 'number' && Date.now() - c.t < ttl) { show(c.n); return; }
    } catch (e) {}

    fetch('https://www.googleapis.com/youtube/v3/channels?part=statistics&id=' + encodeURIComponent(ch) + '&key=' + encodeURIComponent(key))
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        var st = d && d.items && d.items[0] && d.items[0].statistics;
        if (!st || st.hiddenSubscriberCount) return;
        var n = parseInt(st.subscriberCount, 10);
        if (isNaN(n) || n < 0) return;
        try { sessionStorage.setItem(STORE, JSON.stringify({ ch: ch, n: n, t: Date.now() })); } catch (e) {}
        show(n);
      })
      .catch(function () {});
  })();

  /* ---------------------------------------------------------------- 5. Language switcher */
  (function languageSwitcher() {
    var menus = document.querySelectorAll('details.lang-switch-menu');

    function closeMenu(menu, focusSummary) {
      if (!menu.open) return;
      menu.open = false;
      if (focusSummary) {
        var s = menu.querySelector('summary');
        if (s) s.focus();
      }
    }

    function options(menu) {
      // Only the options that are not filtered out by the search field.
      return Array.prototype.slice.call(menu.querySelectorAll('li:not([hidden]) > a.lang-switch-opt'));
    }

    // Lower case, no accents: "Türkçe" matches "turk", "Čeština" matches "ces".
    function fold(text) {
      var t = String(text || '').toLowerCase();
      try { t = t.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) { /* old browsers: plain lower case */ }
      return t;
    }

    function filterMenu(menu, query) {
      var q = fold(query).trim();
      menu.querySelectorAll('.lang-switch-list > li').forEach(function (li) {
        var hay = li.__fold || (li.__fold = fold(li.getAttribute('data-search')));
        li.hidden = !!q && hay.indexOf(q) === -1;
      });
    }

    menus.forEach(function (menu) {
      if (menu.dataset.bound === '1') return;
      menu.dataset.bound = '1';
      // Only one open at a time (header has a desktop and a mobile copy).
      menu.addEventListener('toggle', function () {
        if (!menu.open) return;
        menus.forEach(function (other) {
          if (other !== menu) other.open = false;
        });
        // Long list: open it with the current language in view (scrolls the list only, never the page).
        var list = menu.querySelector('.lang-switch-list');
        var cur = menu.querySelector('a.lang-switch-opt[aria-current]');
        if (list && cur && cur.parentNode) {
          list.scrollTop = Math.max(0, cur.parentNode.offsetTop - list.clientHeight / 2 + cur.parentNode.offsetHeight / 2);
        }
      });

      // Search field (shown by CSS when JS runs): filters by native name, English name or code.
      var search = menu.querySelector('.lang-switch-search');
      if (search) {
        search.addEventListener('input', function () { filterMenu(menu, search.value); });
        search.addEventListener('keydown', function (event) {
          if (event.key === 'Enter') {
            event.preventDefault();
            var first = options(menu)[0];
            if (first) first.click();
          }
        });
        menu.addEventListener('toggle', function () {
          if (menu.open) return;
          search.value = '';
          filterMenu(menu, '');
        });
      }

      // Remember the choice, then follow the link.
      menu.addEventListener('click', function (event) {
        var link = event.target.closest ? event.target.closest('a.lang-switch-opt') : null;
        if (!link) return;
        var key = menu.dataset.storageKey || 'opensource-fan-lang';
        try {
          localStorage.setItem(key, link.dataset.code || '');
        } catch (e) {
          /* ignore */
        }
      });

      menu.addEventListener('keydown', function (event) {
        var items = options(menu);
        var active = document.activeElement;
        var i = items.indexOf(active);
        if (event.key === 'Escape' && menu.open) {
          event.preventDefault();
          closeMenu(menu, true);
        } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault();
          if (!menu.open) {
            menu.open = true;
            var first = items.filter(function (a) { return a.getAttribute('aria-current'); })[0] || items[0];
            if (first) first.focus();
            return;
          }
          var step = event.key === 'ArrowDown' ? 1 : -1;
          var next = i === -1 ? (step === 1 ? 0 : items.length - 1) : (i + step + items.length) % items.length;
          if (items[next]) items[next].focus();
        } else if (menu.open && (event.key === 'Home' || event.key === 'End') && i !== -1) {
          event.preventDefault();
          var t = items[event.key === 'Home' ? 0 : items.length - 1];
          if (t) t.focus();
        }
      });

      // Tab out of the list closes it.
      menu.addEventListener('focusout', function (event) {
        var next = event.relatedTarget;
        if (next && !menu.contains(next)) closeMenu(menu);
      });
    });

    document.addEventListener('click', function (event) {
      menus.forEach(function (menu) {
        if (menu.open && !menu.contains(event.target)) closeMenu(menu);
      });
    });
  })();

  /* ---------------------------------------------------------------- 6. Theme toggle */
  /* The initial theme is applied before paint by the inline script in Base.astro (same storage key). */
  (function themeToggle() {
    var KEY = 'opensource-fan-theme';
    var root = document.documentElement;
    var meta = document.querySelector('meta[name="theme-color"]');

    function apply(theme, notify) {
      root.setAttribute('data-theme', theme);
      if (meta) meta.setAttribute('content', theme === 'light' ? '#f4f7fc' : '#07060c');
      if (notify) window.dispatchEvent(new CustomEvent('themechange', { detail: { theme: theme } }));
    }

    function stored() {
      try {
        var v = localStorage.getItem(KEY);
        return v === 'light' || v === 'dark' ? v : null;
      } catch (e) {
        return null;
      }
    }

    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      if (btn.dataset.bound === '1') return;
      btn.dataset.bound = '1';
      btn.addEventListener('click', function () {
        var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
        try {
          localStorage.setItem(KEY, next);
        } catch (e) {
          /* ignore */
        }
        apply(next, true);
      });
    });

    // Follow the system preference live, as long as the visitor has not chosen a theme.
    var mq = window.matchMedia('(prefers-color-scheme: light)');
    mq.addEventListener('change', function (e) {
      if (stored()) return;
      apply(e.matches ? 'light' : 'dark', true);
    });
  })();

  /* ---------------------------------------------------------------- 7. Disqus comments (data-* on #disqus_thread) */
  (function comments() {
    var thread = document.getElementById('disqus_thread');
    if (!thread || thread.dataset.bound) return;
    thread.dataset.bound = '1';
    var shortname = thread.dataset.shortname || '';
    var pageUrl = thread.dataset.pageUrl || '';
    var identifier = thread.dataset.identifier || '';
    var language = thread.dataset.language || 'en';

    function load() {
      if (thread.dataset.loaded === '1' || !shortname) return;
      thread.dataset.loaded = '1';
      window.disqus_config = function () {
        this.page.url = pageUrl;
        this.page.identifier = identifier;
        // Language of the Disqus UI = language of the page (see src/config/disqus.ts).
        this.language = language;
        // Without this, the color scheme chosen in the Disqus admin (dark) wins over the page:
        // white text on a light background. With it Disqus follows the wrapper colors.
        this.experiment = Object.assign({}, this.experiment || {}, { force_auto_styles: true });
      };
      var script = document.createElement('script');
      script.src = 'https://' + shortname + '.disqus.com/embed.js';
      script.setAttribute('data-timestamp', String(Date.now()));
      script.async = true;
      document.body.appendChild(script);
    }

    // Theme switch: re-embed so Disqus picks the new color-scheme from the wrapper.
    window.addEventListener('themechange', function () {
      if (thread.dataset.loaded !== '1' || !window.DISQUS) return;
      window.setTimeout(function () {
        window.DISQUS.reset({ reload: true, config: window.disqus_config });
      }, 50);
    });

    if ('IntersectionObserver' in window) {
      var observer = new IntersectionObserver(
        function (entries) {
          if (entries.some(function (entry) { return entry.isIntersecting; })) {
            observer.disconnect();
            load();
          }
        },
        { rootMargin: '200px 0px', threshold: 0.01 }
      );
      observer.observe(document.getElementById('comments') || thread);
    } else {
      load();
    }
  })();

  /* ---------------------------------------------------------------- 8. Code blocks: copy button (MDX <pre class="gndx code">) */
  (function codeCopy() {
    document.querySelectorAll('pre.gndx').forEach(function (code) {
      var button = code.querySelector('.copy-button');
      var check = code.querySelector('.check-span');
      if (!button) return;
      button.addEventListener('click', function () {
        navigator.clipboard.writeText((code.textContent || '').trim());
        if (check) check.classList.remove('opacity-0');
        button.classList.add('opacity-0');
        setTimeout(function () {
          if (check) check.classList.add('opacity-0');
          button.classList.remove('opacity-0');
        }, 2000);
      });
    });
  })();
})();
