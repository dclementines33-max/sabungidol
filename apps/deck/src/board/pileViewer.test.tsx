// @vitest-environment jsdom
// The discard / deck viewer: your discard, the rival's discard, your remaining deck (strongest first); never a hidden card.
import { createSeries, type GameState, type UnitCard } from "@sabung/gwent";
import { IdolSourceProvider } from "@sabung/ui";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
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
    B: { ...s.sides.B, discard: [unit("theirs1", 7), unit("hidden:B:hand:0", 0)] } } };
}
const show = (pile: "mine" | "theirs" | "deck", onInfo = vi.fn(), onTab = vi.fn()) => render(
  <IdolSourceProvider source={{ idol: (id) => ({ id, name: id, rating: 80 }) as never, photo: () => undefined }}>
    <PileViewer state={game()} you="A" rival="Rio" pile={pile} onTab={onTab} onInfo={onInfo} onClose={() => {}} />
  </IdolSourceProvider>);
const names = () => screen.getByRole("list", { name: /kartu/i }).querySelectorAll("li").length;

it("has three tabs and no rival deck", () => {
  const onTab = vi.fn();
  show("mine", vi.fn(), onTab);
  expect(screen.getAllByRole("button", { pressed: false }).map((b) => b.textContent)).toEqual(["Buangan Rio1", "Sisa deck kamu3"]);
  expect(screen.getByRole("button", { pressed: true }).textContent).toBe("Buangan kamu1");
  fireEvent.click(screen.getByRole("button", { name: /Sisa deck kamu/ }));
  expect(onTab).toHaveBeenCalledWith("deck");
});

it("lists your deck strongest first, specials last", () => {
  show("deck");
  expect(screen.getAllByRole("button", { name: /kekuatan|Fanchant/ }).map((b) => b.getAttribute("aria-label"))).toEqual(["d9, kekuatan 9", "d2, kekuatan 2", "Fanchant"]);
});

it("skips a hidden card and opens a card's info", () => {
  const onInfo = vi.fn();
  show("theirs", onInfo);
  expect(names()).toBe(1);
  fireEvent.click(screen.getByRole("button", { name: "theirs1, kekuatan 7" }));
  expect(onInfo).toHaveBeenCalledWith("theirs1");
});
