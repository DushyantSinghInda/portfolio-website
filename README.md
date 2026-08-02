# dushyantsingh.thefinlytic.com

Personal portfolio of **Dushyant Singh** — Backend & AI Engineer.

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
├── _headers                    Cloudflare Pages: security headers + caching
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
    │   │   └── og-image.png                 1200×630 social preview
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

Open `index.html` directly in a browser, or serve it (better — matches production paths):

```powershell
cd E:\Project_Knowledge_Base\protfolio-website
python -m http.server 8080
```

Then visit <http://localhost:8080>.

---

## Adding screenshots

Drop a PNG at the exact path shown in the grey placeholder box on each case study page.
**No HTML edit is needed** — the page tries to load the image on every visit and only falls back
to the placeholder if it's missing. Add the file, refresh, it appears.

| Project | Expected files |
|---|---|
| `screenshots/auditiq/` | `01-platform-admin-dashboard.png`, `02-audit-template-builder.png`, `03-corrective-actions.png`, `04-temperature-monitoring.png` |
| `screenshots/ai-chat-agent/` | `01-chat-widget.png`, `02-admin-dashboard.png`, `03-unanswered-questions.png`, `04-live-chat-handoff.png` |
| `screenshots/ar-plugin/` | `01-ar-viewer.png`, `02-client-dashboard.png`, `03-product-management.png`, `04-analytics.png` |
| `screenshots/document-service/` | `01-api-reference.png`, `02-upload-response.png` |
| `screenshots/blog-automation/` | `01-blog-generation.png`, `02-live-progress-sse.png`, `03-admin-panel.png`, `04-gamification.png` |
| `screenshots/matrimonial-platform/` | `01-profile-form.png`, `02-kyc-verification.png`, `03-recommendations.png`, `04-admin-dashboard.png` |

Frames are **16:10**, so screenshots near that ratio crop best (1600×1000 is ideal).
**Blur or redact all client data, names, logos and PII before saving.** These go on a public site.

Different filenames are fine — just update the matching `<img src>` and the `<small>` hint in the
case study page.

---

## Configuration

### Contact form (`assets/js/main.js`, `CONFIG.formEndpoint`)

Wired to Formspree and tested working. The endpoint hashid is public by design — it only accepts
submissions, it can't read them.

**Never commit the Formspree deploy key or project ID.** Those belong to the CLI deploy flow and
are credentials; `.gitignore` blocks `formspree.json` and `.env*` for this reason.

If the endpoint is ever blanked out, the form degrades gracefully to a pre-filled email draft
rather than silently failing.

### Analytics

GA4 `G-HTRTV22B9G` is hardcoded in the `<head>` of every page. Changing it means a find-and-replace
across all 8 HTML files.

### Colours, spacing, motion

All design tokens are CSS custom properties in `:root` at the top of `assets/css/style.css`.
Change a value there and it propagates everywhere.

---

## Deploying to Cloudflare Pages

```bash
git add .
git commit -m "Portfolio site v1"
git push -u origin main
```

Then:

1. Cloudflare dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Select `DushyantSinghInda/protfolio-website`.
3. Build settings:
   - Framework preset: **None**
   - Build command: *(leave empty)*
   - Build output directory: `/`
4. Deploy.
5. **Custom domains** → add `dushyantsingh.thefinlytic.com`. Since DNS is already on Cloudflare,
   the CNAME is created automatically and SSL is issued within a minute or two.

Every subsequent `git push` to `main` redeploys automatically.

Cloudflare Pages serves `projects/auditiq.html` at `/projects/auditiq` automatically, which is why
`sitemap.xml` uses extensionless URLs while the internal links keep `.html` (so local preview works).

### Post-deploy checklist

- [ ] Send a test message through the contact form
- [ ] Confirm GA4 registers a pageview (Realtime report)
- [ ] Paste the URL into LinkedIn/WhatsApp to check the OG preview renders
- [ ] Submit `sitemap.xml` to Google Search Console

---

## Accessibility & performance notes

- Semantic landmarks, skip link, visible focus rings, `aria-live` on the copy and form status
- Full `prefers-reduced-motion` support — all animation and scroll-reveal disabled
- No JS framework, no external JS beyond GA4; fonts are the only third-party render dependency
- Images lazy-loaded below the fold; portrait uses `fetchpriority="high"`
- Degrades cleanly with JavaScript disabled: an inline `html.js` guard means all content renders
  fully; only click-to-copy, the AJAX form and scroll-reveal animation are lost
