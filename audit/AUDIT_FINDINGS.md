# RBA Business Services — Technical Audit Findings (Step 2)

**Scope:** All six chapters — Home, Our DNA, Your Journey, The Hub, Join Our Network, Let's Talk.
**Constraint honored throughout:** no layout, structure, section order, or visible copy was altered to produce these findings — they are read-only observations.

## Step 1 — Inventory & Stack (recap)

- **Format received:** six self-contained "standalone" HTML exports (one per chapter), not a zip. Each bundles its manifest (images/fonts/JS as base64), template (the actual markup), and a small bootstrap runtime into one file.
- **Stack:** React 18.3.1 (UMD production build, vendored — not CDN-loaded) + a proprietary lightweight templating/runtime layer (`dc-runtime`, built from TypeScript via `bun`). No CSS framework — **styling is 100% inline `style=""` attributes**, with one exception: a single `<style>` block per page for `@font-face` declarations.
- **Fonts:** Bricolage Grotesque, Hanken Grotesk, Playfair Display — all self-hosted as woff2, all three genuinely used on every page, `font-display: swap` already applied (avoids FOIT — good default).
- **Images:** 41 unique raster assets (PNG/JPEG/AVIF), duplicated per-page export (125 asset files across the 6 bundles pre-dedup).
- **No build tooling, package.json, or source repo included** — these are compiled/exported artifacts, not editable project source.
- I extracted all six into real static files + a real `assets/` folder (`audit/extracted/`) and served the original bundles locally to run Lighthouse, axe-derived checks, and Playwright responsive tests against actual rendered DOM.

---

## A. Security

| Finding | Severity | Detail |
|---|---|---|
| **Both forms are non-functional data sinks** | High (functional/business-critical, flagged under security because it affects data handling) | "Let's Talk" and "Join Our Network" forms have `onsubmit="event.preventDefault()"`, no `action`, no `method`, and **no `name` attributes on any field**. Nothing is sent anywhere — submissions are silently discarded. There is currently no backend endpoint, so there's nothing to CSRF-protect yet; CSRF protection (token, SameSite cookies) must be designed in when a real endpoint is wired up. |
| **No client-side validation** | Medium | No `required`, `pattern`, `maxlength`, or inline error states on any field in either form. |
| **No hardcoded secrets/API keys** | Pass | Scanned all decoded JS and HTML for key/token/credential patterns — clean. Only match was React's own internal `__SECRET_INTERNALS_DO_NOT_USE...` symbol, which is a public React API name, not a secret. |
| **No third-party CDN script dependency** | Pass | React/ReactDOM are vendored inline, not fetched from unpkg/CDN at runtime, so there's no SRI gap to close there. |
| **External links use `rel="noopener"`** | Pass | All 5 `target="_blank"` citation links (Your Journey page) already carry `rel="noopener"` — no reverse-tabnabbing exposure. |
| **CSP / X-Frame-Options / HSTS** | Not set | No security headers or CSP meta tag present. These are hosting-layer response headers — logging as a **Requires Approval / hosting-config recommendation** for Lovable rather than injecting a meta CSP, since the page relies on inline styles/handlers and blob: URLs, and a misconfigured client-side CSP could silently break rendering. |
| **No exposed endpoints** | Pass | No embedded backend URLs, tokens, or third-party integration keys found anywhere in markup or JS. |

## B. Performance & Stress Resilience

| Finding | Severity | Detail |
|---|---|---|
| **Massively oversized images** | High | The logo alone is an 800×800 uncompressed PNG (~876 KB) displayed at 160×160 (footer: 44×44) — repeated identically across all 6 page bundles. Several photographic images are stored as PNG instead of JPEG/WebP (e.g., a 1024×683 photo at 812 KB, a 1200×628 OG-sized image at 982 KB). Total unique image payload ≈ 9.9 MB. Verified fixable in-sandbox: resizing+recompressing the logo alone with `sharp` brought it from 876 KB → 33 KB with no visible quality loss. |
| **Missing `width`/`height` on most `<img>`** | Medium (CLS risk) | 34–46 images per page lack explicit `width`/`height`, so the browser can't reserve layout space before the image loads → real layout-shift risk on slower connections (Core Web Vitals: CLS). |
| **`image-size-responsive` failures** | Medium | Lighthouse flagged Your Journey, The Hub, and Let's Talk for serving images at resolutions lower than their CSS display size (upscaling artifacts) — a symptom of the same unoptimized-asset problem. |
| **Lighthouse scores (standalone bundle, as delivered)** | — | Perf 13–42% / A11y 86–91% / Best Practices 92–96% / SEO 100% across the six pages. **Caveat:** the single-file bundler format itself (everything base64-inlined into one HTML document) is inherently much slower than a real multi-file static deploy, so the Performance number is partly an artifact of the export format, not solely the design. The image bloat and missing width/height are real regardless of packaging. |
| **Font-loading strategy** | Pass | `font-display: swap` is already used throughout — correct FOUT (not FOIT) behavior, no fix needed. |
| **Unnecessary preconnects** | Low | Every page preconnects to `fonts.googleapis.com` / `fonts.gstatic.com`, but fonts are actually self-hosted (no Google Fonts CDN request ever happens) — dead preconnect hints, safe to remove. |
| **Console errors** | Low | `errors-in-console` audit flagged a 404 for `/favicon.ico` on every page — no favicon is defined. |
| **No caching/compression config visible** | Info | Expected — these are static exports with no server config included. Flagging as a **Requires Approval / hosting recommendation** for Lovable (cache-control headers, gzip/brotli, CDN) rather than something fixable in the HTML itself. |

## C. SEO Technical Layer

| Finding | Severity | Detail |
|---|---|---|
| **Missing `lang` attribute on `<html>`** | Medium | `<html>` has no `lang="en"` on **any of the 6 pages** — fails WCAG 3.1.1 and hurts SEO locale signals. Same fix applies uniformly. |
| **Canonical tag missing on 5 of 6 pages** | Medium | Only Home has `<link rel="canonical">`. Our DNA, Your Journey, The Hub, Join Our Network, Let's Talk have none. |
| **No `og:image` / `twitter:image` anywhere** | Medium | og:title/og:description/twitter:card are present, but no image is set on any page — social shares will render without a preview image. Fixable using existing brand imagery already bundled (no new asset needed). |
| **Structured data (schema.org) only on Home** | Medium | Home has a solid `ProfessionalService`/`PostalAddress` JSON-LD block. The other 5 pages have **zero** structured data, and there is no `BreadcrumbList` anywhere. |
| **Unique titles/descriptions per page** | Pass | All 6 pages have distinct `<title>` and meta description — good baseline. Two are slightly outside best-practice length (Home title 65 chars vs. ~60 ideal; Join Our Network description 165 chars vs. ~160 ideal) — logging as **Requires Approval** since shortening the wording is a copy change, not touching without sign-off. |
| **Single H1 per page** | Pass | Confirmed exactly one `<h1>` on every page. |
| **Heading hierarchy skip on The Hub** | Medium | The Hub jumps `h1 → h3` twice: the "Section 1 — The Essentials" and "Section 2 — Frequently Asked Questions" eyebrow labels are styled `<span>` elements, not headings, so the resource-card `<h3>`s that follow have no `<h2>` parent. Fix: promote those two spans to `<h2>` with identical inline styling (no visible change). |
| **robots.txt / sitemap.xml** | Missing | Neither exists yet — required Step 4 deliverables, will be generated. |
| **Internal linking** | Pass | All 6 chapters cross-link consistently via header nav + footer nav; footer nav is identical across every page. |

## D. Responsiveness & Accessibility

Tested at 375px (mobile), 768px (tablet), and 1440px (desktop) via Playwright against live-rendered DOM for all 6 pages.

| Finding | Severity | Detail |
|---|---|---|
| **No horizontal scroll at any breakpoint, any page** | Pass | Confirmed `scrollWidth === clientWidth` at all 18 page×breakpoint combinations. |
| **Primary nav links under touch-target minimum** | Medium | Every nav link (Home, Our DNA, Your Journey, The Hub, Join Our Network) measures **21px tall** at every breakpoint on every page — well under the 44×44px (WCAG 2.5.5 / mobile platform) guideline. Consistent, structural, fixable via padding only. |
| **Color contrast failures — same 2–3 shared components on every page** | Medium | axe/Lighthouse flagged `color-contrast` on all 6 pages, but they trace back to a small set of shared, reused styles: header gold tagline `#C9A227` on white (2.42:1, needs 4.5:1), footer legal line `#6B819E` on navy `#0F1D30` (4.25:1), and a muted grey `#8093AC` used for italic captions / form helper text on white (3.14:1). Because header/footer are identical across pages, each needs only **one** color fix that then applies everywhere. Computed AA-passing replacements (same hue family, darkened/lightened only): `#C9A227→#8D721B`, `#6B819E→#7287A3`, `#8093AC→#67768B` (all ≥4.6:1). |
| **`<select>` fields missing accessible name** | Medium | On Join Our Network and Let's Talk, the `<sc-raw-select>` dropdowns (What best describes you / What stage are you at / Preferred contact method) have a visible `<label>` above them but no `for`/`id` or `aria-label` association — screen readers announce them as unlabeled. |
| **`heading-order` failure on The Hub** | Medium | Same root cause as the SEO finding above. |
| **No skip-to-content link** | Medium | None of the 6 pages offers a "Skip to main content" link — keyboard users must tab through the full header/nav on every page load. Addable as a visually-hidden-until-focused link with no layout impact. |
| **Focus states on form fields** | Low | Join Our Network and Let's Talk both set `outline:none` on `input:focus/textarea:focus(/select:focus)`, substituting a border-color change (`#3E71B3`) — a real but thin focus indicator. Recommend strengthening with an additional focus ring (box-shadow) for clearer visibility, not removing the existing behavior. |
| **Decorative logo-marquee duplicate row** | Pass (verified, not a bug) | The "Trusted By" logo strip has a second, `aria-hidden="true"` + `alt=""` copy of the same logos used to create a seamless infinite-scroll loop. This is the **correct** pattern (avoids double-announcing the same content to screen readers) — confirmed intentional, no fix needed. |
| **Alt text coverage** | Pass | 0 images missing `alt` across all 6 pages; alt text sampled is genuinely descriptive, not filler. |
| **Viewport meta tag** | Pass | `width=device-width, initial-scale=1` present and correct on every page. |

## E. Alignment & Layout Precision

| Finding | Severity | Detail |
|---|---|---|
| **Container max-width** | Pass — intentional, confirmed | Every page's primary section wrapper uses `max-width:1220px; margin:0 auto` consistently. Narrower widths seen elsewhere (900px, 760px, 1100px, 380px, 520px) are deliberate inner-content constraints for specific components (text columns, cards, forms) — not drift, confirmed intentional. |
| **Side padding** | Pass — intentional, confirmed | The 1220px containers consistently use `24px` horizontal padding across every page (header: `14px 24px`; hero/section bands: `clamp(56px,8vw,104px) 24px`). Identical pattern on all 6 chapters. |
| **Repeated components (nav items, footer, cards)** | Pass, with one caveat noted above | Header and footer markup is byte-identical in structure across all 6 pages (same padding, same gap values) — good design-system discipline. The only deviation found is the touch-target height issue already logged under Accessibility (same fix serves both). |
| **Computed style spot-checks** | Pass | No divergent left/top offsets or mismatched gaps found in the containers inspected; nothing flagged beyond the items above. |

---

## Summary counts

- **Confirmed technical fixes to apply (Step 3):** ~14 distinct issues, most of which are single shared-component fixes that cascade correctly across all 6 pages (header/footer colors, `lang` attribute, canonical tags, heading semantics, select labels, skip link, touch targets, image dimensions/compression, dead preconnects, favicon, schema markup, robots.txt/sitemap.xml).
- **Requires Approval (not touched without sign-off):** CSP/security-header configuration (hosting-layer, Lovable-side), caching/compression hosting config, meta title/description length trims (2 pages), and standing up real form-submission handling + CSRF strategy (currently forms don't submit anywhere at all — wiring a real endpoint is a functional decision beyond "fix the markup").

Ready to proceed to Step 3 (apply the confirmed fixes) on your go-ahead.
