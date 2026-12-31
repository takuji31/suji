export const stations = ["青葉台", "桜川", "中央公園", "水城", "浜町", "港みらい"];
export type Change = { from?: number; to?: number };
export const kinds = ["普通", "急行", "特急"] as const;
type Kind = (typeof kinds)[number];
type Base = { runs: number[]; stops: number[]; pass: number[] };
export const bases: Record<Kind, Base> = {
  普通: { runs: [0, 6, 4, 7, 5, 6], stops: [0, 1, 2, 1, 1, 0], pass: [] },
  急行: { runs: [0, 5, 3, 6, 4, 5], stops: [0, 0, 1, 1, 0, 0], pass: [1, 4] },
  特急: { runs: [0, 4, 3, 5, 4, 4], stops: [0, 0, 0, 1, 0, 0], pass: [1, 2, 4] },
};
export type Pattern = {
  id: number;
  name: string;
  kind: Kind;
  from: number;
  to: number;
  start: number;
  interval: number;
  count: number;
  changes: Partial<Record<number, Change>>;
};
export const initial: Pattern[] = [
  {
    id: 1,
    name: "朝",
    kind: "普通",
    from: 0,
    to: 5,
    start: 420,
    interval: 10,
    count: 8,
    changes: { 3: { to: 3 } },
  },
  {
    id: 2,
    name: "朝",
    kind: "急行",
    from: 0,
    to: 5,
    start: 425,
    interval: 30,
    count: 3,
    changes: {},
  },
  {
    id: 3,
    name: "朝",
    kind: "特急",
    from: 0,
    to: 5,
    start: 435,
    interval: 60,
    count: 2,
    changes: {},
  },
];
const colors = ["#006960", "#b63e22", "#6743ac", "#1366ad", "#9a3567", "#72520b"];
export function color(p: Pattern) {
  return colors[(p.id - 1) % colors.length];
}
export function title(p: Pattern) {
  return p.kind + " " + (p.name.trim() || "未設定");
}
export function calculate(pattern: Pattern, base: Base) {
  const { from, to, count, interval, start, changes } = pattern;
  const { runs, stops, pass } = base;
  const offsets = [0];
  for (let i = 1; i < stations.length; i++) offsets.push(offsets[i - 1] + runs[i] + stops[i]);
  function resolve(n: number) {
    const first = changes[n]?.from ?? from,
      last = changes[n]?.to ?? to;
    const invalid =
      n > count ||
      first < from ||
      last > to ||
      first >= last ||
      pass.includes(first) ||
      pass.includes(last);
    const a = invalid ? from : first,
      b = invalid ? to : last;
    const time = (i: number) =>
      start + (n - 1) * interval + offsets[i] - offsets[from] - (i === b ? stops[i] : 0);
    const label = [a > from ? "途中始発" : "", b < to ? "途中打ち切り" : ""]
      .filter(Boolean)
      .join("・");
    return { pattern, base, n, a, b, time, label, invalid, key: pattern.id + "-" + n };
  }
  return {
    trains: Array.from({ length: count }, (_, i) => resolve(i + 1)),
    invalid: Object.keys(changes)
      .map(Number)
      .filter((n) => resolve(n).invalid),
  };
}
