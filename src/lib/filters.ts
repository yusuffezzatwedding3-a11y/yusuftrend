// Pure filter engine. No React, no I/O. See docs/FILTER-ARCHITECTURE.md.
// Semantics: AND between groups, OR inside a group, Exclude removes after includes.
export type Item = {
  id: string; kind: "search_trend" | "wiki_page" | "tech_story"; term: string; sources: string[]; countries: string[]; languages: string[];
  score: number | null; traffic: number | null; confidence: string | null; time: string | null; time_resolution: "hour" | "day";
  category: string | null; has_news: boolean; news: { title: string; url: string; source: string }[]; views?: number; points?: number; comments?: number; url?: string; trend_id?: string;
};
export type CountryRef = { iso: string; region: string };
export type Tz = "Asia/Riyadh" | "UTC" | "browser";
export type FilterState = {
  q: string; qMode: "partial" | "exact"; excludeWords: string;
  geo: { countries: string[]; regions: string[]; groups: string[]; exclude: string[] };
  platforms: { include: string[]; exclude: string[]; mode: "any" | "shared" | "single" };
  kinds: string[];
  categories: { include: string[]; exclude: string[] };
  time: { preset: "" | "6h" | "12h" | "24h" | "48h" | "custom"; from: string; to: string; tz: Tz };
  popularity: { minTraffic: number; minScore: number; confidence: string[] };
  content: { hasNews: boolean };
  sort: "score" | "traffic" | "recent" | "countries" | "alpha";
};
export const EMPTY: FilterState = {
  q: "", qMode: "partial", excludeWords: "", geo: { countries: [], regions: [], groups: [], exclude: [] }, platforms: { include: [], exclude: [], mode: "any" }, kinds: [],
  categories: { include: [], exclude: [] }, time: { preset: "", from: "", to: "", tz: "Asia/Riyadh" }, popularity: { minTraffic: 0, minScore: 0, confidence: [] }, content: { hasNews: false }, sort: "score",
};
// Defined country groups (definitions, not measurements).
export const GROUPS: Record<string, string[]> = { GCC: ["SA", "AE", "KW", "QA", "BH", "OM"], Levant: ["JO", "LB"], "North Africa": ["EG", "MA", "DZ", "TN"] };

export function normalize(s: string): string {
  let t = s.normalize("NFKD");
  t = t.replace(/[\u064B-\u065F\u0670\u0640]/g, ""); // Arabic diacritics, dagger alef, tatweel
  t = t.replace(/[\u0623\u0625\u0622\u0671]/g, "\u0627"); // alef variants -> alef
  t = t.replace(/\u0649/g, "\u064A"); // alef maqsura -> ya
  t = t.replace(/\u06A9/g, "\u0643").replace(/\u06CC/g, "\u064A"); // Persian kaf / ya -> Arabic
  t = t.replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x660)); // Arabic-Indic digits
  // NOTE: ta marbuta (U+0629) and hamza-on-waw/ya are NOT merged on purpose, to avoid merging unrelated words.
  t = t.replace(/[\u0300-\u036f]/g, "").toLowerCase();
  return t.replace(/\s+/g, " ").trim();
}
const tokens = (s: string) => normalize(s).split(/[\s\-_/.,:;!?()"']+/).filter(Boolean);
export function matchesQuery(term: string, q: string, mode: "partial" | "exact"): boolean {
  const qt = tokens(q); if (!qt.length) return true;
  const tt = tokens(term);
  if (mode === "partial") return qt.every((w) => tt.some((x) => x.includes(w)) || normalize(term).includes(w));
  for (let i = 0; i + qt.length <= tt.length; i++) if (qt.every((w, j) => tt[i + j] === w)) return true; // whole-word phrase
  return false;
}
export function parseLocal(str: string, tz: Tz): number | null {
  if (!str) return null;
  const v = tz === "Asia/Riyadh" ? Date.parse(str + ":00+03:00") : tz === "UTC" ? Date.parse(str + ":00Z") : new Date(str).getTime();
  return Number.isFinite(v) ? v : null;
}
export function timeRange(f: FilterState["time"], ref: number): [number, number] | null {
  if (f.preset === "") return null;
  if (f.preset === "custom") { const a = parseLocal(f.from, f.tz), b = parseLocal(f.to, f.tz); if (a === null && b === null) return null; return [a ?? -Infinity, b ?? Infinity]; }
  const h = Number(f.preset.replace("h", "")); return [ref - h * 3.6e6, ref];
}
export function effectiveCountries(f: FilterState["geo"], countries: CountryRef[]): string[] {
  const s = new Set<string>(f.countries);
  for (const r of f.regions) countries.filter((c) => c.region === r).forEach((c) => s.add(c.iso));
  for (const g of f.groups) (GROUPS[g] ?? []).forEach((c) => s.add(c));
  return [...s];
}
export function geoActive(f: FilterState["geo"]) { return f.countries.length + f.regions.length + f.groups.length > 0; }

export function applyFilters(items: Item[], f: FilterState, ctx: { countries: CountryRef[]; ref: number; connected: string[] }): Item[] {
  const inc = effectiveCountries(f.geo, ctx.countries); const exw = f.excludeWords.split(/[,،]/).map((x) => normalize(x)).filter(Boolean);
  const tr = timeRange(f.time, ctx.ref);
  const out = items.filter((it) => {
    if (f.q && !matchesQuery(it.term, f.q, f.qMode)) return false;
    if (exw.length) { const n = normalize(it.term); if (exw.some((w) => n.includes(w))) return false; }
    if (inc.length && !it.countries.some((c) => inc.includes(c))) return false; // items without country evidence never match a country include
    if (f.geo.exclude.length && it.countries.some((c) => f.geo.exclude.includes(c))) return false;
    if (f.platforms.include.length && !it.sources.some((s) => f.platforms.include.includes(s))) return false;
    if (f.platforms.exclude.length && it.sources.some((s) => f.platforms.exclude.includes(s))) return false;
    if (f.platforms.mode === "shared" && it.sources.length < 2) return false;
    if (f.platforms.mode === "single" && it.sources.length !== 1) return false;
    if (f.kinds.length && !f.kinds.includes(it.kind)) return false;
    if (f.categories.include.length && !(it.category && f.categories.include.includes(it.category))) return false;
    if (f.categories.exclude.length && it.category && f.categories.exclude.includes(it.category)) return false;
    if (tr) {
      if (!it.time) return false; const t = Date.parse(it.time);
      if (it.time_resolution === "day") { if (!(t + 864e5 > tr[0] && t < tr[1])) return false; } else if (!(t >= tr[0] && t <= tr[1])) return false;
    }
    if (f.popularity.minTraffic > 0 && !(it.traffic !== null && it.traffic >= f.popularity.minTraffic)) return false;
    if (f.popularity.minScore > 0 && !(it.score !== null && it.score >= f.popularity.minScore)) return false;
    if (f.popularity.confidence.length && !(it.confidence && f.popularity.confidence.includes(it.confidence))) return false;
    if (f.content.hasNews && !it.has_news) return false;
    return true;
  });
  const n = (v: number | null | undefined) => (v === null || v === undefined ? -Infinity : v);
  const cmp: Record<FilterState["sort"], (a: Item, b: Item) => number> = {
    score: (a, b) => n(b.score) - n(a.score), traffic: (a, b) => n(b.traffic) - n(a.traffic), recent: (a, b) => Date.parse(b.time ?? "0") - Date.parse(a.time ?? "0"),
    countries: (a, b) => b.countries.length - a.countries.length, alpha: (a, b) => normalize(a.term).localeCompare(normalize(b.term)),
  };
  return out.map((x, i) => [x, i] as const).sort((a, b) => cmp[f.sort](a[0], b[0]) || a[1] - b[1]).map((x) => x[0]); // stable
}
export function activeCount(f: FilterState): number {
  return (f.q ? 1 : 0) + (f.excludeWords ? 1 : 0) + f.geo.countries.length + f.geo.regions.length + f.geo.groups.length + f.geo.exclude.length + f.platforms.include.length + f.platforms.exclude.length + (f.platforms.mode !== "any" ? 1 : 0) + f.kinds.length + f.categories.include.length + f.categories.exclude.length + (f.time.preset ? 1 : 0) + (f.popularity.minTraffic ? 1 : 0) + (f.popularity.minScore ? 1 : 0) + f.popularity.confidence.length + (f.content.hasNews ? 1 : 0);
}
export function suggestRelated(items: Item[], q: string, limit = 8): string[] {
  const qt = tokens(q).filter((w) => w.length > 2); if (!qt.length) return [];
  const seen = new Set<string>([normalize(q)]); const out: string[] = [];
  for (const it of [...items].sort((a, b) => (b.score ?? -1) - (a.score ?? -1))) {
    const n = normalize(it.term); if (seen.has(n)) continue;
    if (qt.some((w) => n.includes(w))) { seen.add(n); out.push(it.term); if (out.length >= limit) break; }
  }
  return out;
}
export function compareCountries(items: Item[], isos: string[]) {
  const gt = items.filter((i) => i.kind === "search_trend");
  const shared = gt.filter((i) => isos.every((c) => i.countries.includes(c)));
  const unique: Record<string, Item[]> = {}; for (const c of isos) unique[c] = gt.filter((i) => i.countries.includes(c) && isos.filter((d) => d !== c).every((d) => !i.countries.includes(d)));
  return { shared, unique };
}
export const serialize = (f: FilterState) => JSON.stringify(f);
export const deserialize = (s: string): FilterState | null => { try { const o = JSON.parse(s); return { ...EMPTY, ...o, geo: { ...EMPTY.geo, ...o.geo }, platforms: { ...EMPTY.platforms, ...o.platforms }, categories: { ...EMPTY.categories, ...o.categories }, time: { ...EMPTY.time, ...o.time }, popularity: { ...EMPTY.popularity, ...o.popularity }, content: { ...EMPTY.content, ...o.content } }; } catch { return null; } };

/** Only http(s) links are rendered as hrefs; anything else (javascript:, data:) becomes "#". */
export const safeUrl = (u: string | undefined | null): string => { try { const x = new URL(u ?? ""); return x.protocol === "https:" || x.protocol === "http:" ? x.href : "#"; } catch { return "#"; } };
