# Implemented filters (all computed from real fields)
| Filter | Field | Notes |
|---|---|---|
| Country multi-select, exclude | item.countries | 32 countries, Saudi+Egypt quick pick |
| Region | country.region | 5 regions present in data |
| Groups GCC / Levant / North Africa | defined in filters.ts | OR over members |
| Country compare (2-3) | countries | shared and unique items |
| Source include/exclude | item.sources | only connected: Google Trends RSS, Wikipedia, Hacker News |
| Shared vs single source | sources.length | currently 0 shared items, so "shared" returns empty, by design |
| Unconnected sources | n/a | shown disabled with status, never any data |
| Item type | item.kind | search trend, Wikipedia page, tech story |
| Category include/exclude, favorites | item.category | 20 names; most have 0 items and show "no data"; Hacker News = Technology & AI |
| Time presets 6h/12h/24h/48h, custom range, timezone | item.time | relative to last update |
| Search traffic bucket minimum | item.traffic | Google's approximate bucket, period undocumented |
| Score minimum | item.score | v0.1 formula (see Methodology) |
| Confidence Low/Medium | item.confidence | rule based |
| Has related news | item.has_news | |
| Search AR/EN, partial/exact, exclude words, related suggestions, saved searches | item.term | |
| Sort | score, traffic, recent, countries, A-Z | stable, nulls last |
| Saved filters, smart views | localStorage | this browser only |
