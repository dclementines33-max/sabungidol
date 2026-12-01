// Sabung Deck Phase 2 gate (spec §5): the Career world is its own database. Start a career with an existing idol, play
// the league phase (her matches wait), Simulate one and save a test Gwent result, New career with a custom idol — and the
// Sabung Idol world's data never changes. WCAG AA on the check page.
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(" ")}`);
// The career database is open for good once the Worker wrote "sabung-career.ready" (and no wipe request is left).
// Leaving the page while it is being created can break PGlite's OPFS pool (a known fresh-install limit).
const careerReady = (page: Page) => expect.poll(() => page.evaluate(async () => {
  const root = await navigator.storage.getDirectory();
  const has = (f: string) => root.getFileHandle(f).then(() => true, () => false);
  return (await has("sabung-career.ready")) && !(await has("sabung-career.wipe"));
}), { timeout: 90_000 }).toBe(true);
const fingerprint = async (page: Page) => {
  await page.goto("/dev/career");
  await page.getByRole("button", { name: "Fingerprint the Sabung Idol world" }).click();
  return page.getByTestId("fingerprint").textContent();
};

test("Career world: own database, pending player matches, Gwent result, New career, normal world untouched", async ({ page }) => {
  test.setTimeout(600_000);
  await page.goto("/");
  await expect(page.getByTestId("season-chip")).toHaveText("Season 1 · Draft", { timeout: 150_000 }); // the normal world is ready

  await page.goto("/dev/career");
  await page.getByRole("button", { name: "Switch to Career" }).click();
  await expect(page.getByTestId("world")).toHaveText("World: Career");
  await careerReady(page);
  const before = await fingerprint(page);
  expect(before).toMatch(/^[0-9a-f]{64}$/);

  // 1. An existing league idol.
  await page.getByRole("combobox", { name: /^Idol/ }).selectOption({ label: "Jang Wonyoung (IVE)" });
  await page.getByRole("button", { name: "Start career" }).click();
  await expect(page.getByTestId("player")).toHaveText("Jang Wonyoung");
  expect(await axe(page)).toEqual([]);

  // 2. The league phase: everything is played except her matches.
  await page.goto("/play");
  await page.getByRole("button", { name: "Start Season 1" }).click();
  await expect(page.getByTestId("season-chip")).toHaveText(/Season 1 · live/);
  await page.getByRole("button", { name: "To the next phase" }).click();
  const popup = page.getByRole("dialog", { name: "Simulation highlights" });
  await popup.getByRole("button", { name: "Skip to the end" }).click({ timeout: 240_000 });
  await popup.getByRole("button", { name: "Close" }).click();

  // 3. Simulate one, a test Gwent result for the next.
  await page.goto("/dev/career");
  const mine = page.getByRole("list", { name: "Your pending matches" }).getByRole("listitem");
  await expect(mine).toHaveCount(5);
  const first = await mine.first().locator(".font-mono").textContent();
  await mine.first().getByRole("button", { name: "Simulate" }).click();
  await expect(mine.first().locator(".font-mono")).not.toHaveText(first!);
  const second = await mine.first().locator(".font-mono").textContent();
  await mine.first().getByRole("button", { name: "Accept test Gwent result" }).click();
  await expect(mine.first().locator(".font-mono")).not.toHaveText(second!);

  // 4. Every panel runs on career data; photos come from the normal world's folder; the integrity check is clean.
  await page.goto("/wiki/idols");
  await expect.poll(() => page.locator("main img").first().evaluate((img) => (img as HTMLImageElement).naturalWidth), { timeout: 30_000 }).toBeGreaterThan(0);
  await page.goto("/studio/settings?s=data");
  await expect(page.getByText("No problems found.")).toBeVisible({ timeout: 30_000 });

  // 5. New career (Danger Zone in the Career world) with a custom idol in D2C.
  await page.goto("/studio/settings?s=danger");
  await page.getByRole("button", { name: "Delete all data…" }).click();
  const dialog = page.getByRole("dialog", { name: "Delete all data?" });
  await dialog.getByRole("textbox").fill("DELETE ALL");
  const reloaded = page.waitForEvent("framenavigated"); // the wipe reloads the page
  await dialog.getByRole("button", { name: "Delete all" }).click();
  await reloaded;
  await page.waitForLoadState("load");
  await careerReady(page); // wiped and created again
  await page.goto("/dev/career");
  await page.getByRole("group", { name: "Your idol" }).getByRole("button", { name: "Create your own" }).click();
  await page.getByLabel("Name").fill("Nadia Test");
  await page.getByLabel("Position").fill("Main Vocalist");
  await page.getByLabel("Nationality (e.g. KR)").fill("ID");
  await page.getByLabel("Rating (45–98)").fill("88");
  await page.getByRole("combobox", { name: /^League/ }).selectOption("D2C");
  await page.getByRole("button", { name: "Start career" }).click();
  await expect(page.getByTestId("player")).toHaveText("Nadia Test");
  await page.goto("/dev/data");
  await expect(page.getByTestId("roster-D2C")).toContainText("Nadia Test");
  await expect(page.getByTestId("roster-D2C").getByRole("listitem")).toHaveCount(20);

  // 6. The Sabung Idol world is exactly as it was, and does not know her.
  expect(await fingerprint(page)).toBe(before);
  await page.getByRole("button", { name: "Switch to Sabung Idol" }).click();
  await expect(page.getByTestId("world")).toHaveText("World: Sabung Idol");
  await page.goto("/dev/data");
  await expect(page.getByTestId("reserves")).toBeVisible({ timeout: 60_000 });
  await expect(page.getByText("Nadia Test")).toHaveCount(0);
});
