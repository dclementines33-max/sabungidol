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
