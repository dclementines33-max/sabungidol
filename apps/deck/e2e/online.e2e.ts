// Two friends, two browsers, one room: make it, join by link, pick, redraw together, play through a reload until the
// series ends, a late reload still shows the result, then a rematch takes both back to the pick.
import { type Browser, expect, type Page, test } from "@playwright/test";

const newPlayer = async (browser: Browser) => (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage();

// One move for this player if it is theirs: close a game-won screen, else play the first playable card, else pass.
async function move(p: Page) {
  const next = p.getByRole("button", { name: /^(Game berikutnya|Lihat hasil)$/ });
  if (await next.isVisible()) return next.click();
  const info = p.getByRole("button", { name: "Tutup ✕" }); // a card tapped as the turn passed opens its info instead
  if (await info.isVisible()) return info.click();
  if (!(await p.getByRole("status").filter({ hasText: "Giliran kamu" }).isVisible())) return;
  const card = p.getByRole("group", { name: /^Tangan kamu/ }).locator("button:not([data-unplayable])").first();
  if (await card.count()) {
    // short timeouts: a game-won screen can land between the turn check and the click; the next round retries
    await card.click({ timeout: 3000 }).catch(() => {});
    await p.getByRole("list", { name: "Cara memainkan" }).getByRole("button").first().click({ timeout: 3000 }).catch(() => {});
  } else await p.getByRole("button", { name: "Pass" }).click({ timeout: 3000 }).catch(() => {});
}

// Drag a unit from the hand onto a lane that lights up; the idol lands there.
async function dragPlay(p: Page) {
  const card = p.getByRole("group", { name: /^Tangan kamu/ }).getByRole("button", { name: /kekuatan/ }).and(p.locator(":not([data-unplayable])")).first();
  const name = (await card.getAttribute("aria-label"))!.split(",")[0]!;
  const from = (await card.boundingBox())!;
  await p.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await p.mouse.down();
  await p.mouse.move(from.x + from.width / 2, from.y - 80, { steps: 6 });
  const lane = p.locator(".sd-lane.drop").first();
  await expect(lane).toBeVisible();
  const to = (await lane.boundingBox())!;
  await p.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 8 });
  await p.mouse.up();
  const ways = p.getByRole("list", { name: "Cara memainkan" }).getByRole("button");
  if (await ways.count()) await ways.first().click();
  await expect(p.getByRole("list", { name: /^Idol / }).getByRole("button", { name: new RegExp(`^${name},`) }).first()).toBeVisible();
}

test("two players play a whole series online", async ({ browser }) => {
  const a = await newPlayer(browser);
  await a.goto("/");
  await a.getByLabel("Nama kamu").fill("Dani");
  await a.getByRole("button", { name: "Buat room" }).click();
  await expect(a).toHaveURL(/\/r\/[A-Z]{6}$/);
  await expect(a.getByRole("status").filter({ hasText: "Menunggu temanmu" })).toBeVisible();
  const url = a.url();

  const b = await newPlayer(browser);
  await b.goto(url);
  await b.getByLabel("Nama kamu").fill("Rio");
  await b.getByRole("button", { name: "Masuk room" }).click();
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

  for (const p of [a, b]) await p.getByRole("button", { name: "Simpan semua" }).click({ timeout: 30_000 });
  const first = (await a.getByRole("status").filter({ hasText: "Giliran kamu" }).isVisible()) ? a : b;
  await expect(first.getByRole("status").filter({ hasText: "Giliran kamu" })).toBeVisible();
  await dragPlay(first);
  await a.screenshot({ path: "test-results/online-board.png" });

  const result = a.getByRole("region", { name: "Hasil seri" });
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
  for (let i = 0; i < 5; i++) { const next = b.getByRole("button", { name: /^(Game berikutnya|Lihat hasil)$/ }); if (await next.isVisible()) await next.click(); }
  await expect(b.getByRole("button", { name: "Main lagi" })).toBeVisible();
  await a.screenshot({ path: "test-results/online-result.png" });
  await a.getByRole("button", { name: "Main lagi" }).click();
  for (const p of [a, b]) await expect(p.getByRole("button", { name: "Lock in" })).toBeEnabled();
});

test("a wrong code says the room is not found", async ({ page }) => {
  await page.goto("/r/ZZZZZZ");
  await page.getByLabel("Nama kamu").fill("Eve");
  await page.getByRole("button", { name: "Masuk room" }).click();
  await expect(page.getByRole("heading", { name: "Room tidak ditemukan" })).toBeVisible();
});

// The phone board (375 px): the whole hand is reachable, the selected card's sheet is on top of everything (its Mainkan
// button is not covered), a card on the stage opens its info, and a series plays through by tap.
test("two players play a series on phones", async ({ browser }) => {
  const phone = async () => (await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true })).newPage();
  const a = await phone();
  await a.goto("/");
  await a.getByLabel("Nama kamu").fill("Dani");
  await a.getByRole("button", { name: "Buat room" }).click();
  await expect(a).toHaveURL(/\/r\/[A-Z]{6}$/);
  const b = await phone();
  await b.goto(a.url());
  await b.getByLabel("Nama kamu").fill("Rio");
  await b.getByRole("button", { name: "Masuk room" }).click();
  for (const p of [a, b]) await p.getByRole("button", { name: "Lock in" }).click();
  for (const p of [a, b]) await p.getByRole("button", { name: "Simpan semua" }).click({ timeout: 30_000 });
  for (const p of [a, b]) await expect(p.getByRole("region", { name: "Tukar kartu awal" })).toHaveCount(0);

  const p = (await a.getByRole("status").filter({ hasText: "Giliran kamu" }).isVisible()) ? a : b;
  await expect(p.getByRole("status").filter({ hasText: "Giliran kamu" })).toBeVisible();
  const hand = p.getByRole("group", { name: /^Tangan kamu/ }).getByRole("button");
  const last = hand.last();
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport();
  expect(await last.evaluate((el) => { const r = el.getBoundingClientRect(); return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); })).toBe(true); // not covered
  await p.screenshot({ path: "test-results/phone-board.png" });
  await p.getByRole("group", { name: /^Tangan kamu/ }).getByRole("button", { name: /kekuatan/ }).and(p.locator(":not([data-unplayable])")).first().click(); // an idol, so one lands on the stage
  const play = p.getByRole("list", { name: "Cara memainkan" }).getByRole("button").first();
  await play.click({ trial: true });
  await p.screenshot({ path: "test-results/phone-sheet.png" });
  await play.click();
  const onStage = p.getByRole("list", { name: /^Idol / }).getByRole("button").first();
  await onStage.click();
  await expect(p.getByRole("dialog", { name: /^Info: / })).toBeVisible();
  await p.screenshot({ path: "test-results/phone-info.png" });
  await p.getByRole("button", { name: "Tutup ✕" }).click();

  const result = a.getByRole("region", { name: "Hasil seri" });
  for (let i = 0; i < 600 && !(await result.isVisible()); i++) {
    await move(a);
    await move(b);
    await a.waitForTimeout(100);
  }
  await expect(result).toBeVisible();
});

// A player builds a deck in the Room (take an idol out, the rules stop Save, put another in, save), locks in, and the
// series deals exactly that deck: the new idol is in hand or deck, the removed one nowhere.
test("a player plays with the deck they built", async ({ browser }) => {
  const a = await newPlayer(browser);
  await a.goto("/");
  await a.getByLabel("Nama kamu").fill("Dani");
  await a.getByRole("button", { name: "Buat room" }).click();
  await expect(a).toHaveURL(/\/r\/[A-Z]{6}$/);
  const b = await newPlayer(browser);
  await b.goto(a.url());
  await b.getByLabel("Nama kamu").fill("Rio");
  await b.getByRole("button", { name: "Masuk room" }).click();

  await a.getByRole("button", { name: "HYBE" }).click();
  await a.getByRole("button", { name: "Atur deck" }).click();
  const out = a.getByRole("button", { name: /^Keluarkan / }).first();
  const removed = (await out.getAttribute("aria-label"))!.replace("Keluarkan ", "");
  await out.click();
  await expect(a.getByRole("alert").filter({ hasText: "Butuh 22 idol" }).first()).toBeVisible();
  await expect(a.getByRole("button", { name: "Simpan deck" }).first()).toBeDisabled();
  const add = a.locator(`.on-slot.out button:not([aria-label^="${removed},"])`).first(); // not the one just taken out
  const added = (await add.getAttribute("aria-label"))!.split(",")[0]!;
  await add.click();
  await a.getByRole("button", { name: "Simpan deck" }).first().click();
  await expect(a.getByText("Deck kamu · HYBE")).toBeVisible();

  await a.getByRole("button", { name: "Lock in" }).click();
  await b.getByRole("button", { name: "Lock in" }).click();
  for (const p of [a, b]) await p.getByRole("button", { name: "Simpan semua" }).click({ timeout: 30_000 });
  for (const p of [a, b]) await expect(p.getByRole("region", { name: "Tukar kartu awal" })).toHaveCount(0);
  const hand = await a.getByRole("group", { name: /^Tangan kamu/ }).innerText();
  await a.getByRole("complementary", { name: "Pemain dan seri" }).getByRole("button", { name: /^\d+ deck$/ }).click();
  const deck = await a.getByRole("dialog", { name: "Sisa deck kamu" }).innerText();
  const all = `${hand}\n${deck}`.toUpperCase();
  expect(all).toContain(added.toUpperCase());
  expect(all).not.toContain(removed.toUpperCase());
});
