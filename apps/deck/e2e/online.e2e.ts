// Two friends, two browsers, one room: make it, join by link, pick, redraw together, play through a reload until the
// series ends, a late reload still shows the result, then a rematch takes both back to the pick.
import { type Browser, expect, type Page, test } from "@playwright/test";

const newPlayer = async (browser: Browser) => (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage();

// One move for this player if it is theirs: close a game-won screen, else play the first playable card, else pass.
async function move(p: Page) {
  const next = p.getByRole("button", { name: /^(Next game|See the result)$/ });
  if (await next.isVisible()) return next.click();
  if (!(await p.getByRole("status").filter({ hasText: "Your turn" }).isVisible())) return;
  const card = p.getByRole("group", { name: /^Your hand/ }).locator("button:enabled").first();
  if (await card.count()) {
    await card.click();
    await p.getByRole("list", { name: "Ways to play it" }).getByRole("button").first().click();
  } else await p.getByRole("button", { name: "Pass" }).click();
}

test("two players play a whole series online", async ({ browser }) => {
  const a = await newPlayer(browser);
  await a.goto("/");
  await a.getByLabel("Your name").fill("Dani");
  await a.getByRole("button", { name: "Make a room" }).click();
  await expect(a).toHaveURL(/\/r\/[A-Z]{6}$/);
  await expect(a.getByRole("status").filter({ hasText: "Waiting for your friend" })).toBeVisible();
  const url = a.url();

  const b = await newPlayer(browser);
  await b.goto(url);
  await b.getByLabel("Your name").fill("Rio");
  await b.getByRole("button", { name: "Enter the room" }).click();
  await expect(a.getByRole("heading", { level: 2, name: "Rio" })).toBeVisible();

  // a second tab of the same browser keeps the same seat
  const a2 = await a.context().newPage();
  await a2.goto(url);
  await expect(a2.getByRole("heading", { level: 1, name: "Dani" })).toBeVisible();
  await a2.close();

  await a.getByRole("button", { name: "HYBE" }).click();
  await a.getByRole("button", { name: "Lock in" }).click();
  await b.getByRole("button", { name: "SM" }).click();
  await b.getByRole("button", { name: "Lock in" }).click();

  for (const p of [a, b]) await p.getByRole("button", { name: "Keep all" }).click({ timeout: 30_000 });
  await a.screenshot({ path: "test-results/online-board.png" });

  const result = a.getByRole("region", { name: "Series result" });
  let reloaded = false;
  for (let i = 0; i < 600 && !(await result.isVisible()); i++) {
    await move(a);
    await move(b);
    if (!reloaded && i > 8) {
      await b.reload();
      await expect(b.getByRole("region", { name: "Gelanggang" })).toBeVisible();
      reloaded = true;
    }
    await a.waitForTimeout(150);
  }
  await expect(result).toBeVisible();
  expect(reloaded).toBe(true);

  // opened again after the end: the result and a rematch are still there
  await b.reload();
  for (let i = 0; i < 5; i++) { const next = b.getByRole("button", { name: /^(Next game|See the result)$/ }); if (await next.isVisible()) await next.click(); }
  await expect(b.getByRole("button", { name: "Rematch" })).toBeVisible();
  await a.screenshot({ path: "test-results/online-result.png" });
  await a.getByRole("button", { name: "Rematch" }).click();
  for (const p of [a, b]) await expect(p.getByRole("button", { name: "Lock in" })).toBeEnabled();
});

test("a wrong code says the room is not found", async ({ page }) => {
  await page.goto("/r/ZZZZZZ");
  await page.getByLabel("Your name").fill("Eve");
  await page.getByRole("button", { name: "Enter the room" }).click();
  await expect(page.getByRole("heading", { name: "Room not found" })).toBeVisible();
});
