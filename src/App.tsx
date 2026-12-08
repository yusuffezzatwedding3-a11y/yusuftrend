import { useEffect, useMemo, useState } from "react";
import Discover from "./Discover";
import { safeUrl } from "./lib/filters";

type Lang = "ar" | "en";
const T = {
  ar: {
    tag: "اعرف ما يتصدر قبل الجميع", home: "الترندات", countries: "الدول", sources: "المصادر والصحة", method: "المنهجية", about: "حول / الخصوصية / الشروط",
    updated: "آخر تحديث", search: "بحث في الترندات", allCountries: "كل الدول", allSources: "كل المصادر", score: "الدرجة", stage: "المرحلة", opp: "فرصة المحتوى",
    conf: "الثقة", why: "كيف حُسبت الدرجة", evidence: "الأدلة", news: "أخبار مرتبطة", cov: "تغطية الدولة", good: "جيدة", basic: "أساسية",
    scopeNote: "مصدر أساسي واحد لكل دولة. لا ندّعي بيانات مباشرة. الدرجات تقدير حسابي من الإشارات المتاحة.", noHist: "تاريخ غير كافٍ", notRated: "غير مصنّف",
    uncat: "غير مصنّف تصنيفيًا", trendsIn: "ترندات", notConn: "غير متصل", verified: "متحقق", conditional: "مشروط", disabled: "معطّل", srcClass: "نوع المصدر",
    reliability: "الموثوقية", items: "عناصر", errors: "أخطاء", lastRun: "آخر جلب", signals: "الإشارات", wiki: "أكثر صفحات ويكيبيديا مشاهدة (حسب لغة النسخة، وليس الدولة)", hn: "Hacker News (تقنية، عالمي)",
    theme: "الوضع", dark: "داكن", light: "فاتح", lang: "EN", countTrends: "ترند", components: "المكوّنات المستخدمة", excluded: "مستبعد (لا بيانات)", multi: "عدة دول", single: "دولة واحدة",
    footer: "YusufTrend مشروع محلي قيد التطوير. لا بيانات من تيك توك أو إنستغرام أو فيسبوك أو سناب أو X أو Bing: لا يوجد مصدر مسموح. البيانات عناوين وروابط فقط.",
  },
  en: {
    tag: "Know What's Trending Before Everyone Else.", home: "Trends", countries: "Countries", sources: "Sources & Health", method: "Methodology", about: "About / Privacy / Terms",
    updated: "Last update", search: "Search trends", allCountries: "All countries", allSources: "All sources", score: "Score", stage: "Stage", opp: "Content opportunity",
    conf: "Confidence", why: "How the score was computed", evidence: "Evidence", news: "Related news", cov: "Country coverage", good: "Good", basic: "Basic",
    scopeNote: "One main source per country. No live-data claims. Scores are a computed estimate from the signals available.", noHist: "Insufficient history", notRated: "Not rated",
    uncat: "Uncategorized", trendsIn: "Trends in", notConn: "Not connected", verified: "Verified", conditional: "Conditional", disabled: "Disabled", srcClass: "Source type",
    reliability: "Reliability", items: "Items", errors: "Errors", lastRun: "Last fetch", signals: "Signals", wiki: "Most viewed Wikipedia pages (per language edition, not per country)", hn: "Hacker News (tech, global)",
    theme: "Theme", dark: "Dark", light: "Light", lang: "AR", countTrends: "trends", components: "Components used", excluded: "excluded (no data)", multi: "multi-country", single: "single country",
    footer: "YusufTrend is a local build in development. No data from TikTok, Instagram, Facebook, Snapchat, X or Bing: no permitted source. Titles and links only.",
  },
};
const COMP: Record<string, [string, string]> = { G: ["Growth", "النمو"], E: ["Engagement (search volume bucket)", "التفاعل (شريحة حجم البحث)"], X: ["Cross-source presence", "الحضور عبر المصادر"], P: ["Geographic spread", "الانتشار الجغرافي"], R: ["Recency", "الحداثة"], S: ["Source reliability", "موثوقية المصدر"] };
const TIERL: Record<string, number> = { google_trends_rss: 0.7, wikipedia_pageviews: 0.85, hacker_news: 1.0 };

export default function App() {
  const [lang, setLang] = useState<Lang>((localStorage.getItem("lang") as Lang) || "ar");
  const [dark, setDark] = useState(localStorage.getItem("theme") !== "light");
  const [route, setRoute] = useState(location.hash || "#/");
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState("");
  const [q, setQ] = useState(""); const [country, setCountry] = useState(""); const [open, setOpen] = useState("");
  const t = T[lang];
  useEffect(() => { fetch("./data/snapshot.json").then((r) => r.json()).then(setData).catch((e) => setErr(String(e))); const h = () => setRoute(location.hash || "#/"); addEventListener("hashchange", h); return () => removeEventListener("hashchange", h); }, []);
  useEffect(() => { document.documentElement.lang = lang; document.documentElement.dir = lang === "ar" ? "rtl" : "ltr"; localStorage.setItem("lang", lang); }, [lang]);
  useEffect(() => { document.documentElement.classList.toggle("dark", dark); localStorage.setItem("theme", dark ? "dark" : "light"); }, [dark]);
  const ar = lang === "ar";
  const cName = (c: any) => (ar ? c.ar : c.en);
  const fmt = (s: string) => new Date(s).toLocaleString(ar ? "ar-SA" : "en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Riyadh" }) + " (Riyadh)";
  const trends = useMemo(() => (data?.trends ?? []).filter((x: any) => (!country || x.countries.includes(country)) && (!q || x.term.toLowerCase().includes(q.toLowerCase()))), [data, country, q]);
  const nav = [["#/", t.home], ["#/countries", t.countries], ["#/sources", t.sources], ["#/methodology", t.method], ["#/about", t.about]];
  const stageL = (s: string) => (s === "Insufficient history" ? t.noHist : s);
  const Card = ({ x }: { x: any }) => (
    <article className="card p-4">
      <button className="w-full text-start" onClick={() => setOpen(open === x.id + country ? "" : x.id + country)} aria-expanded={open === x.id + country}>
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-lg font-semibold" dir="auto">{x.term}</h3>
          <div className="text-end"><div className="text-2xl font-bold" style={{ color: "var(--ui-violet-text)" }}>{x.score}</div><div className="muted text-xs">{t.score}</div></div>
        </div>
        <div className="mt-2 flex flex-wrap gap-2 text-xs">
          <span className="badge">RSS · Google Trends (unofficial)</span>
          <span className="badge">{x.countries.length > 1 ? `${x.countries.length} ${t.multi}` : t.single}: {x.countries.join(", ")}</span>
          <span className="badge">{t.stage}: {stageL(x.stage)}</span>
          <span className="badge">{t.opp}: {x.opportunity === "Not rated" ? t.notRated : x.opportunity}</span>
          <span className="badge">{t.conf}: {x.confidence}</span>
          <span className="badge">{t.uncat}</span>
        </div>
        <div className="muted mt-2 text-xs">{t.updated}: {fmt(data.generated_at)}</div>
      </button>
      {open === x.id + country && (
        <div className="mt-3 space-y-3 border-t pt-3 text-sm" style={{ borderColor: "var(--ui-border)" }}>
          <div><b>{t.why}</b> (v{data.score_version})
            <ul className="mt-1 list-disc ps-5">
              {Object.keys(COMP).map((k) => <li key={k}>{COMP[k][ar ? 1 : 0]}: {x.components[k] === null ? <span className="muted">{t.excluded}</span> : x.components[k].toFixed(2)} <span className="muted">(w {data.weights[k]})</span></li>)}
            </ul>
            <div className="muted mt-1 text-xs">{t.components}: {x.components_used.join(", ")}</div></div>
          {x.news.length > 0 && <div><b>{t.news}</b><ul className="list-disc ps-5">{x.news.map((n: any) => <li key={n.url}><a href={safeUrl(n.url)} target="_blank" rel="noreferrer noopener" dir="auto">{n.title}</a> <span className="muted">({n.source})</span></li>)}</ul></div>}
          <div><b>{t.evidence}</b><ul className="list-disc ps-5">{x.evidence.slice(0, 8).map((e: any, i: number) => <li key={i} className="muted">{e.source} · {e.country} · {e.metric}: {String(e.value)}</li>)}</ul></div>
        </div>
      )}
    </article>
  );
  const Filters = () => (
    <div className="mb-4 flex flex-wrap gap-2">
      <input className="btn min-w-48 flex-1" placeholder={t.search} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t.search} />
      <select className="btn" value={country} onChange={(e) => setCountry(e.target.value)} aria-label={t.countries}>
        <option value="">{t.allCountries}</option>
        {data.countries.map((c: any) => <option key={c.iso} value={c.iso}>{cName(c)} ({c.iso})</option>)}
      </select>
    </div>
  );
  let page: any = null;
  if (err) page = <p className="warn badge">Data failed to load: {err}</p>;
  else if (!data) page = <p className="muted">...</p>;
  else if (route.startsWith("#/countries") || route.startsWith("#/country/")) {
    const iso = route.startsWith("#/country/") ? route.split("/")[2] : "";
    if (iso) {
      const c = data.countries.find((x: any) => x.iso === iso); const list = data.trends.filter((x: any) => x.countries.includes(iso)).slice(0, 30);
      page = <section><h2 className="mb-1 text-2xl font-bold">{t.trendsIn} {cName(c)}</h2>
        <p className="muted mb-4 text-sm">{t.cov}: <b>{c.coverage === "Good" ? t.good : t.basic}</b> · {t.signals}: {c.signals.join(", ")}{c.duplicate_of.length ? <span className="warn badge ms-2">duplicate feed: {c.duplicate_of.join(",")}</span> : null}</p>
        <div className="grid gap-3">{list.map((x: any) => <Card key={x.id} x={x} />)}</div></section>;
    } else {
      const regions = [...new Set(data.countries.map((c: any) => (ar ? c.regionAr : c.region)))] as string[];
      page = <section>{regions.map((r) => <div key={r} className="mb-6"><h2 className="mb-2 text-xl font-bold">{r}</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{data.countries.filter((c: any) => (ar ? c.regionAr : c.region) === r).map((c: any) =>
          <a key={c.iso} href={`#/country/${c.iso}`} className="card p-3 no-underline"><div className="font-semibold" style={{ color: "var(--ui-text)" }}>{cName(c)}</div>
            <div className="muted text-xs">{c.iso} · {c.gt_items} {t.countTrends}</div>
            <div className={"badge mt-2 inline-block " + (c.coverage === "Good" ? "" : "")}>{t.cov}: {c.coverage === "Good" ? t.good : t.basic}</div></a>)}</div></div>)}</section>;
    }
  } else if (route.startsWith("#/sources")) {
    page = <section><h2 className="mb-1 text-2xl font-bold">{t.sources}</h2><p className="muted mb-4 text-sm">{t.scopeNote}</p>
      <div className="grid gap-3">{data.sources.map((s: any) => <div key={s.id} className="card p-3 text-sm">
        <div className="flex flex-wrap items-center gap-2"><b>{s.name}</b><span className={"badge " + (s.status === "conditional" || s.status === "disabled" ? "warn" : "")}>{s.status === "verified" ? t.verified : s.status === "conditional" ? t.conditional : s.status === "disabled" ? t.disabled : t.notConn}</span>{s.class !== "-" && <span className="badge">{t.srcClass}: {s.class}</span>}{TIERL[s.id] && <span className="badge">{t.reliability}: {TIERL[s.id]}</span>}</div>
        <div className="muted mt-1">{s.terms}</div>
        {s.last_success && <div className="muted mt-1 text-xs">{t.lastRun}: {fmt(s.last_success)} · {t.items}: {s.items} · ok {s.ok} / fail {s.fail}{s.errors?.length ? ` · ${t.errors}: ${s.errors.join("; ")}` : ""}</div>}
        {s.url && <a className="text-xs" href={safeUrl(s.url)} target="_blank" rel="noreferrer noopener">{s.url}</a>}</div>)}</div>
      <h3 className="mb-2 mt-8 text-lg font-bold">{t.wiki}</h3>
      <div className="grid gap-3 md:grid-cols-3">{Object.entries<any>(data.wikipedia).slice(0, 6).map(([p, w]) => <div key={p} className="card p-3 text-sm"><b>{p}.wikipedia</b> <span className="muted text-xs">{w.date}</span><ol className="mt-1 list-decimal ps-5">{w.articles.slice(0, 5).map((a: any) => <li key={a.url}><a href={a.url} target="_blank" rel="noreferrer noopener" dir="auto">{a.title}</a> <span className="muted">{a.views.toLocaleString()}</span></li>)}</ol></div>)}</div>
      <h3 className="mb-2 mt-8 text-lg font-bold">{t.hn}</h3>
      <ol className="card list-decimal p-3 ps-8 text-sm">{data.hackernews.slice(0, 10).map((h: any) => <li key={h.id}><a href={safeUrl(h.url)} target="_blank" rel="noreferrer noopener">{h.title}</a> <span className="muted">{h.score} pts · Technology &amp; AI (source rule)</span></li>)}</ol></section>;
  } else if (route.startsWith("#/methodology")) {
    page = <section className="card max-w-3xl space-y-3 p-5 text-sm leading-7"><h2 className="text-2xl font-bold">{t.method}</h2>
      <p>Score = 100 x (0.30 G + 0.15 E + 0.20 X + 0.10 P + 0.15 R + 0.10 S). G growth, E engagement, X cross-source presence, P geographic spread, R recency (exp(-age/12h)), S source reliability (Official 1.0, Public data 0.85, RSS 0.7, third-party 0.5, manual 0.4).</p>
      <p>{ar ? "أي مكوّن لا توجد له بيانات يُستبعد وتُعاد معايرة الأوزان. اليوم النمو (G) مستبعد لأنه لا يوجد تاريخ لقطات بعد، والحضور عبر المصادر (X) مستبعد ما لم يظهر المصطلح في عائلتي مصدر مستقلتين." : "A component with no data is excluded and the weights are renormalized. Today growth (G) is excluded because there is no snapshot history yet, and cross-source (X) is excluded unless a term appears in two independent source families."}</p>
      <p>{ar ? "المراحل (ناشئ، صاعد، فيروسي، ذروة، هابط، مؤرشف) ودرجة فرصة المحتوى تحتاج لقطتين على الأقل، لذلك تظهر الآن: تاريخ غير كافٍ / غير مصنّف. لا نخمّن." : "Lifecycle stages and the content opportunity rating need at least two snapshots, so they show Insufficient history / Not rated now. We do not guess."}</p>
      <p>{ar ? "التصنيف: لا يوجد مصدر تصنيف موثّق، لذا الترندات غير مصنّفة (باستثناء Hacker News: تقنية). لا نصف ترندًا بأنه محلي لدولة إلا إذا ظهر في قائمة تلك الدولة." : "Categories: no verified category source, so trends are Uncategorized (except Hacker News: Technology). A trend is shown under a country only if it appeared in that country's feed."}</p>
      <p>{ar ? "أرقام التفاعل هي شرائح تقريبية من Google Trends (مثل 200+)، وليست أعدادًا دقيقة." : "Engagement values are Google Trends approximate buckets (for example 200+), not exact counts."}</p></section>;
  } else if (route.startsWith("#/about")) {
    page = <section className="card max-w-3xl space-y-3 p-5 text-sm leading-7"><h2 className="text-2xl font-bold">{t.about}</h2>
      <p>YusufTrend - Global Trend Intelligence Platform. Brand owner: Yusuf Ezzat. {ar ? "نسخة محلية تجريبية، غير منشورة." : "Local development build, not published."}</p>
      <p><b>Privacy:</b> {ar ? "هذه النسخة لا تجمع بيانات شخصية، ولا تستخدم ملفات تعريف ارتباط للتتبع. تفضيل اللغة والمظهر يُحفظ في متصفحك فقط." : "This build collects no personal data and uses no tracking cookies. Language and theme preferences stay in your browser."}</p>
      <p><b>Terms:</b> {ar ? "المحتوى عناوين وروابط من مصادر عامة مع نسبة المصدر. Google Trends RSS مصدر غير رسمي وقد يتوقف. المعلومات للاستخدام العام وليست نصيحة." : "Content is titles and links from public sources, with attribution. Google Trends RSS is an unofficial feed and may stop. Information is general, not advice."}</p>
      <p className="muted">{ar ? "لم يُجرَ فحص علامة تجارية رسمي للاسم." : "No official trademark search has been done for the name."}</p></section>;
  } else {
    page = <Discover data={data} lang={lang} fmt={fmt} />;
  }
  return (
    <div className="mx-auto max-w-6xl px-4 pb-16">
      <header className="flex flex-wrap items-center justify-between gap-3 py-4">
        <a href="#/" className="flex items-center gap-3 no-underline">
          <img src="./icon-only-on-black.png" alt="" width={44} height={40} className="rounded-lg" style={{ background: "#000" }} />
          <div><div className="text-xl font-bold" style={{ color: "var(--ui-text)" }}>YusufTrend</div><div className="muted text-xs">{t.tag}</div></div>
        </a>
        <div className="flex gap-2"><button className="btn" aria-pressed={dark} onClick={() => setDark(!dark)}>{t.theme}: {dark ? t.dark : t.light}</button><button className="btn" onClick={() => setLang(ar ? "en" : "ar")}>{t.lang}</button></div>
      </header>
      <nav className="mb-6 flex flex-wrap gap-2 text-sm" aria-label="main">{nav.map(([h, l]) => <a key={h} href={h} className="btn no-underline" aria-pressed={route === h || (h === "#/countries" && route.startsWith("#/country"))}>{l}</a>)}</nav>
      {page}
      <footer className="muted mt-12 border-t pt-4 text-xs" style={{ borderColor: "var(--ui-border)" }}>{t.footer}</footer>
    </div>
  );
}
