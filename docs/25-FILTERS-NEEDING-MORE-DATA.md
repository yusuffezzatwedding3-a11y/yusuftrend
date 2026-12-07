# Filters needing more data (shown disabled in the UI, not faked)
- Lifecycle stage, momentum, growth rate, velocity: need 2+ snapshots. history_snapshots = 0 today.
- Hourly/weekly/monthly trend windows: only one snapshot exists. Relative windows to the last update are enabled instead.
- Subcategories: no verified source. Categories exist only by source rule.
- Content format (video/article/image): no source gives it.
- Content opportunity High/Medium/Low: depends on lifecycle.
- Trend language: Google Trends RSS has no language field.
- Platform filters for TikTok, Instagram, Facebook, Snapchat, Bing, X, Reddit, Threads, Pinterest, YouTube, GDELT: not connected. Need user approvals (keys/accounts) or are rate-limited or not offered free.
- Cross-source shared items: 0 today. The filter works but returns empty until sources overlap.
