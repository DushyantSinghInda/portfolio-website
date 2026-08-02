/* ==========================================================================
   Dushyant Singh — Portfolio
   Vanilla JS. No dependencies, no build step.
   ========================================================================== */
(function () {
  'use strict';

  /* ------------------------------------------------------------------
     CONFIG
     ------------------------------------------------------------------ */
  var CONFIG = {
    /**
     * Formspree per-form endpoint. If ever blanked out, the contact form
     * degrades gracefully to a pre-filled email draft rather than failing
     * silently — see initForm().
     */
    formEndpoint: 'https://formspree.io/f/mvzejvpb',

    /** Email, stored split so it never appears as a scrapable string. */
    mailUser: ['dushyant', 'official', '2989'],
    mailHost: ['gmail', 'com'],

    /** Pixels scrolled before the floating back-to-top control appears. */
    toTopOffset: 480
  };

  function email() {
    return CONFIG.mailUser.join('') + String.fromCharCode(64) + CONFIG.mailHost.join('.');
  }

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------
     Header: shadow-on-scroll + mobile nav
     ------------------------------------------------------------------ */
  function initHeader() {
    var header = $('.header');
    if (!header) return;

    var onScroll = function () {
      header.classList.toggle('is-stuck', window.scrollY > 8);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    var toggle = $('.nav-toggle');
    var nav = $('.nav');
    if (!toggle || !nav) return;

    var setOpen = function (open) {
      toggle.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
      document.body.style.overflow = open ? 'hidden' : '';
    };

    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });

    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setOpen(false);
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 900) setOpen(false);
    });
  }

  /* ------------------------------------------------------------------
     Scroll reveal
     ------------------------------------------------------------------ */
  function initReveal() {
    var items = $$('.reveal');
    if (!items.length) return;

    if (reduceMotion || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

    items.forEach(function (el) { io.observe(el); });
  }

  /* ------------------------------------------------------------------
     Active section highlighting in the nav
     ------------------------------------------------------------------ */
  function initScrollSpy() {
    var links = $$('.nav__link[href^="#"]');
    if (!links.length || !('IntersectionObserver' in window)) return;

    var map = {};
    var sections = [];

    links.forEach(function (link) {
      var id = link.getAttribute('href').slice(1);
      var section = document.getElementById(id);
      if (!section) return;
      map[id] = link;
      sections.push(section);
    });

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (l) { l.classList.remove('is-active'); });
        var active = map[entry.target.id];
        if (active) active.classList.add('is-active');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });

    sections.forEach(function (s) { io.observe(s); });
  }

  /* ------------------------------------------------------------------
     Email: inject obfuscated address + click-to-copy
     The chip itself is the copy control — no separate copy button.
     ------------------------------------------------------------------ */
  function initEmail() {
    var addr = email();

    // Fill any element that should display the address.
    $$('[data-email-text]').forEach(function (el) { el.textContent = addr; });

    // Wire mailto links only at runtime so no mailto: sits in the markup.
    $$('[data-email-link]').forEach(function (el) {
      el.setAttribute('href', 'mailto:' + addr);
    });

    var chip = $('.copy-chip');
    if (!chip) return;

    var hint = $('.copy-chip__hint', chip);
    var live = $('#copy-status');
    var defaultHint = hint ? hint.textContent : '';
    var timer;

    var flash = function (message) {
      chip.classList.add('is-copied');
      if (hint) hint.textContent = message;
      if (live) live.textContent = message === 'Copied' ? 'Email address copied to clipboard' : message;
      clearTimeout(timer);
      timer = setTimeout(function () {
        chip.classList.remove('is-copied');
        if (hint) hint.textContent = defaultHint;
        if (live) live.textContent = '';
      }, 2000);
    };

    chip.addEventListener('click', function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(addr).then(
          function () { flash('Copied'); },
          function () { legacyCopy(addr, flash); }
        );
      } else {
        legacyCopy(addr, flash);
      }
    });
  }

  function legacyCopy(text, done) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:absolute;left:-9999px';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    done(ok ? 'Copied' : 'Press Ctrl+C');
  }

  /* ------------------------------------------------------------------
     Contact form (Formspree, AJAX so the visitor never leaves the page)
     ------------------------------------------------------------------ */
  function initForm() {
    var form = $('#contact-form');
    if (!form) return;

    var status = $('.form__status', form);
    var submit = $('button[type="submit"]', form);

    var say = function (message, kind) {
      if (!status) return;
      status.textContent = message;
      status.className = 'form__status' + (kind ? ' is-' + kind : '');
    };

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      // Honeypot: only bots fill this in.
      if (form.elements._gotcha && form.elements._gotcha.value) return;

      var data = new FormData(form);

      // No endpoint configured yet — fall back to a pre-filled email draft
      // rather than pretending the message was delivered.
      if (!CONFIG.formEndpoint) {
        var subject = encodeURIComponent('Portfolio enquiry from ' + (data.get('name') || 'a visitor'));
        var body = encodeURIComponent(
          (data.get('message') || '') + '\n\n—\n' + (data.get('name') || '') + '\n' + (data.get('email') || '')
        );
        window.location.href = 'mailto:' + email() + '?subject=' + subject + '&body=' + body;
        say('Opening your email app…', 'ok');
        return;
      }

      if (submit) { submit.disabled = true; }
      say('Sending…');

      fetch(CONFIG.formEndpoint, {
        method: 'POST',
        body: data,
        headers: { Accept: 'application/json' }
      })
        .then(function (res) {
          if (res.ok) {
            form.reset();
            say('Thanks — your message is on its way. I\'ll reply soon.', 'ok');
          } else {
            return res.json().then(function (json) {
              var msg = json && json.errors
                ? json.errors.map(function (x) { return x.message; }).join(', ')
                : 'Something went wrong. Please email me directly.';
              say(msg, 'err');
            });
          }
        })
        .catch(function () {
          say('Network error. Please email me directly.', 'err');
        })
        .then(function () {
          if (submit) submit.disabled = false;
        });
    });
  }

  /* ------------------------------------------------------------------
     Screenshots: show the real image once it loads, otherwise keep the
     placeholder. Drop a correctly-named file in and it appears — no
     markup change needed.
     ------------------------------------------------------------------ */
  function initShots() {
    $$('.shot__frame img').forEach(function (img) {
      var ph = img.parentNode.querySelector('.shot__ph');

      var reveal = function () {
        img.hidden = false;
        if (ph) ph.remove();
      };

      if (img.complete && img.naturalWidth > 0) { reveal(); return; }
      img.addEventListener('load', reveal);
      img.addEventListener('error', function () { img.remove(); });
    });
  }

  /* ------------------------------------------------------------------
     Reading progress bar (case study pages)
     ------------------------------------------------------------------ */
  function initProgress() {
    var bar = $('.progress');
    if (!bar) return;

    var update = function () {
      var h = document.documentElement;
      var max = h.scrollHeight - h.clientHeight;
      bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + '%';
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
  }

  /* ------------------------------------------------------------------
     Floating back-to-top control
     ------------------------------------------------------------------ */
  function initToTop() {
    var btn = $('.to-top');
    if (!btn) return;

    var shown = false;

    var update = function () {
      var next = window.scrollY > CONFIG.toTopOffset;
      if (next === shown) return;          // only touch the DOM on a real change
      shown = next;
      btn.classList.toggle('is-visible', shown);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });

    btn.addEventListener('click', function () {
      try {
        window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
      } catch (e) {
        window.scrollTo(0, 0);             // older browsers: no options object
      }

      // Don't strand keyboard focus on a control that is about to hide.
      var brand = $('.brand');
      if (brand) brand.focus({ preventScroll: true });
    });
  }

  /* ------------------------------------------------------------------
     Year stamp
     ------------------------------------------------------------------ */
  function initYear() {
    $$('[data-year]').forEach(function (el) {
      el.textContent = String(new Date().getFullYear());
    });
  }

  /* ------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------ */
  function boot() {
    initHeader();
    initReveal();
    initScrollSpy();
    initEmail();
    initForm();
    initShots();
    initProgress();
    initToTop();
    initYear();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
