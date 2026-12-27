import { writeFileSync } from 'node:fs';
import { makeReport } from './report.mjs';
import { study } from './layout.mjs';
import { runCli } from './service.mjs';

runCli('node kitchen.mjs galley.arch [point-x-mm|-] [new-report.html]', 3, (source, pointX, out) => {
  const data = study(source, pointX);
  if (out != null) {
    if (!/\.html$/i.test(out)) throw new Error('Choose a new .html output file.');
    try {
      writeFileSync(out, makeReport(data), { flag: 'wx' });
    } catch (error) {
      if (error.code === 'EEXIST')
        throw new Error(`Output file already exists. Choose a new name for ${out}.`);
      throw error;
    }
  }
  console.log(JSON.stringify({ ...data, rows: data.rows.map(({ svg, text, ...row }) => row) }, null, 2));
});
