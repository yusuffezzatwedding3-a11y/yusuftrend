# YusufTrend

> Local build v0.2 (filters baseline). Not published. No repo, no deployment, no accounts yet.

## العربية

**YusufTrend** منصة لاكتشاف الترندات من مصادر حقيقية وموثّقة، بواجهة عربية (RTL) وإنجليزية. هذا الإصدار يعمل محليًا فقط ولا يعرض أي بيانات مختلقة.

- المصادر المتصلة اليوم: Google Trends "Trending now" RSS (غير رسمي، له مفتاح إيقاف)، Wikipedia Pageviews، Hacker News.
- باقي المنصات (TikTok وInstagram وX وغيرها) **غير متصلة** وتظهر معطّلة ولا تعرض أي بيانات.
- الفلاتر: الدول والمناطق، المصادر، النوع، التصنيف، الوقت، الشعبية، البحث العربي/الإنجليزي مع توحيد الإملاء، حفظ الفلاتر في متصفحك فقط.
- الفلاتر التي تحتاج بيانات أكثر (دورة الحياة، الزخم، معدل النمو) معطّلة ومعلّمة بوضوح.

### التشغيل المحلي
```
npm install
npm run collect   # يجلب البيانات الحقيقية (يحتاج إنترنت)، بطيء عمدًا بسبب حدود المعدل
npm run score     # يبني public/data/snapshot.json
npm test          # 21 اختبارًا لمنطق الفلاتر
npm run dev       # أو: npm run build
```
قبل أي جلب علني: ضع جهة اتصال حقيقية في User-Agent داخل `collectors/run.ts` (حاليًا "contact pending").

## English

**YusufTrend** discovers trends from real, documented sources, with Arabic (RTL) and English UI. This version runs locally only and shows no fabricated data.

- Connected today: Google Trends "Trending now" RSS (unofficial, with a kill switch), Wikipedia Pageviews, Hacker News.
- Other platforms (TikTok, Instagram, X, etc.) are **not connected**: shown disabled, never with data.
- Filters: countries and regions, sources, item type, category, time, popularity, Arabic/English search with spelling normalization, saved filters (this browser only).
- Filters that need more history (lifecycle, momentum, growth rate) are disabled and labeled.

### Run locally
```
npm install
npm run collect   # fetches real data (needs internet), throttled on purpose
npm run score     # builds public/data/snapshot.json
npm test          # 21 filter-logic tests
npm run dev       # or: npm run build
```
Before any public collection: put a real contact in the User-Agent in `collectors/run.ts` (currently "contact pending").

> Generated data (`data/`, `public/data/`) is not committed (see docs/REPO-PLAN.md). Run `npm run collect` then `npm run score` before `npm test` or `npm run dev`. / البيانات المولّدة غير مرفوعة: شغّل collect ثم score أولًا.

## Docs
`docs/ARCHITECTURE.md`, `docs/DATA-SOURCES.md`, `docs/IMPLEMENTED-FILTERS.md`, `docs/FILTERS-NEEDING-MORE-DATA.md`, `docs/ADDING-NEW-FILTERS.md`, `docs/REPO-PLAN.md`, `docs/ACTIONS-PLAN.md`, `docs/DEPLOYMENT-PLAN.md`, `docs/ROADMAP.md`, `docs/GOOGLE-TRENDS-RSS-RISK.md`, `docs/SECURITY-REVIEW.md`, `docs/PENDING-DECISIONS.md`, `docs/ISSUES-FOUND.md`, `docs/TEST-RESULTS.md`.

## Brand
The official logo is never altered. Only the exact icon crop on its original black tile is used in the header. No trademark claims are made. License: MIT for code (see LICENSE; takes effect only on publish). The logo and brand name are NOT covered by the license. Collected data stays under each source's own terms.
