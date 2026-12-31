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
    await userEvent.click(canvas.getByText("ここで打ち切り"));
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
    await expect(canvas.getByRole("button", { name: /^1本目 桜川 / })).toHaveTextContent("08:36");
    await userEvent.click(canvas.getByRole("button", { name: /^1本目 桜川 / }));
    await userEvent.click(canvas.getByText("ここから始発"));
    await expect(canvas.getByRole("button", { name: /^1本目 青葉台 / })).toHaveTextContent("—");
    await userEvent.click(canvas.getByRole("button", { name: /^1本目 中央公園 / }));
    await userEvent.click(canvas.getByText("ここで打ち切り"));
    await expect(canvas.getByRole("button", { name: /^1本目 中央公園 / })).toHaveTextContent(
      "08:40終",
    );
    await userEvent.click(field());
    await userEvent.keyboard("5{Tab}");
    await expect(field()).toHaveValue("0:05");
    await expect(canvas.getByRole("button", { name: /^1本目 中央公園 / })).toHaveTextContent(
      "07:10終",
    );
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
    await open(/^4本目 中央公園 /);
    await expect(canvas.getByRole("menu", { name: "4本目 中央公園" })).toBeVisible();
    await userEvent.click(item("ここで打ち切り"));
    await expect(canvas.queryByRole("menu")).toBeNull();
    await expect(canvas.getByRole("button", { name: /^4本目 中央公園 / })).toHaveTextContent(
      "07:41終",
    );
    await open(/^4本目 桜川 /);
    await userEvent.click(item("ここから始発"));
    await expect(canvas.getByRole("button", { name: /^4本目 桜川 / })).toHaveTextContent("07:37始");
    await open(/^4本目 中央公園 /);
    await expect(item("ここから始発")).toBeDisabled();
    await userEvent.click(item("パターンに戻す"));
    await expect(canvas.getByRole("button", { name: /^4本目 港みらい / })).toHaveTextContent(
      "08:03",
    );
    await open(/^3本目 水城 /);
    await userEvent.keyboard("{Escape}");
    await expect(canvas.queryByRole("menu")).toBeNull();
    await open(/^4本目 中央公園 /);
    await open(/^3本目 桜川 /);
    await expect(canvas.getByRole("menu", { name: "3本目 桜川" })).toBeVisible();
    await expect(item("パターンに戻す")).toBeEnabled();
    await userEvent.click(canvas.getByRole("heading", { name: /時刻表/ }));
    await expect(canvas.queryByRole("menu")).toBeNull();
    await open(/^3本目 桜川 /);
  },
});
