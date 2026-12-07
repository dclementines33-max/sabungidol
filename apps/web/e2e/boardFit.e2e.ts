// Career Gwent part A Task 4: on a PC the board always fits the window (no scroll inside the board), mid-series.
import { expect, type Page, test } from "@playwright/test";

async function playSome(page: Page, moves: number) {
  for (let step = 0, done = 0; step < 200 && done < moves; step++) {
    if (!(await page.getByRole("status").filter({ hasText: "Your turn" }).isVisible())) { await page.waitForTimeout(300); continue; }
    const card = page.getByRole("group", { name: /^Your hand/ }).locator("button:not([data-unplayable])").first();
    if (!(await card.count())) break;
    await card.click();
    await page.getByRole("button", { name: /^Play( best · .*)?$/ }).click();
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
    await page.getByRole("group", { name: "AI level" }).getByRole("button", { name: "Jelata" }).click();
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

test("a crowded row stays one line inside its lane (1280×720)", async ({ page }) => {
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/");
  await expect(page.getByTestId("season-chip")).toHaveText("Season 1 · Draft", { timeout: 150_000 });
  await page.goto("/studio/deck");
  await page.getByRole("group", { name: "AI level" }).getByRole("button", { name: "Jelata" }).click();
  await page.getByRole("button", { name: "Start practice" }).click();
  await page.getByRole("button", { name: "Keep all" }).click();
  for (let i = 0; i < 8 && !(await page.locator(".sd-lane .cards > li").count()); i++) await playSome(page, 1);
  // layout only: copy the first idol on the stage until her row holds 12 cards, then measure
  const fit = await page.evaluate(() => {
    const li = document.querySelector<HTMLElement>(".sd-lane .cards > li")!;
    const ol = li.parentElement!;
    const lane = ol.closest<HTMLElement>(".sd-lane")!;
    const h = lane.offsetHeight;
    while (ol.children.length < 12) ol.append(li.cloneNode(true));
    ol.style.setProperty("--n", "12");
    const r = ol.getBoundingClientRect();
    const items = [...ol.children].map((c) => c.getBoundingClientRect());
    return { sameHeight: lane.offsetHeight === h, oneLine: new Set([...ol.children].map((c) => (c as HTMLElement).offsetTop)).size === 1, inside: items.every((i) => i.left >= r.left - 1 && i.right <= r.right + 1) };
  });
  console.log("fit", JSON.stringify(fit));
  expect(fit).toEqual({ sameHeight: true, oneLine: true, inside: true });
});
