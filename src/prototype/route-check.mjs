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
  console.log("タブ、URL、履歴、入力保持、再読み込みを確認");
} finally {
  await browser.close();
}
