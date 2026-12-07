# Repository plan (nothing created)
- Name: `YusufTrend` (proposed). Visibility: public, because free Actions minutes and Cloudflare Pages Free fit that setup (Phase 2 hosting report). Needs the user's decision on account/org.
- Layout: `collectors/ src/ tests/ docs/ public/ .github/` (workflows added only after approval), root: README, CHANGELOG, .gitignore, package files. License file pending a decision.
- Branching: `main` is protected and always deployable. Work on `feat/*`, `fix/*`, `data/*` branches. Pull request required, tests must pass, at least the owner approves. No force-push to main.
- Data commits: generated snapshot only from a bot workflow on a separate `data` branch or artifact, so history stays reviewable (decide before enabling Actions).
- Releases: semantic versions (0.x until public launch), tag `vX.Y.Z`, notes from CHANGELOG. First tag would be `v0.2.1`.
- Never commit: keys, tokens, .env, the user's original logo files unless the user approves licensing/visibility of them in a public repo.
