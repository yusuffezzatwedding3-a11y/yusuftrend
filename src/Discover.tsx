import { useEffect, useMemo, useState } from "react";
import { safeUrl, applyFilters, activeCount, compareCountries, deserialize, EMPTY, GROUPS, serialize, suggestRelated, type FilterState, type Item, type Tz } from "./lib/filters";

type Lang = "ar" | "en";
const D = {
  ar: { filters: "الفلاتر", apply: "تطبيق", reset: "إعادة ضبط", results: "نتيجة", geo: "الجغرافيا", region: "المناطق", groups: "مجموعات معرّفة", countries: "الدول", excludeMode: "وضع الاستبعاد", quick: "اختيار سريع", sa_eg: "السعودية + مصر",
    platform: "المنصات والمصادر", mode: "العرض", any: "أي", shared: "مشترك بين مصدرين+", single: "مصدر واحد فقط", connected: "متصلة", notConnected: "غير متصلة (لا بيانات)", kinds: "نوع العنصر", cat: "التصنيفات", fav: "المفضلة",
    time: "الوقت", presets: "نطاق نسبي لآخر تحديث", custom: "نطاق مخصص", from: "من", to: "إلى", tz: "المنطقة الزمنية", pop: "الشعبية والثقة", minTraffic: "حد أدنى لحجم البحث (شريحة Google)", minScore: "حد أدنى للدرجة", conf: "الثقة", content: "المحتوى", hasNews: "له خبر مرتبط",
    needs: "تحتاج بيانات أكثر (غير مفعّلة)", sort: "الترتيب", search: "ابحث (عربي أو إنجليزي)", partial: "جزئي", exact: "مطابق", exWords: "استبعاد كلمات (مفصولة بفاصلة)", related: "اقتراحات مرتبطة من البيانات الفعلية",
    saved: "محفوظات (في هذا المتصفح فقط)", saveAs: "احفظ الفلاتر الحالية باسم", save: "حفظ", smart: "عروض ذكية", savedSearch: "عمليات بحث محفوظة", localNote: "تُحفظ محليًا في متصفحك فقط (localStorage) ولا تُرسل لأي مكان.",
    compare: "مقارنة الدول", shared2: "مشترك", only: "فقط في", empty: "لا نتائج بهذه الفلاتر.", loading: "جارٍ التحميل...", noCountry: "عناصر بلا دليل دولة لا تظهر عند اختيار دولة.", showMore: "عرض المزيد", close: "إغلاق",
    updated: "آخر تحديث", res_hour: "دقة: ساعة", res_day: "دقة: يوم", sortScore: "الدرجة", sortTraffic: "حجم البحث", sortRecent: "الأحدث", sortCountries: "عدد الدول", sortAlpha: "أبجدي", sortGrowth: "معدل النمو (يحتاج تاريخ)",
    kind_search_trend: "ترند بحث", kind_wiki_page: "صفحة ويكيبيديا", kind_tech_story: "خبر تقني", noData: "لا بيانات", fromUpdate: "النسبة لآخر تحديث" },
  en: { filters: "Filters", apply: "Apply", reset: "Reset", results: "results", geo: "Geography", region: "Regions", groups: "Defined groups", countries: "Countries", excludeMode: "Exclude mode", quick: "Quick pick", sa_eg: "Saudi + Egypt",
    platform: "Platforms and sources", mode: "Show", any: "Any", shared: "Shared by 2+ sources", single: "Single source only", connected: "Connected", notConnected: "Not connected (no data)", kinds: "Item type", cat: "Categories", fav: "Favorites",
    time: "Time", presets: "Relative to last update", custom: "Custom range", from: "From", to: "To", tz: "Time zone", pop: "Popularity and confidence", minTraffic: "Min search volume (Google bucket)", minScore: "Min score", conf: "Confidence", content: "Content", hasNews: "Has related news",
    needs: "Needs more data (not enabled)", sort: "Sort", search: "Search (Arabic or English)", partial: "Partial", exact: "Exact", exWords: "Exclude words (comma separated)", related: "Related suggestions from real data",
    saved: "Saved (this browser only)", saveAs: "Save current filters as", save: "Save", smart: "Smart views", savedSearch: "Saved searches", localNote: "Stored locally in your browser only (localStorage). Nothing is sent anywhere.",
    compare: "Compare countries", shared2: "Shared", only: "Only in", empty: "No results with these filters.", loading: "Loading...", noCountry: "Items without country evidence are hidden when a country is selected.", showMore: "Show more", close: "Close",
    updated: "Last update", res_hour: "resolution: hour", res_day: "resolution: day", sortScore: "Score", sortTraffic: "Search volume", sortRecent: "Most recent", sortCountries: "Country count", sortAlpha: "A to Z", sortGrowth: "Growth rate (needs history)",
    kind_search_trend: "Search trend", kind_wiki_page: "Wikipedia page", kind_tech_story: "Tech story", noData: "no data", fromUpdate: "relative to last update" },
};
const SRC_NAMES: Record<string, string> = { google_trends_rss: "Google Trends (RSS)", wikipedia_pageviews: "Wikipedia", hacker_news: "Hacker News" };
const NEEDS: [string, string, string][] = [
  ["Lifecycle stage (Emerging...Archived)", "مرحلة دورة الحياة", "needs 2+ snapshots over time; only 1 exists"], ["Momentum / growth rate / velocity", "الزخم ومعدل النمو", "needs a comparable baseline from earlier snapshots"],
  ["Hourly / daily / weekly / monthly windows", "نوافذ ساعة/يوم/أسبوع/شهر", "only one snapshot; relative windows to the last update are enabled instead"], ["Subcategories", "التصنيفات الفرعية", "no verified category source exists"],
  ["Content format (video, article, image)", "شكل المحتوى", "no source provides format"], ["Content opportunity High/Medium/Low", "فرصة المحتوى", "depends on lifecycle stage"], ["Language of trend", "لغة الترند", "Google Trends RSS does not give a language field"],
];
const SMART: { id: string; en: string; ar: string; f: Partial<FilterState> }[] = [
  { id: "sa-eg", en: "Saudi + Egypt", ar: "السعودية + مصر", f: { geo: { ...EMPTY.geo, countries: ["SA", "EG"] }, kinds: ["search_trend"] } },
  { id: "sa-eg-shared", en: "Trending in BOTH Saudi and Egypt", ar: "ترند في السعودية ومصر معًا", f: { geo: { ...EMPTY.geo, countries: ["SA", "EG"] }, kinds: ["search_trend"], sort: "countries" } },
  { id: "gcc", en: "GCC countries", ar: "دول الخليج", f: { geo: { ...EMPTY.geo, groups: ["GCC"] }, kinds: ["search_trend"] } },
  { id: "multi", en: "Largest search volume", ar: "الأكبر حجم بحث", f: { popularity: { ...EMPTY.popularity, minTraffic: 10000 }, sort: "traffic" } },
  { id: "tech", en: "Tech (Hacker News)", ar: "تقنية (Hacker News)", f: { platforms: { include: ["hacker_news"], exclude: [], mode: "any" } } },
  { id: "news", en: "With related news", ar: "مع أخبار مرتبطة", f: { content: { hasNews: true } } },
];
const LS = { filters: "yt.savedFilters", searches: "yt.savedSearches", favs: "yt.favCategories" };
const load = <T,>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem(k) || "") as T; } catch { return d; } };
const useDebounced = <T,>(v: T, ms: number) => { const [x, setX] = useState(v); useEffect(() => { const h = setTimeout(() => setX(v), ms); return () => clearTimeout(h); }, [v, ms]); return x; };
const useMobile = () => { const [m, setM] = useState(matchMedia("(max-width: 767px)").matches); useEffect(() => { const q = matchMedia("(max-width: 767px)"); const h = () => setM(q.matches); q.addEventListener("change", h); return () => q.removeEventListener("change", h); }, []); return m; };
const toggle = (a: string[], v: string) => (a.includes(v) ? a.filter((x) => x !== v) : [...a, v]);

export default function Discover({ data, lang, fmt }: { data: any; lang: Lang; fmt: (s: string) => string }) {
  const t = D[lang]; const ar = lang === "ar"; const mobile = useMobile();
  const [draft, setDraft] = useState<FilterState>(EMPTY); const [applied, setApplied] = useState<FilterState>(EMPTY);
  const [sheet, setSheet] = useState(false); const [exMode, setExMode] = useState(false); const [shown, setShown] = useState(40); const [open, setOpen] = useState("");
  const [savedF, setSavedF] = useState<{ name: string; state: FilterState }[]>(() => load(LS.filters, [])); const [savedS, setSavedS] = useState<string[]>(() => load(LS.searches, [])); const [favs, setFavs] = useState<string[]>(() => load(LS.favs, []));
  const [name, setName] = useState(""); const [cmp, setCmp] = useState<string[]>(["SA", "EG"]);
  const dq = useDebounced(draft, 250);
  useEffect(() => { if (!mobile) setApplied(dq); else setApplied((a) => ({ ...a, q: dq.q, qMode: dq.qMode })); }, [dq, mobile]);
  useEffect(() => localStorage.setItem(LS.filters, JSON.stringify(savedF)), [savedF]); useEffect(() => localStorage.setItem(LS.searches, JSON.stringify(savedS)), [savedS]); useEffect(() => localStorage.setItem(LS.favs, JSON.stringify(favs)), [favs]);
  const items: Item[] = data.items; const ctx = useMemo(() => ({ countries: data.countries.map((c: any) => ({ iso: c.iso, region: c.region })), ref: Date.parse(data.generated_at), connected: data.sources.filter((s: any) => s.status === "verified" || s.status === "conditional").map((s: any) => s.id) }), [data]);
  const results = useMemo(() => applyFilters(items, applied, ctx), [items, applied, ctx]);
  const preview = useMemo(() => (mobile && sheet ? applyFilters(items, draft, ctx).length : results.length), [mobile, sheet, draft, items, ctx, results]);
  useEffect(() => setShown(40), [applied]);
  const cName = (iso: string) => { const c = data.countries.find((x: any) => x.iso === iso); return c ? (ar ? c.ar : c.en) : iso; };
  const catCount = (c: string) => items.filter((i) => i.category === c).length;
  const cCount = (iso: string) => items.filter((i) => i.countries.includes(iso)).length;
  const set = (p: Partial<FilterState>) => setDraft((d) => ({ ...d, ...p }));
  const setGeo = (k: "countries" | "regions" | "groups", v: string) => setDraft((d) => (exMode && k === "countries" ? { ...d, geo: { ...d.geo, exclude: toggle(d.geo.exclude, v) } } : { ...d, geo: { ...d.geo, [k]: toggle(d.geo[k], v) } }));
  const regions = [...new Map<string, string>(data.countries.map((c: any) => [c.region, c.regionAr])).entries()] as [string, string][];
  const sources = data.sources as any[]; const connected = sources.filter((s) => s.status === "verified" || s.status === "conditional"); const notConn = sources.filter((s) => s.status === "not connected" || s.status === "disabled");
  const chips: { label: string; remove: () => void }[] = [];
  const f = draft;
  if (f.q) chips.push({ label: `"${f.q}"`, remove: () => set({ q: "" }) }); if (f.excludeWords) chips.push({ label: `− ${f.excludeWords}`, remove: () => set({ excludeWords: "" }) });
  f.geo.regions.forEach((r) => chips.push({ label: r, remove: () => setGeo("regions", r) })); f.geo.groups.forEach((g) => chips.push({ label: g, remove: () => setGeo("groups", g) })); f.geo.countries.forEach((c) => chips.push({ label: cName(c), remove: () => setGeo("countries", c) }));
  f.geo.exclude.forEach((c) => chips.push({ label: `− ${cName(c)}`, remove: () => set({ geo: { ...f.geo, exclude: toggle(f.geo.exclude, c) } }) }));
  f.platforms.include.forEach((p) => chips.push({ label: SRC_NAMES[p] ?? p, remove: () => set({ platforms: { ...f.platforms, include: toggle(f.platforms.include, p) } }) })); f.platforms.exclude.forEach((p) => chips.push({ label: `− ${SRC_NAMES[p] ?? p}`, remove: () => set({ platforms: { ...f.platforms, exclude: toggle(f.platforms.exclude, p) } }) }));
  if (f.platforms.mode !== "any") chips.push({ label: f.platforms.mode === "shared" ? t.shared : t.single, remove: () => set({ platforms: { ...f.platforms, mode: "any" } }) });
  f.kinds.forEach((k) => chips.push({ label: (t as any)["kind_" + k], remove: () => set({ kinds: toggle(f.kinds, k) }) }));
  f.categories.include.forEach((c) => chips.push({ label: c, remove: () => set({ categories: { ...f.categories, include: toggle(f.categories.include, c) } }) })); f.categories.exclude.forEach((c) => chips.push({ label: `− ${c}`, remove: () => set({ categories: { ...f.categories, exclude: toggle(f.categories.exclude, c) } }) }));
  if (f.time.preset) chips.push({ label: f.time.preset === "custom" ? `${f.time.from || "…"} → ${f.time.to || "…"} (${f.time.tz})` : f.time.preset, remove: () => set({ time: { ...f.time, preset: "" } }) });
  if (f.popularity.minTraffic) chips.push({ label: `≥ ${f.popularity.minTraffic}+`, remove: () => set({ popularity: { ...f.popularity, minTraffic: 0 } }) }); if (f.popularity.minScore) chips.push({ label: `score ≥ ${f.popularity.minScore}`, remove: () => set({ popularity: { ...f.popularity, minScore: 0 } }) });
  f.popularity.confidence.forEach((c) => chips.push({ label: `${t.conf}: ${c}`, remove: () => set({ popularity: { ...f.popularity, confidence: toggle(f.popularity.confidence, c) } }) })); if (f.content.hasNews) chips.push({ label: t.hasNews, remove: () => set({ content: { hasNews: false } }) });

  const Chip = ({ on, onClick, children, off, title }: any) => <button type="button" className="btn text-xs" aria-pressed={on} disabled={off} title={title} onClick={onClick} style={off ? { opacity: 0.5 } : undefined}>{children}</button>;
  const Sec = ({ title, children, open: o = true }: any) => <details open={o} className="mb-3 border-b pb-3" style={{ borderColor: "var(--ui-border)" }}><summary className="mb-2 cursor-pointer text-sm font-bold">{title}</summary><div className="space-y-2">{children}</div></details>;
  const Panel = (
    <div>
      <Sec title={t.geo}>
        <div className="flex flex-wrap gap-1"><Chip on={f.geo.countries.join() === "SA,EG"} onClick={() => set({ geo: { ...f.geo, countries: ["SA", "EG"] } })}>{t.quick}: {t.sa_eg}</Chip></div>
        <div className="muted text-xs">{t.region}</div><div className="flex flex-wrap gap-1">{regions.map(([r, rar]) => <Chip key={r} on={f.geo.regions.includes(r)} onClick={() => setGeo("regions", r)}>{ar ? rar : r}</Chip>)}</div>
        <div className="muted text-xs">{t.groups}</div><div className="flex flex-wrap gap-1">{Object.keys(GROUPS).map((g) => <Chip key={g} on={f.geo.groups.includes(g)} onClick={() => setGeo("groups", g)}>{g}</Chip>)}</div>
        <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={exMode} onChange={(e) => setExMode(e.target.checked)} />{t.excludeMode}</label>
        <div className="flex max-h-44 flex-wrap gap-1 overflow-auto">{data.countries.map((c: any) => <Chip key={c.iso} on={f.geo.countries.includes(c.iso) || f.geo.exclude.includes(c.iso)} onClick={() => setGeo("countries", c.iso)}>{f.geo.exclude.includes(c.iso) ? "− " : ""}{ar ? c.ar : c.en} <span className="muted">{cCount(c.iso)}</span></Chip>)}</div>
        <div className="muted text-xs">{t.noCountry}</div>
      </Sec>
      <Sec title={t.platform}>
        <div className="muted text-xs">{t.connected}</div>
        <div className="flex flex-wrap gap-1">{connected.map((s) => <span key={s.id} className="inline-flex gap-1"><Chip on={f.platforms.include.includes(s.id)} onClick={() => set({ platforms: { ...f.platforms, include: toggle(f.platforms.include, s.id) } })}>{SRC_NAMES[s.id] ?? s.name}</Chip><Chip on={f.platforms.exclude.includes(s.id)} title="exclude" onClick={() => set({ platforms: { ...f.platforms, exclude: toggle(f.platforms.exclude, s.id) } })}>−</Chip></span>)}</div>
        <label className="text-xs">{t.mode}: <select className="btn" value={f.platforms.mode} onChange={(e) => set({ platforms: { ...f.platforms, mode: e.target.value as any } })}><option value="any">{t.any}</option><option value="shared">{t.shared}</option><option value="single">{t.single}</option></select></label>
        <div className="muted text-xs">{t.notConnected}</div>
        <div className="flex flex-wrap gap-1">{notConn.map((s) => <Chip key={s.id} off title={s.terms}>{s.name}</Chip>)}</div>
        <div className="muted text-xs">{t.kinds}</div><div className="flex flex-wrap gap-1">{["search_trend", "wiki_page", "tech_story"].map((k) => <Chip key={k} on={f.kinds.includes(k)} onClick={() => set({ kinds: toggle(f.kinds, k) })}>{(t as any)["kind_" + k]}</Chip>)}</div>
      </Sec>
      <Sec title={t.cat} open={false}>
        <div className="flex flex-wrap gap-1">{data.categories.map((c: string) => { const n = catCount(c); const inc = f.categories.include.includes(c), exc = f.categories.exclude.includes(c);
          return <span key={c} className="inline-flex gap-1"><Chip on={inc || exc} onClick={() => set({ categories: exMode ? { ...f.categories, exclude: toggle(f.categories.exclude, c) } : { ...f.categories, include: toggle(f.categories.include, c) } })}>{exc ? "− " : ""}{c} <span className="muted">{n || t.noData}</span></Chip><Chip on={favs.includes(c)} title={t.fav} onClick={() => setFavs(toggle(favs, c))}>{favs.includes(c) ? "★" : "☆"}</Chip></span>; })}</div>
        <div className="muted text-xs">{ar ? "لا يوجد مصدر تصنيف موثّق: معظم العناصر غير مصنّفة. التصنيف يأتي فقط من قاعدة المصدر (Hacker News = تقنية)." : "No verified category source: most items are uncategorized. Category comes only from a source rule (Hacker News = Technology)."}</div>
      </Sec>
      <Sec title={t.time} open={false}>
        <div className="muted text-xs">{t.presets} ({fmt(data.generated_at)})</div>
        <div className="flex flex-wrap gap-1">{["6h", "12h", "24h", "48h"].map((p) => <Chip key={p} on={f.time.preset === p} onClick={() => set({ time: { ...f.time, preset: f.time.preset === p ? "" : (p as any) } })}>{p}</Chip>)}<Chip on={f.time.preset === "custom"} onClick={() => set({ time: { ...f.time, preset: f.time.preset === "custom" ? "" : "custom" } })}>{t.custom}</Chip></div>
        {f.time.preset === "custom" && <div className="grid gap-1 text-xs"><label>{t.from} <input type="datetime-local" className="btn" value={f.time.from} onChange={(e) => set({ time: { ...f.time, from: e.target.value } })} /></label><label>{t.to} <input type="datetime-local" className="btn" value={f.time.to} onChange={(e) => set({ time: { ...f.time, to: e.target.value } })} /></label>
          <label>{t.tz} <select className="btn" value={f.time.tz} onChange={(e) => set({ time: { ...f.time, tz: e.target.value as Tz } })}><option value="Asia/Riyadh">Asia/Riyadh (UTC+3)</option><option value="UTC">UTC</option><option value="browser">{ar ? "متصفحك" : "Browser"}</option></select></label></div>}
        <div className="muted text-xs">{ar ? "Google Trends وHacker News: دقة ساعة. ويكيبيديا: دقة يوم (تظهر إذا تقاطع يومها مع النطاق)." : "Google Trends and Hacker News: hour resolution. Wikipedia: day resolution (shown if its day overlaps the range)."}</div>
      </Sec>
      <Sec title={t.pop} open={false}>
        <label className="text-xs">{t.minTraffic} <select className="btn" value={f.popularity.minTraffic} onChange={(e) => set({ popularity: { ...f.popularity, minTraffic: Number(e.target.value) } })}>{[0, 1000, 5000, 10000, 20000].map((v) => <option key={v} value={v}>{v ? `${v}+` : t.any}</option>)}</select></label>
        <label className="block text-xs">{t.minScore}: {f.popularity.minScore} <input type="range" min={0} max={90} step={5} value={f.popularity.minScore} onChange={(e) => set({ popularity: { ...f.popularity, minScore: Number(e.target.value) } })} /></label>
        <div className="flex gap-1">{["Low", "Medium"].map((c) => <Chip key={c} on={f.popularity.confidence.includes(c)} onClick={() => set({ popularity: { ...f.popularity, confidence: toggle(f.popularity.confidence, c) } })}>{t.conf}: {c}</Chip>)}</div>
        <div className="muted text-xs">{ar ? "الشريحة من Google (الفترة غير موثقة). الدرجة v0.1 صيغتها في صفحة المنهجية. الثقة قاعدة: Medium إذا ظهر في 3 دول+ أو مصدرين." : "Bucket as reported by Google (period undocumented). Score v0.1 formula is on the Methodology page. Confidence is a rule: Medium if seen in 3+ countries or 2 sources."}</div>
      </Sec>
      <Sec title={t.content} open={false}><Chip on={f.content.hasNews} onClick={() => set({ content: { hasNews: !f.content.hasNews } })}>{t.hasNews}</Chip></Sec>
      <Sec title={t.needs} open={false}>{NEEDS.map(([en, arx, why]) => <div key={en} className="text-xs" style={{ opacity: 0.7 }}><b>{ar ? arx : en}</b> <span className="badge">disabled</span><div className="muted">{why}</div></div>)}</Sec>
    </div>
  );
  const Cmp = () => (
    <div className="card mt-4 p-3 text-sm"><b>{t.compare}</b>
      <div className="my-2 flex flex-wrap gap-2">{[0, 1, 2].map((i) => <select key={i} className="btn text-xs" value={cmp[i] ?? ""} onChange={(e) => setCmp(cmp.map((x, j) => (j === i ? e.target.value : x)).concat(i >= cmp.length ? [e.target.value] : []).filter(Boolean))}><option value="">{i === 2 ? "—" : ""}</option>{data.countries.map((c: any) => <option key={c.iso} value={c.iso}>{ar ? c.ar : c.en}</option>)}</select>)}</div>
      {cmp.length >= 2 && (() => { const c = compareCountries(items, cmp); return <div className="grid gap-2 md:grid-cols-2"><div><b>{t.shared2} ({c.shared.length})</b><ul className="list-disc ps-5">{c.shared.slice(0, 8).map((i) => <li key={i.id} dir="auto">{i.term}</li>)}</ul></div>
        {cmp.map((iso) => <div key={iso}><b>{t.only} {cName(iso)} ({c.unique[iso].length})</b><ul className="list-disc ps-5">{c.unique[iso].slice(0, 5).map((i) => <li key={i.id} dir="auto">{i.term}</li>)}</ul></div>)}</div>; })()}
    </div>
  );
  const Save = (
    <div className="card mb-3 p-3 text-xs"><b>{t.saved}</b><div className="muted">{t.localNote}</div>
      <div className="mt-2 flex gap-1"><input className="btn flex-1" placeholder={t.saveAs} value={name} onChange={(e) => setName(e.target.value)} aria-label={t.saveAs} /><button className="btn" onClick={() => { if (name.trim()) { setSavedF([...savedF.filter((s) => s.name !== name.trim()), { name: name.trim(), state: draft }]); setName(""); } }}>{t.save}</button></div>
      <div className="mt-2 flex flex-wrap gap-1">{savedF.map((s) => <span key={s.name} className="inline-flex gap-1"><Chip onClick={() => { const st = deserialize(serialize(s.state))!; setDraft(st); setApplied(st); }}>{s.name}</Chip><Chip onClick={() => setSavedF(savedF.filter((x) => x.name !== s.name))} title="delete">×</Chip></span>)}</div>
      <div className="mt-2"><b>{t.smart}</b><div className="flex flex-wrap gap-1">{SMART.map((s) => <Chip key={s.id} onClick={() => { const st = { ...EMPTY, ...s.f } as FilterState; setDraft(st); setApplied(st); }}>{ar ? s.ar : s.en}</Chip>)}</div></div>
      {savedS.length > 0 && <div className="mt-2"><b>{t.savedSearch}</b><div className="flex flex-wrap gap-1">{savedS.map((q) => <span key={q} className="inline-flex gap-1"><Chip onClick={() => set({ q })}>{q}</Chip><Chip onClick={() => setSavedS(savedS.filter((x) => x !== q))}>×</Chip></span>)}</div></div>}
    </div>
  );
  const related = useMemo(() => suggestRelated(items, applied.q), [items, applied.q]);
  const Card = ({ x }: { x: Item }) => (
    <article className="card p-4"><button className="w-full text-start" onClick={() => setOpen(open === x.id ? "" : x.id)} aria-expanded={open === x.id}>
      <div className="flex items-start justify-between gap-3"><h3 className="text-lg font-semibold" dir="auto">{x.term}</h3>{x.score !== null && <div className="text-end"><div className="text-2xl font-bold" style={{ color: "var(--ui-violet-text)" }}>{x.score}</div><div className="muted text-xs">score</div></div>}</div>
      <div className="mt-2 flex flex-wrap gap-2 text-xs"><span className="badge">{(t as any)["kind_" + x.kind]}</span>{x.sources.map((s) => <span key={s} className="badge">{SRC_NAMES[s] ?? s}</span>)}
        {x.countries.length > 0 && <span className="badge">{x.countries.join(", ")}</span>}{x.languages.length > 0 && <span className="badge">{x.languages.join(", ")}.wikipedia/lang</span>}
        {x.traffic !== null && <span className="badge">{x.traffic}+ searches (Google bucket)</span>}{x.views !== undefined && <span className="badge">{x.views.toLocaleString()} views</span>}{x.points !== undefined && <span className="badge">{x.points} pts</span>}{x.category && <span className="badge">{x.category}</span>}
        {x.time && <span className="badge">{fmt(x.time)} · {x.time_resolution === "day" ? t.res_day : t.res_hour}</span>}</div></button>
      {open === x.id && <div className="mt-3 space-y-1 border-t pt-3 text-sm" style={{ borderColor: "var(--ui-border)" }}>{x.url && <a href={safeUrl(x.url)} target="_blank" rel="noreferrer noopener">{x.url}</a>}{x.news.map((n) => <div key={n.url}><a href={safeUrl(n.url)} target="_blank" rel="noreferrer noopener" dir="auto">{n.title}</a> <span className="muted">({n.source})</span></div>)}
        <div className="muted text-xs">{ar ? "لا مرحلة ولا نمو: لا يوجد تاريخ كافٍ." : "No stage or growth: not enough history."}</div></div>}</article>
  );
  const sortSel = <select className="btn text-sm" value={f.sort} onChange={(e) => set({ sort: e.target.value as any })} aria-label={t.sort}><option value="score">{t.sortScore}</option><option value="traffic">{t.sortTraffic}</option><option value="recent">{t.sortRecent}</option><option value="countries">{t.sortCountries}</option><option value="alpha">{t.sortAlpha}</option><option value="" disabled>{t.sortGrowth}</option></select>;
  return (
    <section>
      <div className="mb-3 flex flex-wrap gap-2">
        <input className="btn min-w-48 flex-1" placeholder={t.search} value={draft.q} onChange={(e) => set({ q: e.target.value })} aria-label={t.search} dir="auto" />
        <select className="btn text-sm" value={draft.qMode} onChange={(e) => set({ qMode: e.target.value as any })} aria-label="match"><option value="partial">{t.partial}</option><option value="exact">{t.exact}</option></select>
        <input className="btn min-w-40" placeholder={t.exWords} value={draft.excludeWords} onChange={(e) => set({ excludeWords: e.target.value })} aria-label={t.exWords} dir="auto" />
        {draft.q && !savedS.includes(draft.q) && <button className="btn text-sm" onClick={() => setSavedS([...savedS, draft.q])}>★ {t.save}</button>}
        {sortSel}
        {mobile && <button className="btn" onClick={() => setSheet(true)}>{t.filters} ({activeCount(draft)})</button>}
      </div>
      {related.length > 0 && <div className="mb-3 text-xs"><span className="muted">{t.related}: </span>{related.map((r) => <button key={r} className="btn me-1 text-xs" onClick={() => set({ q: r })} dir="auto">{r}</button>)}</div>}
      {chips.length > 0 && <div className="mb-3 flex flex-wrap gap-1" aria-label="active filters">{chips.map((c, i) => <button key={i} className="badge" onClick={c.remove} aria-label={`remove ${c.label}`}>{c.label} ×</button>)}<button className="badge warn" onClick={() => { setDraft(EMPTY); setApplied(EMPTY); }}>{t.reset}</button></div>}
      <div className="grid gap-4 md:grid-cols-[300px_1fr]">
        {!mobile && <aside className="card h-fit p-3 md:sticky md:top-2" aria-label={t.filters}>{Panel}</aside>}
        <div>
          <div className="muted mb-2 text-sm" role="status">{results.length} {t.results} · {t.updated}: {fmt(data.generated_at)}</div>
          {!mobile && Save}
          {results.length === 0 ? <div className="card p-6 text-center"><p>{t.empty}</p><button className="btn mt-3" onClick={() => { setDraft(EMPTY); setApplied(EMPTY); }}>{t.reset}</button></div> : <div className="grid gap-3">{results.slice(0, shown).map((x) => <Card key={x.id} x={x} />)}</div>}
          {results.length > shown && <button className="btn mt-3" onClick={() => setShown(shown + 40)}>{t.showMore}</button>}
          <Cmp />
          {mobile && <div className="mt-4">{Save}</div>}
        </div>
      </div>
      {mobile && sheet && <div className="fixed inset-0 z-50 flex items-end" style={{ background: "rgba(0,0,0,.6)" }} role="dialog" aria-modal="true" aria-label={t.filters}>
        <div className="card flex max-h-[88vh] w-full flex-col rounded-b-none"><div className="flex items-center justify-between p-3"><b>{t.filters}</b><button className="btn" onClick={() => setSheet(false)}>{t.close}</button></div>
          <div className="overflow-auto px-3">{Panel}</div>
          <div className="flex gap-2 border-t p-3" style={{ borderColor: "var(--ui-border)" }}><button className="btn flex-1" onClick={() => setDraft({ ...EMPTY, q: draft.q, qMode: draft.qMode })}>{t.reset}</button><button className="btn flex-1" style={{ borderColor: "var(--logo-blue)" }} onClick={() => { setApplied(draft); setSheet(false); }}>{t.apply} ({preview} {t.results})</button></div></div></div>}
    </section>
  );
}
