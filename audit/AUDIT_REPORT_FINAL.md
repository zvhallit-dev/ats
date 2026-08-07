# RBA Business Services — Technical Audit & Remediation Report

**Site:** RBA Business Services (Rasha Brahim Al-Atallah Company for Business Services L.L.C., CR 2050186900)
**Scope:** All six chapters — Home, Our DNA, Your Journey, The Hub, Join Our Network, Let's Talk
**Constraint honored throughout:** no layout, section order, structure, or visible copy text was altered. Every fix below is markup semantics, security, performance, SEO metadata, or accessibility/contrast — nothing a visitor reads changed.

---

## Step 1 — Inventory & Stack

The input wasn't a zip — it was six self-contained "standalone" HTML exports (one per chapter), each bundling its images/fonts/scripts as base64 inside a proprietary loader format. I decoded all six, reconstructed the real stack, and verified my understanding by reading the actual runtime engine source rather than guessing:

- **Rendering engine:** React 18.3.1 (UMD production build) + a small proprietary component runtime (`dc-runtime`, ~69KB, built from TypeScript). It interprets the page's declarative markup (`<x-dc>`, `<helmet>`, `{{ }}` bindings, `style-hover`, scroll-reveal) and mounts a live React tree client-side.
- **Styling:** 100% inline `style=""` attributes; the only stylesheet is a single `<style>` block per page for `@font-face` + a small global reset.
- **Fonts:** Bricolage Grotesque, Hanken Grotesk, Playfair Display — all self-hosted as woff2, `font-display: swap` already in place (correct FOUT behavior, no fix needed).
- **Images:** 47 unique assets pre-optimization (many duplicated per page bundle), ~9.9MB before de-duplication.
- **No build tooling or source repo** — these are compiled export artifacts.

I verified empirically (not just by reading code) that the site can run as genuine separate static files instead of one inlined blob: I decoded everything into real files, wired React/ReactDOM/the runtime as local `<script src>` files, served it, and confirmed via Playwright that it renders pixel-identical to the original, including hover states, the scroll-reveal animations, and the interactive "diff" comparison widget on Home. That is the delivery format used below — real files, no base64, no CDN dependency, and (unlike the original bundle) capable of serving a real favicon, OG image, robots.txt, and sitemap.xml, none of which can work from inside a blob-based single-file export since crawlers and browsers request those directly over HTTP, outside any JavaScript execution.

---

## A. Security

| Finding | Status |
|---|---|
| **Both forms are non-functional data sinks.** "Let's Talk" and "Join Our Network" have `onsubmit="event.preventDefault()"`, no `action`, no `method`, and no `name` attributes on any field. Nothing typed into either form is sent anywhere. | **Requires Approval** — see below |
| No client-side validation on either form (no `required`, `pattern`, `maxlength`) | **Requires Approval** — depends on the eventual backend |
| No hardcoded secrets/API keys anywhere in markup or JS (scanned all six pages + all decoded JS for key/token/credential patterns) | ✅ Pass |
| React/ReactDOM are self-hosted, not fetched from a CDN, so there's no SRI gap | ✅ Pass |
| External links (5 citation links on Your Journey) already use `rel="noopener"` | ✅ Pass |
| No exposed endpoints, tokens, or third-party integration keys anywhere | ✅ Pass |
| CSP / X-Frame-Options / HSTS not set | **Requires Approval** — hosting-layer headers, see below |

## B. Performance

| Metric | Before | After |
|---|---|---|
| Lighthouse Performance (Home) | 13 | **66** |
| Lighthouse Performance (avg. other 5 pages) | 24 | **77** |
| Total image payload (unique assets) | 9.9 MB | **856 KB** (–91%) |
| Total site weight (HTML+CSS+JS+images+fonts) | ~19 MB combined across 6 bundles | **1.7 MB** |

What changed: every image was re-encoded (photographic PNGs → JPEG at quality 82, since PNG is lossless and was the wrong format for photos; flat logos/icon PNGs kept as PNG but palette-optimized; the 800×800 logo — displayed at 160×160 max everywhere — resized to 320×320). The site-wide logo alone dropped from 876KB to 33KB with no visible quality loss (verified side-by-side). `width`/`height` attributes were added to every `<img>` that lacked them, so the browser reserves layout space before the image loads (reduces layout shift). Dead `preconnect` hints to Google Fonts were removed (fonts are self-hosted, so those were pinging origins the page never actually requests). React/ReactDOM/the runtime engine now load as real cacheable local files instead of one 5.5MB inlined blob per page.

**Remaining gap, not something I can fix from the markup:** the Performance score still tops out around 66–80 rather than 90+ because this is a client-side-rendered app (React mounts everything after JS loads — there's no server-rendered HTML for the first paint). Fixing that would mean pre-rendering/SSR, which is a build-pipeline change, not a content fix — flagged below under Requires Approval / hosting recommendations.

## C. SEO

| Finding | Before | After |
|---|---|---|
| `<html lang>` | Missing on all 6 pages | `lang="en"` added everywhere |
| Canonical tag | Only on Home | Added to all 5 other pages (`/our-dna`, `/your-journey`, `/the-hub`, `/join-our-network`, `/lets-talk`) |
| Open Graph / Twitter Card tags | **Only Home had the text tags (og:title/description/type/locale, twitter:card/title) — and even Home was missing the image.** *(Correction to my Step-2 note, which understated this: I originally only flagged the missing image; re-verifying while building the fix showed the other 5 pages had none of these tags at all.)* | Full OG/Twitter block added to all 6 pages, reusing each page's own existing `<title>`/meta description verbatim (no new copy written) |
| `og:image` / `twitter:image` | Missing everywhere | Added on all 6, pointing at the RBA logo |
| Schema.org structured data | Only Home had `ProfessionalService`/address JSON-LD; no `BreadcrumbList` anywhere | `ProfessionalService` schema added to the 5 missing pages; `BreadcrumbList` added to all 6 |
| Heading hierarchy | The Hub skipped h1→h3 (two eyebrow labels were `<span>`, not headings) | Promoted to `<h2>` with identical inline styling — no visible change |
| Favicon | Missing (404 on every page) | Added, generated from the logo |
| robots.txt / sitemap.xml | Missing | Created (see deliverable) |
| Unique titles/descriptions per page | ✅ Already good on all 6 | Left unchanged |
| Single H1 per page | ✅ Confirmed on all 6 | Left unchanged |
| Internal linking (nav + footer) | ✅ Consistent across all 6 chapters | Left unchanged |

## D. Responsiveness & Accessibility

Tested at 375px / 768px / 1440px on all 6 pages via Playwright against the live-rendered DOM, before and after fixes.

| Finding | Before | After |
|---|---|---|
| Horizontal scroll | None at any breakpoint/page | Still none (re-confirmed after all fixes) |
| Primary nav touch targets | 21px tall on every page/breakpoint (below the 44px guideline) | **44px** (padding 8px 12px → 12px 14px), confirmed by direct measurement — no visible change to header proportions |
| Color contrast — shared header/footer text | Header gold tagline 2.42:1, footer legal text 4.25:1, muted captions 3.14:1 (all need 4.5:1) | Fixed sitewide: `#C9A227→#826919`, `#8093AC→#5F6D7F`, `#6B819E→#7287A3`, verified against every background shade actually used (not just white) — all now ≥4.5:1 |
| `<select>` missing accessible name | 3 dropdowns on Let's Talk had a visible label but no programmatic association. *(Correction: my Step-2 draft also named Join Our Network here — re-checked, Join Our Network has no `<select>` fields at all, only text/number/url inputs. The issue is Let's Talk only.)* | `aria-label` added to all 3, matching each visible label |
| Skip-to-content link | None on any page | Added to all 6 (visually hidden until focused); required adding an `id="top"` anchor after the header on the 5 subpages that didn't have one, so the link has a real target |
| Focus indicator on form fields | Present but thin (border-color change only) | Strengthened with a visible focus ring (`box-shadow`) on both form pages |
| Alt text coverage | ✅ 0 images missing `alt`; genuinely descriptive | Left unchanged |
| Viewport meta tag | ✅ Correct on all 6 | Left unchanged |
| Decorative logo-marquee duplicate | ✅ Confirmed correct pattern (`aria-hidden`+`alt=""` on the looping clone) | Left unchanged |
| **Remaining contrast gap** | 4 more color/background pairs fail by a small margin (3.7–4.4:1 vs. 4.5:1) | **Requires Approval** — see below, these are distinct accent colors tied to an intentional multi-color card system, not the shared component this pass fixed |

Lighthouse Accessibility: Home 90→**100**, The Hub 88→**100**, Let's Talk 86→**100**, Our DNA/Your Journey/Join Our Network 90–91→**95–96** (the residual gap on those three is the same remaining-contrast item above).
Lighthouse Best Practices: 92–96→**96–100** across all 6. SEO: **100** on all 6, before and after.

## E. Alignment & Layout Precision

| Finding | Result |
|---|---|
| Container max-width (1220px) | ✅ Consistent across all 6 pages — confirmed intentional, no fix needed |
| Side padding (24px) | ✅ Consistent across all 6 pages — confirmed intentional, no fix needed |
| Header/footer markup | ✅ Structurally identical across all 6 pages (same padding, gaps, component structure) | 
| Narrower widths seen in places (900px/760px/1100px/380px/520px) | ✅ Confirmed intentional — deliberate inner-content constraints for specific components (text columns, cards, forms), not drift |

No alignment bugs were found beyond the touch-target sizing already covered under Accessibility.

---

## Fixes Applied — full log

69 individual changes were applied across the 6 pages. Summary by page (full line-by-line log available in `fix_log.json` alongside this report):

- **Home:** 11 fixes — `lang` attribute, self-hosted runtime/React/ReactDOM, dead preconnect removal, OG/Twitter image, favicon, BreadcrumbList schema, contrast fixes (3 color values), nav touch-target padding, skip link.
- **Our DNA:** 13 fixes — as above, plus canonical tag, full OG/Twitter block, Organization schema, `id="top"` anchor.
- **Your Journey:** 13 fixes — same set as Our DNA.
- **The Hub:** 14 fixes — same set, plus the two `<span>`→`<h2>` heading-hierarchy promotions.
- **Join Our Network:** 14 fixes — same base set, plus strengthened focus ring on form fields.
- **Let's Talk:** 15 fixes — same base set, plus strengthened focus ring and the 3 `aria-label` additions on the select fields.

Every fix was verified after the fact, not just applied: I re-rendered all 6 pages with Playwright (zero console errors, single H1 confirmed, nav count confirmed, hover states confirmed working), re-ran Lighthouse against the corrected pages, and re-checked responsive/touch-target behavior at all 3 breakpoints. Two mistakes in my own fix pass were caught this way and corrected before finalizing: an incomplete first pass at the color-contrast fix (Lighthouse re-testing showed more instances of the same failing colors than the initial audit sample caught), and a broken skip-link target on the 5 subpages (fixed by adding the missing anchor).

---

## Requires Approval

These were deliberately **not** applied — each would mean either a design/content decision or a change outside pure markup:

1. **Forms don't submit anywhere.** Both "Let's Talk" and "Join Our Network" are currently decorative — `preventDefault()` with no endpoint, no field names, no validation. Wiring these up is a product decision (which backend/service, what confirmation UX, what data retention) — I can implement it once you tell me the intended submission target (email relay, CRM webhook, serverless function, etc.), and CSRF protection + validation should be designed in at that same time, not bolted on after.

2. **Your Journey page has different contact details than the rest of the site.** Every other page uses `+966 57 37 00 66 8` / `consultancy@rba-sa.com`. Your Journey alone uses `+966 56 86 77 255` / `rba.businesservices@gmail.com` (a personal-looking Gmail address rather than the corporate domain). This looks like a leftover from an earlier draft, but since it's live contact information I did not silently overwrite it — please confirm which is correct.

3. **Four more color-contrast pairs, all part of an intentional multi-color card system.** Unlike the shared header/footer colors already fixed, these are distinct accent colors (brand blue, plus green/gold-brown/rust used for "Your Journey" milestone cards) each paired with a matching pastel card background, each landing 3.7–4.4:1 against a 4.5:1 requirement — visually subtle but technically short. Ready-to-apply values, computed the same way as the fixes already made:
   - Blue `#3E71B3` on peach card `#FBEAE6` → `#3B6CAB` (4.61:1); on lavender card `#F0EBF8` → `#3B6CAA` (4.60:1). *(Note: `#3E71B3` is the brand blue named in your confirmed palette — I did not want to alter it without sign-off, even by this small amount.)*
   - Green `#5B8A2E` on pale-green card `#F4F9EC` → `#527C29` (4.60:1)
   - Gold-brown `#9C7B14` on cream card `#FAF6E9` → `#896C12` (4.61:1)
   - Rust `#B85F4C` on peach card `#FBEAE6` → `#A35443` (4.60:1)
   These are ~2–4% darker than the current colors — barely perceptible — and I can apply them in one pass on your go-ahead.

4. **CSP / X-Frame-Options / HSTS headers.** These are response headers set by whatever serves the site, not something a static HTML file can enforce. Recommend configuring them in Lovable's hosting layer once the site is deployed; happy to draft the specific header values against this markup (inline styles/handlers mean `style-src`/`script-src` need `'unsafe-inline'` unless the runtime is refactored, which is a bigger change).

5. **Caching/compression hosting config.** Also a hosting-layer setting (cache-control headers, gzip/brotli, CDN) rather than something in the HTML — flagging for whoever configures the Lovable deployment.

6. **True Performance-score ceiling.** The remaining Lighthouse Performance gap (66–80, not 90+) is inherent to this being a fully client-rendered React app — first paint waits for JS to load, parse, and mount. Closing that gap means server-side rendering or static pre-rendering, which is a build-pipeline decision, not a content fix.

7. **Meta title/description length.** Home's title (65 chars) and Join Our Network's description (165 chars) are slightly past the ~60/~160-character best-practice guideline. Left untouched since trimming would mean rewording actual copy.

---

## Deliverable

The corrected site is packaged as `RBA_Business_Services_corrected.zip` — six real HTML files (`index.html`, `our-dna.html`, `your-journey.html`, `the-hub.html`, `join-our-network.html`, `lets-talk.html`), a single deduplicated `assets/` folder (images, fonts, and the three JS runtime files), plus `robots.txt` and `sitemap.xml`. No local-only paths, no external CDN dependency, no base64 blobs — ordinary static files ready to serve from any host or import into Lovable.
