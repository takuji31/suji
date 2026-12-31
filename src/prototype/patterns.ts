const stations = ["青葉台", "桜川", "中央公園", "水城", "浜町", "港みらい"];
export type Change = { from?: number; to?: number };
export const kinds = ["普通", "急行", "特急"] as const;
type Kind = (typeof kinds)[number];
type Base = { runs: number[]; stops: number[]; pass: number[] };
const bases: Record<Kind, Base> = {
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
const initial: Pattern[] = [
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
const colors: Record<Kind, string> = {
  普通: "#006960",
  急行: "#b63e22",
  特急: "#6743ac",
};
export function color(p: Pattern) {
  return colors[p.kind];
}
export function title(p: Pattern) {
  return p.kind + " " + (p.name.trim() || "未設定");
}
export function calculate(pattern: Pattern, base: Base) {
  const { from, to, count, interval, start, changes } = pattern;
  const { runs, stops, pass } = base;
  const offsets = [0];
  for (let i = 1; i < runs.length; i++) offsets.push(offsets[i - 1] + runs[i] + stops[i]);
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
    const scheduledStart = start + (n - 1) * interval;
    const time = (i: number) =>
      scheduledStart + offsets[i] - offsets[from] - (i === b ? stops[i] : 0);
    const label = [a > from ? "途中始発" : "", b < to ? "途中打ち切り" : ""]
      .filter(Boolean)
      .join("・");
    return {
      pattern,
      base,
      n,
      a,
      b,
      scheduledStart,
      time,
      label,
      invalid,
      key: pattern.id + "-" + n,
    };
  }
  return {
    trains: Array.from({ length: count }, (_, i) => resolve(i + 1)),
    invalid: Object.keys(changes)
      .map(Number)
      .filter((n) => resolve(n).invalid),
  };
}

const extendedStations = [
  ...stations,
  "新港",
  "海岸通り",
  "美浜",
  "潮見台",
  "東松原",
  "松原",
  "南丘",
  "高原口",
  "白樺台",
  "湖畔公園",
  "北白川",
  "山の手",
];
function extend(base: Base, minutes: number, stopEvery: number): Base {
  const extra = extendedStations.slice(stations.length);
  const pass = extra.flatMap((_, i) => ((i + 1) % stopEvery === 0 ? [] : [stations.length + i]));
  return {
    runs: [...base.runs, ...extra.map((_, i) => minutes + (i % 3))],
    stops: [
      ...base.stops.slice(0, -1),
      1,
      ...extra.map((_, i) =>
        i === extra.length - 1 || pass.includes(stations.length + i) ? 0 : 1,
      ),
    ],
    pass: [...base.pass, ...pass],
  };
}
export const shortLine = { stations, bases, initial };
export const longLine = {
  stations: extendedStations,
  bases: {
    普通: extend(bases.普通, 4, 1),
    急行: extend(bases.急行, 3, 2),
    特急: extend(bases.特急, 2, 4),
  },
  initial: initial.map((p) => ({ ...p, to: extendedStations.length - 1 })),
};

export type Sample = "normal" | "local" | "mixed";
export function samplePatterns(patterns: Pattern[], sample: Sample): Pattern[] {
  if (sample === "normal") return patterns;
  const [local, express, limited] = patterns;
  if (sample === "local") return [{ ...local, interval: 3, count: 20, changes: {} }];
  return [
    { ...local, interval: 6, count: 10, changes: {} },
    { ...express, start: local.start + 3, interval: 12, count: 5 },
    { ...limited, start: local.start + 9, interval: 12, count: 5 },
  ];
}
