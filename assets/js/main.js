/* ==========================================================================
   Dushyant Singh Inda — Portfolio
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

    // Turn off native validation from JavaScript rather than with a `novalidate`
    // attribute in the markup. With JS running we show our own per-field
    // messages; with JS unavailable the browser keeps enforcing `required` and
    // `type=email` and posts to the form's action. Putting `novalidate` in the
    // HTML would disable validation in *both* cases — which is the bug this
    // replaced.
    form.noValidate = true;

    var status = $('.form__status', form);
    var submit = $('button[type="submit"]', form);

    var say = function (message, kind) {
      if (!status) return;
      status.textContent = message;
      status.className = 'form__status' + (kind ? ' is-' + kind : '');
    };

    /* ---- validation ------------------------------------------------ */

    // Deliberately permissive: one @, a dot in the domain, no spaces. Anything
    // stricter starts rejecting addresses that are actually valid.
    var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    var RULES = [
      {
        name: 'name',
        test: function (v) {
          if (!v) return 'Please enter your name.';
          if (v.length < 2) return 'That name looks a little short.';
        }
      },
      {
        name: 'email',
        test: function (v) {
          if (!v) return 'Please enter your email address.';
          if (!EMAIL_RE.test(v)) return 'That doesn’t look like a valid email address.';
        }
      },
      {
        name: 'message',
        test: function (v) {
          if (!v) return 'Please write a short message.';
          if (v.length < 10) return 'A little more detail would help — at least 10 characters.';
        }
      }
    ];

    // The error <p> is created on demand and then kept (emptied, not removed)
    // so aria-describedby stays pointing at a stable id.
    var errorEl = function (input) {
      var field = input.closest('.field');
      if (!field) return null;
      var el = field.querySelector('.field__error');
      if (!el) {
        el = document.createElement('p');
        el.className = 'field__error';
        el.id = input.id + '-error';
        field.appendChild(el);
      }
      return el;
    };

    var setError = function (input, message) {
      var field = input.closest('.field');
      var el = errorEl(input);
      if (!field || !el) return !message;

      field.classList.toggle('is-invalid', Boolean(message));
      el.textContent = message || '';

      if (message) {
        input.setAttribute('aria-invalid', 'true');
        input.setAttribute('aria-describedby', el.id);
      } else {
        input.removeAttribute('aria-invalid');
        input.removeAttribute('aria-describedby');
      }
      return !message;
    };

    var value = function (input) { return String(input.value || '').trim(); };

    var checkField = function (rule) {
      var input = form.elements[rule.name];
      if (!input) return true;
      return setError(input, rule.test(value(input)));
    };

    // Returns the first invalid input, or null when everything passes.
    var validate = function () {
      var firstBad = null;
      RULES.forEach(function (rule) {
        if (!checkField(rule) && !firstBad) firstBad = form.elements[rule.name];
      });
      return firstBad;
    };

    var clearErrors = function () {
      RULES.forEach(function (rule) {
        var input = form.elements[rule.name];
        if (input) setError(input, null);
      });
    };

    RULES.forEach(function (rule) {
      var input = form.elements[rule.name];
      if (!input) return;

      // Re-check while typing only once the field has already failed. Validating
      // someone's first keystroke is hostile.
      input.addEventListener('input', function () {
        if (input.getAttribute('aria-invalid') === 'true') checkField(rule);
      });

      // On blur, check only if they actually entered something — tabbing through
      // an empty optional-looking field shouldn't produce a red message.
      input.addEventListener('blur', function () {
        if (value(input)) checkField(rule);
      });
    });

    /* ---- success dialog --------------------------------------------- */

    var dialog = $('#sent-dialog');

    if (dialog) {
      var closeBtn = $('.sent__close', dialog);
      if (closeBtn) closeBtn.addEventListener('click', function () { dialog.close(); });

      // Click outside the card closes it. The dialog element fills the viewport,
      // so a click landing on it rather than a child means the backdrop was hit.
      dialog.addEventListener('click', function (e) {
        if (e.target === dialog) dialog.close();
      });
      // Esc and focus restoration are handled natively by <dialog>.
    }

    // Returns false if it couldn't open, so the caller can fall back to the
    // inline status line rather than leaving the visitor with no confirmation.
    var celebrate = function (name) {
      if (!dialog || typeof dialog.showModal !== 'function' || dialog.open) return false;

      var body = $('[data-sent-body]', dialog);
      // First name only, length-capped — this is visitor input going into the UI.
      var first = String(name || '').trim().split(/\s+/)[0].slice(0, 24);

      if (body) {
        body.textContent = first
          ? 'Thanks, ' + first + ' — it just landed in my inbox. I usually reply within a day.'
          : 'It just landed in my inbox. I usually reply within a day.';
      }

      dialog.showModal();
      return true;
    };

    /* ---- submit ----------------------------------------------------- */

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      // Honeypot: only bots fill this in.
      if (form.elements._gotcha && form.elements._gotcha.value) return;

      var firstBad = validate();
      if (firstBad) {
        say('Please correct the highlighted fields.', 'err');
        firstBad.focus();
        return;
      }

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
            // Read the name before reset() wipes the fields.
            var sender = data.get('name');
            form.reset();
            clearErrors();
            // The dialog announces itself, so only fill the aria-live status
            // line when the dialog couldn't open — otherwise it double-announces.
            say(celebrate(sender) ? '' : 'Thanks — your message is on its way. I\'ll reply soon.', 'ok');
          } else {
            return res.json().then(function (json) {
              var errors = (json && json.errors) || [];

              // Formspree reports which field it rejected, so surface it on that
              // field instead of only in the status line at the bottom.
              var attached = 0;
              errors.forEach(function (err) {
                var input = err.field && form.elements[err.field];
                if (input && input.closest('.field')) {
                  setError(input, err.message);
                  attached++;
                }
              });

              if (attached) {
                say('Please correct the highlighted fields.', 'err');
              } else {
                say(errors.length
                  ? errors.map(function (x) { return x.message; }).join(', ')
                  : 'Something went wrong. Please email me directly.', 'err');
              }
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
     Screenshots: show the real image once it loads. If the file isn't
     there yet the whole figure comes out, and a gallery left with
     nothing in it comes out too — an empty frame reads as a broken
     page, so we show no frame at all rather than a stand-in.

     Drop a correctly-named file in and it appears — no markup change
     needed. Expected filenames are listed in README.md.
     ------------------------------------------------------------------ */
  function initShots() {
    var frames = $$('.shot__frame img');
    if (!frames.length) return;

    // Galleries touched by this pass, so we only re-check the ones that
    // could have lost a figure.
    var galleries = [];

    var track = function (fig) {
      var g = fig.closest('.gallery');
      if (g && galleries.indexOf(g) === -1) galleries.push(g);
    };

    var prune = function () {
      galleries.forEach(function (g) {
        if (!g.querySelector('.shot')) g.remove();
      });
    };

    frames.forEach(function (img) {
      var fig = img.closest('.shot');
      if (!fig) return;
      track(fig);

      var reveal = function () { img.hidden = false; };
      var drop = function () { fig.remove(); prune(); };

      if (img.complete) {
        if (img.naturalWidth > 0) reveal(); else drop();
        return;
      }
      img.addEventListener('load', reveal);
      img.addEventListener('error', drop);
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
