import { compile, describe, resolvePlan, doorLeaves, lint } from '@chanmeng666/archlang';
import { readService } from './service.mjs';
import { strategies, recommend } from './strategies.mjs';

function requireFact(value, message) {
  if (!value) throw new Error(message);
}

// This tool serves one galley type. Reject unsupported objects and use only the
// package's public resolved geometry. Never guess at an arbitrary source edit.
function readPlan(source) {
  const result = compile(source);
  const [error] = result.errors;
  if (error) throw new Error(error.message, { cause: error });
  requireFact(result.svg, 'Compile failed.');
  const facts = describe(source),
    { ir, levels } = resolvePlan(source);
  requireFact(facts.ok && ir && !levels?.length && ir.units === 'mm', 'Single plan in mm required.');
  const room = ir.elements.filter((e) => e.kind === 'room');
  const [wall] = ir.walls,
    { w, h } = room[0]?.size ?? {};
  const border = wall?.thickness / 2;
  requireFact(
    room.length === 1 &&
      room[0].at?.x === 0 &&
      room[0].at?.y === 0 &&
      facts.rooms[0].uses?.includes('kitchen') &&
      facts.rooms[0].floor_polygon.length === 4 &&
      wall?.points[2]?.x === w &&
      wall?.points[2]?.y === h &&
      border === 100 &&
      w >= 1800 &&
      w <= 7200 &&
      h >= 1500 &&
      h <= 4000 &&
      ir.elements.every((e) => ['room', 'wall', 'door', 'window', 'furniture'].includes(e.kind)),
    'Unsupported room, scale or object. Use one rectangular galley like galley.arch.',
  );
  const doors = ir.elements.filter((e) => e.kind === 'door');
  const windows = ir.elements.filter((e) => e.kind === 'window');
  requireFact(
    doors.length === 1 &&
      doors[0].at.y === 0 &&
      doors[0].at.x - doors[0].width / 2 >= 0 &&
      doors[0].width + border <= h - 700 &&
      windows.length === 1 &&
      windows[0].at.y === h &&
      windows[0].sill >= 1100,
    'Expected a top door and a high window on the lower wall.',
  );
  const leaves = doorLeaves(doors[0]);
  requireFact(
    leaves.length === 1 &&
      leaves[0].leafEnd.y === doors[0].width &&
      leaves[0].hinge.y === 0 &&
      leaves[0].farJamb.y === 0,
    'Expected one inward door.',
  );
  const items = ir.elements
    .filter((e) => e.kind === 'furniture')
    .map((e) => ({
      id: e.id,
      kind: e.category,
      x: e.at.x,
      y: e.at.y,
      w: e.size.w,
      h: e.size.h,
      turn: e.rotate ?? 0,
    }));
  const sink = items.find((f) => f.id === 'sink'),
    dw = items.find((f) => f.id === 'dw');
  requireFact(
    sink?.kind === 'kitchen_sink' &&
      dw?.kind === 'dishwasher' &&
      dw.w === 600 &&
      dw.h === 600 &&
      items.length <= 16 &&
      items.every(
        (f) =>
          f === dw ||
          (['counter', 'stove', 'kitchen_sink'].includes(f.kind) &&
            f.y === border &&
            f.h === 600 &&
            f.turn === 0 &&
            f.x >= border &&
            f.x + f.w <= doors[0].at.x - doors[0].width / 2),
      ),
    'Use a fixed upper run and a 600 mm dishwasher on the lower wall.',
  );
  const clear = facts.furniture.find((f) => f.id === 'sink')?.clear?.front;
  requireFact(
    Number.isSafeInteger(clear?.declared) && clear.declared > 0 && Number.isFinite(clear.measured),
    'Missing explicit sink clear front or measurement.',
  );
  return {
    w,
    h,
    border,
    items,
    sink,
    dw,
    clear,
    door: leaves[0],
    window: { x: windows[0].at.x, w: windows[0].width },
    svg: result.svg,
    warnings: [...new Set([...result.warnings, ...lint(source)].map((w) => w.code))],
  };
}

export function study(source, pointX) {
  const base = readPlan(source);
  readService(source, pointX);
  const { w, h, border, items, sink, dw, door, window } = base;
  const pattern =
    /^( *furniture id=dw dishwasher at \()(\d+)(,\d+\) size 600x600 rotate 180[ \t]*\r?)$/gm;
  const matches = [...source.matchAll(pattern)];
  requireFact(
    matches.length === 1 && Number(matches[0][2]) === dw.x,
    'Use one literal dw line as in galley.arch. No generated placements.',
  );
  const start = matches[0].index + matches[0][1].length;
  const positions = new Set([dw.x]);
  for (let x = border; x <= w - border - dw.w; x += 100) positions.add(x);
  const rows = [...positions]
    .sort((a, b) => a - b)
    .map((x) => {
      const text =
        x === dw.x ? source : source.slice(0, start) + x + source.slice(start + matches[0][2].length);
      const plan = x === dw.x ? base : readPlan(text);
      const { center, offset } = readService(text, pointX);
      requireFact(
        plan.dw.x === x &&
          plan.dw.y === dw.y &&
          JSON.stringify(plan.items.filter((i) => i.id !== 'dw')) ===
            JSON.stringify(items.filter((i) => i.id !== 'dw')),
        'The edit changed other furniture or missed its target.',
      );
      const { declared, measured } = plan.clear;
      const pass = plan.warnings.length === 0 && measured >= declared;
      return {
        x,
        center,
        move: Math.abs(dw.x - x),
        offset,
        declared,
        measured,
        codes: plan.warnings,
        pass,
        text,
        svg: plan.svg,
      };
    });
  const choices = strategies.map(({ key, title, zh, score }) => ({
    key,
    title,
    zh,
    x: recommend(rows, score)?.x ?? null,
  }));
  return { w, h, border, items, sink, dw, door, window, pointX: pointX ?? null, rows, choices };
}
