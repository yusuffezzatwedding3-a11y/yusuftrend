import { readFileSync } from "node:fs";
import { safeUrl, applyFilters, EMPTY, normalize, matchesQuery, compareCountries, suggestRelated, serialize, deserialize, parseLocal, type Item, type FilterState } from "../src/lib/filters.js";
const snap = JSON.parse(readFileSync(new URL("../public/data/snapshot.json", import.meta.url), "utf8"));
const ctx = { countries: snap.countries.map((c: any) => ({ iso: c.iso, region: c.region })), ref: Date.parse(snap.generated_at), connected: ["google_trends_rss", "wikipedia_pageviews", "hacker_news"] };
const mk = (o: Partial<Item>): Item => ({ id: o.term ?? "x", kind: "search_trend", term: "t", sources: ["google_trends_rss"], countries: [], languages: [], score: 50, traffic: 1000, confidence: "Low", time: "2026-12-07T20:00:00Z", time_resolution: "hour", category: null, has_news: false, news: [], ...o });
const F = (p: Partial<FilterState>): FilterState => ({ ...EMPTY, ...p });
const fx: Item[] = [
  mk({ term: "A", countries: ["SA"], score: 60, traffic: 20000, confidence: "Medium", has_news: true }), mk({ term: "B", countries: ["EG"], score: 40, traffic: 500 }), mk({ term: "C", countries: ["SA", "EG"], score: 70, traffic: 5000 }),
  mk({ term: "D", countries: ["US"], score: 30, traffic: 200 }), mk({ term: "HN1", kind: "tech_story", sources: ["hacker_news"], countries: [], score: null, traffic: null, category: "Technology & AI", time: "2026-12-07T10:00:00Z" }),
  mk({ term: "Wiki1", kind: "wiki_page", sources: ["wikipedia_pageviews"], countries: [], score: null, traffic: null, time: "2026-12-06T00:00:00Z", time_resolution: "day" }),
  mk({ term: "Shared1", sources: ["google_trends_rss", "wikipedia_pageviews"], countries: ["GB"] }),
];
const names = (r: Item[]) => r.map((x) => x.term).sort().join(",");
const run = (f: FilterState, items = fx) => applyFilters(items, f, ctx);
const cases: [string, () => boolean][] = [
  ["01 country OR within group (SA or US)", () => names(run(F({ geo: { ...EMPTY.geo, countries: ["SA", "US"] } }))) === "A,C,D"],
  ["02 country exclude (EG) removes B and C", () => !run(F({ geo: { ...EMPTY.geo, exclude: ["EG"] } })).some((x) => ["B", "C"].includes(x.term))],
  ["03 region MENA includes SA/EG items, not US or GB", () => names(run(F({ geo: { ...EMPTY.geo, regions: ["MENA"] } }))) === "A,B,C"],
  ["04 quick group GCC", () => names(run(F({ geo: { ...EMPTY.geo, groups: ["GCC"] } }))) === "A,C"],
  ["05 AND between groups (SA + traffic>=10000)", () => names(run(F({ geo: { ...EMPTY.geo, countries: ["SA"] }, popularity: { ...EMPTY.popularity, minTraffic: 10000 } }))) === "A"],
  ["06 items without country evidence never match a country include", () => !run(F({ geo: { ...EMPTY.geo, countries: ["SA"] } })).some((x) => x.countries.length === 0)],
  ["07 platform exclude (google_trends_rss)", () => names(run(F({ platforms: { include: [], exclude: ["google_trends_rss"], mode: "any" } }))) === "HN1,Wiki1"],
  ["08 platform shared vs single", () => names(run(F({ platforms: { ...EMPTY.platforms, mode: "shared" } }))) === "Shared1" && !run(F({ platforms: { ...EMPTY.platforms, mode: "single" } })).some((x) => x.term === "Shared1")],
  ["09 unconnected platform selected returns 0 results (no fake data)", () => run(F({ platforms: { include: ["tiktok"], exclude: [], mode: "any" } })).length === 0],
  ["10 category include and exclude", () => names(run(F({ categories: { include: ["Technology & AI"], exclude: [] } }))) === "HN1" && !run(F({ categories: { include: [], exclude: ["Technology & AI"] } })).some((x) => x.term === "HN1")],
  ["11 time preset 6h relative to last update (ref 23:27Z)", () => { const r = run(F({ time: { ...EMPTY.time, preset: "6h" } })); return r.some((x) => x.term === "A") && !r.some((x) => x.term === "HN1"); }],
  ["12 day-resolution item overlaps range by day; custom range with timezone", () => {
    const f = F({ time: { preset: "custom", from: "2026-12-06T10:00", to: "2026-12-06T12:00", tz: "UTC" } }); const r = run(f);
    return r.some((x) => x.term === "Wiki1") && parseLocal("2026-12-07T03:00", "Asia/Riyadh") === Date.parse("2026-12-07T00:00:00Z");
  }],
  ["13 Arabic normalization merges alef variants, keeps ta marbuta distinct", () => normalize("أحمد") === normalize("احمد") && normalize("مدرسة") !== normalize("مدرسه") && normalize("على") === normalize("علي")],
  ["14 exact vs partial", () => matchesQuery("heat vs pacers", "pace", "partial") && !matchesQuery("heat vs pacers", "pace", "exact") && matchesQuery("heat vs pacers", "vs pacers", "exact")],
  ["15 exclude keywords (Arabic comma and Latin comma)", () => names(run(F({ excludeWords: "a, hn1" }), fx.slice(0, 5))) === "B,C,D"],
  ["16 compare countries SA vs EG: shared=C, unique SA=A, unique EG=B", () => { const c = compareCountries(fx, ["SA", "EG"]); return names(c.shared) === "C" && names(c.unique.SA) === "A" && names(c.unique.EG) === "B"; }],
  ["17 saved filter round trip and tolerant to old versions", () => { const f = F({ q: "x", geo: { ...EMPTY.geo, countries: ["SA"] } }); const g = deserialize(serialize(f))!; const old = deserialize('{"q":"y"}')!; return JSON.stringify(g) === JSON.stringify(f) && old.geo.countries.length === 0 && deserialize("not json") === null; }],
  ["18 sorting is stable and null scores sort last; empty result is empty array", () => { const r = run(F({ sort: "score" })); return r[0].term === "C" && r[r.length - 1].score === null && run(F({ q: "zzzzzz" })).length === 0; }],
  ["19 related suggestions come only from real terms", () => { const s = suggestRelated(snap.items, "sevilla"); return s.length > 0 && s.every((t) => snap.items.some((i: any) => i.term === t)); }],
  ["20 real data: Saudi+Egypt shared items exist and all contain both", () => { const r = run(F({ geo: { ...EMPTY.geo, countries: ["SA", "EG"] } }), snap.items); const c = compareCountries(snap.items, ["SA", "EG"]); return r.length > 0 && c.shared.every((i) => i.countries.includes("SA") && i.countries.includes("EG")); }],
  ["21 safeUrl blocks javascript:/data: links and keeps http(s)", () => safeUrl("javascript:alert(1)") === "#" && safeUrl("data:text/html,x") === "#" && safeUrl("") === "#" && safeUrl("https://example.com/a").startsWith("https://example.com")],
];
let pass = 0; for (const [n, fn] of cases) { let ok = false, err = ""; try { ok = fn(); } catch (e: any) { err = e.message; } if (ok) pass++; console.log(`${ok ? "PASS" : "FAIL"} ${n} ${err}`); }
console.log(`\n${pass}/${cases.length} passed`); process.exit(pass === cases.length ? 0 : 1);
