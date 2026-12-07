// @vitest-environment jsdom
// Deck builder (part D, mockup DeckD.html): collection vs on tour, card info flyout, filters, one save for every faction.
import type { CardPool, Faction, LeaderAbility, SpecialKind, UnitCard } from "@sabung/gwent";
import { IdolSourceProvider } from "@sabung/ui";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DeckBuilder } from "./DeckBuilder";

const unit = (id: string, faction: UnitCard["faction"], strength = 5): UnitCard => ({ kind: "unit", id, idolId: id, name: id, group: null, faction, strength, rows: ["vocal"], hero: false, abilities: [] });
const KINDS: SpecialKind[] = ["fanchant", "dispatch", "standIn", "micFeedback", "smokeMachine", "powerCut", "soundCheck"];
const leader = (id: string, faction: Faction, ability: LeaderAbility) => ({ kind: "leader" as const, id, idolId: id, name: id, faction, ability });
const pool: CardPool = {
  units: [...Array.from({ length: 25 }, (_, i) => unit(`h${i}`, "hybe")), ...Array.from({ length: 25 }, (_, i) => unit(`s${i}`, "sm")), unit("n0", "neutral")],
  specials: KINDS.flatMap((k) => [1, 2, 3].map((n) => ({ kind: "special" as const, id: `${k}-${n}`, special: k }))),
  leaders: [leader("Lh", "hybe", "doubleRap"), leader("Ls", "sm", "peek3")],
};
const show = (saved: Record<string, { leaderId: string; cardIds: string[] }>, onSave = vi.fn()) => {
  render(<IdolSourceProvider source={{ idol: (id) => ({ id, name: id, rating: 80 }) as never, photo: () => undefined }}><DeckBuilder pool={pool} saved={saved} onSave={onSave} /></IdolSourceProvider>);
  return onSave;
};
const problems = () => screen.getByRole("list", { name: "Deck problems" }).textContent ?? "";
afterEach(cleanup);

const coll = () => within(screen.getByRole("group", { name: "Collection" }));
const tour = () => within(screen.getByRole("group", { name: "On tour" }));
const save = () => screen.getByRole("button", { name: "Save all decks" }) as HTMLButtonElement;
const h = (n: number) => Array.from({ length: n }, (_, i) => `h${i}`);

describe("DeckBuilder", () => {
  it("a saved card that moved to another faction (part B) is dropped on load, not shown as a problem", () => {
    show({ hybe: { leaderId: "Lh", cardIds: [...h(22), "s0", "n0", "gone"] } });
    expect(problems()).not.toContain("belongs to");
  });

  it("double-click moves a card on tour; the 22nd unit clears the minimum and Save sends that faction", () => {
    const onSave = show({ hybe: { leaderId: "Lh", cardIds: h(21) } });
    expect(problems()).toContain("Need at least 22 unit cards (you have 21)");
    expect(save().disabled).toBe(true);
    fireEvent.doubleClick(coll().getByRole("button", { name: "h21, strength 5" }));
    expect(tour().getByRole("button", { name: "h21, strength 5" })).toBeTruthy();
    expect(problems()).not.toContain("Need at least 22");
    fireEvent.click(save());
    expect(onSave).toHaveBeenCalledWith({ hybe: { leaderId: "Lh", cardIds: [...h(21), "h21"] } });
  });

  it("a click opens the card info: Put on tour from the collection, Take off tour from the tour", () => {
    show({ hybe: { leaderId: "Lh", cardIds: h(22) } });
    fireEvent.click(coll().getByRole("button", { name: "h22, strength 5" }));
    fireEvent.click(within(screen.getByRole("dialog", { name: "Card: h22" })).getByRole("button", { name: "Put on tour" }));
    fireEvent.click(tour().getByRole("button", { name: "h22, strength 5" }));
    expect(within(screen.getByRole("dialog", { name: "Card: h22" })).getByRole("button", { name: "Take off tour" })).toBeTruthy();
  });

  it("an 11th special shows the rule and blocks Save", () => {
    const specials = pool.specials.slice(0, 10).map((s) => s.id);
    show({ hybe: { leaderId: "Lh", cardIds: [...h(22), ...specials] } });
    fireEvent.doubleClick(coll().getAllByRole("button", { name: "Sound check" })[0]!);
    expect(problems()).toContain("At most 10 special cards (you have 11)");
    expect(save().disabled).toBe(true);
  });

  it("each faction has its own deck and only its own + neutral cards", () => {
    show({ hybe: { leaderId: "Lh", cardIds: h(22) }, sm: { leaderId: "Ls", cardIds: ["s0"] } });
    expect(screen.queryByRole("button", { name: "s0, strength 5" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "SM" }));
    expect(problems()).toContain("Need at least 22 unit cards (you have 1)");
    expect(screen.queryByRole("button", { name: "h0, strength 5" })).toBeNull();
    expect(coll().getByRole("button", { name: "n0, strength 5" })).toBeTruthy();
  });

  it("one save sends every changed faction; it waits while any changed deck breaks a rule", () => {
    const sm = Array.from({ length: 23 }, (_, i) => `s${i}`);
    const onSave = show({ hybe: { leaderId: "Lh", cardIds: h(21) }, sm: { leaderId: "Ls", cardIds: sm } });
    fireEvent.click(screen.getByRole("button", { name: "SM" }));
    fireEvent.doubleClick(tour().getByRole("button", { name: "s22, strength 5" }));
    fireEvent.click(screen.getByRole("button", { name: "HYBE" }));
    fireEvent.doubleClick(tour().getByRole("button", { name: "h0, strength 5" })); // take one off: 20 left
    expect(save().disabled).toBe(true);
    expect(screen.getByRole("status").textContent).toContain("HYBE");
    fireEvent.doubleClick(coll().getByRole("button", { name: "h21, strength 5" }));
    fireEvent.doubleClick(coll().getByRole("button", { name: "h22, strength 5" }));
    fireEvent.click(save());
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(Object.keys(onSave.mock.calls[0]![0]).sort()).toEqual(["hybe", "sm"]);
  });

  it("filters that match nothing say so", () => {
    show({ hybe: { leaderId: "Lh", cardIds: h(22) } });
    fireEvent.change(screen.getByRole("searchbox", { name: "Search cards" }), { target: { value: "nobody" } });
    expect(screen.getByText("No card fits these filters.")).toBeTruthy();
  });

  it("an edit made while a save runs stays unsaved; Save is off while saving", async () => {
    let done!: (ok: boolean) => void;
    const onSave = show({ hybe: { leaderId: "Lh", cardIds: h(22) } }, vi.fn(() => new Promise<boolean>((r) => { done = r; })));
    fireEvent.doubleClick(coll().getByRole("button", { name: "h22, strength 5" }));
    fireEvent.click(save());
    expect(save().disabled).toBe(true);
    fireEvent.doubleClick(coll().getByRole("button", { name: "h23, strength 5" }));
    await act(async () => done(true));
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(save().disabled).toBe(false);
    expect(screen.getByRole("status").textContent).toContain("HYBE");
  });

  it("taking a card on and off again leaves nothing to save", () => {
    show({ hybe: { leaderId: "Lh", cardIds: h(22) } });
    fireEvent.doubleClick(coll().getByRole("button", { name: "h22, strength 5" }));
    fireEvent.doubleClick(tour().getByRole("button", { name: "h22, strength 5" }));
    expect(save().disabled).toBe(true);
  });

  it("a double-click moves the card without leaving its info open; the info takes focus and Esc gives it back", () => {
    show({ hybe: { leaderId: "Lh", cardIds: h(22) } });
    const card = coll().getByRole("button", { name: "h22, strength 5" });
    card.focus();
    fireEvent.click(card);
    expect(within(screen.getByRole("dialog", { name: "Card: h22" })).getByRole("button", { name: "Put on tour" })).toBe(document.activeElement);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(document.activeElement).toBe(card);
    fireEvent.click(card);
    fireEvent.doubleClick(card);
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
