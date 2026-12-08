import { readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { COUNTRIES } from "./countries.js";
const raw = JSON.parse(readFileSync(new URL("../data/raw.json", import.meta.url), "utf8"));
const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
const parseTraffic = (t: string) => { const m = t.match(/([\d.]+)\s*([KM]?)/i); if (!m) return 0; return Number(m[1]) * (m[2].toUpperCase() === "M" ? 1e6 : m[2].toUpperCase() === "K" ? 1e3 : 1); };
const W = { G: 0.30, E: 0.15, X: 0.20, P: 0.10, R: 0.15, S: 0.10 } as const;
const TIER = { official_api: 1.0, public_data: 0.85, rss: 0.7, third_party: 0.5, manual: 0.4 } as const;
const now = Date.parse(raw.collected_at);
const hist = (() => { try { return readdirSync(new URL("../data/history/", import.meta.url)).length; } catch { return 0; } })();

type Ev = { source: string; country: string; url?: string; metric: string; value: number | string; observed_at: string; level: "measured" };
type Ent = { term: string; countries: Set<string>; ev: Ev[]; traffic: Record<string, number>; pub: number; news: any[] };
const byTerm = new Map<string, Ent>();
for (const [iso, items] of Object.entries<any[]>(raw.gt)) for (const it of items) {
  const k = norm(it.term); if (!k) continue;
  const e: Ent = byTerm.get(k) ?? { term: it.term, countries: new Set<string>(), ev: [], traffic: {}, pub: 0, news: [] };
  e.countries.add(iso); e.traffic[iso] = parseTraffic(it.traffic);
  e.pub = Math.max(e.pub, Date.parse(it.published) || 0);
  e.ev.push({ source: "google_trends_rss", country: iso, metric: "approx_searches_bucket", value: it.traffic || "n/a", observed_at: raw.collected_at, level: "measured" });
  for (const n of it.news) if (n.url && !e.news.find((x) => x.url === n.url)) e.news.push(n);
  byTerm.set(k, e);
}
// cross-source: match Wikipedia article titles in any language edition
const wikiHit = new Map<string, string[]>();
for (const [proj, w] of Object.entries<any>(raw.wiki)) for (const a of w.articles) { const k = norm(a.title); if (byTerm.has(k)) wikiHit.set(k, [...(wikiHit.get(k) ?? []), `${proj}: ${a.title} (${a.views} views)`]); }

const maxLog = Math.max(...[...byTerm.values()].flatMap((e) => Object.values(e.traffic)).map((v) => Math.log10(v + 1)), 1);
const trends = [...byTerm.entries()].map(([k, e]) => {
  const E = Math.max(...Object.values(e.traffic).map((v) => Math.log10(v + 1))) / maxLog;
  const P = e.countries.size / COUNTRIES.length;
  const ageH = e.pub ? Math.max(0, (now - e.pub) / 3.6e6) : 24; const R = Math.exp(-ageH / 12);
  const fam = 1 + (wikiHit.has(k) ? 1 : 0); // independent source families that show this term
  const X = fam >= 2 ? fam / 3 : null; // needs 2+ families, otherwise excluded
  const S = TIER.rss;
  const comps: Record<string, number | null> = { G: null, E, X, P, R, S };
  const used = Object.entries(comps).filter(([, v]) => v !== null) as [keyof typeof W, number][];
  const wsum = used.reduce((a, [c]) => a + W[c], 0);
  const score = Math.round(100 * used.reduce((a, [c, v]) => a + (W[c] / wsum) * v, 0));
  const ev = [...e.ev]; for (const h of wikiHit.get(k) ?? []) ev.push({ source: "wikipedia_pageviews", country: "-", metric: "top_page", value: h, observed_at: raw.collected_at, level: "measured" });
  return {
    id: k.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 60), term: e.term, countries: [...e.countries].sort(), scope: e.countries.size > 1 ? "multi-country" : "single-country",
    score, components: comps, components_used: used.map(([c]) => c), confidence: fam >= 2 || e.countries.size >= 3 ? "Medium" : "Low",
    stage: hist < 2 ? "Insufficient history" : "Unclassified", opportunity: hist < 2 ? "Not rated" : "Unrated",
    category: "Uncategorized", category_method: "none (no verified category source)", published_at: e.pub ? new Date(e.pub).toISOString() : null,
    news: e.news.slice(0, 3), evidence: ev, source_families: fam,
  };
}).sort((a, b) => b.score - a.score);

// feed quality: duplicates across countries (identical top-5 lists)
const dupe: Record<string, string[]> = {}; const lists = Object.fromEntries(Object.entries<any[]>(raw.gt).map(([c, it]) => [c, it.slice(0, 5).map((x) => norm(x.term)).join("|")]));
for (const a of Object.keys(lists)) dupe[a] = Object.keys(lists).filter((b) => b !== a && lists[b] === lists[a]);
const goodWiki = new Set(["GB", "DE", "FR", "IT", "ES", "NL", "US", "CA", "MX", "IN", "JP", "KR", "ID", "BR"]); // from Phase 2 probe, see coverage matrix
const countries = COUNTRIES.map((c) => ({ ...c, coverage: "Basic", wikipedia_country_probe_phase2: goodWiki.has(c.iso), signals: ["Google Trends RSS (unofficial)"], gt_items: (raw.gt[c.iso] ?? []).length, duplicate_of: dupe[c.iso] ?? [] }));
const SOURCES = [
  { id: "google_trends_rss", name: "Google Trends Trending now RSS", class: "RSS", status: "conditional", terms: "No official terms page found; robots.txt does not block /trending/rss", url: "https://trends.google.com/trending/rss?geo=SA", tier: "rss" },
  { id: "wikipedia_pageviews", name: "Wikipedia Pageviews (per language edition)", class: "Public Data", status: "verified", terms: "CC0 data, User-Agent required, rate limited", url: "https://doc.wikimedia.org/generated-data-platform/aqs/analytics-api/documentation/access-policy.html", tier: "public_data" },
  { id: "hacker_news", name: "Hacker News API", class: "Official API", status: "verified", terms: "Public API, no key; commercial terms not stated", url: "https://github.com/hackernews/api", tier: "official_api" },
  { id: "gdelt", name: "GDELT", class: "Public Data", status: "disabled", terms: "Commercial use allowed. Disabled in this build: per-country probe rate limited", url: "https://gdeltproject.org/about.html", tier: "public_data" },
  { id: "youtube_data_api", name: "YouTube Data API v3", class: "Official API", status: "not connected", terms: "Needs an API key (not approved yet)", url: "https://developers.google.com/youtube/data/determine_quota_cost", tier: "official_api" },
  ...["TikTok", "Instagram", "Facebook", "Snapchat", "Bing", "X", "Reddit", "Threads", "Pinterest"].map((n) => ({ id: n.toLowerCase(), name: n, class: "-", status: "not connected", terms: "No permitted free data source (see Phase 2 source matrix)", url: "", tier: "" })),
].map((s) => ({ ...s, ...(raw.runs[s.id] ? { last_success: raw.runs[s.id].finished, items: raw.runs[s.id].items, ok: raw.runs[s.id].ok, fail: raw.runs[s.id].fail, errors: raw.runs[s.id].errors } : {}) }));
const hn = raw.hn.map((h: any) => ({ ...h, category: "Technology & AI", category_method: "source rule (Hacker News)" }));

// Unified items for the discovery engine. Only fields present in real data. No invented fields.
const CATS = ["Technology & AI","Business & Finance","Politics","Sports","Entertainment","Movies & TV","Music","Gaming","Health & Fitness","Education","Science","Lifestyle","Fashion & Beauty","Food & Travel","Society & Culture","Religion","Automotive","Real Estate","Marketing & Advertising","Breaking News"];
const trafficMax = (e: any) => Math.max(0, ...Object.values<number>(e));
const items: any[] = [];
for (const t of trends) {
  const e = byTerm.get(t.term && [...byTerm.keys()].find((k) => byTerm.get(k)!.term === t.term)!)!;
  items.push({ id: "gt:" + t.id, kind: "search_trend", term: t.term, sources: ["google_trends_rss"].concat(t.source_families > 1 ? ["wikipedia_pageviews"] : []), countries: t.countries, languages: [], score: t.score, traffic: e ? trafficMax(e.traffic) : 0, confidence: t.confidence, time: t.published_at, time_resolution: "hour", category: null, has_news: t.news.length > 0, news: t.news, trend_id: t.id });
}
for (const [proj, w] of Object.entries<any>(raw.wiki)) for (const a of w.articles) items.push({ id: `wp:${proj}:${a.title}`, kind: "wiki_page", term: a.title, sources: ["wikipedia_pageviews"], countries: [], languages: [proj], score: null, traffic: null, views: a.views, confidence: null, time: w.date + "T00:00:00Z", time_resolution: "day", category: null, has_news: false, news: [], url: a.url });
for (const h of hn) items.push({ id: "hn:" + h.id, kind: "tech_story", term: h.title, sources: ["hacker_news"], countries: [], languages: ["en"], score: null, traffic: null, points: h.score, comments: h.comments, confidence: null, time: h.time, time_resolution: "hour", category: "Technology & AI", has_news: false, news: [], url: h.url });

mkdirSync(new URL("../public/data/", import.meta.url), { recursive: true });
writeFileSync(new URL("../public/data/snapshot.json", import.meta.url), JSON.stringify({ generated_at: raw.collected_at, score_version: "0.1", weights: W, history_snapshots: hist, countries, sources: SOURCES, categories: CATS, items, trends, wikipedia: raw.wiki, hackernews: hn }));
console.log("trends", trends.length, "top:", trends.slice(0, 5).map((t) => `${t.term}(${t.score},${t.countries.length}c)`).join(", "), "| multi-source:", trends.filter((t) => t.source_families > 1).length);
