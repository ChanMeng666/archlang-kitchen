import { readFileSync } from 'node:fs';

const template = readFileSync(new URL('report.html', import.meta.url), 'utf8');

export function makeReport(study) {
  // A plan can contain text that looks like an HTML closing tag or a replacement token.
  const json = JSON.stringify(study).replaceAll('<', '\\u003c');
  return template.replace('/*DATA*/', () => json);
}
