import { expect, fn, fireEvent } from "storybook/test";
import preview from "../../.storybook/preview";
import { PatternPrototype } from "./PatternPrototype";
const meta = preview.meta({
  component: PatternPrototype,
  args: { onSwitch: fn() },
  parameters: { layout: "fullscreen" },
});
export const Diagram = meta.story({
  args: { variant: "A" },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "2本目の線" }));
    await userEvent.selectOptions(canvas.getByLabelText("途中始発"), "桜川");
    await expect(canvas.getByRole("button", { name: /^2本目 青葉台 / })).toHaveTextContent("—");
    await expect(canvas.getByRole("button", { name: /^2本目 桜川 / })).toHaveTextContent("07:17");
    if (import.meta.env.DEV) {
      await userEvent.click(canvas.getByRole("button", { name: "次の案" }));
      await expect(args.onSwitch).toHaveBeenCalledWith("B");
    }
  },
});
export const Timetable = meta.story({
  args: { variant: "B" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: /^4本目 中央公園 / }));
    await userEvent.click(canvas.getByText("終着駅にする"));
    await expect(canvas.getByRole("button", { name: /^4本目 中央公園 / })).toHaveTextContent(
      "07:41終",
    );
    await userEvent.click(canvas.getByText("パターンに戻す"));
    await expect(canvas.getByRole("button", { name: /^4本目 中央公園 / })).toHaveTextContent(
      "07:43",
    );
  },
});
export const TrainList = meta.story({
  args: { variant: "C" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: /5本目.*07:40.*青葉台.*港みらい/ }));
    await userEvent.selectOptions(canvas.getByLabelText("途中打ち切り"), "浜町");
    await expect(canvas.getByRole("button", { name: /5本目.*浜町.*途中打ち切り/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  },
});
export const InvalidChange = meta.story({
  args: { variant: "A" },
  play: async ({ canvas, userEvent }) => {
    const count = canvas.getByLabelText("本数");
    await userEvent.clear(count);
    await userEvent.type(count, "2{Enter}");
    await expect(canvas.getByRole("alert")).toHaveTextContent("無効な変更");
    await userEvent.clear(canvas.getByLabelText("本数"));
    await userEvent.type(canvas.getByLabelText("本数"), "8{Enter}");
    await expect(canvas.queryByRole("alert")).toBeNull();
    await expect(canvas.getByRole("button", { name: /^3本目 水城 / })).toHaveTextContent("終");
  },
});
export const Combined = meta.story({
  args: { variant: "D" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("tab", { name: "時刻表" }));
    const field = () => canvas.getByLabelText("桜川までの所要時間");
    await userEvent.click(field());
    await userEvent.keyboard("135{Enter}");
    await expect(field()).toHaveValue("1:35");
    await expect(canvas.getByRole("button", { name: /^P1 普通 1本目 桜川 / })).toHaveTextContent(
      "08:36",
    );
    await userEvent.click(canvas.getByRole("button", { name: /^P1 普通 1本目 桜川 / }));
    await userEvent.click(canvas.getByText("始発駅にする"));
    await expect(canvas.getByRole("button", { name: /^P1 普通 1本目 青葉台 / })).toHaveTextContent(
      "—",
    );
    await userEvent.click(canvas.getByRole("button", { name: /^P1 普通 1本目 中央公園 / }));
    await userEvent.click(canvas.getByText("終着駅にする"));
    await expect(
      canvas.getByRole("button", { name: /^P1 普通 1本目 中央公園 / }),
    ).toHaveTextContent("08:40終");
    await userEvent.click(field());
    await userEvent.keyboard("5{Tab}");
    await expect(field()).toHaveValue("0:05");
    await expect(
      canvas.getByRole("button", { name: /^P1 普通 1本目 中央公園 / }),
    ).toHaveTextContent("07:10終");
  },
});
export const InvalidMinutes = meta.story({
  args: { variant: "D" },
  play: async ({ canvas, userEvent }) => {
    const field = canvas.getByLabelText("桜川までの所要時間");
    await userEvent.click(field);
    await userEvent.keyboard("160{Enter}");
    await expect(canvas.getByRole("alert")).toHaveTextContent("元の値に戻しました");
    await expect(field).toHaveValue("0:06");
  },
});
export const CellMenu = meta.story({
  args: { variant: "D" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("tab", { name: "時刻表" }));
    const open = async (name: RegExp) =>
      userEvent.pointer({ keys: "[MouseRight]", target: canvas.getByRole("button", { name }) });
    const item = (name: string) => canvas.getByRole("menuitem", { name });
    await open(/^P1 普通 4本目 中央公園 /);
    await expect(canvas.getByRole("menu", { name: "P1 普通 4本目 中央公園" })).toBeVisible();
    await userEvent.click(item("終着駅にする"));
    await expect(canvas.queryByRole("menu")).toBeNull();
    await expect(
      canvas.getByRole("button", { name: /^P1 普通 4本目 中央公園 / }),
    ).toHaveTextContent("07:41終");
    await open(/^P1 普通 4本目 桜川 /);
    await userEvent.click(item("始発駅にする"));
    await expect(canvas.getByRole("button", { name: /^P1 普通 4本目 桜川 / })).toHaveTextContent(
      "07:37始",
    );
    await open(/^P1 普通 4本目 中央公園 /);
    await expect(item("始発駅にする")).toBeDisabled();
    await userEvent.click(item("パターンに戻す"));
    await expect(
      canvas.getByRole("button", { name: /^P1 普通 4本目 港みらい / }),
    ).toHaveTextContent("08:03");
    await open(/^P1 普通 3本目 水城 /);
    await userEvent.keyboard("{Escape}");
    await expect(canvas.queryByRole("menu")).toBeNull();
    await open(/^P1 普通 4本目 中央公園 /);
    await open(/^P1 普通 3本目 桜川 /);
    await expect(canvas.getByRole("menu", { name: "P1 普通 3本目 桜川" })).toBeVisible();
    await expect(item("パターンに戻す")).toBeEnabled();
    await userEvent.click(canvas.getByRole("heading", { name: /時刻表/ }));
    await expect(canvas.queryByRole("menu")).toBeNull();
    await open(/^P1 普通 3本目 桜川 /);
  },
});
export const MixedServices = meta.story({
  args: { variant: "D" },
  play: async ({ canvas, userEvent }) => {
    const button = (name: RegExp) => canvas.getByRole("button", { name });
    await userEvent.click(button(/^P2 急行 2本目の線/));
    await expect(canvas.getByLabelText("間隔（分）")).toHaveValue(30);
    await userEvent.click(canvas.getByRole("tab", { name: "時刻表" }));
    await expect(button(/^P2 急行 2本目 桜川 /)).toHaveTextContent("通過");
    await userEvent.pointer({ keys: "[MouseRight]", target: button(/^P3 特急 1本目 水城 /) });
    await userEvent.click(canvas.getByRole("menuitem", { name: "終着駅にする" }));
    await expect(canvas.getByLabelText("間隔（分）")).toHaveValue(60);
    await expect(button(/^P3 特急 1本目 水城 /)).toHaveTextContent("07:27終");
    await expect(button(/^P2 急行 1本目 港みらい /)).toHaveTextContent("07:30");
    await expect(button(/^P1 普通 1本目 港みらい /)).toHaveTextContent("07:33");
    await userEvent.click(button(/^P1 普通 1本目 桜川 /));
    await expect(canvas.getByLabelText("間隔（分）")).toHaveValue(10);
  },
});
export const SharedRunningTimes = meta.story({
  args: { variant: "D" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("tab", { name: "時刻表" }));
    const button = (name: RegExp) => canvas.getByRole("button", { name });
    await userEvent.click(button(/^複製$/));
    await expect(button(/^P4 普通 3本目 港みらい /)).toHaveTextContent("07:53");
    await expect(button(/^P1 普通 3本目 港みらい /)).toHaveTextContent("—");
    await userEvent.clear(canvas.getByLabelText("間隔（分）"));
    await userEvent.type(canvas.getByLabelText("間隔（分）"), "15{Enter}");
    await userEvent.click(canvas.getByLabelText("桜川までの所要時間"));
    await userEvent.keyboard("8{Enter}");
    await expect(button(/^P4 普通 2本目 桜川 /)).toHaveTextContent("07:24");
    await expect(button(/^P1 普通 2本目 桜川 /)).toHaveTextContent("07:19");
    await userEvent.click(button(/追加/));
    await expect(canvas.getByLabelText("本数")).toHaveValue(1);
    await userEvent.selectOptions(canvas.getByLabelText("基準運転時分"), "特急");
    await expect(button(/^P5 特急 1本目 桜川 /)).toHaveTextContent("通過");
  },
});

export const StationSpacing = meta.story({
  args: { variant: "D" },
  play: async ({ canvas, userEvent }) => {
    const field = canvas.getByRole("slider", { name: "駅間の広さ" });
    const top = (name: string) =>
      canvas
        .getAllByText(name)
        .find((element) => element.closest(".station-axis"))
        ?.getBoundingClientRect().top;
    const distance = () => Number(top("港みらい")) - Number(top("青葉台"));
    await expect(distance()).toBe(400);
    await fireEvent.change(field, { target: { value: "88" } });
    await expect(distance()).toBe(440);
    await userEvent.click(canvas.getByRole("tab", { name: "時刻表" }));
    await expect(
      canvas.getByRole("button", { name: /^P1 普通 1本目 港みらい / }),
    ).toHaveTextContent("07:33");
  },
});
export const LongLine = meta.story({
  args: { variant: "D", extended: true },
  play: async ({ canvas, userEvent }) => {
    const panel = canvas.getByRole("region", { name: "ダイヤグラム" });
    const first = canvas.getAllByText("青葉台").find((element) => panel.contains(element));
    const last = canvas.getAllByText("山の手").find((element) => panel.contains(element));
    if (!first || !last) throw new Error("ダイヤグラムの両端の駅名がありません");
    await expect(last.getBoundingClientRect().top - first.getBoundingClientRect().top).toBe(
      17 * 80,
    );
    const time = canvas.getAllByText("07:00").find((element) => panel.contains(element));
    if (!time) throw new Error("時間軸がありません");
    const top = time.getBoundingClientRect().top;
    panel.scrollTop = 200;
    await expect(time.getBoundingClientRect().top).toBe(top);
    panel.scrollTop = 0;
    await userEvent.click(canvas.getByRole("tab", { name: "時刻表" }));
    await userEvent.click(canvas.getByRole("button", { name: /^P1 普通 1本目 山の手 / }));
    await userEvent.click(canvas.getByRole("tab", { name: "ダイヤグラム" }));
    await expect(panel.scrollTop).toBeGreaterThan(0);
    await expect(time.getBoundingClientRect().top - panel.getBoundingClientRect().top).toBe(3);
    await expect(last.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      panel.getBoundingClientRect().bottom,
    );
  },
});

export const ThreeMinuteLocal = meta.story({
  args: { variant: "D", sample: "local" },
  play: async ({ canvas, userEvent }) => {
    const lines = canvas.getAllByRole("button", { name: /本目の線$/ });
    await expect(lines).toHaveLength(20);
    await userEvent.click(canvas.getByRole("tab", { name: "時刻表" }));
    await expect(canvas.getByRole("button", { name: /^P1 普通 20本目 青葉台 / })).toHaveTextContent(
      "07:57",
    );
    await userEvent.click(canvas.getByRole("tab", { name: "ダイヤグラム" }));
    await userEvent.click(canvas.getByRole("button", { name: "P1 普通 11本目の線" }));
    await expect(canvas.getByRole("button", { name: "P1 普通 11本目の線" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  },
});
export const ThreeMinuteMixed = meta.story({
  args: { variant: "D", sample: "mixed", extended: true },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("tab", { name: "時刻表" }));
    const departures = canvas.getAllByRole("button", { name: /本目 青葉台 / });
    await expect(departures).toHaveLength(20);
    for (const [i, cell] of departures.entries())
      await expect(cell).toHaveTextContent("07:" + String(i * 3).padStart(2, "0"));
    await userEvent.click(canvas.getByRole("tab", { name: "ダイヤグラム" }));
    const lines = canvas.getAllByRole("button", { name: /本目の線$/ });
    const separation = () => {
      const left = lines
        .map((line) => line.querySelector("circle")?.getBoundingClientRect().left ?? 0)
        .sort((a, b) => a - b);
      return Math.min(...left.slice(1).map((x, i) => x - left[i]));
    };
    await expect(separation()).toBeGreaterThan(30);
    const before = separation();
    await userEvent.selectOptions(canvas.getByLabelText("時間軸"), "200%");
    await expect(separation()).toBeGreaterThan(before * 1.9);
  },
});
export const RestoredSettings = meta.story({
  args: { variant: "D", settings: { scale: 2, spacing: 96 }, onSettingsChange: fn() },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByLabelText("時間軸")).toHaveValue("2");
    await expect(canvas.getByLabelText("駅間の広さ")).toHaveValue("96");
    await userEvent.selectOptions(canvas.getByLabelText("時間軸"), "150%");
    await expect(args.onSettingsChange).toHaveBeenCalledWith({ scale: 1.5, spacing: 96 });
  },
});

export const SeparateScreens = meta.story({
  args: { variant: "E" },
  play: async ({ canvas, userEvent }) => {
    const button = (name: RegExp) => canvas.getByRole("button", { name });
    await expect(canvas.queryByText("終着駅にする")).toBeNull();
    await expect(canvas.queryByRole("tablist")).toBeNull();
    await expect(canvas.queryByRole("table", { hidden: true })).toBeNull();
    await expect(canvas.getByRole("region", { name: "ダイヤグラム" })).toBeVisible();
    await userEvent.click(button(/ダイヤの確認・個別編集へ/));
    await userEvent.click(canvas.getByRole("tab", { name: "時刻表" }));
    const tabPositions = () =>
      canvas.getAllByRole("tab").map((tab) => {
        const { x, y } = tab.getBoundingClientRect();
        return { x, y };
      });
    const before = tabPositions();
    await userEvent.click(button(/^P2 急行 1本目 水城 /));
    await expect(tabPositions()).toEqual(before);
    await expect(canvas.queryByLabelText("パターン名")).toBeNull();
    await userEvent.click(button(/^終着駅にする$/));
    await expect(button(/^P2 急行 1本目 水城 /)).toHaveTextContent("07:20終");
    await userEvent.click(button(/パターン編集に戻る/));
    await expect(canvas.getByLabelText("間隔（分）")).toHaveValue(10);
    await expect(canvas.queryByRole("tablist")).toBeNull();
    await expect(canvas.getByRole("region", { name: "ダイヤグラム" })).toBeVisible();
    await userEvent.click(button(/ダイヤの確認・個別編集へ/));
    await expect(tabPositions()).toEqual(before);
    await expect(button(/^P2 急行 1本目 水城 /)).toHaveTextContent("07:20終");
  },
});
export const IndividualScreen = meta.story({
  args: { variant: "E", extended: true, sample: "mixed" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: /ダイヤの確認・個別編集へ/ }));
    await expect(canvas.getByRole("heading", { name: "ダイヤの確認・個別編集" })).toBeVisible();
    await expect(canvas.queryByLabelText("間隔（分）")).toBeNull();
    await expect(canvas.queryByRole("button", { name: /本目の線/ })).toBeNull();
    await expect(canvas.queryByText("終着駅にする")).toBeNull();
    await userEvent.click(canvas.getByRole("tab", { name: "時刻表" }));
    await userEvent.click(canvas.getByRole("button", { name: /^P2 急行 2本目 水城 / }));
    await userEvent.click(canvas.getByRole("tab", { name: "ダイヤグラム" }));
    const selected = canvas.getByRole("img", { name: /P2 急行 朝 2本目/ });
    await expect(selected).toHaveAttribute("aria-current", "true");
    const other = canvas.getByRole("img", { name: /P1 普通 朝 1本目/ });
    await userEvent.hover(other);
    await expect(canvas.getByText(/P1 普通 朝 1本目 青葉台 07:00 → 山の手/)).toBeVisible();
    await userEvent.click(other);
    await expect(selected).toHaveAttribute("aria-current", "true");
    await userEvent.unhover(other);
    await expect(canvas.getByText(/P2 急行 朝 2本目 青葉台/)).toBeVisible();
  },
});
export const ReadOnlyPreview = meta.story({
  args: { variant: "E" },
  play: async ({ canvas, userEvent }) => {
    const line = canvas.getByRole("img", { name: /P2 急行 朝 1本目/ });
    await expect(canvas.queryByText(/ポインターを合わせる/)).toBeNull();
    await userEvent.hover(line);
    await expect(canvas.getByText(/P2 急行 朝 1本目 青葉台/)).toBeVisible();
    await userEvent.click(line);
    await expect(canvas.getByRole("heading", { name: "パターン編集" })).toBeVisible();
    await expect(canvas.getByLabelText("間隔（分）")).toHaveValue(10);
    await expect(line).not.toHaveAttribute("tabindex");
    await expect(canvas.getByLabelText("駅間の広さ")).toBeEnabled();
    await expect(canvas.getByLabelText("時間軸")).toBeEnabled();
  },
});

export const SelectedExpress = meta.story({
  args: { variant: "E", screen: "trains", view: "timetable", sample: "mixed", extended: true },
  play: async ({ canvas, userEvent }) => {
    const header = canvas.getByRole("button", { name: /^P2 急行\s*1本目$/ });
    const stripe = getComputedStyle(header).borderTopColor;
    await userEvent.click(canvas.getByRole("button", { name: /^P2 急行 1本目 水城 / }));
    await expect(header).toHaveAttribute("aria-pressed", "true");
    await expect(header).toHaveStyle({ borderTopColor: stripe, borderTopWidth: "4px" });
    await expect(canvas.queryByText(/右クリック/)).toBeNull();
    await expect(canvas.getByRole("button", { name: /^P2 急行 1本目 水城 / })).toHaveAttribute(
      "title",
      "発時刻　右クリックで運転区間を変更",
    );
    await expect(canvas.getByRole("button", { name: /^P2 急行 1本目 山の手 / })).toHaveAttribute(
      "title",
      "着時刻　右クリックで運転区間を変更",
    );
  },
});

export const ServiceColors = meta.story({
  args: { variant: "E" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "複製" }));
    const lineColor = (name: RegExp) => canvas.getByRole("img", { name }).getAttribute("color");
    const local = lineColor(/^P1 普通 朝 1本目 /);
    const express = lineColor(/^P2 急行 朝 1本目 /);
    await expect(local).not.toBe(express);
    await expect(lineColor(/^P4 普通 朝 複製 1本目 /)).toBe(local);
    await userEvent.selectOptions(canvas.getByLabelText("基準運転時分"), "急行");
    await expect(lineColor(/^P4 急行 朝 複製 1本目 /)).toBe(express);
  },
});

export const StableColumns = meta.story({
  args: { variant: "E", screen: "trains", view: "timetable", sample: "mixed", extended: true },
  play: async ({ canvas, userEvent }) => {
    const columns = () =>
      canvas.getAllByRole("columnheader").map((header) => header.textContent?.replace("変更", ""));
    const widths = () =>
      canvas.getAllByRole("columnheader").map((header) => header.getBoundingClientRect().width);
    const before = columns();
    const beforeWidths = widths();
    const cell = canvas.getByRole("button", { name: /^P1 普通 1本目 水城 / });
    await userEvent.pointer({ keys: "[MouseRight]", target: cell });
    await userEvent.click(canvas.getByRole("menuitem", { name: "始発駅にする" }));
    await expect(cell).toHaveTextContent("07:21始");
    await expect(columns()).toEqual(before);
    await expect(widths()).toEqual(beforeWidths);
    await expect(canvas.getByText("変更")).toHaveStyle({ fontSize: "12px" });
    await userEvent.hover(cell);
    await expect(cell).toHaveStyle({ backgroundColor: "#173245", color: "#ffffff" });
    await userEvent.tab();
    await userEvent.tab({ shift: true });
    await expect(cell).toHaveFocus();
    await expect(cell).toHaveStyle({ outlineWidth: "2px", outlineColor: "#ffffff" });
  },
});
