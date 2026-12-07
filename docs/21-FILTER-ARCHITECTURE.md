# Filter architecture (YusufTrend v0.2, local only)
- Data: collectors/score.ts writes public/data/snapshot.json with a unified `items` array (search_trend, wiki_page, tech_story) and `categories`.
- Engine: src/lib/filters.ts. Pure functions, no React, no network. `applyFilters(items, state, ctx)`.
- Logic: AND between groups (geo, platform, kind, category, time, popularity, content, search). OR within a group. Exclude always wins.
- Geo: an item with no country evidence never matches a country include (Wikipedia and Hacker News items are hidden when a country is picked).
- Time: relative to snapshot generated_at, not the browser clock. Hour-resolution items need their time inside the range; day-resolution (Wikipedia) needs its day to overlap. Custom range supports Asia/Riyadh, UTC, browser.
- Search: normalize() unifies alef forms, ya/alef maqsura, Persian kaf/ya, Arabic-Indic digits, removes tashkeel/tatweel and Latin diacritics. Ta marbuta is NOT merged to ha, so unrelated words stay apart. Modes: partial, exact. Exclude keywords.
- UI: src/Discover.tsx. Draft state vs applied state. Desktop applies after a 250 ms debounce. Mobile bottom sheet applies on Apply, with a live result count.
- Storage: localStorage only (yt.savedFilters, yt.savedSearches, yt.favCategories). The UI says so.
- Facet counts are computed over all items, not conditionally on other filters (known limitation).
