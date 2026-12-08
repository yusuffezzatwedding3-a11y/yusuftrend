# Data sources: available vs unavailable
Full evidence and links: Phase 2 `12-source-matrix-v2.md`. Status as of 2026-12-08.
## Connected in the local build
| Source | Status | Notes |
|---|---|---|
| Google Trends Trending now RSS | Conditional, unofficial | 10 items for each of 32 geos; no terms page; kill switch. See GOOGLE-TRENDS-RSS-RISK.md |
| Wikipedia Pageviews (Wikimedia) | Verified | CC0 data; day resolution; no country; rate limited (200/min) |
| Hacker News API | Verified | Global tech only; no key |
## Not connected
| Source | Why |
|---|---|
| GDELT | Free and permitted, but disabled: probe was rate limited (one request per 5 s). Can be enabled later with throttling, no account needed |
| YouTube Data API v3 | Needs an API key (Google account action, not approved). Quota 10,000 units/day |
| TikTok | Research API academics only; business Discovery API needs an account and terms are unverified |
| Instagram, Threads, Pinterest, Reddit | App review / partner / contract needed |
| Facebook, Snapchat | No usable public trends API |
| Bing | Search API retired (Aug 2025) |
| X | Paid |
| Google News RSS | robots.txt disallows; excluded |
The UI shows every unconnected source as disabled and never shows data for it.
