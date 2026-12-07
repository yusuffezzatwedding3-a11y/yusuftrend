import { writeFileSync, readFileSync, mkdirSync } from "node:fs";
import { COUNTRIES } from "./countries.js";
const cfg = JSON.parse(readFileSync(new URL("./config.json", import.meta.url), "utf8"));
// Contact policy: set YUSUFTREND_CONTACT (an email or URL owned by the project) before any public or scheduled run.
// Local runs use a placeholder. Never hardcode a personal address here.
const CONTACT = process.env.YUSUFTREND_CONTACT || "contact pending";
if (process.env.CI && CONTACT === "contact pending") { console.error("YUSUFTREND_CONTACT must be set for CI runs"); process.exit(1); }
const UA = `YusufTrend/0.2 (non-commercial; ${CONTACT})`;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function get(url: string, tries = 2): Promise<string> {
  for (let i = 0; i < tries; i++) {
    const r = await fetch(url, { headers: { "user-agent": UA } });
    if (r.status === 429) { const ra = Number(r.headers.get("retry-after") || 8); await sleep(ra * 1000); continue; }
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.text();
  }
  throw new Error("HTTP 429 (rate limited)");
}
const dec = (s: string) => s.replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#39;|&apos;/g, "'");
const tag = (s: string, t: string) => { const m = s.match(new RegExp(`<${t}>([\\s\\S]*?)</${t}>`)); return m ? dec(m[1].trim()) : ""; };

type Src = { id: string; items: number; ok: number; fail: number; errors: string[]; started: string; finished: string; enabled: boolean };
const runs: Record<string, Src> = {};
const mk = (id: string, enabled: boolean): Src => (runs[id] = { id, items: 0, ok: 0, fail: 0, errors: [], started: new Date().toISOString(), finished: "", enabled });

// Google Trends RSS (unofficial feed, flagged)
const gt: Record<string, any[]> = {};
{
  const s = mk("google_trends_rss", !cfg.killSwitch.googleTrendsRss);
  if (s.enabled) for (const c of COUNTRIES) {
    try {
      const xml = await get(`https://trends.google.com/trending/rss?geo=${c.iso}`);
      gt[c.iso] = xml.split("<item>").slice(1).map((it) => ({
        term: tag(it, "title"), traffic: tag(it, "ht:approx_traffic"), published: tag(it, "pubDate"),
        news: it.split("<ht:news_item>").slice(1, 3).map((n) => ({ title: tag(n, "ht:news_item_title"), url: tag(n, "ht:news_item_url"), source: tag(n, "ht:news_item_source") })),
      }));
      s.ok++; s.items += gt[c.iso].length;
    } catch (e: any) { s.fail++; s.errors.push(`${c.iso}: ${e.message}`); }
    await sleep(1500);
  }
  s.finished = new Date().toISOString();
}

// Wikipedia top pages per language edition (global per language, NOT per country)
const wiki: Record<string, any> = {};
{
  const s = mk("wikipedia_pageviews", !cfg.killSwitch.wikipedia);
  const d = new Date(Date.now() - 2 * 86400000); const ymd = `${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, "0")}/${String(d.getUTCDate()).padStart(2, "0")}`;
  const projects = [...new Set(COUNTRIES.map((c) => c.wikiProject!))];
  if (s.enabled) for (const p of projects) {
    try {
      const j = JSON.parse(await get(`https://wikimedia.org/api/rest_v1/metrics/pageviews/top/${p}.wikipedia/all-access/${ymd}`));
      const arts = j.items[0].articles.filter((a: any) => !/^(Main_Page|Special:|Wikipedia:|Portal:|Help:|Spécial:|Spezial:|Especial:|Speciale:|特別:|특수:|خاص:|الصفحة_الرئيسية|الصفحة_الرئيسة|Hauptseite|Wikipédia:|Accueil|Pagina_principale|Portada|Hoofdpagina|Ana_Sayfa|メインページ|대문|Halaman_Utama|Página_principal|मुख्य_पृष्ठ|صفحہ_اول|Laman_Utama)/.test(a.article) && !a.article.includes(":") && !/^(-|–)$/.test(a.article)).slice(0, 15);
      wiki[p] = { date: ymd.replaceAll("/", "-"), articles: arts.map((a: any) => ({ title: a.article.replaceAll("_", " "), views: a.views, rank: a.rank, url: `https://${p}.wikipedia.org/wiki/${encodeURIComponent(a.article)}` })) };
      s.ok++; s.items += arts.length;
    } catch (e: any) { s.fail++; s.errors.push(`${p}: ${e.message}`); }
    await sleep(1500);
  }
  s.finished = new Date().toISOString();
}

// Hacker News
let hn: any[] = [];
{
  const s = mk("hacker_news", !cfg.killSwitch.hackerNews);
  if (s.enabled) try {
    const ids: number[] = JSON.parse(await get("https://hacker-news.firebaseio.com/v0/topstories.json")).slice(0, 20);
    for (const id of ids) { const it = JSON.parse(await get(`https://hacker-news.firebaseio.com/v0/item/${id}.json`)); hn.push({ id, title: it.title, score: it.score, comments: it.descendants, url: it.url || `https://news.ycombinator.com/item?id=${id}`, time: new Date(it.time * 1000).toISOString() }); await sleep(150); }
    s.ok++; s.items = hn.length;
  } catch (e: any) { s.fail++; s.errors.push(e.message); }
  s.finished = new Date().toISOString();
}
mk("gdelt", false).enabled = false; mk("youtube_data_api", false).enabled = false;

mkdirSync(new URL("../data", import.meta.url), { recursive: true });
writeFileSync(new URL("../data/raw.json", import.meta.url), JSON.stringify({ collected_at: new Date().toISOString(), runs, gt, wiki, hn }, null, 1));
console.log(Object.values(runs).map((r) => `${r.id}: enabled=${r.enabled} ok=${r.ok} fail=${r.fail} items=${r.items} ${r.errors.slice(0, 3).join("; ")}`).join("\n"));
