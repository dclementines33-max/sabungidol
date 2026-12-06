// Career Gwent part A Task 4: on a PC the board always fits the window (no scroll inside the board), mid-series.
import { expect, type Page, test } from "@playwright/test";

async function playSome(page: Page, moves: number) {
  for (let step = 0, done = 0; step < 200 && done < moves; step++) {
    if (!(await page.getByRole("status").filter({ hasText: "Your turn" }).isVisible())) { await page.waitForTimeout(300); continue; }
    const card = page.getByRole("group", { name: /^Your hand/ }).locator("button:not([data-unplayable])").first();
    if (!(await card.count())) break;
    await card.click();
    await page.getByRole("list", { name: "Ways to play it" }).getByRole("button").first().click();
    done++;
  }
}
const overflow = (page: Page) => page.evaluate(() => {
  const b = document.querySelector<HTMLElement>(".sd-board")!;
  const tall = [...b.querySelectorAll<HTMLElement>("*")].filter((e) => e.getBoundingClientRect().bottom > innerHeight + 1 && getComputedStyle(e).position !== "fixed")
    .slice(0, 6).map((e) => `${e.tagName}.${e.className.toString().slice(0, 40)} ${Math.round(e.getBoundingClientRect().bottom)}`);
  return { board: b.scrollHeight - b.clientHeight, tall };
});

for (const [w, h] of [[1920, 1080], [1280, 720]] as const) {
  test(`board fits ${w}×${h} mid-series`, async ({ page }) => {
    test.setTimeout(300_000);
    await page.setViewportSize({ width: w, height: h });
    await page.goto("/");
    await expect(page.getByTestId("season-chip")).toHaveText("Season 1 · Draft", { timeout: 150_000 });
    await page.goto("/studio/deck");
    await page.getByRole("group", { name: "AI level" }).getByRole("button", { name: "easy" }).click();
    await page.getByRole("button", { name: "Start practice" }).click();
    await page.getByRole("button", { name: "Keep all" }).click();
    await playSome(page, 8);
    const o = await overflow(page);
    console.log(w, h, JSON.stringify(o));
    expect(o.board).toBeLessThanOrEqual(1);
    const pass = await page.getByRole("complementary", { name: "Corners and series" }).getByRole("button", { name: "Pass" }).boundingBox();
    expect(pass!.y + pass!.height).toBeLessThanOrEqual(h);
    expect(o.tall).toEqual([]);
  });
}
