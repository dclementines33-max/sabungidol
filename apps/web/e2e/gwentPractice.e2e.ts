// Sabung Deck Phase 3 Task 5: a whole Practice match (Bo3 vs an Easy AI) played through the board — redraw, cards, Pass,
// every game won, the series result. Screenshot of the board mid-game; WCAG AA on the panel and the board.
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(" ")}`);

test("Practice match: a whole Bo3 against the AI through the board", async ({ page }) => {
  test.setTimeout(420_000);
  await page.goto("/");
  await expect(page.getByTestId("season-chip")).toHaveText("Season 1 · Draft", { timeout: 150_000 });
  await page.goto("/studio/deck");
  await expect(page.getByRole("button", { name: "Start practice" })).toBeVisible({ timeout: 60_000 });
  expect(await axe(page)).toEqual([]);
  await page.getByRole("group", { name: "AI level" }).getByRole("button", { name: "easy" }).click();
  await page.getByRole("button", { name: "Start practice" }).click();
  await page.getByRole("button", { name: "Keep all" }).click({ timeout: 60_000 });

  const result = page.getByRole("region", { name: "Series result" });
  let shot = false;
  for (let step = 0; step < 400 && !(await result.isVisible()); step++) {
    const next = page.getByRole("button", { name: /^(Next game|See the result)$/ });
    if (await next.isVisible()) { await next.click(); continue; }
    if (!(await page.getByRole("status").filter({ hasText: "Your turn" }).isVisible())) { await page.waitForTimeout(300); continue; }
    const card = page.getByRole("group", { name: /^Your hand/ }).locator("button:enabled").first();
    if (await card.count()) {
      await card.click();
      await page.getByRole("list", { name: "Ways to play it" }).getByRole("button").first().click();
      if (!shot && step > 6) {
        await page.screenshot({ path: "test-results/gwent-board.png" });
        expect(await axe(page)).toEqual([]);
        shot = true;
      }
    } else await page.getByRole("button", { name: "Pass" }).click();
  }
  await expect(result).toBeVisible();
  await expect(result.getByRole("heading")).toHaveText(/wins the series|You win the series/);
  await page.screenshot({ path: "test-results/gwent-result.png" });
  await result.getByRole("button", { name: "Close" }).click();
  await expect(page.getByRole("button", { name: "Start practice" })).toBeVisible();
});
