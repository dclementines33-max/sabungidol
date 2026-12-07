// @vitest-environment jsdom
// One card's face: a Stand-in sits on the board as an immune 0 (hero:true in the engine) but is not a Hero card.
import type { UnitCard } from "@sabung/gwent";
import { IdolSourceProvider } from "@sabung/ui";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { CardView } from "./CardView";

afterEach(cleanup);
const standIn: UnitCard = { kind: "unit", id: "s1", idolId: "", name: "Stand-in", group: null, faction: "neutral", strength: 0, rows: ["vocal"], hero: true, abilities: [], standIn: true };

it("stand-in on the board has no HERO tag", () => {
  render(<IdolSourceProvider source={{ idol: () => undefined, photo: () => undefined }}><CardView card={standIn} strength={0} /></IdolSourceProvider>);
  const card = screen.getByRole("img");
  expect(card.textContent).not.toMatch(/hero/i);
  expect(card.getAttribute("aria-label")).not.toMatch(/hero/i);
  expect(card.className).not.toMatch(/\bhero\b/);
});

// part D card v3: faction ink class, one row seal per row, skill stamps with their short word
const wrap = (u: UnitCard) => render(<IdolSourceProvider source={{ idol: (id) => ({ id, name: id, rating: 80 }) as never, photo: () => undefined }}><CardView card={u} /></IdolSourceProvider>);
const idol = (o: Partial<UnitCard>): UnitCard => ({ kind: "unit", id: "k", idolId: "k", name: "Karina", group: "aespa", faction: "sm", strength: 9, rows: ["dance"], hero: false, abilities: [], ...o });

it("card v3 carries its faction ink", () => {
  wrap(idol({}));
  expect(screen.getByRole("img").className).toMatch(/\bf-sm\b/);
});

it("one row seal per row: an All-rounder shows two", () => {
  const { container } = wrap(idol({ rows: ["vocal", "dance"] }));
  expect(container.querySelectorAll(".seals > i")).toHaveLength(2);
});

it("each skill is a stamp with its short word; the label stays name + strength", () => {
  wrap(idol({ abilities: ["chemistry", "leaderAura"] }));
  const card = screen.getByRole("img");
  expect([...card.querySelectorAll(".stamp")].map((s) => s.textContent)).toEqual(["Chemistry", "Aura"]);
  expect(card.getAttribute("aria-label")).toBe("Karina, strength 9");
});
