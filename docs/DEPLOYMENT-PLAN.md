# Future deployment plan (not started)
Target: Cloudflare Pages Free, static `dist`, data refreshed by Actions (see Phase 2 `13-hosting-comparison.md`).
Requirements: GitHub account, Cloudflare account, repo with Actions, Pages project, API token as a secret. Custom domain optional.
Limits to respect: 500 builds/month (plan: at most 240), 20,000 files (we publish a few aggregated JSON files).
Costs: baseline 0 USD (Phase 2 cost model). Possible later: domain (price depends on registrar, unverified), Workers Paid if an API is needed (price not captured), database if history outgrows static files, trademark work (not priced). Cloudflare's commercial-use wording for Pages still needs a check with an account before launch.
Before first deploy: privacy/terms pages reviewed, Google Trends decision made, contact in User-Agent set, attribution for each source shown.
