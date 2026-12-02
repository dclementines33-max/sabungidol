// @vitest-environment jsdom
// The card info poster / sheet: the full name always fits, Esc and the veil close it, a leader shows its state.
import { createSeries, type GameState, type UnitCard } from "@sabung/gwent";
import { IdolSourceProvider } from "@sabung/ui";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { CardInfo } from "./CardInfo";

afterEach(cleanup);
const unit = (id: string, name: string, strength: number): UnitCard => ({ kind: "unit", id, idolId: id, name, group: "tripleS", faction: "neutral", strength, rows: ["vocal", "dance"], hero: false, abilities: ["fullUnit"] });
const leader = { kind: "leader" as const, id: "L", idolId: "L", name: "Hanni", faction: "hybe" as const, ability: "doubleRap" as const };
function game(): GameState {
  const s = createSeries({ seed: "i", bestOf: 3, allowDraw: false,
    A: { faction: "hybe", leader, deck: Array.from({ length: 22 }, (_, i) => unit(`a${i}`, "A", 3)) },
    B: { faction: "hybe", leader, deck: Array.from({ length: 22 }, (_, i) => unit(`b${i}`, "B", 3)) } });
  return { ...s, phase: "turn", sides: { ...s.sides, A: { ...s.sides.A, hand: [unit("y", "Kim Yooyeon", 8)] } } };
}
const show = (target: Parameters<typeof CardInfo>[0]["target"], onClose = () => {}) => render(
  <IdolSourceProvider source={{ idol: (id) => ({ id, name: id, rating: 80 }) as never, photo: () => undefined }}>
    <CardInfo state={game()} you="A" rival="Rio" target={target} onClose={onClose} />
  </IdolSourceProvider>);

it("shows a long name whole, with rows, skill and hero line", () => {
  show({ card: "y" });
  expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Kim Yooyeon");
  const dialog = screen.getByRole("dialog", { name: "Info: Kim Yooyeon" });
  expect(dialog.textContent).toMatch(/Vocal atau Dance/);
  expect(dialog.textContent).toMatch(/Full unit/);
  expect(dialog.textContent).toMatch(/Bukan/);
});

it("closes on Esc and on the veil", () => {
  const onClose = vi.fn();
  show({ card: "y" }, onClose);
  fireEvent.keyDown(window, { key: "Escape" });
  fireEvent.click(screen.getByRole("button", { name: "Tutup" }));
  expect(onClose).toHaveBeenCalledTimes(2);
});

it("a leader shows its skill and state", () => {
  show({ leader: "B" });
  const dialog = screen.getByRole("dialog", { name: "Info: Hanni" });
  expect(dialog.textContent).toMatch(/Lipat dua row Rap/);
  expect(dialog.textContent).toMatch(/Siap dipakai/);
  expect(dialog.textContent).toMatch(/Leader · Rio/);
});
