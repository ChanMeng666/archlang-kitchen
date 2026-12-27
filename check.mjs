import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { compile, describe, lint } from '@chanmeng666/archlang';
import { makeReport } from './report.mjs';
import { study } from './layout.mjs';
import { recommend } from './strategies.mjs';
import { parsePoint, readService } from './service.mjs';

const file = new URL('galley.arch', import.meta.url);
const input = readFileSync(file, 'utf8');
const { rows, choices, door } = study(input, 3100);
assert.equal(rows.length, 41);
assert.equal(rows.filter((row) => row.pass).length, 28);
assert.equal(door.hinge.x, 3550);
assert.equal(door.leafEnd.y, 900);
for (const row of rows) {
  // Independent check. The sink spans [1500,2300) and the dishwasher spans [x,x+600).
  const blocked = row.x < 2300 && row.x + 600 > 1500;
  assert.equal(row.pass, !blocked);
  assert.equal(row.measured, blocked ? 750 : 1000);
  assert.deepEqual(row.codes, blocked ? ['W_FURN_CLEAR_FRONT'] : []);
  assert.equal(row.text, input.replace('at (1500,1450)', 'at (' + row.x + ',1450)'));
  assert.equal(compile(row.text).errors.length, 0);
  assert.equal(lint(row.text).length, blocked ? 1 : 0);
  assert.equal(readService(row.text, 3100).offset, Math.abs(row.x + 300 - 3100));
}
assert.deepEqual(
  choices.slice(0, 3).map((o) => o.x),
  [900, 2800, 2300],
);
assert.equal(recommend(rows, (r) => Math.abs(3200 - r.x)).x, 3200);
assert.equal(
  recommend(rows, () => null),
  null,
);
assert.equal(recommend(rows, (r) => Math.abs(1500 - r.x)).x, 900);
assert.equal(
  recommend(rows, (r) => {
    r.x = -10;
    return 0;
  }).x,
  900,
);
const sample = { text: '</script><h1>test</h1>' };
const report = makeReport(sample);
assert.ok(!report.includes(sample.text));
assert.deepEqual(
  JSON.parse(report.match(/<script id="data" type="application\/json">(.+?)<\/script>/)[1]),
  sample,
);
console.log('OK 41 positions, 28 passes, literal edits, independent geometry, rankings.');
const missing = study(input, null);
assert.ok(missing.rows.every((row) => row.offset === null));
assert.deepEqual(
  missing.choices.slice(0, 3).map((o) => o.x),
  [900, null, null],
);
const impossible = study(input.replace('front 1000', 'front 2000'), 3100);
assert.ok(impossible.choices.every((o) => o.x === null));
for (const [target, count] of [
  [750, 41],
  [751, 28],
]) {
  assert.equal(
    study(input.replace('front 1000', 'front ' + target), 3100).rows.filter((r) => r.pass).length,
    count,
  );
}
assert.throws(() => study(input, 99), /outside/);
assert.throws(() => study(input.replace(' clear front 1000', ''), 3100), /explicit/);
assert.throws(() => study(input.replace('size 4800x2150', 'size 4700x2150'), 3100));
assert.throws(() => study(input.replace('rotate 180', 'rotate 90'), 3100));
assert.throws(() => study(input.replace('at (1500,1450)', 'at (4200,1450)'), 3100));
assert.throws(() => study('plan "', 3100));
const chosen = readFileSync(new URL('balanced.arch', import.meta.url), 'utf8');
assert.equal(chosen, rows.find((r) => r.x === 2300).text);
assert.equal(describe(chosen).furniture.find((f) => f.id === 'sink').clear.front.measured, 1000);
assert.equal(readService(chosen, 3100).offset, 500);
assert.equal(parsePoint(), null);
assert.equal(parsePoint('3100'), 3100);
for (const x of ['', 'abc', '3100.5', '3100.0000000000001', '9'.repeat(60000)]) {
  assert.throws(() => parsePoint(x), { message: 'Supply point must be in integer millimetres.' });
}
assert.equal(readService(chosen, 100).offset, 2500);
assert.equal(readService(chosen, 4700).offset, 2100);
assert.throws(() => readService(chosen, 99), { message: 'Supply point outside the lower wall.' });
assert.throws(() => readService(chosen, 4701), /outside/);
assert.throws(() => readService(chosen, 3100.5), /integer millimetres/);
assert.equal(readFileSync(file, 'utf8'), input);
console.log(
  'OK missing data, infeasible and exact limits, rejection cases, exported solution, unchanged input.',
);

function cli(...args) {
  const result = spawnSync(process.execPath, args, {
    cwd: new URL('.', import.meta.url),
    encoding: 'utf8',
  });
  if (result.error) throw result.error;
  return result;
}

function failsWith(args, message) {
  const result = cli(...args);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.equal(result.stderr, message + '\n');
}

const dir = mkdtempSync(join(tmpdir(), 'kitchen-'));
const broken = join(dir, 'broken.arch');
const existing = join(dir, 'existing.html');
writeFileSync(broken, 'plan "厨房" {\r\n  @\r\n}');
writeFileSync(existing, 'keep me');
for (const script of ['service.mjs', 'kitchen.mjs']) {
  const result = cli(script, 'balanced.arch', '-');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  const data = JSON.parse(result.stdout);
  assert.equal(data.pointX, null);
  if (script === 'service.mjs') assert.deepEqual(data, { center: 2600, pointX: null, offset: null });
  else assert.ok(data.rows.length === 41 && data.rows.every((row) => row.offset === null));
  failsWith([script, broken, '3100'], `${broken}:2:3: Unexpected character "@"`);
}
failsWith(
  ['kitchen.mjs', 'galley.arch', '3100', existing],
  `Output file already exists. Choose a new name for ${existing}.`,
);
assert.equal(readFileSync(existing, 'utf8'), 'keep me');
console.log('OK command-line supply points, one-line diagnostics and exclusive report creation.');
