# Architecture (v0.2, static, no backend)
Flow: collectors (Node, tsx) -> data/raw.json -> score.ts -> public/data/snapshot.json -> static React app reads the JSON in the browser.
- `collectors/run.ts`: fetches Google Trends RSS (32 geos, throttled, kill switch in config.json), Wikimedia pageviews top, Hacker News top 20. Never fabricates; failures are recorded per source.
- `collectors/score.ts`: builds unified `items` (search_trend, wiki_page, tech_story), the score v0.1, confidence rule, categories list, source health.
- `src/lib/filters.ts`: pure filter engine (see FILTER-ARCHITECTURE.md).
- `src/Discover.tsx`: filter UI. `src/App.tsx`: routing (hash), country pages, sources, methodology, about. `src/tokens.css`: design tokens.
- No server, no database, no cookies, no analytics. Only browser storage: lang, theme, saved filters/searches/favorite categories.
- History: none yet (`history_snapshots = 0`). Any growth/lifecycle logic needs stored snapshots (see ROADMAP).
