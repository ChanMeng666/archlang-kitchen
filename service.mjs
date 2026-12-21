// Independent reader. Needs only a standard plan and a project-supplied coordinate.
import { resolvePlan } from '@chanmeng666/archlang';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export function readService(source, pointX) {
  const { ir, levels, diagnostics } = resolvePlan(source);
  if (!ir || levels?.length || diagnostics.some((d) => d.severity === 'error') || ir.units !== 'mm')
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
  if (pointX != null && (!Number.isSafeInteger(pointX) || pointX < inset || pointX > b.x - inset))
    throw new Error('Supply point outside the lower wall.');
  const center = dw.at.x + dw.size.w / 2;
  return { center, pointX: pointX ?? null, offset: pointX == null ? null : Math.abs(center - pointX) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [, , file, x] = process.argv;
  if (!file) throw new Error('node service.mjs input.arch [point-x-mm]');
  console.log(JSON.stringify(readService(readFileSync(file, 'utf8'), x == null ? null : Number(x))));
}
