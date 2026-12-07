# YusufTrend: Phase 3, milestone 1 (local build, not published)

Status: local only. No GitHub repo, no commit/push, no Actions, no accounts, no API keys, no deploy. Nothing leaves this folder except read-only public requests made by the collectors.

## What exists
- `collectors/` TypeScript collectors: Google Trends RSS (32 geos, unofficial, kill switch in `collectors/config.json`), Wikipedia top pages (15 language editions), Hacker News top 20. GDELT and YouTube are disabled (rate-limit probe inconclusive; needs a key). Requests are throttled (1.5 s) with a User-Agent and Retry-After handling.
- `collectors/score.ts` explainable score v0.1 (formula in the Methodology page).
- `src/` React + TypeScript + Tailwind v4 (Vite static build): trends board with search and country filter, country index (grouped by region), country pages, sources and health page, methodology, about/privacy/terms. Arabic (default, RTL) and English (LTR), dark default and light toggle, central design tokens in `src/tokens.css`.
- Build: `npm run build` passes (tsc strict + vite). Output in `dist/` (about 236 kB JS, 9 kB CSS).
- Data from the real fetch at 2026-12-08 02:27 Riyadh: 320 Google Trends items (32 countries x 10), 225 Wikipedia items, 20 Hacker News items, 252 distinct trend terms.

## Verified by running it
- Collectors ran: Google Trends 32/32 ok, Wikipedia 15/15 ok, Hacker News ok.
- Static build works; screenshots from headless Chrome (dark, Arabic RTL): `screens/home.png`, `country-sa.png`, `countries.png`, `sources.png`, `mobile-home.png` (390 px wide). I looked at home, mobile home, a country page and the sources page.
- I fixed one real bug found by screenshot (empty trend ids from a regex), rebuilt, and re-checked.

## NOT verified or not built
- English and light theme were not screenshot-tested. Countries index page screenshot taken but not inspected.
- Not built yet: trend detail page (details expand inline), compare, heatmap, admin dashboard page, favicon/PWA set, OG image, i18n of all copy beyond the main labels, accessibility audit, fonts (Inter / IBM Plex Sans Arabic / Tajawal are named in the stack but not bundled, so the browser falls back to system fonts).
- Lifecycle stage and Content Opportunity show "Insufficient history / Not rated": they need at least 2 snapshots over time. No fake values.
- Growth (G) and cross-source (X) score components are excluded today (no history; no term matched in two source families). The score is therefore mostly search-volume bucket + recency + country spread. Do not compare scores across countries as true popularity.
- Categories: no verified category source. Everything is "Uncategorized" except Hacker News (Technology & AI by source rule).
- Country coverage is "Basic" for all 32 in this build (only Google Trends RSS is collected per country). The 14 "Good" countries from Phase 2 depend on Wikipedia per-country data that this build does not collect yet.
- "Live": the UI says "last update" and never "live". Google Trends RSS refresh rate is undocumented.

## Brand handling
Original logo untouched and not used in the app. The header uses the exact icon crop on its black tile (`public/icon-only-on-black.png`) next to the plain-text product name in the UI font. That text is NOT the logo wordmark. Transparent, dark-background and vector logo files are still needed.

## External steps that need your explicit yes (none done)
1. GitHub: which account or organization should own the repo `yusuftrend`? (Memory shows an account used for the YUSUF NEWS project; I will not assume it.) Public repo needed for free Actions.
2. Cloudflare: approval to create or use a Cloudflare account for Pages (free), and to check that account's terms and the 500-build counting.
3. YouTube: approval to create a free Google Cloud project and API key, and accept the YouTube API terms (attribution, 30-day storage).
4. Scheduling: approval to enable GitHub Actions collection (cadence proposal: Google Trends hourly, Wikipedia daily, HN hourly, at most 8 deploys per day).
5. Google Trends RSS: it is on in this local build with a kill switch. Confirm you accept using the unofficial feed in a published site.
