# dushyantsingh.thefinlytic.com

Personal portfolio of **Dushyant Singh Inda** — Backend & AI Engineer.

Plain HTML / CSS / JavaScript. **No build step, no dependencies, no npm install.**
What's in this repo is exactly what gets deployed.

> **This repo is public and serves directly to the internet.** Anything committed here is
> downloadable by anyone. Private material — requirements notes, client project documentation,
> resume LaTeX source, raw brand exports — lives outside this repo and is never pushed.

---

## Structure

```
.
├── index.html                  Homepage
├── 404.html                    Not-found page
├── robots.txt
├── sitemap.xml
├── site.webmanifest
├── wrangler.jsonc              Cloudflare Workers static-assets config
├── .assetsignore               Repo files that must not be served publicly
├── _headers                    Security headers + caching
├── tools/serve.py              Local preview server (mirrors production routing)
├── projects/                   One case study per project
│   ├── auditiq.html
│   ├── ai-chat-agent.html
│   ├── ar-plugin.html
│   ├── document-service.html
│   ├── blog-automation.html
│   └── matrimonial-platform.html
└── assets/
    ├── css/style.css           All styling. Design tokens live in :root at the top.
    ├── js/main.js              All behaviour. CONFIG block at the top.
    ├── img/
    │   ├── brand/
    │   │   ├── logo.png                     Transparent DS monogram, 256px (header)
    │   │   ├── logo.webp                    Same, served first via <picture>
    │   │   ├── favicon-16x16.png
    │   │   ├── favicon-32x32.png
    │   │   ├── favicon.ico                  Also copied to the repo root
    │   │   ├── apple-touch-icon.png         iOS, 180px opaque
    │   │   ├── android-chrome-192x192.png   Manifest "any"
    │   │   ├── android-chrome-512x512.png   Manifest "any" + "maskable"
    │   │   └── og-image.jpg                 1200×630 social preview (JPEG: 96 KB
│   │                                      vs 692 KB as PNG — it is a photographic
│   │                                      gradient, so PNG was the wrong format)
    │   ├── profile.png         Portrait — PNG fallback
    │   ├── profile.webp        Portrait — served first (29 KB vs 231 KB)
    │   └── screenshots/<project>/
    └── resume/
        └── Dushyant-Singh-Resume.pdf
```

Master artwork (full-resolution logo and banner exports) is kept privately in the knowledge base
under `Portfolio\Assets\Brand\`. Only optimised, web-ready derivatives are committed here.

**On transparency:** the header logo is transparent so it sits on the page background and can take
a CSS glow. The icons are opaque on purpose — iOS composites transparency to black before applying
its own rounded mask, and Android crops maskable icons to arbitrary launcher shapes, so both need a
plate that reaches every edge. An icon that arrives with transparent corners is a bug, not a style
choice.

`favicon.ico` exists twice — in `assets/img/brand/` alongside the set, and at the repo root, because
browsers and crawlers request `/favicon.ico` directly regardless of `<link>` tags. Keep them in sync.

---

## Preview locally

```powershell
cd E:\Project_Knowledge_Base\portfolio-website
python tools\serve.py
```

Then visit <http://localhost:8080>. This reproduces production routing: `/projects/auditiq`
serves, `/projects/auditiq.html` 308-redirects to it, and a missing page returns `404.html`
with a real 404 status.

**Don't use `npx wrangler dev`.** `assets.directory` is the repo root and Wrangler writes
its scratch state to `.wrangler/` *inside that directory*, so its own file watcher sees the
write, reloads, writes again, and the server reloads forever without ever serving a request.
`.assetsignore` stops those files being published but does not stop the watcher.
`wrangler deploy` is unaffected — this is a dev-mode-only problem.

**Don't use `python -m http.server`** either: it only serves `/projects/auditiq.html` and
404s on the extensionless paths every internal link uses.

---

## Adding screenshots

Drop a PNG at one of the exact paths in the table below. **No HTML edit is needed** — the page
tries to load every image on each visit; the ones that load are shown, the ones that 404 have their
whole frame taken out of the DOM by `initShots()`. A gallery left with nothing in it removes
itself, so a case study with no screenshots yet simply has no gallery rather than a row of empty
boxes. Add the file, refresh, it appears.

The markup for all 26 frames is already in the pages — it is only ever hidden at runtime, never
deleted from the source. Nothing needs re-adding when the files arrive.

| Project | Expected files |
|---|---|
| `screenshots/auditiq/` | `01-platform-admin-dashboard.png`, `02-audit-template-builder.png`, `03-corrective-actions.png`, `04-temperature-monitoring.png` |
| `screenshots/ai-chat-agent/` | `01-chat-widget.png`, `02-admin-dashboard.png`, `03-unanswered-questions.png`, `04-live-chat-handoff.png` |
| `screenshots/restaurant-ordering/` | `01-qr-ordering.png`, `02-menu-customisation.png`, `03-cart-checkout.png`, `04-order-tracking.png` |
| `screenshots/ar-plugin/` | `01-ar-viewer.png`, `02-client-dashboard.png`, `03-product-management.png`, `04-analytics.png` |
| `screenshots/document-service/` | `01-api-reference.png`, `02-upload-response.png` |
| `screenshots/blog-automation/` | `01-blog-generation.png`, `02-live-progress-sse.png`, `03-admin-panel.png`, `04-gamification.png` |
| `screenshots/matrimonial-platform/` | `01-profile-form.png`, `02-kyc-verification.png`, `03-recommendations.png`, `04-admin-dashboard.png` |

Frames are **16:10**, so screenshots near that ratio crop best (1600×1000 is ideal).
**Blur or redact all client data, names, logos and PII before saving.** These go on a public site.

Filenames must match exactly. A file with any other name sits in the folder doing nothing — the
page never looks for it, and `git add .` still publishes it. If you want a different name, change
the matching `<img src>` in the case study page too.

With JavaScript off the galleries are hidden entirely (`html:not(.js) .gallery`), since the reveal
depends on the load event. The surrounding copy carries the same points, so nothing is lost.

---

## Configuration

### Contact form

Wired to Formspree. The endpoint hashid is public by design — it only accepts submissions, it
can't read them.

**The endpoint appears in two places and they must stay in sync:**

| Location | Used when |
|---|---|
| `CONFIG.formEndpoint` in `assets/js/main.js` | normal AJAX submit |
| `action="…"` on the `<form>` in `index.html` | JavaScript unavailable |

**Never commit the Formspree deploy key or project ID.** Those belong to the CLI deploy flow and
are credentials; `.gitignore` blocks `formspree.json` and `.env*` for this reason.

If `CONFIG.formEndpoint` is ever blanked out, the AJAX path degrades to a pre-filled email draft
rather than silently failing.

#### Validation

`initForm()` validates name, email and message before posting, shows a message under the offending
field, sets `aria-invalid` / `aria-describedby`, and focuses the first bad field. Fields re-check
on input once they've already failed, and on blur once they contain something — never on a first
keystroke.

**`novalidate` is set from JavaScript (`form.noValidate = true`), never in the markup.** This is
load-bearing: the attribute in the HTML disables the browser's own `required` and `type=email`
enforcement unconditionally, so with JS blocked or broken the form would accept anything. Setting
it from JS means the native path stays intact as the fallback. This was a live bug — the form
shipped with `novalidate` in the markup and no JS validation at all, so `required` did nothing.

#### Success dialog

On a successful send, `celebrate()` opens `#sent-dialog` — a native `<dialog>`, chosen because
`showModal()` provides focus trapping, Esc-to-close, background inerting and `::backdrop` with no
JavaScript of our own. It greets the visitor by first name (input-derived, so it is inserted with
`textContent` and capped at 24 characters).

To preview it without actually sending mail, open the console on the homepage and run:

```js
document.getElementById('sent-dialog').showModal()
```

Every animation is scoped to `.sent[open]` so it replays on each open rather than running once at
page load, and the whole sequence is disabled under `prefers-reduced-motion`. If `showModal` is
unavailable the form falls back to the inline `aria-live` status line, which is otherwise left
empty on success so the dialog doesn't get announced twice.

### Analytics

GA4 `G-HTRTV22B9G` is hardcoded in the `<head>` of every page. Changing it means a find-and-replace
across all 8 HTML files.

### Colours, spacing, motion

All design tokens are CSS custom properties in `:root` at the top of `assets/css/style.css`.
Change a value there and it propagates everywhere.

---

## Deploying

Hosted on **Cloudflare Workers static assets**, not Cloudflare Pages. Cloudflare has
demoted Pages to a legacy path in the dashboard and steers new projects into the Worker
flow, so that is what this repo is configured for. There is still no build step — the
deploy just uploads the files.

Deployment is automatic: **push to `main` and Cloudflare rebuilds.**

```bash
git add .
git commit -m "…"
git push
```

The build runs `npx wrangler deploy`, which reads `wrangler.jsonc`. A healthy build log
ends with `Success! Uploaded N files` and `Success: Deploy command completed`.

### How it was set up (one time)

1. Cloudflare dashboard → **Compute (Workers & Pages)** → **Create application** →
   **Continue with GitHub** → select `DushyantSinghInda/portfolio-website`.
2. Project name `portfolio-website` · Build command **empty** · Deploy command
   `npx wrangler deploy` · **"Builds for non-production branches" unchecked**.
3. **Settings → Domains & Routes → Add → Custom domain** →
   `dushyantsingh.thefinlytic.com`. DNS is already on Cloudflare, so the CNAME and
   certificate are created automatically.

### Things in `wrangler.jsonc` that matter

- `html_handling: "auto-trailing-slash"` serves `projects/auditiq.html` at
  `/projects/auditiq` and 308-redirects the `.html` form. Internal links, `sitemap.xml`
  and every `rel=canonical` all use the extensionless form, so there is one canonical
  URL per page and no redirect hop on internal navigation.
- `not_found_handling: "404-page"` makes `404.html` return a real HTTP 404. Without it a
  missing page returns 200, which is a soft 404 and stalls Google indexing.
- `workers_dev: false` suppresses the `*.workers.dev` URL. That URL would otherwise be a
  fully crawlable duplicate of the site competing with the custom domain in search.
- **"Builds for non-production branches" must stay unchecked** in the dashboard, for the
  same reason — it publishes a crawlable copy per branch.

`.assetsignore` keeps `README.md`, `wrangler.jsonc` and Wrangler's own `.wrangler/`
scratch directory out of the published site. Without the last one, Wrangler uploads its
`no-op-worker.js` stub as a public asset.

### Post-deploy checklist

- [ ] `curl -sI https://dushyantsingh.thefinlytic.com/definitely-not-a-page` returns **404**,
      not 200 — a soft 404 is the one server-side mistake that reliably breaks indexing
- [ ] `curl -sI …/projects/auditiq` returns 200 and `…/projects/auditiq.html` returns 308
- [ ] `curl -s …/ | grep rocket-loader` returns nothing (Rocket Loader must stay off —
      it defers scripts in a way that breaks the `html.js` guard)
- [ ] Send a test message through the contact form
- [ ] Confirm GA4 registers a pageview (Realtime report)
- [ ] Paste the URL into LinkedIn Post Inspector / WhatsApp to check the OG preview renders
- [ ] Submit `sitemap.xml` to Google Search Console, then Request Indexing on all 7 URLs

---

## SEO conventions

Worth knowing before editing any `<head>`:

- **One canonical form per page, everywhere.** `sitemap.xml`, every `rel=canonical`, every
  `og:url` and every internal link use the extensionless absolute form
  (`/projects/auditiq`). Never reintroduce a `.html` link — it costs a redirect hop on
  every navigation and splits the URL signal.
- **`sitemap.xml` carries `<lastmod>` only.** Google ignores `<changefreq>` and
  `<priority>` outright. Update `<lastmod>` when a page changes materially and *not*
  otherwise — a date that always says "today" gets discounted.
- **Every indexable page carries** `robots` (with `max-image-preview:large`),
  `description`, `canonical`, the `og:` set including `og:url`, `twitter:card`, and
  JSON-LD. `404.html` is the exception and is deliberately `noindex`.
- **Structured data**: the homepage has a `@graph` of `Person` + `WebSite` + `ProfilePage`
  with `@id` cross-references. Each case study has `BreadcrumbList` + `TechArticle`
  pointing back at `#website`. Breadcrumbs are the piece that renders visibly in Google
  results, so keep the three levels intact. Validate changes at
  <https://search.google.com/test/rich-results>.
  - **`ProfilePage` must use `mainEntity`, not `about`,** to point at `#person`. Both are
    valid schema.org, but `mainEntity` is the one Google requires — using `about` makes the
    Rich Results Test report *Missing field "mainEntity"* as a critical issue. It shipped
    that way on 2026-08-02 and was caught in Search Console.
- **The CSP in `_headers` gates analytics.** GA4 routes some users through regional
  endpoints (`region1.google-analytics.com` and friends), so `connect-src` uses
  `https://*.google-analytics.com`. Narrowing it back to the bare hostname silently drops
  pageviews for those visitors.

---

## Accessibility & performance notes

- Semantic landmarks, skip link, visible focus rings, `aria-live` on the copy and form status
- Full `prefers-reduced-motion` support — all animation and scroll-reveal disabled
- No JS framework, no external JS beyond GA4; fonts are the only third-party render dependency
- Images lazy-loaded below the fold; portrait uses `fetchpriority="high"`
- Degrades cleanly with JavaScript disabled: an inline `html.js` guard means all content renders
  fully; only click-to-copy, the AJAX form and scroll-reveal animation are lost
