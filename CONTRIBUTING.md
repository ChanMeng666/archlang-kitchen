# Contributing to ArchLang Kitchen

A small scoring function is a good first change. Start with the [worked example](README.md#add-a-ranking-in-one-function). Keep project preferences in this repository and use only the public ArchLang package exports.

1. Install Node.js 22 or later, then run `npm ci --ignore-scripts` and `npm test`.
2. Change the smallest relevant file. Include a passing case and a case that should fail or remain unknown. Use original plans you can share.
3. Use `node kitchen.mjs galley.arch 3100 local.html` to make a new report. Inspect both languages and check the downloaded source with `node service.mjs`. The test command compares the shipped report to the current generator.
4. When the example intentionally changes, run `npm run demo` to regenerate `index.html`, inspect the result and rerun `npm test`. Edit the template or generator for changes to the interface.
5. Open a pull request explaining which position you expected, what you measured and which inputs remain unsupported. Keep personal floor plans, local reports and credentials out of the change.

The screenshot in `docs/kitchen.png` shows the bundled example with English selected and Balanced active, captured in a 1340 × 962 Chromium viewport. Update it when the example changes visually.
