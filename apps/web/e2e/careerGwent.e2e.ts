// Sabung Deck Phase 3 Task 8: the Career world through its own screens — switch worlds, start a career, start the season,
// play the league phase, then play her next match as Sabung Deck: leave mid-game (reload) and Resume the same series,
// finish it (the result is saved), and Simulate the next one.
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(" ")}`);

const careerReady = (page: Page) => expect.poll(() => page.evaluate(async () => {
  const root = await navigator.storage.getDirectory();
  const has = (f: string) => root.getFileHandle(f).then(() => true, () => false);
  return (await has("sabung-career.ready")) && !(await has("sabung-career.wipe"));
}), { timeout: 90_000 }).toBe(true);
const log = (page: Page) => page.getByRole("region", { name: "Play by play" }).getByRole("listitem").allTextContents();

async function playTurns(page: Page, until: () => Promise<boolean>) {
  for (let step = 0; step < 500 && !(await until()); step++) {
    const next = page.getByRole("button", { name: /^(Next game|See the result)$/ });
    if (await next.isVisible()) { await next.click(); continue; }
    if (!(await page.getByRole("status").filter({ hasText: "Your turn" }).isVisible())) { await page.waitForTimeout(300); continue; }
    const card = page.getByRole("group", { name: /^Your hand/ }).locator("button:not([data-unplayable])").first();
    if (await card.count()) {
      await card.click();
      await page.getByRole("button", { name: /^Play( best · .*)?$/ }).click();
    } else await page.getByRole("complementary", { name: "Corners and series" }).getByRole("button", { name: "Pass" }).click();
  }
}

test("Career: start through the screens, play her match as Sabung Deck, resume after a reload, simulate the next", async ({ page }) => {
  test.setTimeout(600_000);
  await page.goto("/");
  await expect(page.getByTestId("season-chip")).toHaveText("Season 1 · Draft", { timeout: 150_000 });
  await page.getByRole("group", { name: "World" }).getByRole("button", { name: "Career" }).click();
  await careerReady(page);
  await expect(page.getByRole("group", { name: "World" }).getByRole("button", { name: "Career" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("link", { name: "Start your career" }).click({ timeout: 60_000 });
  await expect(page.getByRole("button", { name: "Start career" })).toBeVisible();
  await page.screenshot({ path: "test-results/career-start.png" });
  expect(await axe(page)).toEqual([]);
  await page.getByRole("combobox", { name: /^Idol/ }).selectOption({ label: "Jang Wonyoung (IVE)" });
  await page.getByRole("button", { name: "Start career" }).click();
  await expect(page.getByRole("heading", { name: "Jang Wonyoung" })).toBeVisible({ timeout: 60_000 });

  await page.goto("/play");
  await page.getByRole("button", { name: "Start Season 1" }).click();
  await expect(page.getByTestId("season-chip")).toHaveText(/Season 1 · live/);
  await page.getByRole("button", { name: "To the next phase" }).click();
  const popup = page.getByRole("dialog", { name: "Simulation highlights" });
  await popup.getByRole("button", { name: "Skip to the end" }).click({ timeout: 240_000 });
  await popup.getByRole("button", { name: "Close" }).click();

  // Her next match → Before the match → Play.
  await page.goto("/");
  await page.setViewportSize({ width: 1920, height: 1080 }); // the user's screen
  const coming = page.getByRole("region", { name: "Coming up" }).getByRole("listitem");
  await expect(coming.first()).toBeVisible({ timeout: 60_000 });
  await page.screenshot({ path: "test-results/career-home.png" });
  expect(await axe(page)).toEqual([]);
  await coming.first().getByRole("button", { name: "Play" }).click({ timeout: 60_000 });
  await expect(page.getByRole("dialog", { name: "Before the match" }).getByRole("button", { name: "Simulate" })).toBeVisible({ timeout: 30_000 });
  await page.screenshot({ path: "test-results/career-before-match.png" });
  expect(await axe(page)).toEqual([]);
  await page.getByRole("button", { name: "Play" }).last().click();
  await page.getByRole("button", { name: "Keep all" }).click({ timeout: 60_000 });
  await playTurns(page, async () => (await log(page)).length > 5);
  const before = await log(page);
  expect(before.length).toBeGreaterThan(5);

  // Leave mid-game (reload): the same series comes back with Resume (Review Focus 1).
  await page.reload();
  await careerReady(page);
  await expect(page.getByRole("link", { name: /Resume your series/ })).toBeVisible({ timeout: 60_000 });
  await coming.first().getByRole("button", { name: "Play" }).click();
  await page.getByRole("button", { name: "Resume" }).click({ timeout: 30_000 });
  await expect.poll(() => log(page)).toEqual(before);

  // Finish it: the series result is saved as the match result.
  await playTurns(page, () => page.getByRole("region", { name: "Series result" }).isVisible());
  await expect(page.getByText(/Result saved: \d–\d/)).toBeVisible({ timeout: 30_000 });
  await page.screenshot({ path: "test-results/career-series-result.png" });
  await page.getByRole("button", { name: "Back to the season" }).click();
  await expect(page.getByRole("link", { name: /Resume your series/ })).toHaveCount(0);

  // The next one: Simulate (the normal engine).
  await coming.first().getByRole("button", { name: "Play" }).click();
  await page.getByRole("dialog", { name: "Before the match" }).getByRole("button", { name: "Simulate" }).click({ timeout: 30_000 });
  await expect(page.getByText("Match simulated")).toBeVisible({ timeout: 60_000 });

  // Career Home like the mockup Hub (1440 × 900): league place, W-D-L, form, the league table.
  await expect(page.getByRole("dialog", { name: "Before the match" })).toBeHidden({ timeout: 60_000 });
  await page.setViewportSize({ width: 1920, height: 1080 }); // the user's screen: three columns like Hub.html
  await expect(page.locator("tr.me")).toContainText("Jang Wonyoung");
  await page.screenshot({ path: "test-results/career-home.png" });
  expect(await axe(page)).toEqual([]);
  await page.setViewportSize({ width: 1280, height: 720 });

  // The deck builder, then both screens at phone width.
  await page.getByRole("link", { name: "Your decks" }).click();
  await expect(page.getByRole("button", { name: "Save all decks" })).toBeVisible({ timeout: 60_000 });
  await page.screenshot({ path: "test-results/career-decks.png" });
  expect(await axe(page)).toEqual([]);
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.screenshot({ path: "test-results/career-decks-pc.png" });
  await page.setViewportSize({ width: 375, height: 812 });
  for (const [path, shot] of [["/career/deck", "career-decks-phone"], ["/", "career-home-phone"]] as const) {
    await page.goto(path);
    await careerReady(page);
    await page.waitForTimeout(2000);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `test-results/${shot}.png` });
  }
});
