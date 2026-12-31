import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  page.setDefaultTimeout(5000);
  const tab = (name) => page.getByRole("tab", { name });
  const check = async (view) => {
    await page.waitForURL((url) => url.searchParams.get("view") === view);
    const params = new URL(page.url()).searchParams;
    assert.equal(params.get("sample"), "mixed");
    assert.equal(params.get("stations"), "18");
    await page
      .getByRole("tabpanel", { name: view === "diagram" ? "ダイヤグラム" : "時刻表" })
      .waitFor();
  };
  await page.goto(
    "http://localhost:3218/prototype/pattern?variant=D&sample=mixed&stations=18&view=diagram",
  );
  await check("diagram");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("パターン名").fill("早朝");
  await page.getByRole("button", { name: /普通 早朝/ }).waitFor();
  const scale = page.getByLabel("時間軸");
  const spacing = page.getByLabel("駅間の広さ");
  const historySize = await page.evaluate(() => history.length);
  await scale.selectOption("1.5");
  await page.waitForURL((url) => url.searchParams.get("scale") === "1.5");
  await spacing.press("ArrowRight");
  await page.waitForURL((url) => url.searchParams.get("spacing") === "88");
  await spacing.press("ArrowRight");
  await page.waitForURL((url) => url.searchParams.get("spacing") === "96");
  assert.equal(await page.evaluate(() => history.length), historySize);
  const checkSettings = async () => {
    const params = new URL(page.url()).searchParams;
    assert.equal(params.get("scale"), "1.5");
    assert.equal(params.get("spacing"), "96");
    assert.equal(await scale.inputValue(), "1.5");
    assert.equal(await spacing.inputValue(), "96");
  };
  await checkSettings();
  await tab("時刻表").click();
  await check("timetable");
  await page.getByRole("button", { name: /^P2 急行 1本目 山の手 / }).click();
  await page.goBack();
  await check("diagram");
  assert.equal(
    await page.getByRole("button", { name: "P2 急行 1本目の線" }).getAttribute("aria-pressed"),
    "true",
  );
  await page.goForward();
  await check("timetable");
  await page.getByRole("button", { name: /^P1 普通 1本目 青葉台 / }).click();
  assert.equal(await page.getByLabel("パターン名").inputValue(), "早朝");
  await page.reload();
  await check("timetable");
  await page.waitForLoadState("networkidle");
  await tab("ダイヤグラム").click();
  await check("diagram");
  await checkSettings();
  const link = await page.getByRole("link", { name: /6駅の例/ }).getAttribute("href");
  assert.ok(link);
  await page.goto(new URL(link, page.url()).href);
  await page.waitForLoadState("networkidle");
  await checkSettings();
  await page.getByRole("button", { name: "初期状態に戻す" }).click();
  await page.waitForURL(
    (url) => url.searchParams.get("scale") === "1" && url.searchParams.get("spacing") === "80",
  );
  console.log("タブ、倍率、駅間、履歴、入力保持、再読み込み、別の例、リセットを確認");
} finally {
  await browser.close();
}
