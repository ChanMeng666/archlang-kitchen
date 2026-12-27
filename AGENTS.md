# AGENTS.md

An offline kitchen study built on the public `@chanmeng666/archlang` package. README.md explains the
study; CONTRIBUTING.md has the change steps and the checks.

## Cloud sessions

- Attach this repository alone; no sibling checkout, secrets or network service is needed.
- Setup: `npm ci --ignore-scripts`. Check: `npm test` (CI runs it on Node 22 and 24, plus
  `node service.mjs balanced.arch 3100`).
- `report.html` is the hand-written template. `npm run demo` generates only `index.html`.
  Both files are committed. Keep local reports (`*.html`) out of git.
  Re-capturing `docs/kitchen.png` needs a Chromium (`npx -y playwright
  install chromium` if the session has none) at a 1340 x 962 viewport, as CONTRIBUTING.md says.
- Use pull requests; merge after CI is green.
