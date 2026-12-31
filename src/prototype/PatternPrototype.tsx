// /prototype/pattern?variant=A|B|C|D で、どこから1本を選ぶと区間を変えやすいかを比べる。
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button } from "../stories/Button";
import "./pattern.css";

const stations = ["青葉台", "桜川", "中央公園", "水城", "浜町", "港みらい"];
const variants = ["A", "B", "C", "D"] as const;
type Variant = (typeof variants)[number];
const titles = { A: "ダイヤグラム", B: "時刻表", C: "列車一覧", D: "図＋セル操作" };
type Change = { from?: number; to?: number };
const clock = (minutes: number) =>
  [Math.floor(minutes / 60), minutes % 60].map((n) => String(n).padStart(2, "0")).join(":");
const initial = { from: 0, to: 5, start: 420, interval: 10, count: 8 };
export function PatternPrototype({
  variant,
  onSwitch,
}: {
  variant: Variant;
  onSwitch: (next: Variant) => void;
}) {
  const [pattern, setPattern] = useState(initial);
  const { from, to, start, interval, count } = pattern;
  const [runs, setRuns] = useState([0, 6, 4, 7, 5, 6]);
  const [stops, setStops] = useState([0, 1, 2, 1, 1, 0]);
  const [changes, setChanges] = useState<Record<number, Change>>({ 3: { to: 3 } });
  const [selected, select] = useState(3);
  const [station, pick] = useState(3);
  const sidePanel = variant === "A" || variant === "D";
  const cellEditing = variant === "B" || variant === "D";
  const active = Math.min(selected, count);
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
    document.addEventListener("pointerdown", dismissOutside, true);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    return () => {
      document.removeEventListener("pointerdown", dismissOutside, true);
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", close, true);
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
          event.target.closest("input,textarea,select,[contenteditable]"))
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
  const offsets = [0];
  for (let i = 1; i < stations.length; i++) offsets.push(offsets[i - 1] + runs[i] + stops[i]);
  function resolve(n: number) {
    const change = changes[n];
    const first = change?.from ?? from,
      last = change?.to ?? to;
    const invalid = n > count || first < from || last > to || first >= last;
    const a = invalid ? from : first,
      b = invalid ? to : last;
    const departure = (i: number) => start + (n - 1) * interval + offsets[i] - offsets[from];
    const time = (i: number) => departure(i) - (i === b ? stops[i] : 0);
    const label = [a > from ? "途中始発" : "", b < to ? "途中打ち切り" : ""]
      .filter(Boolean)
      .join("・");
    return { n, a, b, time, label, invalid };
  }
  const trains = Array.from({ length: count }, (_, i) => resolve(i + 1));
  const train = resolve(active);
  function edit(n: number, change: Change) {
    const next = { ...changes };
    if (change.from === undefined && change.to === undefined) delete next[n];
    else next[n] = change;
    setChanges(next);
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
      i >= min && i <= max ? (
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
      <h2>
        パターン <small>全列車</small>
      </h2>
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
            {options(from + 1, 5)}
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
      <details open={sidePanel}>
        <summary>基準運転時分　普通・下り</summary>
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
                ) : variant === "D" ? (
                  <RunTime
                    station={name}
                    minutes={runs[i]}
                    onCommit={(v) => setRuns(runs.map((m, j) => (i === j ? v : m)))}
                  />
                ) : (
                  numberField(name + "までの分", runs[i], 1, 60, (v) =>
                    setRuns(runs.map((m, j) => (i === j ? v : m))),
                  )
                )}
              </span>
              <span>
                {i > 0 && i < 5
                  ? numberField(name + "の停車分", stops[i], 0, 30, (v) =>
                      setStops(stops.map((m, j) => (i === j ? v : m))),
                    )
                  : "—"}
              </span>
            </div>
          ))}
        </div>
        {variant === "D" ? (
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
      label: "ここから始発",
      disabled: station < from || station >= train.b || station === train.a,
      run: () => setRange(station, train.b),
    },
    {
      label: "ここで打ち切り",
      disabled: station > to || station <= train.a || station === train.b,
      run: () => setRange(train.a, station),
    },
    { label: "パターンに戻す", disabled: !changes[active], run: () => edit(active, {}) },
  ];
  const editor = cellEditing ? (
    <section className="edit">
      {info}
      <div className="fields">
        <b>{stations[station]}</b>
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
          {variant === "D"
            ? "セルを右クリックして区間を変更　·　"
            : cellEditing
              ? "駅の時刻を選んで区間を変更　·　"
              : ""}
          終着駅のみ着時刻
        </small>
      </h2>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>下り ↓</th>
              {trains.map((t) => (
                <th key={t.n}>
                  <button aria-pressed={t.n === active} onClick={() => choose(t.n)}>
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
                  <td key={t.n} data-column={active === t.n}>
                    <button
                      disabled={i < from || i > to}
                      aria-haspopup={variant === "D" ? "menu" : undefined}
                      onContextMenu={(e) => {
                        if (variant !== "D" || i < from || i > to) return;
                        e.preventDefault();
                        choose(t.n, i);
                        const cell = e.currentTarget;
                        const rect = cell.getBoundingClientRect();
                        const keyboard = e.clientX === 0 && e.clientY === 0;
                        setAnchor({
                          cell,
                          x: keyboard ? rect.left : e.clientX,
                          y: keyboard ? rect.bottom : e.clientY,
                        });
                      }}
                      data-focus={cellEditing && station === i && active === t.n}
                      onClick={() => choose(t.n, i)}
                    >
                      <span className="cell-name">
                        {t.n}本目 {name}{" "}
                      </span>
                      {i < t.a || i > t.b ? "—" : clock(t.time(i))}
                      {((i === t.a && i > from) || (i === t.b && i < to)) && (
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
  const end = start + (count - 1) * interval + offsets[to] - offsets[from];
  const tick =
    [1, 2, 5, 10, 15, 30, 60, 120, 240, 480, 720, 1440].find((v) => v * 12 >= end - start) ?? 2880;
  const origin = Math.floor(start / tick) * tick;
  const steps = Math.ceil((end - origin) / tick);
  const [availableWidth, setAvailableWidth] = useState(700);
  const width = Math.max(availableWidth, 700, count * 72 + 130, steps * 52 + 140);
  const x = (m: number) => 100 + ((m - origin) * (width - 140)) / (steps * tick);
  const y = (i: number) => 38 + i * 34;
  const graph = (
    <section>
      <h2>
        ダイヤグラム{" "}
        <small>
          線を選択　<span className="key">◆ 個別の変更</span>
        </small>
      </h2>
      <div className="scroll">
        <svg
          width={width}
          height="232"
          ref={(node) => {
            if (!node?.parentElement) return;
            const observer = new ResizeObserver(([entry]) =>
              setAvailableWidth(Math.floor(entry.contentRect.width)),
            );
            observer.observe(node.parentElement);
            return () => observer.disconnect();
          }}
        >
          {Array.from({ length: steps + 1 }, (_, i) => origin + i * tick).map((m) => (
            <g key={m}>
              <path d={`M${x(m)} 30V218`} stroke="#dae4ec" />
              <text x={x(m)} y="17" textAnchor="middle">
                {clock(m)}
              </text>
            </g>
          ))}
          {stations.map((name, i) => (
            <g key={name}>
              <text x="0" y={y(i) + 5}>
                {name}
              </text>
              <path d={`M84 ${y(i)}H${width - 20}`} stroke="#c4d2da" />
            </g>
          ))}
          {trains.map((t) => {
            const points = [];
            for (let i = t.a; i <= t.b; i++) {
              if (i > t.a && i < t.b) points.push([x(t.time(i) - stops[i]), y(i)]);
              points.push([x(t.time(i)), y(i)]);
            }
            const path = points.join(" ");
            return (
              <g
                key={t.n}
                role="button"
                aria-label={t.n + "本目の線"}
                aria-pressed={active === t.n}
                tabIndex={0}
                onClick={() => choose(t.n)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    choose(t.n);
                  }
                }}
                color={t.label ? "#b84d09" : active === t.n ? "#006960" : "#7292ab"}
              >
                <polyline points={path} fill="none" stroke="transparent" strokeWidth="15" />
                <polyline
                  points={path}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={active === t.n ? 4 : 2}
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
                  fill="currentColor"
                  transform={t.label ? `rotate(45 ${x(t.time(t.b))} ${y(t.b)})` : undefined}
                />
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
  const invalid = Object.keys(changes)
    .map(Number)
    .filter((n) => resolve(n).invalid);
  return (
    <main className="suji" lang="ja">
      <div className="mast">
        <strong>〽 suji</strong>
        <h1>
          青葉線　<span>下り</span>
        </h1>
        <small>試作・保存なし</small>
        <Button
          size="small"
          label="初期状態に戻す"
          onClick={() => {
            setPattern(initial);
            setRuns([0, 6, 4, 7, 5, 6]);
            setStops([0, 1, 2, 1, 1, 0]);
            setChanges({ 3: { to: 3 } });
            choose(3, 3);
          }}
        />
      </div>
      {invalid.map((n) => (
        <p role="alert" key={n}>
          無効な変更　{n}本目 {stations[changes[n].from ?? from]} → {stations[changes[n].to ?? to]}
          　区間・本数を戻すと再び反映されます。{" "}
          <button onClick={() => edit(n, {})}>変更を破棄</button>
        </p>
      ))}
      {sidePanel ? (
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
                  <button key={t.n} aria-pressed={active === t.n} onClick={() => choose(t.n)}>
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
      {variant === "D" && anchor && (
        <div
          className="cell-menu"
          ref={menuRef}
          popover="manual"
          role="menu"
          tabIndex={-1}
          aria-label={active + "本目 " + stations[station]}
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
            {active}本目　{stations[station]}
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
