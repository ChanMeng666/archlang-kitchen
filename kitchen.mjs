import { readFileSync, writeFileSync } from 'node:fs';
import { makeReport } from './report.mjs';
import { study } from './layout.mjs';

const [, , file, point, out] = process.argv;
if (!file) throw new Error('node kitchen.mjs galley.arch [point-x-mm|-] [new-report.html]');
const data = study(readFileSync(file, 'utf8'), point == null || point === '-' ? null : Number(point));
if (out) {
  if (!/\.html$/i.test(out)) throw new Error('Choose a new .html output file.');
  writeFileSync(out, makeReport(data), { flag: 'wx' });
}
console.log(JSON.stringify({ ...data, rows: data.rows.map(({ svg, text, ...row }) => row) }, null, 2));
