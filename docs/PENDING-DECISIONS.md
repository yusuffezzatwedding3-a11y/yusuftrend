# Pending requirements and decisions
| # | Item | Why needed | Mandatory now? |
|---|---|---|---|
| 1 | GitHub account/org and use of a public repo named YusufTrend | Host code, review, releases, run collection | No. Deferrable until you want to publish or schedule data |
| 2 | Enable GitHub Actions | Scheduled collection and CI | No. Needs item 1 |
| 3 | Cloudflare account (Pages Free) | Free hosting | No. Needs item 1 for automated deploy |
| 4 | YouTube Data API key | Regional video trends | No. Deferrable; adds a second source |
| 5 | Google Trends RSS: kept CONDITIONAL with kill switch (user delegated 02:48, local only). Public-launch acceptance still his call; | Main per-country search signal | Only before public launch. Local use continues with the label and kill switch |
| 6 | Logo files: approved vector/PNG with transparent background | Current logo is a JPEG with a baked-in black background, so only the icon on its black tile is used | No. Needed for a clean light-mode/header brand |
| 7 | License: DECIDED (best practice, user delegated 02:48) | MIT for code. Why: simplest permissive standard, fits a free open project, no patent or copyleft complexity. Logo, brand name and collected data are excluded (data keeps each source's terms). LICENSE file exists locally; it takes effect only when published | Done locally; no action needed |
| 8 | Contact for User-Agent: POLICY DECIDED, value still needed | Collector reads env YUSUFTREND_CONTACT; local runs use the placeholder "contact pending"; CI runs refuse to start without it. No email invented. He must supply a project-owned email or URL later | Value needed before any public or scheduled collection |
| 9 | Custom domain | Optional | No |
