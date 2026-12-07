// Career Gwent part A final review: the layers (card info, pile viewer) open and close by mouse and Esc inside the real game
// dialog, and a Bo7 series row stays inside the left panel.
import { expect, test } from "@playwright/test";

test("layers work inside the game dialog, Bo7 ticks fit (1280×720)", async ({ page }) => {
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/");
  await expect(page.getByTestId("season-chip")).toHaveText("Season 1 · Draft", { timeout: 150_000 });
  await page.goto("/studio/deck");
  await page.getByRole("group", { name: "AI level" }).getByRole("button", { name: "Jelata" }).click();
  await page.getByRole("group", { name: "Series" }).getByRole("button", { name: "Bo7" }).click();
  await page.getByRole("button", { name: "Start practice" }).click();
  await page.getByRole("button", { name: "Keep all" }).click();

  const games = await page.getByRole("list", { name: "Games" }).evaluate((ol) => {
    const done = ol.children[0]!.cloneNode(true) as HTMLElement; // layout only: every game finished, at the widest score
    done.replaceChildren("G7", Object.assign(document.createElement("small"), { textContent: " 131–128" }));
    ol.replaceChildren(...[...ol.children].map(() => done.cloneNode(true)));
    const aside = ol.closest("aside")!;
    const lane = document.querySelector(".sd-lane")!.getBoundingClientRect();
    const r = aside.getBoundingClientRect();
    const out = [...ol.children].filter((li) => { const b = li.getBoundingClientRect(); return b.left < r.left - 1 || b.right > r.right + 1 || li.scrollWidth > li.clientWidth + 1; }).length;
    return { out, asideRight: Math.round(r.right), lane: Math.round(lane.left), ol: [ol.scrollWidth, ol.clientWidth] };
  });
  console.log("games", JSON.stringify(games));
  expect(games.out).toBe(0);
  expect(games.asideRight).toBeLessThanOrEqual(games.lane + 1);
  expect(games.ol[0]).toBeLessThanOrEqual(games.ol[1] + 1);
  const pass = await page.getByRole("complementary", { name: "Corners and series" }).getByRole("button", { name: "Pass" }).boundingBox();
  expect(pass!.y + pass!.height).toBeLessThanOrEqual(720); // the wrapped series still leaves Pass on screen

  const dim = await page.locator("button.sd-card").first().evaluate((b) => { b.setAttribute("data-unplayable", ""); return getComputedStyle(b).filter; });
  expect(dim).not.toBe("none"); // an unplayable card reads dimmer (final review #3)

  await page.getByRole("button", { name: /\d+ deck$/ }).click();
  const close = page.getByRole("button", { name: /^Close ✕/ });
  await expect(close).toBeFocused();
  expect(await page.locator(".on-pile").evaluate((p) => getComputedStyle(p, "::after").content)).not.toContain("BUANGAN"); // English board (#7)
  await close.click();
  await expect(close).toHaveCount(0);

  await page.getByRole("button", { name: /\d+ deck$/ }).click();
  await page.getByRole("list", { name: /^Your deck:/ }).getByRole("button").first().click();
  const info = page.getByRole("dialog", { name: /^Info: / });
  await expect(info.getByRole("button", { name: /^Close ✕/ })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(info).toHaveCount(0);
  await expect(page.getByRole("group", { name: /^Your hand/ })).toBeVisible(); // Esc closed the layer, not the game
});

test("the Peek reveal fits a short window: Got it on screen, Esc closes it (1280×720)", async ({ page }) => {
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/");
  await expect(page.getByTestId("season-chip")).toHaveText("Season 1 · Draft", { timeout: 150_000 });
  await page.goto("/studio/deck");
  await page.getByRole("group", { name: "Your faction" }).getByRole("button", { name: "SM" }).click();
  await page.getByLabel("Your leader").selectOption({ label: "Juun" });
  await page.getByRole("group", { name: "AI faction" }).getByRole("button", { name: "HYBE" }).click(); // not an SM rival: Karina cancels leaders
  await page.getByRole("group", { name: "AI level" }).getByRole("button", { name: "Jelata" }).click();
  await page.getByRole("button", { name: "Start practice" }).click();
  await page.getByRole("button", { name: "Keep all" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Your turn" })).toBeVisible({ timeout: 60_000 });
  await page.getByRole("complementary", { name: "Corners and series" }).getByRole("button", { name: "Use leader" }).click();
  await page.getByRole("button", { name: "Use the leader" }).click();
  const got = page.getByRole("button", { name: "Got it" });
  await expect(got).toBeFocused();
  const [tall, room] = await page.locator(".pk").evaluate((p) => [p.scrollHeight, p.clientHeight]);
  expect(tall).toBeLessThanOrEqual(room + 1); // title, cards and Got it all on screen, no scroll
  await page.keyboard.press("Escape");
  await expect(got).toHaveCount(0);
  await expect(page.getByRole("group", { name: /^Your hand/ })).toBeVisible();
});
