// @vitest-environment jsdom
// The discard / deck viewer: your discard, the rival's discard, your remaining deck (strongest first); never a hidden card.
import { createSeries, type GameState, type UnitCard } from "@sabung/gwent";
import { IdolSourceProvider } from "@sabung/ui";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { PileViewer } from "./PileViewer";

afterEach(cleanup);
const unit = (id: string, strength: number): UnitCard => ({ kind: "unit", id, idolId: id, name: id, group: null, faction: "neutral", strength, rows: ["vocal"], hero: false, abilities: [] });
const leader = { kind: "leader" as const, id: "L", idolId: "L", name: "Hanni", faction: "hybe" as const, ability: "doubleRap" as const };
function game(): GameState {
  const s = createSeries({ seed: "p", bestOf: 3, allowDraw: false,
    A: { faction: "hybe", leader, deck: Array.from({ length: 22 }, (_, i) => unit(`a${i}`, 3)) },
    B: { faction: "hybe", leader, deck: Array.from({ length: 22 }, (_, i) => unit(`b${i}`, 3)) } });
  return { ...s, phase: "turn", sides: {
    A: { ...s.sides.A, discard: [unit("mine1", 4)], deck: [unit("d2", 2), { kind: "special", id: "sp", special: "fanchant" }, unit("d9", 9)] },
    B: { ...s.sides.B, discard: [unit("theirs1", 7)] } } };
}
const show = (pile: "mine" | "theirs" | "deck", onInfo = vi.fn(), onTab = vi.fn()) => render(
  <IdolSourceProvider source={{ idol: (id) => ({ id, name: id, rating: 80 }) as never, photo: () => undefined }}>
    <PileViewer state={game()} you="A" rival="Rio" pile={pile} onTab={onTab} onInfo={onInfo} onClose={() => {}} />
  </IdolSourceProvider>);
const names = () => screen.getByRole("list", { name: /cards/i }).querySelectorAll("li").length;

it("has three tabs and no rival deck", () => {
  const onTab = vi.fn();
  show("mine", vi.fn(), onTab);
  expect(within(document.querySelector(".on-tabs") as HTMLElement).getAllByRole("button", { pressed: false }).map((b) => b.textContent)).toEqual(["Rio discard1", "Your deck3"]);
  expect(screen.getByRole("button", { pressed: true }).textContent).toBe("Your discard1");
  fireEvent.click(screen.getByRole("button", { name: /Your deck/ }));
  expect(onTab).toHaveBeenCalledWith("deck");
});

it("lists your deck strongest first, specials last", () => {
  show("deck");
  expect(screen.getAllByRole("button", { name: /strength|Fanchant/ }).map((b) => b.textContent?.replace(/\s+/g, " ").trim())).toEqual(["d9, strength 9", "d2, strength 2", expect.stringMatching(/Fanchant/)]);
});

it("opens a card's info", () => {
  const onInfo = vi.fn();
  show("theirs", onInfo);
  expect(names()).toBe(1);
  fireEvent.click(screen.getByRole("button", { name: "theirs1, strength 7" }));
  expect(onInfo).toHaveBeenCalledWith("theirs1");
});
