# Future GitHub Actions plan (NOT enabled, no workflow file exists)
1. `ci.yml` on pull requests: `npm ci`, `npm test`, `npm run build`. Read-only permissions.
2. `collect.yml` on a schedule (proposed every 3 hours, 8 deploys/day max): run collectors with throttling, run score, run tests on the output, publish static files. A failed source must not wipe good data.
3. `deploy.yml`: upload `dist` to Cloudflare Pages (needs Cloudflare account and two repository secrets, API token and account ID, stored only as GitHub secrets).
Rules: least-privilege `permissions:`, pin action versions, no secrets in logs, concurrency group so runs do not overlap, kill switch via config.json, cost 0 on public repos per GitHub billing docs (Phase 2). Unknown: whether Direct Upload counts against Cloudflare's 500 builds/month (to verify with an account).
Status: waiting for the user's approval of GitHub use and Actions.
