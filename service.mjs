// Independent reader. Needs only a standard plan and a project-supplied coordinate.
import { diagnosticToJson, resolvePlan } from '@chanmeng666/archlang';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const pointError = 'Supply point must be in integer millimetres.';

export function parsePoint(x) {
  if (x == null || x === '-') return null;
  // Check the decimal text before Number can round a tiny fraction away.
  if (!/^[+-]?\d+(?:\.0+)?$/.test(x.trim())) throw new Error(pointError);
  const pointX = Number(x);
  if (!Number.isSafeInteger(pointX)) throw new Error(pointError);
  return pointX;
}

export function readService(source, pointX) {
  const { ir, levels, diagnostics } = resolvePlan(source);
  const error = diagnostics.find((d) => d.severity === 'error');
  if (error) throw new Error(error.message, { cause: diagnosticToJson(source, error) });
  if (!ir || levels?.length || ir.units !== 'mm')
    throw new Error('Expected one valid plan in mm, with no level blocks.');
  const [wall] = ir.walls;
  const devices = ir.elements.filter((e) => e.kind === 'furniture' && e.id === 'dw');
  const dw = devices[0];
  if (
    devices.length !== 1 ||
    dw.category !== 'dishwasher' ||
    dw.rotate !== 180 ||
    ir.walls.length !== 1 ||
    !wall.closed ||
    wall.arcs?.some(Boolean) ||
    wall.points.length !== 4
  )
    throw new Error('Expected dw facing up, with one straight rectangular perimeter.');
  const [a, b, c, d] = wall.points,
    inset = wall.thickness / 2;
  if (
    a.x !== 0 ||
    a.y !== 0 ||
    b.y !== 0 ||
    c.x !== b.x ||
    c.y !== d.y ||
    d.x !== 0 ||
    dw.at.y + dw.size.h !== c.y - inset ||
    dw.at.x < inset ||
    dw.at.x + dw.size.w > b.x - inset
  )
    throw new Error('The device must be on the inside face of the lower wall.');
  if (pointX != null && !Number.isSafeInteger(pointX)) throw new Error(pointError);
  if (pointX != null && (pointX < inset || pointX > b.x - inset))
    throw new Error('Supply point outside the lower wall.');
  const center = dw.at.x + dw.size.w / 2;
  return { center, pointX: pointX ?? null, offset: pointX == null ? null : Math.abs(center - pointX) };
}

// A diagnostic can quote a long token or a line break from the input.
function oneLine(text) {
  const short = text.length > 300 ? text.slice(0, 300) + '…' : text;
  return short.replaceAll(/[\r\n\u2028\u2029]/g, ' ');
}

// Both commands read the same plan and optional connection coordinate.
export function runCli(usage, maxArgs, run) {
  const [, , file, x, out] = process.argv;
  try {
    if (!file || process.argv.length > maxArgs + 2) throw new Error(usage);
    const pointX = parsePoint(x);
    run(readFileSync(file, 'utf8'), pointX, out);
  } catch (error) {
    const { line, col } = error.cause ?? {};
    const location = line == null || col == null ? '' : `:${line}:${col}`;
    const prefix = error.cause ? `${oneLine(file)}${location}: ` : '';
    console.error(prefix + oneLine(error.message));
    process.exitCode = 1;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  runCli('node service.mjs input.arch [point-x-mm|-]', 2, (source, pointX) => {
    console.log(JSON.stringify(readService(source, pointX)));
  });
}
