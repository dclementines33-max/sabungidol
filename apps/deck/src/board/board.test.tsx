// @vitest-environment jsdom
// The Gelanggang board (Phase 3 Task 3): rows and scores, the selected card's preview and choices, Pass and Leader.
import { createSeries, type GameState, type LeaderAbility, type Row, type SpecialKind, type UnitCard } from "@sabung/gwent";
import { IdolSourceProvider } from "@sabung/ui";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import GwentStage from "./GwentStage";
import { useLocalSession } from "./testSession";

const unit = (id: string, strength: number, rows: Row[] = ["vocal"], o: Partial<UnitCard> = {}): UnitCard => ({ kind: "unit", id, idolId: id, name: id, group: null, faction: "neutral", strength, rows, hero: false, abilities: [], ...o });
const special = (kind: SpecialKind, id: string) => ({ kind: "special" as const, id, special: kind });
const leader = (ability: LeaderAbility = "doubleRap") => ({ kind: "leader" as const, id: "L", idolId: "L", name: "Hanni", faction: "hybe" as const, ability });
const board = (rows: Partial<Record<Row, UnitCard[]>>) => ({ vocal: [], dance: [], rap: [], ...rows });

function game(a: Partial<GameState["sides"]["A"]> = {}, b: Partial<GameState["sides"]["B"]> = {}, turn: "A" | "B" = "A"): GameState {
  const s = createSeries({ seed: "b", bestOf: 3, allowDraw: false,
    A: { faction: "hybe", leader: leader(), deck: Array.from({ length: 22 }, (_, i) => unit(`a${i}`, 3)) },
    B: { faction: "sm", leader: { ...leader("peek3"), faction: "sm" as const }, deck: Array.from({ length: 22 }, (_, i) => unit(`b${i}`, 3)) } });
  return { ...s, phase: "turn", turn, sides: { A: { ...s.sides.A, mulliganDone: true, ...a }, B: { ...s.sides.B, mulliganDone: true, ...b } } };
}
const show = (start: GameState) => render(
  <IdolSourceProvider source={{ idol: (id) => ({ id, name: id, rating: 80 }) as never, photo: () => undefined }}>
    <GwentStage start={start} you="A" names={{ you: "Nadia", ai: "Karina" }} onLeave={() => {}} useSession={useLocalSession} />
  </IdolSourceProvider>,
);
afterEach(cleanup);

describe("Gelanggang board", () => {
  it("shows both sides' rows with their scores; heroes are marked", () => {
    show(game({ board: board({ vocal: [unit("v1", 4), unit("h", 11, ["vocal"], { hero: true })] }) }, { board: board({ rap: [unit("r1", 6, ["rap"])] }) }));
    expect(screen.getByRole("region", { name: "Kamu: row Vocal, 15" })).toBeTruthy();
    expect(screen.getByRole("region", { name: "Karina: row Rap, 6" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "h, kekuatan 11, hero" })).toBeTruthy();
  });

  it("a card on the stage opens its info; Tutup closes it", () => {
    show(game({}, { board: board({ rap: [unit("r1", 6, ["rap"])] }) }));
    fireEvent.click(screen.getByRole("button", { name: "r1, kekuatan 6" }));
    expect(screen.getByRole("dialog", { name: "Info: r1" }).textContent).toMatch(/Di panggung · Karina/);
    fireEvent.click(screen.getByRole("button", { name: "Tutup ✕" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("both leaders show their skill and state, also on a phone; a leader opens its info", () => {
    show(game());
    const rival = screen.getByRole("region", { name: "Biru · Lawan: Karina" });
    expect(rival.textContent).toMatch(/Intip 3 kartu lawan/);
    expect(rival.textContent).toMatch(/Siap dipakai/);
    const mine = screen.getByRole("region", { name: "Merah · Kamu: Nadia" });
    const line = within(mine).getByRole("button", { name: /^Leader Hanni/ });
    expect(line.textContent).toMatch(/Lipat dua row Rap kamu/);
    const aside = screen.getByRole("complementary", { name: "Pemain dan seri" });
    const phone = (re: RegExp) => screen.getAllByRole("button", { name: re }).filter((b) => !aside.contains(b));
    expect(phone(/^Leader .*Intip 3 kartu lawan/)).toHaveLength(1); // the phone strip (the left panel is hidden below 1024 px)
    expect(phone(/^Leader .*Lipat dua row Rap kamu/)).toHaveLength(1);
    expect(phone(/buangan/i).length).toBeGreaterThanOrEqual(2);
    fireEvent.click(line);
    expect(screen.getByRole("dialog", { name: "Info: Hanni" })).toBeTruthy();
  });

  it("the deck and discard counters open the viewer", () => {
    show(game());
    const mine = screen.getByRole("region", { name: "Merah · Kamu: Nadia" });
    fireEvent.click(within(mine).getByRole("button", { name: /buangan/ }));
    expect(screen.getByRole("dialog", { name: "Buangan kamu" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /^Sisa deck kamu/ }));
    expect(screen.getByRole("dialog", { name: "Sisa deck kamu" })).toBeTruthy();
  });

  it("on the rival's turn a hand card still opens its info", () => {
    show(game({ hand: [unit("Ari", 5)] }, {}, "B"));
    fireEvent.click(screen.getByRole("button", { name: "Ari, kekuatan 5, belum bisa dimainkan" }));
    expect(screen.getByRole("dialog", { name: "Info: Ari" }).textContent).toMatch(/Di tangan · kamu/);
  });

  it("a selected Dispatch previews who it knocks out", () => {
    show(game({ hand: [special("dispatch", "d1")] }, { board: board({ dance: [unit("Winter", 9, ["dance"])] }) }));
    fireEvent.click(screen.getByRole("button", { name: "Dispatch" }));
    expect(screen.getByText(/menyingkirkan Winter/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Mainkan" })).toBeTruthy();
  });

  it("an All-rounder asks for her row; nothing is spent until one is picked, Cancel keeps her (Review Focus 2)", () => {
    show(game({ hand: [unit("Ari", 5, ["vocal", "dance"])] }));
    fireEvent.click(screen.getByRole("button", { name: "Ari, kekuatan 5" }));
    const ways = screen.getByRole("list", { name: "Cara memainkan" });
    expect(within(ways).getAllByRole("button").map((b) => b.textContent)).toEqual(["Row Vocal", "Row Dance"]);
    expect(screen.queryByRole("button", { name: "Mainkan" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Batal" }));
    expect(screen.getByRole("group", { name: "Tangan kamu, 1 kartu" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Ari, kekuatan 5" }));
    fireEvent.click(screen.getByRole("button", { name: "Row Dance" }));
    expect(screen.getByRole("region", { name: "Kamu: row Dance, 5" })).toBeTruthy();
  });

  it("Pass waits for your turn; the leader is offered until used", () => {
    const { unmount } = show(game({}, {}, "B"));
    expect((within(screen.getByRole("complementary", { name: "Pemain dan seri" })).getByRole("button", { name: "Pass" }) as HTMLButtonElement).disabled).toBe(true);
    unmount();
    show(game());
    fireEvent.click(within(screen.getByRole("complementary", { name: "Pemain dan seri" })).getByRole("button", { name: "Pakai leader" }));
    fireEvent.click(screen.getByRole("button", { name: "Pakai skill leader" }));
    expect((within(screen.getByRole("complementary", { name: "Pemain dan seri" })).getByRole("button", { name: "Pakai leader" }) as HTMLButtonElement).disabled).toBe(true);
  });
});
