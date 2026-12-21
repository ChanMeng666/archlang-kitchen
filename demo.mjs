import { readFileSync, writeFileSync } from 'node:fs';
import { study } from './layout.mjs';
import { makeReport } from './report.mjs';

const demo = new URL('index.html', import.meta.url);
const sample = readFileSync(new URL('galley.arch', import.meta.url), 'utf8');
const html = makeReport(study(sample, 3100));
if (process.argv.includes('--check')) {
  if (readFileSync(demo, 'utf8') !== html)
    throw new Error('Report changed. Run npm run demo and review index.html.');
  console.log('OK offline report is current.');
} else {
  writeFileSync(demo, html, 'utf8');
  console.log('Open index.html in a browser.');
}
