import { expect, fn } from "storybook/test";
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
