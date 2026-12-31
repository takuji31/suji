// /prototype/pattern?variant=A|B|C|D|E で、どこから1本を選ぶと区間を変えやすいかを比べる。
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button } from "../stories/Button";
import "./pattern.css";
import { defaultSettings, scales, spacingRange, type DiagramSettings } from "./diagramSettings";

import {
  samplePatterns,
  type Sample,
  shortLine,
  longLine,
  kinds,
  calculate,
  color,
  title,
  type Change,
  type Pattern,
} from "./patterns";
const variants = ["A", "B", "C", "D", "E"] as const;
type Variant = (typeof variants)[number];
export type Screen = "patterns" | "trains";
export type View = "diagram" | "timetable";
const titles = { A: "ダイヤグラム", B: "時刻表", C: "列車一覧", D: "タブ切り替え", E: "画面分割" };
const clock = (minutes: number) =>
  [Math.floor(minutes / 60), minutes % 60].map((n) => String(n).padStart(2, "0")).join(":");
export function PatternPrototype({
  variant,
  screen: controlledScreen,
  onScreenChange,
  view: controlledView,
  onViewChange,
  settings,
  onSettingsChange,
  extended = false,
  sample = "normal",
  onSwitch,
}: {
  variant: Variant;
  screen?: Screen;
  onScreenChange?: (next: Screen) => void;
  view?: View;
  onViewChange?: (next: View) => void;
  settings?: DiagramSettings;
  onSettingsChange?: (next: DiagramSettings) => void;
  extended?: boolean;
  sample?: Sample;
  onSwitch: (next: Variant) => void;
}) {
  const [localView, setLocalView] = useState<View>("diagram");
  const view = controlledView ?? localView;
  const [localSettings, setLocalSettings] = useState(defaultSettings);
  const { scale, spacing } = settings ?? localSettings;
  const updateSettings = onSettingsChange ?? setLocalSettings;
  function switchView(next: View) {
    setHoverKey(undefined);
    setAnchor(null);
    if (onViewChange) onViewChange(next);
    else setLocalView(next);
  }
  const line = extended ? longLine : shortLine;
  const { stations, bases } = line;
  const initial = samplePatterns(line.initial, sample);
  const last = stations.length - 1;
  const separate = variant === "E";
  const multi = variant === "D" || separate;
  const [localScreen, setLocalScreen] = useState<Screen>("patterns");
  const screen = controlledScreen ?? localScreen;
  const changeScreen = onScreenChange ?? setLocalScreen;
  const preview = separate && screen === "patterns";
  const individual = separate && screen === "trains";
  const [editingId, setEditingId] = useState(1);

  const [patterns, setPatterns] = useState(initial);
  const [baseByKind, setBases] = useState(bases);
  const [trainPatternId, setId] = useState(1);
  const id = preview ? editingId : trainPatternId;
  const index = patterns.findIndex((p) => p.id === id);
  const pattern = patterns[index];
  const { from, to, start, interval, count, changes, kind } = pattern;
  const base = baseByKind[kind];
  const { runs, stops, pass } = base;
  function setPattern(next: Pattern) {
    setPatterns((current) => current.map((p) => (p.id === next.id ? next : p)));
  }
  function setRuns(values: number[]) {
    setBases({ ...baseByKind, [kind]: { ...base, runs: values } });
  }
  function setStops(values: number[]) {
    setBases({ ...baseByKind, [kind]: { ...base, stops: values } });
  }
  const [selected, select] = useState(3);
  const [station, pick] = useState(3);
  const sidePanel = variant === "A" || multi;
  const cellEditing = variant === "B" || multi;
  const active = Math.min(selected, count);
  const patternList = useRef<HTMLDivElement>(null);
  const diagram = useRef<HTMLDivElement>(null);
  const timetable = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!multi) return;
    const reveal = (container: HTMLDivElement | null, axis: "x" | "y") => {
      const current = container?.querySelector(
        "button[aria-pressed=true], g[aria-pressed=true] circle",
      );
      if (!container || !current) return;
      const outer = container.getBoundingClientRect(),
        inner = current.getBoundingClientRect();
      if (axis === "x") {
        if (inner.left < outer.left + 80 || inner.right > outer.right)
          container.scrollLeft += inner.left - outer.left - container.clientWidth / 2;
      } else if (inner.top < outer.top || inner.bottom > outer.bottom)
        container.scrollTop += inner.top - outer.top;
    };
    reveal(patternList.current, "y");
    reveal(timetable.current, "x");
  }, [multi, id, active, patterns.length, view, scale, screen]);
  const menuRef = useRef<HTMLDivElement>(null);
  const [anchor, setAnchor] = useState<{ x: number; y: number; cell: HTMLButtonElement } | null>(
    null,
  );
  useLayoutEffect(() => {
    const menu = menuRef.current;
    if (!anchor || !menu) return;
    menu.showPopover();
    menu.style.left =
      Math.max(4, Math.min(anchor.x, window.innerWidth - menu.offsetWidth - 4)) + "px";
    menu.style.top =
      Math.max(4, Math.min(anchor.y, window.innerHeight - menu.offsetHeight - 4)) + "px";
    const first = menu.querySelector<HTMLButtonElement>("button:enabled");
    (first ?? menu).focus({ preventScroll: true });
    const close = () => setAnchor(null);
    const dismissOutside = (event: PointerEvent) => {
      if (!event.composedPath().includes(menu)) close();
    };
    const position = anchor.cell.getBoundingClientRect();
    const dismissOnScroll = (event: Event) => {
      const current = anchor.cell.getBoundingClientRect();
      if (current.top === position.top && current.left === position.left) return;
      if (
        event.target === document ||
        event.target === window ||
        (event.target instanceof Element && event.target.contains(anchor.cell))
      )
        close();
    };
    document.addEventListener("pointerdown", dismissOutside, true);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", dismissOnScroll, true);
    return () => {
      document.removeEventListener("pointerdown", dismissOutside, true);
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", dismissOnScroll, true);
    };
  }, [anchor]);
  function closeMenu() {
    anchor?.cell.focus({ preventScroll: true });
    setAnchor(null);
  }
  function cycle(step: number) {
    setAnchor(null);
    onSwitch(variants[(variants.indexOf(variant) + step + variants.length) % variants.length]);
  }
  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        (event.target instanceof Element &&
          event.target.closest("input,textarea,select,[contenteditable],[role=tablist]"))
      )
        return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        cycle(event.key === "ArrowLeft" ? -1 : 1);
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const schedules = patterns.map((p) => calculate(p, baseByKind[p.kind]));
  const { invalid, trains: ownTrains } = schedules[index];
  const train = ownTrains[active - 1];
  const trains = multi
    ? schedules.flatMap((s) => s.trains).sort((a, b) => a.time(a.a) - b.time(b.a))
    : ownTrains;
  type Train = typeof train;
  const [hoverKey, setHoverKey] = useState<string>();
  const hovered = trains.find((t) => t.key === hoverKey);
  function trainInfo(t: Train) {
    return `P${t.pattern.id} ${title(t.pattern)} ${t.n}本目 ${stations[t.a]} ${clock(t.time(t.a))} → ${stations[t.b]} ${clock(t.time(t.b))}${t.label ? " " + t.label : ""}`;
  }
  function isActive(t: Train) {
    return t.pattern.id === id && (preview || active === t.n);
  }
  function chooseTrain(t: Train, i?: number) {
    if (preview) changeScreen("trains");
    setId(t.pattern.id);
    choose(t.n, i ?? t.a);
  }
  function addPattern(copy: boolean) {
    const nextId = patterns[patterns.length - 1].id + 1;
    const next: Pattern = copy
      ? { ...pattern, id: nextId, name: pattern.name + " 複製", changes: {} }
      : { ...initial[0], id: nextId, name: "新規" + nextId, start: 480, count: 1, changes: {} };
    setPatterns([...patterns, next]);
    setEditingId(nextId);
    setId(nextId);
    choose(1, next.from);
  }
  function edit(n: number, change: Change) {
    const next = { ...changes };
    if (change.from === undefined && change.to === undefined) delete next[n];
    else next[n] = change;
    setPattern({ ...pattern, changes: next });
  }
  function setRange(a: number, b: number) {
    edit(active, { from: a === from ? undefined : a, to: b === to ? undefined : b });
  }
  function choose(n: number, i = station) {
    select(n);
    pick(i);
  }
  function options(min: number, max: number) {
    return stations.map((name, i) =>
      i >= min && i <= max && !pass.includes(i) ? (
        <option key={name} value={i}>
          {name}
        </option>
      ) : null,
    );
  }
  function numberField(
    label: string,
    value: number,
    min: number,
    max: number,
    update: (n: number) => void,
  ) {
    return (
      <input
        type="number"
        aria-label={label}
        key={value}
        defaultValue={value}
        min={min}
        max={max}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
        onBlur={(e) => {
          const input = e.currentTarget;
          if (input.value && input.validity.valid) update(input.valueAsNumber);
          else input.value = String(value);
        }}
      />
    );
  }
  const inputs = (
    <section className="patterns">
      {multi ? (
        <>
          <div className="pattern-heading">
            <h2>パターン</h2>
            <button onClick={() => addPattern(false)}>＋ 追加</button>
            <button onClick={() => addPattern(true)}>複製</button>
          </div>
          <div className="pattern-list" ref={patternList}>
            {patterns.map((p, i) => (
              <button
                key={p.id}
                aria-pressed={id === p.id}
                onClick={() => {
                  setEditingId(p.id);
                  setId(p.id);
                  choose(1, p.from);
                }}
              >
                <span style={{ borderColor: color(p) }}>
                  P{p.id}　{title(p)}
                </span>
                <span>
                  {clock(p.start)}発 · {p.interval}分間隔 · {p.count}本
                  {schedules[i].invalid.length > 0 && <em>無効あり</em>}
                </span>
              </button>
            ))}
          </div>
          <div className="fields identity">
            <label>
              パターン名
              <input
                value={pattern.name}
                onChange={(e) => setPattern({ ...pattern, name: e.target.value })}
              />
            </label>
            <label>
              基準運転時分
              <select
                value={kind}
                onChange={(e) => {
                  const next = kinds.find((k) => k === e.target.value);
                  if (!next) return;
                  const skip = baseByKind[next].pass;
                  setPattern({
                    ...pattern,
                    kind: next,
                    from: skip.includes(from) ? 0 : from,
                    to: skip.includes(to) ? last : to,
                  });
                }}
              >
                {kinds.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
          </div>
        </>
      ) : (
        <h2>
          パターン <small>{title(pattern)}</small>
        </h2>
      )}
      <div className="fields">
        <label>
          始発駅
          <select
            value={from}
            onChange={(e) => setPattern({ ...pattern, from: Number(e.target.value) })}
          >
            {options(0, to - 1)}
          </select>
        </label>
        <label>
          終着駅
          <select
            value={to}
            onChange={(e) => setPattern({ ...pattern, to: Number(e.target.value) })}
          >
            {options(from + 1, last)}
          </select>
        </label>
        <label>
          始発時刻
          <input
            type="time"
            value={clock(start)}
            onChange={(e) => {
              if (e.target.value) setPattern({ ...pattern, start: e.target.valueAsNumber / 60000 });
            }}
          />
        </label>
        <label>
          間隔（分）
          {numberField("間隔（分）", interval, 1, 120, (n) =>
            setPattern({ ...pattern, interval: n }),
          )}
        </label>
        <label>
          本数{numberField("本数", count, 1, 40, (n) => setPattern({ ...pattern, count: n }))}
        </label>
      </div>
      <details key={kind} open={sidePanel}>
        <summary>基準運転時分　{kind}・下り</summary>
        <div className="shared">
          {kind}の{patterns.filter((p) => p.kind === kind).length}パターンに反映
        </div>
        <div className="base">
          <b>駅</b>
          <b>前駅から</b>
          <b>停車（分）</b>
          {stations.map((name, i) => (
            <div key={name}>
              <span>{name}</span>
              <span>
                {i === 0 ? (
                  "—"
                ) : multi ? (
                  <RunTime
                    station={name}
                    minutes={runs[i]}
                    onCommit={(v) => setRuns(runs.map((m, j) => (i === j ? v : m)))}
                  />
                ) : (
                  numberField(name + "までの分", runs[i], 1, 5999, (v) =>
                    setRuns(runs.map((m, j) => (i === j ? v : m))),
                  )
                )}
              </span>
              <span>
                {pass.includes(i)
                  ? "通過"
                  : i > 0 && i < last
                    ? numberField(name + "の停車分", stops[i], 0, 30, (v) =>
                        setStops(stops.map((m, j) => (i === j ? v : m))),
                      )
                    : "—"}
              </span>
            </div>
          ))}
        </div>
        {multi ? (
          <>
            前駅からの所要時間（時間:分）
            <br />5 → 0:05　135 → 1:35
            <br />
          </>
        ) : (
          "単位は分。"
        )}
        Enter または欄を離れると反映。
      </details>
    </section>
  );
  const info = (
    <h2>
      {multi && (
        <>
          P{id} {kind}　
        </>
      )}
      {active}本目{" "}
      <small>
        {clock(train.time(train.a))} {stations[train.a]} → {stations[train.b]}{" "}
        {clock(train.time(train.b))}
      </small>
    </h2>
  );
  const undo = (
    <button disabled={!changes[active]} onClick={() => edit(active, {})}>
      パターンに戻す
    </button>
  );
  const actions = [
    {
      label: "始発駅にする",
      disabled:
        pass.includes(station) || station < from || station >= train.b || station === train.a,
      run: () => setRange(station, train.b),
    },
    {
      label: "終着駅にする",
      disabled: pass.includes(station) || station > to || station <= train.a || station === train.b,
      run: () => setRange(train.a, station),
    },
    { label: "パターンに戻す", disabled: !changes[active], run: () => edit(active, {}) },
  ];
  const editor = cellEditing ? (
    <section className="edit">
      {info}
      <div className="fields">
        {multi && view === "diagram" ? (
          <select
            aria-label="個別に変更する駅"
            value={station}
            onChange={(e) => pick(Number(e.target.value))}
          >
            {stations.map((name, i) => (
              <option key={name} value={i} disabled={i < from || i > to || pass.includes(i)}>
                {name}
              </option>
            ))}
          </select>
        ) : (
          <b>{stations[station]}</b>
        )}
        {actions.map((action) => (
          <button key={action.label} disabled={action.disabled} onClick={action.run}>
            {action.label}
          </button>
        ))}
      </div>
    </section>
  ) : (
    <section className="edit">
      {info}
      <div className="fields">
        <label>
          途中始発
          <select value={train.a} onChange={(e) => setRange(Number(e.target.value), train.b)}>
            {options(from, train.b - 1)}
          </select>
        </label>
        <label>
          途中打ち切り
          <select value={train.b} onChange={(e) => setRange(train.a, Number(e.target.value))}>
            {options(train.a + 1, to)}
          </select>
        </label>
        {undo}
      </div>
    </section>
  );
  const table = (
    <section>
      <h2>
        時刻表{" "}
        <small>
          {preview
            ? "列車を選んで個別編集へ　·　"
            : multi
              ? "セルを右クリックして区間を変更　·　"
              : cellEditing
                ? "駅の時刻を選んで区間を変更　·　"
                : ""}
          終着駅のみ着時刻
        </small>
      </h2>
      <div className="scroll timetable" ref={timetable}>
        <table className={multi ? "combined" : undefined}>
          <thead>
            <tr>
              <th>下り ↓</th>
              {trains.map((t) => (
                <th
                  key={t.key}
                  style={multi ? { borderTop: "3px solid " + color(t.pattern) } : undefined}
                >
                  <button aria-pressed={isActive(t)} onClick={() => chooseTrain(t)}>
                    {multi && (
                      <span className="col-name">
                        P{t.pattern.id} {t.pattern.kind}
                      </span>
                    )}
                    {t.n}本目{t.label && <em>変更</em>}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {stations.map((name, i) => (
              <tr key={name}>
                <th>{name}</th>
                {trains.map((t) => (
                  <td key={t.key} data-pattern={t.pattern.id === id} data-column={isActive(t)}>
                    <button
                      disabled={i < t.pattern.from || i > t.pattern.to || t.base.pass.includes(i)}
                      aria-haspopup={multi && !preview ? "menu" : undefined}
                      onContextMenu={(e) => {
                        if (
                          !multi ||
                          preview ||
                          i < t.pattern.from ||
                          i > t.pattern.to ||
                          t.base.pass.includes(i)
                        )
                          return;
                        e.preventDefault();
                        chooseTrain(t, i);
                        const cell = e.currentTarget;
                        const rect = cell.getBoundingClientRect();
                        const keyboard = e.clientX === 0 && e.clientY === 0;
                        setAnchor({
                          cell,
                          x: keyboard ? rect.left : e.clientX,
                          y: keyboard ? rect.bottom : e.clientY,
                        });
                      }}
                      data-focus={!preview && cellEditing && station === i && isActive(t)}
                      onClick={() => chooseTrain(t, i)}
                    >
                      <span className="cell-name">
                        {multi && (
                          <>
                            P{t.pattern.id} {t.pattern.kind}{" "}
                          </>
                        )}
                        {t.n}本目 {name}{" "}
                      </span>
                      {i < t.a || i > t.b
                        ? "—"
                        : t.base.pass.includes(i)
                          ? "通過"
                          : clock(t.time(i))}
                      {((i === t.a && i > t.pattern.from) || (i === t.b && i < t.pattern.to)) && (
                        <em>{i === t.a ? "始" : "終"}</em>
                      )}
                    </button>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
  const earliest = Math.min(...trains.map((t) => t.time(t.a)));
  const end = Math.max(...trains.map((t) => t.time(t.b)));

  const tick =
    sample !== "normal" && end - earliest <= 240
      ? 5
      : ([1, 2, 5, 10, 15, 30, 60, 120, 240, 480, 720, 1440].find(
          (v) => v * 12 >= end - earliest,
        ) ?? 2880);
  const origin = Math.floor(earliest / tick) * tick;
  const steps = Math.ceil((end - origin) / tick);
  const [availableWidth, setAvailableWidth] = useState(700);
  useLayoutEffect(() => {
    const panel = diagram.current;
    if (!panel) return;
    const observer = new ResizeObserver(() => {
      if (panel.clientWidth) setAvailableWidth(panel.clientWidth);
    });
    observer.observe(panel);
    return () => observer.disconnect();
  }, [variant, view]);
  const width = Math.round(
    Math.max(availableWidth, 700, trains.length * 56 + 130, steps * 56 + 140) * scale,
  );
  const x = (m: number) => 100 + ((m - origin) * (width - 140)) / (steps * tick);
  const y = (i: number) => 18 + i * spacing;
  const height = y(last) + 22;
  const rowLabel = stations.length + "駅";
  useLayoutEffect(() => {
    const panel = diagram.current;
    if (!panel?.clientHeight) return;
    const left = x(train.time(Math.max(train.a, Math.min(station, train.b))));
    if (left < panel.scrollLeft + 90 || left > panel.scrollLeft + panel.clientWidth - 16)
      panel.scrollLeft = left - panel.clientWidth / 2;
    const top = y(station);
    if (top < panel.scrollTop + 12 || top > panel.scrollTop + panel.clientHeight - 48)
      panel.scrollTop = top - panel.clientHeight / 2;
  }, [station, spacing, view, id, active, width, variant, screen]);

  const graph = (
    <section>
      <div className="graph-heading">
        <h2>
          ダイヤグラム{" "}
          <small>
            {rowLabel}・全{trains.length}本　
            {preview ? "太線は編集中のパターン　" : "太線は選択中　"}
            <span className="key">◆ 個別の変更</span>
          </small>
        </h2>
        <label>
          時間軸
          <select
            value={scale}
            onChange={(e) => updateSettings({ scale: Number(e.target.value), spacing })}
          >
            {scales.map((v) => (
              <option key={v} value={v}>
                {v * 100}%
              </option>
            ))}
          </select>
        </label>
        <label>
          駅間の広さ
          <input
            type="range"
            {...spacingRange}
            value={spacing}
            onChange={(e) => updateSettings({ scale, spacing: e.target.valueAsNumber })}
          />
        </label>
      </div>
      {separate && (
        <div className="line-info">
          {hovered
            ? trainInfo(hovered)
            : preview
              ? "線にポインターを合わせると列車の区間と時刻を表示します"
              : trainInfo(train)}
        </div>
      )}
      <div
        className="scroll diagram"
        ref={diagram}
        role="region"
        aria-label="ダイヤグラム"
        tabIndex={0}
      >
        <div className="timeline" style={{ width }}>
          <span>下り ↓</span>
          {Array.from({ length: steps + 1 }, (_, i) => origin + i * tick).map((m) => (
            <time key={m} style={{ left: x(m) }}>
              {clock(m)}
            </time>
          ))}
        </div>
        <div className="plot" style={{ width, height }}>
          <div className="station-axis">
            {stations.map((name, i) => (
              <span key={name} style={{ top: y(i) }} data-current={!preview && station === i}>
                {name}
              </span>
            ))}
          </div>
          <svg width={width} height={height}>
            {Array.from({ length: steps + 1 }, (_, i) => origin + i * tick).map((m) => (
              <path key={m} d={`M${x(m)} 0V${height}`} stroke="#dae4ec" />
            ))}
            {stations.map((name, i) => (
              <path
                key={name}
                d={`M84 ${y(i)}H${width - 20}`}
                stroke={!preview && station === i ? "#79ada7" : "#c4d2da"}
              />
            ))}
            {[...trains]
              .sort((a, b) => Number(isActive(a)) - Number(isActive(b)))
              .map((t) => {
                const points = [];
                for (let i = t.a; i <= t.b; i++) {
                  if (i > t.a && i < t.b) points.push([x(t.time(i) - t.base.stops[i]), y(i)]);
                  points.push([x(t.time(i)), y(i)]);
                }
                const path = points.join(" ");
                return (
                  <g
                    key={t.key}
                    {...(separate
                      ? {
                          role: "img",
                          "aria-label": trainInfo(t),
                          "aria-current": isActive(t),
                          onMouseEnter: () => setHoverKey(t.key),
                          onMouseLeave: () => setHoverKey(undefined),
                        }
                      : {
                          role: "button",
                          "aria-label":
                            (multi ? "P" + t.pattern.id + " " + t.pattern.kind + " " : "") +
                            t.n +
                            "本目の線",
                          "aria-pressed": isActive(t),
                          tabIndex: 0,
                          onClick: (e: React.MouseEvent<SVGGElement>) => {
                            const svg = e.currentTarget.ownerSVGElement;
                            if (!svg || !e.detail) {
                              chooseTrain(t);
                              return;
                            }
                            const row = Math.round(
                              (e.clientY - svg.getBoundingClientRect().top - y(0)) / spacing,
                            );
                            chooseTrain(t, Math.max(t.a, Math.min(row, t.b)));
                          },
                          onKeyDown: (e: React.KeyboardEvent<SVGGElement>) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              chooseTrain(t);
                            }
                          },
                        })}
                    color={
                      multi
                        ? color(t.pattern)
                        : t.label
                          ? "#b84d09"
                          : isActive(t)
                            ? "#006960"
                            : "#7292ab"
                    }
                  >
                    {!separate && <title>{trainInfo(t)}</title>}
                    <polyline points={path} fill="none" stroke="transparent" strokeWidth="15" />
                    <polyline
                      points={path}
                      fill="none"
                      stroke="currentColor"
                      strokeOpacity={multi && t.pattern.id !== id ? 0.65 : 1}
                      strokeWidth={isActive(t) ? 4 : 2}
                      strokeDasharray={multi && t.label ? "6 3" : undefined}
                    />
                    <circle cx={x(t.time(t.a))} cy={y(t.a)} r="10" fill="currentColor" />
                    <text x={x(t.time(t.a))} y={y(t.a) + 4} textAnchor="middle" fill="white">
                      {t.n}
                    </text>
                    <rect
                      x={x(t.time(t.b)) - 4}
                      y={y(t.b) - 4}
                      width="8"
                      height="8"
                      fill={t.label ? "#a34304" : "currentColor"}
                      transform={t.label ? `rotate(45 ${x(t.time(t.b))} ${y(t.b)})` : undefined}
                    />
                  </g>
                );
              })}
          </svg>
        </div>
      </div>
    </section>
  );
  return (
    <main className="suji" lang="ja">
      <div className="mast">
        <strong>〽 suji</strong>
        <h1>
          青葉線　<span>下り</span>
        </h1>
        <div className="examples">
          {(["normal", "local", "mixed"] as const).map((key) => {
            const label = { normal: "通常", local: "3分間隔・普通", mixed: "3分間隔・混在" }[key];
            return key === sample ? (
              <b key={key}>{label}</b>
            ) : (
              <a
                key={key}
                className="line-link"
                href={`/prototype/pattern?variant=${separate ? "E" : "D"}&stations=${stations.length}&sample=${key}&view=${view}&scale=${scale}&spacing=${spacing}&screen=${screen}`}
                target="_blank"
                rel="noreferrer"
              >
                {label} ↗
              </a>
            );
          })}
          <a
            className="line-link"
            href={`/prototype/pattern?variant=${variant}&stations=${extended ? 6 : 18}&sample=${sample}&view=${view}&scale=${scale}&spacing=${spacing}&screen=${screen}`}
            target="_blank"
            rel="noreferrer"
          >
            {extended ? "6駅" : "18駅"}の例 ↗
          </a>
        </div>
        <small>試作・保存なし</small>
        <Button
          size="small"
          label="初期状態に戻す"
          onClick={() => {
            updateSettings(defaultSettings);
            setPatterns(initial);
            setEditingId(1);
            setId(1);
            setBases(bases);
            choose(3, 3);
          }}
        />
      </div>
      {separate && (
        <div className="screen-heading">
          <div>
            <h2>{preview ? "パターン編集" : "ダイヤの確認・個別編集"}</h2>
            <span>
              {preview
                ? `P${id} ${title(pattern)} の全${count}本を調整　·　時刻表から1本ずつ個別編集`
                : "運転区間の変更は時刻表のセルから"}
            </span>
          </div>
          <button
            className="screen-action"
            onClick={() => {
              setAnchor(null);
              setHoverKey(undefined);
              changeScreen(preview ? "trains" : "patterns");
            }}
          >
            {preview ? "ダイヤの確認・個別編集へ →" : "← パターン編集に戻る"}
          </button>
        </div>
      )}
      {invalid.map((n) => (
        <p role="alert" key={n}>
          無効な変更　{n}本目 {stations[changes[n]?.from ?? from]} →{" "}
          {stations[changes[n]?.to ?? to]}
          　区間・本数を戻すと再び反映されます。{" "}
          {(!separate || view === "timetable") && (
            <button onClick={() => edit(n, {})}>変更を破棄</button>
          )}
        </p>
      ))}
      {multi ? (
        <div
          className={
            individual
              ? "full-diagram"
              : preview
                ? "split workspace preview-mode"
                : "split workspace"
          }
        >
          {!individual && inputs}
          <div className="views">
            <div role="tablist" aria-label="表示切り替え">
              {preview && <b className="preview-title">プレビュー</b>}
              {(["diagram", "timetable"] as const).map((key) => (
                <button
                  key={key}
                  id={key + "-tab"}
                  role="tab"
                  aria-controls={key + "-panel"}
                  aria-selected={view === key}
                  tabIndex={view === key ? 0 : -1}
                  onClick={() => switchView(key)}
                  onKeyDown={(e) => {
                    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
                    e.preventDefault();
                    const next = key === "diagram" ? "timetable" : "diagram";
                    document.getElementById(next + "-tab")?.focus();
                    switchView(next);
                  }}
                >
                  {key === "diagram" ? "ダイヤグラム" : "時刻表"}
                </button>
              ))}
            </div>
            {!preview && (!individual || view === "timetable") && editor}
            <div
              id="diagram-panel"
              role="tabpanel"
              aria-labelledby="diagram-tab"
              hidden={view !== "diagram"}
            >
              {graph}
            </div>
            <div
              id="timetable-panel"
              role="tabpanel"
              aria-labelledby="timetable-tab"
              hidden={view !== "timetable"}
            >
              {table}
            </div>
          </div>
        </div>
      ) : sidePanel ? (
        <div className="split">
          {inputs}
          <div>
            {graph}
            {editor}
            {table}
          </div>
        </div>
      ) : variant === "B" ? (
        <>
          {inputs}
          {table}
          {editor}
          {graph}
        </>
      ) : (
        <>
          {inputs}
          <div className="split">
            <section>
              <h2>
                列車一覧 <small>{count}本</small>
              </h2>
              <div className="list">
                {trains.map((t) => (
                  <button key={t.key} aria-pressed={isActive(t)} onClick={() => chooseTrain(t)}>
                    {t.n}本目　{clock(t.time(t.a))}　{stations[t.a]} → {stations[t.b]}
                    {t.label && <em>{t.label}</em>}
                  </button>
                ))}
              </div>
            </section>
            <div>
              {editor}
              {graph}
              {table}
            </div>
          </div>
        </>
      )}
      {multi && !preview && view === "timetable" && anchor && (
        <div
          className="cell-menu"
          ref={menuRef}
          popover="manual"
          role="menu"
          tabIndex={-1}
          aria-label={"P" + id + " " + kind + " " + active + "本目 " + stations[station]}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              closeMenu();
              return;
            }
            if (e.key === "Tab") {
              setAnchor(null);
              return;
            }
            if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
            e.preventDefault();
            const items = Array.from(
              e.currentTarget.querySelectorAll<HTMLButtonElement>("button:enabled"),
            );
            if (!items.length) return;
            const index = items.findIndex((item) => item === document.activeElement);
            items[(index + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length].focus();
          }}
        >
          <div>
            P{id} {kind}　{active}本目　{stations[station]}
          </div>
          {actions.map((action) => (
            <button
              key={action.label}
              role="menuitem"
              tabIndex={-1}
              disabled={action.disabled}
              onClick={() => {
                action.run();
                closeMenu();
              }}
            >
              {action.label}
            </button>
          ))}
        </div>
      )}
      {import.meta.env.DEV && (
        <nav aria-label="試作の切り替え">
          <button aria-label="前の案" onClick={() => cycle(-1)}>
            ←
          </button>
          {variant}　{titles[variant]}
          <button aria-label="次の案" onClick={() => cycle(1)}>
            →
          </button>
        </nav>
      )}
    </main>
  );
}

function RunTime({
  station,
  minutes,
  onCommit,
}: {
  station: string;
  minutes: number;
  onCommit: (value: number) => void;
}) {
  const [error, setError] = useState(false);
  const display = Math.floor(minutes / 60) + ":" + String(minutes % 60).padStart(2, "0");
  return (
    <>
      <input
        type="text"
        inputMode="numeric"
        aria-label={station + "までの所要時間"}
        defaultValue={display}
        key={minutes}
        onFocus={(e) => e.currentTarget.select()}
        onChange={() => setError(false)}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === "Escape") e.currentTarget.value = display;
          if (e.key === "Enter" || e.key === "Escape") e.currentTarget.blur();
        }}
        onBlur={(e) => {
          const input = e.currentTarget;
          const raw = input.value.trim().normalize("NFKC");
          const digits = raw.replace(/^(\d{1,2}):(\d{2})$/, "$1$2");
          const hours = Number(digits.slice(0, -2));
          const mins = Number(digits.slice(-2));
          const total = hours * 60 + mins;
          const valid = /^\d{1,4}$/.test(digits) && mins < 60 && total > 0;
          setError(!valid);
          input.value = display;
          if (valid) onCommit(total);
        }}
      />
      {error && (
        <span role="alert" className="duration-error">
          0:01〜99:59 で入力してください。元の値に戻しました。
        </span>
      )}
    </>
  );
}
