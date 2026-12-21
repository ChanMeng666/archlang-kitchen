// Add a row to give the next developer's priorities a name. Lower wins.
// Return null if the facts needed for that comparison are missing.
export const strategies = [
  { key: 'move', title: 'Least movement', zh: '少移动', score: (r) => r.move },
  { key: 'point', title: 'Closest connection', zh: '靠近接点', score: (r) => r.offset },
  {
    key: 'balance',
    title: 'Balanced',
    zh: '兼顾两者',
    score: (r) => (r.offset == null ? null : Math.max(r.move, r.offset)),
  },
];

export function recommend(rows, score) {
  return (
    rows
      .filter((r) => r.pass)
      .map((r) => ({
        row: r,
        cost: score({
          x: r.x,
          center: r.center,
          move: r.move,
          offset: r.offset,
          measured: r.measured,
          declared: r.declared,
        }),
      }))
      .filter((r) => Number.isFinite(r.cost))
      .sort((a, b) => a.cost - b.cost || a.row.move - b.row.move || a.row.x - b.row.x)[0]?.row ?? null
  );
}
